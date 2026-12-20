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
| Paket Free | `free` | Tanpa akun, atau akun tanpa hak akses aktif | 1 game: Quiz Racing | 1 | 20 (akun) / perangkat | Tidak |
| Paket PRO | `terbatas` (PRO Terbatas) | PRO Gratis (`entitlement.trial = true`) | 4 game 2D | 2 | 30 | Tidak |
| Paket PRO | `pro` (Paket PRO) | Paket PRO Terintegrasi berbayar (fitur `studio`, misalnya PRO Guru, PRO Sekolah) | Semua, termasuk Mystery Island 3D | 10 | 600 | 20 murid, 1 ruang, 90 menit |
| Paket Khusus Game | `solo` (Paket Game Solo) | Fitur `game_studio_solo` (plan `gamesolo`) | Semua | 5 | 300 | Tidak |
| Paket Khusus Game | `class` (Paket Game Class) | Fitur `game_studio_class` (plan `gameclass`) | Semua | 5 | 600 | 20 murid (+add-on 30/40/50/100) |

- **Paket Free tanpa akun** berjalan di peramban (localStorage), tanpa memanggil API game. Hanya game Quiz Racing yang tampil dan bisa disimpan (maks. 1). Data guru tidak masuk server, jadi beban server nol.
- **Lisensi per aplikasi** (misalnya hanya Quiz Studio) tidak membuka Game Studio dan dihitung Paket Free di server.
- **Gabungan hak akses:** bila akun punya lebih dari satu (misalnya Paket PRO + Paket Game Class), batas diambil nilai terbesar dan daftar game digabung. Label paket mengikuti urutan Class, PRO, Solo, Terbatas, Free.
- **Ruang kelas** hanya bisa dibuat Paket PRO dan Paket Game Class. Bila paket pemilik ruang berakhir, murid tidak bisa bergabung lagi (410).
- **Admin** mengubah batas lewat `POST /api/admin/game/config` (`tier_limits`). Nilai divalidasi per tingkat (bilangan bulat dengan batas atas, genre dari daftar yang dikenal) sebelum disimpan.
- Paket `gamesolo` (Rp10.000) dan `gameclass` (Rp25.000) sudah ada di Supabase tetapi `active = false`, jadi belum bisa dibeli. Add-on kapasitas juga belum dijual sampai uji beban selesai.
- Di `/akun/`, kartu Game Studio terbuka untuk PRO Terbatas, Paket PRO, dan Paket Khusus Game, dengan label paket masing-masing (`gameTierLabel` di `web/src/akun/lib.ts`). Kartu tidak tampil di aplikasi Android karena host app belum melayani `/tools/game-studio/`.

## Database & Migrasi

- **Cloudflare D1**: `migrations/0034_game_studio.sql` sampai `0037_game_studio_paket.sql` (catatan dan rollback di `docs/migrasi/0034` sampai `0037`). 0037 menyimpan batas lima tingkat dan menambah Game Studio ke katalog `applications` (halaman `/apps/` dan sitemap).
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
- `POST /api/game/rooms/:code/start`, `finish`, `kick`, `GET report` — kontrol ruang khusus pemilik.
- `GET /api/game/results` — riwayat hasil guru.
- `GET /api/admin/game/overview` dan `POST /api/admin/game/config` — kontrol admin pusat.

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
