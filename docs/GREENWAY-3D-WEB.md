# Greenway 3D di browser: suara dan layar penuh

Halaman pembungkus game web ada di `nusantara-greenway-3d/web-shell/` (`index.html`, `mulai.css`, `mulai.js`). `ekspor-web.sh` menyalinnya ke `web/public/game/greenway-3d/`.

![Layar mulai, balapan, dan layar jeda](img/web-layar-penuh.jpg)

## Kenapa suara dulu tidak keluar

Ada dua penyebab. Yang kedua adalah penyebab utama.

1. **Autoplay.** Game langsung jalan tanpa ketukan pemain (lihat penjelasan di bawah).
2. **Bus audio dibuat saat game berjalan (penyebab utama).** Di web, Godot 4.3 memutar bunyi dalam mode *sample*: tiap bunyi menjadi `AudioBufferSourceNode` milik browser. Bus `Mesin`, `SFX`, dan `Suara` dulu dibuat lewat `AudioServer.add_bus()` saat game berjalan, dan jalur bus itu tidak pernah tersambung ke speaker di browser. Pengukuran dengan `AnalyserNode` menunjukkan:
   - bunyi diputar (buffer berisi data);
   - nilai gain wajar;
   - sinyal di speaker selalu nol, di build lama maupun build pertama perbaikan ini.

   Hitungan "bunyi diputar" di tes lama tidak bisa menangkap ini.

   **Perbaikan:** `nusantara-greenway-3d/default_bus_layout.tres` mendaftarkan ketiga bus, limiter Master, dan Master −2 dB sejak engine mulai. Mode sample web tidak menjalankan efek limiter, jadi Master diturunkan sedikit supaya tidak pecah. `AudioManager.siapkan_bus()` tetap ada sebagai cadangan.

   **Hasil ukur** di emulasi Android (Pixel 7, hanya ketukan): level keluaran selama balapan ±0,95 dan puncak 0,98. `tests/smoke_jeda_web.gd` memeriksa bahwa ketiga bus sudah ada sejak awal.

## Bicara dengan halaman tanpa eval

CSP halaman game (`web/public/_headers`) tidak mengizinkan `eval`, dan itu tidak boleh dilonggarkan. `JavaScriptBridge.eval` karena itu **selalu gagal di situs asli**, walau berjalan di server uji tanpa CSP. Akibatnya dulu: kuis kiriman guru tidak pernah masuk ke game 3D, game tidak ikut terjeda saat murid keluar dari layar penuh, dan jarak aman dari poni layar tidak terbaca.

Sekarang `mulai.js` menyediakan satu objek `window.gw`, dan game mengambilnya dengan `JavaScriptBridge.get_interface("gw")`, yang tidak memakai `eval`. Semua pemanggilan lewat `JedaWeb`:

| `window.gw` | Pemanggil | Guna |
|---|---|---|
| `jeda` (0/1) | `JedaWeb._process` | halaman meminta game berhenti |
| `laju(n)` | `JedaWeb.laju()` | jarak antar gambar: 0 dijeda, 1 membaca soal, 2 bermain, 3 mode Hemat, 4 mode Rendah (30 gambar per detik), 5 grafik terbaik ([alasan](GREENWAY-3D-PERFORMA.md#hp-cepat-panas-23-des-2026)) |
| `rasio()` | `index.js` mesin | rasio piksel kanvas, dibatasi di layar sentuh |
| `siap()` | `JedaWeb.kabari_siap()` | dunia dan shader sudah siap |
| `menu(ya)` | `JedaWeb.kabari_menu()` | tombol Keluar pindah ke pojok kiri saat menu tampil |
| `simpanan(kunci)` | `JedaWeb.simpanan()` | membaca `localStorage` (kuis dari guru) |
| `aman()` | `JedaWeb.tepi_aman()` | jarak aman dari poni layar |
| `tugas()` | `TugasGuru.aktif()` | soal tugas dari tautan guru, tanpa token sesi |
| `jawabTugas(id, pilihan, ulang)` | `TugasGuru.jawab()` | mengirim satu jawaban ke server; `ulang` hanya memeriksa, tidak mengubah nilai |
| `hasilTugas` | `TugasGuru.kiriman()` | balasan server untuk jawaban terakhir (JSON). `benar` bernilai -1 dan `penjelasan` kosong bila jawabannya salah; isi bantuan ada di `bantuan` |
| `catatXp(n)` | `JedaWeb.catat_xp()` | menulis XP game 3D ke `edu.greenway.xp` di perangkat |
| `balapTugas(mulai, tempat)` | `TugasGuru.balap()` | menahan penutupan tugas selama balapan agar bonus podium ikut dihitung |

`tests/smoke_jeda_web.gd` gagal bila ada skrip yang memakai `JavaScriptBridge.eval` lagi. **Uji browser harus memakai header CSP yang sama dengan `_headers`**, supaya masalah seperti ini terlihat sebelum tayang.

### Autoplay

Dulu game langsung jalan begitu selesai dimuat, tanpa ketukan dari pemain. AudioContext milik Godot dibuat sebelum ada interaksi, sehingga Chrome di HP dan Safari menahannya dalam status `suspended`. Di iPhone, Web Audio juga ikut bisu kalau tombol senyap aktif.

## Alur sekarang

1. Layar muat menampilkan tiga tahap: unduhan (dengan bilah kemajuan), "Membangun dunia Nusantara...", lalu "Menyiapkan pemandangan..." (bilah kemajuan hilang). Latarnya biru cerah Rutusdev, dengan logo Rutusdev Edu di atas judul dan lambang "r" yang berputar selama ketiga tahap; layar "Siap balapan!" memakai latar yang sama. Logonya dipakai langsung dari `web/public/` (`logo-rutusdev-edu-dark.png`, `logo-mark-dark.svg`, `favicon.svg`), jadi tidak ada salinan baru. Biru paling terang dibatasi `#2f6df0` supaya tulisan putih tetap terbaca (4,6:1). Tag ikon tab memakai id `-gd-engine-icon` agar mesin Godot tidak menambah ikonnya sendiri; `mulai.js` mengembalikan ikon dan judul tab setelah game siap. Tahap terakhir menunggu `gw.siap()`, yang dipanggil `JedaWeb.kabari_siap()` setelah semua shader dipanaskan, paling lama 15 detik.
2. Setelah itu muncul layar **"Siap balapan!"** dengan tombol **Main (Layar Penuh)**.
3. Ketukan pada tombol itu melakukan tiga hal dalam satu gestur:
   - membuka kunci audio: `resume()` semua AudioContext, `navigator.audioSession.type = 'playback'` (Safari baru), atau memutar `<audio>` senyap sebagai cadangan agar tombol senyap iPhone tidak membisukan game;
   - meminta layar penuh;
   - mengunci orientasi mendatar (Android).
4. Kalau pemain keluar dari layar penuh (Esc, tombol kembali, atau gestur), layar **"Game dijeda"** menutup game. Selama jeda:
   - AudioContext dihentikan (`suspend`);
   - `gw.jeda = 1`.
5. Node `JedaWeb` (`scripts/web/jeda_web.gd`, hanya dipasang di build web) membaca `gw.jeda` tiap 200 ms. Saat jeda, ia:
   - menyetel `Engine.time_scale = 0` sehingga timer kuis dan tween ikut berhenti;
   - menjeda pohon scene.

   Saat lanjut, keduanya dikembalikan ke nilai sebelumnya, jadi jeda yang terjadi di tengah kuis tidak membatalkan jeda kuis.
6. Ketuk tombol lagi untuk kembali ke layar penuh dan melanjutkan game.

Selain itu:
- Setiap ketukan atau tombol keyboard saat game tidak dijeda ikut memanggil `resume()`. Ini memulihkan audio yang diputus sistem, misalnya karena telepon masuk atau pindah aplikasi.
- Pilihan **Suara: Mati** di HUD tidak diubah oleh jeda.

## Suara yang kadang muncul, kadang tidak

Ekspor web memakai mode *sample*: setiap bunyi diserahkan ke Web Audio di peramban. Bunyi yang belum pernah didaftarkan baru diunggah ke peramban saat pertama kali dimainkan. Di HP yang lambat, bunyi pertama itu bisa hilang atau datang terlambat, sehingga suara terasa kadang ada kadang tidak. `AudioManager.daftarkan_sampel()` sekarang mendaftarkan semua berkas `.wav` di `res://assets/audio/` dengan `AudioServer.register_stream_as_sample()` begitu AudioManager dibuat, dan salinan bunyi berulang (mesin, drift, angin, api turbo) didaftarkan saat dibuat. Di desktop fungsi ini tidak melakukan apa pun.

Game web lain (Kart Racing, Quiz Racing 2.0) memakai mesin suara bersama `web/src/game-studio/audio.ts`. `SoundEngine` kini memasang pembangun suara di tingkat dokumen (pointerdown, pointerup, touchend, keydown, click, visibilitychange, pageshow). Setiap sentuhan atau kembali ke tab membangunkan AudioContext yang tertidur (state `suspended` atau `interrupted` di iOS). Di iPhone juga diputar `<audio>` senyap berulang supaya bunyi tidak ikut dibisukan oleh tombol senyap HP.

## Nama GPU

Godot mematikan satu lintasan gambar tambahan (depth prepass) bila nama GPU mengandung Adreno, Mali, PowerVR, atau Apple, karena lintasan itu merugikan GPU HP. Chrome dan Safari hanya melaporkan "WebKit WebGL", sehingga pengecualian itu tidak pernah berlaku di browser. `mulai.js` meneruskan nama asli dari `WEBGL_debug_renderer_info` bila tersedia. Bila tidak tersedia, perilakunya sama seperti dulu.

## Batasan

- **iPhone.** Safari di iPhone tidak menyediakan layar penuh untuk elemen halaman (iPad bisa), jadi di iPhone game tidak dipaksa layar penuh. Layar mulai meminta pemain memutar HP ke posisi mendatar. Meta `apple-mobile-web-app-capable` membuat game tampil penuh bila dibuka dari ikon di layar utama.
- **Browser yang menolak layar penuh.** Kalau browser menolak, layar mulai tetap terbuka dengan pesan "ketuk sekali lagi".

## Tugas dari tautan guru

`scripts/kuis/tugas_guru.gd` (`TugasGuru`) memasok soal guru ke semua bab lewat `BankSoal.muat()`, dan `PanelKuis` menjadi satu-satunya tempat jawaban dikirim.

1. Panel menampilkan soal yang belum dijawab. Kunci jawabannya tidak ada di perangkat.
2. Pilihan pertama dikirim ke server. Tombol dikunci, waktu berhenti, dan tertulis "Memeriksa jawaban...".
3. Balasan server berisi kunci dan pembahasan soal itu. Petunjuk dan coba lagi sesudahnya berjalan di perangkat.
4. Bila sambungan putus, `mulai.js` mengirim ulang satu kali. Bila tetap gagal, murid bisa memilih lagi; setelah dua kali gagal muncul "Lewati dulu" supaya murid tidak tersangkut. Soal yang dilewati muncul lagi nanti.
5. Setelah semua soal terjawab, soal diulang dari yang kuncinya sudah diketahui tanpa menyentuh server. Bila tautan ditutup guru (401, 404, 409, 410), game memakai soal bawaan.

Peti muatan di bab pelayaran perlu kunci sejak awal, jadi hanya memakai soal yang sudah terjawab atau soal bawaan. Token sesi hanya dipegang `mulai.js`; tidak pernah diberikan ke game. Tombol Keluar kembali ke halaman tugas, dan hasil akhir tampil di sana.

Bonus podium hanya berlaku untuk game Kart Racing dan balapan pertama yang selesai sebelum tugas ditutup; server tetap menolak podium di bawah 70 detik.

## Misi pilihan guru dan Main Bersama

Game membaca misi dari `gw.misi()` dan melapor lewat `gw.misiTamat(bab)` dan `gw.misiTuntas()`. Pada Main Bersama, `ruang.js` memegang sambungan WebSocket dan menjawab panggilan yang sama dengan tautan tugas, jadi kode Godot tidak tahu bedanya. Rincian di `RUANG-NUSANTARA.md`.

## Pengujian

- `tests/smoke_tugas.gd` menguji alur tugas dari sisi game: satu permintaan per soal, coba lagi tanpa permintaan, sambungan putus, soal dilewati, tugas selesai, dan tautan ditutup.
- `tests/game-studio.mjs` menguji sisi server, termasuk jumlah kueri per jawaban.

- `tests/smoke_jeda_web.gd` menguji jeda dan lanjut, termasuk jeda di tengah kuis dan pilihan Suara: Mati.
- Uji browser dengan Chromium `--autoplay-policy=user-gesture-required` mencatat:
  - AudioContext `suspended` sebelum ketukan dan `running` sesudahnya;
  - `fullscreenElement` terisi;
  - setelah `exitFullscreen()`, layar jeda tampil, `gw.jeda` bernilai 1, dan AudioContext `suspended`;
  - ketukan lagi membuat layar penuh dan suara kembali.

## Kirim nilai ke guru (tanpa server)

1. Guru membagikan tautan `#ekspedisi=…` dari kartu Ekspedisi Nusantara atau dari editor soalnya (PRO) di Game Studio (lihat `docs/GAME-STUDIO.md`, bagian "Bagikan ke murid").
2. Murid mengisi nama dan kelas, melihat tujuan nilai, lalu bermain. Nama, kelas, dan alamat kembali disimpan di `sessionStorage` `edu.greenway.kirim`.
3. Setiap kemajuan disimpan, `Petualangan.kabari_web()` memanggil `gw.catatNilai(tepat, dibantu, bab)`. `mulai.js` menyimpannya di `sessionStorage` `edu.greenway.hasil`.
4. Tombol merah **Keluar**, atau **Kirim nilai ke guru** di penghargaan akhir dan Balai Kampung, membuka halaman Game Studio yang berisi hasil dan tombol kirim.

Skor memakai nilai Pengetahuan: 10 per soal tepat langsung, 5 per soal yang dijawab setelah petunjuk. Hitungannya mengikuti simpanan di perangkat, jadi perangkat yang dipakai bergantian perlu **Perjalanan Baru**.

Game sendiri tidak mengirim apa pun ke luar. CSP `/game/greenway-3d/*` hanya mengizinkan server sendiri (`'self'` dan `wss://edu.rutusdev.com` untuk Main Bersama), dan alamat kembali hanya diterima bila berbentuk `/tools/game-studio/#ekspedisi…`. Pada tugas PRO (`edu.greenway.tugas`) form ini mati karena nilai dicatat server.

Skrip Apps Script yang dipasang sebelum 23 Desember 2026 membatasi jumlah soal 100 per kiriman. Murid 3D yang menjawab lebih dari itu perlu guru memasang ulang kode dari tombol **Salin kode Apps Script**.
