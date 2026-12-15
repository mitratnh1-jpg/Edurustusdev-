# Patch: Media Studio selaras editor slide, editor teks admin, video artikel, gaya tulis

Perubahan:
- Learning Media Studio: tidak lagi memakai data RPP/ATP (`UnitMateri` dan `IdentitasMateri` di `materiHtml.ts`), kata RPP dan "unit" dihapus dari teks editor yang dipakai bersama, `judulUnit` diteruskan agar kartu Sampul benar, penyimpanan lama dimigrasi, editor dimuat malas dengan skeleton, tombol Otomatis menjadi Kosongkan dengan konfirmasi, tata letak lebih lebar, dan ada tautan Tutorial di header.
- Halaman deskripsi aplikasi: tutorial dialog diperbarui (sampul, ikon judul, kartu tertutup, riwayat) dan deskripsi memuat tutorial singkat (migrasi 0018).
- Admin: editor teks manual (`MdEditor`) dengan toolbar, pratinjau, sisip gambar dari Pustaka Media, sisip video YouTube/Vimeo, kerangka tulisan, dan pemeriksa gaya. Pilihan Jenis konten (Artikel atau Tutorial/Panduan) saat membuat baru.
- Video di halaman publik: header internal `X-Rd-Video` membuka `frame-src` hanya untuk youtube-nocookie.com dan player.vimeo.com pada halaman yang berisi video. Ini pelonggaran CSP terbatas; tinjau sebelum rilis.
- Prompt Studio: jenis Tutorial, struktur per jenis, dan aturan gaya anti-klise (sekadar, melainkan, bukan hanya X tetapi Y, dan sejenisnya). Preset prompt di D1 ikut diperbarui.
- Landing dan Tentang: kalimat klise ("Bukan sekadar aplikasi", "bukan sekadar nama fitur", "Mari ciptakan...") ditulis ulang.
- Uji baru: `npm run test:gaya`. `npm run test:media` diperbarui.

Migrasi D1: ya, `0018_media_studio_tutorial_dan_gaya_prompt.sql` (salinan di `docs/migrasi/`). Hanya dua UPDATE.
Beban server: tidak ada tambahan; pemeriksaan dan editor berjalan di peramban.
Dependensi baru: tidak ada.
Belum dijalankan: `npm run typecheck` penuh dan `vite build` (node_modules tidak tersedia di lingkungan ini). Sintaks semua berkas diperiksa dan kedua uji lulus.
