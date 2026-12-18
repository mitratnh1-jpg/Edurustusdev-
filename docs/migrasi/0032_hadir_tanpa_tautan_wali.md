# Migrasi 0032: katalog Hadir tanpa tautan wali murid

Berkas: `migrations/0032_hadir_tanpa_tautan_wali.sql`. Mengubah teks katalog aplikasi Hadir (tabel `applications`, slug `hadir`) karena fitur tautan pantau wali murid dihapus. Kalimat tentang tautan wali murid diganti dengan jadwal mengajar. Tabel lain tidak berubah.

```sql
UPDATE applications SET
  description_md = replace(description_md, char(10) || '- Membuat tautan pantau pribadi untuk wali murid yang bisa diberi masa berlaku dan dicabut.', char(10) || '- Menyusun jadwal mengajar mingguan, diisi manual atau ditempel dari teks jadwal.'),
  features_text = replace(features_text, 'Tautan pantau wali murid dengan masa berlaku', 'Jadwal mengajar mingguan dengan pembaca teks jadwal'),
  limitations_md = replace(limitations_md, ' Tautan wali murid hanya bisa disalin saat dibuat.', ''),
  faq_text = replace(replace(faq_text, ' Wali murid hanya melihat data anaknya lewat tautan pribadi yang dibuat guru.', ' Tidak ada tautan publik untuk wali murid.'), char(10) || 'Apakah tautan wali murid bisa dicabut? | Ya. Tautan punya masa berlaku dan bisa dicabut kapan saja.', ''),
  seo_description = replace(seo_description, 'tabungan kelas, dan tautan pantau wali murid.', 'tabungan kelas, dan jadwal mengajar.'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'hadir';
```

## Menerapkan

```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

Atau tempel SQL di atas di console D1 (Cloudflare → D1 → rutusdev-edu → Console). Aman dijalankan ulang: `replace` tidak mengubah apa pun bila kalimat lama sudah tidak ada.

## Rollback

Jalankan ulang pernyataan `UPDATE` di atas dengan pasangan teks lama dan baru ditukar. Teks katalog hanya tampilan; rollback tidak mengembalikan fitur tautan wali murid.
