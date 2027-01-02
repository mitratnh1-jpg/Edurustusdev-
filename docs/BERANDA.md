# Beranda: Hero, pameran aplikasi, dan bacaan

## Hero

- Markup di `worker/public.ts`, gaya di `web/public/edu.css` (kelas `.intro`, `.welcome`, `.intro-art`, `.ilus`).
- Tinggi Hero memakai batas minimum. Bila isinya lebih tinggi dari layar, Hero ikut memanjang dan judul tidak tertutup.
- HP dan tablet tegak: judul, tiga ilustrasi tanpa latar, lalu tombol di tengah.
- Tablet mendatar, laptop, dan PC: teks di kiri, gambar di kanan.
- Layar yang sangat pendek: Hero ikut tergulir, tidak menempel di atas.

### Slide 2: film "Dari bel masuk sampai bel pulang"

- Markup di `worker/film.ts` (judul, enam jam, dan tautan), pemutar di `web/public/js/hero.js` (`buatFilm`), gaya di `web/public/edu.css` (kelas `.hf-*`). Postingan terbaru mulai dari slide 3.
- Berkas di `web/public/hero/`: `sehari.mp4` (mendatar) dan `sehari-tegak.mp4` (layar tegak), masing-masing 20 detik, 30 bingkai per detik, tanpa suara, dengan gambar diam `.webp` dari bingkai pertama. Setiap berkas diganti, naikkan `V` di `worker/film.ts`.
- Video diunduh sekali, saat slide 1 hampir selesai atau slide 2 dibuka. Hanya satu versi yang diunduh, sesuai bentuk layar.
- Video selesai, slide pindah ke slide 3. Tombol jeda menghentikan video dan slider bersamaan. Di layar penuh, slide tidak berpindah sampai layar penuh ditutup.
- Video berhenti saat halaman digulir, tab disembunyikan, atau slide berganti.
- Mode hemat data, gerak dikurangi, atau peramban yang menolak putar otomatis: gambar diam dengan tombol "Putar video".
- Video gagal diunduh: gambar tetap tampil dan slide berpindah dengan pengatur waktu biasa.
- Jam di layar (`.hf-j`) mengikuti waktu video. Bila adegan diubah, sesuaikan angka detik di `JADWAL`.

## Pameran aplikasi ("Lihat cara kerjanya")

- Satu slide per aplikasi: karakter 3D, satu video pendek, satu kalimat, dan tombol buka. Isi di `worker/pamer.ts`, gaya `.pm-*` di `web/public/edu.css`, gerak di `web/public/js/pamer.js`.
- Aplikasi baru perlu entri di `PAMER` (kunci = slug) dan berkas di `web/public/pamer/`: `<slug>.webp` (sampul 960x540), `<slug>-b.webp` (di belakang kartu), `<slug>-d.webp` (duduk di atas kartu), `<slug>-s.webp` (di samping kartu; tidak tampil di HP), masing-masing 1500x1000 tembus pandang. Tanpa entri, aplikasi tetap ada di `/apps/`.
- Video: `<slug>.mp4`, H.264, 1280x720, 30 fps, 15 detik, tanpa suara, paling besar sekitar 2 MB. Tulisan di dalam video diletakkan di tengah bawah, di antara tombol jeda dan tombol layar penuh. Isi `video` di `PAMER` dengan nomor versinya; nomor itu juga dipakai sampulnya, jadi naikkan bila video atau sampul diganti, karena browser menyimpannya 30 hari.
- Video berputar sendiri tanpa suara saat bagiannya terlihat dan gulir sudah berhenti. Setelah selesai, slide pindah ke aplikasi berikutnya, dan dari yang terakhir kembali ke yang pertama. Tombol jeda menghentikan keduanya. Bila tautan di slide sedang dipilih lewat papan ketik, video diulang dan slide tidak berpindah.
- Tombol di pojok kanan bawah membuka video layar penuh. Di Android layar ikut diputar mendatar bila didukung. Selama layar penuh slide tidak berpindah; video yang selesai menunggu diputar ulang, dan setelah keluar kembali ke slide yang sama. iPhone memakai pemutar layar penuh bawaannya.
- `jalankan()` di `pamer.js` dipanggil oleh gulir, pindah tab, dan pengamat posisi. Karena itu ia melewati video yang sudah selesai selama layar penuh terbuka; hanya ketukan pengunjung yang memutarnya lagi.
- Latar di belakang karakter (`.pm-m`) bergradasi dari biru muda ke biru royal lalu biru tua, senada dengan layar pembuka game.
- Berhenti saat tidak terlihat. Pada mode kurangi gerak atau hemat data, video menunggu tombol Putar.
- Beban: tanpa permintaan database tambahan dan tanpa kerja server. Video dilayani sebagai berkas statis dan baru diunduh saat slidenya terlihat; video berikutnya diunduh setelah video sekarang lewat setengah.
- Berkas statis Cloudflare tidak mendukung permintaan sebagian (Range) yang dibutuhkan Safari. Karena itu video diunduh utuh lalu diputar dari memori (`blob:`), dan CSP memuat `media-src 'self' blob:`.
- Tanpa skrip: slide tetap bisa diusap, nama aplikasi menjadi tautan ke slidenya, dan semua tautan aplikasi ada di HTML.
- Seragam karakter: SD di Hadir dan Game Studio, SMP di Quiz dan Worksheet Studio, SMA di Assessment dan Learning Media Studio, campuran di Lesson Planner dan SADIRA. Murid berkerudung ada di semua slide.

## Bacaan terbaru (bagian hitam)

- Fungsi `majalah` dan `kartuMajalah` di `worker/public.ts`, gaya `.mj-*` di `web/public/edu.css`.
- Menampilkan lima artikel atau panduan terbaru: satu sampul besar dan empat judul bergambar. Mulai lebar 700 px dua kolom; di bawahnya satu kolom.
- Seluruh kartu bisa diketuk. Tombol di atasnya menuju Pusat belajar, Artikel, dan Panduan.
- Sampul mendatar mengisi kotak. Sampul tegak atau yang ukurannya tidak tercatat ditampilkan utuh pada tulisan utama. Latar di sekeliling sampul adalah biru poster `#1E43C9` (`.mj-poster`), supaya menyatu dengan warna semua poster artikel. Tulisan tanpa sampul memakai ilustrasi situs.
- Menit baca memakai rumus yang sama dengan halaman artikel (`wordCount`, 200 kata per menit).
- Beban: jumlah permintaan ke database tetap. Isi lima tulisan ikut dibaca, paling banyak lima baris tambahan setiap kali halaman disusun ulang; hasilnya tersimpan di cache lima menit.

## Gulir tetap ringan

- Bilah atas (`.hd`) memakai latar putih polos. Jangan beri `backdrop-filter`: setiap bingkai gulir harus digambar dua kali.
- Kartu video (`.pm-p`) tidak diputar. Video yang bersudut bulat di dalam kotak miring memaksa peramban menggambar lapisan tambahan pada setiap bingkai.
- Hero menempel selama masih terlihat. Setelah tertutup dan lewat setengah layar lagi, `hero.js` memberi kelas `lewat` (`position:relative`) supaya Hero tidak ikut digambar di bawah isi halaman. Tinggi halaman tidak berubah.
- Pil navigasi di HP dan tablet tegak melepas efek buramnya selama halaman digulir (`.pill.is-away` di `motion.css`).
- Video pameran baru diunduh dan diputar setelah gulir berhenti 160 milidetik. Video yang sudah berputar tidak dihentikan oleh gulir selama masih terlihat.

## Berkas gaya dan skrip

Nomor versi `edu.css?v=`, `motion.css?v=`, dan `edu.js?v=` di `worker/layout.ts`, serta `pamer.js?v=` dan `hero.js?v=` di `web/public/edu.js`, dinaikkan setiap kali berkasnya berubah bersama markup. Tanpa itu browser memakai simpanan lama sampai satu jam atau lebih, dan fungsi baru (misalnya video pameran) tidak muncul.

Uji: `npm run test:beranda:e2e`.
