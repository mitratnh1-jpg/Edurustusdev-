-- Memperbarui keterangan aplikasi Lesson Planner sesuai versi terbaru (Perangkat Ajar Terpadu: ATP, RPP, Materi, Cetak).
UPDATE applications SET
  tagline = 'Susun ATP, RPP, dan materi ajar dalam satu alur terpadu, lalu cetak siap pakai.',
  summary = 'Lesson Planner memudahkan guru membuat ATP (Alur Tujuan Pembelajaran), RPP Deep Learning Kurikulum Merdeka beserta lampiran, dan materi ajar dalam satu jalur terintegrasi. Empat langkah: ATP, RPP, Materi, Cetak.',
  description_md = 'Lesson Planner adalah alat gratis untuk guru SD/MI, SMP/MTs, SMA/MA, dan SMK/MAK yang ingin menyusun **perangkat ajar Kurikulum Merdeka** dalam satu jalur yang saling terhubung. Alur Tujuan Pembelajaran (ATP), Rencana Pelaksanaan Pembelajaran (RPP) atau modul ajar, materi ajar, dan dokumen cetak dikerjakan di satu tempat, sehingga data identitas, tujuan pembelajaran, dan tautan tidak perlu diketik ulang.

## Satu jalur, empat langkah

1. **ATP.** Isi identitas sekolah dan guru, lalu unggah template Excel berisi Capaian Pembelajaran (CP), Tujuan Pembelajaran (TP), dan RPP. Aplikasi menyusun Alur Tujuan Pembelajaran dan daftar unit pembelajaran secara otomatis.
2. **RPP.** Lengkapi RPP Deep Learning untuk tiap unit: kegiatan awal (Mindful Learning), kegiatan inti (Memahami, Meaningful, dan Aplikasi, Joyful), penutup, asesmen awal, proses, dan akhir, serta pengayaan dan remedial. Seluruh isi bisa diubah lewat editor tabel RPP.
3. **Materi (opsional).** Isi formulir bertahap untuk menghasilkan prompt materi ajar atau slide interaktif. Salin prompt ke AI pilihan Anda, terbitkan hasilnya (misalnya lewat Blogger), lalu tempel tautannya agar otomatis masuk ke Lampiran RPP.
4. **Cetak.** Periksa pratinjau yang sama dengan hasil cetak, lalu cetak atau simpan sebagai PDF.

## Dokumen yang dihasilkan

- Alur Tujuan Pembelajaran (ATP) per mata pelajaran, kelas, dan fase.
- RPP atau modul ajar lengkap dengan lembar pengesahan.
- Lampiran 1 sampai 4: materi pembelajaran, LKPD, rubrik observasi dengan kriteria ketercapaian (KKTP), dan tabel rekap nilai murid.
- Foto lampiran yang diunggah sendiri, misalnya tangkapan layar materi atau LKPD.
- Kop surat, logo sekolah, dan watermark yang bisa diatur.

## Kertas dan penyimpanan

Ukuran cetak yang tersedia adalah F4 atau Folio dan A4, masing-masing lanskap atau potret. Data dan foto tersimpan otomatis di peramban Anda dan tidak dikirim ke server kami. Anda bisa mengekspor data ke Excel kapan saja, lalu mengunggahnya kembali untuk melanjutkan pekerjaan.

## Cara memulai

Buka alat, isi identitas sekolah dan guru, lalu unggah template Excel ATP dan RPP. Tidak perlu akun dan tidak ada biaya.',
  audience = 'Guru kelas dan guru mata pelajaran di SD/MI, SMP/MTs, SMA/MA, dan SMK/MAK yang menyusun ATP, RPP atau modul ajar, dan materi ajar Kurikulum Merdeka.',
  features_text = 'Alur terpadu ATP, RPP, Materi, dan Cetak dalam satu aplikasi
Menyusun Alur Tujuan Pembelajaran dari CP dan TP yang diunggah lewat Excel
RPP Deep Learning Kurikulum Merdeka: Mindful, Meaningful, dan Joyful Learning
Editor tabel RPP untuk mengubah seluruh isi dokumen
Lampiran 1 sampai 4: materi, LKPD, rubrik KKTP, dan rekap nilai
Unggah foto lampiran, disimpan di peramban dan ikut tercetak
Generator prompt materi ajar atau slide interaktif untuk AI pilihan Anda
Tautan materi otomatis masuk ke Lampiran RPP
Cetak F4 atau A4, lanskap atau potret, lengkap dengan kop surat dan watermark
Ekspor dan impor Excel untuk mencadangkan atau melanjutkan pekerjaan
Gratis, tanpa akun, data tersimpan hanya di peramban Anda',
  limitations_md = 'Isi ATP dan RPP berasal dari data yang Anda unggah dan isi sendiri, bukan dari kecerdasan buatan di dalam aplikasi. Guru perlu menyesuaikan dengan capaian pembelajaran, kurikulum, dan kondisi kelas. Prompt materi ajar disalin ke layanan AI pilihan Anda, sehingga ketentuan layanan itu berlaku untuk bagian tersebut. Data tersimpan di peramban perangkat ini, jadi ekspor ke Excel secara berkala untuk cadangan. Alat ini tidak menggantikan dokumen resmi sekolah.',
  faq_text = 'Apa itu Lesson Planner? | Alat gratis untuk menyusun ATP, RPP Deep Learning Kurikulum Merdeka, dan materi ajar dalam satu alur terintegrasi, lalu mencetaknya.
Apakah perlu akun? | Tidak. Alat berjalan di peramban Anda tanpa akun.
Apakah data saya dikirim ke server? | Tidak. Data dan foto lampiran hanya tersimpan di peramban ini dan dapat dihapus kapan saja.
Apakah ATP dan RPP dibuat oleh AI? | Tidak. Isinya berasal dari data Excel dan isian Anda. Untuk materi ajar, aplikasi hanya menyiapkan prompt yang Anda salin ke AI pilihan sendiri.
Jenjang apa saja yang didukung? | SD/MI, SMP/MTs, SMA/MA, dan SMK/MAK.
Apakah bisa dicetak di kertas F4? | Bisa. Tersedia F4 dan A4, lanskap atau potret, serta simpan sebagai PDF.
Bagaimana agar pekerjaan tidak hilang? | Data tersimpan otomatis di peramban. Ekspor ke Excel untuk cadangan lalu unggah kembali bila berganti perangkat.',
  version = '0.2.0',
  seo_title = 'Lesson Planner: Buat ATP, RPP, dan Materi Ajar Terpadu | Rutusdev Edu',
  seo_description = 'Susun ATP, RPP Deep Learning Kurikulum Merdeka, dan materi ajar dalam satu alur, lalu cetak F4 atau A4. Gratis, tanpa akun, data tersimpan di peramban.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'lesson-planner';
