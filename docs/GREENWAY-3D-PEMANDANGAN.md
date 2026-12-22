# Greenway 3D: jalan, pemandangan, dan cahaya bernuansa Indonesia

Catatan teknis untuk perombakan tampilan lintasan `nusantara-greenway-3d`. Semua bentuk dibuat secara prosedural di GDScript. Tidak ada aset model atau tekstur baru.

## Berkas

| Berkas | Isi |
| --- | --- |
| `scripts/track/rakit.gd` (`Rakit`) | Fungsi statis untuk merakit geometri ke satu `SurfaceTool`: `segi3`, `segi3_halus`, `segi4`, `kotak`, `limas`, `putar` (benda putar dari profil), `tabung` (pipa melengkung), `gumpal` (bola tak rata untuk tajuk pohon), `daun` (helai daun melengkung), `bahan_warna`, `pasang`. `segi3` mengatur sendiri urutan titik dari arah normal yang diminta, jadi pemanggil tidak perlu memikirkan arah putaran segitiga. |
| `scripts/track/bahan_alam.gd` (`BahanAlam`) | Semua shader buatan sendiri, disimpan di cache: `aspal`, `dinding`, `rumput`, `tanah_warna`, `vegetasi`, `daun_tropis(helai, celah, robek)`, `bendera`, `bendera_logo(tekstur)`, `sungai`, `langit`. |
| `scripts/track/jembatan.gd` (`Jembatan`) | Jembatan pelengkung baja merah, sungai, dan danau kecil. |
| `scripts/track/vegetasi.gd` (`Vegetasi`) | Pohon kelapa, pisang, pohon rindang (termasuk trembesi bertajuk lebar), dan rumpun bambu. Semuanya `MultiMesh` dan masuk grup `kurangi_hemat`. |
| `scripts/track/track_builder.gd` | Aspal, kerb, dinding pembatas, lereng timbunan jalan, tanah. |
| `scripts/track/environment_builder.gd` | Sawah terasering, gunung, gunung api berasap, air terjun, desa, candi, gerbang start, penjor, bendera, tiang listrik. |
| `scripts/core/main.gd` `_siapkan_lingkungan` | Langit, kabut, tonemap, matahari dengan bayangan. |
| `tests/tangkap_pemandangan.gd` | Mengambil 10 foto (`pm_start`, `pm_jalan`, `pm_desa`, `pm_sawah`, `pm_candi`, `pm_udara`, `pm_bendera`, `pm_jembatan_dekat`, `pm_jembatan_udara`, `pm_sungai`) ke scratchpad. |

## Jalan

- Pita aspal kini selebar `LEBAR + 1.2` dan memakai UV: `UV.x` 0 sampai 1 melintang jalan, `UV.y` jarak tempuh dalam meter (`TrackBuilder.jarak`).
- Shader `aspal` menggambar langsung di permukaan: butiran aspal berlapis (derau diputar agar tidak tampak kotak-kotak), jalur ban yang lebih gelap, tambalan, retakan, garis tepi putih, garis tengah putus-putus 6 m, dan kerb merah-putih tiap 1,6 m. Garis putih terpisah yang lama dihapus.
- Fungsi `hash` memakai rumus tanpa `sin` supaya tetap stabil pada koordinat dunia yang besar di WebGL.
- Dinding pembatas memakai shader `dinding`: noda kotor di bagian bawah, sambungan beton tiap 4 m, dan lis abu-abu di atas.
- `_buat_lereng` membuat timbunan rumput dari tepi jalan turun ke tanah. Lebarnya `lebar_lereng(i) = min(1.1 × tinggi + 2, 15)`, jadi tidak menyentuh ruas jalan lain (jarak terdekat antar-ruas 31 m).
- `jarak_bebas(x, z)` memberi jarak sebuah titik ke tepi lereng terdekat. Dipakai untuk menanam pohon supaya tidak tertanam di jalan atau timbunan.
- Aspal, tanah, lereng, dan sawah tidak memancarkan bayangan. Ini mencegah bercak bayangan pada permukaan dua sisi dan menghemat proses bayangan.

## Ciri khas Indonesia

| Unsur | Letak | Catatan bentuk |
| --- | --- | --- |
| Candi bentar + spanduk "NUSANTARA GREENWAY" | Garis start | Dua menara bata merah bertingkat dengan sisi dalam rata, ciri gapura Bali. Menggantikan tiang dan palang hijau lama. |
| Penjor | 8 pasang di lurusan start | Bambu melengkung ke arah jalan, janur menggantung, sampian di ujung, sanggah kecil di kaki. |
| Bendera merah putih | Tiap 36 titik lintasan, berselang kiri-kanan | Shader `bendera` mengibarkan kain. Fasenya diambil dari posisi tiang supaya tidak seragam. |
| Bendera Rutusdev | 2,8 m di depan setiap bendera merah putih | Kain biru tua bergambar logo Rutusdev Edu dan pita kuning (`assets/bendera/bendera_rutusdev.png`, dibuat dari `web/public/logo-rutusdev-edu-dark.png`). Shader `bendera_logo` berkibar dengan fase sedikit berbeda dan membalik UV di sisi belakang, jadi logo tidak terbaca terbalik. Tiangnya 90% tinggi tiang merah putih, karena bendera negara tidak boleh lebih rendah. Impor tekstur tanpa kompresi VRAM, dengan mipmap. Berkas `.import`-nya sengaja ikut di-commit (`git add -f`), walaupun `*.import` diabaikan, supaya pengaturan ini tidak hilang. |
| Rumah joglo | Desa | Atap dua susun: penanggap landai dan brunjung curam. |
| Rumah limasan | Desa | Dinding plester berwarna, jendela berbingkai, atap perisai. |
| Masjid tajug tumpang tiga | Desa | Atap limas bersusun tiga dengan mustaka emas, gaya masjid Jawa lama. |
| Rumah gadang | Desa | Rumah panggung dengan atap gonjong melengkung. Satu atap memanjang dan dua atap melintang, total enam ujung runcing. |
| Warung kopi dan warung makan | Ujung desa, dekat jalan | Atap terpal, etalase jajanan, renteng jajanan bergantung, papan nama. |
| Candi bertingkat dengan stupa | Bukit di sisi utara (sudut 1,75 rad, radius 300 m) | Berdiri di atas batur batu 56 × 56 m yang tertanam ke dalam bukit, dengan tangga di keempat sisi, jadi tidak tampak melayang. Di atasnya enam teras persegi, tiga teras bundar dengan stupa terawang kecil, dan stupa induk. |
| Sawah terasering | Sisi selatan | Bergantian antara padi hijau, padi muda, dan petak tergenang (alfa warna titik < 1 berarti air, yang lebih licin dan memantulkan langit). Ada gubuk dan orang-orangan sawah bercaping. |
| Gunung api berasap | Di belakang sawah | Kerucut cekung dengan kawah dan puncak gundul. Asapnya `CPUParticles3D` (26 partikel) yang hanyut kena angin. |
| Pegunungan dan perbukitan | Sekeliling | Gunung berpuncak membulat dan berlereng tak rata, ditambah cincin bukit di cakrawala. |
| Kelapa, pisang, bambu, trembesi | Dekat jalan dan desa, tersebar di padang | Daun kelapa menyirip dan daun pisang sobek dibuat oleh shader `daun_tropis` dengan `discard`, tanpa tekstur. Daun ikut bergoyang. |
| Tiang listrik | Tiap 28 titik | Ditambah palang dan isolator. |

## Jembatan pelengkung merah

Terinspirasi dari jembatan pelengkung baja merah di jalan tol Jawa (foto rujukan dari pengguna). Bentuknya dibuat sendiri secara prosedural.

- **Letak.** Ruas `TrackBuilder.jembatan_awal` = `int(jumlah × 0,2)` sampai `jembatan_akhir` = awal + 34 (sekitar 68 m). Ruas ini dipilih karena paling lurus (belokan ≤ 5°) dan paling tinggi dari tanah (sekitar 10 m). `di_jembatan(i, sela)` dipakai untuk melewati tiang listrik dan bendera di ruas itu.
- **Fisika tidak berubah.** Kart tetap melaju di pita aspal yang sama. Dinding pembatas di ruas jembatan berwarna beton dan tetap punya tabrakan. Lereng timbunan tidak dibuat di ruas jembatan, jadi sungai terlihat di bawahnya.
- **Dek.** Sisi beton, sabuk gelagar baja terang, gelagar melintang di bawah tiap 4 m, lantai tepi, kepala jembatan di kedua ujung, dan pilar kaki pelengkung.
- **Pelengkung.** Dua pelengkung (`TINGGI_PELENGKUNG` 22 m, profil `sin^0,75`) yang condong dari jarak 10 m di kaki ke 6,2 m di puncak. Lima balok lintang dan bresing silang menghubungkan keduanya di bagian atas. Bahan merah sedikit metalik.
- **Kabel penggantung.** Kabel putih dari pelengkung ke tepi dek setiap 2 titik lintasan, kira-kira 60 kabel.
- **Papan nama.** "JEMBATAN NUSANTARA" berdiri di depan jembatan.
- **Sungai.** Air cokelat selebar 20 m dengan tepian tanah 29 m. Shader `sungai` membuat riak bergerak dengan normal dari derau dan sedikit fresnel. Hulu sungai ada di gunung sumber (`JARI_SUMBER` 85 m, tinggi 85 m) sekitar 300 m dari jembatan. `_gunung(..., lembah)` memotong lembah berbentuk V ke arah sungai: kolom titik gunung disejajarkan dengan arah lembah, derau dimatikan di dasar lembah, dan tinggi dasar mengikuti `EnvironmentBuilder.tinggi_dasar_lembah`, jadi aliran bisa diletakkan tepat di dasarnya. Dari kepala lembah ada air terjun kecil (shader `air_terjun`) di dinding curam, lalu alur air selebar 3 sampai 5 m turun ke kaki gunung. Dari situ sungai berliuk dan melebar halus dari 5 m ke 20 m di jembatan. Gunung lain yang akan menimpa sungai atau gunung sumber tidak dibuat (`_menimpa_sungai`). Setelah jembatan merah, sungai berbelok di dalam lingkaran lintasan (kurva Catmull-Rom `_hilir`, menjauhi jalan) lalu keluar lagi di bawah jembatan kabel dan bermuara ke laut. Lebarnya 20 m di jembatan merah, 34 m di jembatan kabel, lalu melebar sampai 84 m di mulut muara. Pohon tidak ditanam di sungai (`Jembatan.hindari`).
- **Deret kotak pertanyaan 1** ada di 0,28 panjang lintasan supaya tidak jatuh di jembatan.

## Jembatan kabel (gaya jembatan selat)

Terinspirasi dari foto jembatan kabel dengan pylon beton berbentuk H dan kabel merah dari pengguna. Bentuknya dibuat sendiri (`scripts/track/jembatan_kabel.gd`, kelas `JembatanKabel`), dengan papan nama "JEMBATAN SAMUDRA".

- **Letak.** `TrackBuilder.kabel_awal` = 40 sampai `kabel_akhir` = 104 (sekitar 128 m). `di_jembatan` kini mencakup kedua jembatan, jadi lereng, tiang listrik, dan bendera otomatis dilewati.
- **Dek.** Memakai `Jembatan.dek(...)` yang sama dengan jembatan merah, tanpa kaki pelengkung.
- **Dua pylon** di ±16 titik dari tengah. Kaki pylon menyempit di bawah dek (8,4 m), melebar di dek (11,8 m), lalu menyempit lagi ke puncak (8,6 m) setinggi 40 m. Ada tiga balok lintang (di bawah dek, +17 m, dan puncak), kaki limas di atas pondasi, penangkal petir, serta lampu suar merah yang menyala.
- **Kabel merah.** 72 kabel bentuk kipas-harpa: 9 kabel per sisi, per arah, per pylon, dari kaki pylon ke tepi dek.
- **Jembatan pendekat** dengan pilar dinding dan lengkung elips di bawah dek (`_lengkung`), seperti deretan lengkung di foto.
- **Lampu jalan** setiap 5 titik di kedua sisi (22 tiang).

## Laut, pantai, dan muara

- Garis pantai ditentukan oleh `Jembatan.jarak_laut(x, z)`: arah laut `SUDUT_LAUT` 0,5 rad (tenggara), jarak `PANTAI` 330 m dengan liukan dua sinus. Nilai positif berarti di laut.
- **Laut** (shader `laut`): warna dari warna verteks, toska dangkal ke biru tua sampai 2,6 km, dengan gelombang tiga lapis derau dan fresnel. **Pantai pasir** selebar sekitar 33 m dengan pasir basah di garis air. **Ombak** (shader `ombak`) berupa garis buih yang bergerak ke darat, dan tidak dibuat di mulut sungai.
- **Muara.** Warna air sungai memudar ke warna laut (warna verteks R) dan memudar juga dari tepi ke tengah (UV.x), jadi aliran cokelat menyatu ke laut tanpa garis tajam.
- **Perahu jukung** dengan cadik bambu, sebagian berlayar segitiga: 7 di laut dan 2 di muara.
- **Kelapa pantai** (46 batang, sedikit condong ke laut) di `Vegetasi._tanam_pantai`. Pohon biasa tidak ditanam di dalam 14 m dari laut.
- Gunung latar yang akan menimpa laut tidak dibuat, dan cincin bukit cakrawala diturunkan mendekati pantai lalu dihilangkan di atas laut. Dari laut, cakrawala terlihat sebagai laut lepas.

## Cahaya dan langit

- Shader langit `langit`: gradasi zenit ke cakrawala, piringan dan halo matahari, serta awan kumulus dari fbm empat oktaf. Shader ini tidak memakai `TIME`, jadi peta radiance hanya dihitung sekali.
- Tonemap Filmic (exposure 1,08), saturasi 1,12, kontras 1,05.
- Kabut 0,00042 berwarna biru keabu-abuan. Nilai yang lebih tinggi membuat gunung tampak pucat.
- Matahari hangat (`1.0, 0.95, 0.86`) dengan bayangan dua split sejauh 80 m.
- Warna titik memakai `vertex_color_is_srgb`, dan shader mengubahnya dengan `linier()`. Tanpa ini, warna tampak pudar dan pastel.

## Mode Grafik Hemat

`TouchControls.terapkan_grafik` sekarang:

- mematikan bayangan matahari (grup `matahari`);
- menampilkan 55% pohon saja (`Vegetasi.terapkan_hemat` mengatur `visible_instance_count`);
- tetap menurunkan skala render 3D ke 0,7.

## Anggaran

Sekitar 280 pohon (84 kelapa, 54 pisang, 120 pohon rindang, 22 rumpun bambu) dalam 10 `MultiMesh`. Desa, candi, gunung, dan sawah masing-masing satu mesh gabungan berbahan warna titik. Total panggilan gambar untuk pemandangan sekitar 30. Di desktop, jalan selesai dibangun dalam sekitar 40 ms dan seluruh pemandangan dalam sekitar 120 ms.

## Gaya balap: intro, lampu start, kotak pertanyaan, lajur turbo

Terinspirasi dari mekanik umum game balap kart. Visual, nama, dan asetnya buatan sendiri.

- **Intro.** `KartCamera.mulai_intro` berlangsung 4,2 detik. Kamera mulai di depan kart pemain, rendah dan menghadap wajah pembalap. Setelah jeda singkat kamera berputar lewat samping (sedikit naik di tengah putaran), lalu berhenti tepat di posisi kamera kejar di belakang kart. Gerakan memakai kurva smootherstep, dan titik akhirnya sama persis dengan `_posisi_ideal()`, jadi tidak ada lompatan saat kendali beralih ke kamera kejar (diuji di `smoke_intro`). HUD menampilkan pita sinema hitam, judul "NUSANTARA GREENWAY", dan teks "Sirkuit Sawah & Samudra · 3 Putaran". Ketuk layar atau tekan tombol apa saja untuk melewati (`main._input`). Kart terkunci selama intro, dan hitung mundur baru mulai setelah intro (`main._saat_intro_selesai`). Tes memakai `main.intro_aktif = false`.
- **Lampu start.** Papan empat lampu di atas layar: merah 1/2/3 saat hitung mundur 3/2/1, lalu keempatnya hijau saat GO, dan hilang 1,4 detik kemudian.
- **Grid start** dibuat berselang-seling (`GRID_RIVAL` 12/9/5, lajur kanan/tengah/kiri) supaya kamera tidak menempel ke kepala rival di belakang pemain.
- **Kotak pertanyaan** (`scripts/kuis/kotak_pertanyaan.gd`) menggantikan gerbang kuis. Ada 3 deret di 28 %, 55 %, dan 82 % lintasan, masing-masing 3 kotak di lajur −4,6/0/+4,6 m. Kotaknya kaca hijau dengan rangka kuning dan tanda "?" di empat sisi, berputar dan melayang. Kotak pecah jadi serpihan saat ditabrak, lalu muncul lagi setelah 4 detik.
  - Pemain yang menabrak kotak mendapat soal, paling banyak satu soal per deret per putaran.
  - **Jawaban benar:** turbo 2,4 detik, kecepatan langsung mendekati kecepatan boost, dan tulisan "TURBO!".
  - **Jawaban salah:** kecepatan dipotong 55 %, turbo dibatalkan, dan tulisan "MELAMBAT...".
  - Rival yang menabrak kotak mendapat boost dengan peluang 55 %.
- **Lajur turbo hijau** (`scripts/track/lajur_turbo.gd`): 5 bantalan di 38/47/66/74/92 % lintasan, berukuran 4,6 × 10 m, dengan panah chevron yang bergerak (shader unshaded). Kart apa pun yang lewat mendapat boost 1,3 detik dan kecepatan minimal 105 %. Suara boost diputar otomatis oleh `AudioManager`.
- **Efek turbo.** Kamera mundur 1,3 m dan sedikit turun, FOV melebar sampai +12°. Api knalpot berkedip dan memanjang, ditambah lampu `OmniLight3D` oranye di belakang kart.
- Tes: `tests/smoke_intro.gd` (intro, lewati intro, lampu merah/hijau, lajur turbo, kamera turbo) dan `tests/smoke_kuis.gd` (kotak pertanyaan). Tangkapan layar: `tests/tangkap_fitur.gd`.

## Cara memeriksa

```
xvfb-run -a $GODOT --path . --rendering-driver opengl3 --resolution 1280x720 -s tests/tangkap_pemandangan.gd
xvfb-run -a $GODOT --path . --rendering-driver opengl3 --resolution 1280x720 -s tests/tangkap_layar.gd
```
