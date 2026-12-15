# Migrasi 0020: SADIRA PRO dan MANDIRI

Berkas: `migrations/0020_sadira_pro_mandiri.sql`. Migrasi ini hanya memperbarui teks katalog aplikasi `sadira` di tabel `applications` (tagline, ringkasan, deskripsi, fitur, batasan, FAQ, versi, SEO) agar sesuai dengan portal dua jalur. Tidak ada tabel, kolom, indeks, atau data pengguna baru di D1. Data SADIRA PRO berada di Supabase, data MANDIRI di Google Sheets milik guru.

## Pemeriksaan dan cadangan sebelum migrasi

```sql
SELECT * FROM applications WHERE slug = 'sadira';
```

Simpan hasilnya. Bila tidak ada baris, migrasi tidak mengubah apa pun; jalankan migrasi 0019 terlebih dahulu.

## Menerapkan

Di Codespace jalankan `npm run d1:migrate`. Untuk cara manual, buka Cloudflare → D1 → `rutusdev-edu` → Console, tempel seluruh SQL berikut, lalu jalankan:

```sql
UPDATE applications SET
  tagline = 'Antrean digital pengambilan rapor dengan dua jalur: PRO terkelola atau MANDIRI di Google Apps Script.',
  summary = 'Pilih SADIRA PRO yang dikelola Rutusdev Edu di Supabase, atau pasang SADIRA MANDIRI di Google Sheets dan Apps Script milik guru. Kedua jalur memakai backend, database, dan akun yang terpisah.',
  description_md = '# Sistem Antrean Digital Pengambilan Rapor

SADIRA membantu sekolah mengatur antrean pengambilan rapor per kelas. Orang tua memindai QR sesi di lokasi, menerima nomor tiket tanpa membuat akun, lalu memantau posisi antrean dari ponsel. Guru membuat sesi, menampilkan QR, memanggil antrean, dan menutup sesi.

## Dua jalur layanan

- **SADIRA PRO** dikelola terpusat oleh Rutusdev Edu memakai Supabase. Guru mendaftar, diverifikasi Admin Pusat, lalu hanya mengelola kelas yang ditugaskan. Nomor antrean diterbitkan secara atomik di database.
- **SADIRA MANDIRI** dipasang guru pada akun Google miliknya dengan Google Sheets dan Apps Script. Data tetap di spreadsheet guru dan tidak masuk ke database PRO.

Portal SADIRA hanya menjadi pintu masuk. Tidak ada sinkronisasi otomatis antara kedua jalur; perpindahan dari MANDIRI ke PRO dilakukan melalui ekspor/impor yang disengaja.

## Alur antrean

1. Guru membuat sesi untuk kelas dan tanggal tertentu dengan masa berlaku.
2. Sistem menampilkan QR yang mengarah ke sesi aktif dengan kode sesi acak.
3. Orang tua mengisi label opsional, menyetujui pemberitahuan privasi, lalu meminta tiket.
4. Server memvalidasi sesi, mencegah duplikasi, dan menerbitkan nomor unik.
5. Guru memanggil tiket berikutnya dan memperbarui status.
6. Guru menutup sesi; pendaftaran baru ditolak.',
  audience = 'Sekolah, guru, wali kelas, petugas sekolah, dan orang tua yang mengikuti antrean pengambilan rapor.',
  features_text = 'Portal pemilihan jalur PRO atau MANDIRI dengan penjelasan yang jelas
PRO: registrasi guru, verifikasi Admin Pusat, dan penugasan kelas
PRO: isolasi data per sekolah dengan Row Level Security
MANDIRI: instalasi di Google Sheets dan Apps Script milik guru
QR per sesi dengan kode acak dan masa berlaku
Orang tua mengambil tiket tanpa akun dan tanpa nama lengkap
Nomor antrean unik per sesi tanpa nomor ganda saat pendaftaran serentak
Status tiket: menunggu, dipanggil, dilayani, selesai, dilewati, dibatalkan
Jeda, buka lagi, dan tutup sesi
Penghapusan data sesuai masa retensi',
  limitations_md = 'SADIRA PRO memerlukan proyek Supabase yang dikonfigurasi Rutusdev Edu; paket, harga, SLA, dan batas pemakaian diumumkan terpisah. SADIRA MANDIRI memerlukan akun Google, Spreadsheet privat, dan deployment Apps Script milik guru; kuota, akses, cadangan, dan retensi menjadi tanggung jawab pemilik deployment. Status antrean diperbarui saat pengguna menekan tombol perbarui, bukan otomatis. Kode sesi membatasi pendaftaran secara praktis tetapi bukan bukti lokasi.',
  faq_text = 'Apa beda PRO dan MANDIRI? | PRO dikelola Rutusdev Edu di Supabase dengan verifikasi guru. MANDIRI dipasang dan dikelola guru di Google Apps Script dan Sheets miliknya.
Apakah data MANDIRI masuk ke database PRO? | Tidak. Kedua jalur memakai database terpisah tanpa sinkronisasi otomatis.
Apakah orang tua perlu akun? | Tidak. Orang tua memindai QR sesi dan menyimpan tautan tiket pribadinya.
Data apa yang diminta dari orang tua? | Hanya label opsional seperti inisial dan persetujuan pemberitahuan privasi.
Bagaimana mencegah nomor ganda? | PRO memakai transaksi PostgreSQL dengan penguncian baris dan constraint unik; MANDIRI memakai LockService.
Apakah SADIRA gratis? | MANDIRI gratis dari Rutusdev Edu dengan kuota Google tetap berlaku. Paket PRO diumumkan terpisah.',
  version = '2.0.0',
  seo_title = 'SADIRA — Antrean Pengambilan Rapor PRO dan MANDIRI | Rutusdev Edu',
  seo_description = 'Pilih SADIRA PRO terkelola atau SADIRA MANDIRI di Google Apps Script untuk antrean pengambilan rapor dengan QR sesi dan tiket tanpa akun.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'sadira';
```

Bila memakai console manual, catat migrasi agar `wrangler d1 migrations apply` tidak menjalankannya ulang:

```sql
INSERT INTO d1_migrations (name) VALUES ('0020_sadira_pro_mandiri.sql');
```

Lewati perintah pencatatan di atas bila migrasi dijalankan memakai `npm run d1:migrate`.

## Mengembalikan

Jalankan ulang blok SQL pada bagian **Menerapkan** di `docs/migrasi/0019_sadira_tersedia.md`. Blok tersebut memakai `ON CONFLICT(slug) DO UPDATE` sehingga teks katalog kembali ke versi 1.0.0 tanpa mengubah ID atau relasi artikel/panduan. Bila sebelumnya ada perubahan manual pada baris `sadira`, pulihkan dari hasil `SELECT` yang disimpan sebelum migrasi.

Setelah menerapkan atau mengembalikan, cache halaman publik diperbarui otomatis sesuai mekanisme cache yang ada; buka `/apps/sadira/` untuk memeriksa.
