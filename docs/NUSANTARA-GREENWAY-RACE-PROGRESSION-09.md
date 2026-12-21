# Nusantara Greenway — Race Progression & Track Mastery (Stage 09)

## Tujuan
Menambahkan rasa perkembangan karier balap tanpa akun, layanan backend, atau tabel database baru. Rekor disimpan lokal di browser/perangkat.

## Sistem medali dan XP karier
- Posisi 1: medali emas, 100 XP dasar.
- Posisi 2: medali perak, 60 XP dasar.
- Posisi 3: medali perunggu, 35 XP dasar.
- Posisi lainnya: medali finisher, 15 XP dasar.
- Balapan tanpa tabrakan: bonus 25 XP.
- Menggunakan setidaknya satu jalur pintas: bonus 10 XP.

XP karier mengakumulasi setiap balapan yang selesai. Gelar berdasarkan total XP:
- 0–149: Pembalap Pemula.
- 150–399: Pembalap Andal.
- 400–799: Ahli Lintasan.
- 800+: Legenda Nusantara.

## Rekor yang disimpan
Jumlah balapan, total XP karier, jumlah medali emas/perak/perunggu, posisi terbaik, putaran terbaik, balapan bersih, dan jumlah pemakaian jalur pintas. Data dipisahkan berdasarkan `gameId` dan versi kunci penyimpanan `rutusdev:kart-career:v1:`.

## Privasi dan biaya
- Menggunakan `localStorage` perangkat.
- Tidak mengirim data ke server dan tidak menambah biaya database/hosting.
- Data tidak otomatis tersinkron antarperangkat, browser, atau profil pengguna.
- Jika penyimpanan browser diblokir/penuh, permainan tetap berjalan; rekor hanya tidak dapat dipertahankan.
- Menghapus data situs/browser dapat menghapus karier lokal.

## Batasan tahap ini
Tahap ini menambahkan medali, XP karier, gelar, dan rekor pribadi. Belum ada lintasan baru yang terkunci/terbuka, leaderboard daring, sinkronisasi akun, atau reward ekonomi. XP karier ini terpisah dari XP pembelajaran yang dikelola `masteryEngine`.

## Pengujian
`npm run test:nusantara:progression` menjalankan pemeriksaan sumber untuk aturan medali, bonus, gelar, penyimpanan lokal, dan tampilan UI. Pemeriksaan ini bukan pengganti typecheck, build, maupun uji bermain di browser.
