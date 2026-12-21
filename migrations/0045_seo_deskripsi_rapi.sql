UPDATE applications SET seo_description = 'Ubah bank soal menjadi game belajar. Paket Free tanpa akun berisi 4 game 2D yang bisa diunduh sebagai HTML; Paket PRO menambah game 3D dan ruang kelas.'
WHERE slug = 'game-studio' AND (seo_description IS NULL OR seo_description LIKE '%1 game Quiz Racing%');

UPDATE applications SET seo_description = 'Susun ATP, RPP Deep Learning Kurikulum Merdeka, dan materi ajar dalam satu alur, lalu cetak F4 atau A4. Free tanpa akun; PRO lewat Akun Rutusdev Edu.'
WHERE slug = 'lesson-planner' AND length(seo_description) > 160;
