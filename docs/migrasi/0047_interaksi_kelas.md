# Migrasi D1 0047: Interaksi Kelas (Jajak Pendapat, Jawaban Terbuka, Curah Pendapat)

Menambah tabel `edu_live`: satu baris per sesi Interaksi Kelas guru PRO. Baris dibuat saat guru menekan **Mulai sesi** dan diisi ringkasan hasil **sekali** saat sesi berakhir (oleh guru, atau otomatis setelah 90 menit). Selama sesi berjalan, suara dan jawaban murid hanya ada di Durable Object `LiveRoom`, tidak di D1. Riwayat dihapus otomatis setelah 365 hari oleh cron harian, dan ikut terhapus saat akun guru dihapus.

Worker juga membuat tabel ini sendiri bila belum ada (`CREATE TABLE IF NOT EXISTS`), jadi migrasi aman dijalankan sebelum atau sesudah deploy dan aman diulang.

## SQL

```sql
CREATE TABLE IF NOT EXISTS edu_live (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  code TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  qn INTEGER NOT NULL DEFAULT 0,
  cap INTEGER NOT NULL DEFAULT 40,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  ended_at INTEGER,
  peak INTEGER NOT NULL DEFAULT 0,
  responses INTEGER NOT NULL DEFAULT 0,
  stats TEXT,
  summary TEXT
);
CREATE INDEX IF NOT EXISTS edu_live_uid_idx ON edu_live (uid, created_at);
CREATE INDEX IF NOT EXISTS edu_live_code_idx ON edu_live (code) WHERE ended_at IS NULL;
```

## Langkah manual

1. Cloudflare Dashboard, Workers & Pages, D1, database `rutusdev-edu`, tab **Console**.
2. Tempel blok SQL di atas, tekan **Execute**. Aman diulang.
3. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.
4. Deploy Worker (`npm run deploy`). `wrangler.jsonc` sudah memuat binding Durable Object `LIVE_ROOM` (kelas `LiveRoom`, tag migrasi `v2-live-room`, SQLite) dan pembatas laju `RATE_LIMITER_LIVE` (namespace 2013). Tidak ada Secret baru.

## Cara mengembalikan

```sql
DROP INDEX IF EXISTS edu_live_code_idx;
DROP INDEX IF EXISTS edu_live_uid_idx;
DROP TABLE IF EXISTS edu_live;
```

Untuk mematikan fiturnya tanpa menghapus data, hapus binding `LIVE_ROOM` dari `wrangler.jsonc` lalu deploy: API mengembalikan 503 "Interaksi Kelas belum aktif di server". Kelas Durable Object jangan dihapus dari daftar `migrations` yang sudah terpasang; untuk membuangnya permanen tambahkan tag baru berisi `deleted_classes: ["LiveRoom"]`.
