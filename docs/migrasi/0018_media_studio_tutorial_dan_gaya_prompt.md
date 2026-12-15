# Migrasi 0018: tutorial Learning Media Studio dan gaya preset prompt

Berkas: `migrations/0018_media_studio_tutorial_dan_gaya_prompt.sql`. Tempel manual di console D1 (Cloudflare, D1, rutusdev-edu, Console) atau jalankan `npm run d1:migrate`.

```sql
UPDATE applications SET
  description_md = '# Yang bisa dilakukan

- Memilih cara mulai: prompt AI, tulis dan edit langsung, atau lihat contoh dulu.
- Membuat slide dengan bacaan paragraf, kosakata bersuara, latihan listening, dialog, dan ilustrasi ikon bergerak.
- Menempelkan jawaban AI pilihan Anda; aplikasi memeriksa dan mengubahnya menjadi HTML yang aman.
- Mengedit sampul, ikon judul, gaya, warna kartu, gambar, dan video.
- Membuka riwayat revisi dan mengembalikan versi sebelumnya.
- Mengunduh satu berkas HTML mandiri, menyalin HTML untuk Blogger, atau memasang kode Google Apps Script.

# Tutorial singkat

1. Isi judul atau topik, lalu pilih **Buat dengan prompt AI**, **Tulis dan edit langsung**, atau **Lihat contoh dulu**.
2. Di tab **Susun Slide**, tempel jawaban AI atau tekan **Tambah slide** dan tulis sendiri. Tekan **Edit** pada kartu slide untuk mengubah isinya.
3. Ubah kartu **Sampul**, ikon judul, dan tab **Gaya** sampai tampilannya sesuai. Cek hasilnya di tab **Pratinjau** dan **Periksa**.
4. Buka **Kirim nilai murid** bila nilai perlu masuk ke WhatsApp, email, atau Google Spreadsheet.
5. Bagikan lewat tab **Ekspor**: salin HTML untuk Blogger atau unduh **index.html** untuk hosting statis.

Tutorial lengkap dengan pertanyaan umum ada di tombol **Lihat tutorial** di bagian atas halaman ini.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'learning-media-studio';

UPDATE prompts SET
  content_md = content_md || char(10) || char(10) || 'Gaya bahasa: tulis langsung dan konkret. Jangan memakai pola "bukan sekadar X, melainkan Y" atau "bukan hanya X, tetapi juga Y", dan hindari kata sekadar, melainkan, di era digital, revolusioner, holistik, serta kalimat pembuka umum tentang zaman. Akhiri pada langkah atau batasan terakhir, bukan rangkuman.'
WHERE id IN ('pr-artikel','pr-panduan','pr-aplikasi','pr-sumber') AND content_md NOT LIKE '%Gaya bahasa: tulis langsung%';
```

## Mengembalikan
Deskripsi lama ada di `migrations/0017_learning_media_studio_tersedia.sql`; jalankan ulang pernyataan UPDATE pada berkas itu. Untuk preset prompt, hapus paragraf yang diawali "Gaya bahasa: tulis langsung" dari kolom `content_md` lewat menu Preset prompt di CMS.
