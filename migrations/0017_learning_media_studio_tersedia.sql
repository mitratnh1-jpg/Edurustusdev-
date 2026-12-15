-- Learning Media Studio: dari "segera hadir" menjadi tersedia di /tools/learning-media-studio/.
UPDATE applications SET
  tagline = 'Slide materi interaktif: bacaan, kosakata bersuara, listening, dan ilustrasi bergerak.',
  summary = 'Learning Media Studio adalah pembuat slide materi mandiri untuk guru. Mulai dengan prompt AI atau tulis dan edit langsung, lalu unduh sebagai satu berkas HTML, tempel ke Blogger, atau pasang lewat Google Apps Script agar nilai murid masuk ke Spreadsheet.',
  description_md = '# Yang bisa dilakukan

- Memilih cara mulai: prompt AI, tulis dan edit langsung, atau lihat contoh dulu.
- Membuat slide bukan hanya poin-poin: bacaan paragraf, kosakata dengan suara, latihan listening, dialog, dan ilustrasi ikon bergerak.
- Menempelkan jawaban AI pilihan Anda; aplikasi memeriksa dan mengubahnya menjadi HTML yang aman.
- Mengatur gaya, sampul, ikon judul, gambar, dan video.
- Membuka riwayat revisi dan mengembalikan versi sebelumnya.
- Mengunduh satu berkas HTML mandiri, menyalin HTML untuk Blogger, atau menyalin kode Google Apps Script.',
  features_text = 'Mulai dengan prompt AI atau edit langsung' || char(10) || 'Bacaan, kosakata bersuara, listening, dialog, dan ilustrasi bergerak' || char(10) || 'Parser aman: kode dari AI tidak pernah dijalankan' || char(10) || 'Pratinjau desktop dan ponsel' || char(10) || 'Ekspor HTML, Blogger, dan Google Apps Script' || char(10) || 'Tersimpan otomatis di peramban',
  limitations_md = 'Data tersimpan di peramban perangkat ini saja. Unduh HTML sebagai cadangan sebelum membersihkan data peramban. Fitur suara memakai suara bawaan perangkat murid, jadi kualitasnya bergantung pada perangkat. Kunci jawaban latihan ikut berada di berkas murid, jadi jangan dipakai untuk asesmen berisiko tinggi.',
  faq_text = 'Apakah perlu akun? | Tidak.' || char(10) || 'Di mana data disimpan? | Di peramban perangkat Anda. Unduh HTML agar data aman.' || char(10) || 'Apakah harus memakai AI? | Tidak. Anda bisa menulis dan mengedit slide langsung.' || char(10) || 'Bagaimana nilai murid sampai ke guru? | Pasang kode Google Apps Script dari aplikasi ini; nama, kelas, dan nilai tercatat di Google Spreadsheet Anda.',
  availability = 'available',
  launch_url = '/tools/learning-media-studio/',
  version = '1.0.0',
  seo_title = 'Learning Media Studio: Slide Materi Interaktif dengan Prompt AI | Rutusdev Edu',
  seo_description = 'Buat slide materi interaktif dengan prompt AI atau tulis langsung: bacaan, kosakata bersuara, listening, dialog, ilustrasi bergerak. Gratis, tanpa akun.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'learning-media-studio';
