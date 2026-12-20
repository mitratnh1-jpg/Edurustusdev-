# Migrasi D1 0039 — Game Studio: rapikan teks katalog

Console D1 menggabungkan teks yang ditempel menjadi satu baris, sehingga baris baru di teks katalog dari 0037 hilang (semua fitur menjadi satu poin dan bagian "Yang bisa dilakukan" menjadi satu judul). Migrasi ini menulis ulang teks katalog Game Studio dengan `char(10)` sebagai baris baru, jadi aman ditempel di console. Tidak ada perubahan skema.

## SQL

Tempel sebagai satu baris:

```sql
UPDATE applications SET summary = 'Ubah bank soal menjadi game belajar. Paket Free tanpa akun berisi 1 game Quiz Racing yang bisa diunduh sebagai berkas HTML. Paket PRO membuka Adventure Quest, Sort & Match, Mystery Escape, Quiz Racing, Mystery Island 3D, ruang kelas, dan tautan tugas bertoken.', description_md = '# Yang bisa dilakukan' || char(10) || '' || char(10) || '- Menulis soal sekali, lalu memainkannya dalam beberapa jenis game.' || char(10) || '- Merancang soal cepat: isi mata pelajaran, kelas, dan materi, salin prompt AI, lalu tempel hasilnya.' || char(10) || '- Paket Free: 1 game Quiz Racing tanpa akun. Guru mengunduh berkas HTML game; murid bermain tanpa server dan mengirim nilai lewat WhatsApp, email, atau Google Spreadsheet guru.' || char(10) || '- PRO Terbatas (PRO Gratis di akun): 4 game 2D dengan kuota coba.' || char(10) || '- Paket PRO dan Paket Khusus Game: semua game termasuk Mystery Island 3D, ruang kelas dengan kode, dan tautan tugas bertoken yang nilainya diperiksa server.', features_text = 'Paket Free: 1 game Quiz Racing tanpa akun, unduh HTML mandiri' || char(10) || 'PRO Terbatas: 4 game 2D dengan kuota coba' || char(10) || 'Paket PRO: semua game termasuk Mystery Island 3D' || char(10) || 'Ruang kelas dan tautan tugas bertoken, murid tanpa akun' || char(10) || 'Rancang soal cepat dengan prompt AI dan format Markdown' || char(10) || 'Kontrol tombol atau sentuh jentik, layar penuh saat mengerjakan', limitations_md = 'Versi Free hanya memuat Quiz Racing; kunci jawaban ada di berkas HTML sehingga cocok untuk latihan, bukan ujian. Ruang kelas dan tautan tugas hanya tersedia di paket PRO.', faq_text = 'Apakah perlu akun? | Tidak untuk Paket Free (1 game Quiz Racing). Game lain memerlukan akun PRO.' || char(10) || 'Apakah murid perlu akun? | Tidak. Murid membuka berkas atau tautan tugas dari guru, atau masuk ruang kelas dengan kode.' || char(10) || 'Bagaimana nilai sampai ke guru? | Paket Free: murid mengirim lewat WhatsApp, email, atau Google Spreadsheet guru. Paket PRO: nilai diperiksa dan disimpan server.', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = 'game-studio';
```

## Cara menempelkan manual di console D1

1. Cloudflare Dashboard → D1 → database Rutusdev Edu → **Console**.
2. Tempel SQL di atas, tekan **Execute**.
3. Halaman `/apps/game-studio/` di-cache sekitar 1 jam. Untuk langsung terlihat, simpan ulang aplikasi Game Studio di panel admin (memicu pembersihan cache) atau tunggu cache habis.

## Cara mengembalikan

Jalankan ulang bagian `INSERT` aplikasi dari `0037_game_studio_paket.sql` setelah menghapus barisnya (`DELETE FROM applications WHERE id = 'app-game-studio';`), atau biarkan: teks ini hanya isi katalog.
