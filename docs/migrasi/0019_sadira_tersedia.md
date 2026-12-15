# Migrasi 0019: SADIRA multi-instance tersedia

Berkas: `migrations/0019_sadira_tersedia.sql`. Migrasi ini menerbitkan atau memperbarui metadata SADIRA pada katalog `applications`. Tidak ada tabel, indeks, API, akun guru, atau penyimpanan URL pengguna baru di D1.

## Pemeriksaan sebelum migrasi

Periksa apakah slug `sadira` sudah ada dan simpan hasilnya sebelum menerapkan migrasi. Ini penting agar rollback dapat memulihkan row dan tautan terkait bila data lama sudah ada:

```sql
SELECT * FROM applications WHERE slug = 'sadira';

SELECT 'articles' AS source_table, id, related_application_id
FROM articles
WHERE related_application_id = (SELECT id FROM applications WHERE slug = 'sadira')
UNION ALL
SELECT 'guides' AS source_table, id, related_application_id
FROM guides
WHERE related_application_id = (SELECT id FROM applications WHERE slug = 'sadira');
```

Salin/ekspor seluruh hasil ke tempat aman. Bila tidak ada row `sadira`, rollback cukup menghapus entri baru seperti bagian di bawah.

## Menerapkan

Di Codespace, setelah file patch berada di repo, jalankan `npm run d1:migrate`. Untuk console manual, buka Cloudflare → D1 → `rutusdev-edu` → Console, tempel seluruh SQL berikut, lalu jalankan:

```sql
INSERT INTO applications (
  id, title, slug, tagline, summary, description_md, audience, features_text,
  limitations_md, faq_text, status, availability, category_id, launch_url,
  version, sort_order, featured, published_at, seo_title, seo_description
) VALUES (
  'app-sadira',
  'SADIRA',
  'sadira',
  'Antrean digital per kelas dengan deployment mandiri bagi guru dan sekolah.',
  'Guru atau sekolah menghubungkan deployment Google Apps Script milik sendiri melalui Rutusdev Edu. Data antrean dan Google Sheets tetap terpisah pada setiap deployment.',
  '# Sistem Antrean Digital Pengambilan Rapor

SADIRA membantu guru dan sekolah mengatur antrean pengambilan rapor per kelas. Setiap guru atau sekolah menyiapkan Google Apps Script dan Google Sheets miliknya sendiri, lalu menyimpan URL deployment sebagai konfigurasi terpisah di launcher Rutusdev Edu. Data antrean tidak disimpan di server Rutusdev Edu.

## Alur penggunaan

1. Pengelola menyiapkan Google Spreadsheet, kelas, akun wali kelas, dan kode kegiatan untuk deployment miliknya.
2. Petugas membagikan QR atau alamat Web App kepada wali murid yang sudah tiba di sekolah.
3. Wali murid mengisi kode kegiatan, kelas, nama wali, dan nama siswa untuk memperoleh nomor antrean.
4. Wali kelas memanggil antrean berikutnya, mengulang panggilan, melewati nomor, atau menandai pelayanan selesai.
5. Wali murid membuka tautan tiket pribadi dan memperbarui status saat diperlukan.

## Model multi-instance

Satu halaman SADIRA di Rutusdev Edu dapat menyimpan beberapa URL deployment dengan nama konfigurasi berbeda pada browser perangkat tersebut. Guru A dan Guru B dapat memakai Apps Script serta Spreadsheet masing-masing. Konfigurasi launcher tersimpan lokal di browser, tidak tersinkron ke perangkat lain, dan tidak menyimpan PIN.

## Teknologi

Antrean berjalan pada Google Apps Script dan Google Sheets yang dikelola setiap guru/sekolah. Rutusdev Edu menyediakan halaman katalog, panduan, launcher, serta pembuatan kode QR di browser. Wali murid dan guru membuka Web App deployment yang dipilih.',
  'Guru, sekolah, wali kelas, petugas sekolah, dan wali murid yang mengikuti antrean pengambilan rapor.',
  'Antrean terpisah untuk setiap kelas dan deployment
Setiap guru atau sekolah dapat memakai Apps Script dan Google Sheets miliknya sendiri
Beberapa URL deployment dapat dikelola dari launcher SADIRA di Rutusdev Edu
Konfigurasi launcher tersimpan lokal di browser perangkat
Pendaftaran wali murid lewat ponsel setelah tiba di sekolah
Tiket digital dengan tautan pribadi dan pembaruan status manual
Dashboard wali kelas hanya untuk kelas yang ditugaskan
Panggil berikutnya, panggil ulang, lewati, dan tandai selesai
Kode QR deployment dibuat di browser tanpa layanan QR pihak ketiga',
  'Memerlukan akun Google, Google Spreadsheet privat, dan deployment Google Apps Script mandiri untuk setiap guru/sekolah. URL deployment disimpan lokal pada browser; tidak tersinkron antarperangkat atau akun Rutusdev Edu. Antrean, URL tiket, dan tindakan guru memakai kuota Apps Script/Sheets pemilik deployment. Kode kegiatan membatasi pendaftaran secara praktis, tetapi bukan bukti lokasi yang kuat. Sekolah bertanggung jawab atas persetujuan, akses, keamanan, dan retensi data. Jangan menyimpan data sensitif yang tidak diperlukan dan jangan membuat Spreadsheet menjadi publik.',
  'Apakah semua guru memakai satu database? | Tidak. Setiap guru atau sekolah dapat menghubungkan Apps Script dan Google Sheets miliknya sendiri; data antar-deployment terpisah.
Apakah SADIRA berjalan di server Rutusdev Edu? | Tidak. Rutusdev Edu menyediakan katalog, launcher, panduan, dan QR lokal. Antrean berjalan pada Google Apps Script dan Sheets milik pengelola.
Apakah konfigurasi tersimpan di akun Rutusdev Edu? | Tidak. URL tersimpan di browser/perangkat yang digunakan dan perlu dimasukkan kembali bila berganti perangkat.
Apakah wali murid perlu memasang aplikasi? | Tidak. Wali murid membuka Web App lewat browser ponsel.
Apakah Spreadsheet perlu dibuat publik? | Tidak. Spreadsheet tetap privat; Web App mengaksesnya sesuai otorisasi pemilik deployment.
Apakah perlu menyiapkan URL Web App? | Ya. Setiap pengelola melakukan deployment Apps Script sendiri, lalu menyimpan URL /exec di launcher SADIRA.',
  'published', 'available', 'pil-teacher-tools', '/tools/sadira/',
  '1.0.0', 6, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'),
  'SADIRA — Antrean Digital Multi-Instance | Rutusdev Edu',
  'Hubungkan deployment Google Apps Script mandiri untuk guru atau sekolah, kelola konfigurasi di Rutusdev Edu, dan bagikan antrean melalui tautan atau QR.'
)
ON CONFLICT(slug) DO UPDATE SET
  title = excluded.title,
  tagline = excluded.tagline,
  summary = excluded.summary,
  description_md = excluded.description_md,
  audience = excluded.audience,
  features_text = excluded.features_text,
  limitations_md = excluded.limitations_md,
  faq_text = excluded.faq_text,
  status = excluded.status,
  availability = excluded.availability,
  category_id = excluded.category_id,
  launch_url = excluded.launch_url,
  published_at = CASE WHEN applications.published_at IS NULL OR applications.published_at > excluded.published_at THEN excluded.published_at ELSE applications.published_at END,
  version = excluded.version,
  sort_order = excluded.sort_order,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now');
```

## Mengembalikan

Jika slug `sadira` tidak ada sebelum migrasi, jalankan:

```sql
DELETE FROM applications WHERE slug = 'sadira';
```

Jika row `sadira` telah ada sebelum migrasi, jangan hanya menghapusnya. Pulihkan row `applications` dari hasil ekspor sebelum migrasi (semua kolom), lalu pulihkan referensi konten yang tercatat. Contoh pola pemulihan setelah row lama dimasukkan kembali:

```sql
UPDATE articles
SET related_application_id = '<ID_APLIKASI_LAMA>'
WHERE id IN ('<ID_ARTIKEL_YANG_TERCATAT_SEBELUM_MIGRASI>');

UPDATE guides
SET related_application_id = '<ID_APLIKASI_LAMA>'
WHERE id IN ('<ID_PANDUAN_YANG_TERCATAT_SEBELUM_MIGRASI>');
```

Ganti placeholder dengan ID dari ekspor sebelum migrasi. File launcher dan Apps Script tidak dihapus oleh rollback D1.
