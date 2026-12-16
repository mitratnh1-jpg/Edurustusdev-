# Migrasi 0029: ukuran jawaban murid di metrik biaya

Berkas: `migrations/0029_edu_biaya_jawaban.sql`. Menambah satu kolom ke `edu_metrics`. Tabel lain tidak berubah.

- `attempt_bytes`: perkiraan byte D1 yang dipakai `edu_attempts` (panjang kolom `result` ditambah 300 byte per baris). Diisi cron harian 02.00 WIB. Panel Biaya kini menjumlahkannya dengan cadangan saat menaksir biaya D1, dan membaca catatan harian ini alih-alih memindai seluruh tabel tiap dibuka.

```sql
ALTER TABLE edu_metrics ADD COLUMN attempt_bytes INTEGER NOT NULL DEFAULT 0;
```

## Menerapkan

```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

Atau tempel SQL di atas di console D1 (Cloudflare → D1 → rutusdev-edu → Console). Jalankan sekali saja; `ADD COLUMN` gagal bila kolom sudah ada.

## Rollback

```sql
ALTER TABLE edu_metrics DROP COLUMN attempt_bytes;
```
Setelah rollback, Worker versi ini gagal menulis metrik harian. Kembalikan juga Worker ke versi sebelumnya.
