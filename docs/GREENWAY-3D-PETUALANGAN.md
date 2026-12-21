# Greenway 3D: Petualangan Nusantara (rencana dan status)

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

- **Karakter.** Model RUTU berdiri dibuat dari skrip Blender yang sama dengan pengemudi kart (`tools/blender/rutu/k8_berdiri.py`), jadi wajah, rambut, dan seragamnya sama. Lengan dan kaki adalah objek terpisah berporos di bahu dan pinggul. Animasi lari, lompat, naik, dan turun dibuat prosedural di Godot. Ekspresi wajah memakai bagian wajah yang sama dengan di kart.
- **Kamera.** Kamera balap → kamera jalan kaki third-person (orbit dengan geser layar atau stik kanan) → kamera ikut perahu. Pergantian kamera selalu dibaurkan, tidak dipotong.
- **Kuis untuk semua mata pelajaran.** Permintaan pemilik (21 Des 2026): desain kuis harus cocok untuk semua mapel.
  - Soal di semua babak hanya diambil dari bank soal guru (`BankSoal`, diisi dari misi Game Studio). Tidak ada soal yang dikunci ke tempat tertentu. Candi, sungai, dan pulau hanya latar dan tempat soal muncul, jadi kuis Matematika, PAI, atau Bahasa Inggris tetap masuk akal di candi.
  - Fakta tentang tempat (misalnya tahun pembangunan Borobudur) tampil sebagai info wisata di spanduk, bukan sebagai soal, dan tidak dinilai.
  - Jawaban benar memberi XP. Jawaban salah menampilkan jawaban yang benar beserta penjelasannya, dan perjalanan tidak berhenti.
  - Detail teknis ada di bagian "Kuis lintas mata pelajaran" di bawah.
- **Progres.** `Petualangan` menyimpan babak, XP, koin, dan artefak di `user://petualangan.json`. Pemain melanjutkan dari babak terakhir.
- **Kontrol.** Satu stik kiri untuk bergerak, tombol aksi kontekstual ("Lompat", "Naik Perahu", "Periksa"), keyboard WASD atau panah plus Spasi dan E.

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
| M4 | River Adventure: lewat di bawah Jembatan Nusantara lalu Jembatan Samudra (sorotan kamera dan kuis di tiap jembatan), batu, batang kayu, koin, jeram kecil | rencana |
| M5 | Muara ke laut: kamera menjauh, ombak lebih besar, pulau terlihat di kejauhan | rencana |
| M6 | Mystery Island: pendaratan, misi artefak, gua, reruntuhan, area rahasia, kuis | rencana |

Catatan teknis tiap milestone ditambahkan ke dokumen ini saat dikerjakan.

## M1: dari garis finis ke gerbang candi

![Petualangan M1](img/petualangan-m1.jpg)

**Alur.** Panel hasil balapan punya tombol "Lanjut Petualangan: ke Candi" (`RaceHud.petualangan`). `main.mulai_petualangan()` lalu menjalankan urutan berikut:
1. Layar menggelap 0,35 detik.
2. Semua kart dikunci dan kart pemain dipindah ke parkir di lajur luar.
3. Pengemudi di kart disembunyikan.
4. Model berdiri muncul di kursi dan melompat melewati dinding pembatas ke pelataran (busur 2,4 m, 0,95 detik), dengan bunyi `lompat` lalu `mendarat`.
5. Kamera berpindah dari kamera balap ke `KameraJalan` dengan pembauran 1,4 detik.

Dari sana pemain menuruni tangga batu, berjalan di jalan setapak berpagar bambu, lalu sampai di gerbang candi bentar "KAWASAN CANDI". Di gerbang pemain mendapat +50 XP dan fakta singkat tentang Borobudur, lalu panel "Babak 2" muncul.

| Berkas | Isi |
|---|---|
| `scripts/petualangan/petualangan.gd` (`Petualangan`) | Babak (`balap`, `candi`, `dermaga`, `sungai`, `laut`, `pulau`), XP, koin, artefak, karakter. Disimpan di `user://petualangan.json`. `capai()` hanya maju, tidak pernah mundur. |
| `scripts/petualangan/karakter_jalan.gd` (`KarakterJalan`) | `CharacterBody3D` dengan kapsul 0,38 × 1,7 m. Lari 6,2 m/s, lompat 8,2 m/s, gravitasi 24. Arah gerak relatif ke `yaw_kamera`. Animasi prosedural pada `DR_Body`, `DR_Arm_L/R`, `DR_Leg_L/R` (ayun kaki dan lengan berlawanan, badan naik-turun dan condong, pose lompat), wajah lewat `WajahRutu`. Sinyal `melangkah` dan `mendarat` dipakai untuk bunyi. `batas` (Callable) menahan pemain di koridor. |
| `scripts/petualangan/wajah_rutu.gd` (`WajahRutu`) | Ekspresi wajah (alis, mata berkedip, mulut, angguk, geleng) yang dulu ada di `KartModel`, sekarang dipakai bersama oleh kart dan karakter jalan kaki. |
| `scripts/petualangan/kamera_jalan.gd` (`KameraJalan`) | Orbit orang ketiga dengan jarak 6,2 m dan sasaran 1,55 m di atas kaki. Geser layar atau tetikus memutar kamera (`putar`). Setelah 1,6 detik tanpa sentuhan, kamera kembali pelan ke belakang arah lari. Sinar ke lapisan 1 memendekkan jarak supaya kamera tidak menembus dinding. |
| `scripts/petualangan/layar_jalan.gd` (`LayarJalan`) | Stik 2D di separuh kiri layar, geser separuh kanan untuk kamera, tombol LOMPAT. Keyboard: WASD/panah, Spasi, Q/E untuk kamera. Juga berisi teks tujuan dan jarak, XP, spanduk pengumuman, panel akhir babak, dan layar gelap untuk transisi. |
| `scripts/petualangan/jalur_candi.gd` (`JalurCandi`) | `rancang(trek)` memilih titik lintasan terdekat ke arah candi (bukan di jembatan) dan sisi luar lintasan. Isinya: pelataran di balik dinding, tangga (anak tangga 0,24 m, pijakan 0,42 m) sampai tanah, jalan setapak berliuk ke gerbang 96 m dari pusat candi. Juga dibangun pagar bambu, lentera batu, papan "CANDI BOROBUDUR", dan gerbang memakai `EnvironmentBuilder._candi_bentar`. Tabrakan berupa bidang miring di pelataran dan tangga (lapisan 6) ditambah lantai tak berhingga di permukaan tanah. `batasi()` menjepit posisi ke koridor garis tengah (lebar pelataran 3,4 m, tangga 2,8 m, jalan 3,4 m), jadi tidak ada jalan pintas. `zona_bebas()` mencegah pohon tumbuh di jalur. |

**Lapisan tabrakan.** Kart memakai lapisan 2 dan mask 1. Karakter jalan kaki memakai lapisan 5 dan mask 1 + 6. Tabrakan jalur ada di lapisan 6, jadi kart tidak terpengaruh.

**Suara.** `AudioManager.diam` mematikan mesin, angin, dan api turbo selama jalan kaki. Bunyi baru (disintesis di akhir `tools/buat_suara.py`): `langkah`, `lompat`, `mendarat`.

**Model.** `tools/blender/rutu/k8_berdiri.py` membuka `k5_<warna>.blend`, menghapus kart dan anggota tubuh posisi duduk, lalu membuat badan berdiri. Hasilnya `assets/models/rutu_<biru|pink|merah>_berdiri.glb` (17–18 ribu segitiga). Lihat `docs/BLENDER-RUTU-KART.md`.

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
   - kuis dari bank soal guru muncul (judul "Kuis Candi · Titik n dari 4"). Jawaban benar memberi +20 XP, jawaban salah menampilkan jawaban yang benar;
   - kamera kembali mengikuti pemain.
5. Setelah keempat titik diperiksa, pemain mendapat +30 XP, progres maju ke babak `dermaga`, dan panel "Babak 2 selesai" tampil dengan petunjuk ke dermaga dan sungai.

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
- **Perahu** (`perahu.gd`, `Perahu`). Jukung prosedural dengan cadik bambu. Simulasinya buatan sendiri, bukan RigidBody:
  - gaya dorong ke arah kamera;
  - hambatan linear dan kuadratik;
  - cengkram samping supaya perahu tidak "selip";
  - arus sungai 0,9 m/s ke hilir.

  Apung dihitung dengan pegas-peredam dari empat sampel gelombang (naik, angguk, oleng). Haluan sedikit terangkat saat melaju, dan perahu miring ke luar tikungan. Tepi sungai, batas hulu/hilir, dan tiang dermaga ditangani `_jepit()`, dengan pantulan, cipratan, dan sinyal `menabrak`. Tampilan diinterpolasi antar-langkah fisika supaya halus. Efeknya: buih jejak (tekstur radial lembut), semprotan haluan di atas 3,5 m/s, dan suara riak yang mengeras sesuai laju. Selama balapan perahu dimatikan (`PROCESS_MODE_DISABLED`), jadi tidak membebani apa pun.
- **Alur main**:
  1. Berjalan ke ujung dermaga.
  2. Tekan tombol jingga **NAIK PERAHU** (F/Enter di papan ketik). Karakter melompat ke kursi.
  3. Kamera berganti ke `KameraPerahu`, tombol LOMPAT disembunyikan, dan pemain mendapat +20 XP.
  4. Dayung ke tiga pelampung bernomor di hilir; cincin emas menandai yang berikutnya. Tiap pelampung +10 XP. Selesai semuanya +30 XP, `petualangan.capai("dermaga")`, lalu panel "Babak 3 selesai".
  5. Dekat dermaga muncul tombol **TURUN** untuk kembali ke darat.

Saat di perahu, karakter tetap hidup: `KarakterJalan.naik_ke()` menempelkan model ke kursi. Animasi dayung mengayunkan badan dan lengan, dan dayung terlihat di sisi kanan. Napas dan wajah tetap jalan, dan pemain kaget ketika perahu menabrak.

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

## Rintangan di jalan setapak menuju candi

![Rintangan jalan setapak](img/petualangan-rintangan.jpg)

Permintaan pemilik (21 Des 2026): jalan dari parkir ke gerbang candi harus menantang dan punya beberapa kotak pertanyaan. Modulnya `scripts/petualangan/rintangan_jalan.gd` (`RintanganJalan`). Modul dibangun sekali di `main._ready()` dan aktif saat pemain mulai berjalan. Posisi tiap rintangan diukur sebagai pecahan panjang jalan (±86 m), lewat `RintanganJalan.rencana()`.

| Urutan | Rintangan | Cara melewati | Kalau gagal |
|---|---|---|---|
| 15% | Kotak pertanyaan 1 | Disentuh, lalu jawab kuis | Tidak ada XP |
| 25% | Batang kayu melintang (tinggi 0,72 m, padat) | Lompat | Tertahan di depan kayu |
| 36% | Palang berputar 1,7 rad/s (lengan 1,95 m, setinggi lutut) | Lompat saat lengan mendekat | Terpental, wajah terkejut, suara "aduh" |
| 49% | Kotak pertanyaan 2 | | |
| 60% | Parit air 8,2 m dengan 4 batu loncatan zig-zag | Lompat dari batu ke batu | Cipratan, suara "yah", kembali ke tepi parit |
| 80% | Kotak pertanyaan 3 | | |
| 90% | Batang kayu kedua | Lompat | |
| 95% | Palang berputar −2,3 rad/s (arah dan laju beda) | Lompat | Terpental |

- **Petunjuk.** Sekitar 7 m sebelum tiap rintangan muncul spanduk singkat ("Batang kayu!", "Palang berputar!", "Parit air!") dan suara "ayo".
- **Kotak pertanyaan.** Memakai `KotakPertanyaan` dari balapan dan `PanelKuis` dengan soal dari bank soal guru (`BankSoal`). Jawaban benar memberi +15 XP. Teks tombolnya "Lanjut berjalan". Kotak tidak muncul lagi setelah dibuka.
- **Air.** Tanah di bawah parit tetap rata. Pemain dianggap jatuh ke air kalau ia berpijak di dalam parit dan kakinya di bawah 0,32 m. Ia lalu dikembalikan ke titik periksa terakhir sebelum parit.
- **Tabrakan.** Kayu, tiang palang, dan batu ada di layer 6, layer yang sama dengan jalan dan candi. Lengan palang tidak punya tubuh fisika; benturannya dihitung dari jarak tegak lurus ke lengan.
- **Kelayakan.** Puncak lompatan 1,40 m. Jarak antarbatu terjauh 2,06 m, sedangkan jangkauan satu lompatan ±4,2 m.

## Karakter yang hidup

Wajah dan tubuh RUTU (`WajahRutu`, `KarakterJalan`) tidak lagi datar:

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
- **Ukuran teks.** Huruf soal 30, 25, atau 21 pt tergantung panjang soal (`PanelKuis.ukuran_tanya`). Huruf pilihan 24, 20, atau 17 pt tergantung pilihan terpanjang. Soal bacaan 300 huruf dengan pilihan 120 huruf tetap muat di layar 720p.
- **Teks konteks.** `PanelKuis.teks_hadiah` dan `teks_lanjut` bisa diganti per babak. Di balapan teksnya "Dapat BOOST." dan "Lanjut balapan". Di babak jalan kaki dan perahu nanti teksnya XP dan "Lanjut".
- **Belum didukung:** soal bergambar (diagram IPA, bangun datar) dan huruf Jepang/Mandarin. Keduanya perlu perubahan di Game Studio dan ukuran unduhan bertambah besar. Kalau dibutuhkan, dicatat untuk milestone berikutnya.
- **Tes.** `tests/tangkap_kuis_mapel.gd` (dengan `xvfb-run`) memeriksa ketersediaan huruf, waktu adaptif, batas waktu dari guru, dan bahwa panel muat di layar. Tes ini juga memotret contoh soal Matematika, PAI, Bahasa Jawa, dan bacaan IPS.
