# Migrasi 0023: katalog SADIRA tanpa rincian rekening

Berkas: `migrations/0023_sadira_tanpa_rekening.sql`.

## Tujuan

Teks katalog `/apps/sadira/` tidak lagi memuat nama bank, nama pemilik, dan nomor rekening. Cukup disebut "rekening bank admin Rutusdev Edu yang tertera di tagihan". Rincian rekening hanya tampil di tagihan pada Panel guru SADIRA PRO. Kolom yang diubah: `description_md`, `features_text`, `limitations_md`, `faq_text`. Tidak ada tabel atau kolom baru.

Baris baru ditulis dengan `char(10)`, sehingga SQL aman ditempel di Console D1.

## Cadangan sebelum migrasi

```sql
SELECT description_md, features_text, limitations_md, faq_text FROM applications WHERE slug = 'sadira';
```

## Menerapkan

`npm run d1:migrate`, atau tempel SQL berikut di Cloudflare → D1 → `rutusdev-edu` → Console:

```sql
UPDATE applications SET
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
    '- Guru membuat tagihan di Panel guru, lalu transfer ke **rekening bank admin Rutusdev Edu** yang tertera di tagihan, dengan nominal persis sesuai tagihan (sudah termasuk kode unik) dan kode tagihan SDR-… di berita transfer.' ||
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
    'PRO: Rp50.000 per sesi antrean satu kelas, bayar lewat transfer bank' ||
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
    'SADIRA PRO berbayar Rp50.000 per penggunaan (satu sesi antrean satu kelas) dan kuota baru aktif setelah Admin Pusat memverifikasi transfer bank. Tagihan yang belum dibayar kedaluwarsa setelah 72 jam. SADIRA MANDIRI memerlukan akun Google, Spreadsheet privat, dan deployment Apps Script milik guru; kuota, akses, cadangan, dan retensi menjadi tanggung jawab pemilik deployment. Status antrean diperbarui saat pengguna menekan tombol perbarui, bukan otomatis. Kode sesi membatasi pendaftaran secara praktis tetapi bukan bukti lokasi.',
  faq_text =
    'Apa beda PRO dan MANDIRI? | PRO dikelola Rutusdev Edu di database cloud dengan verifikasi guru. MANDIRI dipasang dan dikelola guru di Google Apps Script dan Sheets miliknya.' ||
    char(10) ||
    'Berapa harga SADIRA PRO? | Rp50.000 per penggunaan. Satu penggunaan adalah satu sesi antrean pengambilan rapor untuk satu kelas.' ||
    char(10) ||
    'Bagaimana cara membayar PRO? | Buat tagihan di Panel guru, lalu transfer ke rekening bank admin Rutusdev Edu yang tertera di tagihan dengan nominal persis, lalu tekan Saya sudah transfer.' ||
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
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'sadira';
```

## Verifikasi

```sql
SELECT instr(description_md || faq_text, '1390021407238') AS sebut_rekening FROM applications WHERE slug = 'sadira';
```

Hasil yang diharapkan: `0`.

## Rollback

Jalankan ulang `UPDATE` dengan nilai dari cadangan, atau jalankan lagi isi migrasi 0022. Migrasi ini hanya mengubah teks tampilan.
