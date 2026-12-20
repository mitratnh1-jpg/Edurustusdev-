CREATE TABLE IF NOT EXISTS lib_authors (
  uid TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  school TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'muted', 'banned')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lib_items (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  app TEXT NOT NULL,
  data_format TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  level TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT '',
  phase TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  license TEXT NOT NULL CHECK (license IN ('pakai', 'adaptasi', 'pribadi')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'rejected', 'withdrawn', 'removed')),
  version INTEGER NOT NULL DEFAULT 1,
  pkg_bytes INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  preview TEXT NOT NULL DEFAULT '[]',
  source_item TEXT,
  uses INTEGER NOT NULL DEFAULT 0,
  favs INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lib_items_new_idx ON lib_items (status, published_at);
CREATE INDEX IF NOT EXISTS lib_items_app_idx ON lib_items (status, app, published_at);
CREATE INDEX IF NOT EXISTS lib_items_level_idx ON lib_items (status, level, published_at);
CREATE INDEX IF NOT EXISTS lib_items_pop_idx ON lib_items (status, uses);
CREATE INDEX IF NOT EXISTS lib_items_uid_idx ON lib_items (uid, updated_at);
CREATE INDEX IF NOT EXISTS lib_items_queue_idx ON lib_items (status, updated_at);

CREATE TABLE IF NOT EXISTS lib_uses (
  item TEXT NOT NULL,
  uid TEXT NOT NULL,
  version INTEGER NOT NULL,
  at TEXT NOT NULL,
  PRIMARY KEY (item, uid)
);
CREATE INDEX IF NOT EXISTS lib_uses_uid_idx ON lib_uses (uid, at);

CREATE TABLE IF NOT EXISTS lib_favorites (
  uid TEXT NOT NULL,
  item TEXT NOT NULL,
  at TEXT NOT NULL,
  PRIMARY KEY (uid, item)
);
CREATE INDEX IF NOT EXISTS lib_favorites_item_idx ON lib_favorites (item);

CREATE TABLE IF NOT EXISTS lib_reports (
  id TEXT PRIMARY KEY,
  item TEXT NOT NULL,
  uid TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('hak_cipta', 'tidak_pantas', 'salah_isi', 'data_pribadi', 'spam', 'lain')),
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done', 'dismissed')),
  created_at TEXT NOT NULL,
  UNIQUE (item, uid)
);
CREATE INDEX IF NOT EXISTS lib_reports_open_idx ON lib_reports (status, created_at);

CREATE TABLE IF NOT EXISTS lib_settings (
  key TEXT PRIMARY KEY,
  value INTEGER NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lib_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  item TEXT,
  detail TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lib_audit_actor_idx ON lib_audit (actor, action, at);
CREATE INDEX IF NOT EXISTS lib_audit_item_idx ON lib_audit (item, at);
