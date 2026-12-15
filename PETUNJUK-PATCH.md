# Patch: integrasi Hadir (presensi guru) ke Rutusdev Edu

## Ringkasan

- **Aplikasi Absenhndx** masuk sebagai **Hadir** di `/tools/hadir/`.
  - Kode ada di `web/src/hadir/`, halaman di `web/tools/hadir/index.html`.
  - Detail ada di `docs/HADIR.md`.
- **Satu akun dengan SADIRA PRO.** Hadir memakai proyek database cloud SADIRA dan config `/tools/sadira/pro/config.js`.
  - Rutusdev Edu menjadi merek utama; SADIRA dan Hadir adalah sub-produk.
  - Modal isian URL/kunci database dihapus.
- **Tampilan disamakan dengan Lesson Planner.**
  - Garis tipis, biru `#0369A1`, Space Grotesk/Inter/JetBrains Mono.
  - Tombol tutup merah, logo Rutusdev Edu, footer gelap dengan tombol donasi.
  - Tidak ada teks yang menyebut nama penyedia database.
  - Komponen cetak tidak diubah.
- **Login:** email + kata sandi dengan Turnstile, tombol "Lanjutkan dengan Google", dan mode Data Contoh.
- **Tautan wali murid lebih aman.**
  - Token dibuat lewat fungsi server dan disimpan sebagai hash sha256. Token hanya tampil sekali saat dibuat.
  - Tautan lama otomatis dicabut, dan pembuatan tautan dibatasi lajunya.
  - Ini juga memperbaiki bug: pembuatan tautan selalu gagal karena token kosong.
- **Skor risiko** diberi label indikator pendukung.
- **CSP khusus `/tools/hadir*`:** logo kop sekolah boleh berasal dari tautan gambar https.
- **Tutorial** `/apps/hadir/` ditambahkan di `worker/app-tutorial.ts`.
- **Dependensi baru** (sudah disetujui): `@supabase/supabase-js`, `@tanstack/react-query`, `qrcode`, `canvas-confetti`, plus tipe `@types/qrcode` dan `@types/canvas-confetti`.
- **Lain-lain:**
  - `npm run typecheck` kini juga memeriksa `web/src/hadir`.
  - `docs/RANCANGAN-EDU-PRO.md` menggeser sketsa skema Edu PRO ke `0025`.

## Migrasi D1

`migrations/0024_hadir.sql` menambahkan Hadir ke katalog aplikasi. Isinya ada di `docs/migrasi/0024_hadir.md`. Migrasi ini aman diulang.

```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

Rollback: `DELETE FROM applications WHERE slug = 'hadir';`

## Langkah di dashboard database cloud (proyek SADIRA)

1. Buka SQL Editor, tempel isi `supabase/migrations/20261218000000_hadir.sql`, lalu Run.
2. Buka Authentication → URL Configuration → Redirect URLs, lalu tambahkan `https://edu.rutusdev.com/tools/hadir/`.
3. Opsional, untuk branding:
   - Ganti nama proyek menjadi "Rutusdev Edu".
   - Pastikan Site URL `https://edu.rutusdev.com/`.
   - Isi nama pengirim email auth "Rutusdev Edu".

Tidak ada secret baru, dan tidak ada perubahan `wrangler.jsonc`.

## Uji yang dijalankan

| Uji | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus |
| `npx vite build web` | Lulus |
| test:smoke, test:lesson, test:media, test:sadira, test:gaya, test:worksheet, check:release | Lulus |
| `supabase/tests/hadir_smoke.sql` di PostgreSQL 16 | `HADIR: semua uji lulus` |
| Migrasi D1 di SQLite, termasuk dijalankan ulang | Lulus |
| Tangkapan layar 1280 px dan 320 px (login dan mode Data Contoh) | Tidak ada teks `null`/`undefined` dan tidak ada nama penyedia |

`test:quiz` "CSV template terbaca" masih gagal. Kegagalan ini sudah ada sebelum patch: uji mengharapkan 3 soal, sedangkan template berisi 5.

## Dampak beban server

- Worker/D1: satu baris katalog. Halaman Hadir berupa aset statis.
- Database cloud: tabel Hadir baru dengan RLS per guru. Tidak ada realtime, cron, atau polling.
