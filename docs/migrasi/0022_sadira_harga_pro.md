# Migrasi 0022: harga dan pembayaran SADIRA PRO di katalog

Berkas: `migrations/0022_sadira_harga_pro.sql`.

## Tujuan

Menulis ulang teks katalog `/apps/sadira/` agar memuat harga SADIRA PRO (Rp50.000 per penggunaan, yaitu satu sesi antrean pengambilan rapor untuk satu kelas), jalur pembayaran transfer Bank Mandiri yang sama dengan halaman donasi, dan penjelasan idempotensi. Nama penyedia database tidak lagi disebut; teks memakai istilah "database cloud". Kolom yang diubah: `tagline`, `summary`, `description_md`, `features_text`, `limitations_md`, `faq_text`, `seo_description`. Tidak ada tabel atau kolom baru.

Baris baru ditulis dengan `char(10)` dan tidak ada teks literal yang melintasi baris, jadi aman ditempel di Console D1 walau console meratakan baris.

## Pemeriksaan dan cadangan sebelum migrasi

```sql
SELECT slug, tagline, summary, description_md, features_text, limitations_md, faq_text, seo_description FROM applications WHERE slug = 'sadira';
```

Simpan hasilnya untuk rollback.

## Menerapkan

Di Codespace jalankan `npm run d1:migrate`. Untuk cara manual, buka Cloudflare → D1 → `rutusdev-edu` → Console, tempel seluruh SQL berikut, lalu jalankan:

```sql
UPDATE applications SET
  tagline =
    'Antrean digital pengambilan rapor: PRO terkelola Rp50.000 per sesi atau MANDIRI gratis di Google Apps Script.',
  summary =
    'Pilih SADIRA PRO yang dikelola Rutusdev Edu di database cloud dengan biaya Rp50.000 per penggunaan, atau pasang SADIRA MANDIRI di Google Sheets dan Apps Script milik guru. Kedua jalur memakai server, database, dan akun yang terpisah.',
  description_md =
    '# Sistem Antrean Digital Pengambilan Rapor' ||
    char(10) ||
    char(10) ||
    'SADIRA membantu sekolah mengatur antrean pengambilan rapor per kelas. Orang tua memindai QR sesi di lokasi, menerima nomor tiket tanpa membuat akun, lalu memantau posisi antrean dari ponsel. Guru membuat sesi, menampilkan QR, memanggil antrean, dan menutup sesi.' ||
    char(10) ||
    char(10) ||
    '## Dua jalur layanan' ||
    char(10) ||
    char(10) ||
    '- **SADIRA PRO** dikelola terpusat oleh Rutusdev Edu di database cloud. Guru mendaftar, diverifikasi Admin Pusat, lalu hanya mengelola kelas yang ditugaskan. Nomor antrean diterbitkan secara atomik di database.' ||
    char(10) ||
    '- **SADIRA MANDIRI** dipasang guru pada akun Google miliknya dengan Google Sheets dan Apps Script. Data tetap di spreadsheet guru dan tidak masuk ke database PRO.' ||
    char(10) ||
    char(10) ||
    'Portal SADIRA hanya menjadi pintu masuk. Tidak ada sinkronisasi otomatis antara kedua jalur; perpindahan dari MANDIRI ke PRO dilakukan melalui ekspor/impor yang disengaja.' ||
    char(10) ||
    char(10) ||
    '## Harga dan pembayaran PRO' ||
    char(10) ||
    char(10) ||
    '- **Rp50.000 per penggunaan.** Satu penggunaan adalah satu sesi antrean pengambilan rapor untuk satu kelas. Kuota sekolah berkurang saat guru membuat sesi.' ||
    char(10) ||
    '- Guru membuat tagihan di Panel guru, lalu transfer ke **Bank Mandiri a.n. HENDRA SETIAWAN, no. rek 1390021407238** dengan nominal persis sesuai tagihan (sudah termasuk kode unik) dan kode tagihan SDR-… di berita transfer.' ||
    char(10) ||
    '- Admin Pusat mencocokkan nominal unik dengan mutasi rekening, lalu kuota aktif. Setiap tagihan dan pembuatan sesi memakai kunci idempoten, jadi tombol yang tertekan dua kali tidak membuat tagihan ganda atau memotong kuota dua kali.' ||
    char(10) ||
    char(10) ||
    '## Alur antrean' ||
    char(10) ||
    char(10) ||
    '1. Guru membuat sesi untuk kelas dan tanggal tertentu dengan masa berlaku.' ||
    char(10) ||
    '2. Sistem menampilkan QR yang mengarah ke sesi aktif dengan kode sesi acak.' ||
    char(10) ||
    '3. Orang tua mengisi label opsional, menyetujui pemberitahuan privasi, lalu meminta tiket.' ||
    char(10) ||
    '4. Server memvalidasi sesi, mencegah duplikasi, dan menerbitkan nomor unik.' ||
    char(10) ||
    '5. Guru memanggil tiket berikutnya dan memperbarui status.' ||
    char(10) ||
    '6. Guru menutup sesi; pendaftaran baru ditolak.',
  features_text =
    'Portal pemilihan jalur PRO atau MANDIRI dengan penjelasan yang jelas' ||
    char(10) ||
    'PRO: registrasi guru, verifikasi Admin Pusat, dan penugasan kelas' ||
    char(10) ||
    'PRO: Rp50.000 per sesi antrean satu kelas, bayar lewat transfer Bank Mandiri' ||
    char(10) ||
    'PRO: nominal unik per tagihan agar pembayaran mudah diverifikasi' ||
    char(10) ||
    'PRO: kunci idempoten mencegah tagihan ganda dan kuota terpotong dua kali' ||
    char(10) ||
    'PRO: isolasi data per sekolah dengan Row Level Security' ||
    char(10) ||
    'MANDIRI: instalasi gratis di Google Sheets dan Apps Script milik guru' ||
    char(10) ||
    'QR per sesi dengan kode acak dan masa berlaku' ||
    char(10) ||
    'Orang tua mengambil tiket tanpa akun dan tanpa nama lengkap' ||
    char(10) ||
    'Nomor antrean unik per sesi tanpa nomor ganda saat pendaftaran serentak' ||
    char(10) ||
    'Status tiket: menunggu, dipanggil, dilayani, selesai, dilewati, dibatalkan' ||
    char(10) ||
    'Jeda, buka lagi, dan tutup sesi' ||
    char(10) ||
    'Penghapusan data sesuai masa retensi',
  limitations_md =
    'SADIRA PRO berbayar Rp50.000 per penggunaan (satu sesi antrean satu kelas) dan kuota baru aktif setelah Admin Pusat memverifikasi transfer Bank Mandiri. Tagihan yang belum dibayar kedaluwarsa setelah 72 jam. SADIRA MANDIRI memerlukan akun Google, Spreadsheet privat, dan deployment Apps Script milik guru; kuota, akses, cadangan, dan retensi menjadi tanggung jawab pemilik deployment. Status antrean diperbarui saat pengguna menekan tombol perbarui, bukan otomatis. Kode sesi membatasi pendaftaran secara praktis tetapi bukan bukti lokasi.',
  faq_text =
    'Apa beda PRO dan MANDIRI? | PRO dikelola Rutusdev Edu di database cloud dengan verifikasi guru. MANDIRI dipasang dan dikelola guru di Google Apps Script dan Sheets miliknya.' ||
    char(10) ||
    'Berapa harga SADIRA PRO? | Rp50.000 per penggunaan. Satu penggunaan adalah satu sesi antrean pengambilan rapor untuk satu kelas.' ||
    char(10) ||
    'Bagaimana cara membayar PRO? | Buat tagihan di Panel guru, transfer ke Bank Mandiri a.n. HENDRA SETIAWAN no. rek 1390021407238 dengan nominal persis sesuai tagihan, lalu tekan Saya sudah transfer.' ||
    char(10) ||
    'Bagaimana jika tombol tertekan dua kali? | Setiap tagihan dan sesi memakai kunci idempoten, sehingga permintaan ulang mengembalikan hasil yang sama tanpa tagihan atau potongan kuota ganda.' ||
    char(10) ||
    'Apakah data MANDIRI masuk ke database PRO? | Tidak. Kedua jalur memakai database terpisah tanpa sinkronisasi otomatis.' ||
    char(10) ||
    'Apakah orang tua perlu akun? | Tidak. Orang tua memindai QR sesi dan menyimpan tautan tiket pribadinya.' ||
    char(10) ||
    'Data apa yang diminta dari orang tua? | Hanya label opsional seperti inisial dan persetujuan pemberitahuan privasi.' ||
    char(10) ||
    'Bagaimana mencegah nomor ganda? | PRO memakai transaksi database dengan penguncian baris dan constraint unik; MANDIRI memakai LockService.' ||
    char(10) ||
    'Apakah MANDIRI gratis? | Ya, MANDIRI gratis dari Rutusdev Edu dengan kuota Google tetap berlaku.',
  seo_description =
    'SADIRA PRO terkelola Rp50.000 per sesi antrean atau SADIRA MANDIRI gratis di Google Apps Script untuk antrean pengambilan rapor dengan QR sesi dan tiket tanpa akun.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'sadira';
```

## Verifikasi

```sql
SELECT tagline, instr(description_md, 'Rp50.000') > 0 AS ada_harga, instr(lower(description_md || faq_text || summary || limitations_md), 'supabase') AS sebut_penyedia FROM applications WHERE slug = 'sadira';
```

Hasil yang diharapkan: `ada_harga = 1` dan `sebut_penyedia = 0`. Buka `/apps/sadira/` dan pastikan bagian "Harga dan pembayaran PRO" tampil sebagai daftar, bukan teks mentah.

## Rollback

Jalankan `UPDATE applications SET tagline = ?, summary = ?, description_md = ?, features_text = ?, limitations_md = ?, faq_text = ?, seo_description = ? WHERE slug = 'sadira';` dengan nilai dari cadangan. Migrasi hanya mengubah teks tampilan, jadi tidak ada risiko data.
