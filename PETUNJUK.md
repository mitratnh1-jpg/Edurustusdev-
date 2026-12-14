# Patch Lesson Planner – Slide HTML

Patch ini hanya berisi lima file yang perlu ditimpa pada repositori Edurustusdev.

## Perubahan
- Blok paragraf dirender sebagai bacaan utuh dengan lebar baca dan jarak baris yang nyaman.
- Blok audio baru mendukung Vocabulary dan Listening melalui Web Speech API, termasuk pilihan bahasa.
- Tombol audio dan kontrol kecepatan ikut dimuat saat audio berasal dari blok terstruktur.
- Panel impor AI menerima konteks guru dan membuat prompt JSON yang mengarahkan AI menghasilkan paragraf, vocabulary, listening, latihan, serta `visualIntent` terstruktur.
- Parser tetap menormalisasi dan membatasi konten; HTML/CSS/JS mentah dari AI tidak dieksekusi.
- Visual berbasis `visualIntent` menggunakan registry SVG/HTML aman yang sudah ada di proyek.

## Penerapan
Ekstrak ZIP ke root repositori, timpa file yang sama, lalu jalankan perintah Git yang disertakan pengguna. Tidak ada migrasi database atau instalasi paket.
