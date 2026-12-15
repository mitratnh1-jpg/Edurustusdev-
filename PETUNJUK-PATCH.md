# Patch SADIRA: katalog tanpa rincian rekening

## Ringkasan

- Katalog `/apps/sadira/`, portal, dan tutorial tidak lagi menyebut nama bank, nama pemilik, atau nomor rekening. Teksnya cukup "transfer ke rekening bank admin Rutusdev Edu yang tertera di tagihan".
- Rincian rekening tetap muncul di tagihan pada Panel guru SADIRA PRO, karena guru perlu tahu ke mana harus transfer.
- Label tombol di Panel guru menjadi "Beli kuota lewat transfer bank".
- Tutorial SADIRA: tautan "Panduan teknis MANDIRI" kini berupa tombol garis di samping "Buka portal SADIRA". Gayanya memakai kelas `.tut-cta` di `web/public/tutorial.css`; kedua tombol turun ke baris baru di layar sempit.

- `Index.html` MANDIRI (berkas yang diunduh guru) kini punya footer Rutusdev Edu seperti kuis HTML Quiz Studio: logo, "</> developed by @hndx07", dan "♡ Donasi". Guru yang sudah memasang perlu menyalin ulang `Index.html` lalu membuat deploy versi baru.

## Migrasi D1

Ada: `migrations/0023_sadira_tanpa_rekening.sql`, hanya UPDATE teks katalog. Panduan: `docs/migrasi/0023_sadira_tanpa_rekening.md`.

## Dampak beban server

Tidak ada.

## Uji

`npm run typecheck`, `npm run test:sadira`, `npm run test:smoke`, `npm run check:release`: lulus.

## Perintah setelah merge

```bash
npm run d1:migrate
```
