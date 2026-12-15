# Patch SADIRA PRO dan MANDIRI sesuai spesifikasi teknis 1.0

## Ringkasan

- **Portal** `/tools/sadira/`: dua pilihan layanan (PRO dan MANDIRI) dengan perbandingan singkat. Launcher deployment MANDIRI tetap ada. Panduan instalasi diperbarui ke versi 2.
- **SADIRA MANDIRI 2.0.0** (`Code.gs`, `Index.html`, `Qr.html` baru): sheet CONFIG/CLASSES/SESSIONS/TICKETS/EVENTS; sesi per kelas dengan QR berkode acak dan masa berlaku; hash untuk kode sesi, token tiket, dan PIN; nomor diterbitkan di dalam LockService; status tiket `waiting/called/serving/completed/skipped/cancelled` dan status sesi `draft/open/paused/closed/expired`; satu tiket aktif per perangkat; pembatasan percobaan salah; menu Google Sheets untuk inisialisasi, PIN, kelas, pemeriksaan konfigurasi, dan retensi. Juga memperbaiki bug versi 1: parameter URL dibaca dari `location.search`, padahal Web App Apps Script berjalan di iframe.
- **SADIRA PRO**: skema Supabase (`supabase/migrations/…_sadira_pro.sql`) dengan RLS, skema privat, dan RPC `security definer` untuk registrasi guru, verifikasi admin (wajib MFA `aal2`), penugasan kelas, sesi, tiket atomik (penguncian baris + unique), panggilan, penutupan, audit, rate limit, dan retensi. Frontend statis `/tools/sadira/pro/` (tanpa dependensi baru) untuk orang tua, guru, dan Admin Pusat. Aktif setelah `pro/config.js` diisi URL proyek dan publishable key.
- Tutorial `/apps/sadira/`, README MANDIRI, dan catatan teknis `docs/SADIRA.md` diperbarui. Uji baru: `npm run test:sadira`.
- CSP aset statis (`web/public/_headers`) menambah `https://*.supabase.co` pada `connect-src` agar halaman PRO dapat memanggil Supabase.

## Migrasi D1

Ada: `migrations/0020_sadira_pro_mandiri.sql` hanya memperbarui teks katalog baris `sadira` (tanpa tabel/kolom baru). Panduan manual dan rollback: `docs/migrasi/0020_sadira_pro_mandiri.md`. Migrasi Supabase terpisah dan dijalankan di proyek Supabase PRO (lihat `docs/SADIRA.md`).

## Dampak beban server

Tidak ada endpoint Worker, query D1 runtime, cron, atau polling baru. Halaman PRO/MANDIRI adalah aset statis. Beban PRO di Supabase, beban MANDIRI di kuota Google pemilik deployment. Status diperbarui manual.

## Uji

- Lulus: `npm run test:sadira`, `npx tsc -p worker`, `npx vite build web`.
- Lulus: migrasi Supabase + skenario smoke di PostgreSQL 16 lokal dengan stub `auth`; 40 pendaftaran paralel menghasilkan nomor 1–40 tanpa duplikat.
- Lulus: uji tampilan Playwright 320 px dan 1280 px (portal, PRO dengan Supabase tiruan, MANDIRI dengan `google.script.run` tiruan) tanpa elemen meluap dan tanpa error konsol.
- `npm run typecheck` gagal pada 4 error yang sudah ada sebelum patch (`web/src/learning-media-studio/main.tsx`, `web/src/perangkat-ajar/materi/utils/materiHtml.ts`); berkas tersebut tidak diubah.
- Belum diuji: proyek Supabase sungguhan (Auth, email, MFA) dan deployment Apps Script sungguhan.

## Perintah Codespace

```
unzip -o PATCH-SADIRA-PRO-MANDIRI.zip && rm PATCH-SADIRA-PRO-MANDIRI.zip && git add -A && git commit -m "SADIRA: portal PRO/MANDIRI, MANDIRI 2.0, fondasi PRO Supabase" && git push
```
