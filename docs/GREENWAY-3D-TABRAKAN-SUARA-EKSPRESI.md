# Nusantara Greenway 3D: tabrakan, suara, ekspresi, model 3D

Skill yang dipakai: `game-feel`, `godot-physics`, `physics-tuning`, `audio-design`, `godot-audio` (lihat `docs/SKILL-GAMEDEV.md`).

## Tabrakan antar kart

- Sebelumnya kart bisa saling tembus karena `collision_mask` kart hanya berisi lapisan jalan/dinding.
- `scripts/vehicle/kart_tabrakan.gd` (`KartTabrakan`) berjalan setelah semua kart bergerak (`process_physics_priority = 50`). Setiap kart diwakili dua lingkaran (depan dan belakang, jari-jari 0,92) di bidang datar. Pasangan yang tumpang tindih didorong terpisah sesuai massa, lalu diberi impuls dengan koefisien pantul 0,35.
- Impuls searah hadap kart mengubah `kecepatan`; bagian menyamping masuk ke `dorongan` di `KartController` sehingga kart benar-benar terlempar ke samping dan meredam pelan (tidak langsung hilang oleh cengkeraman ban). Benturan di ujung kart memutar arah kart sedikit.
- Massa ada di `data/kart_stats/*.json` (`massa`: ARKA 1,3, KIRA 0,9, lainnya 1,0).
- Sinyal: `benturan_kart` (kekuatan > 1,2, jeda 0,3 detik per pasangan) dan `gesekan_kart` (bersinggungan menyamping).
- AI rival (`rival_controller.gd`) menghindari kart di depan dan di samping, serta mengerem bila hampir menabrak dari belakang.

## Efek tabrakan

- `scripts/vfx/efek_benturan.gd`: kolam 6 ledakan berisi percikan api, asap debu (billboard lembut), serpihan, dan kilat cahaya singkat. Dipakai untuk benturan dinding dan antar kart; gesekan memunculkan percikan kecil.
- Kamera (`kart_camera.gd`) bergetar dengan model trauma (`guncang`) saat kart pemain terlibat.
- Bodi kart bergoyang (`KartRig.kejut`) dan kepala pengemudi menggeleng.

## Suara

- Generator: `tools/buat_suara.py` (numpy, 22050 Hz). Jalankan dari folder `nusantara-greenway-3d/`.
- Diperbaiki: loop decit drift dulu putus setiap 0,6 detik; loop mesin terlalu pendek. Semua loop kini disambung dengan crossfade sehingga mulus.
- Bunyi baru: `angin` (desau kecepatan), `tabrak_kart`, `gesek`, `gerbang`, `benar`, `salah`, serta suara karakter `suara_kaget`, `suara_aduh`, `suara_yey`, `suara_yah`, `suara_ayo`, `suara_hehe` (sintesis forman).
- `audio_manager.gd`: bus `Mesin`, `SFX`, `Suara` plus pembatas di Master. Mesin rival memakai `AudioStreamPlayer3D` dengan efek Doppler. Bunyi benturan berasal dari sinyal kejadian (bukan tebakan dari turunnya kecepatan), volumenya mengikuti kekuatan, nadanya diacak sedikit. Benturan antar rival terdengar posisional.
- Nada suara karakter: RUTU 1,0, ARKA 0,86, KIRA 1,2, DINA 1,13.
- Bunyi gaya balap: `kotak_pecah` (kotak pertanyaan ditabrak; 2D untuk pemain, 3D untuk rival), `lajur_turbo` (lewat lajur hijau), `lambat` (tidak lagi dipakai sejak laju tidak dipotong), dan `api_turbo` (loop raungan api knalpot, −7 dB selama turbo, pitch ikut kecepatan, diatur `AudioManager`).
- Bunyi suasana: `lonceng_kapal`, `kepak_layar`, `ombak_hantam`, `guntur`, `laut_kapal`, `badai`, `derit_kayu`, `camar`, `terompet_badai`, `karang`, `dramatis`, `misteri`, `bahagia`, `fanfare`. Semuanya punya isi di atas 150 Hz supaya terdengar di pengeras suara HP, dan disimpan sebagai `.ogg` supaya unduhan tetap kecil (`AudioManager` memilih `.ogg` bila ada).
- Bunyi baru selalu disimpan di akhir `buat_suara.py` supaya urutan RNG tetap dan file lama tidak berubah.

- Nada adegan: `LayarJalan.NADA_ADEGAN` memasangkan judul pengumuman dengan `dramatis` (gempa, banjir, gua runtuh), `misteri` (gua, relief kuno, peti), atau `bahagia` (tugas selesai). Panel akhir babak memakai `fanfare`. Mengganti judul berarti mengganti daftar ini; `tests/smoke_suasana.gd` gagal bila ada judul yang tidak lagi dipakai.

## Musik latar

Delapan lagu karya sendiri, dibuat dengan sintesis di `tools/buat_musik.py` (numpy dan ffmpeg). Tidak ada rekaman atau contoh bunyi pihak lain, jadi tidak ada lisensi luar. Berkas ada di `assets/audio/musik/*.ogg`, total sekitar 1,8 MB. Ujung lagu menyambung ke awalnya karena nada ditulis melingkar.

| Lagu | Suasana | Dipakai di |
|---|---|---|
| `jelajah` | tenang | menu, jalan ke candi, candi, dermaga |
| `balap` | cepat, bersemangat | balap kart, balap perahu |
| `laut` | berangkat, lapang | kapal besar, pelayaran pulang |
| `badai` | cepat, gesekan tegang | badai dan kemudi di antara karang |
| `pulau` | ringan, bilah bambu | Pulau Rahasia |
| `gua` | pelan, tetes air | misi tenang di bab bawah tanah |
| `tegang` | mendesak | misi berbahaya di bab bawah tanah (`misi_tegang()`) |
| `kampung` | gembira | Kampung Nusantara, kedatangan, panel hasil balapan |

- `scripts/core/pemutar_musik.gd` memilih lagu dari `main._musik_babak()`. Lagu dimuat saat pertama dibutuhkan.
- **Suara latar** (`latar_hutan`, `latar_gua`) memakai pemutar yang sama lewat `main._latar_babak()`, di bus SFX, jadi tetap terdengar saat musik dimatikan. Di laut tidak dipakai karena `SuaraLaut` sudah mengisi.
- Musik mengecil 9 dB saat panel soal terbuka atau tokoh berbicara. Tombol **Musik** di Pengaturan terpisah dari tombol **Suara**, dan tersimpan di perangkat.

## Suara tokoh

- Dialog dibacakan dengan suara Indonesia bawaan perangkat (`speechSynthesis` di `web-shell/mulai.js`, fungsi `gw.ucap`). Tidak ada unduhan dan tidak ada permintaan ke server game.
- Tinggi nada, laju, dan jenis suara tiap tokoh ada di `Ucapan.TOKOH` (`scripts/core/ucapan.gd`). Karakter murid memakai nada dari `DaftarKarakter`.
- `LayarJalan.umumkan()` membacakan teks bila judulnya nama tokoh. Judul biasa tidak dibacakan. Spanduk bertahan lebih lama saat teks dibacakan.
- Petunjuk belok di peta dibacakan sebagai `Pemandu Peta`, paling sering tiap 7 detik dan tidak memotong tokoh.
- Suara yang ada di perangkat didahulukan daripada suara daring. Bila perangkat tidak punya suara Indonesia, suara Melayu dipakai; bila itu juga tidak ada, hanya teks yang tampil.
- Ucapan berhenti saat soal terbuka, saat halaman disembunyikan, dan saat gerbang layar penuh muncul. Tombol **Suara tokoh** di Pengaturan mematikannya; tombol **Suara** juga mematikannya.
- Kualitas suara tergantung perangkat dan perlu didengar langsung di HP murid.

## Api turbo dari knalpot

- `KartRig._buat_jet` memasang dua kerucut api aditif di ujung tiap knalpot (model (±0,13; 0,3; −1,11) × `SKALA_MODEL`), mengarah ke belakang. Shader `bahan_jet` memakai jarak dari `VERTEX.y` untuk gradasi kuning → oranye → merah dan berkedip.
- Percikan turbo keluar dari belakang knalpot, cahaya oranye `cahaya_turbo` menyala di belakang kart.

## Ekspresi dan reaksi

| Kejadian | Ekspresi | Suara |
|---|---|---|
| Benturan keras (> 7) | terkejut + geleng | `aduh` |
| Benturan sedang | terkejut | `kaget` (“wah!”) |
| Boost dari drift | semangat | `ayo` |
| Menyalip (posisi naik, stabil 0,5 detik) | gembira | `hehe` |
| Disalip (pemain) | tegang | tanpa suara |
| Selesai posisi 1 / 2 / di bawahnya | gembira, dua tangan terangkat 6,5 detik / gembira, satu tangan 4 detik / kecewa | `yey` / `yey` / `yah` |

`KartController.reaksi(jenis)` mengatur prioritas dan jeda supaya tidak berisik. Kuis memakai reaksi `senang`.

## Model 3D di game

`scripts/vehicle/kart_model.gd` memuat kart dari `assets/models/rapat/` sesuai kolom `kart` di `daftar_karakter.gd`, lalu mendudukkan murid di dalamnya (lihat [KART-ARCADE.md](KART-ARCADE.md)). Roda berputar sesuai kecepatan (sudut putar dan belok disimpan terpisah supaya roda depan tidak goyang), roda depan dan setir berbelok, badan pengemudi miring, kepala menoleh ke arah belokan, mata berkedip, wajah berganti per ekspresi, lampu rem menyala. Bila model tidak ada, rig lama berbasis gambar 2D tetap dipakai. `rutu_kart.glb` (ungu) dikecualikan dari ekspor web.

## Tes

`tests/smoke_tabrak_kart.gd` (tidak saling tembus, benturan terdeteksi, roda berputar), `tests/smoke_suara.gd` (bus, mesin rival 3D, bunyi tabrakan, suara karakter); `tests/smoke_kuis.gd` dan `tests/smoke_intro.gd` juga memeriksa bunyi kotak, lajur turbo, api turbo, dan api di dua knalpot, `tests/tangkap_ekspresi.gd` (tangkapan layar tujuh ekspresi, perlu `xvfb-run` dan `--rendering-driver opengl3`).

## Kuis knowledge dari guru (gerbang pengetahuan)

- Di Game Studio, kartu game **Kart Racing** atau **Quiz Racing** (bukan Petualangan Dunia) punya tombol mobil “Main versi 3D” untuk guru PRO. Soal khusus game ini dibuat di editor Ekspedisi Nusantara (lihat [GAME-STUDIO.md](GAME-STUDIO.md)). Tombol ini menyimpan soal pilihan ganda/benar-salah game tersebut ke `localStorage` kunci `edu.greenway.kuis` (`{judul, soal: [{tanya, pilihan, benar, penjelasan}], at}`, maksimal 40 soal, maksimal 4 pilihan) lalu membuka `/game/greenway-3d/` di tab baru. Kode: `web/src/game-studio/greenway3d.ts`. Tidak ada panggilan server.
- Godot membaca kunci itu lewat `JavaScriptBridge` (`scripts/kuis/bank_soal.gd`), memvalidasi tiap soal (soal rusak dibuang). Bila tidak ada, dipakai soal bawaan tentang Nusantara yang berbeda tiap babak (lihat [GREENWAY-3D-SOAL-NUSANTARA.md](GREENWAY-3D-SOAL-NUSANTARA.md)). Saat uji di desktop, berkas `user://kuis.json` dipakai.
- Menu pemilihan pembalap menampilkan judul kuis dan saklar “Gerbang pengetahuan” (aktif bawaan).
- Gerbang diganti **kotak pertanyaan** (`scripts/kuis/kotak_pertanyaan.gd`, lihat `GREENWAY-3D-PEMANDANGAN.md`): 3 deret di 28 %, 55 %, dan 82 % lintasan. Saat pemain menabrak kotak, balapan dijeda dan panel soal muncul (`panel_kuis.gd`, tombol besar ramah sentuh, batas 15 detik).
- Tepat pada percobaan pertama: bunyi `benar`, turbo 2,4 detik, ekspresi gembira + “yey”. Belum tepat atau waktu habis: pilihan dicoret, murid diberi petunjuk dan mencoba lagi tanpa potongan laju (lihat [GREENWAY-3D-EKSPEDISI.md](GREENWAY-3D-EKSPEDISI.md)).
- Rival yang menabrak kotak mendapat boost dengan peluang 55 % supaya persaingan tetap seimbang.
- HUD menampilkan “Kuis x/y benar”, layar hasil menampilkan rekap kuis.
- Tes: `tests/smoke_kuis.gd`. Tes lama mematikan kuis (`main.menu.kuis_aktif = false`) supaya balapan tidak dijeda.

## Benda padat di babak jalan kaki

Karakter dulu bisa menembus pagar, tembok, gerbang, semak, batu, warga, rumah, dan kristal, karena hanya lantai dan dinding besar yang punya tabrakan. Sekarang benda itu menahan karakter di semua babak jalan kaki.

- `Penghalang` (`scripts/petualangan/penghalang.gd`) membuat tabrakan kotak, tabung, dinding, atau permukaan dari model yang sudah ada.
- **Lapisan 1 dan 6:** tanah dan benda besar. Menahan karakter dan kamera.
- **Lapisan 7 (`Penghalang.LAPIS`):** benda tipis atau kecil. Menahan karakter, tetapi kamera boleh melewatinya supaya tidak melompat-lompat di dekat pagar.
- Rumput, pakis, bunga, air, sulur, cahaya, dan kotak pertanyaan sengaja tetap bisa dilewati.
- Tabrakan Kampung Nusantara baru dibuat saat kampung pertama kali dikunjungi, jadi tidak menambah waktu muat awal, dan dimatikan saat balapan.
- Menaruh warga atau benda baru: sisakan celah minimal 1 m, atau rapatkan ke dinding. Celah yang lebih sempit dari badan membuat murid terjepit.

Papan rapuh di gua dan Jantung Bumi dihitung terinjak dalam jarak 0,56 m (`INJAK_PAPAN`), sejauh tepi papan masih menahan badan. Sebelumnya 0,4 m, sehingga berdiri di sambungan dua papan membuat papan tidak pernah runtuh.

**Uji.** `tests/smoke_tembus.gd` mencari semua titik yang bisa dipijak di jalur candi, dermaga, kampung, Perut Bumi, Jantung Bumi, dan sebagian pulau, lalu gagal bila badan karakter masuk ke benda yang terlihat di lebih dari 9 titik. Uji ini juga memastikan warga padat, tempat kampung dan kerang emas bisa didatangi, dan jalan setapak pulau tidak tertutup. Tepi benda yang tersentuh sedikit masih dibiarkan.

### Tubuh tidak menembus benda (24 Des 2026)

Dulu kapsul tabrakan lebih kecil dari badan, sehingga lengan, tas, dan rok masuk ke dinding.

- Kapsul murid 0,46 m × 1,95 m (`JARI_KAPSUL`, `TINGGI_KAPSUL`).
- `_pantau()` mencari benda dalam 0,9 m. `_jaga_jarak()` mengerem sebelum menempel, dan `_menjauh()` mendorong badan keluar pelan-pelan bila masih terlalu dekat.
- Ayunan lengan mengecil saat sempit (`sesak`).
- Di celah sempit, misalnya antara dua tiang teras, kapsul mengecil sampai 0,38 m (`_ukur_celah()`). Tanpa itu murid tersangkut di teras balai.
- Bibir tembok lintasan, batu gua yang menonjol, dan warga ikut padat.
- Warga jangan ditaruh di antara dua tiang atau di jalan setapak. Kepala Kampung pernah menutup jalan ke Bengkel.

`tests/smoke_tubuh.gd` mendorong sekitar 1.300 murid ke benda di enam tempat, lalu menghitung yang masuk lebih dari 12 cm:

| Tempat | Dulu | Sekarang |
|---|---|---|
| Candi | 7 | 0 |
| Dermaga | 0 | 1 |
| Kampung | 14 | 3 |
| Pulau | 4 | 0 |
| Perut bumi | 38 | 10 |
| Jantung bumi | 2 | 0 |

Sisa di Perut Bumi berada di dinding gua yang bergelombang.

## Perayaan juara

`KartRig.rayakan()` dan `KarakterJalan.rayakan()` mengangkat tangan lewat `TubuhMurid.angkat_tangan()`. Di balap kart dan lomba perahu kamera berputar ke depan karakter, kecuali bila sakelar kurangi gerak menyala. Kepala karakter besar, jadi lengan dipanjangkan sedikit menurut ukuran badan (`jangkau_raya`) supaya tangannya terlihat. Lawan yang juara juga merayakan. Uji: `smoke_juara`.
