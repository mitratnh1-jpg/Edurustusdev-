# Beranda: Hero, geseran aplikasi, dan bacaan

## Hero

- Markup di `worker/public.ts`, gaya di `web/public/edu.css` (kelas `.intro`, `.welcome`, `.intro-art`, `.ilus`).
- Tinggi Hero memakai batas minimum. Bila isinya lebih tinggi dari layar, Hero ikut memanjang dan judul tidak tertutup.
- HP dan tablet tegak: judul, tiga ilustrasi tanpa latar, lalu tombol di tengah.
- Tablet mendatar, laptop, dan PC: teks di kiri, gambar di kanan.
- Layar yang sangat pendek: Hero ikut tergulir, tidak menempel di atas.

## Geseran aplikasi

- Semua aplikasi terbit tampil dalam satu baris yang digeser ke samping. Jumlah permintaan ke database tetap; hanya batas barisnya naik dari 3 menjadi 24.
- `web/public/js/geser.js` dimuat saat bagian itu hampir terlihat. Tanpa skrip, baris tetap bisa digeser dengan jari.
- HP dan tablet: usap. Kartu berikutnya mengintip di tepi layar, dan geseran berhenti tepat di tepi kartu.
- Mouse: tombol panah atau tarik kartu. Tarikan tidak membuka aplikasi; klik biasa membukanya. Roda mouse tetap menggulir halaman.
- Papan ketik: panah kiri dan kanan saat baris terfokus.
- Pengaturan "kurangi gerak" dihormati.

## Bacaan terbaru (bagian hitam)

- Fungsi `majalah` dan `kartuMajalah` di `worker/public.ts`, gaya `.mj-*` di `web/public/edu.css`.
- Menampilkan lima artikel atau panduan terbaru: satu sampul besar dan empat judul bergambar. Mulai lebar 700 px dua kolom; di bawahnya satu kolom.
- Seluruh kartu bisa diketuk. Tombol di atasnya menuju Pusat belajar, Artikel, dan Panduan.
- Sampul mendatar mengisi kotak. Sampul tegak atau yang ukurannya tidak tercatat ditampilkan utuh pada tulisan utama. Tulisan tanpa sampul memakai ilustrasi situs.
- Menit baca memakai rumus yang sama dengan halaman artikel (`wordCount`, 200 kata per menit).
- Beban: jumlah permintaan ke database tetap. Isi lima tulisan ikut dibaca, paling banyak lima baris tambahan setiap kali halaman disusun ulang; hasilnya tersimpan di cache lima menit.

## Berkas gaya dan skrip

Nomor versi `edu.css?v=` dan `edu.js?v=` di `worker/layout.ts` dinaikkan setiap kali berkasnya berubah bersama markup. Tanpa itu browser memakai simpanan lama sampai satu jam atau lebih, dan fungsi baru (misalnya tombol geser) tidak muncul.

Uji: `npm run test:beranda:e2e`.
