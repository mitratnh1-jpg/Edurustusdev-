# Petualangan Dunia (Game World System) dan Mystery Escape baru

Dokumen ini menjelaskan lapisan Petualangan Dunia di Game Studio serta peningkatan Mystery Escape. Keduanya memakai engine Canvas 2D dan game yang sudah ada, tanpa engine kedua, tanpa dependensi baru, tanpa migrasi D1, dan tanpa polling atau server yang menyala terus.

## 1. Peta integrasi

```text
GameRecord (config.campaign berisi dunia dan level)
  -> App.tsx (startPlay) -> CampaignSession -> WorldMapView (peta dunia)
  -> buildLevelGameRecord(game, dunia, level)  -> PlaySession (campaignRef)
  -> game lama: GameCanvas, SortMatchGame, MysteryEscapeGame, QuizRacingGame
  -> handleComplete -> recordLevelCompletion -> kembali ke WorldMapView
  -> semua level selesai -> hasil gabungan dikirim sekali (server atau Laporan lokal)
```

- `campaign.ts`: tema dunia, `buildAutoCampaign`, `buildLevelGameRecord`, progres per perangkat (`localStorage`, kunci `rutusdev.game-studio.campaign.v1.<campaignId>.<kunciMurid>`), `syncAnsweredProgress`.
- `components/WorldMapView.tsx`: peta dunia (Selesai, Aktif, Terkunci), bintang, lencana, Lanjutkan, reset progres lokal, pemilih karakter.
- `components/AdventureBuilder.tsx`: editor Petualangan Dunia (Otomatis atau Atur Sendiri), bank soal tertutup bawaan, panel Isi Soal dari Materi (prompt AI), pratinjau peta.
- `components/GenreArt.tsx`: ilustrasi kartu Petualangan Dunia (`genre="petualangan"`) di Pilih Game.

## 1a. Dua jalur: Dunia Universal dan Petualangan Sendiri

- Mesin satu, jalur dua. Saat guru menekan kartu Petualangan Dunia, `AdventureBuilder` menampilkan pilihan: **Gunakan Dunia Universal** atau **Buat Petualangan Sendiri**. Keduanya menghasilkan `config.campaign` yang sama; bedanya hanya `mode` (`auto` atau `custom`), jadi bug dan XP berlaku sama dan tidak ada engine kedua.
- **Dunia Universal** (`mode: auto`): dunia tidak terikat mapel. Urutan bawaan di `campaign.ts` (`DEFAULT_WORLD_SEQUENCE`): Gerbang Pengetahuan, Kota Tantangan, Zona Eksperimen, Menara Pemecahan Masalah, lalu dunia lanjutan, ditutup dunia ujian akhir (Arena Mastery). Guru memilih **tema petualangan** (`ADVENTURE_PACKS`: Universal, Matematika, Bahasa Indonesia, Bahasa Inggris, IPA, IPS, Informatika, Sejarah, PJOK, Produktif SMK) yang hanya mengganti nama dunia, nama petualangan, dan cerita pembuka. Isi soal tetap dari materi guru lewat prompt AI. Contoh awal (`UMUM_STARTER_MISSIONS`) lintas mapel, bukan lagi soal jaringan.
- **Petualangan Sendiri** (`mode: custom`): guru menulis cerita (maks. 300 karakter, disimpan di `GameRecord.instructions` dan tampil di peta), lalu mengubah nama dunia, tema visual, urutan, aturan buka, lencana, dan game tiap dunia. Mengubah nama atau urutan dunia pada jalur Universal otomatis berpindah ke mode `custom`.
- `config.campaign.pack` (opsional, `^[a-z-]{1,24}$`, disanitasi di `worker/game.ts`) menyimpan tema yang dipilih agar Susun Ulang Otomatis konsisten saat editor dibuka lagi. Tanpa migrasi D1 karena disimpan dalam JSON konfigurasi yang sudah ada.
- Nama tema visual dunia dibuat netral (`Kota Modern`, `Jalur Balap`, `Menara Misteri`); id tema tetap agar data lama aman.

## 1b. Petualangan Dunia di Paket Free (berkas HTML mandiri)

- Free tidak memakai server, jadi kampanye dibawa ke murid lewat berkas HTML mandiri. `dataMurid` menambah `cp` (kampanye) dan `rapikanDataMurid` mensanitasinya di sisi murid (`rapikanKampanye`): maks. 8 dunia, 4 level, id soal harus ada, tidak boleh dipakai dua kali, genre level 2D dipertahankan, genre lain dibaca sebagai Quiz Racing.
- `StudentLinkView` mendapat tahap `peta`: peta dunia (`WorldMapView`), level dimainkan dengan Quiz Racing lewat `buildLevelGameRecord`, progres murid di `localStorage` perangkat. Setelah semua level selesai, hasil gabungan (skor, benar, salah, waktu) muncul di layar hasil dengan jalur kirim yang sama seperti Quiz Racing biasa (Spreadsheet, WhatsApp, email).
- Batas Free tetap 1 game. Game contoh (`demo-*`) tidak dihitung dan diganti saat Free menyimpan game pertamanya.

## 2. Aturan yang menjaga nilai tetap adil

- Setiap soal hanya boleh ada di satu level. `buildAutoCampaign` membagi soal tanpa pengulangan dan Misi Terakhir memakai soal pamungkas tersendiri (sekitar 20 persen, minimal 6 soal di bank). Server membuang `questionIds` ganda lintas dunia (`sanitizeCampaign`), jadi skor tidak bisa dihitung dua kali.
- Level Sort & Match hanya dipakai bila level itu punya minimal 2 kategori nyata dan judul konsep. Selain itu genre otomatis menjadi Mystery Escape (`fitGenre`, `canSortSlice`). Penilaian kartu level Sort & Match dilakukan server dari kategori soal (`campaignSortItem`), jadi mode API tidak pernah mendapat 400.
- Paket menentukan genre, bukan akses fitur: Free memakai Petualangan Dunia dengan level 2D apa saja, PRO Terbatas hanya level 2D. Level 3D hanya Paket PRO ke atas. Server memeriksa semua genre level (`anyGenreDenied`) saat simpan, mulai solo, buat ruang, buat tautan, dan putar token.
- Kunci jawaban tetap tidak keluar ke murid: `publicConfig` meneruskan `campaign` tanpa `correctIndex` atau pembahasan.
- Progres level di perangkat murid hanya tampilan. Yang dinilai server tetap jawaban per soal. Bila murid membuka ulang tautan tugas atau ruang kelas, level yang semua soalnya sudah dijawab ditandai selesai dari `answered_ids` server.
- Hasil gabungan dikirim sekali saat semua level selesai: ke server (`finish`) pada tautan tugas, ruang kelas, dan solo API, atau ke Laporan lokal pada mode lokal. Level yang belum semua selesai tidak membuat hasil sendiri.
- Batas: maks. 8 dunia, 4 level per dunia, 20 soal per game, konfigurasi 100 KB.

## 3. Mystery Escape baru

- `escapeAdventure.ts` dan `contentAdapter.ts`: lima ruang bertema (lab, eksperimen, arsip, kontrol, inti) dengan benda tersembunyi, inventaris, kode rantai antar ruang, dan tujuh jenis teka-teki.
- `masteryEngine.ts`: XP Pengetahuan dan XP Keterampilan, level, status soal (baru, belajar, pulih, dikuasai), petunjuk bertingkat (konteks, konsep, terpandu), dan XP sekali per hadiah (`awardXpOnce`) agar tidak bisa di-farming. Disimpan di `localStorage` (`rutusdev_mastery_xp_v1`).
- Jawaban salah tidak membuka jawaban benar. Murid masuk Pemulihan Konsep (`RecoveryChallengePanel`): soal tinjauan dari soal yang sudah dikuasai atau refleksi cara berpikir, lalu mencoba ulang soal asli. Mode API hanya mencatat 0 poin dari jawaban pertama yang dinilai server; pemulihan hanya melatih di perangkat.
- Pos tinjauan adaptif antar ruang (`AdaptiveReviewModal`) memakai soal yang pernah keliru.
- Simpan progres: mode lokal dan solo menyimpan ruang, soal terjawab, inventaris, skor, dan waktu di `localStorage` (`rutusdev.escape.save.v1`, maks. 12 sesi, kedaluwarsa 3 hari) sehingga muat ulang melanjutkan permainan. Mode API tidak menyimpan lokal karena server sudah menyimpan jawaban.
- Karakter laki-laki dan perempuan (`avatarProfile.ts`, `characterRenderer.ts`) punya kemampuan sama. Dipilih di Pengaturan Sesi dan di peta dunia.
- Kontrol: Tombol atau Sentuh Jentik (satu setelan `controls.ts` untuk semua game), `holdPause` dari `FullscreenGuard`, tombol Kembali memanggil `onExit` langsung.

## 4. Prompt AI untuk guru

`buatPromptAi` (`materiMarkdown.ts`) menyusun prompt per alur game (Quiz Racing, Adventure Quest, Mystery Escape, Sort & Match, Mystery Island 3D, Petualangan Dunia). Prompt memuat data guru, alur game, tugas, aturan keluaran, dan format contoh. Label keterangan soal dan contoh format (`contohMarkdown`) mengikuti game: Quiz Racing dan Mystery Island 3D hanya Istilah dan Pembahasan; Adventure Quest memakai Istilah, Petunjuk, Pembahasan; Mystery Escape dan Petualangan Dunia memakai Istilah, Kategori, Petunjuk, Pembahasan; Sort & Match memakai Kategori dan Pembahasan; bagian `## Kelompok` hanya diminta untuk Sort & Match dan dilarang untuk game lain. Dengan begitu AI tidak menulis bagian yang tidak dipakai game. Aturan keluaran: balasan hanya Markdown, baris pertama `# Judul`, tanpa salam atau penutup, tanpa blok kode, tebal, tabel, HTML, atau LaTeX, dan ditutup `## Selesai`.

`parseMateriMarkdown` tetap menerima keluaran AI yang kurang patuh: membuang pagar kode, `**`, huruf opsi A/B/C/D, dan teks apa pun di luar struktur; berhenti di `## Selesai`; membaca `> Istilah:` (judul pos), `> Kategori:`, `> Petunjuk:`, dan `> Pembahasan:`. Hasil selalu lewat batas panjang dan pembuangan tag HTML.

## 5. Nilai ke Hadir

- Panel **Masukkan ke nilai Hadir** (`KeHadirGame.tsx`) ada di laporan tautan tugas (`LinkPanel`). Guru memilih kelas dan kolom (`f0..f14`, `sts`, `sas`), memeriksa pencocokan nama, lalu menekan masukkan. Nilai = skor ÷ skor maksimal × 100 dari percobaan selesai terbaik per murid.
- Pemasukan otomatis menyimpan sambungan `edu_grade_links` dengan `kind = 'game'`, `ref` dan `collector` sama dengan id tautan game. `sinkronOtomatis` (dipanggil Hadir dan Akun, jeda 5 menit) membaca `GET /api/game/links/:id/report` untuk sambungan game, hanya mengisi kolom kosong dan nama yang sama persis. Tidak ada polling atau cron baru.
- Worker `PUT /api/edu/links` menerima `kind = 'game'` hanya bila `collector` = `ref` = id tautan game milik guru itu.
- CSP `/tools/game-studio*` mengizinkan `https://*.supabase.co` agar panel bisa membaca kelas dan menulis nilai ke Hadir (RLS per pengguna tetap berlaku).

## 6. Yang sengaja tidak dibawa dari paket AI Studio

- Tabel `edu_game_student_sync` dan PIN pemulihan (menambah tulis D1 dari tiap murid), papan peringkat XP kelas yang polling 12 detik, dan mode joystick melayang. Setelan kontrol tetap Tombol atau Sentuh Jentik. Bila dibutuhkan nanti, semuanya butuh konfirmasi pemilik (`docs/ATURAN-AI.md` poin 14 dan 27).

## 7. Uji

- `npm run test:game` (Worker + SQLite): sanitasi kampanye, kunci tersembunyi, penilaian Sort & Match level, sambungan nilai game.
- Uji peramban manual 390x844 dan 844x390: Escape (jawaban benar, salah, pemulihan, lanjut setelah muat ulang), peta dunia, selesaikan level, kembali ke peta.
