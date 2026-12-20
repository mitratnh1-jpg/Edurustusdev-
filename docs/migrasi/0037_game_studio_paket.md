# Migrasi D1 0037 — Game Studio: pembedaan paket

Menyimpan batas lima tingkat Game Studio di `edu_game_settings.tier_limits` (Paket Free, PRO Terbatas, Paket PRO, Paket Game Solo, Paket Game Class), menandai template Quiz Racing sebagai satu-satunya template Free, dan menambah Game Studio ke katalog `applications` agar muncul di `/apps/` dan sitemap.

Worker tetap memakai nilai bawaan di `worker/game.ts` bila baris ini tidak ada, jadi urutan deploy Worker dan migrasi tidak saling mengunci. Tidak ada perubahan skema.

## SQL

```sql
UPDATE edu_game_settings
SET value_json = '{"free":{"games":0,"templates":0,"monthly_sessions":0,"multiplayer":false,"max_players":1,"active_rooms":0,"room_minutes":0,"genres":["quiz-racing"]},"terbatas":{"games":2,"templates":4,"monthly_sessions":30,"multiplayer":false,"max_players":1,"active_rooms":0,"room_minutes":0,"genres":["platform","sort-match","mystery-escape","quiz-racing"]},"pro":{"games":10,"templates":9,"monthly_sessions":600,"multiplayer":true,"max_players":20,"active_rooms":1,"room_minutes":90,"genres":["platform","sort-match","mystery-escape","quiz-racing","mystery-island-3d"]},"solo":{"games":5,"templates":9,"monthly_sessions":300,"multiplayer":false,"max_players":1,"active_rooms":0,"room_minutes":0,"genres":["platform","sort-match","mystery-escape","quiz-racing","mystery-island-3d"]},"class":{"games":5,"templates":9,"monthly_sessions":600,"multiplayer":true,"max_players":20,"active_rooms":1,"room_minutes":90,"genres":["platform","sort-match","mystery-escape","quiz-racing","mystery-island-3d"]}}',
    updated_at = '2026-12-20T00:00:00.000Z'
WHERE key = 'tier_limits';

UPDATE edu_game_templates SET tier = CASE WHEN id = 'tpl-race-english' THEN 'free' ELSE 'solo' END, updated_at = '2026-12-20T00:00:00.000Z';

INSERT OR IGNORE INTO applications (id,title,slug,tagline,summary,description_md,audience,features_text,limitations_md,faq_text,status,availability,category_id,launch_url,version,sort_order,featured,published_at,seo_title,seo_description) VALUES
('app-game-studio','Game Studio','game-studio','Game belajar lintas mata pelajaran untuk murid.',
 'Ubah bank soal menjadi game belajar. Paket Free tanpa akun berisi 1 game Quiz Racing. Paket PRO membuka Adventure Quest, Sort & Match, Mystery Escape, Quiz Racing, Mystery Island 3D, dan ruang kelas dengan kode tanpa akun murid.',
 '# Yang bisa dilakukan

- Menulis soal sekali, lalu memainkannya dalam beberapa jenis game.
- Paket Free: 1 game Quiz Racing, tanpa akun, data tersimpan di peramban.
- PRO Terbatas (PRO Gratis di akun): 4 game 2D dengan kuota coba.
- Paket PRO dan Paket Khusus Game: semua game, termasuk Mystery Island 3D, serta ruang kelas dengan kode ruang.',
 'Guru semua jenjang yang ingin latihan soal terasa seperti bermain.',
 'Paket Free: 1 game Quiz Racing tanpa akun
PRO Terbatas: 4 game 2D dengan kuota coba
Paket PRO: semua game termasuk Mystery Island 3D
Ruang kelas dengan kode, murid tanpa akun
Jawaban diperiksa server pada mode akun',
 'Versi Free menyimpan data di peramban perangkat ini saja dan hanya memuat Quiz Racing. Ruang kelas hanya tersedia di Paket PRO dan Paket Game Class.',
 'Apakah perlu akun? | Tidak untuk Paket Free (1 game Quiz Racing). Game lain memerlukan akun PRO.
Apakah murid perlu akun? | Tidak. Murid masuk dengan kode ruang dan nama panggilan.',
 'published','available',(SELECT id FROM application_categories WHERE id = 'pil-digital-learning'),'/tools/game-studio/','1.0.0',7,0,strftime('%Y-%m-%dT%H:%M:%fZ','now'),
 'Game Studio: Game Pembelajaran Interaktif untuk Guru | Rutusdev Edu','Buat game belajar lintas mata pelajaran. Paket Free tanpa akun berisi 1 game Quiz Racing; Paket PRO membuka semua game dan ruang kelas tanpa akun murid.');
```

## Cara menempelkan manual di console D1

1. Buka Cloudflare Dashboard → Workers & Pages → D1 → database Rutusdev Edu → tab **Console**.
2. Pastikan migrasi sebelumnya sudah dijalankan berurutan (0034, 0035, 0036).
3. Tempel seluruh blok SQL di atas, lalu tekan **Execute**.
4. Atau dari terminal: `npx wrangler d1 migrations apply <nama-db> --remote`.

## Cara mengembalikan

```sql
UPDATE edu_game_settings
SET value_json = '{"free":{"games":1,"templates":2,"monthly_sessions":20,"multiplayer":false,"max_players":1,"active_rooms":0,"room_minutes":0},"solo":{"games":5,"templates":5,"monthly_sessions":300,"multiplayer":false,"max_players":1,"active_rooms":0,"room_minutes":0},"class":{"games":5,"templates":5,"monthly_sessions":600,"multiplayer":true,"max_players":20,"active_rooms":1,"room_minutes":90}}',
    updated_at = '2026-12-19T00:00:00.000Z'
WHERE key = 'tier_limits';
UPDATE edu_game_templates SET tier = CASE WHEN id IN ('tpl-bengkel', 'tpl-lab', 'tpl-nusantara') THEN 'solo' ELSE 'free' END;
DELETE FROM applications WHERE id = 'app-game-studio';
```
