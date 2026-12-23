# Greenway 3D: Bab 7, Dunia di Perut Bumi

Bab ini dimulai setelah Bab 6 selesai (tombol "Lanjutkan" di panel rekap) atau dari tombol "Lanjutkan" di menu.

## Lima misi

| Misi | Yang dilakukan murid | Kalau gagal |
| --- | --- | --- |
| Susuri Sungai Bawah Tanah | Melompati batu di sungai. Batu bercincin biru tenggelam pelan setelah diinjak 0,45 detik. | Kembali ke tepi sungai atau ke pulau batu di tengah. |
| Temukan Danau Bercahaya | Naik rakit, menyalakan 3 teratai, lalu merapat. Rakit hanya bergerak kalau joystick atau tombol arah ditekan. | Karang memantulkan rakit. Tidak ada yang diulang. |
| Jelajahi Hutan Kristal | Memutar 3 kristal sampai sinar mengenai batu di atas pintu. Panah kuning di lantai menunjukkan arah pantul. | Sinar berhenti di kristal yang belum tepat. |
| Cari Peninggalan Tersembunyi | Mencari 3 peninggalan di reruntuhan kota sambil menghindari pandangan 2 penjaga (kura-kura kristal, satwa fiktif). | Kembali ke awal kota. Peninggalan yang sudah diambil tetap tersimpan, dan penjaga berjalan lebih pelan. |
| Temukan Gerbang Jantung Bumi | Menyeberangi jembatan bercelah dengan 2 kristal ayun, lalu memasang peninggalan di gerbang. | Kembali ke awal atau tengah jembatan. |

Ada tiga kotak pertanyaan dan satu pertanyaan di gerbang. Soalnya sama dengan babak lain: soal guru kalau ada, kalau tidak soal bawaan kelompok "Gunung Api dan Kekayaan Bumi" ([GREENWAY-3D-SOAL-NUSANTARA.md](GREENWAY-3D-SOAL-NUSANTARA.md)). Jawaban salah memberi petunjuk dan boleh diulang.

Peradaban di kota yang hilang, peninggalannya, dan penjaganya adalah karangan untuk cerita. Fakta yang muncul saat menyalakan teratai, membuka pintu cahaya, dan menemukan peninggalan adalah pengetahuan umum.

## Berkas

- `scripts/petualangan/bab_bawah.gd` (`BabBawah`): aturan bersama semua bab bawah tanah. Isinya misi, titik lanjut, kotak pertanyaan, pintu, jatuh lalu mengulang, dan tamat. Bab baru cukup mengisi `kunci`, `daftar_misi`, `_buat_ruang`, `_awal_misi`, `_siapkan`, dan `_jalankan`.
- `scripts/petualangan/bab_gua.gd` dan `bab_perut.gd`: isi Bab 6 dan Bab 7.
- `scripts/track/ruang_gua.gd` (`RuangGua`): bagian bangunan bersama, yaitu pintu batu, tiang, jamur, air terjun, dan benda padat.
- `scripts/track/perut_bumi.gd` (`PerutBumi`): ruang Bab 7 sepanjang 394 m.

## Penyetelan

- `BabPerut`: `LAJU_RAKIT`, `TAHAN_BATU`, `LAJU_TENGGELAM`, `JAUH_PANDANG`, `SUDUT_PANDANG`, `LAMA_CURIGA`, `LAJU_PENJAGA`, `DORONG_BANDUL`.
- `PerutBumi`: letak batu sungai, karang, teratai, kristal, tembok, jalur penjaga, dan ruas jembatan ada di konstanta di atas berkas. Lompatan lari menjangkau sekitar 4 m, jadi celah antarbatu dijaga sekitar 1,5 m dan celah jembatan 2 m.

## Simpanan

Tidak ada kunci baru dalam format simpanan. Misi yang selesai dicatat sebagai sumber pengalaman `perut.misi1` sampai `perut.misi5`, dan babak menjadi `perut` setelah tamat. Simpanan lama tetap terbaca.

## Beban

Ruang dibangun saat bab dimulai (574–676 ms di komputer uji), dan ruang bab sebelumnya dibuang dulu agar memori tidak menumpuk. Setiap sudut pandang yang diukur memakai 26–200 panggilan gambar dan 17–116 ribu segitiga. Cahaya kristal dihitung sekali ke warna titik, jadi tidak menambah lampu saat bermain. Belum diukur di HP atau tablet sungguhan.

## Uji

`tests/smoke_perut.gd` memainkan bab dari awal sampai tamat, termasuk batu tenggelam, kristal yang belum tepat, dan ketahuan penjaga. Uji ini juga melanjutkan simpanan dari misi 4 dan keluar ke menu.
