# Pantauan keamanan di admin

Letak: admin, Edu PRO, Laporan, bagian **Keamanan**. Hanya peran admin yang bisa membukanya (`GET /api/admin/edu/keamanan`). Kode: `worker/keamanan.ts`, `web/src/admin/EduKeamanan.tsx`.

## Yang dihitung

| Jenis | Kapan |
| --- | --- |
| `akses` | jawaban 401 atau 403 |
| `sering` | jawaban 429 |
| `tebak` | kode atau tautan murid yang salah (`noteMiss` di `worker/util.ts`) |
| `pindai` | 404 pada alamat yang lazim dicari pemindai, misalnya `/wp-login.php` atau `/.env` |

## Kapan alamat IP disimpan

- Hanya setelah satu jaringan ditolak 20 kali dalam 10 menit. Ambang bisa diubah lewat variabel Worker `BATAS_CURIGA` (paling kecil 5).
- Isi baris: alamat IP, negara, hitungan per jenis, alamat terakhir yang dicoba, waktu. Tidak ada email, kata sandi, isi permintaan, atau parameter alamat.
- Kode di dalam alamat disamarkan menjadi `…` (`jalurAman`). IPv6 disimpan sebagai jaringan `/64`.
- Dihapus setelah 30 hari oleh cron harian.

## Beban

Hitungan disimpan di memori Worker dan ditulis paling sering sekali per menit untuk tiap salinan Worker, ditambah paling banyak 20 baris IP per menit. Serangan besar tidak berubah menjadi banjir tulisan ke D1. Akibatnya angka adalah perkiraan paling kecil: salinan Worker yang dihentikan membawa hitungan yang belum ditulis, dan ambang dihitung per salinan.

## Peringatan

`peringatanKeamanan` masuk ke laporan kesehatan: 1.000 penolakan dalam satu jam, atau 500 penolakan dari satu jaringan dalam 24 jam. Muncul di panel Kesehatan dan dikirim ke lonceng lewat pemeriksaan harian pukul 02.00 WIB.

## Batas

- Hanya permintaan yang sampai ke Worker. Yang ditahan Cloudflare lebih dulu terlihat di Security, Events. Masuk akun guru dan akses data Hadir langsung ke database cloud, jadi dilihat di log penyedianya.
- Tidak ada blokir otomatis, karena satu alamat bisa dipakai satu sekolah.
