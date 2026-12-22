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

**Catatan JavaScriptBridge.** Di build web, `JavaScriptBridge.eval` mengembalikan angka, bukan bool. Membandingkan hasilnya dengan `== true` memicu error yang tidak terlihat di build rilis, dan dulu membuat `JedaWeb` tidak pernah menjeda. Sekarang hasilnya dibandingkan sebagai teks `"1"`.

### Autoplay

Dulu game langsung jalan begitu selesai dimuat, tanpa ketukan dari pemain. AudioContext milik Godot dibuat sebelum ada interaksi, sehingga Chrome di HP dan Safari menahannya dalam status `suspended`. Di iPhone, Web Audio juga ikut bisu kalau tombol senyap aktif.

## Alur sekarang

1. Setelah game selesai dimuat, muncul layar **"Siap balapan!"** dengan tombol **Main (Layar Penuh)**.
2. Ketukan pada tombol itu melakukan tiga hal dalam satu gestur:
   - membuka kunci audio: `resume()` semua AudioContext, `navigator.audioSession.type = 'playback'` (Safari baru), atau memutar `<audio>` senyap sebagai cadangan agar tombol senyap iPhone tidak membisukan game;
   - meminta layar penuh;
   - mengunci orientasi mendatar (Android).
3. Kalau pemain keluar dari layar penuh (Esc, tombol kembali, atau gestur), layar **"Game dijeda"** menutup game. Selama jeda:
   - AudioContext dihentikan (`suspend`);
   - `window.gwJeda = true`.
4. Node `JedaWeb` (`scripts/web/jeda_web.gd`, hanya dipasang di build web) membaca `window.gwJeda` tiap 200 ms. Saat jeda, ia:
   - menyetel `Engine.time_scale = 0` sehingga timer kuis dan tween ikut berhenti;
   - menjeda pohon scene.

   Saat lanjut, keduanya dikembalikan ke nilai sebelumnya, jadi jeda yang terjadi di tengah kuis tidak membatalkan jeda kuis.
5. Ketuk tombol lagi untuk kembali ke layar penuh dan melanjutkan game.

Selain itu:
- Setiap ketukan atau tombol keyboard saat game tidak dijeda ikut memanggil `resume()`. Ini memulihkan audio yang diputus sistem, misalnya karena telepon masuk atau pindah aplikasi.
- Pilihan **Suara: Mati** di HUD tidak diubah oleh jeda.

## Suara yang kadang muncul, kadang tidak

Ekspor web memakai mode *sample*: setiap bunyi diserahkan ke Web Audio di peramban. Bunyi yang belum pernah didaftarkan baru diunggah ke peramban saat pertama kali dimainkan. Di HP yang lambat, bunyi pertama itu bisa hilang atau datang terlambat, sehingga suara terasa kadang ada kadang tidak. `AudioManager.daftarkan_sampel()` sekarang mendaftarkan semua berkas `.wav` di `res://assets/audio/` dengan `AudioServer.register_stream_as_sample()` begitu AudioManager dibuat, dan salinan bunyi berulang (mesin, drift, angin, api turbo) didaftarkan saat dibuat. Di desktop fungsi ini tidak melakukan apa pun.

Game web lain (Kart Racing, Quiz Racing 2.0) memakai mesin suara bersama `web/src/game-studio/audio.ts`. `SoundEngine` kini memasang pembangun suara di tingkat dokumen (pointerdown, pointerup, touchend, keydown, click, visibilitychange, pageshow). Setiap sentuhan atau kembali ke tab membangunkan AudioContext yang tertidur (state `suspended` atau `interrupted` di iOS). Di iPhone juga diputar `<audio>` senyap berulang supaya bunyi tidak ikut dibisukan oleh tombol senyap HP.

## Batasan

- **iPhone.** Safari di iPhone tidak menyediakan layar penuh untuk elemen halaman (iPad bisa), jadi di iPhone game tidak dipaksa layar penuh. Layar mulai meminta pemain memutar HP ke posisi mendatar. Meta `apple-mobile-web-app-capable` membuat game tampil penuh bila dibuka dari ikon di layar utama.
- **Browser yang menolak layar penuh.** Kalau browser menolak, layar mulai tetap terbuka dengan pesan "ketuk sekali lagi".

## Pengujian

- `tests/smoke_jeda_web.gd` menguji jeda dan lanjut, termasuk jeda di tengah kuis dan pilihan Suara: Mati.
- Uji browser dengan Chromium `--autoplay-policy=user-gesture-required` mencatat:
  - AudioContext `suspended` sebelum ketukan dan `running` sesudahnya;
  - `fullscreenElement` terisi;
  - setelah `exitFullscreen()`, layar jeda tampil, `gwJeda` bernilai true, dan AudioContext `suspended`;
  - ketukan lagi membuat layar penuh dan suara kembali.
