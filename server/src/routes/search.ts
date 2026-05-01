import { Router } from 'express';
import { getDb } from '../db/connection.js';

export const searchRouter = Router();

searchRouter.get('/', (req, res) => {
  const db = getDb();
  const q = req.query.q as string;
  const limit = Math.min(Number(req.query.limit) || 20, 100);

  if (!q || q.trim().length === 0) {
    res.json({ success: true, data: { items: [], total: 0 } });
    return;
  }

  const ftsQuery = q.trim().split(/\s+/).map(w => `"${w}"`).join(' AND ') + '*';

  try {
    const rows = db.prepare(`
      SELECT kp.uuid, kp.title, kp.category, kp.updated_at,
             snippet(knowledge_fts, 2, '<mark>', '</mark>', '...', 40) as snippet
      FROM knowledge_fts
      JOIN knowledge_points kp ON kp.id = knowledge_fts.rowid
      WHERE knowledge_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `).all(ftsQuery, limit) as any[];

    res.json({
      success: true,
      data: {
        items: rows.map(r => ({
          uuid: r.uuid,
          title: r.title,
          snippet: r.snippet,
          category: r.category,
          updated_at: r.updated_at,
        })),
        total: rows.length,
      },
    });
  } catch {
    // Fallback to LIKE search
    const likeQuery = `%${q.trim()}%`;
    const rows = db.prepare(`
      SELECT uuid, title, category, updated_at,
             substr(content, 1, 200) as snippet
      FROM knowledge_points
      WHERE title LIKE ? OR content LIKE ?
      ORDER BY updated_at DESC
      LIMIT ?
    `).all(likeQuery, likeQuery, limit) as any[];

    res.json({
      success: true,
      data: {
        items: rows.map(r => ({
          uuid: r.uuid,
          title: r.title,
          snippet: r.snippet,
          category: r.category,
          updated_at: r.updated_at,
        })),
        total: rows.length,
      },
    });
  }
});
