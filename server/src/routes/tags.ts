import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { validateBody } from '../middleware/validate.js';

export const tagsRouter = Router();

const createTagSchema = z.object({
  name: z.string().min(1).max(50),
  color: z.string().optional(),
});

const updateTagSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  color: z.string().optional(),
});

tagsRouter.get('/', (_req, res) => {
  const db = getDb();
  const tags = db.prepare('SELECT t.*, (SELECT COUNT(*) FROM knowledge_tags kt WHERE kt.tag_id = t.id) as count FROM tags t ORDER BY name').all();
  res.json({ success: true, data: tags });
});

tagsRouter.post('/', validateBody(createTagSchema), (req, res) => {
  const db = getDb();
  const { name, color } = req.body;
  const existing = db.prepare('SELECT id FROM tags WHERE name = ?').get(name) as any;
  if (existing) {
    res.status(409).json({ success: false, error: 'Tag already exists' });
    return;
  }
  const result = db.prepare('INSERT INTO tags (name, color) VALUES (?, ?)').run(name, color || '#3b82f6');
  const tag = db.prepare('SELECT * FROM tags WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ success: true, data: tag });
});

tagsRouter.put('/:id', validateBody(updateTagSchema), (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM tags WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ success: false, error: 'Tag not found' });
    return;
  }
  const { name, color } = req.body;
  if (name) db.prepare('UPDATE tags SET name = ? WHERE id = ?').run(name, id);
  if (color) db.prepare('UPDATE tags SET color = ? WHERE id = ?').run(color, id);
  const tag = db.prepare('SELECT * FROM tags WHERE id = ?').get(id);
  res.json({ success: true, data: tag });
});

tagsRouter.delete('/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  db.prepare('DELETE FROM knowledge_tags WHERE tag_id = ?').run(id);
  db.prepare('DELETE FROM tags WHERE id = ?').run(id);
  res.json({ success: true, data: { deleted: true } });
});
