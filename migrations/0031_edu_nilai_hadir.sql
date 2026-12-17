CREATE TABLE IF NOT EXISTS edu_grade_links (
  uid TEXT NOT NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  collector TEXT NOT NULL,
  title TEXT NOT NULL,
  class_id TEXT NOT NULL,
  class_name TEXT NOT NULL,
  kolom TEXT NOT NULL,
  auto INTEGER NOT NULL DEFAULT 0,
  synced_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (uid, kind, ref)
);
