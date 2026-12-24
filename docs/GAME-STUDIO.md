# Rutusdev Edu Game Studio v1.0

Modul di `/tools/game-studio/` untuk membuat dan memainkan game pembelajaran lintas mata pelajaran: Adventure Quest, Sort & Match, Mystery Escape, Quiz Racing (HTML5 Canvas 2D), dan Mystery Island 3D (Three.js), dengan efek suara Web Audio API sintetis.

## Keputusan Produk & Arsitektur

- **Tanpa Durable Objects** pada versi 1.0: fisika, render, animasi, dan interaksi berjalan sepenuhnya di perangkat murid.
- **Class Multiplayer berbasis ruang bersama**: sinkronisasi status ruang (`waiting`, `running`, `finished`, `closed`), misi, progres, dan papan skor — tanpa sinkronisasi gerakan avatar real-time.
- **Tidak menggantikan Quiz Studio**: modul terpisah dengan kode, tabel D1, dan route `/api/game/*` sendiri.
- **Privasi murid**: murid masuk cukup dengan kode ruang acak 8 karakter dan nama panggilan. Tidak meminta email, nomor telepon, atau NIK.

## Paket, Kuota, dan Kapasitas

Ada tiga jalur yang dibedakan tegas, dan semuanya ditegakkan di server (`resolveTiers`, `mergeLimits`, `genreDenied` di `worker/game.ts`), bukan hanya di tampilan.

| Jalur | Tingkat | Siapa | Game | Game tersimpan | Sesi/bulan | Ruang kelas |
| --- | --- | --- | --- | ---: | ---: | --- |
| Paket Free | `free` | Tanpa akun, atau akun tanpa hak akses aktif | Semua game 2D (Adventure Quest, Sort & Match, Mystery Escape, Quiz Racing) dan Petualangan Dunia dengan level 2D; game 3D tidak | 1 (di peramban) | Tanpa server | Tidak |
| Paket PRO | `terbatas` (PRO Terbatas) | PRO Gratis (`entitlement.trial = true`) | 4 game 2D | 2 | 30 | Tidak |
| Paket PRO | `pro` (Paket PRO) | Paket PRO Terintegrasi berbayar (fitur `studio`, misalnya PRO Guru, PRO Sekolah) | Semua, termasuk game 3D Mystery Island 3D dan Kart Racing, serta editor soal Ekspedisi Nusantara | 10 | 600 | 40 murid, 1 ruang, 90 menit, 4 sesi kelas per bulan |
| Paket Khusus Game | `solo` (Paket Game Solo) | Fitur `game_studio_solo` (plan `gamesolo`) | Semua | 5 | 300 | Tidak |
| Paket Khusus Game | `class` (Paket Game Class) | Fitur `game_studio_class` (plan `gameclass`) | Semua | 5 | 600 | 40 murid, 1 ruang, 90 menit, 20 sesi kelas per bulan (belum dijual) |

- **Paket Free tidak memakai server.** Tanpa token akun dan petunjuk ruang kerja PRO (`localStorage edu.ruang` berisi `game-studio`), `App.tsx` langsung masuk mode Free dan tidak memanggil `/api/game/*` sama sekali (termasuk probe `templates`). Semua game 2D tampil sebagai game (ditambah kartu Petualangan Dunia yang levelnya semua Quiz Racing), maks. 1 game, tersimpan di localStorage. Game contoh (`demo-*`) tidak dihitung dan diganti saat Free menyimpan game pertamanya. Di server, tingkat `free` ditolak untuk semua permintaan tulis (402) dan batasnya 0 game, 0 sesi, jadi akun tanpa PRO pun tidak menulis ke D1.
- **Halaman Free berisi game 2D dan tanpa harga.** (Sejak migrasi `0044_game_studio_free_2d.sql` Free membuka keempat game 2D; game 3D tetap PRO. Panduan 5 langkah `TutorialFree` tampil di halaman Free.) Pada tingkat `free` (`tier === 'free'` di `App.tsx`) tab **Paket** tidak ditampilkan dan tidak bisa dirender, sehingga tidak ada harga, perbandingan paket, atau daftar game paket lain. Kartu Pilih Game, filter, Katalog Template, pilihan Jenis Permainan, teks Editor, kolom Petunjuk dan Kategori Konsep (khusus game lain), serta prompt AI di Rancang Cepat semuanya hanya memuat Quiz Racing. Petualangan Dunia muncul di Free dengan semua level dipaksa Quiz Racing (`allowedGenres` Free hanya `quiz-racing`). Tab Paket tetap ada untuk PRO Terbatas ke atas, dan kartu Paket Free di sana tidak memuat harga.
- **Template game siap main** (`web/src/game-studio/templateMisi.ts`, dipakai `templates.ts`): kesembilan template berisi 8 pos misi bermateri (matematika, bahasa Inggris, kelistrikan SMK, sains lab, budaya Nusantara, escape lab, racing bahasa Inggris, pulau 3D) dengan pilihan unik, kunci tersebar, dan pembahasan; Sort & Match berisi 10 item dan 4 misi kategori jaringan. Posisi `x` diatur `susunMisi()` dan lebar dunia `lebarDunia()` (maks. 3600) agar tetap dalam batas klem server (`worldWidth` 1600–12000, `x` 240 sampai `worldWidth - 260`). Isi misi hanya ada di klien; D1 `edu_game_templates` cukup tema dan lebar dunia. Uji: `npm run test:template`.
- **Kirim nilai Paket Free** (`web/src/game-studio/kirimNilai.ts`, `components/SharePanel.tsx`, `components/StudentLinkView.tsx`):
  - Guru menekan **Bagikan ke murid** di kartu game atau editor, mengisi jalur kirim (WhatsApp guru, grup WhatsApp, email, URL Apps Script `/exec`), lalu menyalin tautan murid. Jalur kirim disimpan di `localStorage rutusdev.game-studio.kirim.v1`.
  - Tautan berbentuk `/tools/game-studio/#main=z.<JSON terkompres, base64url>`. Bagian `#` tidak pernah dikirim ke server. Isi tautan disanitasi ulang saat dibuka (genre 2D apa saja lewat kunci `g` beserta konfigurasinya: `ww`, `st` bintang Adventure, `sm`/`sc`/`si` Sort & Match, `el` nyawa Escape; data lama tanpa `g` dibaca sebagai Quiz Racing; maks. 20 soal, teks dipotong, jalur kirim divalidasi dengan `normWa`, `normEmail`, `normGrup`, `urlExec` dari `perangkat-ajar/materi/utils/kirimHasil.ts`).
  - Murid mengisi nama dan kelas, bermain, lalu mengirim ringkasan: ke Spreadsheet guru (POST `rutus-game-submit` ke Apps Script milik guru, kode dari tombol "Salin kode Apps Script"; Apps Script menolak isian berbentuk rumus dan kiriman ganda), WhatsApp guru, grup WhatsApp, atau email. Ringkasan mencatat percobaan ke berapa.
  - Kunci jawaban ikut di tautan dan nilai dihitung di perangkat murid, jadi jalur ini untuk latihan, bukan ujian.
  - `edu-ruang.js` tidak memasang footer Free dan chatbot pada tautan murid (`#main=` dan `#ekspedisi`).
- **Header** `/tools/game-studio*` di `web/public/_headers`: `frame-ancestors 'self'` dan `X-Frame-Options: SAMEORIGIN` agar bisa dibuka di ruang kerja `/akun/`, `connect-src` mengizinkan `script.google.com` untuk Apps Script.
- **Tampilan Quiz Racing:** hitung mundur 3-2-1-GO, kontrol geser (kiri/kanan pindah jalur, ke atas Turbo) dan ketuk sisi layar, getar perangkat (`buzz` di `audio.ts`, juga dipakai game lain saat benar, salah, finis, dan membuka kunci), serpihan kerucut, guncangan layar, kilatan, garis kecepatan dan cahaya tepi saat Turbo, teks melayang (+poin, COMBO, Nyaris!), combo jawaban benar berturut-turut memperpanjang Turbo, konfeti di garis finis, serta lingkungan pohon, bunga, dan pita checkpoint. Semua efek gerak dikurangi bila perangkat memakai setelan kurangi gerakan. `roundRect` memakai cadangan `rect` untuk peramban lama.
- **Lisensi per aplikasi** (misalnya hanya Quiz Studio) tidak membuka Game Studio dan dihitung Paket Free di server.
- **Gabungan hak akses:** bila akun punya lebih dari satu (misalnya Paket PRO + Paket Game Class), batas diambil nilai terbesar dan daftar game digabung. Label paket mengikuti urutan Class, PRO, Solo, Terbatas, Free.
- **Ruang kelas** hanya bisa dibuat Paket PRO dan Paket Game Class. Bila paket pemilik ruang berakhir, murid tidak bisa bergabung lagi (410).
- **Admin** mengubah batas lewat `POST /api/admin/game/config` (`tier_limits`). Nilai divalidasi per tingkat (bilangan bulat dengan batas atas, genre dari daftar yang dikenal) sebelum disimpan.
- Paket `gamesolo` (Rp10.000) dan `gameclass` (Rp25.000) sudah ada di Supabase tetapi `active = false`, jadi belum bisa dibeli. Add-on kapasitas 30/50/100 murid dihapus; batas kelas sementara 40 murid untuk semua paket berkelas (`MAX_ROOM_PLAYERS`, juga batas atas `max_players` yang bisa diubah admin).
- Di `/akun/`, kartu Game Studio terbuka untuk PRO Terbatas, Paket PRO, dan Paket Khusus Game, dengan label paket masing-masing (`gameTierLabel` di `web/src/akun/lib.ts`). Kartu tidak tampil di aplikasi Android karena host app belum melayani `/tools/game-studio/`.

## Bagikan ke murid: satu tautan

Game tidak lagi diunduh sebagai berkas HTML. Murid dan guru bermain di situs. Berkas yang dulu sudah diunduh tetap bisa dipakai karena isinya mandiri.

- Guru menekan **Bagikan ke murid** di kartu game, atau **Simpan dan bagikan ke murid** di editor, mengisi tujuan nilai, lalu menekan **Salin tautan murid** atau **Tampilkan kode QR**.
- Halamannya selalu satu: `/tools/game-studio/`. Soal dan tujuan nilai ada setelah tanda `#`, yang tidak pernah dikirim peramban ke server. Tidak ada tabel, API, atau halaman baru.
- Isi tautan dikompres di peramban guru (`padat.ts`: `CompressionStream`, ditandai `z.`). Game 8 soal turun dari sekitar 4.200 menjadi 1.800 karakter sehingga muat di kode QR (batas `MAKS_QR` 2.300). Pembukanya ditulis sendiri dan bekerja di peramban lama. Tautan lama tanpa `z.` tetap terbuka.
- Tombolnya tampil di semua paket untuk game 2D, Petualangan Dunia 2D, dan soal Ekspedisi Nusantara. Akun dengan jatah tautan juga punya **Tugas dinilai server**: token, batas murid, dan nilai resmi di laporan.
- Bila guru mengubah soal atau tujuan nilai, tautannya berubah dan harus dibagikan ulang.

| Tautan | Isi | Halaman murid |
| --- | --- | --- |
| `#main=…` | Soal game 2D dan tujuan nilai | `StudentLinkView.tsx` |
| `#ekspedisi=…` | Tujuan nilai untuk game 3D, dan soal guru bila dibuat di editor PRO (kunci `k`; tanpa `k` memakai kuis bawaan) | `EkspedisiMuridView.tsx` |
| `#ekspedisi` | Kosong; murid memilih penerima sendiri | `EkspedisiMuridView.tsx` |
| `#tugas=…` | Token tugas PRO, dinilai server | `TugasView.tsx` |

### Editor soal Ekspedisi Nusantara (PRO)

- Keputusan pemilik (23 Desember 2026): hanya guru PRO yang bisa mengubah soal game Nusantara. Paket Free dan PRO Terbatas memainkan dan membagikan versi bawaan saja, jadi tombol mobil "Main versi 3D" juga tidak tampil di sana.
- Guru membuka **Edit soal** di kartu Ekspedisi Nusantara, atau memilih Ekspedisi Nusantara 3D di Jenis Permainan. Editornya `EditorView.tsx` yang sama, tanpa isian yang tidak dipakai game 3D. Tersedia isi manual dan prompt AI, paling banyak 20 soal. **Coba di game 3D** membuka game dengan soal yang sedang ditulis.
- Tersimpan di akun sebagai game Quiz Racing dengan penanda `nusantara: true` di `config_json`, jadi tidak perlu migrasi D1. `sanitizeConfig` hanya menerima nilai `true` pada Quiz Racing. `genresOf` menghitungnya sebagai game khusus PRO (`kart-racing`), sehingga simpan, tautan, dan sesi ditolak bila paketnya tidak cukup.
- Tautan statisnya memuat soal. Halaman murid memasang soal ke `edu.greenway.kuis`, sedangkan tautan versi bawaan dan kartu game menghapus kunci itu supaya soal lama tidak ikut terpakai.
- Alamat kembali untuk game dibuat pendek, dan tautan lengkapnya disimpan di `sessionStorage` (`penuh` di `edu.greenway.kirim`). `mulai.js` di game tidak perlu diubah.
- Pembatasan paket dijaga server untuk simpan dan tugas. Tautan statis tidak lewat server, jadi isinya tidak bisa diperiksa paketnya saat murid membuka.

### Pengamanan

- **Tujuan terlihat sebelum kirim.** `TujuanNilai` (`KirimNilai.tsx`) menampilkan nama guru, nomor WhatsApp, email, dan jenis tujuan di halaman awal dan tepat di atas tombol kirim, dengan catatan bahwa isinya tidak diperiksa Rutusdev Edu. Siapa pun bisa membuat tautan dengan nama guru orang lain, jadi murid harus bisa melihat tujuannya.
- **Isi tautan dianggap tidak tepercaya.** Semua teks dipotong dan ditampilkan sebagai teks biasa. Tujuan hanya diterima bila berbentuk nomor telepon, satu alamat email, `https://chat.whatsapp.com/KODE`, atau `https://script.google.com/macros/s/…/exec`. Huruf pembalik arah tulisan dibuang.
- **Batas ukuran.** Tautan maksimal 60.000 karakter dan hasil buka kompresi maksimal 200.000 byte.
- **Kirim hanya saat murid menekan tombol.** Spreadsheet dikirim langsung dari peramban ke Apps Script milik guru; WhatsApp dan email membuka aplikasi murid. Tidak ada yang lewat server Rutusdev Edu.
- **Tautan baru di tab yang sama** memuat ulang halaman supaya nilai tidak terkirim ke tujuan lama.
- **Batasnya:** kunci jawaban ada di dalam tautan dan nilai dihitung di perangkat murid. Pakai untuk latihan. Nomor dan email guru terbaca oleh pemegang tautan. Nilai resmi memakai tautan tugas PRO.

Uji: `npm run test:kirim`.

## Kontrol, layar penuh, orientasi

- **Tombol atau Sentuh Jentik** untuk semua game, disimpan bersama di `localStorage rutusdev.game-studio.prefs.v1` (`controls.ts`, `ControlModeSwitch.tsx`): Adventure (sudah ada), Quiz Racing (geser pindah jalur, geser atas Turbo, ketuk sisi layar), Mystery Escape (jentik ke objek berikutnya, jentik atas memeriksa), Sort & Match (jentik kartu ke arah kotak kelompok), Pulau 3D (separuh kiri joystick mengambang, separuh kanan putar kamera, jentik atas lompat). Getar mengikuti setelan getar.
- **Joystick Quiz Racing memakai kemudi analog** (posisi lateral kontinu dengan momentum, zona mati, batas jalan, dan karakter per kendaraan). Detail dan angka ada di `docs/QUIZ-RACING-2.md`; Tombol dan Jentik tetap memakai pindah jalur.
- **Layar penuh wajib untuk murid** (`FullscreenGuard.tsx`, `layarPenuh.ts`): diminta saat murid menekan mulai (ruang kelas, tautan tugas, tautan murid). Bila keluar, game dijeda (`holdPause`) dan layar ditutup sampai murid kembali; permainan lalu berlanjut sendiri. Pemeriksaan pertama menunggu 1,2 detik supaya layar penuh yang masih dibuka tidak menjeda game di awal. Di iPhone (Safari tidak mendukung layar penuh elemen) pengaman tidak aktif.
- **Orientasi bebas:** tidak dikunci. Varian Tailwind `pendek` (landscape dengan tinggi maksimal 560 px) membuat panel mulai dua kolom dan Sort & Match berdampingan (kartu dan kotak kelompok).
- **Tombol kembali:** game, editor, dan tab masuk riwayat peramban; tombol kembali ponsel menutup game atau editor dan kembali ke halaman sebelumnya. Tombol Kembali di dalam game langsung keluar.

## Membuka editor: tiga jalur

- Editor game hanya terbuka lewat dialog `MulaiEditor.tsx` dengan tiga pilihan: **Edit manual**, **Isi prompt**, dan **Pakai template**. Dialog muncul dari tombol Buat Game Baru, tab Editor, dan kartu Pilih Game (genre ikut terpilih). Tombol ubah (pensil) pada game tersimpan tetap langsung membuka editor manual.
- Edit manual membuka `EditorView` tanpa panel prompt. Isi prompt membuka `EditorView` dengan panel `RancangMateri` sudah terbuka. Pakai template membuka Library Template di `/akun/#pustaka` (mode server) atau menggulir ke Katalog Template Siap Pakai (mode lokal dan Free).
- Pilihan **Muat dari Template** di dalam editor dihapus karena template kini dipilih sebelum editor terbuka.
- Library Template di Akun memuat kartu Sort & Match untuk setiap topik kurikulum (140 kartu, semua mapel). Muatan impor `edu.template.impor` membawa `{ id: 'tpl-sort-kur-N', tpl, subject, kelas }`; `App.tsx` hanya menerima id berpola itu dengan genre `sort-match` dan bentuk config yang sah, lalu judul, mapel, dan kelas disaring `sanitizeText`. Isi kartu tetap disaring lagi oleh `buildRecord` di editor dan `worker/game.ts` saat disimpan.

## Rancang cepat dari materi

- Di Editor jalur Isi prompt (`RancangMateri.tsx`, `materiMarkdown.ts`): guru mengisi mata pelajaran, kelas, materi, dan jumlah soal, menyalin prompt AI, lalu menempel jawaban AI atau menulis Markdown sendiri dan menekan **Terapkan ke game**.
- Format: `# Judul`, `Mapel:`, `Kelas:`, `## Soal` dengan `1. pertanyaan`, `- [x] benar`, `- [ ] pilihan`, `> Pembahasan:`, `> Petunjuk:`, bantuan belajar opsional (`> Prasyarat:`, `> Penjelasan konsep:`, `> Penguatan:`, lihat `docs/ATURAN-BELAJAR.md`), serta `## Kelompok` dengan `### Nama kelompok` dan `- item` untuk Sort & Match. Parser hanya membaca teks (tag HTML dibuang, panjang dipotong, maks. 20 soal, 6 kelompok, 30 kartu) dan memberi peringatan bila format kurang tepat.

## Petualangan Dunia dan Mystery Escape baru

- Kartu **Petualangan Dunia** di Pilih Game (Free, PRO Terbatas, dan PRO; level mengikuti genre paket) menggabungkan beberapa game menjadi peta dunia: dunia, level, bintang, lencana, dan Misi Terakhir. Konfigurasinya disimpan di `config.campaign` pada `edu_games.config_json`, jadi tanpa migrasi D1. Tiap level memakai ulang game yang sudah ada (`buildLevelGameRecord`), dan progres tampilan murid ada di `localStorage`.
- Mystery Escape kini punya lima ruang bertema, inventaris, benda tersembunyi, teka-teki, energi yang habis membuka bantuan belajar (bukan game over; lihat `docs/ATURAN-BELAJAR.md`), XP Pengetahuan dan XP Keterampilan, karakter laki-laki atau perempuan dengan kemampuan sama, serta progres yang bertahan setelah muat ulang.
- Prompt AI di Rancang Cepat kini per alur game dan tegas: AI diminta membalas Markdown saja, tanpa pengantar atau penutup, dan ditutup `## Selesai`, sehingga siap salin tempel. Penguraian tetap menerima jawaban AI yang kurang patuh.
- Nilai tautan tugas bisa dimasukkan ke kolom nilai Hadir (lihat bagian berikut).
- Rincian: `docs/GAME-WORLD-SYSTEM.md`. Acuan standar kualitas: `docs/REFERENSI-GAME-STUDIO.md`.

## Navigasi dan nilai

Tab: Permainan, Editor, Ruang Kelas (terkunci sesuai paket, tersembunyi di Free), Paket (tersembunyi di Free). Tidak ada tab Laporan dan tombol Gabung Kode; murid masuk lewat tautan atau kode ruang. Hasil murid dan Excel ada di `LinkPanel`.

## Nilai ke Hadir

XP diubah ke nilai 1-100 lewat `xpKeNilai(xp, xpMaks, {min, target})`: nilai = min + (100 - min) x min(1, XP/XPmaks / (target/100)), dibulatkan, minimal 1. Pengaturan per tautan di `localStorage` `edu.game.konversi.<linkId>`.


- Di laporan tautan tugas (`LinkPanel.tsx`, panel `KeHadirGame.tsx`, dimuat malas), guru memilih kelas Hadir dan kolom nilai (`f0` sampai `f14`, `sts`, `sas`), mencocokkan nama murid, lalu menekan **Masukkan N nilai ke Hadir**. Nilai = skor ÷ skor maksimal × 100 dari percobaan selesai terbaik per nama murid.
- Opsi **otomatis** menyimpan sambungan di `edu_grade_links` (`kind = 'game'`, `ref` dan `collector` = id tautan game). `sinkronOtomatis` di `web/src/akun/nilaiHadir.ts` mengisi kolom kosong dari `GET /api/game/links/:id/report` saat guru membuka Hadir atau Akun (jeda 5 menit). Tidak ada polling, cron, atau tabel baru.
- Worker (`/api/edu/links`) menerima `kind = 'game'` hanya bila `collector` sama dengan `ref` dan tautan itu milik guru yang sama. Data kelas dan nilai tetap di Supabase (RLS per pengguna); CSP `/tools/game-studio*` mengizinkan `https://*.supabase.co` untuk itu.

## Tautan tugas PRO bertoken

Untuk tugas yang dikerjakan murid kapan saja (bukan sesi kelas langsung). Polanya dua lapis: tautan publik dengan token acak yang bisa dicabut, lalu token sesi sementara per murid.

- **Siapa:** PRO Terbatas (1 tautan aktif, 30 murid per tautan), Paket PRO (10 tautan, 200 murid), Paket Game Solo (5 tautan, 100 murid), Paket Game Class (5 tautan, 200 murid). Paket Free tidak bisa (402). Batas bisa diubah admin lewat `tier_limits` (`links`, `link_sessions`).
- **Token tautan:** 32 karakter acak (`rid(32)`, sekitar 165 bit). Disimpan hanya sebagai SHA-256, tampil sekali ke guru saat dibuat atau dibuat ulang. Bentuk tautan `/tools/game-studio/#tugas=<token>`; token ada di bagian `#`, jadi tidak masuk log permintaan halaman, dan dikirim ke API lewat body POST, bukan path.
- **Kendali guru** (`LinkPanel.tsx`): masa berlaku 1 sampai 30 hari, batas murid per tautan, kode akses kelas opsional (4 sampai 12 huruf/angka, disimpan sebagai hash), **Buat ulang token** (tautan lama langsung mati, isi soal diperbarui dari game), **Tutup tautan** (murid baru ditolak dan sesi berjalan tidak bisa mengirim lagi), laporan per murid, dan unduh CSV (sel diawali `=+-@` diberi tanda kutip agar tidak dibaca sebagai rumus).
- **Token sesi murid:** diterbitkan server saat `POST /api/game/t/start`, 40 karakter acak, berlaku 3 jam, hanya untuk satu sesi di satu tautan, dikirim di header `Authorization`. Disimpan hanya sebagai SHA-256.
- **Satu perangkat, satu sesi:** peramban membuat `clientKey` acak per tautan (localStorage). Mulai ulang dari perangkat yang sama melanjutkan sesi dengan token sesi baru (token lama mati); setelah selesai, perangkat itu hanya melihat hasilnya. Menghapus data peramban memang bisa membuat sesi baru, tetapi tetap memakan kuota tautan dan tercatat di laporan.
- **Idempoten:** jawaban kedua untuk soal yang sama mengembalikan hasil pertama tanpa mengubah skor; `finish` kedua mengembalikan hasil yang sama tanpa menambah `results_count`.
- **Penilaian di server:** kunci jawaban tidak pernah dikirim ke murid sebelum dijawab; skor dari peramban diabaikan dan dibatasi `maxScoreOf`. Durasi dihitung dari waktu server.
- **Pengaman beban dan penyalahgunaan:** batas ukuran (info 512 B, start 1 KB, progress 2 KB), batas laju `RATE_LIMITER_COLLECT` per IP untuk semua `/api/game/t/*` (600/menit, agar satu kelas di balik satu IP sekolah tidak terblokir), `RATE_LIMITER_PUBLIC` per IP khusus `start` (60/menit), maksimal 40 murid mulai per menit per tautan, kursi atomik `sessions_count < max_sessions`, kuota sesi bulanan guru (sesi tautan dihitung bersama sesi solo dan kelas), dan cek ulang paket guru saat murid mulai.
- **Pantauan lonjakan:** laporan guru menampilkan jumlah murid masuk 10 menit dan 1 jam terakhir, dengan peringatan bila 10 menit terakhir mencapai 30 atau separuh batas tautan. Admin (`GET /api/admin/game/overview`) melihat tautan aktif, sesi 24 jam, dan tautan dengan 30 murid atau lebih dalam 10 menit.
- **Retensi:** sesi berjalan yang lewat 3 jam ditandai `expired`; tautan yang habis masa berlaku ditutup otomatis; sesi dan tautan dihapus 180 hari setelahnya (`gameCleanup`). Hapus akun menghapus semua data Game Studio akun itu (`purgeUser`).
- **Endpoint:** guru `GET/POST /api/game/links`, `POST /api/game/links/:id/close`, `POST /api/game/links/:id/rotate`, `GET /api/game/links/:id/report`; murid `POST /api/game/t/info`, `POST /api/game/t/start`, `POST /api/game/t/progress`.
- **Versi Ekspedisi Nusantara 3D:** untuk game Kart Racing dan Quiz Racing (bukan kampanye), guru bisa mencentang "Buka di Ekspedisi Nusantara 3D". Tautannya sama, hanya diberi akhiran `&versi=3d`, jadi tidak ada kolom database baru. Murid tetap bisa memilih versi 2D ringan. Setelah `t/start`, `greenway3d.ts` menulis soal (tanpa kunci) dan token sesi ke `sessionStorage` (`edu.greenway.tugas`), lalu membuka game di tab yang sama. Catatan itu hilang saat tab ditutup. Alur di dalam game ada di `GREENWAY-3D-WEB.md`.
- **Batasan yang disadari:** tautan tetap bisa diteruskan ke orang lain dan kode kelas juga bisa dibagikan; token mencegah tebakan alamat, bukan membuktikan identitas murid. Tutup atau buat ulang token bila laporan menunjukkan lonjakan yang tidak wajar.

## Pengaturan guru dan laporan belajar

Aturannya ada di `docs/ATURAN-BELAJAR.md`. Pengaturan tersimpan di `config.aturan` tanpa migrasi D1. Laporan belajar ada di `LinkPanel` (tautan tugas) dan `RoomView` (ruang kelas), lengkap dengan unduhan Excel.

## Jatah sesi ruang kelas dan paket sesi tambahan

- **Satu sesi kelas** = satu ruang yang benar-benar dimulai (guru menekan Mulai, status `running`). Membuat ruang atau menutupnya tanpa mulai tidak memakai jatah. Menekan Mulai dua kali tidak dihitung dua kali.
- **Jatah bulanan** ada di `tier_limits.<tingkat>.class_sessions_month` (PRO 4, Game Class 20, lainnya 0) dan bisa diubah admin lewat `POST /api/admin/game/config` tanpa deploy. Dihitung di `edu_game_usage.rooms_started` per bulan WIB (`month()`), tidak diakumulasi ke bulan berikutnya.
- **Atomik:** `chargeClassSession` menaikkan hitungan dengan `UPDATE ... WHERE rooms_started < batas` dan memeriksa `changes`, sehingga dua klik bersamaan tidak melewati batas. Sesi tambahan dipakai setelah jatah bulanan habis, dari paket yang paling cepat kedaluwarsa.
- **Pengembalian:** bila ruang ditutup (`finish`) dengan kurang dari 2 murid (tidak dikeluarkan), jatah dikembalikan sekali. Sumber pemakaian disimpan di `edu_game_rooms.quota_source` (`monthly:<bulan>` atau `credit:<id>`). Ruang yang kedaluwarsa tanpa ditutup guru oleh `gameCleanup` tidak mengembalikan jatah.
- **Paket sesi tambahan:** 10 sesi kelas Rp10.000, berlaku 90 hari sejak diaktifkan (`CREDIT_PACK_SESSIONS`, `CREDIT_VALID_DAYS`, `web/src/game-studio/templates.ts` `SESSION_PACK`). Disimpan di tabel `edu_game_class_credits`. Tidak ada pembayaran otomatis: guru membeli lewat WhatsApp admin, lalu admin menambahkan lewat `POST /api/admin/game/credits` dengan isi `{ "uid": "<uid akun guru>", "sessions": 10, "note": "..." }` (admin juga bisa `GET /api/admin/game/credits?uid=...`). Belum ada layar admin; panggilan API memakai sesi admin yang sama dengan `/api/admin/game/config`.
- Hanya ruang kelas live yang dibatasi. Tugas tautan murid (`t/`) dan sesi solo memakai kuota bulanan masing-masing seperti sebelumnya.
- `GET /api/game/me` mengembalikan `class_quota` (`limit`, `used`, `monthly_left`, `credits_left`, `remaining`, `credit_expires_at`); tampilannya ada di tab Paket dan di tab Ruang. Membuat ruang ditolak (409) bila `remaining` 0.

## Efisiensi beban server (kelas live)

- **Batas laju:** `RATE_LIMITER_GAME_TOKEN` (60 per menit per token murid, rute `heartbeat` dan `progress`) dan `RATE_LIMITER_GAME_ROOM` (600 per menit per kode ruang, rute `join`, info, dan `snapshot`). Satu WiFi sekolah tidak lagi berbagi satu kunci IP. Rute guru dan tautan tidak berubah. Binding baru ada di `wrangler.jsonc` (namespace 2010 dan 2011); tanpa binding, rute kembali memakai kunci IP lama.
- **Cache pengaturan:** `module_enabled` dan `tier_limits` disimpan 30 detik di memori isolate (`cachedSetting`). `POST /api/admin/game/config` menghapus cache isolate yang menerimanya; isolate lain menyusul dalam 30 detik, jadi perubahan admin bisa tertunda sampai 30 detik.
- **Heartbeat:** klien mengirim paling cepat tiap 120 detik dan mereset penghitung setiap progres terkirim (progres sudah memperbarui `last_seen_at`). Server menjalankan satu `UPDATE` bersubkueri pada jalur normal; bila tidak ada baris berubah, jalur lama menentukan 404, 410, atau 401 dengan respons yang sama. Respons jalur normal hanya `{ ok: true }`.
- **Polling:** ruang tunggu tiap 8 detik dan papan skor guru tiap 10 detik (`web/src/game-studio/polling.ts`): berhenti saat tab tersembunyi dan lanjut saat terlihat lagi, jeda acak 0-1 detik, backoff eksponensial sampai 30 detik saat error atau 429. Info publik ruang (`GET rooms/:code`) di-cache Cache API 3 detik per kode ruang.
- **Bintang:** klien menggabung event bintang dan mengirim paling cepat tiap 15 detik, serta sebelum jawaban dikirim, saat selesai, dan saat tab disembunyikan. Server memperlakukan `starsCount` sebagai nilai absolut yang hanya naik (tidak dijumlahkan), jadi pengiriman ulang aman.
- **Indeks:** `0043_game_studio_indeks_kinerja` menambah indeks komposit peserta dan sesi per `(room_id, token_hash)`.
- **Handler `progress` ruang kelas:** data ruang dan konfigurasi game disimpan 5 detik per isolate (`roomForProgress`, maks. 500 ruang), dan peserta + sesi dibaca dalam satu kueri JOIN. Penutupan ruang oleh guru bisa terlambat terbaca sampai 5 detik.
- **Jawaban bersamaan:** `UPDATE` sesi (ruang, tautan, dan solo) hanya berlaku bila `answered_json`, `score`, dan `stars_collected` masih sama dengan yang dibaca. Bila dua jawaban dari satu murid tiba bersamaan, yang kalah mendapat 409 `busy`; klien (`reqJson` di `web/src/game-studio/api.ts`) mengulang otomatis sampai dua kali dengan jeda acak 200-500 ms, jadi tidak ada jawaban yang hilang tanpa jejak.
- **Gerbang kode salah:** rute publik (`t/*`, `rooms/:kode`, `join`, `heartbeat`, `progress`, `snapshot`) mencatat setiap 404/401 dan kode akses salah lewat `RATE_LIMITER_MISS` (60 per menit per IP). Melewati batas itu, IP diblokir 60 detik (429) sebelum menyentuh D1. Ini menutup celah batas per kode ruang yang bisa dilewati dengan kode acak. Info ruang yang tidak ditemukan di-cache 20 detik di Cache API.
- **Belum dikerjakan:** penghematan beacon kunjungan (`visit.js`, `worker/traffic.ts`).
- **Simulasi:** `node scripts/simulasi-kelas.mjs <alamat>` memainkan satu kelas dengan 40 murid virtual terhadap server lokal (butuh ruang yang sudah dibuat guru dan dimulai; lihat kepala berkas).

## Efisiensi beban server (tautan tugas)

- **Satu permintaan per soal.** Tidak ada polling dan tidak ada heartbeat. Murid yang salah lalu mencoba lagi diperiksa di perangkatnya sendiri, karena kunci soal itu sudah dikirim server bersama hasil jawaban pertama.
- **Permintaan penutup digabung.** `type: 'answer'` boleh membawa `finish: true` dan `place`; sesi selesai di permintaan yang sama bila semua soal sudah terjawab. Bila belum, `finish` diabaikan.
- **Isi tautan di-cache 5 detik per isolate** (`linkForProgress`, maks. 500 tautan), jadi jawaban satu kelas tidak membaca konfigurasi yang sama berulang-ulang. Tutup tautan dan buat ulang token menghapus cache isolate yang menerimanya; isolate lain menyusul paling lama 5 detik.
- **Kirim ulang aman.** Bila sambungan putus setelah jawaban terakhir tersimpan, permintaan ulang mendapat hasil yang sama, bukan 409.
- **Pengukuran** (Worker asli dengan SQLite di memori, 40 murid, 20 soal, tanpa jawaban ulang, semua permintaan berurutan cepat sehingga cache selalu terpakai):

| | Permintaan | Kueri baca | Kueri tulis |
|---|---|---|---|
| Sebelum | 960 | 2.040 | 1.000 |
| Sesudah | 880 | 1.081 | 920 |

  Di kelas sungguhan jawaban datang tersebar, jadi pembacaan tautan bertambah paling banyak satu per 5 detik per isolate (240 dalam 20 menit untuk satu isolate).
- **Cara yang lebih hemat tetapi tidak dipakai:** mengirim semua jawaban sekaligus di akhir hanya butuh sekitar 3 permintaan per murid. Syaratnya kunci jawaban harus ada di peramban murid sejak awal, sehingga bisa dibaca, dan semua jawaban hilang bila HP mati sebelum selesai.

## Database & Migrasi

- **Cloudflare D1**: `migrations/0034_game_studio.sql` sampai `0043_game_studio_indeks_kinerja.sql` (termasuk 0041 Kart Racing, 0042 jatah kelas dan kredit sesi, 0043 indeks; catatan dan rollback di `docs/migrasi/0034` sampai `0038`). 0037 menyimpan batas lima tingkat dan menambah Game Studio ke katalog `applications` (halaman `/apps/` dan sitemap).
- **Supabase**: `supabase/migrations/20270102000000_edu_game_studio.sql` (paket `gamesolo` Rp10.000 dan `gameclass` Rp25.000 dalam status `active = false`).

## Endpoint API (`worker/game.ts`)

- `GET /api/game/templates` — daftar template aktif (disanitasi tanpa kunci jawaban).
- `GET /api/game/me` — paket, batas kuota, dan pemakaian guru saat ini.
- `GET|POST /api/game/games` dan `PUT|DELETE /api/game/games/:id` — CRUD game milik guru.
- `POST /api/game/solo/start` dan `POST /api/game/solo/:sessionId/progress` — sesi solo tervalidasi server tanpa mengirim `correctIndex`.
- `GET /api/game/rooms` — daftar ruang terbaru milik guru.
- `POST /api/game/rooms` — guru membuat ruang kelas.
- `GET /api/game/rooms/:code` — informasi status ruang publik (`players` & `active_players`).
- `POST /api/game/rooms/:code/join` — reservasi kursi atomik, cek kuota bulanan pemilik ruang, dukungan `resumeToken`, dan token sementara murid.
- `POST /api/game/rooms/:code/heartbeat` — pembaruan status aktif peserta (jendela 10 menit).
- `POST /api/game/rooms/:code/progress` — validasi jawaban, bintang, batas skor maksimal, dan penyelesaian di server.
- `GET /api/game/rooms/:code/snapshot` — papan skor dan progres kelas.
- `POST /api/game/rooms/:code/start`, `finish`, `kick`, `GET report` — kontrol ruang khusus pemilik. `GET report` juga menerima id ruang.
- `GET /api/game/results` — riwayat hasil guru.
- `GET /api/admin/game/overview`, `POST /api/admin/game/config`, dan `GET|POST /api/admin/game/credits` — kontrol admin pusat.

## Mode Dual (Eksplisit)

Frontend (`web/src/game-studio/api.ts`) membedakan secara tegas dua mode tanpa mencampurnya diam-diam:
- **Mode API Produksi**: dipakai saat `/api/game/templates` merespons JSON valid. Seluruh game, ruang, jawaban, progres, dan laporan melewati Worker + D1. Guru harus login di `/akun/` untuk mengelola game & ruang; murid cukup memasukkan kode ruang.
- **Mode Pratinjau Lokal**: dipakai saat dijalankan di dev server Vite tanpa Worker. Data disimpan di `localStorage` dan ruang kelas hanya tersinkron antar tab pada peramban yang sama (`BroadcastChannel`).

## Pengamanan & Retensi Data

- Seluruh query D1 menggunakan parameter terikat (parameterized queries).
- Kunci jawaban (`correctIndex`) dan pembahasan tidak pernah dikirim sebelum jawaban diperiksa server (baik `solo` maupun `class`), termasuk pada endpoint `templates`.
- Kapasitas ruang ditegakkan secara **atomik** di D1 menggunakan jendela aktif `last_seen_at` 10 menit, dan peserta yang terputus bisa masuk kembali lewat `resumeToken` tanpa memakan kuota tambahan.
- Kode ruang dan token murid disimpan dalam bentuk hash SHA-256.
- `gameCleanup()` menghapus hasil, sesi (berjalan kedaluwarsa & selesai > 180 hari), peserta (> 180 hari), dan ruang tertutup (> 180 hari).
- Pengujian otomatis Worker + SQLite tersedia di `tests/game-studio.mjs` (`npm run test:game`).
- Game yang dihapus guru dibersihkan permanen setelah 30 hari, kecuali masih punya tautan, ruang, atau hasil murid.
- Batas jumlah game, ruang aktif, dan tautan ditegakkan di dalam satu perintah tulis, jadi permintaan bersamaan tidak melewatinya.
- Kuota murid ruang kelas dihitung saat murid pertama kali mengirim jawaban atau progres, bukan saat memasukkan kode.

## Ruang kelas setelah halaman dimuat ulang

- Kode lengkap ruang disimpan di perangkat pembuatnya sampai ruang berakhir, karena server hanya menyimpan hash-nya. Perangkat lain milik guru menampilkan awalan kode, tetapi tetap bisa memulai, menutup, dan mengeluarkan murid (memakai id ruang).
- Murid yang membuka lagi tautan tugas setelah 3 jam melanjutkan sesinya selama 3 jam berikutnya tanpa memakan jatah murid baru.
- Murid boleh mulai bermain sebelum guru menekan Mulai, jadi skor ruang kelas adalah skor latihan, bukan nilai resmi.
