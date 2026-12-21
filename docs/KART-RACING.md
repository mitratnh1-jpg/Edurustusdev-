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
- Paket: PRO, Game Solo, dan Game Class (`ALL_GENRES`). Free tetap hanya Quiz Racing. PRO Terbatas tidak mendapat Kart Racing (`GENRES_2D` tidak berubah).
- Migrasi D1 `0041_game_studio_kart` (lihat `docs/migrasi/0041_game_studio_kart.md`) menambahkan genre ke batas paket dan daftar genre aktif yang tersimpan di D1. Tanpa migrasi, nilai lama di D1 menolak Kart Racing.
- Bila `edu_game_settings.enabled_genres` tidak memuat `kart-racing`, katalog menandainya nonaktif.

## Turnamen kelas

- Memakai alur ruang kelas yang sudah ada: kode ruang, nama panggilan, guru menekan mulai, papan skor berdasarkan skor. Tidak ada WebSocket dan tidak ada sinkronisasi posisi: tiap murid membalap di perangkatnya sendiri.
- Di mode server (ruang kelas, solo berbayar, tautan), Kart Racing memaksa mode Knowledge Racing dan jawaban dinilai server lewat `onSubmitAnswer`. Soal yang sama tidak dihitung dua kali di sisi murid (server sudah menolak hitung ganda).
- Bonus podium dinilai server: kiriman `{ type: 'race', place }` dari klien. Peringkat 1, 2, 3 mendapat 60, 40, 20 poin. Syarat: genre `kart-racing`, `place` bilangan bulat 1 sampai 3, waktu sejak sesi dimulai minimal 70 detik, dan hanya sekali per sesi (ditandai kolom `stars_collected`, tanpa kolom baru). Skor maksimum game Kart Racing bertambah 60.
- Batasan jujur: peringkat balapan dihitung di perangkat murid, jadi murid yang memanipulasi klien bisa mengaku juara 1 dan mendapat paling banyak 60 poin tambahan. Jawaban soal tetap tidak bisa dipalsukan. Bonus ini kecil dan dibatasi waktu minimum; validasi penuh membutuhkan simulasi di server dan tidak dikerjakan.
- Beban server: tidak ada polling, cron, atau tabel baru. Tambahan hanya satu kiriman `race` per murid per balapan.
- Murid menutup layar penuh: `holdPause` menjeda balapan.

## Sprite kart (Kenney Car Kit, CC0)

- Sumber: `aset-sumber/kenney-car-kit/` (model GLB, pratinjau, License.txt; zip asli tidak disimpan di repo, SHA-256-nya ada di manifes).
- `node scripts/render-kart-sprites.mjs` merender model dengan Three.js lewat Playwright (Blender tidak dipakai): 16 arah tiap 22,5 derajat, kamera ortografik elevasi 20 derajat, lampu menempel pada kamera sehingga pencahayaan sama di semua arah, latar transparan, render 256 x 256 lalu diperkecil ke 96 x 96, sheet 4 x 4 WebP. Hasil di `web/public/assets/kart/`: 3 model (kelas Speed, Balanced, Heavy) x 6 warna (merah, oranye, kuning, hijau, biru, ungu) dan `bayangan.webp` terpisah. Total sekitar 378 KB dari anggaran 400 KB; skrip gagal bila melebihi.
- Varian warna: piksel tekstur `colormap` yang berwarna ungu/biru digeser hue-nya sebelum render (satu material per model, jadi penggantian dilakukan pada teksturnya). Helm putih dan roda tidak berubah.
- Pemilihan frame: `spriteFrame(heading)` di `config/sprites.ts` memproyeksikan arah hadap dunia ke arah layar isometrik lalu membulatkannya ke 16 arah, jadi frame mengikuti arah kart yang berbelok. Diuji di `tests/kart-racing.mjs` (4 arah dunia, putaran penuh tanpa lompat, dan kart yang dibelokkan lewat fisika). Frame 0 menghadap kanan layar dan bertambah searah jarum jam.
- `RaceScene.drawSprite` memakai sprite dan bayangan terpisah; bila sheet gagal dimuat, kart geometris lama dipakai sebagai cadangan.
- Warna: pemain mengikuti `playerColor()` (Speed oranye, Balanced kuning, Heavy hijau), rival merah (Speedster, kelas Speed), ungu (Drifter, Balanced), dan biru (Tactician, Heavy).
- Lisensi: `docs/LISENSI-ASET.md` dan `web/public/assets/lisensi-aset.json` dibuat oleh skrip yang sama; skrip menolak paket selain CC0 atau CC-BY beratribusi (GPL, CC-BY-SA, dan NC ditolak di `scripts/lib-lisensi.mjs`). Halaman Kredit: `/tools/game-studio/?kredit=1` (tautan di menu Kart Racing). `npm run test:aset` memeriksa manifes, SHA-256, dan anggaran ukuran.
- Catatan: permintaan menyebut Quiz Racing; yang bergambar kart geometris adalah Kart Racing, jadi sprite dipasang di sana. Quiz Racing klasik tidak diubah.

## Belum dibuat

- Dasbor guru khusus turnamen (papan skor ruang kelas yang ada tetap dipakai).
- Audio. Sprite dan manifes lisensi sudah ada (bagian Sprite kart); hanya kart yang bersprite, lintasan, item, dan jebakan masih digambar dengan bentuk geometris.
- Dua lintasan lain (Neon City Rush, Jungle Temple Run), Garage dan unlockable.
- Pengujian di perangkat Android, tablet, dan PWA nyata.

## Pengujian

- `npm run test:kart`: fisika, lintasan, putaran, lompat, shortcut, respawn (39), rival, tabrakan, item (28), gerbang pengetahuan, antrean soal, snapshot (16).
- Uji browser (Playwright) memakai kait `window.__kartScene` yang hanya ada saat mode pengembangan.
