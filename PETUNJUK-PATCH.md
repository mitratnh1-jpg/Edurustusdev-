# Patch SADIRA: tampilan, teks mentah, login PRO dengan Turnstile, dan Admin Pusat di /admin

## Ringkasan

- **Admin Pusat di panel /admin (satu login).** Menu baru **Aplikasi → SADIRA PRO** untuk menyetujui atau menolak pendaftar, mengelola sekolah, kelas, penugasan guru, status akun, dan retensi. Login cukup Cloudflare Access. Dasbor menampilkan kartu pemberitahuan pendaftar menunggu dengan tombol **Tinjau pendaftar**, dan menu diberi lencana angka.
  - Worker: `worker/sadira-admin.ts`, rute di `worker/admin.ts` (hanya peran admin, CSRF, rate limit, validasi daftar aksi tetap, galat disamarkan, log aktivitas).
  - Supabase: migrasi `supabase/migrations/20261216000000_sadira_pro_admin_server.sql` menambah RPC `server_admin` yang hanya bisa dipanggil `service_role` dan mencatat email admin di audit.
  - Panel: `web/src/admin/SadiraPro.tsx`, perubahan kecil di `App.tsx`, `Dashboard.tsx`, `api.ts`, `icons.tsx`, `admin.css`.
- **Tampilan** portal dan PRO mengikuti Lesson Planner, dengan logo di header dan footer donasi.
- **Teks mentah diperbaiki**: migrasi D1 `0021` (baris baru katalog `/apps/sadira/`), halaman `/tools/sadira/panduan/`, tombol Salin kode/Unduh untuk berkas Apps Script.
- **Login PRO** kartu terbelah dengan Cloudflare Turnstile (diverifikasi oleh CAPTCHA Supabase Auth).

## Migrasi D1

Ada: `migrations/0021_sadira_teks_baris_baru.sql` (hanya UPDATE teks katalog). Panduan: `docs/migrasi/0021_sadira_teks_baris_baru.md`.

## Langkah manual

1. `npm run d1:migrate`.
2. Supabase SQL Editor: jalankan `20261215000000_sadira_pro.sql` (bila belum) lalu `20261216000000_sadira_pro_admin_server.sql`.
3. Buat secret key Supabase, lalu `npx wrangler secret put SADIRA_SUPABASE_URL` dan `npx wrangler secret put SADIRA_SUPABASE_SECRET`.
4. Turnstile: isi `turnstileSiteKey` di `web/public/tools/sadira/pro/config.js`, deploy, baru aktifkan Captcha di Supabase.
5. Perketat kebijakan Cloudflare Access untuk `/admin*` (2FA / OTP, sesi singkat).

Rincian ada di `docs/SADIRA.md`.

## Dampak beban server

Satu panggilan ringan ke Supabase (`summary`) saat panel `/admin` dibuka oleh admin, dan satu panggilan per aksi. Tidak ada polling, cron, atau query D1 baru selain satu baris log per aksi.

## Uji

- `npm run typecheck`, `npx vite build web`, `npm run test:sadira`, `npm run test:smoke` (12 uji baru SADIRA PRO admin: belum dikonfigurasi, CSRF, aksi di luar daftar, UUID, validasi, pembersihan argumen, log aktivitas, penyamaran galat).
- Postgres 16 lokal: `supabase/tests/sadira_pro_server_admin.sql`. Guru tidak bisa memanggil `server_admin`, memalsukan `sadira.actor_email` ditolak, email tidak valid ditolak, aksi tak dikenal ditolak, audit mencatat email admin.
- Playwright 360 px dan 1280 px: dasbor dengan kartu pemberitahuan, halaman SADIRA PRO, persetujuan mengirim argumen yang benar. Tidak ada elemen keluar layar dan tidak ada error JavaScript.

## Perintah Codespace

```bash
unzip -o sadira-patch.zip && rm sadira-patch.zip
git add -A
git commit -m "SADIRA PRO: Admin Pusat di panel /admin dengan satu login Cloudflare Access"
git push
npm run d1:migrate
```
