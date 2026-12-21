# Rutusdev Kart Racing

Game baru yang berdiri sendiri di samping Quiz Racing Classic. Engine, fisika, render, dan aset terpisah. Quiz Racing tidak diubah.

## Fase 0: hasil audit

| Area | Temuan |
| --- | --- |
| Registry genre | `types.ts` (`GameGenre`), `templates.ts`, `access.ts` (`ALL_GENRES`, `FREE_GENRES`), `contentAdapter.ts`, `App.tsx` (render per `activeGenre`), `StudentLinkView.tsx` |
| Kontrak game | `QuizRacingGame` menerima `game, playerName, mode, roomCode, difficulty, initialProgress, onSubmitAnswer, onProgress, onComplete, onExit, holdPause` |
| XP dan mastery | `masteryEngine.ts` (`awardXpOnce`, `XP_RULES`), `RecoveryChallengePanel.tsx` |
| Nilai ke server | `kirimNilai.ts`, handler `handleSubmitAnswer`, `handleProgress`, `handleComplete` di `App.tsx` |
| Build | Vite, React 18. Phaser dimuat lewat `import()` sehingga hanya terunduh saat Kart Racing dibuka. Bundel offline Free (`pemain.js`) tidak memuat Phaser |
| Database | Tidak ada perubahan D1 pada fase ini |

Keputusan: prototipe diluncurkan lewat `?kart=prototipe` di halaman Game Studio. Pendaftaran genre baru ke katalog, editor, dan paket akses dikerjakan di fase 7 supaya Quiz Racing tidak berisiko.

## Dependensi baru

`phaser` 4.3.0 (versi dikunci, tanpa tanda `^`). Dipilih sesuai spesifikasi produk. Hanya dimuat lazy.

## Yang ada sekarang

### Fisika dan kontrol
- Fisika kart kustom (`kart/kartPhysics.ts`): langkah waktu tetap 1/60 dtk dengan interpolasi render, akselerasi bertahap, rem dan mundur terbatas, kemudi tergantung kecepatan dengan momentum, cengkeraman lateral, tabrakan dinding dengan pantulan dan kehilangan kecepatan menurut bobot.
- Drift tiga tingkat, energi tersimpan, turbo menghabiskan energi (tidak bisa ditekan berulang tanpa energi), kombo drift.
- Lompatan: ramp menerbangkan kart yang cukup cepat. Di udara tidak ada cengkeraman, kemudi dikali `airControl` kelas kart, tabrakan antar kart diabaikan.
- Tanah: area shortcut memperlambat kart sampai 62 persen kecepatan maksimum kecuali sedang turbo.
- Respawn otomatis: kart yang macet lebih dari 2,5 detik atau menghadap arah salah dikembalikan ke tengah lintasan menghadap arah balap, berkedip 1,2 detik.
- Kontrol: joystick analog melayang, GAS, REM, DRIFT, TURBO, ITEM dengan multitouch. Semua input dilepas saat `pointerup`, `pointercancel`, `lostpointercapture`, `blur`, `visibilitychange`, dan `orientationchange`. Keyboard: panah atau WASD, Spasi drift, Shift turbo, E atau F item.

### Lintasan
- `track/trackPath.ts`: garis tengah spline tertutup, batas, 4 checkpoint berurutan, 3 putaran. Checkpoint tidak bisa dilompati dan balik arah tidak dihitung.
- `track/greenValley.ts`: 2 ramp, 1 shortcut tanah di sisi dalam tikungan (hemat sekitar 12 persen jarak, hanya menguntungkan bila memakai turbo), 15 kotak item, 3 gerbang pengetahuan per putaran.
- Proyeksi isometrik diagonal (`core/isoProjection.ts`). Fisika memakai koordinat dunia 2D, layar hanya hasil proyeksi.

### Rival, item, peringkat
- `ai/RivalController.ts`: tiga rival (Speedster, Drifter, Tactician) mengikuti garis balap dengan lookahead, mengatur kecepatan menurut tikungan, drift, turbo, menyalip dengan memilih sisi bebas, memakai item. AI hanya melihat kart di sekitarnya (posisi dan kecepatan), bukan masukan pemain. Ada jeda reaksi, derau kemudi, dan kesalahan acak menurut tingkat (Mudah, Sedang, Sulit). Rubber banding dibatasi plus minus 5 persen.
- `kart/kartCollision.ts`: tabrakan antar kart menjaga momentum, kart berat mendorong kart ringan.
- `items/ItemSystem.ts`: empat item. Energy Shield menahan satu gangguan, Turbo Orb boost 1,3 dtk, Sticky Trap dipasang di belakang (aktif 0,5 dtk, hilang setelah mengenai kart), Recovery Star memulihkan hambatan dan menambah energi turbo. Peluang item menyesuaikan peringkat, kotak muncul lagi setelah 6 dtk, cooldown pakai 0,8 dtk. Visual item original (kubus kaca, gelembung perisai, genangan hijau).

### Knowledge Racing
- Dua mode: Free Racing (tanpa soal) dan Knowledge Racing (3 gerbang per putaran, 9 soal per balapan).
- Mesin balap tidak tahu isi soal. Saat melewati gerbang, scene membekukan seluruh simulasi (waktu balap berhenti) dan mengirim event `learning:challenge`. React menampilkan `KnowledgePanel`, lalu memanggil `resolveChallenge`.
- Jawaban memakai kontrak yang sama dengan Quiz Racing: `onSubmitAnswer` bila ada (validasi server), kalau tidak dinilai lokal. `recordQuestionAttempt` dan `awardXpOnce` (kunci `s:kart-gate:<gameId>:<soal>` dan `s:kart-finish:<gameId>`) memastikan XP tidak dobel. Tidak ada sistem XP baru.
- Benar: energi turbo plus boost. Salah: `RecoveryChallengePanel` yang sudah ada (kecuali mode latihan), berhasil pulih memberi boost pemulihan, gagal atau dilewati memperlambat 1,2 dtk.
- `onProgress` dipanggil setiap jawaban dan `onComplete` sekali saat finis, dengan `EngineSnapshot` lewat `learning/ProgressAdapter.ts`.
- Tanpa prop `game`, prototipe memakai 6 soal contoh umum (`learning/sampleMissions.ts`).

## Katalog dan paket akses (fase 7)

- Genre `kart-racing` terdaftar di `types.ts`, `templates.ts`, `access.ts`, `contentAdapter.ts`, `campaign.ts`, `materiMarkdown.ts` (prompt AI), `difficulty.ts`, `GenreArt.tsx`, dan `worker/game.ts`.
- Paket: PRO, Game Solo, dan Game Class (`ALL_GENRES`). Kart Racing termasuk game 3D, jadi tidak tersedia di Free. PRO Terbatas tidak mendapat Kart Racing (`GENRES_2D` tidak berubah).
- Migrasi D1 `0041_game_studio_kart` (lihat `docs/migrasi/0041_game_studio_kart.md`) menambahkan genre ke batas paket dan daftar genre aktif yang tersimpan di D1. Tanpa migrasi, nilai lama di D1 menolak Kart Racing.
- Bila `edu_game_settings.enabled_genres` tidak memuat `kart-racing`, katalog menandainya nonaktif.

## Turnamen kelas

- Memakai alur ruang kelas yang sudah ada: kode ruang, nama panggilan, guru menekan mulai, papan skor berdasarkan skor. Tidak ada WebSocket dan tidak ada sinkronisasi posisi: tiap murid membalap di perangkatnya sendiri.
- Di mode server (ruang kelas, solo berbayar, tautan), Kart Racing memaksa mode Knowledge Racing dan jawaban dinilai server lewat `onSubmitAnswer`. Soal yang sama tidak dihitung dua kali di sisi murid (server sudah menolak hitung ganda).
- Bonus podium dinilai server: kiriman `{ type: 'race', place }` dari klien. Peringkat 1, 2, 3 mendapat 60, 40, 20 poin. Syarat: genre `kart-racing`, `place` bilangan bulat 1 sampai 3, waktu sejak sesi dimulai minimal 70 detik, dan hanya sekali per sesi (ditandai kolom `stars_collected`, tanpa kolom baru). Skor maksimum game Kart Racing bertambah 60.
- Batasan jujur: peringkat balapan dihitung di perangkat murid, jadi murid yang memanipulasi klien bisa mengaku juara 1 dan mendapat paling banyak 60 poin tambahan. Jawaban soal tetap tidak bisa dipalsukan. Bonus ini kecil dan dibatasi waktu minimum; validasi penuh membutuhkan simulasi di server dan tidak dikerjakan.
- Beban server: tidak ada polling, cron, atau tabel baru. Tambahan hanya satu kiriman `race` per murid per balapan.
- Murid menutup layar penuh: `holdPause` menjeda balapan.

## Pembalap, sprite, dan kontrol (menggantikan implementasi Kenney)

- **Karakter:** paket "Shared Character Pack 02 (RUTU, ARKA, KIRA, DINA)" di `aset-sumber/karakter-kart-02/`, dipotong dari lembar karakter milik pemilik proyek. Empat pembalap: RUTU (laki-laki, kart biru, Balanced), ARKA (laki-laki, kart merah, Heavy), KIRA (perempuan, kart merah muda, Speed), DINA (perempuan, kart kuning, Balanced). Pilihan pembalap disimpan sebagai `karakter` di profil bersama sehingga semua game memakai karakter yang sama; tiga rival adalah karakter lainnya. Sprite 8 arah (192 px), potret, potret kepala, atlas roda, dan lima ekspresi RUTU dibuat oleh `scripts/olah-karakter-kart.mjs`. Pemetaan di `config/karakter.ts` dan `config/roda.ts`.
- **Sprite:** `node scripts/olah-karakter-kart.mjs` mengubah 4 pose per karakter (depan, depan-3/4, samping, belakang-3/4) menjadi sheet 8 arah 4x2 frame 192 px (WebP), potret menu, dan `bayangan.webp`. Pose dicerminkan untuk arah kanan; paket tidak punya pose belakang lurus, jadi arah utara memakai belakang-3/4 (lencana huruf sudah dihapus dari semua pose). Total sekitar 366 KB (anggaran 400 KB, skrip gagal bila melebihi). Manifes lisensi dan `docs/LISENSI-ASET.md` dibuat oleh skrip yang sama.
- **Pemilihan frame:** `spriteFrame(heading)` memproyeksikan arah hadap ke arah layar isometrik lalu membulatkannya ke 8 arah (0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE). Diuji di `tests/kart-racing.mjs`.
- **Ketajaman:** kanvas Phaser digambar pada resolusi perangkat (maks. 2x) lalu diperkecil lewat CSS (`core/Game.ts`); zoom kamera dihitung dalam piksel CSS dikali DPR. Sebelumnya kanvas selalu 1x sehingga sprite buram di tablet.
- **Kontrol (mudah di ponsel):** gas otomatis, pemain hanya menyetir. Tiga mode yang sama dengan game lain (`useControlPrefs`): Tombol (panah kiri/kanan besar 88 px), Joystick melayang (sentuh di mana saja, tarik ke atas untuk Turbo), dan Jentik (geser kiri/kanan berbelok, lepas jari untuk lurus, geser ke atas untuk Turbo). Di kanan bawah: REM, TURBO, ITEM, DRIFT. Mode dipilih di menu awal atau lewat tombol di pojok kanan atas. Keyboard: panah atau A/D, S rem, Spasi drift, Shift turbo, E item.
- **Bantuan jalur:** `InputState.assist` (0,6): bila pemain tidak menyetir, kart pelan-pelan disejajarkan dengan arah jalan dan ditarik ke tengah (`RaceScene.assistSteer`); menyetir penuh mengalahkan bantuan, dan bantuan mati saat drift atau melayang.
- **Suara:** sintetis lewat `audio.ts` (tanpa berkas): mesin mengikuti kecepatan, hitung mundur dan GO, turbo, lompat, tingkat drift, item, perisai, tabrakan, putaran baru, jawaban benar atau salah, finis. Tombol bisu di pojok kanan atas (tersimpan di peramban).
- **Lintasan Nusantara Greenway (paket 01 sampai 04):** tema hijau-tosca, lahan sawah, gubuk, kolam, air terjun, jembatan dan sungai, rintangan batang kayu dan batu (memperlambat sebentar, selalu ada celah aman), serta ambience dinamis (daun, kilau air, kunang-kunang; mati pada kurangi gerakan dan saat jeda). Kode di `track/NusantaraEnvironment.ts`, `track/greenValley.ts`, `RaceScene`; uji `npm run test:nusantara` dan `test:nusantara:dynamic`; dokumen `docs/NUSANTARA-GREENWAY*.md`.
- **Paket Greenway 05 sampai 09:** bahaya interaktif, event dinamis, interaksi lintasan, embusan angin, dan progres balapan (medali, XP karier, gelar, rekor lokal di `localStorage`, tanpa server; `learning/RaceProgression.ts`). Dokumen di `docs/NUSANTARA-GREENWAY-*-05..09.md`; uji `npm run test:nusantara:hazards|events|interactions|gusts|progression`. Paket 09 sudah mencakup 05 sampai 08.
- **Lingkungan Nusantara (render ulang):** pohon cemara diganti sawah bertingkat sejajar jalan, bercak rumput, palem, pisang, semak berbunga, rumpun bambu, rumah panggung, candi, dan gapura merah-putih di garis start (`drawNusantaraGround`, `buildNusantaraProps`, `drawNusantaraProps` di `track/NusantaraEnvironment.ts`). Dekorasi statis memakai layer `decorGfx` sendiri; sebelumnya digambar di `propGfx` yang di-`clear()` tiap frame sehingga landmark paket 01 sampai 09 tidak pernah tampil. Zip Greenway hanya berisi kode prosedural (tanpa gambar atau berkas lintasan) dan geometri lintasannya tidak berubah.
- **Stage 10-13: berkendara halus dan tiga cara berkendara.**
  - **Cara berkendara** (`InputState.drive`, disimpan di peramban, bisa diganti di menu awal dan menu jeda): **Auto Gas** (bawaan; kart melaju sendiri, pemain mengatur arah, turbo, drift, item, dan rem opsional kecil), **Manual** (tombol GAS dan REM), **Cruise** (kemudi otomatis penuh mengikuti lintasan, kecepatan dibatasi 80% sehingga tidak otomatis menang; item, turbo, drift, dan jawaban soal tetap manual, geser arah hanya menyenggol).
  - **Kemudi halus:** `RaceScene.smoothSteer` menghaluskan masukan (naik 11/detik, kembali 16/detik) sehingga arah berubah bertahap, bukan mengikuti posisi jari secara instan. Fisika `kartPhysics` tidak diubah.
  - **Transisi arah:** `spriteBlend` menampilkan frame terdekat dan frame tetangga dengan alfa 0 sampai 0,5 sehingga pergantian dari 8 arah tidak melompat.
  - **Rasa berkendara:** badan kart miring mengikuti belokan dan drift (dihaluskan, mati pada kurangi gerakan), pantulan suspensi kecil yang lebih kuat di tanah liat dan saat ngebut, bayangan dinamis (mengecil dan memudar saat melayang), kamera dan zoom lebih lembut.
  - **Belum:** roda berputar, roda depan mengarah, dan animasi tabrakan khusus tidak bisa dibuat dari sprite yang dipanggang; butuh lapisan roda terpisah dari aset sumber.
- Lisensi: `scripts/lib-lisensi.mjs` tetap menolak GPL, CC-BY-SA, dan NC untuk aset pihak ketiga baru. Halaman Kredit: `/tools/game-studio/?kredit=1`. `npm run test:aset` memeriksa manifes, SHA-256, dan anggaran ukuran.

## Belum dibuat

- Dasbor guru khusus turnamen (papan skor ruang kelas yang ada tetap dipakai).
- Pose belakang lurus dan animasi (drift, turbo, lompat, tabrakan) untuk karakter; item dan jebakan masih digambar geometris.
- Dua lintasan lain (Neon City Rush, Jungle Temple Run), Garage dan unlockable.
- Pengujian di perangkat Android, tablet, dan PWA nyata.

## Pengujian

- `npm run test:kart`: fisika, lintasan, putaran, lompat, shortcut, respawn (39), rival, tabrakan, item (28), gerbang pengetahuan, antrean soal, snapshot (16).
- Uji browser (Playwright) memakai kait `window.__kartScene` yang hanya ada saat mode pengembangan.

## Ekspresi wajah pembalap (vektor, digambar saat balapan)

Desain dasar RUTU, KIRA, dan ARKA tidak diganti. Wajah ekspresi digambar lewat kode (Phaser Graphics) di atas sprite, bukan dibakar ke gambar, jadi garisnya tajam di ukuran apa pun. 8 ekspresi: kedip, fokus, semangat, terkejut, antusias, tegang, gembira, kecewa.

- `scripts/lib-wajah.mjs` (dipanggil `olah-karakter-kart.mjs`) menghitung titik mata, mulut, dan warna kulit tiap frame 192 px (sudah memperhitungkan pencerminan) menjadi `web/public/assets/kart/<id>-wajah.json`. DINA memakai data KIRA.
- `scenes/wajahVektor.ts` (`gambarWajah`) menutup mata dan mulut asli dengan warna kulit lalu menggambar mata, alis, mulut, rona pipi, dan keringat/air mata. `RaceScene.drawFace` memasangnya mengikuti kemiringan kart. Saat santai wajah asli tampil dan berkedip berkala.
- Frame belakang (utara, barat laut, timur laut) tidak punya wajah.
- Titik mata dan mulut ada di `TITIK` pada `lib-wajah.mjs`; ubah lalu jalankan ulang skrip bila pose sumber diganti.

## Kamera look-ahead, transisi drift, potret hasil

- Kamera memadukan arah gerak kart dengan titik di lintasan depan (`track.pointAt(s + speed*0.5)`, bobot 30%) sehingga tikungan terlihat lebih dulu. Nonaktif pada mode kurangi gerak.
- Drift dimasuki bertahap (`driftCharge/0.3`), dan counter-steer melawan arah drift meluruskan kart lebih cepat.
- Layar hasil menampilkan potret karakter bernuansa gembira (separuh atas) atau kecewa.
- Belum ada: animasi roda berputar (roda masih menyatu di sprite; butuh sprite roda terpisah).

## Roda berputar mandiri

Pelek dipotong dari roda asli di sprite pose samping oleh `scripts/lib-roda.mjs` (dipanggil `scripts/olah-karakter-kart.mjs`) menjadi `web/public/assets/kart/<id>-roda.png`: 4 sel 64 px (frame 0 roda 1 dan 2, frame 4 roda 1 dan 2), resolusi 2x.

- Letak dan jari-jari elips tiap pelek (`[cx, cy, rx, ry]` dalam piksel frame 192) ada di `RODA_ANCHOR`, `config/roda.ts`. Skrip membaca tabel yang sama, jadi ubah di satu tempat lalu jalankan ulang skrip bila sprite diganti.
- RUTU memakai peleknya sendiri. ARKA, KIRA, dan DINA berpelek mangkuk polos yang tidak terlihat berputar, jadi memakai pelek berjari RUTU yang diwarnai ulang mengikuti rata-rata warna pelek aslinya (emas, ungu, emas tua).
- `RaceScene.drawWheels` menaruh tiap pelek di dalam `Container` berskala `rx/ry` sehingga putaran mengikuti perspektif elips. Kecepatan putar `RODA_PUTAR` dikali kecepatan maju di tanah; diam saat kart diam, di udara, atau mode kurangi gerak.
- Hanya pose samping (frame 0 dan 4). Ban tetap bagian dari gambar.

## Perubahan: wajah vektor dan crossfade dihapus

Wajah vektor di atas sprite terlihat tidak menyatu dengan gambar, dan crossfade dua frame arah menimbulkan bayangan ganda saat bergerak. Keduanya dihapus: sprite memakai satu frame terdekat dan wajah asli gambar. Emosi tetap tampil lewat potret HUD, ikon emote di atas kart, getar dan goyang. Hitung mundur kini memakai waktu nyata (batas 0,5 detik per frame) sehingga tidak tertahan saat FPS rendah. Berkas `*-wajah.json` masih ada di `web/public/assets/kart/` tetapi tidak lagi dimuat.

## Cache aset kart
Aset di `/assets/kart/` dilayani dengan `Cache-Control: immutable` dan service worker `/akun/sw.js` menyajikan `/assets/` dari cache. Semua URL aset kart dibuat lewat `asetKart()` di `web/src/game-studio/karakterBersama.ts` yang menambah `?v=<ASET_KART_VERSI>`. Saat ini `ASET_KART_VERSI = '3'`. Naikkan setiap kali sprite, roda, bayangan, atau potret diolah ulang, agar perangkat murid tidak memakai gambar lama.

## Bayangan kart
Isi `bayangan.webp` berada di baris 145-191 dari frame 192 px, jadi titik tumpunya `setOrigin(0.5, 168/192)` dan diletakkan di garis roda sprite (y 186, origin sprite 0.84). Saat melompat dari ramp, bayangan tetap di tanah dan mengecil.

## Lapisan statis berpotongan (kinerja)

Tanah, jalan, dan dekorasi yang tidak bergerak tidak lagi berupa satu `Graphics` besar yang ditessellasi ulang Phaser setiap frame. `track/lapisanStatis.ts` merekam perintah gambar dari `drawTrack` ke potongan 512 px layar-dunia, lalu memanggang potongan di sekitar kamera ke `DynamicTexture` kecil (resolusi = zoom kamera, 0,5-1,25), satu potongan pra-panggang per frame di depan kamera, dan melepas potongan lama ke kolam tekstur (aktif + 6). Ukuran di mesin uji (build produksi, 844x390 @2x): kerja JS per frame median 5,5 ms menjadi 1,3 ms, p95 9,5 ms menjadi 3,6 ms. Tampilan sama; tiap tekstur diisi warna latar dulu sehingga tepi potongan tidak terlihat.
