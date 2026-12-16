# Migrasi 0027: istilah Lisensi PRO per Aplikasi di katalog

Berkas: `migrations/0027_lisensi_pro.sql`. Hanya mengubah teks `features_text` di tabel `applications`; tidak ada tabel atau kolom baru.

- **Kelima studio:** baris "Paket PRO: cadangan cloud …" (dari 0026) diganti menjadi "Versi PRO: Lisensi PRO per Aplikasi Rp20.000/bulan atau Paket PRO Terintegrasi …".
- **Hadir:** baris "Paket PRO: kelas tanpa batas …" diganti menjadi "Versi PRO: kelas tanpa batas lewat Lisensi PRO Hadir atau Paket PRO Terintegrasi …".

Baris "Paket Free: …" ikut menjadi "Versi Free: …" agar sepasang dengan "Versi PRO". Penggantian hanya berjalan bila teks lama masih ada, jadi aman dijalankan ulang. Harga di katalog D1 hanya teks penjelas; harga checkout selalu diambil dari database cloud (`edu.plans`).

## Cadangan sebelum migrasi

```sql
SELECT slug, features_text FROM applications WHERE slug IN ('hadir','lesson-planner','quiz-studio','assessment-studio','worksheet-studio','learning-media-studio');
```

## Menerapkan

```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

## Rollback

Kembalikan `features_text` dari hasil cadangan di atas dengan `UPDATE applications SET features_text = ... WHERE slug = ...`.
