# Migrasi D1 0049: catatan keamanan

Menambah dua tabel untuk bagian **Keamanan** di admin (Edu PRO, Laporan). `keamanan_jam` berisi hitungan permintaan yang ditolak per jam tanpa alamat IP. `keamanan_ip` berisi alamat jaringan yang melewati ambang curiga, satu baris per jaringan per jam. Keduanya dihapus otomatis setelah 30 hari.

Worker membuat tabel ini sendiri bila belum ada, jadi migrasi aman dijalankan sebelum atau sesudah deploy, dan aman diulang. Cara kerja: `docs/KEAMANAN-PANTAU.md`.

## SQL

```sql
CREATE TABLE IF NOT EXISTS keamanan_jam (
  jam TEXT PRIMARY KEY,
  akses INTEGER NOT NULL DEFAULT 0,
  sering INTEGER NOT NULL DEFAULT 0,
  tebak INTEGER NOT NULL DEFAULT 0,
  pindai INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS keamanan_ip (
  jam TEXT NOT NULL,
  ip TEXT NOT NULL,
  akses INTEGER NOT NULL DEFAULT 0,
  sering INTEGER NOT NULL DEFAULT 0,
  tebak INTEGER NOT NULL DEFAULT 0,
  pindai INTEGER NOT NULL DEFAULT 0,
  negara TEXT NOT NULL DEFAULT '',
  jalur TEXT NOT NULL DEFAULT '',
  terakhir TEXT NOT NULL,
  PRIMARY KEY (jam, ip)
);
```

## Langkah manual (opsional)

1. Cloudflare Dashboard, D1, database `rutusdev-edu`, tab **Console**.
2. Tempel blok SQL di atas, tekan **Execute**.
3. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.

## Cara mengembalikan

Kembalikan kode Worker lebih dulu, lalu:

```sql
DROP TABLE IF EXISTS keamanan_ip;
DROP TABLE IF EXISTS keamanan_jam;
```
