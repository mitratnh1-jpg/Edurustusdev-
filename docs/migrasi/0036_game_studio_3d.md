# Migrasi D1 0036 — Game Studio mode 3D

Menambah genre Mystery Island 3D ke daftar genre aktif dan template `tpl-island-3d`. Aditif.

## SQL

```sql
UPDATE edu_game_settings
SET value_json = '["platform","sort-match","mystery-escape","quiz-racing","mystery-island-3d"]',
    updated_at = '2026-12-19T00:00:00.000Z'
WHERE key = 'enabled_genres';

INSERT OR IGNORE INTO edu_game_templates (id, name, description, theme, tier, config_json, active, sort_order, version, updated_at) VALUES
  ('tpl-island-3d', 'Pulau Misteri 3D', 'Prototype mode 3D Three.js: jelajahi pantai, reruntuhan hutan, dan puncak mercusuar.', 'nusantara', 'free', '{"genre":"mystery-island-3d","theme":"nusantara","worldWidth":2500,"islandQuality":"seimbang"}', 1, 9, 1, '2026-12-19T00:00:00.000Z');
```

## Cara menempelkan manual di console D1

1. Buka Cloudflare Dashboard → Workers & Pages → D1 → database Rutusdev Edu → tab **Console**.
2. Pastikan migrasi sebelumnya sudah dijalankan berurutan (0034, 0035, 0036).
3. Tempel seluruh blok SQL di atas, lalu tekan **Execute**.
4. Atau dari terminal: `npx wrangler d1 migrations apply <nama-db> --remote`.

## Cara mengembalikan

```sql
UPDATE edu_game_settings
SET value_json = '["platform","sort-match","mystery-escape","quiz-racing"]', updated_at = '2026-12-19T00:00:00.000Z'
WHERE key = 'enabled_genres';
DELETE FROM edu_game_templates WHERE id = 'tpl-island-3d' AND id NOT IN (SELECT template_id FROM edu_games);
```
