# Greenway 3D: performa dan kelancaran gerak

Laporan pemilik (21 Des 2026): gerakan terasa patah-patah, baik saat jalan kaki maupun kadang saat balapan. Dokumen ini mencatat penyebab yang ditemukan dan perbaikannya.

## Gerak yang patah-patah: interpolasi visual

Godot 4.3 belum punya interpolasi fisika untuk 3D; pengaturan `physics_interpolation` di proyek hanya berlaku untuk 2D. Fisika berjalan 60 kali per detik, sedangkan layar HP bisa 50, 90, atau 120 Hz, dan di browser frame bisa naik-turun. Karena kart, karakter, dan kamera hanya bergerak saat langkah fisika, gambar terlihat tersendat.

Perbaikannya: tubuh fisika tetap bergerak di `_physics_process`, tetapi yang digambar adalah posisi antara dua langkah fisika terakhir, dihitung tiap frame dengan `Engine.get_physics_interpolation_fraction()`.

| Bagian | Perubahan |
|---|---|
| `KartController` | Menyimpan `pos_lalu` dan `pos_kini`. Di `_process`, `visual` ditempatkan di antara keduanya. Lompatan jauh (>8 m, misalnya respawn) tidak diinterpolasi. |
| `KartCamera` | Pindah dari `_physics_process` ke `_process` dan mengikuti posisi visual kart yang sudah halus. |
| `KarakterJalan` | `visual` dibuat `top_level`. Posisinya dari `posisi_tampil()`, animasinya dihitung tiap frame. |
| `KameraJalan` | Fokus ke `posisi_tampil()`. Jarak kamera yang dipendekkan karena terhalang dinding dihaluskan: cepat saat mendekat, pelan saat menjauh, jadi tidak meloncat. |

## Beban gambar balapan

Diukur dengan `Performance` saat balapan (renderer Compatibility, sama dengan web):

| | Sebelum | Sesudah |
|---|---|---|
| Segitiga per frame | ±1.090.000 | ±274.000 |
| Draw call per frame | ±586 | ±409 |
| Waktu skrip + fisika (desktop) | ±3 ms | ±3 ms |

Penyebab dan perbaikannya:

- **Vegetasi satu kotak raksasa.** Tiap jenis pohon dulu satu `MultiMeshInstance3D` yang meliputi seluruh peta, jadi semua pohon selalu digambar, termasuk di dua irisan bayangan. Sekarang vegetasi dipecah per petak 110 m. Petak di luar layar tidak digambar, dan petak lebih jauh dari 360 m disembunyikan (`visibility_range_end`).
- **Bayangan kart rival.** Satu kart terdiri dari ±59 permukaan. Kart rival tidak lagi menghasilkan bayangan dinamis (mereka sudah punya bayangan bulat di tanah). Kart pemain tetap berbayangan.

## Grafik otomatis

`scripts/core/kualitas_adaptif.gd` (`KualitasAdaptif`). Tombol grafik di balapan sekarang punya tiga pilihan: **Otomatis** (bawaan), **Tinggi**, **Hemat**. Pilihan disimpan di `user://pengaturan.cfg`; pengaturan lama "Hemat" dibawa.

Dalam mode Otomatis, FPS diukur tiap 2 detik setelah jeda awal 3 detik. Saat game dijeda atau jendela tidak aktif, pengukuran dihentikan. Jika rata-rata di bawah 48 FPS, kualitas turun satu tingkat, dan tidak pernah naik lagi dalam satu sesi supaya tidak bolak-balik.

| Tingkat | Isi |
|---|---|
| 0 | Resolusi penuh, bayangan 2 irisan sejauh 80 m |
| 1 | Bayangan 1 irisan sejauh 50 m |
| 2 | Tingkat 1 + resolusi 3D 82% |
| 3 (Hemat) | Resolusi 70%, bayangan mati, vegetasi 55% |

## Tersendat saat efek pertama kali muncul

Di WebGL, shader dikompilasi saat sebuah bahan pertama kali digambar. Api turbo, percikan, dan pecahan kotak yang baru muncul di tengah balapan bisa membuat satu frame tertahan cukup lama. `Pemanasan.jalankan()` (`scripts/core/pemanasan.gd`) mengumpulkan semua bahan di adegan, termasuk yang masih tersembunyi, lalu menggambarnya sekali sebagai kotak sangat kecil di depan kamera selama 3 frame. Pemanasan dijalankan saat balapan dimulai (selama intro kamera) dan saat petualangan dimulai (layar masih gelap).

## Lonjakan beban: batas langkah fisika

Fisika berjalan 60 kali per detik dengan interpolasi visual. Kalau satu frame tertahan (misalnya saat tab pindah atau shader baru dikompilasi), Godot mengejar ketinggalan dengan menjalankan beberapa langkah fisika sekaligus di frame berikutnya. Dulu batasnya 8 langkah, jadi satu frame lambat bisa diikuti frame yang lebih lambat lagi (berantai). Sekarang `physics/common/max_physics_steps_per_frame=3` di `project.godot`. Gerakan tetap halus karena posisi yang digambar diinterpolasi, dan kualitas grafik tidak diturunkan.

Hasil pengukuran saat balapan (desktop, tanpa grafis): biaya per kart lawan sekitar 0,4 ms per langkah fisika, hampir seluruhnya di mesin fisika (bola kart terhadap bentuk trek), sedangkan skrip kart, AI, dan visualnya di bawah 0,15 ms. Node petualangan yang menunggu di peta hanya menjalankan animasi kecil atau langsung berhenti di awal fungsinya, jadi mematikannya tidak memberi penghematan berarti.

## Pengujian

- Semua smoke test tetap lulus (`smoke_drive`, `smoke_tabrak_kart`, `smoke_intro`, `smoke_petualangan`, `smoke_jelajah`, `smoke_rintangan`, dan lainnya).
- Profil dibuat dengan skrip sementara yang mencatat `Performance.TIME_PROCESS`, `TIME_PHYSICS_PROCESS`, dan `RENDER_TOTAL_*` selama balapan di `xvfb-run` dengan `--rendering-driver opengl3`.
