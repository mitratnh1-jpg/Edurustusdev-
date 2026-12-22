CREATE TABLE IF NOT EXISTS edu_live (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  code TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  qn INTEGER NOT NULL DEFAULT 0,
  cap INTEGER NOT NULL DEFAULT 40,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  ended_at INTEGER,
  peak INTEGER NOT NULL DEFAULT 0,
  responses INTEGER NOT NULL DEFAULT 0,
  stats TEXT,
  summary TEXT
);
CREATE INDEX IF NOT EXISTS edu_live_uid_idx ON edu_live (uid, created_at);
CREATE INDEX IF NOT EXISTS edu_live_code_idx ON edu_live (code) WHERE ended_at IS NULL;
