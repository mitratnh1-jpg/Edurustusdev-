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
| 1 | Resolusi 3D 85%, bayangan sejauh 55 m |
| 2 | Resolusi 72%, bayangan 40 m, vegetasi 55% |
| 3 (Hemat) | Resolusi 62%, bayangan mati, vegetasi 55% |

### Tersendat saat akan start dan sesudah start (22 Des 2026)

Penyebabnya grafik otomatis sendiri:

- Pengukuran FPS dulu sudah berjalan sejak menu. Intro dan hitung mundur adalah bagian terberat (bahan baru dikompilasi), jadi FPS terbaca rendah dan tingkat grafik turun tepat sekitar start.
- Turun tingkat mengganti mode bayangan (2 irisan ke 1 irisan, atau mati). Di renderer Compatibility/WebGL, mode bayangan adalah varian shader, jadi semua shader di layar dikompilasi ulang di tengah balapan dan layar tertahan. Ini bisa terjadi dua kali dalam satu sesi.

Perbaikannya:

- Pengukuran ditahan selama menu, intro, dan hitung mundur (`KualitasAdaptif.tunda()`), dan baru dimulai 2,5 detik setelah lampu hijau. Di petualangan, pengukuran dimulai 4 detik setelah layar terbuka.
- Penurunan tingkat di tengah sesi hanya mengubah hal yang tidak memicu kompilasi ulang: resolusi 3D, jarak bayangan, dan jumlah vegetasi. Mode bayangan dan bayangan hidup/mati hanya diatur saat balapan dimuat, atau saat murid mengganti tombol grafik sendiri.
- Tingkat yang tercapai disimpan di `user://kualitas.cfg`. Balapan berikutnya langsung memakai tingkat itu sejak awal, jadi tidak perlu turun lagi di tengah jalan.
- `Pemanasan` sekarang juga menggambar bahan ke peta bayangan (kotak kecilnya ikut berbayangan), jadi varian shader bayangan ikut dikompilasi sebelum start.
- Lintasan kamera intro sekarang dekat kart pemain (lihat dokumen pemandangan). Selama intro tidak ada lagi bagian peta jauh yang mendadak masuk layar.

## Tersendat saat efek pertama kali muncul

Di WebGL, shader dikompilasi saat sebuah bahan pertama kali digambar. Api turbo, percikan, dan pecahan kotak yang baru muncul di tengah balapan bisa membuat satu frame tertahan cukup lama. `Pemanasan.jalankan()` (`scripts/core/pemanasan.gd`) mengumpulkan semua bahan di adegan, termasuk yang masih tersembunyi, lalu menggambarnya sekali sebagai kotak sangat kecil di depan kamera selama 3 frame. Pemanasan dijalankan saat balapan dimulai (selama intro kamera) dan saat petualangan dimulai (layar masih gelap).

## Lonjakan beban: batas langkah fisika

Fisika berjalan 60 kali per detik dengan interpolasi visual. Kalau satu frame tertahan (misalnya saat tab pindah atau shader baru dikompilasi), Godot mengejar ketinggalan dengan menjalankan beberapa langkah fisika sekaligus di frame berikutnya. Dulu batasnya 8 langkah, jadi satu frame lambat bisa diikuti frame yang lebih lambat lagi (berantai). Sekarang `physics/common/max_physics_steps_per_frame=3` di `project.godot`. Gerakan tetap halus karena posisi yang digambar diinterpolasi, dan kualitas grafik tidak diturunkan.

Hasil pengukuran saat balapan (desktop, tanpa grafis): biaya per kart lawan sekitar 0,4 ms per langkah fisika, hampir seluruhnya di mesin fisika (bola kart terhadap bentuk trek), sedangkan skrip kart, AI, dan visualnya di bawah 0,15 ms. Node petualangan yang menunggu di peta hanya menjalankan animasi kecil atau langsung berhenti di awal fungsinya, jadi mematikannya tidak memberi penghematan berarti.

## Pengujian

- Semua smoke test tetap lulus (`smoke_drive`, `smoke_tabrak_kart`, `smoke_intro`, `smoke_petualangan`, `smoke_jelajah`, `smoke_rintangan`, dan lainnya).
- Profil dibuat dengan skrip sementara yang mencatat `Performance.TIME_PROCESS`, `TIME_PHYSICS_PROCESS`, dan `RENDER_TOTAL_*` selama balapan di `xvfb-run` dengan `--rendering-driver opengl3`.
