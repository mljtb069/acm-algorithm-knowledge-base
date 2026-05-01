import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import * as knowledgeService from '../services/knowledgeService.js';
import { analyze, importFromUrl } from '../services/analysisService.js';
import { cleanOIwikiContent } from '../../../shared/src/oiwikiCleaner.js';

export const knowledgeRouter = Router();

const createSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const updateSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  is_favorite: z.boolean().optional(),
});

// Analyze (must be before /:uuid)
knowledgeRouter.post('/analyze', (req, res) => {
  try {
    const { content } = req.body;
    if (!content || typeof content !== 'string') {
      res.status(400).json({ success: false, error: 'Content is required' });
      return;
    }
    const result = analyze(content);
    res.json({ success: true, data: result });
  } catch (err: any) {
    console.error('[analyze]', err.message);
    res.status(500).json({ success: false, error: '分析失败，请稍后重试' });
  }
});

// Import (must be before /:uuid)
knowledgeRouter.post('/import', async (req, res) => {
  try {
    const { url, markdown } = req.body;

    if (url) {
      if (typeof url !== 'string' || url.length > 2048) {
        res.status(400).json({ success: false, error: 'URL 格式无效或过长' });
        return;
      }
      const result = await importFromUrl(url);
      const kp = knowledgeService.createKnowledge({
        title: result.title,
        content: cleanOIwikiContent(result.markdown),
        source: 'oiwiki',
        source_url: url,
      });
      if (!kp) {
        res.status(500).json({ success: false, error: '导入失败：无法创建知识点' });
        return;
      }
      res.status(201).json({ success: true, data: kp });
    } else if (markdown) {
      if (typeof markdown !== 'string' || markdown.length > 10 * 1024 * 1024) {
        res.status(400).json({ success: false, error: '内容过长（最大 10 MB）' });
        return;
      }
      const analysis = analyze(markdown);
      const kp = knowledgeService.createKnowledge({
        title: analysis.title || '未命名导入',
        content: cleanOIwikiContent(markdown),
        source: 'import',
      });
      if (!kp) {
        res.status(500).json({ success: false, error: '导入失败：无法创建知识点' });
        return;
      }
      res.status(201).json({ success: true, data: kp });
    } else {
      res.status(400).json({ success: false, error: '请提供 URL 或 Markdown 内容' });
    }
  } catch (err: any) {
    // Sanitize: don't leak internal error details
    console.error('[import]', err.message);
    const clientMsg = err.message.includes('超时') || err.message.includes('无效')
      ? err.message
      : '导入失败，请稍后重试';
    res.status(500).json({ success: false, error: clientMsg });
  }
});

// List
knowledgeRouter.get('/', (req, res) => {
  try {
    const { page, limit, category, sort, search, favorite } = req.query;
    const result = knowledgeService.listKnowledge({
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 50,
      category: category as string | undefined,
      sort: sort as any,
      favorite: favorite === 'true' || favorite === '1',
    });
    res.json({ success: true, data: result });
  } catch (err: any) {
    console.error('[list]', err.message);
    res.status(500).json({ success: false, error: '获取列表失败，请稍后重试' });
  }
});

// Get single
knowledgeRouter.get('/:uuid', (req, res) => {
  try {
    const kp = knowledgeService.getByUuid(req.params.uuid);
    if (!kp) {
      res.status(404).json({ success: false, error: 'Knowledge point not found' });
      return;
    }
    res.json({ success: true, data: kp });
  } catch (err: any) {
    console.error('[get]', err.message);
    res.status(500).json({ success: false, error: '获取知识点失败，请稍后重试' });
  }
});

// Create
knowledgeRouter.post('/', validateBody(createSchema), (req, res) => {
  try {
    const kp = knowledgeService.createKnowledge(req.body);
    res.status(201).json({ success: true, data: kp });
  } catch (err: any) {
    console.error('[create]', err.message);
    res.status(500).json({ success: false, error: '创建失败，请稍后重试' });
  }
});

// Update
knowledgeRouter.put('/:uuid', validateBody(updateSchema), (req, res) => {
  try {
    const kp = knowledgeService.updateKnowledge(req.params.uuid as string, req.body);
    if (!kp) {
      res.status(404).json({ success: false, error: 'Knowledge point not found' });
      return;
    }
    res.json({ success: true, data: kp });
  } catch (err: any) {
    console.error('[update]', err.message);
    res.status(500).json({ success: false, error: '更新失败，请稍后重试' });
  }
});

// Delete
knowledgeRouter.delete('/:uuid', (req, res) => {
  try {
    const deleted = knowledgeService.deleteKnowledge(req.params.uuid);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Knowledge point not found' });
      return;
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err: any) {
    console.error('[delete]', err.message);
    res.status(500).json({ success: false, error: '删除失败，请稍后重试' });
  }
});
