# Ekspedisi Nusantara: istilah, petunjuk belajar, dan simpanan

Game 3D ini tampil dengan judul **Ekspedisi Nusantara**, anak judul "Rahasia di Balik Jejak Peradaban". Nama folder, kelas, variabel, dan `config/name` di `project.godot` tetap memakai nama lama. `config/name` menentukan letak simpanan di peramban, jadi mengubahnya akan menghilangkan perjalanan murid.

## Bab

| Bab | Judul | Mode | Kode internal |
| --- | --- | --- | --- |
| 1 | Pacuan Menuju Borobudur | Balap Kart | `balap` (dulu Nusantara Race) |
| 2 | Jejak Rahasia Borobudur | Jelajah Peninggalan | `candi` |
| 3 | Pacuan Arus Sungai | Balap Perahu Bermesin | `dermaga`, `sungai` (dulu River Adventure) |
| 4 | Rahasia Kapal Tua | Jelajah Kapal | `laut` (dulu The Great Voyage) |
| 5 | Pulau Rahasia | Jelajah Pulau | `pulau` (dulu Mystery Island) |
| 6 | Gua Terlarang | Lolos dari Gua | `gua` |
| 7 | Dunia di Perut Bumi | Jelajah Perut Bumi | `perut` |
| 8 | Rahasia Jantung Bumi | Ujian Akhir Ekspedisi | `jantung` |

Semua istilah ada di satu berkas: `scripts/core/istilah.gd` (`Istilah`). `Istilah.bab("sungai")` menghasilkan "Bab 3 — Pacuan Arus Sungai". Teks baru di layar mengambil nama bab dan istilah dari sana, tidak ditulis ulang.

Yang berubah di layar: TURBO menjadi Tenaga Tambahan, DRIFT menjadi SELIP, etape menjadi Tahap, km/j menjadi km/jam, XP menjadi Poin Pengalaman. Angka FPS tidak lagi tampil.

## Petunjuk belajar dan coba lagi

Berlaku di semua bab lewat `scripts/kuis/panel_kuis.gd`:

1. Jawaban belum tepat dicoret. Panel tidak memberi tahu jawaban yang tepat dan meminta murid membaca soal lagi.
2. Belum tepat dua kali: penjelasan soal tampil sebagai petunjuk belajar.
3. Murid mencoba sampai tepat. Waktu habis dihitung sebagai satu kali belum tepat, lalu waktu diulang.
4. Laju kart dan perahu tidak dipotong. Jawaban tepat pada percobaan pertama memberi Tenaga Tambahan; jawaban setelah petunjuk tidak.

Sinyal `dijawab(benar)` berarti "tepat pada percobaan pertama". Jumlah percobaan yang belum tepat ada di `panel.salah_kali`. Poin Pengalaman setelah petunjuk dihitung `Petualangan.bagian(n, salah_kali)`: dibagi jumlah percobaan, paling sedikit 3.

## Ukuran panel soal

- Isi soal, pilihan, dan penjelasan berada di area yang bisa digulir. Judul, bilah waktu, dan tombol Lanjut selalu terlihat.
- Tinggi panel tidak pernah melebihi layar dikurangi area aman. Lebarnya 820, atau 1080 bila soal dan pilihan lebih dari 220 huruf.
- Setelah menjawab, panel menggulir ke penjelasan. Penutupan otomatis mengikuti panjang penjelasan (13 huruf per detik, paling lama 45 detik).
- Uji `tests/smoke_panel.gd`: soal pendek, sedang, dan batas (300/120/300 huruf) di 640×360, 844×390, dan 1180×820.

## Simpanan

`scripts/petualangan/petualangan.gd`:

- Tulisan baru masuk ke `petualangan.tulis.json`, simpanan yang masih terbaca dipindah ke `petualangan.cadangan.json`, lalu berkas baru menggantikannya. Bila simpanan rusak, cadangan dipakai. Bila keduanya rusak, perjalanan mulai dari Bab 1 tanpa galat.
- Nilai kosong, tipe yang salah, angka negatif, dan karakter yang tidak dikenal diganti nilai aman.
- Poin Pengalaman dicatat per sumber (`xp_sumber`, misalnya `candi.titik2`). Main ulang hanya menambah selisih bila hasilnya lebih baik, jadi poin tidak berlipat.
- Poin Pengetahuan terpisah dari Poin Pengalaman dan hasil balapan: 10 untuk jawaban tepat langsung (`tepat`), 5 setelah petunjuk (`dibantu`). Soal di balapan juga dihitung.
- Simpanan lama tetap terbaca; XP lama masuk ke `xp_dasar`.

Menu menampilkan **Lanjutkan** dan **Perjalanan Baru** (merah) bila ada simpanan. Perjalanan Baru meminta persetujuan dulu, lalu menghapus simpanan dan cadangan.

Uji: `tests/smoke_simpanan.gd` dan `tests/smoke_kuis.gd`.
