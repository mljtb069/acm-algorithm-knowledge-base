import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const TEST_DIR = path.join(os.tmpdir(), `acm-kb-test-${Date.now()}`);

// Set up test directory and env before any imports
if (fs.existsSync(TEST_DIR)) fs.rmSync(TEST_DIR, { recursive: true, force: true });
fs.mkdirSync(TEST_DIR, { recursive: true });
process.env.ACM_KB_DATA_DIR = TEST_DIR;

// Dynamic imports to pick up env
const { config } = await import('../config');
const { getDb } = await import('../db/connection');

// Create tables
const db = getDb();
db.exec(`
  CREATE TABLE IF NOT EXISTS _migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS knowledge_points (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Uncategorized',
    source TEXT NOT NULL DEFAULT 'manual',
    source_url TEXT,
    tags_csv TEXT NOT NULL DEFAULT '',
    word_count INTEGER NOT NULL DEFAULT 0,
    char_count INTEGER NOT NULL DEFAULT 0,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    color TEXT NOT NULL DEFAULT '#3b82f6',
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS knowledge_tags (
    knowledge_id INTEGER NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (knowledge_id, tag_id)
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS outline_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    knowledge_id INTEGER NOT NULL REFERENCES knowledge_points(id) ON DELETE CASCADE,
    level INTEGER NOT NULL,
    heading_text TEXT NOT NULL,
    anchor_id TEXT NOT NULL DEFAULT '',
    number_path TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    parent_id INTEGER REFERENCES outline_items(id) ON DELETE SET NULL
  );
`);

const { createKnowledge, getByUuid, listKnowledge, updateKnowledge, deleteKnowledge } = await import('./knowledgeService');

function cleanTables() {
  db.exec('DELETE FROM knowledge_tags');
  db.exec('DELETE FROM outline_items');
  db.exec('DELETE FROM knowledge_points');
  db.exec('DELETE FROM tags');
}

describe('createKnowledge', () => {
  it('should create a knowledge point with UUID', () => {
    cleanTables();
    const kp = createKnowledge({ title: '测试知识点' });
    expect(kp.uuid).toBeDefined();
    expect(kp.uuid).toMatch(/^[0-9a-f-]+$/);
    expect(kp.title).toBe('测试知识点');
    expect(kp.category).toBe('Uncategorized');
    expect(kp.source).toBe('manual');
  });

  it('should create with content, category, and tags', () => {
    cleanTables();
    const kp = createKnowledge({
      title: '背包问题',
      content: '# 动态规划\n背包问题...',
      category: '动态规划',
      tags: ['DP', '算法'],
    });
    expect(kp.category).toBe('动态规划');
    expect(kp.tags).toContain('DP');
    expect(kp.tags).toContain('算法');
    expect(kp.word_count).toBeGreaterThan(0);
  });

  it('should create with source and source_url', () => {
    cleanTables();
    const kp = createKnowledge({
      title: 'Imported',
      source: 'oiwiki',
      source_url: 'https://example.com/test',
    });
    expect(kp.source).toBe('oiwiki');
    expect(kp.source_url).toBe('https://example.com/test');
  });

  it('should be retrievable by UUID', () => {
    cleanTables();
    const created = createKnowledge({ title: 'Findable' });
    const found = getByUuid(created.uuid);
    expect(found).not.toBeNull();
    expect(found!.title).toBe('Findable');
  });
});

describe('listKnowledge', () => {
  it('should return empty list for fresh DB', () => {
    cleanTables();
    const result = listKnowledge({});
    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
  });

  it('should return all created items', () => {
    cleanTables();
    createKnowledge({ title: 'Item 1' });
    createKnowledge({ title: 'Item 2', category: '图论' });
    const result = listKnowledge({});
    expect(result.items).toHaveLength(2);
  });

  it('should filter by category', () => {
    cleanTables();
    createKnowledge({ title: 'A', category: '图论' });
    createKnowledge({ title: 'B', category: '动态规划' });
    const result = listKnowledge({ category: '图论' });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].title).toBe('A');
  });

  it('should support pagination', () => {
    cleanTables();
    for (let i = 0; i < 10; i++) {
      createKnowledge({ title: `Item ${i}` });
    }
    const result = listKnowledge({ page: 1, limit: 5 });
    expect(result.items).toHaveLength(5);
    expect(result.total).toBe(10);
    expect(result.totalPages).toBe(2);
  });
});

describe('updateKnowledge', () => {
  it('should update title and content', () => {
    cleanTables();
    const kp = createKnowledge({ title: 'Original' });
    const updated = updateKnowledge(kp.uuid, {
      title: 'Updated',
      content: '# New\ncontent',
    });
    expect(updated).not.toBeNull();
    expect(updated!.title).toBe('Updated');
    expect(updated!.content).toBe('# New\ncontent');
  });

  it('should return null for non-existent UUID', () => {
    cleanTables();
    const result = updateKnowledge('nonexistent-uuid', { title: 'x' });
    expect(result).toBeNull();
  });
});

describe('deleteKnowledge', () => {
  it('should delete and return true', () => {
    cleanTables();
    const kp = createKnowledge({ title: 'ToDelete' });
    const result = deleteKnowledge(kp.uuid);
    expect(result).toBe(true);
    expect(getByUuid(kp.uuid)).toBeNull();
  });

  it('should return false for non-existent UUID', () => {
    cleanTables();
    const result = deleteKnowledge('nonexistent-uuid');
    expect(result).toBe(false);
  });
});

describe('getByUuid', () => {
  it('should return null for non-existent UUID', () => {
    cleanTables();
    expect(getByUuid('nonexistent-uuid')).toBeNull();
  });
});

afterAll(() => {
  try {
    db.close();
  } catch {}
  // On Windows, WAL files need to be cleaned up too
  for (const ext of ['', '-wal', '-shm']) {
    try { fs.unlinkSync(path.join(TEST_DIR, `acm-kb.db${ext}`)); } catch {}
  }
  try { fs.rmdirSync(TEST_DIR); } catch {}
});
