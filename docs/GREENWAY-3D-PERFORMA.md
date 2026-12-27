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

## Pemangkasan beban (22 Des 2026)

Permintaan pemilik: tidak ada lag, terutama di tablet dan HP. Diukur di komputer pada 844×390 dengan grafik tingkat tertinggi, sebelum dan sesudah:

| Babak | Gambar (draw call) sebelum | sesudah | Segitiga sebelum | sesudah |
|---|---|---|---|---|
| Balap, dekat start | 967 | 393 | 469 ribu | 393 ribu |
| Balap, tengah | 1.008 | 494 | 455 ribu | 501 ribu |
| Balap, akhir | 687 | 419 | 353 ribu | 488 ribu |
| Jalan ke candi | 531 | 281 | 285 ribu | 372 ribu |
| Dermaga hulu | 1.261 | 464 | 531 ribu | 487 ribu |
| Kapal pinisi | 1.367 | 417 | 413 ribu | 424 ribu |
| Pulau | 358 | 281 | 426 ribu | 224 ribu |

Segitiga di sebagian babak naik karena ada delapan rumah adat, tepi sungai baru, dan bentuk yang lebih bulat. Pengiriman gambar ke GPU (draw call) turun 21–69%, dan itu yang paling membebani browser di HP.

### Kawasan candi yang lebih rinci (22 Des 2026)

Tahap 6 menambah medan, tanaman, jembatan, dan relief. Diukur dengan cara yang sama (844×390, grafik tertinggi, karakter di jalan) di sepuluh titik sepanjang jalan ke gerbang:

| Versi | Draw call | Segitiga |
|---|---|---|
| Sebelum tahap 6 | 212–232 | 197–207 ribu |
| Sesudah, sebelum dirapikan | 259–346 | 444–556 ribu |
| Sesudah dirapikan | 282–343 | 352–487 ribu |

Bebannya naik, tetapi masih di bawah babak balap (494 draw call dan 501 ribu segitiga). Yang dirapikan: bilah pagar dan tiang tipis memakai balok 12 segitiga (alfa warna 0,95 mematikan sudut tumpul di `Rakit.kotak`), stupa kecil disembunyikan di atas 105 m, bayangan stupa berterawang dimatikan, dan tanaman beralih ke bentuk ringan lebih dekat. Belum diukur di HP atau tablet sungguhan.

Waktu skrip dan fisika per bingkai (tanpa grafis, versi `eb9c33e` dibanding sekarang, dua kali ukur):

| Babak | Sebelum | Sesudah |
|---|---|---|
| Balap | 1,9 ms | 1,5 ms |
| Sungai | 1,9 ms | 1,1 ms |
| Jalan ke candi | 1,8 ms | 0,8 ms |
| Laut | 2,0 ms | 1,0 ms |

Yang dikerjakan:

- **Kart dan karakter satu mesh.** `tools/rapatkan_model.gd` menggabungkan ±59 permukaan tiap kart menjadi beberapa mesh di `assets/models/rapat/*.scn`, dengan satu bahan bersama (`assets/bahan/rutu.tres`). Bayangannya memakai mesh sederhana terpisah (`Bayang`). Bahannya GLB dari `tools/blender/kart/` (lihat [KART-ARCADE.md](KART-ARCADE.md)). Murid dibuat terpisah oleh `tools/bangun_murid.gd` dengan pola yang sama; perbandingan bebannya ada di [KARAKTER-MURID.md](KARAKTER-MURID.md).
- **Benda diam digabung.** `Gabung.rapatkan(akar, kecuali)` menyatukan mesh berbahan polos menjadi satu. Dipakai di perahu, kapal, dan rintangan.
- **Titik tidak ditulis berulang.** `Rakit.selesai()` mengindeks mesh. Dari 2,7 juta titik (termasuk salinan pohon) menjadi 1,7 juta setelah kampung dan pohon versi ringan ditambahkan.
- **Tanaman jauh memakai versi ringan.** `Rakit.dua_rinci(buat)` memanggil pembuat mesh dua kali: penuh, lalu dengan `Rakit.ringan = true` (45–86% lebih sedikit segitiga). Pergantiannya di 135 m untuk pohon lintasan, 100 m untuk tepi sungai dan pulau. Kedua versi memakai `custom_aabb` yang sama supaya berganti pada saat yang sama. Di gambar uji hanya 0,02–0,21% piksel yang berbeda jelas.
- **Yang tidak terlihat tidak digambar.** Babak yang sedang tidak dimainkan disembunyikan (`main._atur_tampak`), dan prosesnya ikut berhenti.
- **Jarak ke lintasan** (`TrackBuilder.jarak_bebas`) dulu memeriksa 331 titik satu per satu untuk tiap tanaman. Sekarang titik dikelompokkan per 12 dan kelompok yang jelas lebih jauh dilewati: 14 kali lebih cepat dengan hasil sama.

**Waktu muat.** Membaca berkas 0,54 → 0,75 detik dan membangun dunia 0,94 → 1,15 detik di komputer uji. Ini lebih lama daripada sebelumnya karena isi dunianya bertambah, dan seluruhnya terjadi di balik layar muat. Di HP angkanya beberapa kali lebih besar.

## Grafik otomatis

`scripts/core/kualitas_adaptif.gd` (`KualitasAdaptif`). Tombol grafik punya empat pilihan: **Otomatis** (bawaan), **Tinggi**, **Hemat**, **Rendah**. Pilihan disimpan di `user://pengaturan.cfg`.

Dalam mode Otomatis, kemampuan HP diuji **sekali di menu**, dengan dunia 3D sungguhan di belakangnya dan beban gambar dinaikkan 1,2 kali. Di layar sentuh, tingkat 0 dan 1 diuji dengan beban 1,45 kali (`UJI_BEBAN_SENTUH`), supaya grafik terbaik hanya dipakai HP yang tenaganya masih longgar setelah panas. Bila lebih lambat dari 51 bingkai per detik, tingkat turun lalu diuji lagi. Hasilnya disimpan di `user://kualitas.cfg`, jadi balapan langsung mulai dengan tingkat yang benar. Pada pembukaan berikutnya pengujian mulai satu tingkat lebih tinggi, sehingga HP yang tadinya panas bisa kembali ke grafik lebih baik.

Bila browser membatasi laju gambar (misalnya 30 bingkai per detik saat mode hemat baterai), menurunkan grafik tidak menolong. Keadaan ini dikenali karena laju tidak membaik walau tingkat sudah turun; tingkatnya lalu dikembalikan ke 2.

Selama bermain, laju dijaga tiap 1,3 detik. Tingkat turun setelah dua pengukuran lambat berturut-turut, atau langsung bila sangat lambat. Tidak ada pengukuran selama intro, hitung mundur, dan jeda.

| Tingkat | Piksel 3D paling banyak (sentuh / komputer) | Bayangan balap / jalan kaki | Lainnya |
|---|---|---|---|
| 0 | 1,6 juta / 3,0 juta | 80 m / 40 m (sentuh 50 m / 30 m) | tepi dihaluskan 2× |
| 1 | 1,3 juta / 2,1 juta | 55 m / 32 m | tepi dihaluskan 2× hanya di komputer |
| 2 | 0,95 juta / 1,5 juta | 40 m / 26 m | tanaman 70% |
| 3 (Hemat) | 0,65 juta / 1,0 juta | mati | tanaman 55% |
| 4 (Rendah) | 0,4 juta / 0,6 juta | mati | tanaman 40%, pola permukaan disederhanakan, 30 gambar per detik |

Kolom bayangan di atas berlaku di komputer. Layar sentuh memakai bayangan rekaman (bagian berikutnya). `shadow_normal_bias` 2,0 supaya tiang yang disinari miring tidak bergaris.

### Bayangan rekaman di layar sentuh (23 Des 2026)

Dulu semua benda digambar ulang ke peta bayangan pada **setiap** gambar, dan matahari dihitung dalam lintasan gambar kedua. `scripts/core/peta_bayangan.gd` (`PetaBayangan`) menggantinya di layar sentuh:

- Bayangan benda yang diam (pohon, bangunan, tembok) direkam **sekali**, lalu dipakai sampai kamera berpindah jauh. `smoke_bayangan` memeriksa bahwa saat kart diam rekaman tidak diulang terus.
- Matahari dihitung dalam satu lintasan. Kekuatannya disesuaikan lewat `ENERGI_SATU_LINTASAN` dan `ENERGI_BENDA`, supaya terangnya sama dengan versi komputer.
- Kart, karakter, dan warga bergerak, jadi tidak direkam. Semuanya memakai bayangan lembut di tanah yang jatuh menjauhi matahari (`PetaBayangan.arah_jatuh()`).
- Di kapal, rekaman ikut bergerak bersama kapal (`PetaBayangan.ikuti()`).
- Tingkat 0 memakai tepi bayangan 3×3 yang lembut, tingkat 1 sampai 3 empat titik, tingkat 4 tanpa rekaman.

`BahanAlam` menyisipkan kode ini ke semua bahan yang terkena cahaya. Bahan baru lewat `BahanAlam._buat()` ikut dengan sendirinya.

Kesalahan yang pernah terjadi: rumus kilap sempat memakai kekuatan yang sama untuk semua bahan, sehingga sungai dan lumpur tampak putih menyilaukan. Sekarang kilap mengikuti `SPECULAR` dan `ROUGHNESS` tiap bahan.

Hasil ukur di komputer tanpa kartu grafis, 600×400, versi lama dan baru bergantian, tingkat 0:

| Yang diukur | Lama | Baru |
|---|---|---|
| Halaman gerbang candi, draw call | 194 | 165 |
| Halaman gerbang candi, segitiga | 317.633 | 230.362 |
| Waktu gambar rata-rata balap dan candi | 171 ms | 163 ms |
| Gerbang candi 1200×800 tanpa penghalus tepi | 87–90 ms | 80–82 ms |

Penghematan di tingkat tertinggi jadi sekitar 5–10%, tidak besar. Tingkat 4 kira-kira empat kali lebih ringan daripada tingkat 0. Angka ini hanya untuk perbandingan. Laju dan suhu di HP belum diukur.

### Bayangan direkam sedikit demi sedikit (24 Des 2026)

Pemilik melaporkan versi Android sering macet saat berjalan di jalan candi. Sebabnya bukan mode luring: kode permainan tidak memakai internet. Seluruh peta bayangan (2048²) direkam ulang dalam **satu** gambar setiap sekitar 14 m, sehingga satu gambar itu jauh lebih berat daripada yang lain. Kompilasi shader sudah diperiksa dan tidak terjadi saat berjalan.

- Peta dibagi 16 petak (`PETAK` 4×4). Satu petak direkam per gambar ke peta cadangan, lalu kedua peta ditukar setelah semuanya selesai.
- Penyesuaian benda dicicil 48 benda per gambar (`SELARAS`).
- Peta penuh dalam satu gambar hanya dipakai saat babak dimulai atau murid berpindah jauh (`rekam()`).
- `Sprite2D` penyalin petak memakai `PHYSICS_INTERPOLATION_MODE_OFF`. Tanpa itu, posisinya terlambat satu gambar dan petak bergeser satu kolom.

Hasil di komputer uji tanpa kartu grafis (hanya untuk perbandingan, bukan angka HP):

| Jalan candi | Dulu | Sekarang |
|---|---|---|
| Panggilan gambar terbanyak | 375 | 324 |
| Segitiga terbanyak | 665 ribu | 579 ribu |
| Waktu gambar terlama | 338 ms | 300 ms |
| Panggilan gambar terbanyak saat balapan | 502 | 424 |

Peta hasil cicilan berbeda 21 titik dari sekitar 4,2 juta titik peta sekali rekam.

- Lima gambar di atas 40 ms dalam 1,3 detik dihitung lambat walau rata-ratanya cepat (`banyak_patah()`), jadi mutu turun lebih awal.
- Mode Otomatis di layar sentuh dibatasi 60 gambar per detik. Mode Tinggi tetap boleh sampai 90.
- Panel Pengaturan di HP menampilkan baris **Kelancaran** (`teks_kelancaran()`).

### Tersendat saat bunyi pertama

Semua bunyi dibaca saat game dibuka (`AudioManager.muat_semua()`). Dulu tiap bunyi dibaca dari penyimpanan saat pertama dipakai, misalnya bunyi gerbang candi terbuka.

### Tersendat saat akan start dan sesudah start (22 Des 2026)

Dulu pengukuran berjalan sejak menu sampai start, sehingga tingkat grafik turun tepat saat start. Turun tingkat juga mengganti mode bayangan, dan di WebGL itu membuat semua shader dikompilasi ulang di tengah balapan.

Sekarang:

- Pengujian selesai di menu. Mode bayangan hanya berubah di sana, atau saat murid mengganti tombol grafik sendiri.
- Penurunan tingkat saat bermain hanya mengubah hal yang tidak memicu kompilasi: resolusi 3D, jarak bayangan, dan jumlah tanaman.
- Setelah mode bayangan berubah, `Pemanasan` dijalankan lagi (`bayangan_diganti`).
- Lintasan kamera intro dekat kart pemain (lihat dokumen pemandangan), jadi tidak ada bagian peta jauh yang mendadak masuk layar.

## Tersendat saat efek pertama kali muncul

Di WebGL, shader dikompilasi saat sebuah bahan pertama kali digambar. `Pemanasan.jalankan()` (`scripts/core/pemanasan.gd`) mengumpulkan semua bahan di adegan, termasuk yang masih tersembunyi, lalu menggambarnya sekali sebagai kotak sangat kecil di depan kamera selama 3 bingkai. Mesh biasa, `MultiMesh` (termasuk partikel), dan bayangan memakai varian shader berbeda; tiap bahan hanya dipanaskan untuk varian yang benar-benar dipakainya. Tulisan 3D (`Label3D`) ikut dipanaskan menurut jenisnya.

Pemanasan terjadi **di balik layar muat**, sebelum tombol Main muncul. Bahan yang sudah pernah dipanaskan untuk mode bayangan yang sama dilewati. Bahan baru otomatis ikut selama sudah terpasang di sebuah node saat dunia dibangun; bahan yang baru dibuat di tengah permainan harus dititipkan di daftar `main._panaskan()` (contohnya `LajurTurbo.bahan()` dan `EfekBenturan.contoh_kilau_jalan()`).

Jumlah program shader yang dikompilasi, dihitung di komputer dengan grafik tingkat tertinggi:

| Saat | Sebelum | Sesudah |
|---|---|---|
| Layar muat | 431 | 336 |
| Tabrakan pertama | 54 | 0 |
| Balapan dibuka | 100 | 0 |
| Turbo pertama | 17 | 0 |
| Berpindah babak petualangan | tidak diukur | 1 |

Di browser jumlahnya juga tetap (489) sejak menu selesai diuji sampai semua babak dimainkan.

**Jangan memakai lampu titik (`OmniLight3D`) yang menyala di tengah permainan.** Begitu lampu seperti itu menyala, setiap bahan di sekitarnya butuh varian shader baru. Dulu kilat tabrakan dan cahaya turbo memakainya, sehingga tabrakan pertama, yang biasanya terjadi tepat setelah start, membuat laju jatuh ke 2 bingkai per detik di browser uji. Sekarang keduanya gambar cahaya tambahan (`EfekBenturan.kilau`).

## Layar kosong di browser (22 Des 2026)

Laporan pemilik: setelah dari dermaga, layar kosong; hanya langit dan tombol yang tampil.

Penyebabnya ada di Godot 4.3. Bila benda di dunia lebih dari 1.000 (`threaded_cull_minimum_instances`), pemilihan benda yang tampak dibagi ke beberapa thread. Ekspor web kita tidak memakai thread, jadi pembagian itu menghasilkan daftar kosong dan **tidak ada satu pun benda 3D yang digambar**. Di komputer gejala ini tidak pernah muncul. Jumlah benda di versi lama: 959 saat balap, 1.096 di laut, 1.019 di pulau.

Perbaikannya satu baris di `project.godot`: batas itu dinaikkan menjadi 1.000.000, sehingga pembagian ke thread tidak pernah dipakai. `tests/smoke_kualitas.gd` memeriksa bahwa pengaturan ini tidak hilang.

Pemanasan shader juga pernah gagal diam-diam karena batas yang sama: benda pemanasan membuat jumlahnya melewati 1.000, jadi tidak ada yang digambar dan shadernya baru dikompilasi saat bermain.

## Lonjakan beban: batas langkah fisika

Fisika berjalan 60 kali per detik dengan interpolasi visual. Kalau satu frame tertahan (misalnya saat tab pindah atau shader baru dikompilasi), Godot mengejar ketinggalan dengan menjalankan beberapa langkah fisika sekaligus di frame berikutnya. Dulu batasnya 8 langkah, jadi satu frame lambat bisa diikuti frame yang lebih lambat lagi (berantai). Sekarang `physics/common/max_physics_steps_per_frame=3` di `project.godot`. Gerakan tetap halus karena posisi yang digambar diinterpolasi, dan kualitas grafik tidak diturunkan.

Hasil pengukuran saat balapan (desktop, tanpa grafis): biaya per kart lawan sekitar 0,4 ms per langkah fisika, hampir seluruhnya di mesin fisika (bola kart terhadap bentuk trek), sedangkan skrip kart, AI, dan visualnya di bawah 0,15 ms. Node petualangan yang menunggu di peta hanya menjalankan animasi kecil atau langsung berhenti di awal fungsinya, jadi mematikannya tidak memberi penghematan berarti.

## Pemuatan awal lebih cepat (23 Des 2026)

| Komputer uji, peramban tanpa kartu grafis | Sebelum | Sesudah |
| --- | --- | --- |
| Sampai tombol mulai muncul (rata-rata 3 kali) | 23,2 detik | 17,2 detik |
| Dengan prosesor diperlambat 4 kali (1 kali) | 45,4 detik | 35,4 detik |
| Program shader sebelum menu | 563 | 401 (248 di antaranya kosong) |
| `index.pck` | 15,5 MB | 13,5 MB |

Angka ini tanpa hambatan jaringan dan belum diukur di HP atau tablet sungguhan.

- **Dunia dibangun bertahap di web.** Lintasan dan menu siap lebih dulu. Candi, sungai, kapal, pulau, dan gua dibangun satu langkah per bingkai setelah tombol mulai muncul (`main.langkah_dunia`). Bila murid menekan mulai sebelum selesai, sisanya dituntaskan saat itu juga (`_tuntaskan_dunia`).
- **Shader yang sama dipakai bersama.** `BahanAlam` menyimpan satu objek `Shader` per kode, sehingga tidak dikompilasi berulang.
- **Varian peta cahaya dilewati.** Godot 4.3 mengompilasi varian shader dengan peta cahaya (lightmap) untuk setiap bahan, padahal game ini tidak memakainya. `web-shell/mulai.js` menggantinya dengan shader kosong. Pemeriksaan di balapan dan enam babak menunjukkan varian kosong itu tidak pernah dipakai menggambar. **Bila suatu saat `LightmapGI` ditambahkan, hapus bagian `kosong` di `mulai.js`,** karena benda dengan peta cahaya tidak akan terlihat.
- **Gambar yang tidak dipakai tidak ikut diekspor** (`exclude_filter` di `export_presets.cfg`).

Uji: `tests/smoke_muat_bertahap.gd`.

## HP cepat panas (23 Des 2026)

Pemilik melaporkan Xiaomi 11 Ultra (layar 3200 × 1440, 120 Hz) agak panas. Penyebab yang ditemukan, semuanya di luar isi dunia 3D:

| | Sebelum | Sesudah |
|---|---|---|
| Kanvas dibuat ulang (layar 914 × 411, rasio 3,5) | di setiap gambar | sekali saat dibuka |
| Ukuran kanvas di layar itu | 3199 × 1438 (4,6 juta piksel) | 2310 × 1038 (2,4 juta) |
| Gambar per detik di layar 120 Hz | sampai 120 | 60 |
| Saat membaca soal atau peta penuh | sama dengan bermain | sekitar 30 |
| Saat dijeda di layar "Main (Layar Penuh)" | sama dengan bermain | sekitar 10 |

Resolusi 3D, bayangan, dan penghalusan tepi tidak diturunkan. Suhu belum diukur di HP; angka di atas berasal dari peramban uji dan simulasi layar.

- **Kanvas dibuat ulang tiap gambar.** Mesin web Godot 4.3 membandingkan lebar kanvas (bilangan bulat) dengan lebar layar × rasio piksel (sering pecahan, misalnya 393 × 2,75 = 1080,75). Keduanya tidak pernah sama, jadi kanvas dialokasikan ulang terus. `ekspor-web.sh` menambal `index.js` hasil ekspor (`ganti_mesin`). Bila versi Godot diganti dan kodenya berubah, ekspor berhenti dengan pesan, bukan diam-diam tanpa tambalan.
- **Batas piksel kanvas.** `gw.rasio()` di `mulai.js` membatasi kanvas 2,4 juta piksel (`BATAS_KANVAS`), hanya di layar sentuh. Tulisan dan tombol mengikuti ukuran ini, sedangkan dunia 3D punya batas sendiri (tabel tingkat grafik di atas).
- **Batas laju.** `mulai.js` membungkus `requestAnimationFrame` dan melewatkan giliran yang terlalu rapat (`JARAK_GAMBAR`). Jaraknya dihitung dari waktu, bukan jumlah giliran, supaya HP yang butuh 10 milidetik per gambar tidak jatuh ke 40. Semua pemakai `requestAnimationFrame` dilayani pada gambar yang sama, supaya tidak ada yang kehabisan giliran. Layar 90 Hz tetap 90 karena 60 tidak bisa dibagi rata di sana dan akan terasa patah-patah. Mode Hemat memakai 45 di layar 90 Hz.
- **Siapa yang memilih laju.** `KualitasAdaptif.laju_layar()`: penuh selama dunia dibangun dan HP diuji, hampir berhenti saat dijeda halaman, tenang saat game berhenti untuk soal atau peta, dan penuh saat bermain. Tombol Main mengembalikan laju penuh seketika.

Uji: `npm run test:laju` (laju di layar 60, 90, 120, dan 144 Hz, batas piksel, dan kanvas yang hanya dibuat sekali) dan `tests/smoke_kualitas.gd`.

## Pengujian

- Semua smoke test lulus. Dua tes baru: `smoke_kualitas` (HP cepat, sedang, lambat, sangat lambat, dan browser yang dibatasi 30 bingkai per detik) dan `smoke_menapak` (ban, kaki, lompatan; jalankan dengan `--fixed-fps 60`).
- Beban gambar dan CPU diukur dengan skrip sementara di `xvfb-run` dengan `--rendering-driver opengl3`.
- Uji browser (Chromium dengan GPU perangkat lunak, 844×390, CSP yang sama dengan situs): draw call per bingkai saat balapan 1.424–1.790 → 277–321, segitiga 742–856 ribu → 168–195 ribu. Versi baru di sana sudah turun sendiri ke tingkat grafik terendah, jadi angka ini bukan perbandingan pada mutu yang sama. Tombol mulai muncul lebih lambat (5 → 19 detik di browser uji) karena dunia dan shader disiapkan di depan, bukan di tengah permainan.
- **Belum diuji di HP atau tablet sungguhan.** Laju bingkai di perangkat nyata harus diperiksa pemilik.

## Tikungan pantai saat selip dan turbo (24 Des 2026)

Laporan pemilik: gambar tersendat di tikungan ujung timur saat selip.

- **Sebab.** Di tikungan itu kamera berputar menghadap seluruh pulau, dan semua benda jauh digambar rinci. Saat selip kamera berputar lebih cepat, jadi bebannya melonjak dalam waktu lebih singkat. Asap, percikan, cahaya turbo, gerak kart, dan bayangan tidak menambah beban yang terukur.
- **Tingkat jauh.** Tanaman lintasan mendapat bentuk ketiga (`Rakit.siluet_dari`) mulai 175 m, digabung satu jenis per petak. Stupa di atas 150 m memakai pahatan ringkas tanpa bayangan. Pilar candi hilang di atas 240 m. Bendera, penjor, dan tiang listrik dipecah per petak 150 m dan hilang di atas 330 m. Pohon di gunung air terjun memakai bentuk sederhana di atas 260 m.
- **Penyederhanaan otomatis.** `MeshJauh` menghitung tingkat ringan jalan candi, tanggul sungai, jembatan kabel, halaman candi, dan rambu di latar belakang. Di web tanpa utas ini dilewati supaya waktu muat tidak bertambah.
- **Irama gambar (Android).** Layar 90 dan 144 Hz bermain di 90 dan 72 gambar per detik. Bila HP tidak kuat, `KualitasAdaptif` dulu diam saja sampai rata-ratanya melewati 19,5 ms. Sekarang batasnya mengikuti laju layar: mutu turun satu tingkat dulu, lalu laju turun ke 45 atau 48 yang rata. Layar 60 dan 120 Hz tidak berubah.

Beban di tikungan itu dengan selip, diukur di komputer (segitiga dalam ribu / panggilan gambar):

| Saat | Sebelum | Sesudah |
|---|---|---|
| Masuk tikungan | 130 / 220 | 108 / 215 |
| Tengah | 276 / 310 | 183 / 309 |
| Keluar tikungan | 404 / 443 | 295 / 431 |

Belum diukur di HP atau tablet sungguhan. Uji: `tests/smoke_jauh.gd`.

## Pendaratan kart mulus (24 Des 2026)

Laporan pemilik: mobil terasa kasar saat mendarat dari lompatan.

- **Sebab.** Tiap langkah fisika kecepatan diproyeksikan ke kemiringan jalan, jadi laju nyata berbeda jauh dari angka spidometer dan hilang saat roda menyentuh jalan. Badan kart langsung mengikuti kemiringan jalan, dan kamera mengejar tinggi kart tanpa peredam.
- **Perbaikan.** Gaya tempel jalan hanya tegak lurus ke bawah, badan menunduk mengikuti arah jatuh selama di udara lalu menyesuaikan jalan dalam 0,4 detik (`PANDANG_DARAT`), suspensi dihitung dengan cara yang stabil, dan tinggi kamera memakai pegas teredam yang tidak bergantung pada laju gambar.

| Saat mendarat | Sebelum | Sesudah |
|---|---|---|
| Laju nyata dibanding spidometer | 0,36–1,05 | 0,89–1,03 |
| Laju terendah yang tersisa | 33% | 93% |
| Perubahan ayunan badan per gambar | 4,11° | 0,76° |
| Sentakan tinggi kamera per gambar | 0,088 m | 0,019 m |

**Lawan disetel ulang.** Perbaikan ini membuat lawan 5–6% lebih cepat per putaran, sedangkan pemain uji hanya 1–3%. `FAKTOR_RIVAL` diturunkan dari 1,0/0,95/0,9 ke 0,97/0,907/0,86 supaya selisihnya kembali. Hasil pemain otomatis tiga putaran: selisih ke lawan terdepan 7,4 detik (lama), 1,2 detik (sebelum disetel), 6,6 detik (sekarang).

Uji: `tests/smoke_mendarat.gd` (kode lama gagal di 4 dari 6 pemeriksaan).

## Sisa gambar tertahan di tengah permainan (24 Des 2026)

- **Lagu berganti.** Lagu disalin dan didaftarkan ke peramban saat pertama diputar, 2–3 detik setelah babak dimulai. Sekarang disiapkan saat dunia dibangun atau di balik layar gelap (`PemutarMusik.siapkan`), sekali saja. Suara efek juga didaftarkan sekali, tidak diulang tiap babak.
- **Shader yang terkena lentera.** Bahan di bawah tanah punya varian shader khusus bila terkena lampu. Pemanasan dulu hanya menyiapkan varian tanpa lampu, sehingga sisanya dikompilasi saat murid berjalan. `Pemanasan.jalankan(..., berlampu)` menyiapkan keduanya, termasuk bahan karakter.
- **Masuk gua.** Ruang bawah tanah dibangun dalam satu gambar. Sekarang pekerjaannya dipangkas dengan hasil yang sama, lalu dicicil per 30 ms (`RuangGua._napas`) di web dan HP. Layar tetap gelap dengan tulisan "Memasuki ..." sampai ruang dan shader siap. `main.menuju_bawah` menahan layar supaya tidak terbuka lebih dulu.
- **Tombol dan HUD.** Menggeser stik dulu menggambar ulang semua tombol. Sekarang stik (`StikSentuh`), tiap tombol, dan panah tujuan terpisah dan hanya digambar bila berubah. Spidometer memakai satu shader, titik peta memakai satu tekstur, dan waktu ditulis 20 kali per detik. Tampilannya sama.

Gambar yang tertahan, diukur di Chromium tanpa kartu grafis di komputer uji (milidetik, masing-masing satu kali jalan):

| Saat | Sebelum | Sesudah |
|---|---|---|
| Tertahan terlama di tengah main: balap | 74 | 38 |
| Sungai | 79 | 28 |
| Laut | 81 | 58 |
| Pulau | 46 | 26 |
| Gua | 125 | 30 |
| Perut Bumi | 130 | 26 |
| Kampung | 77 | 46 |
| Tertahan terlama saat masuk Gua | 5.339 | 1.345 |
| Tertahan terlama saat masuk Perut Bumi | 3.438 | 592 |
| Pengiriman data gambar per bingkai saat balap | 67 | 29 |

Laju gambar rata-rata di komputer uji praktis tidak berubah (median balap 19,6 dan 20,0 ms). Yang hilang adalah hentakannya. Saat masuk babak masih ada jeda di balik layar gelap, dan di awal sungai jeda itu sedikit lebih lama karena lagu disiapkan di sana. **Belum diukur di HP atau tablet sungguhan.**

Uji: `tests/smoke_gua_bertahap.gd` (isi ruang sama dengan yang dibangun sekaligus, layar tetap gelap, dan keluar ke menu di tengah pembangunan).

## Patah-patah di jembatan merah (25 Des 2026)

Laporan pemilik: gambar tersendat di jembatan merah, sesudah garis finis putaran ketiga.

- **Bukan karena finis.** Sesudah finis kart dikemudikan otomatis. Gerak kart dan kamera tetap rata, dan tidak ada pekerjaan tambahan. Daerah dua jembatan sampai Kampung Nusantara memang bagian lintasan yang paling berat digambar.
- **Lantai jembatan.** Lantai digambar dua sisi, jadi sisi bawahnya diwarnai penuh lalu tertutup aspal. Luasnya kira-kira separuh layar. Sekarang satu sisi. Ujung lengkung di pilar `JembatanKabel` dulu terbuka dan hanya tertutup oleh sisi dalam dinding, sekarang ditutup (`_tutup_lengkung`).
- **Benda di luar lintasan.** Papan, hiasan candi, dermaga hulu, jembatan goyang, tanaman kecil taman candi, dan semak tepi sungai digambar selama balapan walau hampir tidak terlihat dari jalan. `Vegetasi.tandai_balap` memberi benda itu jarak pandang khusus balapan. `Vegetasi.atur_balap` memasangnya dan mengembalikan jarak semula saat berjalan kaki atau berperahu.

Diukur di komputer uji tanpa kartu grafis, 900 x 600, kart diam di titik yang sama, dua kali bergantian (milidetik per gambar, segitiga dalam ribu, panggilan gambar):

| Titik lintasan | Waktu | Segitiga | Panggilan gambar |
|---|---|---|---|
| Jembatan Samudra, tengah (40) | 215 ke 152 | 231 ke 201 | 277 ke 245 |
| Jembatan Samudra, ujung (80) | 203 ke 160 | 267 ke 237 | 306 ke 274 |
| Antara dua jembatan (110) | 150 ke 142 | 283 ke 249 | 318 ke 287 |
| Jembatan merah, tempat laporan (142) | 179 ke 160 | 251 ke 231 | 262 ke 251 |
| Ujung jembatan merah (160) | 186 ke 164 | 232 ke 223 | 254 ke 246 |
| Kampung Nusantara (180) | 175 ke 173 | 249 ke 220 | 258 ke 240 |
| Luar daerah itu (230 dan 350) | tetap | tetap | tetap |

Gambar dari jalan dibandingkan per titik. Yang berbeda hanya kotak pertanyaan yang berputar dan titik kecil di kejauhan. Pohon taman candi sempat diberi bentuk ketiga yang lebih ringan, lalu dibatalkan karena hematnya hanya 1 sampai 2% dan satu pohon tampak hilang.

**Belum diukur di HP atau tablet sungguhan.** Uji: `tests/smoke_jauh.gd`.

## Penyamaan dengan versi Android 0.6.9 (26 Des 2026)

Pemilik meminta versi Android 0.6.9 dibawa ke web. Isinya perubahan game 0.6.4 sampai 0.6.9.

| Bagian | Di web |
|---|---|
| Tinggi kart diratakan (`KartController._ratakan_tinggi`), kamera juara menyatu dengan kamera pengikut (`KartCamera.letak_ikut`) | Berlaku |
| Gerak benda di jalan, sungai, dan pulau diratakan antar langkah fisika (`GerakHalus`) | Berlaku |
| Panel kuis tiap bab disiapkan saat masuk petualangan, di balik layar gelap (`siapkan_panel`) | Berlaku |
| Kartu soal di balapan: laju melambat 0,18 detik sebelum kartu terbuka dan kembali dalam 0,3 detik (`AlihWaktu`), kartu berikutnya disiapkan lebih dulu | Berlaku |
| Laju gambar penuh selama bilah waktu soal bergerak | Berlaku |
| Pengunci detak layar, pendorong CPU, batas kanvas Android, dan mutu turun karena gambar telat | Tidak berlaku. `Irama` tidak menemukan pengunci di peramban, jadi semua bacaannya kosong |
| Tombol "Uji performa" | Disembunyikan, hanya untuk Android |

Pilihan misi guru, tugas dari tautan, dan ruang bersama tidak diubah. Tidak ada permintaan server baru dan tidak ada migrasi D1. `quit_on_go_back=false` ditambahkan ke `project.godot` supaya sama dengan proyek Android; di peramban tidak berpengaruh.

Diuji dengan Chromium tanpa kartu grafis memakai CSP dari `_headers`: menu, pilih jalur, balapan, kartu soal, waktu habis, lalu balapan berlanjut. **Belum diukur di HP atau tablet sungguhan.**

Uji: `tests/smoke_finis.gd`, `tests/smoke_mulus.gd`, `tests/smoke_irama.gd`.

Temuan yang belum diperbaiki: di laptop layar sentuh, ketukan pertama ke pilihan jawaban sesudah memakai papan ketik tidak masuk, ketukan berikutnya masuk. Versi web sebelum penyamaan ini juga begitu. Dengan sentuhan saja, ketukan pertama langsung masuk.
