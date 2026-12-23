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
- **Tiga lintasan** (`track/tema.ts`): Nusantara Greenway, Kota Neon (`track/kotaNeon.ts`, kota malam), dan Rimba Candi (`track/rimbaCandi.ts`, hutan, candi, stupa). Semuanya terbuka untuk semua murid. Pilihan disimpan di `rutusdev.game-studio.kart-lintasan.v1`; id yang tidak dikenal kembali ke Greenway.
- Satu tema berisi lintasan, warna jalan, tepi, tanah, air, jembatan, dan pemandangan. Untuk menambah lintasan: buat berkas data baru, daftarkan di `DAFTAR_LINTASAN`, lalu jalankan `npm run test:kart`.
- Rintangan bergerak memakai id `log-village-1` di semua lintasan karena uji dan mesin balap mengenalinya lewat id itu.
- Pagar jembatan digambar di sepanjang kedua sisi jalan. Sebelumnya garis pagar menyusut menjadi satu titik.
- Proyeksi isometrik diagonal (`core/isoProjection.ts`). Fisika memakai koordinat dunia 2D, layar hanya hasil proyeksi.

### Rival, item, peringkat
- `ai/RivalController.ts`: tiga rival (Speedster, Drifter, Tactician) mengikuti garis balap dengan lookahead, mengatur kecepatan menurut tikungan, drift, turbo, menyalip dengan memilih sisi bebas, memakai item. AI hanya melihat kart di sekitarnya (posisi dan kecepatan), bukan masukan pemain. Ada jeda reaksi, derau kemudi, dan kesalahan acak menurut tingkat (Mudah, Sedang, Sulit). Rubber banding dibatasi plus minus 5 persen.
- `kart/kartCollision.ts`: tabrakan antar kart menjaga momentum, kart berat mendorong kart ringan.
- `items/ItemSystem.ts`: empat item. Energy Shield menahan satu gangguan, Turbo Orb boost 1,3 dtk, Sticky Trap dipasang di belakang (aktif 0,5 dtk, hilang setelah mengenai kart), Recovery Star memulihkan hambatan dan menambah energi turbo. Peluang item menyesuaikan peringkat, kotak muncul lagi setelah 6 dtk, cooldown pakai 0,8 dtk. Visual item original (kubus kaca, gelembung perisai, genangan hijau).

### Knowledge Racing
- Satu mode: Knowledge Racing (3 gerbang soal per putaran, 9 soal per balapan). Gerbang dipicu oleh jarak tempuh, jadi soal edukasi tidak bisa dilewati. Free Racing (tanpa soal) sudah dihapus.
- Mesin balap tidak tahu isi soal. Saat melewati gerbang, scene membekukan seluruh simulasi (waktu balap berhenti) dan mengirim event `learning:challenge`. React menampilkan `KnowledgePanel`, lalu memanggil `resolveChallenge`.
- Jawaban memakai kontrak yang sama dengan Quiz Racing: `onSubmitAnswer` bila ada (validasi server), kalau tidak dinilai lokal. `recordQuestionAttempt` dan `awardXpOnce` (kunci `s:kart-gate:<gameId>:<soal>` dan `s:kart-finish:<gameId>`) memastikan XP tidak dobel. Tidak ada sistem XP baru. Nilai XP dan alur bantuan belajar mengikuti `docs/ATURAN-BELAJAR.md`.
- Benar: energi turbo plus boost. Salah: `RecoveryChallengePanel` yang sudah ada (kecuali mode latihan), berhasil pulih memberi boost pemulihan, gagal atau dilewati memperlambat 1,2 dtk.
- `onProgress` dipanggil setiap jawaban dan `onComplete` sekali saat finis, dengan `EngineSnapshot` lewat `learning/ProgressAdapter.ts`.
- Tanpa prop `game`, prototipe memakai 6 soal contoh umum (`learning/sampleMissions.ts`).

## Katalog dan paket akses (fase 7)

- Genre `kart-racing` terdaftar di `types.ts`, `templates.ts`, `access.ts`, `contentAdapter.ts`, `campaign.ts`, `materiMarkdown.ts` (prompt AI), `difficulty.ts`, `GenreArt.tsx`, dan `worker/game.ts`.
- Paket: PRO, Game Solo, dan Game Class (`ALL_GENRES`). Kart Racing termasuk game 3D, jadi tidak tersedia di Free. PRO Terbatas tidak mendapat Kart Racing (`GENRES_2D` tidak berubah).
- Migrasi D1 `0041_game_studio_kart` (lihat `docs/migrasi/0041_game_studio_kart.md`) menambahkan genre ke batas paket dan daftar genre aktif yang tersimpan di D1. Tanpa migrasi, nilai lama di D1 menolak Kart Racing.
- Bila `edu_game_settings.enabled_genres` tidak memuat `kart-racing`, katalog menandainya nonaktif.

## Garasi

- `learning/Garasi.ts` dan `ui/GarasiPanel.tsx`: lampu kolong, jejak drift, dan bendera, 16 barang yang terbuka menurut tingkat XP belajar 1 sampai 8.
- Hanya hiasan. Tidak ada barang yang mengubah laju, kemudi, energi, atau XP, jadi murid baru tidak dirugikan.
- Pilihan disimpan di perangkat (`rutusdev.game-studio.kart-garasi.v1`). Barang yang belum terbuka selalu dikembalikan ke bawaan saat dibaca. Tidak ada data ke server.

## Turnamen kelas

- **Klasemen antar ronde** (`DasborTurnamen.tsx`, `susunTurnamen` di `laporan.ts`): guru memilih sampai 6 ruang Kart Racing sebagai ronde. Poin 10, 8, 6, 5, 4, 3, 2, 1. Nilai sama berbagi peringkat. Hanya murid yang selesai yang dihitung, dan murid dicocokkan dari nama panggilan. Hasil bisa diunduh ke Excel. Laporan ruang dibaca satu per satu hanya saat guru menekan "Tampilkan klasemen".

- Memakai alur ruang kelas yang sudah ada: kode ruang, nama panggilan, guru menekan mulai, papan skor berdasarkan skor. Tidak ada WebSocket dan tidak ada sinkronisasi posisi: tiap murid membalap di perangkatnya sendiri.
- Di mode server (ruang kelas, solo berbayar, tautan), Kart Racing memaksa mode Knowledge Racing dan jawaban dinilai server lewat `onSubmitAnswer`. Soal yang sama tidak dihitung dua kali di sisi murid (server sudah menolak hitung ganda).
- Bonus podium dinilai server: kiriman `{ type: 'race', place }` dari klien. Peringkat 1, 2, 3 mendapat 60, 40, 20 poin. Syarat: genre `kart-racing`, `place` bilangan bulat 1 sampai 3, waktu sejak sesi dimulai minimal 70 detik, dan hanya sekali per sesi (ditandai kolom `stars_collected`, tanpa kolom baru). Skor maksimum game Kart Racing bertambah 60.
- Batasan jujur: peringkat balapan dihitung di perangkat murid, jadi murid yang memanipulasi klien bisa mengaku juara 1 dan mendapat paling banyak 60 poin tambahan. Jawaban soal tetap tidak bisa dipalsukan. Bonus ini kecil dan dibatasi waktu minimum; validasi penuh membutuhkan simulasi di server dan tidak dikerjakan.
- Beban server: tidak ada polling, cron, atau tabel baru. Tambahan hanya satu kiriman `race` per murid per balapan.
- Murid menutup layar penuh: `holdPause` menjeda balapan.

## Pembalap, sprite, dan kontrol (menggantikan implementasi Kenney)

- **Karakter:** paket "Shared Character Pack 03" di `aset-sumber/karakter-kart-03/`, dimodelkan 3D lewat kode milik proyek tanpa gambar lama atau aset pihak ketiga. Empat pembalap: RUTU (laki-laki, kart biru, Balanced), ARKA (laki-laki, kart merah, Heavy), KIRA (perempuan, kart merah muda, Speed), DINA (perempuan, kart kuning, Balanced). Pilihan pembalap disimpan sebagai `karakter` di profil bersama sehingga semua game memakai karakter yang sama; tiga rival adalah karakter lainnya. Paket 01 dan 02 tetap disimpan sebagai arsip.
- **Sprite:** `render.py` membuat gambar, lalu `node scripts/olah-karakter-kart.mjs` mengemasnya: sheet 16 arah (4x4, bingkai 192 px), atlas putaran ban, atlas wajah, kepala enam ekspresi, potret, dan bayangan. Pengemas gagal bila ada gambar yang menyentuh tepi bingkai (terpotong) atau total melebihi 900 KB. Manifes lisensi dan `docs/LISENSI-ASET.md` dibuat oleh skrip yang sama.
- **Pemilihan frame:** `spriteFrame(heading)` memproyeksikan arah hadap ke arah layar isometrik lalu membulatkannya ke 16 arah (0 kanan, 4 depan, 8 kiri, 12 belakang). Titik pijak kart ada di piksel (96, 142) pada setiap bingkai.
- **Ban berputar:** `roda.webp` berisi tiga fase putaran tambahan untuk 16 arah, dipakai bersama oleh semua kart karena bentuk rodanya sama. `RaceScene` menumpuknya tepat di atas sprite. Laju putar mengikuti kecepatan dan arah maju atau mundur (`rodaLaju`), dibatasi 22 langkah per detik supaya mata tidak melihat ban seolah diam atau mundur. Ban diam saat kart berhenti, melayang, atau mode kurangi gerak.
- **Wajah saat balapan:** `<id>-muka.webp` berisi lima wajah untuk sembilan arah yang memperlihatkan wajah. `mukaFrame(arah, emosi)` memilihnya: gembira dan antusias = senang, semangat, fokus dan tegang = fokus, terkejut = kaget, kecewa = sedih. Papan balapan dan hasil akhir memakai `KepalaEkspresi`.
- **Ketajaman:** kanvas Phaser digambar pada resolusi perangkat (maks. 2x) lalu diperkecil lewat CSS (`core/Game.ts`); zoom kamera dihitung dalam piksel CSS dikali DPR. Sebelumnya kanvas selalu 1x sehingga sprite buram di tablet.
- **Kontrol (mudah di ponsel):** gas otomatis. Pemain cukup membelok. Tiga mode yang sama dengan game lain (`useControlPrefs`): Tombol (panah kiri/kanan 88 px, 76 px di layar di bawah 380 px), Joystick melayang (tarik ke atas untuk Turbo), dan Jentik (geser ke atas untuk Turbo). Di kanan bawah: REM, ITEM, TURBO, DRIFT. Keyboard: panah kiri/kanan atau A/D belok, panah bawah atau S rem, panah atas, W, atau Shift turbo, Spasi drift, E item.
- **Bantuan kemudi:** `controls/bantuKemudi.ts`, fungsi murni yang diuji lewat simulasi balapan. Saat pemain tidak membelok, kart mengikuti titik jalan di depannya. Sebelum tikungan tajam gas mengendur dan kart mengerem halus sesuai kelengkungan jalan (`lajuTikungan`). Belokan pemain tetap berlaku, tetapi dikurangi bila kart sudah terlalu miring terhadap jalan atau hampir menyentuh tepi. Bantuan mati saat drift dan melayang, dan jalur pintas tetap bisa dimasuki.
- **Rival:** memakai batas laju tikungan yang sama (`lajuTikungan`), sehingga tidak lagi membentur dinding di tikungan tajam. Tanpa menyetir sama sekali, pemain tidak menang di tingkat Sedang dan Sulit.
- **Suara:** sintetis lewat `audio.ts` (tanpa berkas): mesin mengikuti kecepatan, hitung mundur dan GO, turbo, lompat, tingkat drift, item, perisai, tabrakan, putaran baru, jawaban benar atau salah, finis. Tombol bisu di pojok kanan atas (tersimpan di peramban).
- **Lintasan Nusantara Greenway (paket 01 sampai 04):** tema hijau-tosca, lahan sawah, gubuk, kolam, air terjun, jembatan dan sungai, rintangan batang kayu dan batu (memperlambat sebentar, selalu ada celah aman), serta ambience dinamis (daun, kilau air, kunang-kunang; mati pada kurangi gerakan dan saat jeda). Kode di `track/NusantaraEnvironment.ts`, `track/greenValley.ts`, `RaceScene`; uji `npm run test:nusantara` dan `test:nusantara:dynamic`; dokumen `docs/NUSANTARA-GREENWAY*.md`.
- **Paket Greenway 05 sampai 09:** bahaya interaktif, event dinamis, interaksi lintasan, embusan angin, dan progres balapan (medali, XP karier, gelar, rekor lokal di `localStorage`, tanpa server; `learning/RaceProgression.ts`). Dokumen di `docs/NUSANTARA-GREENWAY-*-05..09.md`; uji `npm run test:nusantara:hazards|events|interactions|gusts|progression`. Paket 09 sudah mencakup 05 sampai 08.
- **Lingkungan Nusantara (render ulang):** pohon cemara diganti sawah bertingkat sejajar jalan, bercak rumput, palem, pisang, semak berbunga, rumpun bambu, rumah panggung, candi, dan gapura merah-putih di garis start (`drawNusantaraGround`, `buildNusantaraProps`, `drawNusantaraProps` di `track/NusantaraEnvironment.ts`). Dekorasi statis memakai layer `decorGfx` sendiri; sebelumnya digambar di `propGfx` yang di-`clear()` tiap frame sehingga landmark paket 01 sampai 09 tidak pernah tampil. Zip Greenway hanya berisi kode prosedural (tanpa gambar atau berkas lintasan) dan geometri lintasannya tidak berubah.
- **Stage 10-13: berkendara halus.**
  - **Cara berkendara:** gas otomatis untuk semua pembalap; tidak ada tombol GAS dan tidak ada pilihan cara berkendara.
  - **Kemudi halus:** `RaceScene.smoothSteer` menghaluskan masukan (naik 11/detik, kembali 16/detik) sehingga arah berubah bertahap, bukan mengikuti posisi jari secara instan. Fisika `kartPhysics` tidak diubah.
  - **Transisi arah:** 16 arah (22,5 derajat per bingkai) menggantikan 8 arah, sehingga pergantian gambar saat berbelok lebih halus.
  - **Rasa berkendara:** badan kart miring mengikuti belokan dan drift (dihaluskan, mati pada kurangi gerakan), pantulan suspensi kecil yang lebih kuat di tanah liat dan saat ngebut, bayangan dinamis (mengecil dan memudar saat melayang), kamera dan zoom lebih lembut.
  - **Belum:** roda depan yang ikut membelok dan animasi tabrakan khusus.
- Lisensi: `scripts/lib-lisensi.mjs` tetap menolak GPL, CC-BY-SA, dan NC untuk aset pihak ketiga baru. Halaman Kredit: `/tools/game-studio/?kredit=1`. `npm run test:aset` memeriksa manifes, SHA-256, dan anggaran ukuran.

## Belum dibuat

- Animasi badan khusus (drift, turbo, lompat, tabrakan) untuk karakter; item dan jebakan masih digambar geometris.
- Pengujian di perangkat Android, tablet, dan PWA nyata.

## Pengujian

- `tests/kart-lintasan.mjs` (ikut `test:kart`): bentuk ketiga lintasan, jarak gerbang, ramp, rintangan, pemandangan tidak menutup jalan, balapan simulasi sampai finis, dan garasi.
- `npm run test:kart`: fisika, lintasan, putaran, lompat, shortcut, respawn (39), rival, tabrakan, item (28), gerbang pengetahuan, antrean soal, snapshot (16).
- Uji browser (Playwright) memakai kait `window.__kartScene` yang hanya ada saat mode pengembangan.

## Kamera look-ahead, transisi drift, potret hasil

- Kamera memadukan arah gerak kart dengan titik di lintasan depan (`track.pointAt(s + speed*0.5)`, bobot 30%) sehingga tikungan terlihat lebih dulu. Nonaktif pada mode kurangi gerak.
- Drift dimasuki bertahap (`driftCharge/0.3`), dan counter-steer melawan arah drift meluruskan kart lebih cepat.
- Layar hasil menampilkan kepala karakter dengan wajah senang (separuh atas) atau sedih.
- Hitung mundur memakai waktu nyata (batas 0,5 detik per frame) sehingga tidak tertahan saat FPS rendah.

## Cache aset kart
Aset di `/assets/kart/` dilayani dengan `Cache-Control: immutable` dan service worker `/akun/sw.js` menyajikan `/assets/` dari cache. Semua URL aset kart dibuat lewat `asetKart()` di `web/src/game-studio/karakterBersama.ts` yang menambah `?v=<ASET_KART_VERSI>`. Saat ini `ASET_KART_VERSI = '5'`. Naikkan setiap kali sprite, roda, bayangan, atau potret diolah ulang, agar perangkat murid tidak memakai gambar lama.

## Bayangan kart
Pusat bayangan di `bayangan.webp` ada di baris 160 dari frame 192 px, jadi titik tumpunya `setOrigin(0.5, 160/192)` dan diletakkan tepat di titik pijak kart. Saat melompat dari ramp, bayangan tetap di tanah dan mengecil.

## Lapisan statis berpotongan (kinerja)

Tanah, jalan, dan dekorasi yang tidak bergerak tidak lagi berupa satu `Graphics` besar yang ditessellasi ulang Phaser setiap frame. `track/lapisanStatis.ts` merekam perintah gambar dari `drawTrack` ke potongan 512 px layar-dunia, lalu memanggang potongan di sekitar kamera ke `DynamicTexture` kecil (resolusi = zoom kamera, 0,5-1,25), satu potongan pra-panggang per frame di depan kamera, dan melepas potongan lama ke kolam tekstur (aktif + 6). Ukuran di mesin uji (build produksi, 844x390 @2x): kerja JS per frame median 5,5 ms menjadi 1,3 ms, p95 9,5 ms menjadi 3,6 ms. Tampilan sama; tiap tekstur diisi warna latar dulu sehingga tepi potongan tidak terlihat.
