CREATE TABLE IF NOT EXISTS edu_pages (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  app TEXT NOT NULL,
  title TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_pages_uid_idx ON edu_pages (uid, updated_at);
