-- Menyelaraskan versi Quiz Studio dengan aplikasinya (2.0, Code.gs 2.0.0) dan menyederhanakan
-- deskripsi Lesson Planner serta Assessment Studio agar singkat, jelas, dan sesuai fungsi, seperti Quiz Studio.
-- Teks memakai baris baru sungguhan, bukan \n, agar daftar dan judul tampil benar.

UPDATE applications SET
  version = '2.0.0',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'quiz-studio';

UPDATE applications SET
  tagline = 'Susun ATP, RPP, dan materi ajar dalam satu alur, lalu cetak siap pakai.',
  summary = 'Lesson Planner membantu guru menyusun ATP, RPP Deep Learning Kurikulum Merdeka beserta lampiran, dan materi ajar tanpa akun. Empat langkah: ATP, RPP, Materi, Cetak.',
  description_md = '# Yang bisa dilakukan

- Menyusun Alur Tujuan Pembelajaran (ATP) dari template Excel berisi CP, TP, dan RPP.
- Melengkapi RPP Deep Learning untuk setiap unit lewat editor tabel.
- Menambahkan gambar atau thumbnail video untuk Lampiran 1 sampai 4: materi, LKPD, rubrik, dan rekap nilai.
- Membuat prompt materi ajar untuk Claude ai, lalu menempelkan tautan hasilnya ke Lampiran RPP (langkah ini boleh dilewati).
- Mencetak ATP, RPP, dan lampiran di kertas F4 atau A4, lanskap atau potret, atau menyimpannya sebagai PDF.
- Mengekspor data ke Excel sebagai cadangan, lalu mengunggahnya kembali.

# Perlu internet atau tidak?

- Membuka aplikasi memerlukan internet.
- Setelah terbuka, mengisi ATP dan RPP serta mencetak dapat dilanjutkan tanpa sinyal selama halaman tidak dimuat ulang.
- Langkah Materi memerlukan internet karena memakai Claude ai dan layanan penerbitan seperti Blogger.',
  audience = 'Guru SD/MI, SMP/MTs, SMA/MA, dan SMK/MAK yang menyusun ATP, RPP, dan materi ajar Kurikulum Merdeka.',
  features_text = 'Empat langkah dalam satu aplikasi: ATP, RPP, Materi, Cetak
ATP disusun dari template Excel berisi CP, TP, dan RPP
RPP Deep Learning dengan editor tabel
Lampiran 1 sampai 4 dengan gambar atau thumbnail video
Prompt materi ajar untuk Claude ai, tautannya masuk ke Lampiran RPP
Cetak F4 atau A4 dengan kop surat, atau simpan sebagai PDF
Ekspor dan impor Excel, data tersimpan di peramban Anda',
  limitations_md = 'Isi ATP dan RPP berasal dari data yang Anda unggah dan isi sendiri, bukan dibuat oleh aplikasi.
Prompt materi disalin ke Claude ai, sehingga ketentuan layanan itu berlaku untuk bagian tersebut.
Data guru tersimpan di peramban, jadi ekspor ke Excel secara berkala.
Alat ini tidak menggantikan dokumen resmi sekolah.',
  faq_text = 'Apakah perlu akun? | Tidak, alat berjalan di peramban Anda.
Apakah ATP dan RPP dibuat oleh AI? | Tidak. Isinya berasal dari Excel dan isian Anda. AI hanya dipakai di langkah Materi, lewat prompt yang Anda salin sendiri.
Apakah perlu internet? | Perlu untuk membuka aplikasi. Setelah terbuka, ATP, RPP, dan cetak dapat dilanjutkan tanpa sinyal selama halaman tidak dimuat ulang. Langkah Materi memerlukan internet.
Apakah langkah Materi wajib? | Tidak. Anda bisa langsung dari RPP ke Cetak.
Bagaimana agar pekerjaan tidak hilang? | Data tersimpan otomatis di peramban. Ekspor ke Excel untuk cadangan, lalu unggah kembali bila berganti perangkat.',
  seo_description = 'Susun ATP, RPP Deep Learning Kurikulum Merdeka, dan materi ajar dalam satu alur, lalu cetak F4 atau A4. Gratis, tanpa akun.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'lesson-planner';

UPDATE applications SET
  tagline = 'Isi data soal sekali, cetak naskah soal, kartu soal, kisi-kisi, dan lampiran.',
  summary = 'Assessment Studio membantu guru menyusun naskah soal, kartu soal, kisi-kisi, dan lampiran dari satu data soal tanpa akun. Empat langkah: Identitas, Data Master, Data Soal, Cetak.',
  description_md = '# Yang bisa dilakukan

- Mengisi data soal sekali, lalu mencetak naskah soal, kartu soal, kisi-kisi, dan lampiran.
- Mengisi lewat template Excel, Word, atau teks: unduh, isi, lalu unggah kembali.
- Menulis soal pilihan ganda, pilihan ganda kompleks (MCMA), dan benar/salah, lengkap dengan kunci dan skor.
- Menambahkan satu foto pendukung pada soal dengan unggah dari perangkat.
- Memasang logo dan kop dokumen sekolah dengan pratinjau langsung.
- Memeriksa sebaran soal dengan analitik pendekatan Deep Learning.
- Mencetak di kertas A4 portrait atau landscape, atau menyimpannya sebagai PDF.

# Perlu internet atau tidak?

- Membuka aplikasi memerlukan internet.
- Setelah terbuka, mengisi data dan mencetak dapat dilanjutkan tanpa sinyal selama halaman tidak dimuat ulang.
- Tab Buat dengan AI hanya menyiapkan prompt. Anda menyalinnya ke AI pilihan sendiri.',
  audience = 'Guru SD/MI, SMP/MTs, SMA/MA, dan SMK/MAK yang menyusun soal, kisi-kisi, dan kartu soal Kurikulum Merdeka.',
  features_text = 'Satu data soal untuk naskah soal, kartu soal, kisi-kisi, dan lampiran
Impor dan ekspor Excel, Word, atau teks, lengkap dengan template
Tiga bentuk soal: pilihan ganda, MCMA, dan benar/salah
Foto soal dan logo sekolah diunggah dari perangkat
Kop dokumen dengan pratinjau langsung
Analitik sebaran soal pendekatan Deep Learning
Cetak A4 portrait atau landscape, atau simpan sebagai PDF',
  limitations_md = 'Isi soal, kisi-kisi, dan indikator berasal dari data yang Anda isi atau unggah sendiri, bukan dibuat oleh aplikasi.
Foto dan logo hanya lewat unggah dari perangkat, dan tidak ikut di file Excel atau teks.
Audio, video, tautan gambar, dan kode embed tidak didukung.
Data guru tersimpan di peramban, jadi ekspor ke Excel secara berkala.
Alat ini tidak menggantikan dokumen resmi sekolah.',
  faq_text = 'Apakah perlu akun? | Tidak, alat berjalan di peramban Anda.
Bagaimana cara mulai paling mudah? | Tekan Impor / Ekspor, unduh template, isi, lalu unggah kembali. Setelah itu buka Cetak.
Apakah ada identitas sekolah bawaan? | Tidak. Anda mengisi nama sekolah, kop, logo, dan data guru sendiri.
Bagaimana menambah gambar pada soal? | Buka Data Soal, tekan Edit pada soal, lalu unggah foto dari perangkat.
Apakah perlu internet? | Perlu untuk membuka aplikasi. Setelah terbuka, mengisi data dan mencetak dapat dilanjutkan tanpa sinyal selama halaman tidak dimuat ulang.
Bagaimana agar pekerjaan tidak hilang? | Data tersimpan otomatis di peramban. Ekspor ke Excel untuk cadangan, lalu unggah kembali bila berganti perangkat.',
  seo_description = 'Isi data soal sekali, cetak naskah soal, kartu soal, kisi-kisi, dan lampiran Kurikulum Merdeka. Gratis, tanpa akun.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'assessment-studio';
