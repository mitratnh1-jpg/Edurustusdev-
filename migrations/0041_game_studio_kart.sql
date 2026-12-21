UPDATE edu_game_settings
SET value_json = json_insert(
      json_insert(
        json_insert(value_json, '$.pro.genres[#]', 'kart-racing'),
        '$.solo.genres[#]', 'kart-racing'),
      '$.class.genres[#]', 'kart-racing'),
    updated_at = '2026-12-21T00:00:00.000Z'
WHERE key = 'tier_limits' AND value_json NOT LIKE '%kart-racing%';

UPDATE edu_game_settings
SET value_json = json_insert(value_json, '$[#]', 'kart-racing'),
    updated_at = '2026-12-21T00:00:00.000Z'
WHERE key = 'enabled_genres' AND value_json NOT LIKE '%kart-racing%';
