UPDATE applications SET
  seo_title = 'SADIRA — Antrean Pengambilan Rapor, Paket PRO dan Paket Free | Rutusdev Edu',
  seo_description = 'Pilih paket PRO terkelola atau paket Free (SADIRA MANDIRI) di Google Apps Script untuk antrean pengambilan rapor dengan QR sesi dan tiket tanpa akun.',
  tagline = 'Antrean digital pengambilan rapor: paket PRO terkelola atau paket Free (MANDIRI) di Google Apps Script.',
  summary = 'Pilih paket PRO yang dikelola Rutusdev Edu di database cloud lewat Akun Rutusdev Edu, atau paket Free: pasang SADIRA MANDIRI di Google Sheets dan Apps Script milik guru. Kedua paket memakai server, database, dan akun yang terpisah.',
  description_md = replace(replace(replace(replace(replace(replace(description_md,
    '## Dua jalur layanan', '## Dua paket layanan'),
    '- **SADIRA PRO** dikelola', '- **Paket PRO (SADIRA PRO)** dikelola'),
    '- **SADIRA MANDIRI** dipasang', '- **Paket Free (SADIRA MANDIRI)** dipasang'),
    '## Harga dan pembayaran PRO', '## Kuota paket PRO'),
    '- **Rp50.000 per penggunaan.** Satu penggunaan adalah satu sesi antrean pengambilan rapor untuk satu kelas. Kuota sekolah berkurang saat guru membuat sesi.',
    '- Kuota dibeli di halaman Akun Rutusdev Edu. Satu kuota dipakai untuk satu sesi antrean pengambilan rapor satu kelas dan berkurang saat guru membuat sesi.'),
    '- Guru membuat tagihan di Panel guru, lalu transfer',
    '- Guru membuat tagihan kuota di halaman Akun, lalu transfer'),
  features_text = replace(replace(replace(features_text,
    'Portal pemilihan jalur PRO atau MANDIRI dengan penjelasan yang jelas', 'Portal pemilihan paket PRO atau paket Free (MANDIRI)'),
    'PRO: Rp50.000 per sesi antrean satu kelas, bayar lewat transfer bank', 'PRO: kuota sesi antrean dibeli di Akun Rutusdev Edu, bayar lewat transfer bank'),
    'MANDIRI: instalasi gratis di Google Sheets dan Apps Script milik guru', 'Free (MANDIRI): instalasi sendiri di Google Sheets dan Apps Script milik guru'),
  limitations_md = 'Kuota paket PRO baru aktif setelah Admin Pusat memverifikasi transfer bank; tagihan yang belum dibayar kedaluwarsa setelah 72 jam. Paket Free (MANDIRI) memerlukan akun Google, Spreadsheet privat, dan deployment Apps Script milik guru; kuota, akses, cadangan, dan retensi menjadi tanggung jawab pemilik deployment. Status antrean diperbarui saat pengguna menekan tombol perbarui, bukan otomatis. Kode sesi membatasi pendaftaran secara praktis tetapi bukan bukti lokasi.',
  faq_text = replace(replace(replace(replace(faq_text,
    'Apa beda PRO dan MANDIRI? | PRO dikelola', 'Apa beda paket PRO dan paket Free? | Paket PRO dikelola'),
    'Berapa harga SADIRA PRO? | Rp50.000 per penggunaan. Satu penggunaan adalah satu sesi antrean pengambilan rapor untuk satu kelas.',
    'Bagaimana kuota paket PRO bekerja? | Kuota dibeli di halaman Akun. Satu kuota dipakai untuk satu sesi antrean pengambilan rapor satu kelas.'),
    'Bagaimana cara membayar PRO? | Buat tagihan di Panel guru,', 'Bagaimana cara membayar paket PRO? | Buat tagihan kuota di halaman Akun,'),
    'Apakah MANDIRI gratis? | Ya, MANDIRI gratis dari Rutusdev Edu dengan kuota Google tetap berlaku.',
    'Apakah paket Free (MANDIRI) berbayar? | Tidak ada biaya dari Rutusdev Edu; kuota Google tetap berlaku.'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'sadira';

UPDATE applications SET
  seo_description = replace(replace(seo_description, 'Gratis, tanpa akun.', 'Versi Free tanpa akun; versi PRO terintegrasi di Akun Rutusdev Edu.'), 'gratis tanpa akun', 'versi Free tanpa akun'),
  features_text = features_text || char(10) || 'Paket Free: berdiri sendiri, data tersimpan di perangkat guru' || char(10) || 'Paket PRO: cadangan cloud dan ruang kerja terintegrasi di Akun Rutusdev Edu',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug IN ('lesson-planner', 'quiz-studio', 'assessment-studio', 'worksheet-studio', 'learning-media-studio')
  AND instr(coalesce(features_text, ''), 'Paket PRO:') = 0;

UPDATE applications SET
  features_text = coalesce(features_text || char(10), '') || 'Paket Free: maksimal 2 kelas' || char(10) || 'Paket PRO: kelas tanpa batas di ruang kerja Akun Rutusdev Edu',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'hadir' AND instr(coalesce(features_text, ''), 'Paket PRO:') = 0;
