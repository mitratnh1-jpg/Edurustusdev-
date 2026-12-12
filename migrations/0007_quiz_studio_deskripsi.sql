-- Deskripsi Quiz Studio disesuaikan dengan fitur terbaru.
UPDATE applications SET
  tagline = 'Buat kuis bergambar, bagikan lewat tautan atau file, terima hasil di WhatsApp atau email.',
  summary = 'Quiz Studio membantu guru menyusun kuis pilihan ganda, benar/salah, dan isian singkat tanpa akun. Murid mengerjakan di peramban, lalu mengirim sendiri hasilnya ke guru.',
  description_md = '## Yang bisa dilakukan

- Menyusun soal manual, atau mengimpor DOCX, XLSX, CSV, TXT, Markdown, dan JSON.
- Menambahkan gambar pada soal dan pilihan jawaban.
- Membagikan kuis lewat tautan dan QR, atau sebagai satu berkas HTML.
- Menerima hasil lewat grup WhatsApp, WhatsApp guru, atau email.
- Mengumpulkan hasil ke Google Spreadsheet milik Anda (jalur Connected).
- Mencetak lembar soal dan kunci jawaban.',
  audience = 'Guru yang membutuhkan latihan dan penilaian formatif yang cepat.',
  features_text = 'Tiga jenis soal dengan kunci dan pembahasan
Gambar dari perangkat, Google Drive, atau tautan HTTPS
Tautan, QR, atau berkas HTML mandiri
Hasil dikirim lewat WhatsApp atau email
Timer, acak soal, dan pencatatan aktivitas peramban',
  limitations_md = 'Pada jalur Basic, kunci jawaban ada di berkas kuis dan nilai dihitung di perangkat murid, sehingga tidak cocok untuk ujian berisiko tinggi. Hasil tidak terkirim otomatis. Data guru tersimpan di peramban, jadi buat cadangan berkala.',
  faq_text = 'Apakah perlu akun? | Tidak, baik guru maupun murid.
Apakah murid perlu internet? | Ya untuk membuka tautan. Berkas HTML dapat dibuka tanpa internet, kecuali gambar dari tautan.',
  seo_description = 'Buat kuis bergambar gratis tanpa akun, bagikan lewat tautan atau file HTML, dan terima hasil lewat WhatsApp atau email.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'quiz-studio';
