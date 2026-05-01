import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';
import { knowledgeRouter } from './routes/knowledge.js';
import { outlineRouter } from './routes/outline.js';
import { tagsRouter } from './routes/tags.js';
import { searchRouter } from './routes/search.js';
import { exportRouter } from './routes/export.js';
import { backupRouter } from './routes/backup.js';
import { statsRouter } from './routes/stats.js';
import { categoriesRouter } from './routes/categories.js';

export function createApp(): express.Application {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok' } });
  });

  app.use('/api/knowledge', knowledgeRouter);
  app.use('/api/outline', outlineRouter);
  app.use('/api/tags', tagsRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/export', exportRouter);
  app.use('/api/backup', backupRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api/categories', categoriesRouter);

  app.use(errorHandler);

  return app;
}
