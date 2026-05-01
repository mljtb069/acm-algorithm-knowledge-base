import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/connection.js';
import { extractHeadings, extractCodeBlocks, countWords, countChars } from '../utils/headingExtractor.js';
import type { KnowledgePoint, KnowledgePointSummary, OutlineItem, KnowledgeListQuery } from '../../../shared/src/types';

function rowToKnowledge(row: any, tags: string[] = [], outline?: OutlineItem[]): KnowledgePoint {
  return {
    id: row.id,
    uuid: row.uuid,
    title: row.title,
    content: row.content,
    category: row.category,
    source: row.source,
    source_url: row.source_url || null,
    tags,
    word_count: row.word_count,
    char_count: row.char_count,
    is_favorite: Boolean(row.is_favorite),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function rowToSummary(row: any): KnowledgePointSummary {
  return {
    uuid: row.uuid,
    title: row.title,
    category: row.category,
    tags: (row.tags_csv || '').split(',').filter(Boolean),
    is_favorite: Boolean(row.is_favorite),
    word_count: row.word_count,
    updated_at: row.updated_at,
  };
}

export function listKnowledge(query: KnowledgeListQuery): { items: KnowledgePointSummary[]; total: number; page: number; totalPages: number } {
  const db = getDb();
  const page = query.page || 1;
  const limit = Math.min(query.limit || 50, 200);
  const offset = (page - 1) * limit;

  let where = '1=1';
  const params: any[] = [];

  if (query.category) {
    where += ' AND category = ?';
    params.push(query.category);
  }
  if (query.favorite) {
    where += ' AND is_favorite = 1';
  }

  let orderBy = 'updated_at DESC';
  if (query.sort === 'created') orderBy = 'created_at DESC';
  else if (query.sort === 'title') orderBy = 'title ASC';

  const countRow = db.prepare(`SELECT COUNT(*) as total FROM knowledge_points WHERE ${where}`).get(...params) as any;
  const rows = db.prepare(`SELECT uuid, title, category, tags_csv, is_favorite, word_count, updated_at FROM knowledge_points WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`).all(...params, limit, offset) as any[];

  return {
    items: rows.map(rowToSummary),
    total: countRow.total,
    page,
    totalPages: Math.ceil(countRow.total / limit),
  };
}

export function getByUuid(uuid: string): KnowledgePoint | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM knowledge_points WHERE uuid = ?').get(uuid) as any;
  if (!row) return null;

  const tags = db.prepare(`
    SELECT t.name FROM tags t
    JOIN knowledge_tags kt ON kt.tag_id = t.id
    WHERE kt.knowledge_id = ?
  `).all(row.id).map((r: any) => r.name) as string[];

  return rowToKnowledge(row, tags);
}

export function createKnowledge(input: { title: string; content?: string; category?: string; tags?: string[]; source?: string; source_url?: string }): KnowledgePoint {
  const db = getDb();
  const uuid = uuidv4();
  const content = input.content || '';
  const word_count = content ? countWords(content) : 0;
  const char_count = content ? countChars(content) : 0;
  const tags_csv = (input.tags || []).join(',');

  const result = db.prepare(`
    INSERT INTO knowledge_points (uuid, title, content, category, source, source_url, tags_csv, word_count, char_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuid, input.title, content, input.category || 'Uncategorized', input.source || 'manual', input.source_url || null, tags_csv, word_count, char_count);

  // Regenerate outline if content present
  if (content) {
    regenerateOutline(result.lastInsertRowid as number, content);
  }

  // Handle tags
  if (input.tags && input.tags.length > 0) {
    syncTags(result.lastInsertRowid as number, input.tags, db);
  }

  return getByUuid(uuid)!;
}

export function updateKnowledge(uuid: string, input: { title?: string; content?: string; category?: string; tags?: string[]; is_favorite?: boolean }): KnowledgePoint | null {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM knowledge_points WHERE uuid = ?').get(uuid) as any;
  if (!existing) return null;

  const title = input.title ?? existing.title;
  const content = input.content ?? existing.content;
  const category = input.category ?? existing.category;
  const word_count = content ? countWords(content) : 0;
  const char_count = content ? countChars(content) : 0;
  const is_favorite = input.is_favorite !== undefined ? (input.is_favorite ? 1 : 0) : existing.is_favorite;
  const tags_csv = input.tags ? input.tags.join(',') : existing.tags_csv;

  db.prepare(`
    UPDATE knowledge_points
    SET title = ?, content = ?, category = ?, tags_csv = ?, word_count = ?, char_count = ?, is_favorite = ?, updated_at = datetime('now', 'localtime')
    WHERE uuid = ?
  `).run(title, content, category, tags_csv, word_count, char_count, is_favorite, uuid);

  // Regenerate outline if content changed
  if (input.content !== undefined) {
    regenerateOutline(existing.id, content);
  }

  // Update tags
  if (input.tags) {
    db.prepare('DELETE FROM knowledge_tags WHERE knowledge_id = ?').run(existing.id);
    syncTags(existing.id, input.tags, db);
  }

  return getByUuid(uuid);
}

export function deleteKnowledge(uuid: string): boolean {
  const db = getDb();
  const result = db.prepare('DELETE FROM knowledge_points WHERE uuid = ?').run(uuid);
  return result.changes > 0;
}

function regenerateOutline(knowledgeId: number, content: string): void {
  const db = getDb();
  db.prepare('DELETE FROM outline_items WHERE knowledge_id = ?').run(knowledgeId);

  const headings = extractHeadings(content);
  if (headings.length === 0) return;

  const insert = db.prepare(`
    INSERT INTO outline_items (knowledge_id, level, heading_text, anchor_id, number_path, sort_order, parent_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const idMap = new Map<number, number>(); // sort_order -> inserted id

  for (let i = 0; i < headings.length; i++) {
    const h = headings[i];
    let parentId: number | null = null;

    // Find parent: previous heading with lower level
    for (let j = i - 1; j >= 0; j--) {
      if (headings[j].level < h.level) {
        parentId = idMap.get(j) ?? null;
        break;
      }
    }

    const result = insert.run(knowledgeId, h.level, h.text, h.anchor, h.number_path, i, parentId);
    idMap.set(i, result.lastInsertRowid as number);
  }
}

function syncTags(knowledgeId: number, tagNames: string[], db: ReturnType<typeof getDb>): void {
  for (const name of tagNames) {
    let tagRow = db.prepare('SELECT id FROM tags WHERE name = ?').get(name.trim()) as { id: number } | undefined;
    let tagId: number;
    if (!tagRow) {
      const result = db.prepare('INSERT INTO tags (name) VALUES (?)').run(name.trim());
      tagId = result.lastInsertRowid as number;
    } else {
      tagId = tagRow.id;
    }
    db.prepare('INSERT OR IGNORE INTO knowledge_tags (knowledge_id, tag_id) VALUES (?, ?)').run(knowledgeId, tagId);
  }
}
