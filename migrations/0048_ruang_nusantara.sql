CREATE TABLE IF NOT EXISTS edu_game_room_hasil (
  room_id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  created_at TEXT NOT NULL,
  peak INTEGER NOT NULL DEFAULT 0,
  responses INTEGER NOT NULL DEFAULT 0,
  stats TEXT NOT NULL DEFAULT '{}',
  summary TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS edu_game_room_hasil_waktu_idx ON edu_game_room_hasil (created_at);
CREATE INDEX IF NOT EXISTS edu_game_room_hasil_uid_idx ON edu_game_room_hasil (uid);
