# Patch tampilan SADIRA mengikuti Lesson Planner

## Ringkasan

- `web/public/tools/sadira/app.css`: tema disamakan dengan Lesson Planner (warna, font, tombol, pill, hero gelap bertitik, kartu). Kelas lama dipertahankan sehingga `app.js` portal dan PRO tidak berubah.
- `web/public/tools/sadira/index.html` dan `pro/index.html`: header baru berisi logo Rutusdev Edu dan nama aplikasi; footer gelap berisi pill "developed by @hndx07", teks gratis/open source, tautan privasi, dan tombol donasi ke `/donasi/`. Font Inter, Space Grotesk, dan JetBrains Mono dimuat dari Google Fonts (sudah diizinkan CSP).
- `web/public/tools/sadira/Index.html` (MANDIRI): hanya palet warna yang diselaraskan. Pemasang lama tidak wajib memperbarui.
- `docs/SADIRA.md`: bagian Tampilan.

## Migrasi D1

Tidak ada.

## Dampak beban server

Tidak ada. Hanya aset statis. Tidak ada endpoint, query, cron, atau polling baru.

## Uji

- `npm run test:sadira`, `npm run typecheck`, `npx vite build web`: lulus.
- Playwright 320 px dan 1280 px untuk portal dan PRO: tidak ada elemen keluar layar, tidak ada error JavaScript.

## Perintah Codespace

```bash
unzip -o sadira-ui.zip && rm sadira-ui.zip
git add -A
git commit -m "SADIRA: tampilan mengikuti Lesson Planner, logo di header, footer donasi"
git push
```
