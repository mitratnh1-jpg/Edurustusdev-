# Migrasi D1 0043: indeks kinerja kelas live

Dua indeks biasa (bukan UNIQUE) agar pencarian peserta dan sesi per token di ruang kelas memakai indeks. Setiap indeks menambah satu penulisan indeks untuk tiap baris peserta atau sesi yang ditulis (gabung dan selesai). Pembaruan `last_seen_at` tidak terkena biaya ini karena kolom itu tidak diindeks.

## SQL

```sql
CREATE INDEX IF NOT EXISTS edu_game_participants_room_token_idx ON edu_game_participants (room_id, token_hash);
CREATE INDEX IF NOT EXISTS edu_game_sessions_room_token_idx ON edu_game_sessions (room_id, token_hash);
```

## Cara menempelkan manual di console D1

1. Buka Cloudflare Dashboard, Workers & Pages, D1, database Rutusdev Edu, tab **Console**.
2. Tempel blok SQL di atas, lalu tekan **Execute**. Aman dijalankan ulang.
3. Atau dari terminal: `npx wrangler d1 migrations apply rutusdev-edu --remote`.

## Cara mengembalikan

```sql
DROP INDEX IF EXISTS edu_game_participants_room_token_idx;
DROP INDEX IF EXISTS edu_game_sessions_room_token_idx;
```
