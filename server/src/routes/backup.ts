import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from '../db/connection.js';
import { config } from '../config.js';

export const backupRouter = Router();

function ensureBackupDir(): string {
  if (!fs.existsSync(config.backupsDir)) {
    fs.mkdirSync(config.backupsDir, { recursive: true });
  }
  return config.backupsDir;
}

// List backups
backupRouter.get('/', (_req, res) => {
  const db = getDb();
  const backups = db.prepare('SELECT * FROM backups ORDER BY created_at DESC').all();
  res.json({ success: true, data: backups });
});

// Create backup
backupRouter.post('/', (req, res) => {
  const db = getDb();
  ensureBackupDir();

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup-${timestamp}.json`;
  const filePath = path.join(config.backupsDir, filename);

  // Export all data
  const data = {
    version: '1.0.0',
    timestamp,
    knowledge_points: db.prepare('SELECT * FROM knowledge_points').all(),
    outline_items: db.prepare('SELECT * FROM outline_items').all(),
    tags: db.prepare('SELECT * FROM tags').all(),
    knowledge_tags: db.prepare('SELECT * FROM knowledge_tags').all(),
  };

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  const stats = fs.statSync(filePath);

  const type = (req.body && (req.body as any).type) || 'manual';
  const result = db.prepare(
    'INSERT INTO backups (filename, file_path, file_size, entry_count, type) VALUES (?, ?, ?, ?, ?)'
  ).run(filename, filePath, stats.size, data.knowledge_points.length, type);

  const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ success: true, data: backup });
});

// Download backup
backupRouter.get('/:id/download', (req, res) => {
  const db = getDb();
  const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(Number(req.params.id)) as any;
  if (!backup) {
    res.status(404).json({ success: false, error: 'Backup not found' });
    return;
  }
  if (!fs.existsSync(backup.file_path)) {
    res.status(404).json({ success: false, error: 'Backup file not found on disk' });
    return;
  }
  res.download(backup.file_path, backup.filename);
});

// Restore from backup
backupRouter.post('/:id/restore', (req, res) => {
  const db = getDb();
  const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(Number(req.params.id)) as any;
  if (!backup) {
    res.status(404).json({ success: false, error: 'Backup not found' });
    return;
  }
  if (!fs.existsSync(backup.file_path)) {
    res.status(404).json({ success: false, error: 'Backup file not found on disk' });
    return;
  }

  try {
    const raw = fs.readFileSync(backup.file_path, 'utf-8');
    const data = JSON.parse(raw);

    if (!data.version || !data.knowledge_points) {
      res.status(400).json({ success: false, error: 'Invalid backup format' });
      return;
    }

    // Clear all data
    db.exec(`
      DELETE FROM knowledge_tags;
      DELETE FROM tags;
      DELETE FROM outline_items;
      DELETE FROM knowledge_points;
      DELETE FROM knowledge_fts;
    `);

    // Restore tags first
    const insertTag = db.prepare('INSERT OR IGNORE INTO tags (id, name, color, created_at) VALUES (?, ?, ?, ?)');
    for (const t of (data.tags || [])) {
      insertTag.run(t.id, t.name, t.color, t.created_at);
    }

    // Restore knowledge points
    const insertKp = db.prepare(`
      INSERT INTO knowledge_points (id, uuid, title, content, category, source, source_url, tags_csv, word_count, char_count, is_favorite, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const kp of data.knowledge_points) {
      insertKp.run(kp.id, kp.uuid, kp.title, kp.content, kp.category, kp.source, kp.source_url, kp.tags_csv, kp.word_count, kp.char_count, kp.is_favorite, kp.created_at, kp.updated_at);
    }

    // Restore outline
    const insertOutline = db.prepare('INSERT OR IGNORE INTO outline_items (id, knowledge_id, level, heading_text, anchor_id, number_path, sort_order, parent_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (const o of (data.outline_items || [])) {
      insertOutline.run(o.id, o.knowledge_id, o.level, o.heading_text, o.anchor_id, o.number_path, o.sort_order, o.parent_id);
    }

    // Restore knowledge_tags
    const insertKt = db.prepare('INSERT OR IGNORE INTO knowledge_tags (knowledge_id, tag_id) VALUES (?, ?)');
    for (const kt of (data.knowledge_tags || [])) {
      insertKt.run(kt.knowledge_id, kt.tag_id);
    }

    // Rebuild FTS
    db.exec(`
      INSERT INTO knowledge_fts(knowledge_fts) VALUES('rebuild');
    `);

    res.json({
      success: true,
      data: {
        restored: true,
        knowledgePoints: data.knowledge_points.length,
        tags: data.tags.length,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: `Restore failed: ${err.message}` });
  }
});

// Delete backup
backupRouter.delete('/:id', (req, res) => {
  const db = getDb();
  const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(Number(req.params.id)) as any;
  if (!backup) {
    res.status(404).json({ success: false, error: 'Backup not found' });
    return;
  }

  if (fs.existsSync(backup.file_path)) {
    fs.unlinkSync(backup.file_path);
  }
  db.prepare('DELETE FROM backups WHERE id = ?').run(backup.id);
  res.json({ success: true, data: { deleted: true } });
});
