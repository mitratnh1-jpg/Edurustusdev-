# Migrasi 0024: aplikasi Hadir di katalog

Berkas: `migrations/0024_hadir.sql`. Menambahkan (atau memperbarui) kartu aplikasi **Hadir** di katalog `applications` dengan tautan `/tools/hadir/`. Tidak ada tabel baru di D1. Data Hadir sendiri ada di database cloud (lihat `docs/HADIR.md`).

## Menerapkan

Jalankan `npm run d1:migrate`, atau buka Cloudflare → D1 → `rutusdev-edu` → Console, lalu tempel SQL berikut:

```sql
INSERT INTO applications (
  id, title, slug, tagline, summary, description_md, audience, features_text,
  limitations_md, faq_text, status, availability, category_id, launch_url,
  version, sort_order, featured, published_at, seo_title, seo_description
) VALUES (
  'app-hadir',
  'Hadir',
  'hadir',
  'Presensi, nilai, jurnal mengajar, dan tabungan kelas dalam satu akun guru.',
  'Hadir membantu guru mencatat kehadiran per pertemuan, mengelola nilai Kurikulum Merdeka, menulis jurnal mengajar, dan mencatat kas kelas. Data tersimpan di database cloud Rutusdev Edu dan hanya bisa dibuka pemilik akun.',
  '# Yang bisa dilakukan

- Mencatat presensi per pertemuan (hadir, sakit, izin, alpa, dispensasi) dan rekap bulanan.
- Mengelola nilai formatif, STS, dan SAS beserta deskripsi capaian Kurikulum Merdeka.
- Menulis jurnal mengajar yang terisi otomatis dari sesi presensi.
- Mencatat kas kelas dan tabungan siswa.
- Membuat tautan pantau pribadi untuk wali murid yang bisa diberi masa berlaku dan dicabut.
- Mencetak dokumen dengan kop sekolah dan mengekspor data.

Satu akun guru dipakai bersama untuk Hadir dan SADIRA PRO.',
  'Guru kelas, wali kelas, dan guru mata pelajaran semua jenjang.',
  'Presensi per pertemuan dan rekap bulanan
Nilai formatif, STS, SAS, dan deskripsi capaian
Jurnal mengajar otomatis
Kas kelas dan tabungan siswa
Tautan pantau wali murid dengan masa berlaku
Cetak dengan kop sekolah dan ekspor data',
  'Memerlukan akun guru (email atau Google). Data tersimpan di database cloud Rutusdev Edu; tiap guru hanya bisa membuka datanya sendiri. Tautan wali murid hanya bisa disalin saat dibuat. Skor risiko siswa adalah indikator pendamping bagi guru, bukan keputusan otomatis. Mode simulasi menyimpan data contoh di peramban saja.',
  'Apakah perlu akun? | Ya, akun guru. Bisa masuk dengan Google. Mode simulasi bisa dicoba tanpa akun.
Apakah akunnya sama dengan SADIRA PRO? | Ya. Satu akun guru Rutusdev Edu dipakai di Hadir dan SADIRA PRO.
Siapa yang bisa melihat data murid? | Hanya guru pemilik akun. Wali murid hanya melihat data anaknya lewat tautan pribadi yang dibuat guru.
Apakah tautan wali murid bisa dicabut? | Ya. Tautan punya masa berlaku dan bisa dicabut kapan saja.',
  'published', 'available', 'pil-teacher-tools', '/tools/hadir/',
  '1.0.0', 7, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'),
  'Hadir: Presensi, Nilai, dan Jurnal Guru | Rutusdev Edu',
  'Aplikasi guru untuk presensi, nilai Kurikulum Merdeka, jurnal mengajar, tabungan kelas, dan tautan pantau wali murid. Satu akun dengan SADIRA PRO.'
)
ON CONFLICT(slug) DO UPDATE SET
  title = excluded.title, tagline = excluded.tagline, summary = excluded.summary, description_md = excluded.description_md,
  audience = excluded.audience, features_text = excluded.features_text, limitations_md = excluded.limitations_md, faq_text = excluded.faq_text,
  status = excluded.status, availability = excluded.availability, category_id = excluded.category_id, launch_url = excluded.launch_url,
  version = excluded.version, seo_title = excluded.seo_title, seo_description = excluded.seo_description,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now');
```

## Rollback

```sql
DELETE FROM applications WHERE slug = 'hadir';
```

Setelah menerapkan atau rollback, tekan Simpan pada aplikasi mana pun di `/admin` (atau tunggu sekitar 5 menit) agar cache halaman publik diperbarui.
