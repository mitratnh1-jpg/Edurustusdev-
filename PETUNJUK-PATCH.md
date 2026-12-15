# Patch: teks "null" di SADIRA PRO dan editor ilustrasi

## Ringkasan

1. **SADIRA PRO: teks mentah "null".** `Element.append(null)` di peramban menulis teks "null". Ini muncul di formulir "Lengkapi pendaftaran guru" yang tampil setelah login, termasuk login Google, dan di halaman sesi orang tua. Semua `x.append(...)` di `web/public/tools/sadira/pro/app.js` kini memakai pembantu `put()`, yang membuang `null`, `undefined`, dan `false`.
2. **Editor ilustrasi (Learning Media Studio dan Lesson Planner).** Baris `[Ilustrasi]` di isi slide sekarang punya editor terstruktur, mengikuti konsep editor visual Lesson Planner. Guru bisa:
   - memilih ikon dari pustaka;
   - mengubah teks tiap ikon;
   - menggeser urutan dan menghapus ikon;
   - mengatur susunan (alur berpanah atau kumpulan), gerak, dan ukuran;
   - mengisi keterangan dan teks alternatif;
   - menghapus ilustrasi.

   Guru tidak perlu lagi menyunting kode teks. Format data tidak berubah: editor ini menulis ulang baris teks yang sama. Rinciannya ada di `docs/SLIDE-EDITOR.md`.

## Migrasi D1

Tidak ada.

## Dampak beban server

Tidak ada. Semua pemrosesan berjalan di peramban.

## Uji

Semua lulus: `npm run typecheck`, `npx vite build web`, `npm run test:media` (ditambah 4 uji urai/susun ilustrasi), `npm run test:lesson`, `npm run test:sadira`, dan `npm run test:smoke`. Pemeriksaan di peramban: formulir pendaftaran tidak lagi memuat "null", dan editor ilustrasi rapi di lebar 320 px dan 1280 px.

## Perintah setelah merge

Tidak ada.
