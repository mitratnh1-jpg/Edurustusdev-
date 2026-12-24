# Rancangan Rutusdev Edu PRO: keputusan akhir

Status: **sudah diimplementasikan.** Rincian teknis ada di `docs/EDU-PRO.md`.

Dokumen ini mencatat apa yang diambil dari kedua PDF rancangan dan apa yang diubah:
- *Rancangan Implementasi Rutusdev Edu PRO*;
- *Rancangan Arsitektur Integrasi Rutusdev Edu*.

## Keputusan

| No | Hal | Keputusan |
| --- | --- | --- |
| 1 | Merek | Rutusdev Edu adalah merek utama. SADIRA dan Hadir adalah sub-produk. |
| 2 | Akun | Satu akun guru (email/Google + Turnstile) di database cloud proyek SADIRA, dipakai bersama Hadir, SADIRA PRO, dan Edu PRO. |
| 3 | Better Auth | **Tidak dipakai.** Ia butuh layanan email sendiri dan akun kedua. |
| 4 | Harga | Mengikuti PDF arsitektur integrasi: PRO Studio Rp39.000, PRO Guru Complete Rp69.000, PRO Sekolah 10 Rp599.000, PRO Sekolah 30 Rp1.599.000 per bulan. |
| 5 | Periode | Dijual per 6 bulan (6× bulanan) dan 12 bulan (10× bulanan). Bulanan tidak dijual karena transfer manual. |
| 6 | Pembayaran | Transfer Bank Mandiri dengan kode unik. Edu memakai 500–999, SADIRA PRO memakai 1–499, sehingga nominal tidak pernah bentrok. Konfirmasi dari `/admin`. |
| 7 | Lokasi data | Paket, tagihan, kursi, dan hak akses ada di skema `edu` database cloud, bersama identitas. Cadangan studio, hasil murid, dan berkas ada di D1/R2. |
| 8 | Sinkron | Tanpa outbox. Worker membaca hak akses langsung dan menembolok 10 menit di D1; konfirmasi admin menghapus tembolok. |
| 9 | Hadir gratis | Semula 2 kelas; sejak migrasi `20270106000000` akun tanpa paket memakai batas PRO Gratis (lihat `EDU-PRO.md`). Kelas tanpa batas untuk PRO Guru Complete dan PRO Sekolah. |
| 10 | Retensi | Jawaban murid disimpan 180 hari. Masa tenggang 30 hari setelah paket berakhir. Cadangan dan berkas dihapus 120 hari setelah paket berakhir. |
| 11 | Fitur gratis | Semua studio tetap gratis dan lokal tanpa akun, termasuk Basic Quiz dan Connected Apps Script. PRO hanya menambah cadangan cloud, pengumpul hasil tanpa Apps Script, berkas cloud, dan Hadir tanpa batas. |

## Yang ditunda

- Payment gateway dan langganan bulanan otomatis.
- Add-on kuota (penyimpanan atau kiriman tambahan).
- Kredit AI dan hosting video.
