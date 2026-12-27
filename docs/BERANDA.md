# Beranda: Hero, pameran aplikasi, dan bacaan

## Hero

- Markup di `worker/public.ts`, gaya di `web/public/edu.css` (kelas `.intro`, `.welcome`, `.intro-art`, `.ilus`).
- Tinggi Hero memakai batas minimum. Bila isinya lebih tinggi dari layar, Hero ikut memanjang dan judul tidak tertutup.
- HP dan tablet tegak: judul, tiga ilustrasi tanpa latar, lalu tombol di tengah.
- Tablet mendatar, laptop, dan PC: teks di kiri, gambar di kanan.
- Layar yang sangat pendek: Hero ikut tergulir, tidak menempel di atas.

## Pameran aplikasi ("Lihat cara kerjanya")

- Satu slide per aplikasi: karakter 3D, satu video pendek, satu kalimat, dan tombol buka. Isi di `worker/pamer.ts`, gaya `.pm-*` di `web/public/edu.css`, gerak di `web/public/js/pamer.js`.
- Aplikasi baru perlu entri di `PAMER` (kunci = slug) dan berkas di `web/public/pamer/`: `<slug>.webp` (sampul 960x540), `<slug>-b.webp` (di belakang kartu), `<slug>-d.webp` (duduk di atas kartu), `<slug>-s.webp` (di samping kartu; tidak tampil di HP), masing-masing 1500x1000 tembus pandang. Tanpa entri, aplikasi tetap ada di `/apps/`.
- Video: `<slug>.mp4`, H.264, 1280x720, 30 fps, 15 detik, tanpa suara, paling besar sekitar 2 MB. Tulisan di dalam video diletakkan di tengah bawah, di antara tombol jeda dan tombol layar penuh. Isi `video` di `PAMER` dengan nomor versinya; nomor itu juga dipakai sampulnya, jadi naikkan bila video atau sampul diganti, karena browser menyimpannya 30 hari.
- Video berputar sendiri tanpa suara saat bagiannya terlihat. Setelah selesai, slide pindah ke aplikasi berikutnya, dan dari yang terakhir kembali ke yang pertama. Tombol jeda menghentikan keduanya. Bila tautan di slide sedang dipilih lewat papan ketik, video diulang dan slide tidak berpindah.
- Tombol di pojok kanan bawah membuka video layar penuh. Di Android layar ikut diputar mendatar bila didukung. Selama layar penuh slide tidak berpindah; video yang selesai menunggu diputar ulang, dan setelah keluar kembali ke slide yang sama. iPhone memakai pemutar layar penuh bawaannya.
- Latar di belakang karakter (`.pm-m`) memakai gradasi biru yang sama dengan layar pembuka game (`web/public/game/greenway-3d/mulai.css`).
- Berhenti saat tidak terlihat. Pada mode kurangi gerak atau hemat data, video menunggu tombol Putar.
- Beban: tanpa permintaan database tambahan dan tanpa kerja server. Video dilayani sebagai berkas statis dan baru diunduh saat slidenya terlihat; video berikutnya diunduh setelah video sekarang lewat setengah.
- Berkas statis Cloudflare tidak mendukung permintaan sebagian (Range) yang dibutuhkan Safari. Karena itu video diunduh utuh lalu diputar dari memori (`blob:`), dan CSP memuat `media-src 'self' blob:`.
- Tanpa skrip: slide tetap bisa diusap, nama aplikasi menjadi tautan ke slidenya, dan semua tautan aplikasi ada di HTML.
- Seragam karakter: SD di Hadir dan Game Studio, SMP di Quiz dan Worksheet Studio, SMA di Assessment dan Learning Media Studio, campuran di Lesson Planner dan SADIRA. Murid berkerudung ada di semua slide.

## Bacaan terbaru (bagian hitam)

- Fungsi `majalah` dan `kartuMajalah` di `worker/public.ts`, gaya `.mj-*` di `web/public/edu.css`.
- Menampilkan lima artikel atau panduan terbaru: satu sampul besar dan empat judul bergambar. Mulai lebar 700 px dua kolom; di bawahnya satu kolom.
- Seluruh kartu bisa diketuk. Tombol di atasnya menuju Pusat belajar, Artikel, dan Panduan.
- Sampul mendatar mengisi kotak. Sampul tegak atau yang ukurannya tidak tercatat ditampilkan utuh pada tulisan utama. Tulisan tanpa sampul memakai ilustrasi situs.
- Menit baca memakai rumus yang sama dengan halaman artikel (`wordCount`, 200 kata per menit).
- Beban: jumlah permintaan ke database tetap. Isi lima tulisan ikut dibaca, paling banyak lima baris tambahan setiap kali halaman disusun ulang; hasilnya tersimpan di cache lima menit.

## Berkas gaya dan skrip

Nomor versi `edu.css?v=` dan `edu.js?v=` di `worker/layout.ts`, serta `pamer.js?v=` di `web/public/edu.js`, dinaikkan setiap kali berkasnya berubah bersama markup. Tanpa itu browser memakai simpanan lama sampai satu jam atau lebih, dan fungsi baru (misalnya video pameran) tidak muncul.

Uji: `npm run test:beranda:e2e`.
