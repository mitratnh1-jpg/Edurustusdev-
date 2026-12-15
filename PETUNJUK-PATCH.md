# Patch: rancangan Rutusdev Edu PRO (dokumen saja)

## Ringkasan

- Dokumen baru `docs/RANCANGAN-EDU-PRO.md` menyesuaikan PDF *Rancangan Implementasi Rutusdev Edu PRO* dengan isi repo:
  - Arsitektur Worker + D1 + R2.
  - Akun Edu terpisah dari SADIRA.
  - Harga Rp39.000 / Rp149.000 / Rp299.000.
  - Sketsa skema `0024`, API, pembayaran manual, Quiz Pro Cloud, retensi, biaya, urutan tahap, dan daftar keputusan.
- Koreksi terhadap PDF yang ditandai di dokumen:
  - Tagihan per semester/tahunan dulu, bukan bulanan, selama pembayaran masih transfer manual.
  - Login Google saja di rilis pertama, karena repo belum punya layanan email dan Better Auth adalah dependensi baru.
  - Kode unik transfer dipisah: SADIRA 1–499, Edu 500–999. Tujuannya agar nominal tagihan kedua sistem tidak tertukar di rekening yang sama.
  - Unggahan ke R2 lewat Worker, tidak lewat presigned URL.
  - Payload D1 dibatasi karena batas ukuran baris.
- `docs/QUIZ-STUDIO.md` kini menautkan ke rancangan tersebut.

## Migrasi D1

Tidak ada. Belum ada kode.

## Dampak beban server

Tidak ada.

## Perintah setelah merge

Tidak ada.
