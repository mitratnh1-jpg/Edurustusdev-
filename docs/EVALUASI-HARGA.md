# Evaluasi harga per kursi (termasuk PRO Sekolah 30)

Angka di bawah adalah perhitungan awal dengan asumsi tarif (bisa diubah di `/admin` → Edu PRO → Biaya operasional → Asumsi tarif). Tabel **Evaluasi harga per kursi** di panel admin menghitung ulang otomatis dari pemakaian nyata.

## Asumsi

- Kurs Rp16.500/USD.
- Biaya tetap: Workers Paid $5 + paket database cloud $25 = $30 ≈ **Rp495.000/bulan**.
- R2 $0,015/GB-bulan setelah 10 GB gratis; egress R2 gratis. D1 termasuk 5 GB.
- Berkas murid dibaca lewat cache tepi Worker (mulai rilis ini), jadi operasi baca R2 kecil.

## Biaya variabel per guru, skenario terburuk

| Komponen | Pemakaian maksimum | Biaya/bulan |
| --- | --- | --- |
| Penyimpanan R2 | 2 GB (kuota Complete/Sekolah) | 2 × $0,015 = $0,03 ≈ Rp495 |
| Cadangan D1 | 60 × 1,5 MB = 90 MB | termasuk kuota D1 |
| Kiriman murid | 600/bulan, beberapa baris D1 per kiriman | termasuk kuota tulis Workers Paid |
| Baca berkas R2 | 100.000 baca tanpa cache | ≈ $0,04 ≈ Rp600 |

Total variabel per guru **< Rp1.500/bulan** walau kuota dipakai penuh. Biaya utama adalah biaya tetap dan waktu admin (verifikasi transfer, dukungan).

## Harga per kursi

| Paket | Harga/bulan | Kursi | Harga per kursi | Margin per kursi setelah biaya variabel terburuk |
| --- | --- | --- | --- | --- |
| Lisensi satu aplikasi | Rp20.000 | 1 | Rp20.000 | ≈ Rp18.500 |
| PRO Studio | Rp39.000 | 1 | Rp39.000 | ≈ Rp37.500 |
| PRO Guru Complete | Rp69.000 | 1 | Rp69.000 | ≈ Rp67.500 |
| PRO Sekolah 10 | Rp599.000 | 10 | Rp59.900 | ≈ Rp58.400 |
| PRO Sekolah 30 | Rp1.599.000 | 30 | Rp53.300 | ≈ Rp51.800 |

Titik impas biaya tetap: ±10 kursi Sekolah 30, ±25 lisensi aplikasi, atau ±13 PRO Studio per bulan.

## Kesimpulan untuk PRO Sekolah 30

1. **Harga Rp1.599.000 menguntungkan.** Satu kontrak Sekolah 30 menutup biaya tetap bulanan lebih dari 3 kali. Biaya variabel 30 guru dengan kuota penuh < Rp45.000.
2. Diskon per kursi terhadap Sekolah 10 adalah 11% (Rp53.300 vs Rp59.900). Ini wajar untuk volume dan tidak perlu dinaikkan.
3. Risiko utamanya bukan biaya cloud, melainkan **kursi kosong** (sekolah membayar 30 tetapi memakai sedikit) dan **beban dukungan**. Pantau "rata-rata kursi terpakai" di tabel paket (laporan `by_plan.seats_used_avg`).
4. **Rekomendasi:** pertahankan harga. Evaluasi ulang setiap 3 bulan dengan panel admin. Bila rata-rata kursi terpakai Sekolah 30 < 15, pertimbangkan paket Sekolah 20 daripada menurunkan harga. Bila beban dukungan per sekolah tinggi, pertimbangkan minimal pembelian 6 bulan untuk paket sekolah.
5. Harga tidak diubah di rilis ini. Bila diputuskan berubah, gunakan editor harga (beraudit); tagihan lama tidak terpengaruh.
