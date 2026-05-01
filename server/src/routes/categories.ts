import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/connection.js';

export const categoriesRouter = Router();

// List all categories with counts
categoriesRouter.get('/', (_req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT category as name, COUNT(*) as count
    FROM knowledge_points
    GROUP BY category
    ORDER BY count DESC
  `).all();
  res.json({ success: true, data: rows });
});

// Rename a category
categoriesRouter.post('/rename', (req, res) => {
  const db = getDb();
  const { oldName, newName } = req.body as { oldName?: string; newName?: string };
  if (!oldName || !newName || oldName === newName) {
    res.status(400).json({ success: false, error: 'oldName and newName are required' });
    return;
  }

  const existing = db.prepare('SELECT COUNT(*) as cnt FROM knowledge_points WHERE category = ?').get(newName) as any;
  if (existing.cnt > 0) {
    res.status(409).json({ success: false, error: `分类 "${newName}" 已存在` });
    return;
  }

  const result = db.prepare('UPDATE knowledge_points SET category = ? WHERE category = ?').run(newName, oldName);
  res.json({ success: true, data: { renamed: result.changes } });
});

// Delete a category (reassign to Uncategorized)
categoriesRouter.post('/delete', (req, res) => {
  const db = getDb();
  const { name } = req.body as { name?: string };

  if (!name) {
    res.status(400).json({ success: false, error: 'name is required' });
    return;
  }

  if (name === 'Uncategorized') {
    res.status(400).json({ success: false, error: '不能删除默认分类' });
    return;
  }

  const result = db.prepare('UPDATE knowledge_points SET category = ? WHERE category = ?').run('Uncategorized', name);
  res.json({ success: true, data: { moved: result.changes } });
});

// Create a new category (by inserting a placeholder knowledge point)
categoriesRouter.post('/', (req, res) => {
  const db = getDb();
  const { name } = req.body as { name?: string };

  if (!name || !name.trim()) {
    res.status(400).json({ success: false, error: '分类名称不能为空' });
    return;
  }

  const trimmed = name.trim();
  if (trimmed === '全部分类') {
    res.status(400).json({ success: false, error: '不能使用系统保留名称' });
    return;
  }

  const existing = db.prepare('SELECT COUNT(*) as cnt FROM knowledge_points WHERE category = ?').get(trimmed) as any;
  if (existing.cnt > 0) {
    res.status(409).json({ success: false, error: `分类 "${trimmed}" 已存在` });
    return;
  }

  const uuid = uuidv4();
  db.prepare(`
    INSERT INTO knowledge_points (uuid, title, content, category, source, word_count, char_count)
    VALUES (?, ?, '', ?, 'manual', 0, 0)
  `).run(uuid, trimmed, trimmed);

  res.status(201).json({ success: true, data: { name: trimmed, created: true } });
});

// Delete knowledge points from a category (batch or all)
categoriesRouter.post('/delete-knowledge-points', (req, res) => {
  const db = getDb();
  const { category, uuids, all } = req.body as { category?: string; uuids?: string[]; all?: boolean };

  if (!category) {
    res.status(400).json({ success: false, error: 'category is required' });
    return;
  }

  if (category === 'Uncategorized' && all) {
    res.status(400).json({ success: false, error: '不能一键清空默认分类' });
    return;
  }

  let deleted = 0;

  if (all) {
    const result = db.prepare('DELETE FROM knowledge_points WHERE category = ?').run(category);
    deleted = result.changes;
  } else if (uuids && uuids.length > 0) {
    const placeholders = uuids.map(() => '?').join(',');
    const result = db.prepare(
      `DELETE FROM knowledge_points WHERE uuid IN (${placeholders}) AND category = ?`
    ).run(...uuids, category);
    deleted = result.changes;
  } else {
    res.status(400).json({ success: false, error: '请提供 uuids 数组或将 all 设为 true' });
    return;
  }

  res.json({ success: true, data: { deleted } });
});

// Transfer knowledge points from one category to another
categoriesRouter.post('/transfer-kp', (req, res) => {
  const db = getDb();
  const { fromCategory, toCategory, uuids, all } = req.body as {
    fromCategory?: string;
    toCategory?: string;
    uuids?: string[];
    all?: boolean;
  };

  if (!fromCategory || !toCategory) {
    res.status(400).json({ success: false, error: 'fromCategory and toCategory are required' });
    return;
  }

  if (fromCategory === toCategory) {
    res.status(400).json({ success: false, error: '目标分类与源分类相同' });
    return;
  }

  let transferred = 0;

  if (all) {
    const result = db.prepare(
      'UPDATE knowledge_points SET category = ?, updated_at = datetime(\'now\', \'localtime\') WHERE category = ?'
    ).run(toCategory, fromCategory);
    transferred = result.changes;
  } else if (uuids && uuids.length > 0) {
    const placeholders = uuids.map(() => '?').join(',');
    const result = db.prepare(
      `UPDATE knowledge_points SET category = ?, updated_at = datetime('now', 'localtime') WHERE uuid IN (${placeholders}) AND category = ?`
    ).run(toCategory, ...uuids, fromCategory);
    transferred = result.changes;
  } else {
    res.status(400).json({ success: false, error: '请提供 uuids 数组或将 all 设为 true' });
    return;
  }

  res.json({ success: true, data: { transferred } });
});

// Get all knowledge points in a specific category
categoriesRouter.get('/:name/knowledge', (req, res) => {
  const db = getDb();
  const { name } = req.params;

  const rows = db.prepare(`
    SELECT uuid, title, category, tags_csv, is_favorite, word_count, updated_at
    FROM knowledge_points
    WHERE category = ?
    ORDER BY updated_at DESC
  `).all(name);

  res.json({ success: true, data: rows });
});
