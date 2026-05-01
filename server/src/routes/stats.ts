import { Router } from 'express';
import { getDb } from '../db/connection.js';

export const statsRouter = Router();

statsRouter.get('/', (_req, res) => {
  const db = getDb();

  const totalKp = (db.prepare('SELECT COUNT(*) as count FROM knowledge_points').get() as any).count;
  const totalCategories = (db.prepare('SELECT COUNT(DISTINCT category) as count FROM knowledge_points').get() as any).count;
  const totalTags = (db.prepare('SELECT COUNT(*) as count FROM tags').get() as any).count;
  const totalWords = (db.prepare('SELECT COALESCE(SUM(word_count), 0) as total FROM knowledge_points').get() as any).total;

  const categoryDistribution = db.prepare(`
    SELECT category, COUNT(*) as count
    FROM knowledge_points
    GROUP BY category
    ORDER BY count DESC
  `).all();

  const recentUpdates = db.prepare(`
    SELECT uuid, title, category, tags_csv, is_favorite, word_count, updated_at
    FROM knowledge_points
    ORDER BY updated_at DESC
    LIMIT 5
  `).all();

  res.json({
    success: true,
    data: {
      totalKnowledgePoints: totalKp,
      totalCategories,
      totalTags,
      totalWords,
      categoryDistribution,
      recentUpdates,
    },
  });
});
