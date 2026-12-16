# Migrasi 0028: metrik biaya dan rekonsiliasi R2 Edu PRO

Berkas: `migrations/0028_edu_biaya.sql`. Menambah dua tabel kecil; tidak mengubah tabel lain.

- `edu_metrics`: satu baris per hari (cron 02.00 WIB) berisi total byte R2 dan D1 milik Edu PRO, jumlah berkas, cadangan, guru yang punya data, pengumpul, jawaban 30 hari, kiriman bulan berjalan, serta hasil rekonsiliasi (objek R2 yatim yang dihapus dan baris berkas yang objeknya hilang). Disimpan 400 hari, sekitar 400 baris.
- `edu_kv`: kunci-nilai untuk kursor rekonsiliasi R2 (`r2_cursor`) dan asumsi biaya yang diatur admin (`cost_cfg`).

Aman dijalankan ulang (`IF NOT EXISTS`).

## Menerapkan

```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

## Rollback

```sql
DROP TABLE IF EXISTS edu_metrics;
DROP TABLE IF EXISTS edu_kv;
```
Panel Biaya di admin akan kosong sampai tabel dibuat lagi; fitur lain tidak terpengaruh.
