# Greenway 3D: Petualangan Nusantara (rencana dan status)

Nama yang tampil di layar, petunjuk belajar, dan simpanan dijelaskan di [GREENWAY-3D-EKSPEDISI.md](GREENWAY-3D-EKSPEDISI.md). Nama bab dan "XP" di dokumen ini adalah nama lama atau nama internal. **Besaran XP di semua bab mengikuti [ATURAN-BELAJAR.md](ATURAN-BELAJAR.md)**: soal 100/75/50, tamat bab 150, benda 25, tantangan bonus 50, masing-masing sekali.

Alur bersambung dalam satu dunia: **Nusantara Race → Candi Borobudur → Dermaga hulu → River Adventure (di bawah Jembatan Nusantara, lalu di bawah Jembatan Samudra) → Laut → Mystery Island.** Pemain memakai karakter yang sama dari awal sampai akhir. Kendaraannya berganti dari kart ke jalan kaki, lalu ke perahu.

Sumber desain: dokumen alur dari pemilik produk (percakapan 21 Des 2026). Gaya visual, model, dan nama tempat dibuat sendiri. Tidak meniru game atau aset tertentu.

## Peta babak ke dunia yang sudah ada

Sebagian besar landmark sudah ada di sirkuit, jadi petualangan memakai dunia yang sama dan hanya menambah jalur jalan kaki, jembatan hutan, dermaga, dan pulau.

| Babak | Tempat di dunia | Sudah ada | Perlu dibuat |
|---|---|---|---|
| 1. Nusantara Race | Sirkuit | Balapan, kuis, turbo | Urutan finis: kart menepi ke parkir dekat jalan candi, pemain turun |
| 2. Candi Borobudur | Bukit utara (`SUDUT_CANDI`, radius 300 m) | Candi bertingkat, stupa | Jalan setapak dari parkir, gerbang, titik relief/stupa, kuis sejarah |
| 3. Dermaga hulu | Tepi sungai hulu, antara gunung sumber dan Jembatan Nusantara | Sungai hulu | Jalan setapak dari candi ke dermaga, dermaga, perahu, tombol "Naik Perahu" |
| 4. River Adventure: dua jembatan | Sungai di bawah sirkuit | Jembatan Nusantara (pelengkung merah), Jembatan Samudra (kabel), sungai, muara | Fisika perahu, batu dan batang kayu, koin, jeram kecil. Perahu wajib lewat di bawah Jembatan Nusantara dulu, lalu di bawah Jembatan Samudra. Di bawah tiap jembatan ada sorotan kamera dan kuis. |
| 5. Muara ke laut | Muara, pantai, jukung | Laut, ombak | Kamera menjauh saat perahu keluar ke laut lepas |
| 6. Mystery Island | Laut lepas (arah `SUDUT_LAUT`) | Laut, ombak | Pulau: pantai putih, hutan, gunung kecil, air terjun, gua, reruntuhan, area rahasia |

**Urutan wajib.** Permintaan pemilik (21 Des 2026): dua jembatan sirkuit dilewati dengan perahu. Dermaga ada di hulu Jembatan Nusantara, dan sungai mengalir di bawah Jembatan Nusantara, lalu di bawah Jembatan Samudra, lalu ke muara. Perahu hanya bisa bergerak di dalam alur sungai, jadi kedua jembatan pasti dilewati berurutan. Jalan kaki dibatasi pagar dan semak, tanpa jalan pintas.

Jembatan Hutan (kayu dan tali) dari dokumen awal menjadi pilihan tambahan untuk jalan kaki candi → dermaga, menyeberangi alur kecil dari mata air. Belum dijadwalkan.

## Sistem bersama

- **Karakter.** Enam murid SD, SMP, dan SMA dengan satu rangka yang sama untuk kart dan jalan kaki, dengan pilihan kerudung untuk murid perempuan. Animasi lari, lompat, naik, dan turun dihitung di Godot. Lihat [KARAKTER-MURID.md](KARAKTER-MURID.md).
- **Kamera.** Kamera balap → kamera jalan kaki third-person (orbit dengan geser layar atau stik kanan) → kamera ikut perahu. Pergantian kamera selalu dibaurkan, tidak dipotong.
- **Kuis untuk semua mata pelajaran.** Permintaan pemilik (21 Des 2026): desain kuis harus cocok untuk semua mapel.
  - Soal di semua babak diambil dari bank soal guru (`BankSoal`, diisi dari misi Game Studio). Hanya bila guru belum mengirim soal, dipakai soal bawaan Nusantara yang berbeda tiap babak ([GREENWAY-3D-SOAL-NUSANTARA.md](GREENWAY-3D-SOAL-NUSANTARA.md)). Tidak ada soal yang dikunci ke tempat tertentu. Candi, sungai, dan pulau hanya latar dan tempat soal muncul, jadi kuis Matematika, PAI, atau Bahasa Inggris tetap masuk akal di candi.
  - Fakta tentang tempat (misalnya tahun pembangunan Borobudur) tampil sebagai info wisata di spanduk, bukan sebagai soal, dan tidak dinilai.
  - Jawaban benar memberi XP. Jawaban yang belum tepat membuka bantuan belajar.
  - Detail teknis ada di bagian "Kuis lintas mata pelajaran" di bawah.
- **Progres.** `Petualangan` menyimpan babak, XP, koin, dan artefak di `user://petualangan.json`. Pemain melanjutkan dari babak terakhir.
- **Kontrol.** Satu stik kiri untuk bergerak, tombol aksi kontekstual ("Lompat", "Naik Perahu", "Periksa"), keyboard WASD atau panah plus Spasi dan F. Gamepad dan daftar lengkap ada di `docs/GREENWAY-3D-KONTROL.md`.

## Dampak ke server dan database

- Semua simulasi berjalan di perangkat murid. Server tidak ikut menghitung.
- Berkas game statis (pck sekitar 7–8 MB sekarang) di-cache browser dan CDN. Babak baru sebagian besar prosedural, jadi ukurannya hanya naik sedikit.
- Database hanya menerima ringkasan saat satu babak selesai (skor, XP, jawaban kuis), satu kiriman per murid per babak. Tidak ada polling selama bermain.
- Multiplayer real-time tidak termasuk rencana ini.

## Milestone

| # | Isi | Status |
|---|---|---|
| M1 | Model RUTU berdiri; `Petualangan` (status dan simpan); urutan finis → kart menepi → turun; kontrol dan kamera jalan kaki; jalan setapak dari parkir ke gerbang candi | selesai |
| M2 | Eksplorasi candi: tangga dan teras bisa dinaiki, titik relief/stupa dengan sorotan kamera, kuis dari bank soal guru, petunjuk ke sungai | selesai |
| M3 | Jalan setapak candi → dermaga hulu, dermaga dan perahu: naik dan turun, fisika air (apung, oleng, belok), percikan dan jejak air | selesai |
| M4 | River Adventure: balap perahu ketinting melawan 3 bot dari kaki air terjun ke muara (sekitar 1,2 km, lima tahap), di bawah jembatan lengkung dan jembatan kabel; kotak pertanyaan memberi turbo; batu, kayu hanyut, buaya, ikan toman; perahu bisa rusak dan tenggelam (etape diulang); tepian sungai berliku dan berhias | selesai |
| M5 | Muara ke laut: kamera menjauh, ombak lebih besar, pulau terlihat di kejauhan, kotak pertanyaan turbo, lumba-lumba, karang, merapat di dermaga pulau | selesai |
| M6 | Mystery Island: pendaratan, rintangan pulau (kepiting, kelapa jatuh, rawa lumpur, batu bergulir), 4 kotak pertanyaan, 3 keping pengetahuan dengan kuis, rahasia (peti kuno, 5 kerang emas), masuk Gua Misteri dan rekap | selesai |
| M7 | Bab 6, Gua Terlarang: lima misi dalam gua ([catatan](GREENWAY-3D-GUA.md)) | selesai |
| M8 | Bab 7, Dunia di Perut Bumi: sungai, danau, hutan kristal, kota yang hilang, dan gerbang ([catatan](GREENWAY-3D-PERUT-BUMI.md)) | selesai |
| M9 | Bab 8, Rahasia Jantung Bumi: balai altar, lautan inti, ujian penjaga, peninggalan terakhir, dan lolos dari reruntuhan ([catatan](GREENWAY-3D-JANTUNG-BUMI.md)) | selesai |
| M10 | Kembali ke Kampung Nusantara: pelayaran pulang, penyambutan, penghargaan, dan kampung sebagai pusat ([catatan](GREENWAY-3D-KEPULANGAN.md)) | selesai |

Catatan teknis tiap milestone ditambahkan ke dokumen ini saat dikerjakan.

## M1: dari garis finis ke gerbang candi

![Petualangan M1](img/petualangan-m1.jpg)

**Alur.** Panel hasil balapan punya tombol "Lanjut Petualangan: ke Candi" (`RaceHud.petualangan`). `main.mulai_petualangan()` lalu menjalankan urutan berikut:
1. Layar menggelap 0,35 detik.
2. Semua kart dikunci dan kart pemain dipindah ke parkir di lajur luar.
3. Pengemudi di kart disembunyikan.
4. Model berdiri muncul di kursi dan melompat melewati dinding pembatas ke pelataran (busur 2,4 m, 0,95 detik), dengan bunyi `lompat` lalu `mendarat`.
5. Kamera berpindah dari kamera balap ke `KameraJalan` dengan pembauran 1,4 detik.

Dari sana pemain menuruni tangga batu, berjalan di jalan setapak berpagar bambu, lalu sampai di gerbang candi bentar "KAWASAN CANDI". Di gerbang pemain mendapat fakta singkat tentang Borobudur, lalu panel "Babak 2" muncul.

| Berkas | Isi |
|---|---|
| `scripts/petualangan/petualangan.gd` (`Petualangan`) | Babak (`balap`, `candi`, `dermaga`, `sungai`, `laut`, `pulau`), XP, koin, artefak, karakter. Disimpan di `user://petualangan.json`. `capai()` hanya maju, tidak pernah mundur. |
| `scripts/petualangan/karakter_jalan.gd` (`KarakterJalan`) | `CharacterBody3D` dengan kapsul 0,38 × 1,7 m. Lari 6,2 m/s, lompat 8,2 m/s, gravitasi 24. Arah gerak relatif ke `yaw_kamera`. Animasi prosedural pada rangka lewat `TubuhMurid` (ayun kaki dan lengan berlawanan, badan naik-turun dan condong, pose lompat), wajah lewat `WajahMurid`. Sinyal `melangkah` dan `mendarat` dipakai untuk bunyi. `batas` (Callable) menahan pemain di koridor. |
| `scripts/petualangan/wajah_murid.gd` (`WajahMurid`) | Ekspresi wajah (alis, mata berkedip, mulut, angguk, geleng) yang dulu ada di `KartModel`, sekarang dipakai bersama oleh kart dan karakter jalan kaki. |
| `scripts/petualangan/kamera_jalan.gd` (`KameraJalan`) | Orbit orang ketiga dengan jarak 6,2 m dan sasaran 1,55 m di atas kaki. Geser layar atau tetikus memutar kamera (`putar`). Setelah 1,6 detik tanpa sentuhan, kamera kembali pelan ke belakang arah lari. Sinar ke lapisan 1 memendekkan jarak supaya kamera tidak menembus dinding. |
| `scripts/petualangan/layar_jalan.gd` (`LayarJalan`) | Stik 2D di separuh kiri layar, geser separuh kanan untuk kamera, tombol LOMPAT. Keyboard: WASD/panah, Spasi, Q/E untuk kamera. Juga berisi teks tujuan dan jarak, XP, spanduk pengumuman, panel akhir babak, dan layar gelap untuk transisi. |
| Kamera tiba-tiba dari atas saat melompat | Di HP, peramban juga mengirim klik tetikus tiruan untuk setiap sentuhan. Ketukan pada tombol LOMPAT (yang ada di separuh kanan layar) dulu ikut dibaca sebagai tetikus kiri yang ditahan di separuh kanan, sehingga gerakan jari berikutnya memutar kamera, sering ke atas. `LayarJalan._input` kini mengabaikan semua event tetikus dari sentuhan (`DEVICE_ID_EMULATION`) dan semua event tetikus dalam 1 detik setelah ada sentuhan. Lonjakan geser kamera per event juga dibatasi 60 px supaya satu sentakan jari tidak membalik kamera. Diuji di `smoke_rintangan` (sentuh LOMPAT plus tetikus tiruan tidak mengubah yaw atau pitch). |
| `scripts/petualangan/jalur_candi.gd` (`JalurCandi`) | `rancang(trek)` memilih titik lintasan terdekat ke arah candi (bukan di jembatan) dan sisi luar lintasan. Isinya: pelataran di balik dinding, tangga (anak tangga 0,24 m, pijakan 0,42 m) sampai tanah, jalan setapak berliuk ke gerbang 96 m dari pusat candi. Juga dibangun pagar bambu, lentera batu, papan "CANDI BOROBUDUR", dan gerbang memakai `EnvironmentBuilder._candi_bentar`. Tabrakan berupa bidang miring di pelataran dan tangga (lapisan 6) ditambah lantai tak berhingga di permukaan tanah. `batasi()` menjepit posisi ke koridor garis tengah (lebar pelataran 3,4 m, tangga 2,8 m, jalan 3,4 m), jadi tidak ada jalan pintas. `zona_bebas()` mencegah pohon tumbuh di jalur. |

**Lapisan tabrakan.** Kart memakai lapisan 2 dan mask 1. Karakter jalan kaki memakai lapisan 5 dan mask 1 + 6. Tabrakan jalur ada di lapisan 6, jadi kart tidak terpengaruh.

**Suara.** `AudioManager.diam` mematikan mesin, angin, dan api turbo selama jalan kaki. Bunyi baru (disintesis di akhir `tools/buat_suara.py`): `langkah`, `lompat`, `mendarat`.

**Model.** Dibuat di `tools/blender/murid/`, lalu dipadatkan `tools/bangun_murid.gd` ke `assets/models/rapat/murid_<kode>.scn`. Lihat [KARAKTER-MURID.md](KARAKTER-MURID.md).

**Tes.** `tests/smoke_petualangan.gd` memeriksa:
- jalur dibangun, dan parkir tidak di jembatan
- model, lengan, dan kaki dimuat
- pengemudi kart disembunyikan, kamera pindah, HUD balap disembunyikan, mesin senyap
- progres tersimpan
- bunyi lompat, mendarat, dan langkah
- pemain tidak bisa keluar koridor saat didorong ke samping
- lompat
- sampai di gerbang, XP tersimpan, dan penjelajahan candi dimulai

`tests/tangkap_petualangan.gd` mengambil 8 foto `pt_*.png` (perlu `xvfb-run` dan `--rendering-driver opengl3`).

## M2: menjelajah Candi Borobudur

![Petualangan M2](img/petualangan-m2.jpg)

**Alur.** Begitu pemain sampai di gerbang kawasan candi, `JelajahCandi` (`scripts/petualangan/jelajah_candi.gd`) mengambil alih:

1. Batas gerak berpindah ke kawasan candi.
2. Empat titik jelajah ditandai lingkaran dan sinar emas bernomor.
3. Pemain berjalan di jalan setapak dari gerbang ke kaki tangga, lalu naik tangga lurus di sisi depan candi sampai teras puncak.
4. Tiap titik yang dimasuki menjalankan urutan ini:
   - karakter berhenti dan kamera menyorot obyeknya (`KameraJalan.sorot`);
   - spanduk menampilkan info wisata, yang tidak dinilai;
   - kuis dari bank soal guru muncul (judul "Kuis Candi · Titik n dari 4"). jawaban salah membuka bantuan belajar;
   - kamera kembali mengikuti pemain.
5. Setelah keempat titik diperiksa, progres maju ke babak `dermaga`, dan panel "Babak 2 selesai" tampil dengan petunjuk ke dermaga dan sungai.

| Titik | Tempat | Info wisata |
|---|---|---|
| 1. Relief Cerita | Lorong batur, dinding teras 1 | 2.672 panel relief (1.460 cerita, 1.212 hiasan), dibaca searah jarum jam |
| 2. Lorong Teras Bertingkat | Lantai teras 3, dinding teras 4 | Kamadhatu, Rupadhatu, Arupadhatu |
| 3. Stupa Berterawang | Tangga di antara stupa cincin pertama | 72 stupa berterawang berisi arca Buddha |
| 4. Stupa Induk | Teras melingkar paling atas | Candi Buddha terbesar, Warisan Dunia UNESCO sejak 1991 |

**Perubahan bentuk candi** (`EnvironmentBuilder._buat_candi`). Ukurannya kini diambil dari konstanta `JelajahCandi` supaya tangga dan tabrakan selalu cocok.
- **Teras persegi.** Setengah lebar teras `30 − 2,9k` (dulu `23 − 3k`) dan batur 66 m, sehingga teras melingkar teratas tidak lagi menjorok melewati teras persegi di bawahnya.
- **Sisi depan.** Sisi yang menghadap gerbang (`sisi_depan`) tidak lagi diberi tangga batu besar dan pilaster, karena sisi itu diisi tangga yang bisa didaki.
- **Stupa.** Cincin stupa digeser setengah langkah supaya tidak ada stupa tepat di sumbu tangga.

**Hiasan candi** (`scripts/track/hiasan_candi.gd`, `HiasanCandi`, 22 Des 2026).

![Relief dan stupa](img/petualangan-relief.jpg)

- **Relief.** Setiap dinding teras diisi panel relief: Buddha di relung berbingkai tiang, deretan tokoh, dan sulur bunga. Komposisinya mengikuti foto acuan pemilik. Foto itu hanya acuan; bentuk dan warnanya dibuat sendiri dengan Blender (`tools/blender/relief/`, dijalankan berurutan dari `r1_dasar.py` sampai `r7_ringan.py`), lalu dipanggang menjadi `assets/candi/relief_warna.png` dan `relief_normal.png`.
- **Tiga tingkat rincian.** Dua panel di titik jelajah memakai mesh 2.599 segitiga, panel dalam jarak 62 m memakai 359 segitiga, dan panel yang lebih jauh memakai bidang datar. Mesh dibuat ulang dengan `godot --headless --path . -s tools/buat_relief.gd`.
- **Ukiran stupa.** Stupa induk, stupa berterawang, dan stupa kecil di pagar memakai satu gambar ukiran (`assets/candi/ukiran_stupa.png`, dibuat `tools/buat_ukiran_stupa.py`): kelopak padma, manik, sulur, untaian bunga, tumpal, ceplok, simbar, dan susunan batu. Bentuk tiap sabuk ada di tabel `RINCI_*` di `hiasan_candi.gd`. Stupa induk Borobudur yang asli lebih polos; ukiran ini tafsiran seni atas permintaan pemilik.
- **Stupa.** 36 stupa berterawang mengelilingi stupa induk. Lubang belah ketupat digambar oleh bahan `BahanAlam.stupa()`, bukan geometri. Stupa kecil berjajar di tepi teras.
- **Tabrakan.** Bentuk tabrakan stupa terpisah dan lebih sederhana daripada bentuk yang terlihat.

**Tangga dan tabrakan.**
- **Profil tangga.** Profil (r, tinggi) dihitung sekali:
  - dari kaki bukit dengan kemiringan 32°;
  - tiap teras naik 2,6 m dalam 2,9 m (41,9°, di bawah batas lantai karakter 50°);
  - dari teras persegi teratas ke teras melingkar teratas, melintas di atas ketiga piringan.
- **Bentuk visual.** Anak tangga setinggi ±0,26 m dengan pipi tangga di kiri dan kanan.
- **Tabrakan tangga.** Bidang miring berdinding samping di layer 6.
- **Tabrakan candi.** Seluruh mesh candi plus bukitnya dijadikan `ConcavePolygonShape3D` di layer 6. Teras, piringan, stupa, dan lereng bukit bisa dipijak dan menghalangi, sedangkan kart (mask 1) tidak terpengaruh.
- **Tinggi lereng bukit** untuk kaki tangga dan jalan setapak diambil dengan menembakkan sinar ke salinan segitiga bukit (`bukit_candi`).

**Kamera.**
- Sinar kamera kini juga memperhitungkan layer 6, supaya kamera tidak menembus dinding teras.
- Permintaan pemilik (21 Des 2026): kamera jalan kaki harus tetap di belakang karakter, bukan dari atas. Karena itu geseran vertikal di layar kanan dibatasi ke 7°–30°, kepekaannya dikurangi, dan kamera kembali ke 17° setelah layar dilepas.

**Pengujian.**
- `tests/smoke_jelajah.gd` (17 pemeriksaan): pendakian dari gerbang ke puncak (±24 detik), kemiringan tangga, kuis, sorotan kamera, batas kawasan, titik relief bisa dipijak, XP, progres ke `dermaga`, dan panel akhir.
- `tests/tangkap_jelajah.gd` mengambil foto `jl_*.png`.

## M3: Dermaga Hulu dan perahu

![Perahu jukung melewati pelampung](img/petualangan-perahu.jpg)

Setelah panel "Babak 2 selesai" ditutup dengan tombol Lanjut, `main._mulai_babak_sungai()` menjalankan `BabakSungai` (`scripts/petualangan/babak_sungai.gd`). Babak ini terdiri atas tiga bagian:

- **Dermaga Hulu** (`dermaga_hulu.gd`). `DermagaHulu.rancang()` memilih titik sungai terdekat dari gerbang candi. Titik itu harus berada di separuh hulu, minimal 70 m dari jembatan lengkung, dan minimal 45 m dari sirkuit. Hasilnya: jalan setapak berlampu bambu dari gerbang, dermaga papan dengan tanjakan, pendopo, papan "DERMAGA HULU", dan sinar emas penanda. Tanjakan dan dek punya tabrakan di layer 6. Ujung atas tanjakan dibuat rata dengan dek, karena bibir setinggi 7 cm saja sudah terbaca sebagai dinding oleh kapsul karakter. Zona dermaga juga dikosongkan dari vegetasi.
- **Jalan dari candi ke dermaga dan petunjuk arah.** Dulu jalan dermaga dimulai tepat di titik gerbang lalu langsung berbelok ke samping, sehingga menembus salah satu tugu candi bentar dan tertutup. Sekarang jalan bercabang dari jalan candi 6 m di dalam halaman (`JARAK_CABANG`), bergeser 7 m ke samping (`GESER_CABANG`) supaya lewat di sebelah tugu, lalu melengkung (kurva Bezier) ke tepi sungai. Petunjuk arahnya:
  - papan kuning berbentuk panah "DERMAGA HULU" di pertigaan, menghadap pemain yang datang dari candi;
  - panah kuning di permukaan jalan setiap 6 m, menunjuk ke dermaga;
  - panah kompas kuning di layar, di sebelah teks "Tujuan: Dermaga Hulu". `DermagaHulu.titik_penunjuk()` memilih sasarannya: pertigaan bila pemain masih di halaman candi, lalu titik jalan dua ruas di depan, lalu ujung dermaga. Arahnya dihitung relatif terhadap yaw kamera (`LayarJalan.arah_penunjuk()`).

  `smoke_perahu` memeriksa bahwa jalan berjarak lebih dari 4,5 m dari kedua tugu, bercabang di dalam halaman, dan panah layar menunjuk ke pertigaan lalu ke depan.
- **Perahu** (`perahu.gd`, `Perahu`). Jukung prosedural dengan cadik bambu. Simulasinya buatan sendiri, bukan RigidBody:
  - gaya dorong mesin (sejak M4 perahu ini bermesin dan berkendali gaya tangki, lihat bagian M4);
  - hambatan linear dan kuadratik;
  - cengkram samping supaya perahu tidak "selip";
  - arus sungai 0,9 m/s ke hilir.

  Apung dihitung dengan pegas-peredam dari empat sampel gelombang (naik, angguk, oleng). Haluan sedikit terangkat saat melaju, dan perahu miring ke luar tikungan. Tepi sungai, batas hulu/hilir, dan tiang dermaga ditangani `_jepit()`, dengan pantulan, cipratan, dan sinyal `menabrak`. Tampilan diinterpolasi antar-langkah fisika supaya halus. Efeknya: buih jejak (tekstur radial lembut), semprotan haluan di atas 3,5 m/s, dan suara riak yang mengeras sesuai laju. Selama balapan perahu dimatikan (`PROCESS_MODE_DISABLED`), jadi tidak membebani apa pun.
- **Alur main**:
  1. Berjalan ke ujung dermaga.
  2. Tekan tombol jingga **NAIK PERAHU** (F/Enter di papan ketik). Karakter melompat ke kursi.
  3. Kamera berganti ke `KameraPerahu`, tombol LOMPAT disembunyikan.
  4. Kemudikan perahu ke tiga pelampung bernomor di hilir; cincin emas menandai yang berikutnya. Selesai semuanya: `petualangan.capai("dermaga")`, lalu panel "Babak 3 selesai".
  5. Dekat dermaga muncul tombol **TURUN** untuk kembali ke darat.

Saat di perahu, karakter tetap hidup: `KarakterJalan.naik_ke()` menempelkan model ke kursi. Sejak M4 karakter memegang gagang mesin dan badannya miring mengikuti belokan. Napas dan wajah tetap jalan, dan pemain kaget ketika perahu menabrak.

![Dermaga Hulu](img/petualangan-dermaga.jpg)

Tes: `tests/smoke_perahu.gd` (25 cek):

- posisi dermaga;
- jalan kaki sampai tombol naik;
- duduk di kursi;
- kamera ikut perahu;
- laju maksimum wajar (±8,5 m/s);
- oleng saat belok;
- jejak air muncul;
- tidak pernah keluar sungai;
- mengapung;
- hanyut oleh arus;
- turun kembali ke dek.

Gambar: `tests/tangkap_perahu.gd`.

## M4: River Adventure (balap perahu sungai)

![Balap perahu ketinting di sungai](img/sungai-balap.jpg)

Setelah panel "Babak 3 selesai" ditutup dengan Lanjut, `main._mulai_balap_sungai()` menyembunyikan perahu M3 dan menjalankan `BalapSungai` (`scripts/petualangan/balap_sungai.gd`).

### Perahu ketinting bermesin

`Perahu` sekarang perahu motor tempel bergagang panjang (ketinting) yang umum di sungai Indonesia. Perahu M3 dan M4 memakai kelas yang sama.

- **Model**: lambung 16 stasiun dengan haluan dan buritan yang naik, garis cat emas dan putih, "mata" di haluan, bendera merah putih, dan cadik bambu.
- **Mesin**: mesin di buritan dengan poros panjang dan baling-baling. Baling-baling berputar sesuai rpm, dan mesin ikut berbelok mengikuti kemudi. Mesin bergetar dan mengeluarkan asap knalpot.
- **Air**: semburan "ekor ayam" di belakang baling-baling saat melaju (lebih besar saat turbo), semprotan haluan di atas 5 m/s, dan buih jejak.
- **Suara**: `mesin_perahu.wav` (dibuat oleh `tools/buat_suara.py`). Nadanya naik sesuai rpm dan turbo; perahu bot sedikit lebih pelan.
- **Kendali gaya tangki**: stik atas = gas, bawah = mundur atau rem, kiri/kanan = belok. Tidak lagi bergantung arah kamera.
- **Fisika**: gas dan rpm naik-turun bertahap, jadi tidak kaku. Laju maksimum sekitar 11 m/s, dan turbo (×1,9 dorongan) sekitar 16 m/s. Cengkram samping melemah di laju tinggi, jadi perahu sedikit melayang saat berbelok. Kecepatan putar bergantung laju dan punya kelembaman. Saat gas dilepas, hambatan air bertambah, jadi perahu cepat melambat. Gas selalu manual: turbo hanya melipatgandakan dorongan selama tombol GAS ditahan dan tidak lagi menekan gas sendiri.
- **Kerusakan**: lambung 100 poin.
  - Menabrak batu atau tepi: kerusakan sesuai laju tabrakan.
  - Tabrakan antarperahu: saling dorong.
  - Kayu hanyut: maksimum 18.
  - Buaya: 30.
  - Toman: 25.

  Setiap benturan memicu cipratan, guncangan kamera, layar merah sekilas, dan suara.
- **Tenggelam**: lambung habis, atau perahu miring lebih dari 0,62 rad selama 0,3 detik (terbalik). Perahu lalu tenggelam pelan dengan gelembung dan suara `tenggelam.wav`, kemudian sinyal `karam`.
- Karakter duduk di buritan memegang gagang mesin. Badannya miring mengikuti belokan.

![Perahu ketinting dari dekat](img/sungai-ketinting.jpg)

### Balapan

- **Peserta**: 4 perahu, yaitu pemain dan 3 pesaing (`SHEET_RIVAL`). Pesaing memakai model RUTU berwarna lain dan duduk di perahu sendiri.
- **Start**: semua perahu ditarik ke kaki air terjun, 78 m dari hulu (`JARAK_START`), lalu hitung mundur 3-2-1-MULAI. Latihan mengemudi tetap di Dermaga Hulu.
- **Etape**:
  1. Kaki Air Terjun. Batu dan kayu saja, jarak antar rintangan 28 sampai 35 m.
  2. Kelok Bukit Candi. Buaya mulai muncul.
  3. Dermaga Hulu ke Jembatan Lengkung. Ikan toman mulai muncul.
  4. Jembatan Lengkung ke Jembatan Kabel. Semua rintangan bercampur.
  5. Jembatan Kabel ke gerbang FINIS di muara. Paling rapat, 16 sampai 21 m.

  Panjang total 1.157 m (sebelum 0.5.0: 418 m). Pemain skrip menyelesaikannya dalam sekitar 2 menit, sebelumnya sekitar 40 detik. Urutan, jarak, dan lebar lorong tiap tahap ada di `RintanganSungai.POLA_TAHAP`.
- **Petunjuk arah**: papan panah kuning di sisi luar tikungan menunjuk arah belokan. Batu, kayu, buaya, dan toman pertama diperingatkan sekali sebelum sampai.
- **Titik ulang**: tiap garis etape menyimpan posisi semua perahu dan memperbaiki lambung pemain +25.
- **Tenggelam**: kalau perahu pemain tenggelam, layar menggelap dan semua perahu kembali ke posisi awal etape itu. Lalu hitung mundur lagi. Bot yang tenggelam muncul lagi sedikit di belakang posisinya, tanpa mengulang etape.
- **Kuis**: satu deret 3 kotak pertanyaan di tiap etape. Jawaban benar langsung memberi TURBO 3 detik; jawaban setelah bantuan tanpa turbo. Bot yang mengambil kotak mendapat turbo dengan peluang 55%.
- **Hasil**: XP tamat bab, ditambah bonus bila masuk dua besar, lalu `petualangan.capai("sungai")`. Panel hasil menampilkan urutan finis.
- **HUD** (`hud_sungai.gd`): posisi, etape, sisa jarak, garis lomba (tanda tiap tahap, titik pemain, dan titik lawan), daftar urutan, bar lambung, bar turbo, dan angka hitung mundur.
- **Koordinat sungai**: `AlurSungai` (`alur_sungai.gd`) memberi jarak sepanjang sungai dari hulu (`s`) dan posisi melintang (`lintang`). Koordinat ini dipakai untuk urutan, etape, bot, dan rintangan.

### Bot pesaing

`BotPerahu` (`bot_perahu.gd`):

- mengikuti alur dengan titik bidik 14 m plus jarak sesuai laju;
- tiap bot punya lajur, faktor kecepatan (0,93/0,89/0,85), dan keberanian;
- menghindari batu, kayu, buaya, dan jalur lompatan toman: `_lintang_aman()` mencari celah kosong yang paling dekat dengan lajurnya, dan rintangan terdekat didahulukan;
- kalau diam lebih dari 1,2 detik ia mundur 1,5 detik lalu mencoba sisi lain. Bila tiga kali macet di tempat yang sama, ia dikembalikan ke tengah sungai dengan `Perahu.lepas_macet()`, cara yang sama dengan perahu pemain;
- punya karet ringan: sedikit lebih cepat kalau tertinggal jauh, dan sedikit menahan diri kalau jauh di depan;
- melambat kalau lambungnya tinggal sedikit.

Daftar bahaya dihitung sekali per langkah fisika dan dibagi ke semua bot.

### Rintangan

`RintanganSungai` (`rintangan_sungai.gd`). Jarak antar rintangan mengikuti tahapnya (`POLA_TAHAP`), kecuali di dekat jembatan, garis etape, deret kotak, dan finis.

- **Batu**: kelompok 2–3 batu berlumut dengan buih, selalu menyisakan lorong selebar 10 m di tahap pertama sampai 8 m di tahap terakhir.
- **Kayu hanyut**: berputar pelan terbawa arus.
- **Buaya muara**: mengintai di tepi dengan mata di atas air. Kalau ada perahu di dekatnya (paling jauh 40 persen lebar sungai, `BAGIAN_JANGKAU`), buaya menyerbu (6,8 m/s, rahang terbuka) dan menggigit, lalu kembali ke tepi.
- **Ikan toman**: riak dan buih muncul lebih dulu sebagai tanda, lalu ikan melompat melintasi sungai. Toman menghantam perahu yang ada di dekat titik lompat atau titik jatuhnya.

Rintangan yang lebih dari 45 m di belakang atau 165 m di depan pemain ditidurkan supaya sungai yang lebih panjang tidak menambah beban.

Pengumuman di layar menjelaskan buaya dan toman sebagai satwa sungai Indonesia.

![Buaya mengintai di tepi](img/sungai-buaya.jpg)

### Tepian sungai

`TepianSungai` (`scripts/track/tepian_sungai.gd`), dipasang oleh `EnvironmentBuilder` setelah vegetasi.

- **Garis tepi berliku**: tanggul satu mesh halus (`TanggulSungai`) dengan lumpur basah yang menjorok 0,15–1,2 m ke air dan rumput yang batasnya maju-mundur 0,9–4,3 m dari tepi. `tinggi_tepi(luar, masuk)` memberi tinggi tanahnya.
- **Tanaman dan benda**, dipasang dengan MultiMesh per petak 60 m dan jarak tampak 230 m:
  - batu kali;
  - semak (sebagian berbunga);
  - gelagah dan rumput air (ekor kucing dan malai putih);
  - rumpun bambu dan pisang di darat;
  - eceng gondok mengapung di tepi;
  - kayu tumbang.
- **Dekat muara**: nipah dan bakau dengan akar tunjang.
- **Pengecualian**: hiasan tidak ditaruh dalam 5 m dari sirkuit, termasuk di kolong jembatan, juga tidak di zona dermaga dan zona candi.

![Tepian sungai berhias](img/sungai-tepian.jpg)

Tes: `tests/smoke_sungai.gd` (32 cek):

- jumlah hiasan dan rintangan;
- hiasan menjauhi sirkuit;
- grid start terkunci saat hitung mundur;
- pengemudi pesaing dan kamera;
- bot melaju;
- mesin berbunyi;
- kuis memberi turbo dan turbo lebih cepat;
- tenggelam lalu kembali ke awal etape;
- finis, peringkat, dan babak tercatat `sungai`;
- semua perahu tetap di air;
- panel hasil tampil;
- kerusakan karena batu, buaya, dan toman;
- tabrakan antarperahu.

Gambar: `tests/tangkap_sungai.gd`. `tests/smoke_perahu.gd` tetap lulus dengan kendali baru.

## M5 lama: Menuju Laut dengan perahu kecil (tidak dipakai di alur utama)

Sejak The Great Voyage, Bab 4 di alur utama memakai kapal pinisi (lihat [GREENWAY-3D-PELAYARAN.md](GREENWAY-3D-PELAYARAN.md)). `BabakLaut` masih dibangun di `main.gd` dan diuji `smoke_laut` dengan memanggilnya langsung, sehingga bisa dipakai lagi, misalnya untuk mode balap laut. Uraian di bawah menjelaskan perilakunya.

Dulu, setelah panel hasil balap sungai ditutup dengan Lanjut, `main._mulai_babak_laut()` menjalankan `BabakLaut` (`scripts/petualangan/babak_laut.gd`). Perahu balap disembunyikan dan dihentikan. Sebagai gantinya dibuat perahu laut dengan warna, posisi, laju, dan lambung yang sama (lambung minimal 70). Karakter langsung duduk di perahu ini.

![Tengah laut](img/laut-ombak.jpg)

Alur babak:

1. **Pembukaan.** Kamera menyorot Pulau Misteri dari belakang perahu selama ±3,6 detik. Jarak pandang kamera dinaikkan ke 2.400 m agar pulau terlihat dari muara.
2. **Keluar muara.** Saat perahu sudah 6 m melewati garis pantai, `perahu.laut` menyala. Arus sungai berhenti, batas sungai diganti batas laut (`BabakLaut._batas`): perahu tidak bisa kembali ke sungai, tidak bisa keluar lebih dari 230 m dari jalur, dan tidak bisa naik ke pulau (`PulauMisteri.batas_perahu`).
3. **Ombak.** `OmbakLaut` (`scripts/petualangan/ombak_laut.gd`) adalah petak air 192 m yang mengikuti perahu. Isinya tiga gelombang sinus dengan arah dan panjang berbeda (24, 13, dan 7 m). Petak ini selalu sedikit di atas laut utama, sehingga lembah ombak tidak memperlihatkan laut datar di bawahnya, dan tingginya memudar ke nol di tepi petak. Perahu memakai rumus yang sama (`OmbakLaut.tinggi`) untuk apung, angguk, dan oleng, sehingga gerak perahu cocok dengan air yang terlihat. Tinggi ombak naik dari ±0,1 m di muara ke ±1 m di tengah laut, lalu turun lagi dekat pulau. Kamera ikut menjauh sampai 3,2 m dan sedikit lebih tinggi saat ombak besar.
4. **Kotak pertanyaan.** Ada tiga deret kotak (di 24%, 48%, dan 72% jarak). Jawaban benar memberi TURBO 3 detik. Laju perahu tidak dipotong.
5. **Pelampung merah putih** menandai jalur tiap 55 m. Pelampung ikut naik-turun dengan ombak dan bisa ditabrak tanpa merusak lambung.
6. **Lumba-lumba.** Saat ombak sudah besar dan perahu melaju, lumba-lumba melompat di samping perahu dengan cipratan dan suara. Pertama kali muncul, tampil info singkat tentang lumba-lumba.
7. **Setengah jalan** menjadi titik ulang: lambung +25. Jika perahu tenggelam (lambung habis atau terbalik), layar meredup dan perahu kembali ke titik ulang terakhir.
8. **Karang.** 16 gugus karang mengelilingi pulau, kecuali di depan dermaga. Menabrak karang merusak lambung dan memunculkan peringatan untuk masuk lewat jalur pelampung.
9. **Merapat.** Di dekat ujung dermaga dengan laju di bawah 5,5 m/s, tombol MERAPAT muncul. Perahu ditambatkan, karakter turun ke dek dermaga, dan progres maju ke babak `laut`.

HUD memakai `HudSungai` dalam mode satu pemain (`judul_solo`): judul "Pulau Misteri", sisa jarak, lambung, dan turbo.

## M6: Mystery Island

`PulauMisteri` (`scripts/track/pulau_misteri.gd`) dibangun sekali di `EnvironmentBuilder`. Letaknya 1.800 m dari garis pantai, searah muara (`JARAK_PANTAI`). Laut di peta membentang 2,6 km dari pantai, jadi pulau masih berada di dalam laut. Dengan kapal pinisi penyeberangannya sekitar 6–8 menit termasuk tantangan di kapal.

![Pulau dari udara](img/pulau-udara.jpg)

Isi pulau:

- **Medan.** Medan berbentuk kisi kutub dengan pantai berpasir, pasir basah, rumput, dan gunung batu setinggi ±44 m. Medan ini juga menjadi tabrakan, jadi bisa diinjak. Di sekitar titik penting, tanah diratakan dengan zona datar (`_zona`).
- **Laguna.** Warna laut di sekitar pulau berubah menjadi toska dan dangkal berpasir. Efek ini ada di shader laut bersama (`BahanAlam.LAGUNA`), jadi tidak ada lapisan air kedua yang berkedip.
- **Bangunan.** Dermaga kayu berpagar dengan papan "PULAU MISTERI", menara suar merah putih yang lampunya menyala, prasasti batu, kolam dan air terjun berkabut, reruntuhan (lantai batu, enam tiang, gerbang, altar, kristal berputar, kunang-kunang), dan mulut Gua Misteri dengan pintu batu.
- **Tanaman.** Kelapa, pohon rindang, pisang, semak, dan batu ditanam dengan MultiMesh, dengan tabrakan pada batang. Area di sekitar jalan, zona datar, dermaga, dan titik pandang kamera dibiarkan kosong.
- **Jalan setapak.** Jalan menyambung dermaga → prasasti → tepi kolam → tengah pulau → reruntuhan → depan gua. Tanjakan paling curam ±35°, masih di bawah batas daki karakter (50°).

![Dermaga pulau](img/pulau-dermaga.jpg)

Penjelajahan diatur oleh `JelajahPulau` (`scripts/petualangan/jelajah_pulau.gd`):

1. Tiga cincin emas bernomor menandai keping pengetahuan: **Prasasti Pantai**, **Air Terjun Tersembunyi**, dan **Reruntuhan Kuno**. Teks tujuan di atas layar menunjuk keping terdekat beserta jaraknya.
2. Setiap cincin memicu sorotan kamera dan info singkat, lalu kuis dari bank soal guru. Setelah dijawab, keping tercatat sebagai artefak (`keping_prasasti`, `keping_air`, `keping_kristal`).
3. Setelah tiga keping terkumpul, kamera menyorot gua dan pintu batu turun perlahan. Cahaya toska keluar, dan cincin "?" muncul di mulut gua.
4. Masuk ke cincin gua memulai adegan akhir. Kamera berpindah ke belakang-samping, dan karakter berjalan sendiri masuk ke mulut gua (`KarakterJalan.arah_paksa`). Layar menggelap, lalu progres maju ke babak `pulau`.
5. Di atas layar hitam muncul rekap **Pulau Misteri selesai!** berisi keping pengetahuan, kotak pertanyaan yang dijawab benar, kerang emas, peti kuno, dan XP. Rekap juga menawarkan **Masuki gua** untuk memulai Bab 6.
6. Tombol **Jelajahi pulau** menutup rekap. Layar kembali terang, dan karakter berdiri di depan gua menghadap keluar (`JelajahPulau.kembali_dari_gua`), jadi pemain bisa mencari rahasia yang tersisa.

![Reruntuhan](img/pulau-reruntuhan.jpg)
![Air terjun](img/pulau-air-terjun.jpg)
![Gua terbuka](img/pulau-gua.jpg)

Saat berjalan, `KarakterJalan.batas` memakai `PulauMisteri.batasi`. Karakter bisa berjalan di dermaga, tetapi tidak bisa masuk ke laut. Jika jatuh di bawah permukaan laut −4 m, karakter dikembalikan ke posisi aman terakhir.

![Masuk gua](img/pulau-masuk-gua.jpg)

Isi gua adalah Bab 6 dan dijelaskan di [GREENWAY-3D-GUA.md](GREENWAY-3D-GUA.md).

### Rintangan pulau

`RintanganPulau` (`scripts/petualangan/rintangan_pulau.gd`) memasang rintangan menurut jarak di sepanjang jalan setapak (s, dalam meter dari dermaga). Ruas rintangan dikosongkan dari pohon (`PulauMisteri.RUAS_KOSONG`). Semuanya diletakkan di ruas yang jauhnya minimal 15 m dari ruas jalan lain, karena jalan setapak pulau menyilang dirinya sendiri di s ±92 dan ±144.

Sekitar 4 m sebelum setiap rintangan muncul spanduk peringatan. Rintangan yang mengenai pemain memantulkannya ke belakang, membuat karakter berteriak "aduh", dan menggoyang kamera.

| Rintangan | Letak (s) | Cara kerja |
|---|---|---|
| Kepiting pantai | 15, 21, 27 | Tiga kepiting berjalan menyamping ±2,6 m melintasi jalan. Lompati atau tunggu ia lewat. |
| Kelapa jatuh | 58, 63,5, 69 | Pohon kelapa condong di atas jalan. Buahnya bergoyang ±1,1 detik dengan bayangan yang membesar di tanah, lalu jatuh dan menggelinding. |
| Rawa lumpur | 173–183 | Rawa lumpur selebar 7 m, dipagari batu berlumut. Di dalam lumpur laju turun ke 30%. Jika lebih dari 1,8 detik di lumpur, karakter tenggelam dan dikembalikan ke tepi rawa. Empat tunggul kayu (tinggi 0,5 m) bisa dipakai melompat menyeberang. |
| Batu bergulir | 196, 205, 214 | Batu (jari-jari 0,85 m) menggelinding melintasi jalan tiap 4,6 detik dengan jeda berbeda. |

Empat kotak pertanyaan berada di s 45, 74, 162, dan 228. Kuisnya diambil dari bank soal guru, sama seperti di candi.

![Kepiting](img/pulau-kepiting.jpg)
![Kelapa jatuh](img/pulau-kelapa.jpg)
![Rawa lumpur](img/pulau-lumpur.jpg)
![Batu bergulir](img/pulau-batu.jpg)

### Rahasia pulau

`RahasiaPulau` (`scripts/petualangan/rahasia_pulau.gd`) berisi dua rahasia di luar jalan utama:

- **Peti kuno** berada di samping kolam air terjun (`PulauMisteri.titik["peti"]`). Info keping Air Terjun memberi petunjuk ("ada sesuatu yang berkilau…"). Di dekat peti muncul tombol **BUKA PETI**. Saat dibuka, kamera menyorot, tutup peti terangkat, dan Kompas Kuno melayang keluar. Pemain mendapat 25 XP, artefak `kompas_kuno`, dan fakta tentang navigasi pelaut Nusantara.
- **Lima kerang emas** tersebar di pantai di sekeliling pulau. Setiap kerang berputar, mengambang, dan berkilau. Mengambil satu kerang memberi 25 XP. Jika kelimanya terkumpul, pemain mendapat bonus 50 XP, artefak `kalung_kerang`, dan fakta tentang cangkang kerang.

Jumlah kerang tampil di teks tujuan. Rahasia yang sudah didapat tersimpan dan tidak muncul lagi saat babak diulang.

![Peti kuno](img/pulau-peti.jpg)
![Kerang emas](img/pulau-kerang.jpg)

### Uji M5 dan M6

`tests/smoke_laut.gd` (60 cek). Yang diperiksa:

- **Pulau:** jarak dari pantai, gunung, tanaman, karang, semua bangunan, tabrakan medan, dan titik tambat.
- **Babak laut:**
  - perahu berganti ke perahu laut, dan kamera melihat jauh;
  - mode laut menyala, ombak membesar, dan perahu mengangguk karena ombak;
  - kuis memberi turbo dan lumba-lumba muncul;
  - setelah tenggelam, perahu kembali ke titik ulang;
  - perahu tidak naik ke darat;
  - perahu merapat, lalu karakter turun dan berdiri di dek.
- **Rintangan dan rahasia:**
  - jumlah rintangan, dan ruas rintangan bebas pohon;
  - lumpur memperlambat lalu mengembalikan karakter ke tepi rawa;
  - karakter bisa melompat antar tunggul;
  - kepiting, batu bergulir, dan kelapa jatuh mengenai karakter (bayangan kelapa muncul lebih dulu);
  - 5 kerang emas menjadi Kalung Kerang;
  - tombol BUKA PETI muncul, dan peti memberi Kompas Kuno.
- **Jelajah pulau:**
  - karakter berjalan mengikuti jalan setapak ke tiga titik dan gua, tanpa tembus medan;
  - kotak pertanyaan dibuka di jalan, dan artefak tersimpan;
  - pintu gua terbuka, dan babak tercatat `pulau`.
- **Akhir pulau:**
  - karakter berjalan masuk ke mulut gua dan layar menggelap;
  - rekap mencatat kerang dan peti serta menyebut petualangan gua berikutnya;
  - setelah "Jelajahi pulau", karakter kembali di depan gua dan bisa berjalan.

Gambar dibuat dengan `tests/tangkap_laut.gd`.

## Rintangan di jalan setapak menuju candi

![Rintangan jalan setapak](img/petualangan-rintangan.jpg)

Permintaan pemilik (21 Des 2026): jalan dari parkir ke gerbang candi harus menantang dan punya beberapa kotak pertanyaan. Modulnya `scripts/petualangan/rintangan_jalan.gd` (`RintanganJalan`). Modul dibangun sekali di `main._ready()` dan aktif saat pemain mulai berjalan. Posisi tiap rintangan diukur sebagai pecahan panjang jalan (±92 m), lewat `RintanganJalan.rencana()`.

| Urutan | Rintangan | Cara melewati | Kalau gagal |
|---|---|---|---|
| 8% | Batang kayu melintang (tinggi 0,72 m, padat) | Lompat | Tertahan di depan kayu |
| 13% | Kotak pertanyaan 1 | Disentuh, lalu jawab kuis | Bantuan belajar |
| 22,5% dan 28,5% | Kayu bergulir dari lereng bukit, menyeberang jalan | Tunggu sampai lewat, atau lompat | Terdorong ke belakang, kontrol tetap di tangan pemain |
| 37,5% | Palang berputar 1,7 rad/s (lengan 1,95 m, setinggi lutut) | Lompat saat lengan mendekat | Terpental, wajah terkejut, suara "aduh" |
| 47,5% | Kotak pertanyaan 2 | | |
| 60% | Parit air dengan 4 batu loncatan zig-zag, atau cabang ke kanan lewat jembatan gantung | Lompat dari batu ke batu, atau menyeberang jembatan | Cipratan, suara "yah", kembali ke tepi parit |
| 75% | Kotak pertanyaan 3 | | |
| 79,5% | Palang berputar −2,3 rad/s (arah dan laju beda) | Lompat | Terpental |
| 84% | Batang kayu kedua | Lompat | |
| 88–97% | Halaman gerbang: tiga batu injak | Injak berurutan dari kaki ke puncak candi | Urutan diulang, petunjuk muncul |

- **Petunjuk.** Sekitar 7 m sebelum tiap rintangan muncul spanduk singkat ("Batang kayu!", "Palang berputar!", "Parit air!") dan suara "ayo".
- **Kotak pertanyaan.** Memakai `KotakPertanyaan` dari balapan dan `PanelKuis` dengan soal dari bank soal guru (`BankSoal`). Teks tombolnya "Lanjut berjalan". Kotak tidak muncul lagi setelah dibuka.
- **Air.** Tanah di bawah parit tetap rata. Pemain dianggap jatuh ke air kalau ia berpijak di dalam parit dan kakinya di bawah 0,32 m. Ia lalu dikembalikan ke titik periksa terakhir sebelum parit.
- **Tabrakan.** Kayu, tiang palang, dan batu ada di layer 6, layer yang sama dengan jalan dan candi. Lengan palang tidak punya tubuh fisika; benturannya dihitung dari jarak tegak lurus ke lengan.
- **Kelayakan.** Puncak lompatan 1,40 m. Jarak antarbatu terjauh 2,06 m, sedangkan jangkauan satu lompatan ±4,2 m.

### Kawasan jalan candi (tahap 6, 22 Des 2026)

Permintaan pemilik: kawasan candi lebih rinci, dengan ketinggian tanah yang berbeda, jalan bercabang, jembatan, tanaman beragam, dan benda yang bergerak masuk akal.

- **Tanah.** `TamanCandi` (`scripts/petualangan/taman_candi.gd`) membuat medan di sekitar jalan: bukit setinggi 2,7 m yang didaki jalan, gundukan di kiri, lereng di kanan, dan tepi kolam. Tanjakan paling curam 32%.
- **Tanaman.** Rumpun rumput, pakis, keladi, bunga, semak, batu, gelagah, eceng, kamboja, pisang, bambu, dan trembesi disebar acak. Tidak ada yang boleh tumbuh dalam koridor jalan. Kalau koridor diubah, uji `smoke_kawasan` memeriksa ulang.
- **Cabang dan jembatan.** Jalan bercabang di 54,5% dan bertemu lagi di 73%. Cabangnya melewati `JembatanGoyang` (`jembatan_goyang.gd`), jembatan gantung sepanjang bagian tengah cabang, 1,15 m di atas air. Papan dan tali bergoyang makin kuat saat diinjak, sedangkan bidang pijakan fisiknya diam, sehingga karakter tidak terlempar.
- **Teka-teki gerbang.** `TekaTekiGerbang` (`teka_teki_gerbang.gd`). Daun pintu tertutup sampai tiga batu diinjak dalam urutan Kamadhatu, Rupadhatu, Arupadhatu. Salah sekali memberi petunjuk, salah dua kali menyebut urutannya. Tidak ada XP yang dikurangi.
- **Pintu.** `JalurCandi.atur_pintu()` membuka dan menutup daun pintu. `batasi()` menahan pemain di depan pintu yang tertutup. Saat `rintangan_aktif = false` (dipakai sebagian uji), pintu langsung terbuka.
- **Uji.** `tests/smoke_kawasan.gd` memeriksa bentuk tanah, tanaman di luar jalur, kayu bergulir, penyeberangan jembatan, pintu yang tidak bisa ditembus, urutan salah, dan urutan benar. `tests/smoke_rintangan.gd` menjalankan perjalanan penuh dari parkir sampai masuk gerbang.

## Karakter yang hidup

Wajah dan tubuh RUTU (`WajahMurid`, `KarakterJalan`) tidak lagi datar:

- **Kedip.** Kelopak menutup lalu membuka dalam 0,16 detik, setiap 1,8–5 detik, kadang dua kali berturut-turut.
- **Lirik.** Mata bergeser sedikit ke arah acak setiap 0,6–2,8 detik. Saat diam lebih dari 1,2 detik, kepala ikut menoleh dan mata mendahului.
- **Napas.** Dada mengembang 2,8% dengan irama ±0,27 Hz. Irama napas makin cepat setelah berlari lama ("lelah"). Saat diam, berat badan bergeser pelan ke kiri dan ke kanan.
- **Ekspresi.** Saat diam, wajah berganti antara santai, senyum, dan penasaran (alis sebelah naik, kepala miring), dan lelah setelah banyak berlari. Saat berjalan wajahnya senyum, saat berlari semangat, saat di udara gembira atau terkejut kalau jatuh cepat.
- **Reaksi sesaat.** `KarakterJalan.reaksi(nama, lama)` dipakai untuk kejadian: mendarat (badan memampat sebentar), kena palang, jatuh ke air, dan jawaban kuis. Setelah reaksi selesai, ekspresi kembali ke pola biasa.

Dua ekspresi baru juga tersedia untuk pengemudi kart, `senyum` dan `penasaran`, plus `lelah`.

## Kuis lintas mata pelajaran

![Kuis berbagai mapel](img/kuis-mapel.jpg)

- **Huruf.** Font bawaan Godot tidak punya huruf Arab, aksara Jawa, dan sebagian simbol matematika (→, ∠, ∫). `Huruf.pasang()` (`scripts/ui/huruf.gd`, dipanggil di awal `main._ready`) menambahkan cadangan ke font bawaan: Noto Sans Math, Noto Naskh Arabic, dan Noto Sans Javanese (`assets/huruf/`, lisensi SIL OFL, sekitar 1,6 MB). Font cadangan ini berlaku untuk semua Label, Button, dan Label3D. Teks Arab otomatis ditulis dari kanan ke kiri dengan harakat.
- **Waktu.** Soal pendek mendapat 15 detik. Soal yang panjang (soal plus pilihan lebih dari 120 huruf) mendapat tambahan 1 detik per 12 huruf, paling lama 60 detik (`PanelKuis.waktu_soal`). Bank soal juga menerima kolom opsional `"waktu"` (5–60 detik) per soal, misalnya untuk soal hitungan.
- **Ukuran teks.** Huruf soal 30, 25, atau 21 pt tergantung panjang soal (`PanelKuis.ukuran_tanya`). Huruf pilihan 24, 20, atau 17 pt tergantung pilihan terpanjang. Soal bacaan 300 huruf dengan pilihan 120 huruf muat di layar HP 640×360 karena isi panel bisa digulir.
- **Teks konteks.** `PanelKuis.teks_hadiah` dan `teks_lanjut` bisa diganti per babak. Di balapan teksnya "Tenaga Tambahan." dan "Lanjut balapan". Di babak jalan kaki dan perahu nanti teksnya kosong dan "Lanjut".
- **Belum didukung:** soal bergambar (diagram IPA, bangun datar) dan huruf Jepang/Mandarin. Keduanya perlu perubahan di Game Studio dan ukuran unduhan bertambah besar. Kalau dibutuhkan, dicatat untuk milestone berikutnya.
- **Tes.** `tests/tangkap_kuis_mapel.gd` (dengan `xvfb-run`) memeriksa ketersediaan huruf, waktu adaptif, batas waktu dari guru, dan bahwa panel muat di layar. Tes ini juga memotret contoh soal Matematika, PAI, Bahasa Jawa, dan bacaan IPS.

## Simpan dan lanjutkan petualangan

Kemajuan disimpan di `user://petualangan.json` (`Petualangan.simpan()`). Di versi web, Godot menyimpan `user://` di IndexedDB peramban, jadi simpanan tetap ada setelah tab ditutup atau tombol Keluar ditekan (hilang hanya bila data situs dihapus). File ditutup langsung setelah ditulis supaya segera disinkronkan ke penyimpanan peramban.

Yang disimpan: babak terjauh (`babak`), XP, koin, artefak (keping pengetahuan, kalung kerang, kompas kuno), dan pembalap yang dipakai. Titik simpan per babak:

| `babak` tersimpan | Kapan tercatat | Tombol menu | Dilanjutkan dari |
| --- | --- | --- | --- |
| `candi` | Petualangan dimulai setelah balapan | Lanjutkan Petualangan: Candi Borobudur | Turun dari kart di parkir, jalan setapak ke gerbang |
| `dermaga` | Candi selesai dijelajahi | Lanjutkan Petualangan: Dermaga Hulu | Halaman candi, 14 m di dalam gerbang, babak Dermaga Hulu aktif |
| `sungai` | River Adventure finis | Lanjutkan Petualangan: The Great Voyage | Di dek kapal pinisi yang berlabuh di muara. Tantangan kapal yang sudah selesai (artefak `kapal_*`) tidak diulang |
| `laut` / `pulau` | Kapal tiba di pulau / pulau selesai | Lanjutkan Petualangan: Mystery Island | Ujung dermaga pulau, keping yang sudah didapat dipulihkan (`JelajahPulau.pulihkan()`) |

Menu pembalap (`MenuKarakter`) menampilkan tombol **Lanjutkan Petualangan** bila ada simpanan. `main.lanjutkan_petualangan()` menyiapkan dunia dengan pembalap tersimpan, lalu `mulai_petualangan(babak)` melompat langsung ke titik di atas tanpa balapan ulang (`_loncat_ke`). Diuji di `smoke_lanjut` (empat titik lanjut; pembalap, XP, dan keping dipulihkan; pemain bisa langsung bergerak).

Di menu yang sama, saklar untuk mematikan gerbang pengetahuan sudah dihapus: soal edukasi selalu wajib.

## Sesi berlanjut sendiri

- Panel akhir babak menghitung mundur 5 sampai 12 detik (sesuai panjang teks) lalu lanjut sendiri. Angkanya tertulis di tombol. Panel hasil balap kart menunggu 12 detik.
- Panel soal lanjut sendiri setelah jawaban benar. Langkah penjelasan saat murid salah tetap menunggu tombol, supaya sempat dibaca.
- Satu konfirmasi dipertahankan: "Perjalanan Baru" di menu, karena menghapus kemajuan.

## Perahu tersangkut

- **Awal babak laut.** Dulu perahu laut muncul tepat di posisi terakhir perahu balap. Setelah finis, perahu balap terkunci dan terus hanyut terbawa arus selama panel hasil terbuka, sehingga perahu laut bisa muncul di tepi, di dermaga muara, atau di luar air, lalu tidak bisa bergerak. Sekarang perahu laut selalu muncul di titik tetap di tengah muara (50 m sebelum `awal_laut`, menghadap laut). Dari perahu balap hanya warna dan lambungnya yang dibawa.
- **Penjaga macet.** `Perahu` menghitung lama perahu hampir diam (kurang dari 0,6 m/s) sementara gas ditekan. Setelah 3,5 detik (`BATAS_MACET`):
  - di sungai, perahu (pemain maupun bot) dipindah ke tengah sungai di posisinya (`lepas_macet()`);
  - di laut, `BabakLaut._saat_tersangkut()` menggelapkan layar lalu memindah perahu ke garis rute muara–pulau pada kemajuan yang sama, menghadap pulau. Lambung tidak berubah dan titik ulang setengah jalan tetap.

  Penjaga ini tetap ada di kode `BabakLaut`, tetapi ujinya di `smoke_lanjut` dilepas karena titik lanjut `sungai` kini membuka kapal pinisi.

## Karakter tersangkut di sudut

Bila kapsul karakter menyentuh tepat ujung sebuah kotak tabrakan (misalnya kusen pintu), `move_and_slide()` kadang mengunci posisi: laju tetap ada, tetapi karakter tidak berpindah dan `is_on_wall()` bernilai salah. Dalam uji pintu ruang kapten, ini terjadi 3–4 kali dari 240 percobaan.

`KarakterJalan._lepas_sudut()` mendeteksi keadaan itu (stik ditekan, laju di atas 1 m/s, perpindahan di bawah 10% dari seharusnya, tidak sedang menabrak dinding) selama 0,1 detik, lalu menggeser karakter 5–12 cm ke samping atau 8 cm mundur ke tempat yang kosong (`test_move`). Berlaku di semua babak jalan kaki. Berjalan lurus ke dinding biasa tidak memicu geseran ini. Uji: `tests/smoke_pintu.gd`.
