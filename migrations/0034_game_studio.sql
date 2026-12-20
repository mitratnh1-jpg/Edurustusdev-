CREATE TABLE IF NOT EXISTS edu_game_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  theme TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'solo', 'class')),
  config_json TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS edu_games (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  template_id TEXT NOT NULL REFERENCES edu_game_templates(id),
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'Umum',
  class_name TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  theme TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 15 CHECK (duration_min BETWEEN 5 AND 90),
  config_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_games_uid_idx ON edu_games (uid, status, updated_at);

CREATE TABLE IF NOT EXISTS edu_game_rooms (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL REFERENCES edu_games(id) ON DELETE CASCADE,
  uid TEXT NOT NULL,
  code_hash TEXT NOT NULL UNIQUE,
  code_hint TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'running', 'finished', 'closed')),
  max_players INTEGER NOT NULL DEFAULT 20 CHECK (max_players BETWEEN 1 AND 100),
  duration_min INTEGER NOT NULL DEFAULT 60 CHECK (duration_min BETWEEN 5 AND 90),
  config_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL,
  started_at TEXT,
  ended_at TEXT,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_game_rooms_uid_idx ON edu_game_rooms (uid, status, created_at);
CREATE INDEX IF NOT EXISTS edu_game_rooms_code_idx ON edu_game_rooms (code_hash);
CREATE INDEX IF NOT EXISTS edu_game_rooms_exp_idx ON edu_game_rooms (expires_at);

CREATE TABLE IF NOT EXISTS edu_game_participants (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES edu_game_rooms(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  avatar TEXT NOT NULL DEFAULT 'penjelajah',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'kicked', 'finished')),
  score INTEGER NOT NULL DEFAULT 0,
  missions_done INTEGER NOT NULL DEFAULT 0,
  missions_total INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_game_participants_room_idx ON edu_game_participants (room_id, status, score DESC);

CREATE TABLE IF NOT EXISTS edu_game_sessions (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL REFERENCES edu_games(id) ON DELETE CASCADE,
  room_id TEXT REFERENCES edu_game_rooms(id) ON DELETE SET NULL,
  uid TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('solo', 'class')),
  player_id TEXT,
  player_name TEXT NOT NULL,
  token_hash TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'expired')),
  answered_json TEXT NOT NULL DEFAULT '{}',
  score INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  stars_collected INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_game_sessions_uid_idx ON edu_game_sessions (uid, started_at DESC);
CREATE INDEX IF NOT EXISTS edu_game_sessions_room_idx ON edu_game_sessions (room_id, status);

CREATE TABLE IF NOT EXISTS edu_game_results (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL REFERENCES edu_games(id) ON DELETE CASCADE,
  room_id TEXT REFERENCES edu_game_rooms(id) ON DELETE SET NULL,
  session_id TEXT NOT NULL UNIQUE REFERENCES edu_game_sessions(id) ON DELETE CASCADE,
  uid TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('solo', 'class')),
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  missions_done INTEGER NOT NULL DEFAULT 0,
  missions_total INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS edu_game_results_uid_idx ON edu_game_results (uid, completed_at DESC);
CREATE INDEX IF NOT EXISTS edu_game_results_room_idx ON edu_game_results (room_id, score DESC);
CREATE INDEX IF NOT EXISTS edu_game_results_age_idx ON edu_game_results (completed_at);

CREATE TABLE IF NOT EXISTS edu_game_usage (
  uid TEXT NOT NULL,
  month TEXT NOT NULL,
  solo_sessions INTEGER NOT NULL DEFAULT 0,
  class_sessions INTEGER NOT NULL DEFAULT 0,
  rooms_created INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (uid, month)
);

CREATE TABLE IF NOT EXISTS edu_game_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO edu_game_settings (key, value_json, updated_at) VALUES
  ('module_enabled', 'true', '2026-12-19T00:00:00.000Z'),
  ('tier_limits', '{"free":{"games":1,"templates":2,"monthly_sessions":20,"multiplayer":false,"max_players":1,"active_rooms":0,"room_minutes":0},"solo":{"games":5,"templates":5,"monthly_sessions":300,"multiplayer":false,"max_players":1,"active_rooms":0,"room_minutes":0},"class":{"games":5,"templates":5,"monthly_sessions":600,"multiplayer":true,"max_players":20,"active_rooms":1,"room_minutes":90}}', '2026-12-19T00:00:00.000Z'),
  ('pricing_idr', '{"free":0,"solo":10000,"class":25000,"cap_30":5000,"cap_40":9000,"cap_50":13000,"cap_100":25000}', '2026-12-19T00:00:00.000Z');

INSERT OR IGNORE INTO edu_game_templates (id, name, description, theme, tier, config_json, active, sort_order, version, updated_at) VALUES
  ('tpl-hutan', 'Petualangan Hutan', 'Eksplorasi platform bertingkat di hutan tropis dengan pos tantangan dan bintang pengetahuan.', 'hutan', 'free', '{"theme":"hutan","worldWidth":2200}', 1, 1, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-sekolah', 'Misi Sekolah', 'Lompati koridor dan perpustakaan sekolah untuk membuka peti soal dan gerbang akhir.', 'sekolah', 'free', '{"theme":"sekolah","worldWidth":2200}', 1, 2, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-bengkel', 'Bengkel Produktif', 'Lintasan praktik kejuruan untuk mengenali alat, K3, dan urutan kerja bengkel.', 'bengkel', 'solo', '{"theme":"bengkel","worldWidth":2300}', 1, 3, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-lab', 'Laboratorium Sains', 'Jelajahi rak eksperimen dan pos observasi dengan tantangan konsep IPA.', 'laboratorium', 'solo', '{"theme":"laboratorium","worldWidth":2300}', 1, 4, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-nusantara', 'Pulau Nusantara', 'Petualangan jembatan pulau dan gapura budaya untuk tantangan lintas mata pelajaran.', 'nusantara', 'solo', '{"theme":"nusantara","worldWidth":2400}', 1, 5, 1, '2026-12-19T00:00:00.000Z');
