CREATE TABLE IF NOT EXISTS admin_notif (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  ref TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_notif_created_idx ON admin_notif (created_at DESC);
CREATE TABLE IF NOT EXISTS admin_notif_state (
  email TEXT PRIMARY KEY,
  last_read TEXT NOT NULL
);
