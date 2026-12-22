# Migrasi D1 0044: Paket Free membuka semua game 2D

Mengubah `tier_limits.free.genres` menjadi empat game 2D (game 3D tetap PRO) dan memperbarui ringkasan, deskripsi, fitur, batasan, serta FAQ Game Studio di katalog `applications`. Tidak ada tabel atau kolom baru; aman dijalankan ulang.

## SQL

```sql
UPDATE edu_game_settings
SET value_json = json_set(value_json, '$.free.genres', json('["platform","sort-match","mystery-escape","quiz-racing"]'))
WHERE key = 'tier_limits' AND json_valid(value_json) AND json_type(value_json, '$.free') = 'object';

UPDATE applications SET summary = 'Ubah bank soal menjadi game belajar. Paket Free tanpa akun berisi semua game 2D (Adventure Quest, Sort & Match, Mystery Escape, Quiz Racing) yang bisa diunduh sebagai berkas HTML. Paket PRO menambah game 3D (Mystery Island 3D dan Kart Racing), ruang kelas, dan tautan tugas bertoken.', description_md = '# Yang bisa dilakukan' || char(10) || '' || char(10) || '- Menulis soal sekali, lalu memainkannya dalam beberapa jenis game.' || char(10) || '- Merancang soal cepat: isi mata pelajaran, kelas, dan materi, salin prompt AI, lalu tempel hasilnya.' || char(10) || '- Paket Free: semua game 2D tanpa akun. Guru mengunduh berkas HTML game; murid bermain tanpa server dan mengirim nilai lewat WhatsApp, email, atau Google Spreadsheet guru (Apps Script).' || char(10) || '- Paket PRO dan Paket Khusus Game: game 3D Mystery Island 3D dan Kart Racing, ruang kelas dengan kode, dan tautan tugas bertoken yang nilainya diperiksa server.', features_text = 'Paket Free: semua game 2D tanpa akun, unduh HTML mandiri' || char(10) || 'Kirim nilai lewat WhatsApp, email, atau Google Spreadsheet (Apps Script)' || char(10) || 'Paket PRO: game 3D Mystery Island 3D dan Kart Racing' || char(10) || 'Ruang kelas dan tautan tugas bertoken, murid tanpa akun' || char(10) || 'Rancang soal cepat dengan prompt AI dan format Markdown' || char(10) || 'Kontrol tombol atau sentuh jentik, layar penuh saat mengerjakan', limitations_md = 'Versi Free memuat game 2D; kunci jawaban ada di berkas HTML sehingga cocok untuk latihan, bukan ujian. Game 3D, ruang kelas, dan tautan tugas hanya tersedia di paket PRO.', faq_text = 'Apakah perlu akun? | Tidak untuk Paket Free (semua game 2D). Game 3D memerlukan akun PRO.' || char(10) || 'Apakah murid perlu akun? | Tidak. Murid membuka berkas atau tautan tugas dari guru, atau masuk ruang kelas dengan kode.' || char(10) || 'Bagaimana nilai sampai ke guru? | Paket Free: murid mengirim lewat WhatsApp, email, atau Google Spreadsheet guru. Paket PRO: nilai diperiksa dan disimpan server.', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = 'game-studio';
```

## Cara menempelkan manual di console D1

1. Buka Cloudflare Dashboard, Workers & Pages, D1, database Rutusdev Edu, tab **Console**.
2. Tempel blok SQL di atas, lalu tekan **Execute**. Aman dijalankan ulang.
3. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.

## Cara mengembalikan

```sql
UPDATE edu_game_settings SET value_json = json_set(value_json, '$.free.genres', json('["quiz-racing"]')) WHERE key = 'tier_limits' AND json_valid(value_json);
```
