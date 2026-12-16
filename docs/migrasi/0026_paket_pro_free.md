# Migrasi 0026: katalog dengan pembedaan paket PRO dan paket Free

Berkas: `migrations/0026_paket_pro_free.sql`. Hanya mengubah teks katalog di tabel `applications`; tidak ada tabel atau kolom baru.

- **SADIRA:** teks katalog tidak lagi menyebut harga. Isinya menjelaskan dua pilihan: paket PRO (layanan terkelola, kuota dibeli di Akun Rutusdev Edu) dan paket Free (SADIRA MANDIRI di Google Apps Script). Kolom yang diubah: `seo_title`, `seo_description`, `tagline`, `summary`, `description_md`, `features_text`, `limitations_md`, `faq_text`.
- **Kelima studio:** `seo_description` memakai istilah "Versi Free"; `features_text` mendapat dua baris "Paket Free" dan "Paket PRO".
- **Hadir:** `features_text` mendapat dua baris "Paket Free: maksimal 2 kelas" dan "Paket PRO: kelas tanpa batas".

Baris studio dan Hadir hanya ditambah bila belum ada "Paket PRO:", jadi aman dijalankan ulang.

## Cadangan sebelum migrasi

```sql
SELECT slug, seo_title, seo_description, tagline, summary, description_md, features_text, limitations_md, faq_text FROM applications WHERE slug IN ('sadira','hadir','lesson-planner','quiz-studio','assessment-studio','worksheet-studio','learning-media-studio');
```

## Menerapkan

```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

## Rollback

Kembalikan nilai kolom dari hasil cadangan di atas dengan `UPDATE applications SET ... WHERE slug = ...`.
