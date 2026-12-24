# Sistem kesulitan: 3 Jalur Ekspedisi

Berlaku di versi web dan Android sejak 24 Des 2026. Uji: `tests/smoke_jalur.gd` dan `tests/smoke_alur.gd`.

Game tetap satu. Yang berbeda hanya satu daftar pengaturan di `scripts/core/jalur_ekspedisi.gd`, dan semua bab membaca daftar itu.

| | Jalur Pemandu | Jalur Penjelajah | Jalur Penakluk |
|---|---|---|---|
| Tingkat | Mudah | Menengah, **bawaan dan disarankan** | Sulit |
| Moto | Belajar, menjelajah, dan menemukan dengan bantuan. | Temukan petunjuk, pecahkan tantangan, dan lanjutkan perjalanan. | Jelajahi tanpa banyak arahan, andalkan kemampuanmu. |

## Audit sebelum perubahan

| Yang diperiksa | Keadaan di 0.3.0 | Keputusan |
|---|---|---|
| Angka kesulitan | Tersebar sebagai tetapan di tiap bab | Dikumpulkan di satu profil. Angka Penjelajah sama dengan 0.3.0 |
| Petunjuk | Satu kalimat setelah 35 detik diam | Diperluas menjadi tiga tingkat, `PemanduMisi` tetap dipakai |
| Titik ulang | Sudah ada di semua bab | Cara memilih titik diatur per jalur |
| Simpanan | Satu berkas dengan cadangan | Ditambah kolom baru. Simpanan lama tetap terbaca |
| Ulang bab | Ada di Papan Perjalanan | Ditambah pilihan jalur dan pembanding hasil |
| XP, remedial, cerita, benda | Sama untuk semua pemain | **Tidak disentuh** |

Tidak ada mekanik baru, aset karakter baru, atau perubahan bentuk lintasan.

## Profil

| Kunci | Arti | Pemandu | Penjelajah | Penakluk |
|---|---|---|---|---|
| `tunggu` | Detik diam sebelum petunjuk otomatis | 20, 35, 60 | 35, 55, 90 | tidak otomatis |
| `loncat_petunjuk` | Langsung petunjuk paling lengkap | ya | tidak | tidak |
| `penanda` | Panah tujuan | selalu | sesekali | saat diminta |
| `jarak` | Kompas menulis jarak | ya | tidak | tidak |
| `suar` | Sinar tujuan terlihat dari | semua jarak | 42 m | 14 m |
| `rute` | Peta kecil | garis dan perintah belok | garis rute | peta saja |
| `laju_lawan` | Laju lawan kart dan perahu | 0,92 | 1 | 1,04 |
| `tenaga_lawan` | Peluang lawan memakai Tenaga Tambahan | 0,35 | 0,55 | 0,75 |
| `laju_bahaya` | Laju batu, buaya, papan bergerak | 0,8 | 1 | 1,15 |
| `awas` | Lama aba-aba sebelum bahaya | 1,3 | 1 | 0,85 |
| `tahan` | Lama papan rapuh bertahan | 1,5 | 1 | 0,85 |
| `kejar` | Laju air dan runtuhan | 0,78 | 1 | 1,12 |
| `longgar` | Kejaran melambat setelah gagal | 1,5 | 1 | 0,6 |
| `rusak` | Kerusakan perahu dan kapal | 0,6 | 1 | 1,3 |
| `perbaikan` | Perbaikan lambung tiap tahap | 40 | 25 | 10 |
| `arus` | Kekuatan arus sungai | 0,7 | 1 | 1,25 |
| `gerbang_laut` | Setengah lebar gerbang pelampung | 10,5 m | 9 m | 8 m |
| `celah_karang` | Jarak tengah celah ke karang | 14 m | 12,5 m | 12 m |
| `hembus` | Dorongan angin | 3,8 | 5,5 | 6,3 |
| `gelombang` | Gelombang di tiga ronde Bab 8 | 2, 2, 3 | 2, 3, 4 | 3, 4, 5 |
| `pandangan` | Kerucut lihat penjaga tampak dari | semua jarak | 18 m | 9 m |
| `titik_ulang` | Lihat laporan titik ulang | sering | sedang | terbatas |

**Yang sengaja sama di semua jalur:** kendali, kamera, ukuran tabrakan, laju kart dan perahu pemain, tinggi lompatan. Jalur sulit tidak membuat kendali lebih buruk.

## Perbedaan per bab

| Bab | Pemandu | Penjelajah | Penakluk |
|---|---|---|---|
| 1 Balap | Cara mengemudi, lalu tiga kartu: lajur tenaga, selip, kotak pertanyaan. Lawan lebih lambat | Cara mengemudi dan syarat Tenaga Tambahan | Cara mengemudi saja. Lawan lebih cepat dan lebih sering memakai tenaga |
| 2 Candi | Empat titik selalu bersinar dan berpanah. Tingkat berikutnya disebut | Titik bersinar saat dekat. Diminta mencari satu tingkat lebih tinggi | Titik dicari dari relief. Urutan tidak disebut |
| 3 Sungai | Pelampung bersinar, arus lemah, bahaya diperingatkan, titik ulang di tengah tahap | Latihan ringkas, arus normal | Arus kuat, peringatan hanya kabar kecil |
| 4 Laut | Tali dan muatan ditunjuk, langit gelap diperingatkan, tiga tugas badai disebut | Tugas disebut ringkas | Hanya tujuan. Urutan menyelamatkan kapal dicari sendiri |
| 5 Pulau | Keping bersinar, rute penuh | Sinar dari 42 m, garis rute | Sinar dari 14 m, tanpa rute |
| 6 Gua | Simbol berikutnya disebut, banjir lambat, titik ulang di tengah banjir | Kutipan cerita | Kutipan tanpa urutan, banjir lebih cepat |
| 7 Perut Bumi | Kerucut penjaga selalu tampak, jumlah kristal tepat ditulis | Kerucut tampak dari 18 m | Kerucut tampak dari 9 m, jumlah kristal tidak ditulis |
| 8 Jantung Bumi | Altar ditunjuk setelah satu kali salah | Setelah dua kali salah | Lewat tombol Petunjuk. Arah lari dicari sendiri |
| Penutup | Galeri dan pencapaian dijelaskan | Ringkas | Murid diajak mengingat asal benda |

Rincian yang diminta tetapi **belum** dibuat berbeda: tingkat kesulitan soal. Soal datang dari bank yang sama di semua jalur supaya standar belajar tidak turun.

## Yang sama di semua jalur

- Delapan bab, cerita, benda peninggalan, dan akhir ekspedisi.
- Soal, bantuan belajar (prasyarat, penjelasan, penguatan, soal utama), dan pengaturan guru.
- XP 100, 75, 50 per soal, 150 per bab, 25 per rahasia, 50 per tantangan.

## Memilih dan berganti jalur

| Saat | Cara |
|---|---|
| Ekspedisi baru | Layar "PILIH JALUR EKSPEDISI" setelah memilih karakter |
| Bab baru | Tombol "Bab berikutnya: ... · Ganti" di layar hasil bab |
| Mengulang bab | Layar yang sama, dengan hasil terbaik tiap jalur |

Di tengah bab jalur tidak bisa diganti, dan game tidak pernah menggantinya sendiri. Bab yang ditinggalkan dilanjutkan di jalur asalnya, walaupun jalur untuk bab baru sudah berbeda. Lencana di kanan atas menunjukkan jalur yang sedang dipakai.

## Catatan dan pembanding

`Petualangan.catatan[bab][jalur]` menyimpan waktu, jumlah mengulang, petunjuk, jawaban tepat, posisi, dan berapa kali selesai.

- Tiap jalur punya hasil sendiri. Hasil Pemandu tidak pernah menjadi hasil Penakluk.
- Waktu membaca soal dan jeda tidak dihitung, jadi murid tidak dihukum karena membaca.
- Bab yang sudah berjalan sebelum 0.4.0 ditandai selesai, tetapi waktunya tidak dibandingkan.
- Saat bab diulang, tugasnya mulai dari awal. Poin dan benda yang sudah didapat tetap ada.

## Lencana

Lencana tidak memberi XP dan terpisah dari gelar.

| Lencana | Syarat |
|---|---|
| Pemandu, Penjelajah, Penakluk | Delapan bab selesai di jalur itu |
| Mandiri | Empat bab selesai tanpa petunjuk, jalur mana pun |
| Langkah Mantap | Empat bab selesai tanpa mengulang titik |
| Penjelajah Teliti | Semua tantangan tambahan |
| Kolektor | Semua benda peninggalan |

Di Jalur Pemandu, petunjuk otomatis ikut dihitung sebagai petunjuk. Lencana Mandiri tetap bisa didapat bila murid bergerak sebelum petunjuk muncul.

## Berkas

| Berkas | Isi |
|---|---|
| `scripts/core/jalur_ekspedisi.gd` | Profil |
| `scripts/core/petunjuk_misi.gd` | Petunjuk tiga tingkat |
| `scripts/core/hasil_bab.gd` | Tulisan hasil dan pembanding |
| `scripts/ui/pilih_jalur.gd` | Layar pilih jalur |
| `scripts/petualangan/pemandu_misi.gd` | Pengatur misi: kapan petunjuk dan panah tampil |
| `scripts/petualangan/petualangan.gd` | Simpanan jalur dan catatan |
| `scripts/petualangan/pencapaian.gd` | Lencana |

Menambah pengaturan: isi kuncinya di ketiga profil, lalu baca lewat `JalurEkspedisi.angka()` atau `nilai()`. Jangan menulis `if` per jalur di bab bila cukup dengan angka.
