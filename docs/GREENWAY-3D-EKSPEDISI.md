# Ekspedisi Nusantara: istilah, bantuan belajar, dan simpanan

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

## Bantuan belajar

Berlaku di semua bab lewat `scripts/kuis/panel_kuis.gd`. Aturan lengkapnya ada di [ATURAN-BELAJAR.md](ATURAN-BELAJAR.md).

1. Jawaban belum tepat dicoret. Jawaban benar tidak ditandai. Satu tombol muncul: **Periksa konsep dasar**.
2. Langkah bantuan tampil satu per satu di panel yang sama: soal prasyarat, penjelasan konsep, soal penguatan (dilewati jika kosong), lalu soal utama dengan urutan pilihan baru.
3. Salah di soal bantu memberi petunjuk dan murid tetap di langkah itu. Salah lagi di soal utama berarti satu putaran bantuan lagi dengan isi yang lebih banyak.
4. Waktu habis tidak dihitung salah. Soal tetap terbuka tanpa batas waktu. Selama dan setelah bantuan juga tidak ada batas waktu.
5. Laju kart dan perahu tidak dipotong. Tepat pada percobaan pertama memberi Tenaga Tambahan; jawaban setelah bantuan tidak.

- Isi langkah disusun `scripts/kuis/bantuan_belajar.gd` (`BantuanBelajar`). Soal lama tanpa isi bantuan memakai pertanyaan cara berpikir, dan pembahasannya dipakai sebagai penjelasan dengan sebutan jawaban disamarkan.
- Langkah yang sedang berjalan ditulis ke `user://bantuan.json`. Kalau game tertutup, soal pertama yang muncul berikutnya adalah soal itu, di langkah yang sama. Catatan dibuang bila soalnya sudah diganti guru.
- Sinyal `dijawab(benar)` berarti "tepat pada percobaan pertama". `panel.salah_kali` adalah jumlah putaran bantuan, `panel.dilewati` benar bila soal dilewati karena gangguan internet. Poin dicatat dengan `Petualangan.catat_panel(panel)`.
- `panel.tampil_bantuan(soal, judul, salah)` hanya menjalankan langkah bantuan, lalu mengirim sinyal `bantuan_selesai`. Dipakai teka-teki peti di kapal.

## Ukuran panel soal

- Isi soal, pilihan, dan penjelasan berada di area yang bisa digulir. Judul, bilah waktu, dan tombol Lanjut selalu terlihat.
- Tinggi panel tidak pernah melebihi layar dikurangi area aman. Lebarnya 820, atau 1080 bila soal dan pilihan lebih dari 220 huruf.
- Setelah menjawab, panel menggulir ke penjelasan. Penutupan otomatis mengikuti panjang penjelasan (13 huruf per detik, paling lama 45 detik).
- Uji `tests/smoke_panel.gd`: soal pendek, sedang, dan batas (300/120/300 huruf) di 640×360, 844×390, dan 1180×820.

## Simpanan

`scripts/petualangan/petualangan.gd`:

- Tulisan baru masuk ke `petualangan.tulis.json`, simpanan yang masih terbaca dipindah ke `petualangan.cadangan.json`, lalu berkas baru menggantikannya. Bila simpanan rusak, cadangan dipakai. Bila keduanya rusak, perjalanan mulai dari Bab 1 tanpa galat.
- Nilai kosong, tipe yang salah, angka negatif, dan karakter yang tidak dikenal diganti nilai aman.
- Poin Pengalaman dicatat per sumber (`xp_sumber`, misalnya `candi.titik2`, dan satu kunci per soal), masing-masing sekali. Poinnya sesuai [ATURAN-BELAJAR.md](ATURAN-BELAJAR.md).
- Poin Pengetahuan terpisah dari Poin Pengalaman dan hasil balapan: 10 untuk jawaban tepat langsung (`tepat`), 5 setelah bantuan (`dibantu`). Soal di balapan juga dihitung.
- Simpanan lama tetap terbaca; XP lama masuk ke `xp_dasar`.

Menu menampilkan **Lanjutkan** dan **Perjalanan Baru** (merah) bila ada simpanan. Perjalanan Baru meminta persetujuan dulu, lalu mengulang bab, artefak, dan koin. Poin Pengalaman dan tingkat tetap ada: poin lama pindah ke `xp_lama`, dan menyelesaikan hal yang sama lagi tidak menambah poin.

Uji: `tests/smoke_simpanan.gd` dan `tests/smoke_kuis.gd`.
