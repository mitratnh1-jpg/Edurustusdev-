# Evaluasi harga dan biaya infrastruktur

Angka di bawah memakai harga paket yang aktif dan kuota di kode saat dokumen ini ditulis. Tarif dan kurs adalah asumsi; ubah di `/admin` → Edu PRO → Laporan → Biaya operasional → Asumsi tarif. Panel admin menghitung ulang biaya dari pemakaian nyata, jadi angka di panel lebih akurat daripada dokumen ini.

## Asumsi

- Kurs Rp16.500/USD.
- Biaya tetap: Cloudflare Workers Paid $5 + paket database cloud Pro $25 = $30 ≈ **Rp495.000/bulan**.
- Workers Paid sudah mencakup 10 juta request/bulan, kuota baca/tulis D1 yang besar, D1 5 GB, dan R2 10 GB. R2 di atas itu $0,015/GB-bulan; egress R2 gratis.
- Paket database cloud Pro mencakup database 8 GB dan 100 ribu pengguna aktif bulanan.
- Halaman murid `/s/...` disajikan lewat cache tepi 60 detik. Rekap dimuat hanya saat dibuka. PDF dan Excel rekap dibuat di peramban guru.

## Paket aktif

| Paket | Harga | Kursi | Kuota utama |
| --- | --- | --- | --- |
| Lisensi satu aplikasi | Rp20.000/bulan | 1 | aplikasi itu saja |
| Hadir | Rp25.000/bulan | 1 | Hadir |
| PRO Guru | Rp29.000/bulan atau Rp249.000/tahun | 1 | semua studio + Hadir, 20 cadangan, 1 GB, 1.200 kiriman/bulan, 200 murid |
| PRO Sekolah 20 | Rp249.000/bulan | 20 | kuota PRO Guru per kursi |
| SADIRA PRO | Rp20.000/sesi | 1 | satu sesi pengambilan rapor; sesi pertama gratis |
| PRO Gratis | Rp0 | 1 | persetujuan admin, 30 murid seumur akun, 60 kiriman per bulan, 1 kelas Hadir |

Pembelian bulanan minimal 3 bulan.

## Biaya variabel per guru, skenario terburuk

| Komponen | Pemakaian maksimum | Biaya/bulan |
| --- | --- | --- |
| R2: berkas | 1 GB | ≈ $0,015 ≈ Rp250 |
| R2: tautan murid | 50 tautan × 5 MB = 250 MB | ≈ Rp60 |
| Cadangan dokumen (D1) | 20 × 1,5 MB = 30 MB | termasuk kuota D1 |
| Kiriman murid (D1) | 1.200/bulan, beberapa baris per kiriman | termasuk kuota tulis |
| Request Worker | halaman murid, mulai/kirim, rekap | termasuk 10 juta request |
| Baca R2 | halaman murid lewat cache tepi | ≈ Rp600 bila tanpa cache sama sekali |
| Chatbot AI | rate limit, maks. 320 token per jawaban | hampir nol |

Total variabel per guru **sekitar Rp300 sampai Rp1.500/bulan** walau kuota dipakai penuh.

## Margin per kursi

| Paket | Pemasukan per kursi/bulan | Margin setelah biaya variabel terburuk |
| --- | --- | --- |
| Lisensi satu aplikasi | Rp20.000 | ≈ Rp18.500 |
| Hadir | Rp25.000 | ≈ Rp23.500 |
| PRO Guru bulanan | Rp29.000 | ≈ Rp27.500 |
| PRO Guru tahunan | ≈ Rp20.750 | ≈ Rp19.250 |
| PRO Sekolah 20 | Rp12.450 | ≈ Rp10.950 |
| SADIRA PRO | Rp20.000 per sesi | hampir utuh |

## Titik impas

Biaya tetap Rp495.000/bulan tertutup oleh salah satu dari:

- ±18 PRO Guru bulanan,
- ±26 PRO Guru tahunan,
- ±27 lisensi satu aplikasi,
- 2 kontrak PRO Sekolah 20 bila pemakaian wajar, atau 3 kontrak bila semua kursi memakai kuota penuh (2 × Rp219.000 = Rp438.000 masih di bawah biaya tetap).

Sebelum titik impas, selisihnya ditanggung pemilik. Untuk menekan biaya di awal, database cloud dapat memakai paket gratis lalu naik ke Pro saat pelanggan berbayar sekitar 15 sampai 20. Risikonya: proyek gratis dijeda bila tidak dipakai seminggu, dan fitur cadangannya terbatas.

Pengguna PRO Gratis hampir tidak menambah biaya karena kuotanya kecil dan butuh persetujuan admin.

## Risiko yang perlu dipantau

1. **Kapasitas D1, bukan biaya.** Satu database D1 maksimal 10 GB. Cadangan dokumen dan jawaban murid (disimpan 180 hari) ada di D1. Pemakaian wajar sekitar 30 sampai 70 MB per guru, jadi batas mulai terasa di kisaran 150 sampai 300 guru aktif. Bila mendekati, pindahkan isi cadangan dan isi jawaban ke R2 (tetap murah, egress gratis).
2. **Kursi kosong pada PRO Sekolah 20.** Margin per kursi paling tipis. Pantau rata-rata kursi terpakai (`by_plan.seats_used_avg`).
3. **Waktu admin.** Verifikasi transfer, persetujuan PRO Gratis, dan dukungan adalah biaya terbesar. Pembelian minimal 3 bulan dan paket tahunan mengurangi beban ini.

## Rekomendasi

- Harga saat ini tidak merugikan setelah titik impas. Biaya per guru jauh di bawah harga per kursi.
- Evaluasi ulang setiap 3 bulan dari panel admin, terutama jumlah pelanggan berbayar terhadap biaya tetap dan ukuran database D1.
- Bila harga diubah, gunakan editor harga (beraudit); tagihan lama tidak terpengaruh.
