INSERT OR IGNORE INTO edu_game_settings (key, value_json, updated_at) VALUES
  ('enabled_genres', '["platform","sort-match","mystery-escape","quiz-racing"]', '2026-12-19T00:00:00.000Z');

INSERT OR IGNORE INTO edu_game_templates (id, name, description, theme, tier, config_json, active, sort_order, version, updated_at) VALUES
  ('tpl-sort-jaringan', 'Klasifikasi Jaringan', 'Kelompokkan kartu konsep perangkat keras, lunak, dan jaringan ke kategori yang tepat.', 'sekolah', 'free', '{"genre":"sort-match","theme":"sekolah","worldWidth":1950}', 1, 6, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-escape-lab', 'Ruang Lab Misteri', 'Jelajahi 3 ruang terkunci, kumpulkan petunjuk, dan pecahkan teka-teki untuk keluar.', 'laboratorium', 'free', '{"genre":"mystery-escape","theme":"laboratorium","worldWidth":1950}', 1, 7, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-race-english', 'Balap Kosakata', 'Pacu kendaraan di lintasan 3 jalur dan jawab kuis checkpoint untuk mengaktifkan turbo.', 'nusantara', 'free', '{"genre":"quiz-racing","theme":"nusantara","worldWidth":1950}', 1, 8, 1, '2026-12-19T00:00:00.000Z');
