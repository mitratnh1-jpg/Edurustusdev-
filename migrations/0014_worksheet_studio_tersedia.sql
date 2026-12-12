-- Worksheet Studio: dari "segera hadir" menjadi tersedia di /tools/worksheet-studio/.
UPDATE applications SET
  tagline = 'Dari lembar kerja menjadi pengalaman belajar yang interaktif.',
  summary = 'Worksheet Studio membantu guru menyusun LKPD, tugas, refleksi, dan job sheet SMK tanpa akun. Murid mengerjakan di peramban, lalu mengirim hasilnya ke grup WhatsApp, satu inbox email, atau Google Spreadsheet.',
  description_md = '# Yang bisa dilakukan

- Menyusun lembar kerja dari blok: teks, gambar, audio, video, pilihan ganda, isian, memasangkan, mengurutkan, mengelompokkan, tabel, checklist, foto bukti, papan gambar, timer, refleksi, dan penilaian diri.
- Memakai template SD, SMP, SMA, dan job sheet SMK dengan langkah kerja yang terkunci bertahap.
- Membuat draf lembar dengan bantuan AI pilihan Anda lewat prompt siap salin.
- Membagikan lewat berkas HTML mandiri, tautan, atau QR.
- Menerima hasil lewat grup WhatsApp, WhatsApp guru, satu email, atau Google Spreadsheet.
- Merekap laporan murid, memberi skor dan catatan guru, lalu mengunduh CSV.',
  features_text = 'Editor blok dengan autosave, batalkan, dan ulangi' || char(10) || 'Template SD, SMP, SMA, dan job sheet SMK' || char(10) || 'Penilaian otomatis, rubrik, dan penilaian diri' || char(10) || 'Berkas HTML mandiri yang bisa dibuka tanpa internet' || char(10) || 'Hasil ke grup WhatsApp, email, atau Google Spreadsheet' || char(10) || 'Cadangan dan pemulihan JSON',
  limitations_md = 'Data lembar tersimpan di peramban perangkat ini saja. Cadangkan secara berkala. Kunci jawaban ikut berada di berkas murid, jadi jangan dipakai untuk asesmen berisiko tinggi. Centang checklist bukan bukti pekerjaan; guru tetap memverifikasi hasil dan foto praktik.',
  faq_text = 'Apakah perlu akun? | Tidak, baik guru maupun murid.' || char(10) || 'Di mana data disimpan? | Di peramban perangkat Anda. Gunakan Unduh cadangan agar data aman.' || char(10) || 'Bagaimana hasil murid sampai ke guru? | Murid memilih kirim ke grup WhatsApp, WhatsApp guru, email, atau Google Spreadsheet yang Anda atur.' || char(10) || 'Apakah cocok untuk SMK? | Ya. Template job sheet menyediakan checklist K3 bertahap, tabel pengukuran, foto bukti, dan penilaian praktik.',
  availability = 'available',
  launch_url = '/tools/worksheet-studio/',
  version = '1.0.0',
  seo_title = 'Worksheet Studio: LKPD dan Job Sheet Interaktif, Tanpa Akun | Rutusdev Edu',
  seo_description = 'Susun LKPD, tugas, refleksi, dan job sheet SMK di peramban. Gratis, tanpa akun. Hasil murid masuk lewat grup WhatsApp, email, atau Google Spreadsheet.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'worksheet-studio';
