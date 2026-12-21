# Migrasi D1 0041 — Kart Racing di katalog Game Studio

Menambahkan genre `kart-racing` ke batas paket PRO, Game Solo, dan Game Class, serta ke daftar genre aktif. Paket Free dan PRO Terbatas tidak berubah. Tidak ada tabel atau kolom baru, hanya dua baris pengaturan yang diperbarui. Tanpa migrasi ini, nilai pengaturan lama di D1 menimpa bawaan kode, sehingga Kart Racing ditolak dengan pesan "hanya untuk Paket PRO dan Paket Khusus Game".

## SQL

```sql
UPDATE edu_game_settings
SET value_json = json_insert(
      json_insert(
        json_insert(value_json, '$.pro.genres[#]', 'kart-racing'),
        '$.solo.genres[#]', 'kart-racing'),
      '$.class.genres[#]', 'kart-racing'),
    updated_at = '2026-12-21T00:00:00.000Z'
WHERE key = 'tier_limits' AND value_json NOT LIKE '%kart-racing%';

UPDATE edu_game_settings
SET value_json = json_insert(value_json, '$[#]', 'kart-racing'),
    updated_at = '2026-12-21T00:00:00.000Z'
WHERE key = 'enabled_genres' AND value_json NOT LIKE '%kart-racing%';
```

## Cara menempelkan manual di console D1

1. Pastikan migrasi sampai 0040 sudah dijalankan.
2. Buka Cloudflare Dashboard → Workers & Pages → D1 → database Rutusdev Edu → tab **Console**.
3. Tempel seluruh blok SQL di atas, lalu tekan **Execute**.
4. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.

Aman dijalankan ulang: baris yang sudah memuat `kart-racing` dilewati.

## Cara mengembalikan

```sql
UPDATE edu_game_settings
SET value_json = REPLACE(REPLACE(value_json, ',"kart-racing"', ''), '"kart-racing",', ''),
    updated_at = '2026-12-21T00:00:00.000Z'
WHERE key IN ('tier_limits', 'enabled_genres');
```

Game Kart Racing yang sudah dibuat guru tetap tersimpan, tetapi tidak bisa dimainkan sampai genre diaktifkan lagi.
