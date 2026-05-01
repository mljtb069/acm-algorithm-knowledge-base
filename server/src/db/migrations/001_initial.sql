PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS knowledge_points (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid        TEXT    UNIQUE NOT NULL,
    title       TEXT    NOT NULL,
    content     TEXT    NOT NULL DEFAULT '',
    category    TEXT    DEFAULT 'Uncategorized',
    source      TEXT    DEFAULT 'manual',
    source_url  TEXT,
    tags_csv    TEXT    DEFAULT '',
    word_count  INTEGER DEFAULT 0,
    char_count  INTEGER DEFAULT 0,
    is_favorite INTEGER DEFAULT 0,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS outline_items (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    knowledge_id    INTEGER NOT NULL,
    level           INTEGER NOT NULL CHECK(level BETWEEN 1 AND 6),
    heading_text    TEXT    NOT NULL,
    anchor_id       TEXT    NOT NULL,
    number_path     TEXT    NOT NULL,
    sort_order      INTEGER NOT NULL,
    parent_id       INTEGER,
    FOREIGN KEY (knowledge_id)
        REFERENCES knowledge_points(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id)
        REFERENCES outline_items(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS tags (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    UNIQUE NOT NULL,
    color       TEXT    NOT NULL DEFAULT '#3b82f6',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS knowledge_tags (
    knowledge_id INTEGER NOT NULL,
    tag_id       INTEGER NOT NULL,
    PRIMARY KEY (knowledge_id, tag_id),
    FOREIGN KEY (knowledge_id)
        REFERENCES knowledge_points(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id)
        REFERENCES tags(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS backups (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    filename    TEXT    NOT NULL,
    file_path   TEXT    NOT NULL,
    file_size   INTEGER,
    entry_count INTEGER,
    type        TEXT    NOT NULL DEFAULT 'manual',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- FTS5 virtual table
CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(
    title,
    content,
    content='knowledge_points',
    content_rowid='id',
    tokenize='unicode61 remove_diacritics 1'
);

-- FTS sync triggers
CREATE TRIGGER IF NOT EXISTS knowledge_fts_insert AFTER INSERT ON knowledge_points BEGIN
    INSERT INTO knowledge_fts(rowid, title, content)
    VALUES (new.id, new.title, new.content);
END;

CREATE TRIGGER IF NOT EXISTS knowledge_fts_delete AFTER DELETE ON knowledge_points BEGIN
    INSERT INTO knowledge_fts(knowledge_fts, rowid, title, content)
    VALUES ('delete', old.id, old.title, old.content);
END;

CREATE TRIGGER IF NOT EXISTS knowledge_fts_update AFTER UPDATE ON knowledge_points BEGIN
    INSERT INTO knowledge_fts(knowledge_fts, rowid, title, content)
    VALUES ('delete', old.id, old.title, old.content);
    INSERT INTO knowledge_fts(rowid, title, content)
    VALUES (new.id, new.title, new.content);
END;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kp_category    ON knowledge_points(category);
CREATE INDEX IF NOT EXISTS idx_kp_favorite    ON knowledge_points(is_favorite);
CREATE INDEX IF NOT EXISTS idx_kp_updated     ON knowledge_points(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_kp_created     ON knowledge_points(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outline_kp     ON outline_items(knowledge_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_outline_parent ON outline_items(parent_id);
CREATE INDEX IF NOT EXISTS idx_kt_tag         ON knowledge_tags(tag_id);
