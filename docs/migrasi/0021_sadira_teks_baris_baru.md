# Migrasi 0021: memulihkan baris baru teks katalog SADIRA

Berkas: `migrations/0021_sadira_teks_baris_baru.sql`.

## Masalah

Saat SQL migrasi 0020 ditempel di Console D1, baris baru di dalam teks hilang. Akibatnya halaman `/apps/sadira/` menampilkan deskripsi sebagai satu paragraf berisi tanda `##` mentah, daftar fitur menyatu, dan FAQ tidak terpecah. Migrasi ini menulis ulang `description_md`, `features_text`, dan `faq_text` dengan `char(10)` sebagai baris baru. Tidak ada teks literal yang melintasi baris, jadi aman ditempel walau console meratakan baris. Tidak ada tabel atau kolom baru.

## Pemeriksaan dan cadangan sebelum migrasi

```sql
SELECT slug, description_md, features_text, faq_text FROM applications WHERE slug = 'sadira';
```

Simpan hasilnya untuk rollback.

## Menerapkan

Di Codespace jalankan `npm run d1:migrate`. Untuk cara manual, buka Cloudflare → D1 → `rutusdev-edu` → Console, tempel seluruh SQL berikut, lalu jalankan:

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
    '- **SADIRA PRO** dikelola terpusat oleh Rutusdev Edu memakai Supabase. Guru mendaftar, diverifikasi Admin Pusat, lalu hanya mengelola kelas yang ditugaskan. Nomor antrean diterbitkan secara atomik di database.' ||
    char(10) ||
    '- **SADIRA MANDIRI** dipasang guru pada akun Google miliknya dengan Google Sheets dan Apps Script. Data tetap di spreadsheet guru dan tidak masuk ke database PRO.' ||
    char(10) ||
    char(10) ||
    'Portal SADIRA hanya menjadi pintu masuk. Tidak ada sinkronisasi otomatis antara kedua jalur; perpindahan dari MANDIRI ke PRO dilakukan melalui ekspor/impor yang disengaja.' ||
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
    'PRO: isolasi data per sekolah dengan Row Level Security' ||
    char(10) ||
    'MANDIRI: instalasi di Google Sheets dan Apps Script milik guru' ||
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
  faq_text =
    'Apa beda PRO dan MANDIRI? | PRO dikelola Rutusdev Edu di Supabase dengan verifikasi guru. MANDIRI dipasang dan dikelola guru di Google Apps Script dan Sheets miliknya.' ||
    char(10) ||
    'Apakah data MANDIRI masuk ke database PRO? | Tidak. Kedua jalur memakai database terpisah tanpa sinkronisasi otomatis.' ||
    char(10) ||
    'Apakah orang tua perlu akun? | Tidak. Orang tua memindai QR sesi dan menyimpan tautan tiket pribadinya.' ||
    char(10) ||
    'Data apa yang diminta dari orang tua? | Hanya label opsional seperti inisial dan persetujuan pemberitahuan privasi.' ||
    char(10) ||
    'Bagaimana mencegah nomor ganda? | PRO memakai transaksi PostgreSQL dengan penguncian baris dan constraint unik; MANDIRI memakai LockService.' ||
    char(10) ||
    'Apakah SADIRA gratis? | MANDIRI gratis dari Rutusdev Edu dengan kuota Google tetap berlaku. Paket PRO diumumkan terpisah.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'sadira';
```

## Memeriksa hasil

```sql
SELECT instr(description_md, char(10)) > 0 AS ada_baris_baru, length(features_text) - length(replace(features_text, char(10), '')) + 1 AS jumlah_fitur FROM applications WHERE slug = 'sadira';
```

Hasil yang benar: `ada_baris_baru = 1` dan `jumlah_fitur = 10`. Buka `/apps/sadira/` dan pastikan subjudul, daftar, dan FAQ tampil rapi. Bila halaman masih lama, tunggu cache publik habis atau bersihkan cache dari panel admin.

## Rollback

Jalankan `UPDATE applications SET description_md = ?, features_text = ?, faq_text = ? WHERE slug = 'sadira';` dengan nilai dari cadangan. Rollback tidak diperlukan untuk keamanan data karena migrasi hanya mengubah teks tampilan.
