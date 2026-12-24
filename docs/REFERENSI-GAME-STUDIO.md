# Referensi Pengembangan Rutusdev Edu Game Studio

Dokumen ini menjadi panduan teknis dan desain bagi pengembang serta agen AI (termasuk Claude Code) saat mengembangkan **Rutusdev Edu Game Studio** di `/tools/game-studio/`. Seluruh perubahan tetap wajib mematuhi `docs/ATURAN-AI.md`.

## 1. Prinsip Utama & Arsitektur

Game Studio **tidak** dipaksa memakai satu engine tunggal untuk semua jenis permainan. Strategi arsitektur yang ditetapkan:

```text
Rutusdev Edu Game Studio
├── Game 2D — Engine mandiri (dipertahankan)
│   └── HTML5 Canvas 2D + React/TypeScript
│       Platform Adventure · Mystery Escape · Quiz Racing · Sort & Match
├── Game 3D — Modul tambahan (ekspansi bertahap)
│   └── Three.js (^0.187.0) + GLB/GLTF (bila perlu) + Rapier (hanya bila fisika kompleks)
│       Mystery Island 3D · (rencana: 3D Puzzle · 3D Exploration)
└── Layanan Bersama (tanpa server game terus menyala / tanpa Durable Objects)
    └── Cloudflare Worker (`worker/game.ts`) · D1 (`edu_game_*`) · R2 (untuk aset statis bila dibutuhkan)
        Identitas guru, katalog template, materi, validasi jawaban server, Main Bersama, progres, laporan
```

Prinsip inti:
- **Bangun *Game Template System* terlebih dahulu**, bukan menambah banyak game berdiri sendiri dari nol. Guru harus bisa mengubah materi menjadi permainan lewat template dan adaptor konten yang sama.
- **Fisika, animasi, dan render berjalan di perangkat murid**; server hanya memvalidasi jawaban, batas kuota, status ruang, skor maksimal, dan menyimpan laporan.
- **Jangan mengganti engine Canvas 2D yang sudah stabil** dengan Phaser atau PixiJS untuk fitur yang sudah berjalan.
- **Hemat beban dan ukuran bundle**: library tambahan hanya dipasang bila ada kebutuhan fitur nyata dan disetujui pemilik repo (`docs/ATURAN-AI.md` poin 18 & 26).

## 2. Status Implementasi Aktual di Repo

Dependensi relevan yang **sudah terpasang** di `package.json`:
- `react` `^18.3.1`, `react-dom` `^18.3.1`, `typescript` `^5`, `vite` `^6.4.6`, `tailwindcss` `^4.3.3`
- `lucide-react` `^0.546.0` (ikon UI)
- `three` `^0.187.0` & `@types/three` `^0.187.0` (rendering 3D)
- `xlsx` (ekspor laporan) & `qrcode` (QR kode Main Bersama)

Peta modul di `web/src/game-studio/`:
- **5 genre aktif**:
  - `platform` — `engine.ts`, `components/GameCanvas.tsx` (HTML5 Canvas 2D)
  - `mystery-escape` — `components/MysteryEscapeGame.tsx` (HTML5 Canvas 2D)
  - `quiz-racing` — `components/QuizRacingGame.tsx` (HTML5 Canvas 2D)
  - `sort-match` — `components/SortMatchGame.tsx` (DOM/React interaktif dengan drag, jentik cepat, & dock satu tangan)
  - `mystery-island-3d` — `engine3d/islandAssets.ts`, `engine3d/islandWorld.ts`, `components/MysteryIsland3D.tsx` (Three.js)
- **Sistem bersama**:
  - `types.ts` — kontrak data `GameGenre`, `GameConfig`, `GameTemplate`, `Mission`, `SortItem`, `DifficultyLevel`, `AnswerFeedback`
  - `templates.ts` — 5 tema bioma (`hutan`, `sekolah`, `bengkel`, `laboratorium`, `nusantara`), 5 avatar (`penjelajah`, `cendekia`, `ilmuwan`, `teknisi`, `pemandu`), 4 kendaraan balap (`mobil`, `motor`, `roket`, `sepeda`), katalog genre & template awal
  - `contentAdapter.ts` — konversi konten bersama ke struktur tiap genre
  - `characterRenderer.ts` & `components/CharacterCompanion.tsx` — render animasi karakter & kendaraan 2D bersama
  - `controls.ts` & `components/ControlModeSwitch.tsx` — preferensi kontrol terpadu (`buttons` / `flick`), ukuran tombol, dan getar sentuh (`localStorage`)
  - `difficulty.ts` & `components/DifficultySelector.tsx` — profil tingkat kesulitan (`easy`, `medium`, `hard`)
  - `audio.ts` — efek suara sintetis berbasis Web Audio API (tanpa mengunduh file audio eksternal)
  - `api.ts` & `storage.ts` — pemisahan tegas mode API produksi dan pratinjau lokal

## 3. Katalog Library & Framework 2D

| Library | Peran | Status untuk Rutusdev Edu | Tautan Resmi |
| --- | --- | --- | --- |
| **Canvas 2D Mandiri** | Engine utama 4 genre 2D saat ini | **Dipakai & dipertahankan** | Internal (`web/src/game-studio/`) |
| **Phaser** | Framework game 2D lengkap (scene, kamera, animasi, input sentuh, fisika, audio) | **Referensi desain** (perbaikan arsitektur scene/kamera/efek; kandidat hanya jika membuat genre 2D baru berskala besar) | [Learn](https://phaser.io/learn) · [Examples](https://phaser.io/examples) · [Docs](https://phaser.io/oss/docs) |
| **PixiJS** | Mesin rendering 2D WebGL untuk sprite, partikel, dan efek visual | **Referensi efek visual** (jangan dipasang jika Canvas 2D masih mencukupi) | [Website](https://pixijs.com/) · [Examples](https://pixijs.com/examples) |
| **Matter.js** | Library fisika 2D (gravitasi, tabrakan kompleks, benda jatuh) | **Opsional** (hanya jika ada game baru berbasis fisika benda nyata) | [Website](https://brm.io/matter-js/) |

## 4. Katalog Library & Framework 3D

| Library | Peran | Status untuk Rutusdev Edu | Tautan Resmi |
| --- | --- | --- | --- |
| **Three.js** | Rendering WebGL, GLB/GLTF, kamera, pencahayaan, material, animasi | **Dipakai aktif** (`mystery-island-3d`) | [Website](https://threejs.org/) · [Examples](https://threejs.org/examples/) · [Docs](https://threejs.org/docs/) |
| **Babylon.js** | Engine 3D lengkap dengan GUI & integrasi fisika bawaan | **Referensi pembanding** (relevan hanya jika kelak membuat game 3D sangat kompleks) | [Website](https://www.babylonjs.com/) · [Playground](https://playground.babylonjs.com/) · [Docs](https://doc.babylonjs.com/) |
| **PlayCanvas** | Engine 3D dengan editor visual berbasis browser | **Referensi workflow level editor** (perlu pertimbangan ketergantungan layanan cloud) | [Website](https://playcanvas.com/) · [Docs](https://developer.playcanvas.com/) |

Catatan teknis: Phaser ditujukan untuk 2D dan bukan pengganti engine 3D penuh seperti Three.js atau Babylon.js.

## 5. Library Pendukung (Pasang Hanya Jika Dibutuhkan)

| Kebutuhan | Library | Kebijakan Rutusdev Edu |
| --- | --- | --- |
| Fisika 3D (gravitasi, collision, rigid body) | **Rapier** | Tunda sampai ada game 3D yang benar-benar membutuhkan rigid body; saat ini kolisi sederhana cukup dihitung di kode |
| Transisi & animasi UI kompleks | **GSAP** | Utamakan CSS transition/keyframe bawaan; pertimbangkan hanya bila animasi timeline rumit |
| Audio musik & SFX multi-kanal | **Howler.js** | Belum perlu selama `audio.ts` (Web Audio API sintetis) mencukupi dan menjaga beban unduhan nol |
| Pemuatan model 3D `.glb` / `.gltf` | **GLTFLoader** (`three/examples/jsm`) | Tersedia dari paket `three` yang sudah terpasang; gunakan saat mulai menyimpan model di R2 |
| Peta tilemap level 2D | **Tiled** | Alat ekspor JSON eksternal (tanpa menambah runtime dependency) jika merancang level 2D modular |
| Animasi karakter 2D berbasis tulang | **Spine** | Tidak diperlukan untuk skala saat ini; karakter memakai `characterRenderer.ts` prosedural |

## 6. Perpustakaan Aset Visual, Audio & Standar Lisensi

| Sumber | Kegunaan Utama | Catatan |
| --- | --- | --- |
| [Kenney](https://kenney.nl/assets) | Karakter, UI, ikon, lingkungan 2D & 3D | Konsisten, ringan, mayoritas CC0 (tetap cek tiap paket) |
| [itch.io Game Assets](https://itch.io/game-assets) | Tileset, sprite, UI, musik, paket tema | Campuran gratis/berbayar — wajib baca lisensi tiap kreator |
| [Poly Haven](https://polyhaven.com/) | Model 3D, tekstur PBR, HDRI lingkungan | Cocok untuk aset 3D berkualitas; kompres ukuran sebelum dipakai di web |
| [OpenGameArt](https://opengameart.org/) | Sprite, SFX, musik, tekstur, model | Beragam lisensi (CC0, CC-BY, GPL) — hati-hati syarat atribusi & copyleft |

### Daftar Periksa Lisensi Sebelum Aset Masuk Repo / R2
1. **Periksa izin penggunaan komersial** (karena Game Studio mendukung paket Solo & Class berbayar).
2. **Catat atribusi wajib** (CC-BY) di halaman kredit atau catatan dokumentasi bila diperlukan.
3. **Hindari lisensi GPL/NC (Non-Commercial)** untuk aset yang dibundel ke produk komersial.
4. **Simpan aset besar di Cloudflare R2**, bukan di dalam bundle JS Vite, dan optimalkan ukuran:
   - Sprite/tekstur 2D: format WebP/PNG terkompresi, resolusi secukupnya untuk layar ponsel.
   - Model 3D: format `.glb` terkompresi, target polycount rendah untuk smartphone kelas menengah.
   - Audio (jika suatu saat dipakai): format ringan (MP3/OGG pendek) dan dimuat *lazy*.
5. **Verifikasi izin distribusi ulang**: pastikan tidak ada aset bermerek dagang atau rip dari game komersial.

## 7. Referensi Desain & Mekanik per Genre

Gunakan referensi untuk mempelajari **rasa bermain (*game feel*), kejelasan visual, dan alur misi** — bukan menyalin aset atau tampilan.

| Genre di Game Studio | Referensi Utama | Elemen yang Dipelajari |
| --- | --- | --- |
| **Platform Adventure** (`platform`) | *Super Mario Bros. Wonder* | Respons lompatan (coyote time, jump buffer), pembacaan siluet rintangan, collectible yang memandu arah, perubahan dunia saat misi selesai |
| **Mystery Escape** (`mystery-escape`) | *Monument Valley* | Petunjuk visual di lingkungan, objek interaktif yang jelas, teka-teki bertahap, penceritaan ruang yang tenang & fokus |
| **Quiz Racing** (`quiz-racing`) | *Fall Guys* | Ritme checkpoint, umpan balik progres yang langsung terlihat, animasi kemenangan ceria, nuansa kompetisi kelas yang ramah |
| **3D Educational Adventure** (`mystery-island-3d`) | *Alba: A Wildlife Adventure* | Eksplorasi dunia kecil yang hangat, objek temuan yang memicu rasa ingin tahu, misi terarah, suasana cerah yang ringan dirender |
| **Sort & Match** (`sort-match`) | Pola interaksi kartu ponsel modern | Pengelompokan satu tangan, umpan balik warna & getar seketika, indikator progres dan streak tanpa membingungkan |

## 8. Standar Visual, Kontrol Smartphone & Performa

1. **Kontrol ganda terpadu (`controls.ts` + `ControlModeSwitch.tsx`)**:
   - Semua game 2D mendukung mode **Tombol** dan **Sentuh Jentik** yang tersimpan bersama di `localStorage` (`rutusdev.game-studio.prefs.v1`).
   - Penggantian mode dapat dilakukan sekali ketuk dari HUD maupun menu jeda, lengkap dengan opsi **Getar Sentuh** dan ukuran tombol.
2. **Aksesibilitas layar kecil**:
   - Wajib rapi di lebar **320 px** ke atas tanpa teks terpotong (`min-w-0`, `truncate`, `flex-wrap`).
   - Target sentuh minimum **44×44 px** dan patuhi `safe-area-inset-*` (`gs-safe-top`, `gs-safe-bottom`).
   - Kontras teks minimal **4,5:1** untuk teks biasa.
   - Semua label ke pengguna akhir memakai istilah **murid**, bukan "siswa" atau "peserta didik".
3. **Kedalaman visual tanpa monolitik**:
   - Lapis latar (langit/cahaya/pola halus), lapisan tengah (bukit/dinding/pepohonan dengan paralaks atau bayangan), dan lapisan aksi (platform/jalur/kartu) agar kontras objek interaktif jelas.
   - Hindari penggunaan `backdrop-blur` berat di atas kanvas WebGL (`MysteryIsland3D.tsx`) demi kelancaran FPS ponsel.
4. **Efisiensi runtime 3D**:
   - Sediakan opsi kualitas (`ringan` / `seimbang`) pada `GameConfig.islandQuality`.
   - Batasi pixel ratio (`devicePixelRatio`), bersihkan geometry/material/texture saat komponen di-*unmount*, dan hindari membuat objek `BufferGeometry` baru tiap frame.
5. **Kejujuran aturan belajar**:
   - Pisahkan status **sudah dicoba** dan **berhasil dipecahkan**. Jawaban salah tetap menampilkan penjelasan dan memberi kesempatan belajar, bukan otomatis dianggap misi tuntas.

## 9. Kontrak Game Template System

Setiap template baru maupun genre baru wajib mengikuti kontrak bersama agar konten guru, laporan, dan validasi server tetap seragam:

1. **Tipe & Metadata**: daftarkan ID genre/template di `web/src/game-studio/types.ts` dan `web/src/game-studio/templates.ts`.
2. **Adaptor Konten**: sediakan pemetaan di `web/src/game-studio/contentAdapter.ts` sehingga soal/materi guru dapat dipakai ulang lintas genre.
3. **Pengaturan Sesi Bersama**: gunakan `SessionSetupModal.tsx`, `DifficultySelector.tsx`, `ControlModeSwitch.tsx`, dan `CharacterCompanion.tsx`.
4. **Validasi Server (`worker/game.ts`)**:
   - Sanitasi endpoint publik (`templates`, `solo/start`, `rooms/:code/join`) agar `correctIndex`, `categoryIndex`, dan `explanation` tidak dikirim ke klien sebelum dijawab.
   - Hitung skor, progres, dan batas maksimal di server; abaikan manipulasi skor dari klien.
5. **Pengujian Wajib**: tambahkan skenario uji di `tests/game-studio.mjs` (`npm run test:game`), lalu jalankan `npm run typecheck` dan `npx vite build web`.
6. **Kode Bersih**: patuhi `docs/ATURAN-AI.md` poin 17 (tanpa komentar di dalam file kode; taruh penjelasan teknis di folder `docs/`).

## 10. Prioritas Implementasi

| Prioritas | Fokus | Status Saat Ini |
| --- | --- | --- |
| 1 | Sempurnakan engine 2D & kontrol smartphone (Tombol + Sentuh Jentik di seluruh game 2D, animasi karakter bersama) | Selesai diterapkan di 4 genre 2D |
| 2 | Matangkan sistem aset, animasi, dan **Game Template System** (standar tema, struktur misi berjenjang, aset ringan opsional dari R2) | Pondasi aktif; lanjutkan pengayaan template & alur cerita misi |
| 3 | Kembangkan prototipe 3D dengan **Three.js** (`mystery-island-3d`) | Aktif; lanjutkan optimalisasi aset & pengalaman misi |
| 4 | Uji performa nyata di smartphone kelas menengah (FPS, memori, sentuhan 320 px, kualitas `ringan` vs `seimbang`) | Siap dijadwalkan untuk iterasi berikutnya |
| 5 | Integrasikan penuh katalog 2D & 3D, laporan, serta alur pembuatan guru di Game Studio | Katalog 5 genre aktif; lanjutkan penyelarasan dokumentasi & paket |
