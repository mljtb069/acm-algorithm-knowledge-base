import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { extractHeadings } from '../utils/headingExtractor.js';

export const outlineRouter = Router();

// Get outline for a knowledge point
outlineRouter.get('/:uuid', (req, res) => {
  const db = getDb();
  const kp = db.prepare('SELECT id FROM knowledge_points WHERE uuid = ?').get(req.params.uuid) as any;
  if (!kp) {
    res.status(404).json({ success: false, error: 'Knowledge point not found' });
    return;
  }

  const items = db.prepare(`
    SELECT * FROM outline_items WHERE knowledge_id = ? ORDER BY sort_order
  `).all(kp.id);

  // Build tree
  const map = new Map<number, any>();
  const roots: any[] = [];
  for (const item of items as any[]) {
    const node = { ...item, children: [] };
    map.set(item.id, node);
    if (item.parent_id) {
      const parent = map.get(item.parent_id);
      if (parent) parent.children.push(node);
      else roots.push(node);
    } else {
      roots.push(node);
    }
  }

  res.json({ success: true, data: { items: roots } });
});

// Force regenerate outline
outlineRouter.put('/:uuid/regenerate', (req, res) => {
  const db = getDb();
  const kp = db.prepare('SELECT id, content FROM knowledge_points WHERE uuid = ?').get(req.params.uuid) as any;
  if (!kp) {
    res.status(404).json({ success: false, error: 'Knowledge point not found' });
    return;
  }

  db.prepare('DELETE FROM outline_items WHERE knowledge_id = ?').run(kp.id);

  const headings = extractHeadings(kp.content);
  const insert = db.prepare(`
    INSERT INTO outline_items (knowledge_id, level, heading_text, anchor_id, number_path, sort_order, parent_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const idMap = new Map<number, number>();
  for (let i = 0; i < headings.length; i++) {
    const h = headings[i];
    let parentId: number | null = null;
    for (let j = i - 1; j >= 0; j--) {
      if (headings[j].level < h.level) {
        parentId = idMap.get(j) ?? null;
        break;
      }
    }
    const result = insert.run(kp.id, h.level, h.text, h.anchor, h.number_path, i, parentId);
    idMap.set(i, result.lastInsertRowid as number);
  }

  // Return new items
  const items = db.prepare('SELECT * FROM outline_items WHERE knowledge_id = ? ORDER BY sort_order').all(kp.id);
  const map = new Map<number, any>();
  const roots: any[] = [];
  for (const item of items as any[]) {
    const node = { ...item, children: [] };
    map.set(item.id, node);
    if (item.parent_id) {
      const parent = map.get(item.parent_id);
      if (parent) parent.children.push(node);
      else roots.push(node);
    } else {
      roots.push(node);
    }
  }

  res.json({ success: true, data: { items: roots } });
});
