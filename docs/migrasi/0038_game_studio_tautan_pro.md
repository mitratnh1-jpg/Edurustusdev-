# Migrasi D1 0038 — Game Studio: tautan tugas PRO bertoken

Menambah dua tabel untuk tautan tugas PRO dan sesi murid, lalu menambahkan batas `links` dan `link_sessions` ke `edu_game_settings.tier_limits`. Aditif: tabel lama tidak diubah. Worker tetap jalan bila migrasi belum dijalankan (kuota sesi tautan dibaca 0, tautan belum bisa dibuat), tetapi jalankan migrasi ini **sebelum** guru memakai tautan tugas.

- `edu_game_links`: satu baris per tautan. Token hanya disimpan sebagai SHA-256 (`token_hash`) dan 4 huruf awal (`token_hint`). Kode akses kelas disimpan sebagai SHA-256 dari `id:KODE`.
- `edu_game_link_sessions`: satu baris per murid per perangkat (`UNIQUE (link_id, client_key)`). Token sesi hanya disimpan sebagai SHA-256.

## SQL

```sql
CREATE TABLE IF NOT EXISTS edu_game_links (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL REFERENCES edu_games(id) ON DELETE CASCADE,
  uid TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  token_hint TEXT NOT NULL,
  title TEXT NOT NULL,
  config_snapshot TEXT NOT NULL,
  access_code_hash TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  max_sessions INTEGER NOT NULL DEFAULT 100 CHECK (max_sessions BETWEEN 1 AND 1000),
  sessions_count INTEGER NOT NULL DEFAULT 0,
  results_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  rotated_at TEXT,
  expires_at TEXT NOT NULL,
  closed_at TEXT
);
CREATE INDEX IF NOT EXISTS edu_game_links_uid_idx ON edu_game_links (uid, status, created_at);
CREATE INDEX IF NOT EXISTS edu_game_links_exp_idx ON edu_game_links (status, expires_at);

CREATE TABLE IF NOT EXISTS edu_game_link_sessions (
  id TEXT PRIMARY KEY,
  link_id TEXT NOT NULL REFERENCES edu_game_links(id) ON DELETE CASCADE,
  uid TEXT NOT NULL,
  client_key TEXT NOT NULL,
  player_name TEXT NOT NULL,
  class_name TEXT NOT NULL DEFAULT '',
  token_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'expired')),
  answered_json TEXT NOT NULL DEFAULT '{}',
  score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  stars_collected INTEGER NOT NULL DEFAULT 0,
  missions_total INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  expires_at TEXT NOT NULL,
  UNIQUE (link_id, client_key)
);
CREATE INDEX IF NOT EXISTS edu_game_link_sessions_link_idx ON edu_game_link_sessions (link_id, started_at);
CREATE INDEX IF NOT EXISTS edu_game_link_sessions_uid_idx ON edu_game_link_sessions (uid, started_at);
CREATE INDEX IF NOT EXISTS edu_game_link_sessions_exp_idx ON edu_game_link_sessions (status, expires_at);

UPDATE edu_game_settings
SET value_json = json_set(value_json,
  '$.free.links', 0, '$.free.link_sessions', 0,
  '$.terbatas.links', 1, '$.terbatas.link_sessions', 30,
  '$.pro.links', 10, '$.pro.link_sessions', 200,
  '$.solo.links', 5, '$.solo.link_sessions', 100,
  '$.class.links', 5, '$.class.link_sessions', 200),
  updated_at = '2026-12-20T00:00:00.000Z'
WHERE key = 'tier_limits' AND json_valid(value_json);
```

## Cara menempelkan manual di console D1

1. Pastikan 0034 sampai 0037 sudah dijalankan.
2. Buka Cloudflare Dashboard → Workers & Pages → D1 → database Rutusdev Edu → tab **Console**.
3. Tempel seluruh blok SQL di atas, lalu tekan **Execute**.
4. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.

## Cara mengembalikan

Menghapus semua tautan tugas dan hasil murid dari tautan itu. Unduh CSV hasil lebih dulu bila masih diperlukan.

```sql
DROP TABLE IF EXISTS edu_game_link_sessions;
DROP TABLE IF EXISTS edu_game_links;
UPDATE edu_game_settings
SET value_json = json_remove(value_json,
  '$.free.links', '$.free.link_sessions', '$.terbatas.links', '$.terbatas.link_sessions',
  '$.pro.links', '$.pro.link_sessions', '$.solo.links', '$.solo.link_sessions',
  '$.class.links', '$.class.link_sessions')
WHERE key = 'tier_limits' AND json_valid(value_json);
```
