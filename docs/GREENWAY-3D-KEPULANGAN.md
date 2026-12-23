# Greenway 3D: Kembali ke Kampung Nusantara

Bagian penutup cerita. Dimulai setelah Bab 8 selesai (tombol "Pulang ke kampung" di panel rekap) atau dari tombol "Lanjutkan" di menu. Setelah tamat, Kampung Nusantara menjadi pusat permainan.

## Perjalanan pulang

| Bagian | Yang dilakukan murid | Selesai kalau |
| --- | --- | --- |
| Pulau Rahasia | Berbicara dengan Kapten Daeng, lalu mengambil 3 perlengkapan di jalan menuju pantai. | Naik kapal di ujung dermaga. |
| Kapal | Melihat pulau menjauh, lalu membaca catatan perjalanan di meja peninggalan. | Catatan ditutup dan Kapten Daeng selesai berbicara. |
| Dermaga Hulu | Disambut bendera, warga, dan Kepala Kampung. | Naik kart di ujung jalan dermaga. |
| Jalan pulang | Mengemudikan kart melewati jembatan merah. | Sampai di gerbang kampung. |
| Penyambutan | Adegan kampung, lalu halaman penghargaan. | Panel penghargaan ditutup. |

Tidak ada rintangan atau hukuman di bagian ini. Kart yang keluar jalan dikembalikan ke jalan terdekat.

## Tempat di kampung

| Tempat | Isi |
| --- | --- |
| Balai Kampung | Rapor, tantangan yang belum selesai, dan peta tua (adegan penutup dan "Tamat"). |
| Galeri Peninggalan | Tujuh benda peninggalan dengan cerita singkat, atau petunjuk letaknya kalau belum ditemukan. |
| Papan Perjalanan | Memainkan ulang Bab 1 sampai Bab 8. |
| Bengkel | Mengganti penjelajah dan kart, dengan angka kecepatan, tarikan, dan belok. |
| Lapangan Kampung | Balapan kart. |
| Dermaga | Balap perahu atau latihan mengemudi perahu. |
| Rumah Pemandu | Cerita dan petunjuk untuk setiap bab. |

Mengulang bab tidak menurunkan babak yang tersimpan. Panel hasil balapan menampilkan tombol "Kembali ke Kampung Nusantara" untuk murid yang sudah tamat.

## Penghargaan

Gelar dihitung di `Pencapaian.gelar()`:

- Penjelajah Tangguh: menyelesaikan perjalanan.
- Pemburu Peninggalan: tujuh benda peninggalan lengkap.
- Pemecah Teka-teki: peti bersandi, arah kapal, dan altar petunjuk Bab 8 selesai.
- Penjelajah Cerdas: minimal 10 soal dijawab dan 80% tepat tanpa petunjuk (`SOAL_CERDAS`, `BATAS_CERDAS`).
- Penjaga Rahasia Nusantara: semua gelar di atas didapat.

Penguasaan materi dihitung dari jawaban tepat dibagi semua soal yang dijawab. Kalau belum ada soal, panel menulis "belum ada soal yang dijawab".

## Berkas

- `scripts/petualangan/kepulangan.gd` (`Kepulangan`): empat bagian perjalanan pulang.
- `scripts/petualangan/pusat_kampung.gd` (`PusatKampung`): penyambutan, tempat-tempat di kampung, dan adegan peta tua.
- `scripts/petualangan/layar_pulang.gd` (`LayarPulang`): panel yang bisa digulir, satu kolom dan lebih besar di layar tegak.
- `scripts/petualangan/pencapaian.gd` (`Pencapaian`): benda, misi, tantangan, dan gelar.
- `scripts/petualangan/warga.gd` (`Warga`): warga kampung dan awak kapal. Tubuh, rangka, dan wajahnya memakai model murid, lihat [KARAKTER-MURID.md](KARAKTER-MURID.md#warga-dan-awak-kapal).
- `assets/audio/tepuk.wav`: suara tepuk tangan buatan sendiri dari `tools/buat_suara.py`.

Kampung, jembatan, dermaga, kapal, dan pulau memakai tempat yang sudah ada. Tabrakan tanah dan rumah kampung baru aktif saat murid berjalan di sana.

## Simpanan

Babak baru `kampung` ditambahkan di akhir urutan. Simpanan lama tetap terbaca. Bagian yang selesai dicatat sebagai sumber pengalaman `pulang.pulau`, `pulang.kapal`, `pulang.dermaga`, dan `pulang.selesai`, jadi murid yang keluar melanjutkan dari bagian berikutnya.

Adegan pertama tidak bisa dilewati. Adegan yang sudah ditonton punya tombol lewati.

## Beban

Kampung disiapkan dalam 46 ms di komputer uji. Sudut pandang di kampung memakai 179–320 panggilan gambar dan 183–330 ribu segitiga. Adegan awal di pulau memakai 281 panggilan gambar dan 367 ribu segitiga. Semuanya di bawah babak balap (494 panggilan gambar dan 501 ribu segitiga). Belum diukur di HP atau tablet sungguhan.

## Uji

`tests/smoke_pulang.gd` memainkan perjalanan pulang dari pulau sampai kampung, membuka tujuh tempat, memutar adegan penutup, mengganti penjelajah, mengulang Bab 6, memulai kedua balapan, dan melanjutkan simpanan dari kapal.
