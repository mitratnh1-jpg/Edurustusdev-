# Soal bawaan Nusantara (game 3D)

Hanya untuk game Nusantara Greenway 3D. Soal ini dipakai kalau guru belum mengirim soal. Soal dan tugas guru selalu didahulukan di semua babak.

| Babak | Kunci | Tema | Soal |
| --- | --- | --- | --- |
| Balap kart | `balap` | Keliling Nusantara | 22 |
| Jalan menuju candi | `jalan` | Seni dan Budaya Nusantara | 16 |
| Halaman dan teras candi | `candi` | Candi dan Kerajaan | 16 |
| Lomba perahu sungai | `sungai` | Sungai dan Danau Nusantara | 16 |
| Laut, kapal besar, dan badai | `kapal` | Bahari Nusantara | 24 |
| Pulau dan rahasianya | `pulau` | Flora dan Fauna Nusantara | 18 |
| Gua Terlarang | `gua` | Gua dan Manusia Purba | 15 |
| Dunia di Perut Bumi | `perut` | Gunung Api dan Kekayaan Bumi | 15 |
| Rahasia Jantung Bumi | `jantung` | Persatuan Indonesia | 17 |

Jumlahnya 159 soal. Tidak ada soal yang sama di dua babak, jadi setiap babak memberi XP dari soal baru.

## Aturan

- **Tidak berulang.** Soal yang sudah keluar dicatat per babak di `user://soal_bawaan.json` di perangkat murid, bukan di server. Soal baru muncul terus sampai kelompoknya habis, juga setelah game ditutup. Setelah habis, kelompok itu diputar lagi, dan soal terakhir tidak langsung muncul dua kali.
- **Letak jawaban** ditentukan dari isi soal, jadi tersebar di A sampai D tetapi tetap sama untuk soal yang sama. Kunci XP dihitung dari urutan pilihan, karena itu letaknya tidak boleh acak tiap kali main.
- **Jawaban salah** membuka bantuan belajar seperti biasa. Setiap soal punya petunjuk sendiri di langkah "Pelajari penjelasan". Petunjuk tidak menyebut jawabannya.
- **Tugas dari tautan guru** yang belum punya kunci (peti muatan kapal) atau sudah ditutup memakai soal bawaan babak itu.

## Menambah atau mengubah soal

Berkasnya `nusantara-greenway-3d/data/kuis/nusantara.json`. Satu soal adalah satu baris:

```
["Pertanyaan", "jawaban benar", "salah", "salah", "salah", "penjelasan setelah benar", "petunjuk saat salah"]
```

- Jawaban benar selalu di tempat kedua. Game yang memindahkan letaknya.
- Pilihannya empat, atau dua untuk soal pilihan ganda pendek.
- Pertanyaan paling panjang 130 huruf supaya muat di HP kecil.
- Pakai fakta yang tidak cepat berubah. Kalau angkanya bisa berubah, sebutkan tahunnya di pertanyaan.
- Mengubah kalimat soal membuat soal itu dianggap baru, jadi murid bisa mendapat XP lagi.

Kodenya di `scripts/kuis/bank_soal.gd`: `muat(babak)` memilih kelompok, `ambil(antrean, bank)` dipakai semua babak untuk mengambil soal, dan `cadangan()` dipakai tugas guru.

## Tes

`tests/smoke_nusantara.gd` memeriksa bentuk semua soal, petunjuk yang membocorkan jawaban, soal kembar antar babak, soal tidak berulang sebelum habis, catatan yang rusak, dan soal guru yang tetap didahulukan.
