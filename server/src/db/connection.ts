import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const dir = path.dirname(config.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Detect and recover from previous force-kill (taskkill /f)
    const walPath = config.dbPath + '-wal';
    const shmPath = config.dbPath + '-shm';
    const hadCrash = fs.existsSync(walPath) || fs.existsSync(shmPath);
    if (hadCrash) {
      console.log('[db] Detected WAL files from previous crash, will recover...');
    }

    db = new Database(config.dbPath);
    db.pragma('encoding = "UTF-8"');
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    // Recover from crash: flush WAL to main DB, then truncate WAL
    if (hadCrash) {
      try {
        db.pragma('wal_checkpoint(TRUNCATE)');
        console.log('[db] WAL checkpoint complete — crash recovery succeeded');
      } catch (err: any) {
        console.error('[db] WAL checkpoint warning:', err.message);
      }
    }
  }
  return db;
}

export function closeDb(): void {
  if (db) {
    try {
      // Flush WAL before closing so next start is clean
      db.pragma('wal_checkpoint(TRUNCATE)');
    } catch { /* ignore */ }
    db.close();
    db = null;
  }
}
