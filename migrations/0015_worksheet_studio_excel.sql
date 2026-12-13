-- Worksheet Studio 1.1.0: template Excel, pembaca Excel/CSV/Markdown, dan template yang hanya menampilkan judul sampai dibuka.
UPDATE applications SET
  description_md = '# Yang bisa dilakukan

- Menyusun lembar kerja dari blok: teks, gambar, audio, video, pilihan ganda, isian, memasangkan, mengurutkan, mengelompokkan, tabel, checklist, foto bukti, papan gambar, timer, refleksi, dan penilaian diri.
- Memulai dari template Excel: unduh, isi sendiri atau lampirkan ke asisten AI pilihan Anda bersama prompt siap salin, lalu unggah hasilnya (Excel, CSV, atau Markdown).
- Memakai template SD, SMP, SMA, dan job sheet SMK dengan langkah kerja yang terkunci bertahap.
- Membagikan lewat berkas HTML mandiri, tautan, atau QR.
- Menerima hasil lewat grup WhatsApp, WhatsApp guru, satu email, atau Google Spreadsheet.
- Merekap laporan murid, memberi skor dan catatan guru, lalu mengunduh CSV.',
  features_text = 'Template Excel dan pembaca Excel, CSV, atau Markdown' || char(10) || 'Prompt siap salin untuk asisten AI pilihan Anda, tanpa kunci API' || char(10) || 'Editor blok dengan autosave, batalkan, dan ulangi' || char(10) || 'Template SD, SMP, SMA, dan job sheet SMK' || char(10) || 'Penilaian otomatis, rubrik, dan penilaian diri' || char(10) || 'Berkas HTML mandiri yang bisa dibuka tanpa internet' || char(10) || 'Hasil ke grup WhatsApp, email, atau Google Spreadsheet' || char(10) || 'Cadangan dan pemulihan JSON',
  faq_text = 'Apakah perlu akun? | Tidak, baik guru maupun murid.' || char(10) || 'Apakah ada AI di dalam aplikasi? | Tidak. Tidak ada kunci API dan tidak ada data yang dikirim ke layanan AI. Anda memakai asisten AI pilihan sendiri lewat prompt siap salin.' || char(10) || 'Bagaimana memakai Excel? | Unduh template, isi sendiri atau lampirkan ke asisten AI bersama prompt, lalu unggah berkas Excel atau tempel teks Markdown hasilnya. Berkas dibaca di perangkat Anda.' || char(10) || 'Di mana data disimpan? | Di peramban perangkat Anda. Gunakan Unduh cadangan agar data aman.' || char(10) || 'Bagaimana hasil murid sampai ke guru? | Murid memilih kirim ke grup WhatsApp, WhatsApp guru, email, atau Google Spreadsheet yang Anda atur.' || char(10) || 'Apakah cocok untuk SMK? | Ya. Template job sheet menyediakan checklist K3 bertahap, tabel pengukuran, foto bukti, dan penilaian praktik.',
  version = '1.1.0',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'worksheet-studio';
