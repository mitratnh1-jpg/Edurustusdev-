CREATE TABLE IF NOT EXISTS edu_ent (
  uid TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  checked_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS edu_docs (
  uid TEXT NOT NULL,
  app TEXT NOT NULL,
  slot TEXT NOT NULL,
  title TEXT NOT NULL,
  body BLOB NOT NULL,
  bytes INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (uid, app, slot)
);

CREATE TABLE IF NOT EXISTS edu_files (
  key TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_files_uid_idx ON edu_files (uid, created_at);

CREATE TABLE IF NOT EXISTS edu_collectors (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  label TEXT NOT NULL,
  admin_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_collectors_uid_idx ON edu_collectors (uid);

CREATE TABLE IF NOT EXISTS edu_quiz_cfg (
  collector TEXT NOT NULL,
  quiz_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  settings TEXT NOT NULL,
  answer_key TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  PRIMARY KEY (collector, quiz_id, version)
);

CREATE TABLE IF NOT EXISTS edu_attempts (
  id TEXT PRIMARY KEY,
  collector TEXT NOT NULL,
  kind TEXT NOT NULL,
  quiz_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  token_hash TEXT,
  name_key TEXT NOT NULL,
  name TEXT NOT NULL,
  cls TEXT NOT NULL DEFAULT '',
  num TEXT NOT NULL DEFAULT '',
  started_ms INTEGER NOT NULL,
  expires_ms INTEGER NOT NULL,
  status TEXT NOT NULL,
  result TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_attempts_name_idx ON edu_attempts (collector, quiz_id, name_key);
CREATE INDEX IF NOT EXISTS edu_attempts_time_idx ON edu_attempts (collector, created_at);
CREATE INDEX IF NOT EXISTS edu_attempts_age_idx ON edu_attempts (created_at);

CREATE TABLE IF NOT EXISTS edu_usage (
  uid TEXT NOT NULL,
  month TEXT NOT NULL,
  submissions INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (uid, month)
);
