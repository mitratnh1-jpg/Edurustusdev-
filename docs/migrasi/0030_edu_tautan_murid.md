# Migrasi 0030: tautan murid PRO

Berkas: `migrations/0030_edu_tautan_murid.sql`. Menambah tabel `edu_pages` untuk halaman murid yang di-host di `/s/<id>`. Tabel lain tidak berubah.

- `edu_pages`: satu baris per tautan murid (id 12 karakter acak, pemilik, aplikasi, judul, ukuran). Isi HTML disimpan di R2 dengan kunci `edu/pages/<id>.html`.

```sql
CREATE TABLE IF NOT EXISTS edu_pages (id TEXT PRIMARY KEY, uid TEXT NOT NULL, app TEXT NOT NULL, title TEXT NOT NULL, bytes INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS edu_pages_uid_idx ON edu_pages (uid, updated_at);
```

## Menerapkan

Worker membuat tabel ini otomatis bila belum ada, jadi langkah ini opsional. Menjalankannya tetap disarankan agar riwayat migrasi D1 rapi.

```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

Atau tempel SQL di atas di console D1 (Cloudflare → D1 → rutusdev-edu → Console). Aman dijalankan ulang.

## Rollback

```sql
DROP TABLE IF EXISTS edu_pages;
```
Setelah rollback, tombol Buat tautan murid gagal dan tautan lama tidak bisa dibuka. Objek R2 `edu/pages/` tidak terhapus otomatis; hapus lewat dasbor R2 bila perlu.
