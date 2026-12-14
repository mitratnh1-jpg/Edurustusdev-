-- Deskripsi Lesson Planner: alokasi waktu, refleksi, nilai ke Google Spreadsheet, job sheet di Worksheet Studio.
UPDATE applications SET
  tagline = 'Susun ATP, RPP, dan slide materi dalam satu alur, lengkap dengan refleksi dan rekap nilai.',
  summary = 'Lesson Planner membantu guru menyusun ATP, RPP Deep Learning beserta lampiran, dan slide materi interaktif tanpa akun. Nilai dan refleksi murid bisa masuk ke Google Spreadsheet guru.',
  description_md = '# Yang bisa dilakukan

- Menyiapkan prompt AI dari mapel, topik, dan alokasi waktu (JP).
- Menyusun ATP dan RPP Deep Learning dari template Excel, lalu menyuntingnya lewat editor tabel.
- Membuat slide materi interaktif: tujuan, apersepsi, materi, soal, refleksi, dan Kirim Hasil.
- Mengumpulkan nilai lewat WhatsApp, email, atau Google Spreadsheet (Apps Script).
- Membuka Worksheet Studio, Assessment Studio, dan Quiz Studio untuk tindak lanjut, termasuk membuat job sheet.
- Mencetak ATP, RPP, dan lampiran di kertas F4 atau A4, atau menyimpannya sebagai PDF.

# Perlu internet atau tidak?

- Membuka aplikasi memerlukan internet.
- Setelah terbuka, mengisi ATP dan RPP serta mencetak dapat dilanjutkan tanpa sinyal selama halaman tidak dimuat ulang.
- Prompt AI, Blogger, dan pengiriman nilai memerlukan internet.',
  features_text = 'Empat langkah dalam satu aplikasi: ATP, RPP, Materi, Cetak
Generator prompt AI dengan alokasi waktu (JP)
RPP Deep Learning dengan editor tabel dan Lampiran 1 sampai 4
Slide materi interaktif dengan soal dan refleksi
Nilai ke WhatsApp, email, atau Google Spreadsheet
Tautan ke Worksheet, Assessment, dan Quiz Studio
Cetak F4 atau A4, ekspor dan impor Excel',
  limitations_md = 'Isi ATP dan RPP berasal dari data yang Anda unggah dan isi sendiri, bukan dibuat oleh aplikasi.
Prompt disalin ke layanan AI, sehingga ketentuan layanan itu berlaku untuk bagian tersebut.
Bila memakai Apps Script, nilai dan refleksi murid disimpan di akun Google milik guru.
Perangkat ajar tersimpan di peramban, jadi ekspor ke Excel secara berkala.
Alat ini tidak menggantikan dokumen resmi sekolah.',
  version = '0.3.0',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'lesson-planner';
