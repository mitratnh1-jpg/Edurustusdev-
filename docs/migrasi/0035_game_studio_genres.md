# Migrasi D1 0035 — Game Studio multi-genre

Menyalakan genre Sort & Match, Mystery Escape, dan Quiz Racing serta menambah tiga template contoh. Aditif dan aman dijalankan ulang (`INSERT OR IGNORE`).

## SQL

```sql
INSERT OR IGNORE INTO edu_game_settings (key, value_json, updated_at) VALUES
  ('enabled_genres', '["platform","sort-match","mystery-escape","quiz-racing"]', '2026-12-19T00:00:00.000Z');

INSERT OR IGNORE INTO edu_game_templates (id, name, description, theme, tier, config_json, active, sort_order, version, updated_at) VALUES
  ('tpl-sort-jaringan', 'Klasifikasi Jaringan', 'Kelompokkan kartu konsep perangkat keras, lunak, dan jaringan ke kategori yang tepat.', 'sekolah', 'free', '{"genre":"sort-match","theme":"sekolah","worldWidth":1950}', 1, 6, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-escape-lab', 'Ruang Lab Misteri', 'Jelajahi 3 ruang terkunci, kumpulkan petunjuk, dan pecahkan teka-teki untuk keluar.', 'laboratorium', 'free', '{"genre":"mystery-escape","theme":"laboratorium","worldWidth":1950}', 1, 7, 1, '2026-12-19T00:00:00.000Z'),
  ('tpl-race-english', 'Balap Kosakata', 'Pacu kendaraan di lintasan 3 jalur dan jawab kuis checkpoint untuk mengaktifkan turbo.', 'nusantara', 'free', '{"genre":"quiz-racing","theme":"nusantara","worldWidth":1950}', 1, 8, 1, '2026-12-19T00:00:00.000Z');
```

## Cara menempelkan manual di console D1

1. Buka Cloudflare Dashboard → Workers & Pages → D1 → database Rutusdev Edu → tab **Console**.
2. Pastikan migrasi sebelumnya sudah dijalankan berurutan (0034, 0035, 0036).
3. Tempel seluruh blok SQL di atas, lalu tekan **Execute**.
4. Atau dari terminal: `npx wrangler d1 migrations apply <nama-db> --remote`.

Template yang sudah dipakai game guru tidak ikut dihapus agar data guru tetap utuh.

## Cara mengembalikan

```sql
DELETE FROM edu_game_templates WHERE id IN ('tpl-sort-jaringan', 'tpl-escape-lab', 'tpl-race-english')
  AND id NOT IN (SELECT template_id FROM edu_games);
DELETE FROM edu_game_settings WHERE key = 'enabled_genres';
```
