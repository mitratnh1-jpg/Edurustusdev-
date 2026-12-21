ALTER TABLE edu_game_usage ADD COLUMN rooms_started INTEGER NOT NULL DEFAULT 0;
ALTER TABLE edu_game_rooms ADD COLUMN quota_source TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS edu_game_class_credits (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  sessions_total INTEGER NOT NULL CHECK (sessions_total BETWEEN 1 AND 100),
  sessions_used INTEGER NOT NULL DEFAULT 0 CHECK (sessions_used >= 0),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_game_class_credits_uid_idx ON edu_game_class_credits (uid, expires_at);

UPDATE edu_game_settings
SET value_json = json_set(
      json_set(
        json_set(
          json_set(value_json, '$.pro.max_players', 40),
          '$.class.max_players', 40),
        '$.pro.class_sessions_month', 4),
      '$.class.class_sessions_month', 20),
    updated_at = '2026-12-21T00:00:00.000Z'
WHERE key = 'tier_limits';
