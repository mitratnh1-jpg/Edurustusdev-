# Patch SADIRA: tampilan Lesson Planner, teks mentah, login PRO dengan Turnstile

## Ringkasan

- **Tampilan** portal dan PRO mengikuti Lesson Planner: header berlogo Rutusdev Edu, hero gelap, footer gelap dengan tombol donasi ke `/donasi/`. `Index.html` MANDIRI hanya diselaraskan warnanya.
- **Teks mentah diperbaiki**:
  - `/apps/sadira/` menampilkan `##` dan daftar yang menyatu karena baris baru hilang saat SQL 0020 ditempel di Console D1. Migrasi `0021` menulis ulang teks dengan `char(10)`.
  - `README.md` tampil sebagai Markdown mentah dengan huruf rusak. Diganti halaman HTML `/tools/sadira/panduan/`; README tetap ada untuk pengembang dan kini diberi `charset=utf-8`.
  - Tautan `Code.gs`, `Index.html`, `Qr.html` membuka kode mentah. Kini tersedia tombol **Salin kode** dan **Unduh** di langkah instalasi; berkas yang dibuka langsung dikirim sebagai unduhan `text/plain`.
- **Login PRO** dibuat ulang: kartu terbelah dengan panel biru melengkung, logo, tombol lihat kata sandi, ulangi kata sandi dan persetujuan ketentuan saat daftar, serta **Cloudflare Turnstile**. Token diverifikasi oleh fitur CAPTCHA Supabase Auth; site key diisi di `pro/config.js` (`turnstileSiteKey`), secret key hanya di dasbor Supabase.
- CSP aset statis (`web/public/_headers`) menambah `https://challenges.cloudflare.com` pada `script-src`, `frame-src`, dan `connect-src` (sebelumnya `frame-src 'none'`).

## Migrasi D1

Ada: `migrations/0021_sadira_teks_baris_baru.sql` (hanya UPDATE teks katalog `sadira`). SQL aman ditempel di Console walau baris diratakan. Langkah manual, pemeriksaan, dan rollback: `docs/migrasi/0021_sadira_teks_baris_baru.md`.

## Langkah manual Turnstile

Lihat `docs/SADIRA.md` bagian SADIRA PRO langkah 7. Isi `turnstileSiteKey` dan deploy dulu, baru aktifkan captcha di Supabase.

## Dampak beban server

Tidak ada endpoint Worker, cron, atau polling baru. Tombol salin/unduh mengambil berkas statis hanya saat ditekan. Turnstile dimuat hanya di layar masuk/daftar PRO.

## Uji

- `npm run test:sadira`, `npm run typecheck`, `npx tsc -p worker`, `npx vite build web`, `npm run test:smoke`.
- Migrasi 0021 diuji di SQLite setelah baris baru 0020 sengaja diratakan: deskripsi, 10 fitur, dan 6 FAQ terpecah benar.
- Playwright 320/768/1280 px: portal (salin kode menghasilkan isi `Index.html` utuh, unduh `Code.gs`), halaman panduan, dan login PRO (tombol nonaktif sebelum Turnstile, token terkirim sebagai `gotrue_meta_security.captcha_token`). Tidak ada elemen keluar layar dan tidak ada error JavaScript.

## Perintah Codespace

```bash
unzip -o sadira-patch.zip && rm sadira-patch.zip
git add -A
git commit -m "SADIRA: perbaiki teks mentah, panduan HTML, login PRO dengan Turnstile"
git push
npm run d1:migrate
```
