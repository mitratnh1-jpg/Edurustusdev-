# Migrasi D1 0048: Ruang Nusantara (bermain bersama)

Menambah tabel `edu_game_room_hasil`: satu baris ringkasan per ruang Nusantara. Baris ditulis **sekali** saat ruang berakhir (oleh guru, atau otomatis saat waktunya habis). Selama ruang berjalan, jawaban dan peringkat hanya ada di Durable Object `EkspedisiRoom`, tidak di D1. Baris dihapus otomatis setelah 180 hari dan ikut terhapus saat akun guru dihapus atau sudah lama berakhir.

Ruangnya sendiri memakai tabel lama `edu_game_rooms`, sehingga jatah sesi bulanan dan sesi tambahan yang sudah dibeli tetap berlaku.

Worker juga membuat tabel ini sendiri bila belum ada, jadi migrasi aman dijalankan sebelum atau sesudah deploy dan aman diulang.

## SQL

```sql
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
```

## Langkah manual

1. Cloudflare Dashboard, Workers & Pages, D1, database `rutusdev-edu`, tab **Console**.
2. Tempel blok SQL di atas, tekan **Execute**. Aman diulang.
3. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.
4. Deploy Worker (`npm run deploy`). `wrangler.jsonc` sudah memuat binding Durable Object `EKSPEDISI_ROOM` (kelas `EkspedisiRoom`, tag migrasi `v3-ekspedisi-room`, SQLite). Tidak ada Secret baru.

## Cara mengembalikan

```sql
DROP INDEX IF EXISTS edu_game_room_hasil_waktu_idx;
DROP INDEX IF EXISTS edu_game_room_hasil_uid_idx;
DROP TABLE IF EXISTS edu_game_room_hasil;
```

Untuk mematikan fiturnya tanpa menghapus data, matikan sakelar **Ruang Nusantara** di admin, bagian Biaya operasional. Kelas Durable Object jangan dihapus dari daftar `migrations` yang sudah terpasang; untuk membuangnya permanen tambahkan tag baru berisi `deleted_classes: ["EkspedisiRoom"]`.
