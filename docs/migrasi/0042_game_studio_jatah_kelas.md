# Migrasi D1 0042: jatah sesi ruang kelas dan kredit sesi

Menambah kolom hitungan ruang yang dimulai, kolom sumber jatah pada ruang, tabel kredit sesi tambahan, dan menyetel batas 40 murid serta jatah sesi bulanan pada `tier_limits` yang tersimpan. Aditif untuk tabel lama (hanya dua kolom baru berbawaan 0 dan kosong). Worker versi baru membutuhkan migrasi ini; jalankan sebelum merilis kode.

## SQL

```sql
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
```

## Cara menempelkan manual di console D1

1. Pastikan migrasi sampai 0041 sudah dijalankan.
2. Buka Cloudflare Dashboard, Workers & Pages, D1, database Rutusdev Edu, tab **Console**.
3. Tempel blok SQL di atas, lalu tekan **Execute**. Dua perintah `ALTER TABLE` gagal bila kolom sudah ada; itu tanda migrasi pernah dijalankan, jalankan sisanya saja.
4. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.

## Cara mengembalikan

```sql
DROP TABLE IF EXISTS edu_game_class_credits;
ALTER TABLE edu_game_usage DROP COLUMN rooms_started;
ALTER TABLE edu_game_rooms DROP COLUMN quota_source;

UPDATE edu_game_settings
SET value_json = json_set(
      json_set(value_json, '$.pro.max_players', 20),
      '$.class.max_players', 20),
    updated_at = '2026-12-21T00:00:00.000Z'
WHERE key = 'tier_limits';
```

Kunci `class_sessions_month` yang tersisa di `tier_limits` diabaikan oleh kode lama. Kredit sesi yang sudah dibeli ikut terhapus saat tabel dibuang, jadi cadangkan dulu bila sudah ada pembelian.
