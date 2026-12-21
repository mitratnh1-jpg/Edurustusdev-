UPDATE edu_game_settings
SET value_json = '["platform","sort-match","mystery-escape","quiz-racing","mystery-island-3d"]',
    updated_at = '2026-12-19T00:00:00.000Z'
WHERE key = 'enabled_genres';

INSERT OR IGNORE INTO edu_game_templates (id, name, description, theme, tier, config_json, active, sort_order, version, updated_at) VALUES
  ('tpl-island-3d', 'Pulau Misteri 3D', 'Prototype mode 3D Three.js: jelajahi pantai, reruntuhan hutan, dan puncak mercusuar.', 'nusantara', 'free', '{"genre":"mystery-island-3d","theme":"nusantara","worldWidth":2500,"islandQuality":"seimbang"}', 1, 9, 1, '2026-12-19T00:00:00.000Z');
