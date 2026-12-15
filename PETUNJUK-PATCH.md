# Patch SADIRA PRO: harga Rp50.000, pembayaran Bank Mandiri, idempotensi, dan istilah umum

## Ringkasan

- **Harga PRO Rp50.000 per penggunaan.** Satu penggunaan = satu sesi antrean pengambilan rapor untuk satu kelas. Kuota berlaku per sekolah dan dipotong saat guru membuat sesi.
- **Pembayaran transfer Bank Mandiri** (a.n. HENDRA SETIAWAN, 1390021407238, sama dengan halaman donasi).
  - Guru membuat tagihan di Panel guru → bagian **Kuota dan pembayaran**.
  - Setiap tagihan punya nominal unik (`jumlah × 50.000 + 1–999`) dan kode `SDR-XXXXXX` untuk berita transfer.
  - Guru menekan **Saya sudah transfer** setelah membayar.
  - Admin mencocokkan nominal mutasi di `/admin` → SADIRA PRO → **Pembayaran Bank Mandiri**.
  - Dasbor dan lencana menu ikut menghitung pembayaran yang menunggu.
- **Idempotensi.** Kunci 128 bit per formulir dipakai untuk pembuatan tagihan, pembuatan sesi, dan pemberian kuota manual. Kunci yang sama mengembalikan hasil yang sama.
  - Konfirmasi lunas dua kali tidak menambah kuota dua kali, karena `order_id` di buku besar bersifat unik.
  - Konfirmasi wajib membawa nominal yang dicocokkan.
  - Saldo dijaga advisory lock per sekolah. Dalam uji, 12 permintaan serentak pada saldo 3 menghasilkan tepat 3 sesi.
- **Tanpa nama penyedia di teks publik.** Portal, halaman PRO, panduan, README, tutorial, katalog, dan panel `/admin` memakai istilah "database cloud".
  - Variabel Worker diganti menjadi `SADIRA_DB_URL` dan `SADIRA_DB_SECRET`.
  - `config.js` kini memakai `apiUrl`.

## Migrasi

- D1: **ada**, `migrations/0022_sadira_harga_pro.sql`. Hanya UPDATE teks katalog. Panduan: `docs/migrasi/0022_sadira_harga_pro.md`.
- Database PRO: `supabase/migrations/20261217000000_sadira_pro_billing.sql`. Migrasi ini membuat tabel `payment_orders` dan `credit_ledger`, menambah kolom `queue_sessions.create_key`, dan menambah RPC pembayaran.
  - `teacher_session_create` sekarang menerima argumen ke-5 (kunci). Halaman PRO lama tidak cocok lagi, jadi deploy situs dan migrasi bersamaan.
  - Setelah migrasi, sekolah lama bersaldo 0. Beri kuota awal lewat **Tambah kuota manual** bila perlu.

## Langkah manual

1. `npm run d1:migrate`.
2. Di SQL Editor database PRO, jalankan berurutan: `20261215000000_sadira_pro.sql`, `20261216000000_sadira_pro_admin_server.sql`, `20261217000000_sadira_pro_billing.sql` (lewati yang sudah dijalankan).
3. Simpan secret Worker dengan nama baru: `npx wrangler secret put SADIRA_DB_URL` dan `npx wrangler secret put SADIRA_DB_SECRET`. Hapus nama lama bila sempat dibuat.
4. Isi `apiUrl`, `publishableKey`, dan `turnstileSiteKey` di `web/public/tools/sadira/pro/config.js`.

Rincian ada di `docs/SADIRA.md`, bagian "Harga, kuota, dan pembayaran PRO".

## Dampak beban server

- Tidak ada endpoint publik, cron, atau polling baru.
- Guru memanggil RPC database PRO langsung.
- Panel `/admin` memanggil Worker hanya saat dibuka dan setiap kali tombol ditekan.
- Tagihan kedaluwarsa diperbarui saat data dibaca.

## Uji

- `npm run typecheck`, `npx vite build web`, `npm run test:sadira`, `npm run check:release`.
- `npm run test:smoke`, termasuk 8 uji baru pembayaran: nominal wajib bilangan bulat, tolak wajib alasan, kunci kuota manual wajib, batas jumlah, dan log aktivitas dengan ID tagihan.
- Postgres 16 lokal, tiga berkas uji:
  - `supabase/tests/sadira_pro_smoke.sql`
  - `supabase/tests/sadira_pro_server_admin.sql`
  - `supabase/tests/sadira_pro_billing.sql`
- Uji konkurensi 12 proses paralel.
- Playwright di 320, 360, dan 1280 px:
  - Kunci yang sama dikirim ulang saat tombol ditekan lagi.
  - Tidak ada elemen keluar layar dan tidak ada error JavaScript.

## Perintah Codespace

```bash
git fetch origin claude/intelligent-einstein-wdai5d
git merge origin/claude/intelligent-einstein-wdai5d
npm run d1:migrate
```
