# Patch: Rutusdev Edu PRO (paket, akun, cadangan cloud, pengumpul hasil)

## Ringkasan

### Lesson Planner: RPP sesuai Standar Proses (Permendikdasmen Nomor 1 Tahun 2026)

- Kegiatan Inti menjadi tiga tahap: Memahami, Mengaplikasi, Merefleksi. RPP juga memuat Saling Memuliakan, Suasana Belajar, Peran Guru, Rekan Guru, alat nondigital, kaitan PKL (SMK), dan tabel keselarasan asesmen.
- Template Excel, prompt AI, editor, dan hasil cetak berubah bersama. Excel dan RPP lama tetap bisa dipakai. Kolom kosong disusun otomatis.
- Dokumen cetak baru **Penilaian Proses**: empat lembar per semester. Rincian: `docs/STANDAR-PROSES.md`.
- Tanpa migrasi dan tanpa tambahan beban server.

### Admin: keaktifan guru dan email ajakan

- Edu PRO, Pengguna, **Keaktifan dan email ajakan**: guru dikelompokkan menjadi sering aktif, sesekali, mulai pasif, belum mulai, dan baru daftar. Rincian: `docs/KEAKTIFAN.md`.
- Email dibuka di Gmail admin dengan alamat di BCC, paling banyak 50 per kiriman. Server tidak mengirim email.
- Migrasi database cloud wajib: `supabase/migrations/20270116000000_edu_keaktifan.sql`. Sebelum dijalankan, panel menampilkan pesan galat dan bagian lain tetap berjalan.
- Beban server: satu kali baca D1 dan beberapa panggilan database cloud per malam.

### Admin: bagian Keamanan

- Edu PRO, Laporan, **Keamanan**: jumlah permintaan yang ditolak per jam dan daftar jaringan mencurigakan (IP, negara, alasan, alamat terakhir). Rincian: `docs/KEAMANAN-PANTAU.md`.
- IP disimpan hanya setelah 20 penolakan dalam 10 menit dan dihapus setelah 30 hari. Tidak ada blokir otomatis. Kebijakan privasi sudah menyebutnya.
- Migrasi: D1 `0049_keamanan.sql`, opsional karena Worker membuat tabelnya sendiri. Beban server: paling sering satu tulisan per menit per salinan Worker, ditambah paling banyak 20 baris IP per menit, dan hanya bila ada penolakan. Mengembalikan: `docs/migrasi/0049_keamanan.md`.

### Daftar lewat email: kartu konfirmasi besar

- Sesudah daftar dengan email, muncul kartu besar: langkah konfirmasi, folder Spam atau Promosi, tombol Sudah dikonfirmasi, Kirim ulang email, dan Ganti alamat email.
- Kartu yang sama muncul bila guru mencoba masuk sebelum konfirmasi.
- Daftar dan masuk dengan Google tidak berubah.
- Migrasi: tidak ada. Beban server: hanya bila guru menekan Kirim ulang. Mengembalikan: batalkan commit ini.

### Cadangan mingguan: sebab gagal kini tertulis

- Bila pencadangan database cloud gagal, tab Actions menyebut jenis kesalahannya tanpa menampilkan alamat atau kata sandi.
- Spasi dan baris baru di ujung `CLOUD_DATABASE_URL` diabaikan.
- Migrasi: tidak ada. Beban server: tidak ada. Mengembalikan: batalkan perubahan di `.github/workflows/d1-backup.yml` dan hapus `scripts/cek-alamat-db.mjs`.

### Lesson Planner: guru memilih nama dokumen RPP

- Di langkah 4 "Preview & Cetak" ada pilihan **Nama dokumen**: RPP (bawaan), Perencanaan Pembelajaran, Modul Ajar, RPM, atau Tulis sendiri.
- Yang berganti: judul, lembar pengesahan, dan judul lampiran. Isi dokumen tidak berubah.
- Beranda: video yang selesai di layar penuh tidak lagi mulai sendiri dari awal. Dulu sisa gulir halaman bisa memutarnya ulang, dan itu juga yang membuat uji peramban di GitHub kadang gagal.
- Migrasi: tidak ada. Beban server: tidak ada, pilihan disimpan di perangkat.
- Mengembalikan: lihat `docs/TEMPLAT-CETAK.md`, bagian "Nama dokumen".

### Akun Gmail biasa wajib mengisi sekolah, lalu aktif otomatis

- **Jalankan dulu di SQL editor database cloud, sebelum merge:** `supabase/migrations/20270115000000_edu_asal_sekolah.sql` (aman diulang, setelah `20270114000000_edu_email_tunggal.sql`). Tanpa itu, isian sekolah tidak muncul dan akun tetap menunggu admin seperti sebelumnya.
- Setelah masuk, akun selain sch.id dan belajar.id diminta nama sekolah tempat mengajar. Setelah dikirim, PRO Gratis aktif otomatis, paling banyak 50 akun per hari; sisanya menunggu admin.
- Panel admin menampilkan "Mengajar di ..." pada pendaftar dan daftar pengguna. Saklar dan jatah harian ada di Edu PRO → Paket dan kuota → Batas PRO Gratis.
- Kebijakan privasi dan `docs/data-safety.md` ikut diperbarui.
- Beban: satu baris kecil per akun dan satu panggilan saat mengisi. Tanpa migrasi D1. Pembatalan: ubah saklar menjadi 0, atau kembalikan PR ini.

### Panel admin Edu PRO dengan navigasi atas

- Lima menu di atas halaman: **Perlu tindakan, Pengguna, Pembayaran, Paket dan kuota, Laporan**. Pendaftar baru tampil paling atas dengan tombol **Setujui** dan **Tolak**.
- Pendaftar yang belum membuka tautan verifikasi juga punya tombol **Setujui** dan **Tolak**. Aksesnya aktif setelah tautan di emailnya dibuka.
- Angka merah di menu dan bilah samping menghitung pendaftar, pembayaran, dan laporan halaman murid yang menunggu. Notifikasi lonceng langsung membuka menu yang sesuai.
- Kepala halaman admin tidak lagi melebar di layar 320 px, juga saat peramban memakai huruf cadangan.
- Data berat (pendapatan, biaya, kesehatan server) dimuat hanya saat bagiannya dibuka.
- Aturan lama tetap: alasan wajib saat menolak, nominal mutasi wajib saat mengonfirmasi lunas.
- Tanpa migrasi SQL. Membatalkan: kembalikan (revert) commit ini. Rincian di `docs/EDU-PRO.md`, bagian Panel admin Edu PRO.

### Email sch.id dan belajar.id langsung aktif, satu email satu akun

- **Jalankan dulu di SQL editor database cloud:** `supabase/migrations/20270114000000_edu_email_tunggal.sql` (aman diulang). Tanpa itu, belajar.id masih menunggu admin.
- Email terverifikasi berakhiran `.sch.id` atau `belajar.id` langsung mendapat PRO Gratis. Email lain menunggu persetujuan di `/admin` → Edu PRO → Perlu tindakan.
- Inbox yang sama tidak bisa punya dua akun, termasuk lewat titik Gmail, tanda `+`, atau `googlemail.com`.
- Antrean admin hanya memuat email yang sudah diverifikasi.
- Tanpa migrasi D1. Beban: satu pencarian kunci utama saat email diverifikasi atau diganti. Pembatalan ada di `docs/EDU-PRO.md`.

### Uji beranda tidak lagi kadang gagal di "tombol putar"

- Uji mengetuk nama aplikasi saat deretnya masih bergeser. Alat uji lalu menggulir halaman sampai video keluar layar, sehingga video dijeda dan uji menganggap tombol Putar rusak.
- Kini uji menunggu deret itu berhenti sebelum mengetuk. Hanya berkas uji; halaman, database, dan beban server tidak berubah. Pembatalan: kembalikan PR ini.

### Lesson Planner PRO: pilihan warna untuk templat cetak

- Di langkah 4 "Preview & Cetak" ruang kerja PRO, di bawah pilihan templat kini ada "Warna templat": Bawaan, Biru, Toska, Hijau, Jingga, Merah, Merah muda, Ungu, Cokelat, dan Abu-abu.
- Semua warna bisa dipasang di keenam templat untuk ATP, RPP, dan lampiran. Isi dan jumlah halaman tidak berubah, dan pilihan diingat.
- Free tidak berubah: enam templat tetap ada, tanpa pilihan warna.
- Perbaikan kecil: strip kuning di templat Pita, yang ada di gambar pilihannya, kini benar-benar tampil di dokumen (Free dan PRO).
- Penjelasan ada di `docs/TEMPLAT-CETAK.md`. Tanpa perubahan database, dependensi, atau beban server. Pembatalan: kembalikan PR ini.

### Halaman akun: kartu Masuk dan Daftar bergeser pelan atas-bawah di HP

- Di layar sampai 720 px, panel biru meluncur turun saat membuka Daftar dan naik saat kembali ke Masuk, selama 1,4 detik. Isian lama tertutup panel, isian baru muncul di belakangnya. Dulu isian lama hilang seketika.
- Berlaku sama di web dan di aplikasi Android. Layar lebar tetap bergeser kiri kanan seperti semula.
- Bila perangkat memilih gerak minimal, perpindahan terjadi tanpa animasi.
- Penjelasan ada di `docs/EDU-PRO.md`, bagian "Perpindahan kartu Masuk dan Daftar". Tanpa perubahan database, izin, atau beban server. Pembatalan: kembalikan PR ini.

### Beranda: gulir lebih ringan, terutama di bagian video

- Kartu video pameran tidak lagi miring, bilah atas memakai putih polos tanpa efek buram, dan Hero berhenti digambar setelah tertutup isi halaman.
- Pil navigasi melepas efek buramnya selama halaman digulir.
- Video pameran baru diunduh dan diputar setelah gulir berhenti. Bila bagiannya hanya dilewati, video tidak diunduh.
- Penjelasan ada di `docs/BERANDA.md`, bagian "Gulir tetap ringan". Tanpa perubahan database; beban server berkurang karena unduhan video lebih sedikit. Pembatalan: kembalikan PR ini.

### Uji kelas langsung tidak lagi kadang gagal

- Kode kelas buatan uji kadang diawali huruf N, padahal di aplikasi huruf itu khusus kode game. Kini uji mengikuti aturan yang sama dengan aplikasi.
- Uji yang memakai server lokal kini memilih port kosong dan mematikan servernya walau uji berhenti di tengah jalan (`tests/port-bebas.mjs`).
- Hanya berkas uji. Aplikasi, database, dan beban server tidak berubah. Pembatalan: kembalikan PR ini.

### Beranda: film di slide kedua Hero dan latar biru untuk poster bacaan

- Slide kedua Hero kini film 3D 20 detik "Dari bel masuk sampai bel pulang": satu hari mengajar dari presensi sampai rekap, dengan jam yang ikut berganti. Video berputar sendiri tanpa suara, dan slide pindah otomatis begitu video selesai. Ada tombol "Lihat cara kerjanya" dan "Layar penuh".
- Ada dua versi video, mendatar dan tegak, supaya pas di PC, tablet, dan HP. Postingan terbaru mulai dari slide ketiga.
- Di "Bacaan terbaru untuk guru", latar di sekeliling poster kini biru yang sama dengan posternya.
- Tanpa SQL, tanpa dependensi baru. Beban server: tidak ada tambahan permintaan ke database; video adalah berkas statis, hanya satu versi yang diunduh, dan baru diunduh saat slide kedua akan tampil.
- Pembatalan: kembalikan PR ini. Rincian: `docs/BERANDA.md`. Uji: `npm run test:beranda:e2e`.

### Beranda: video untuk semua aplikasi, layar penuh, dan latar biru

- Tujuh video baru melengkapi pameran: Hadir, Worksheet Studio, Lesson Planner, Assessment Studio, Game Studio, SADIRA, dan Learning Media Studio. Muridnya SD, SMP, dan SMA sesuai aplikasinya.
- Video bisa dibuka layar penuh, dan kini 1280x720 agar tetap tajam. Latar di belakang karakter berubah menjadi biru bergradasi, senada dengan layar pembuka game.
- Perbaikan: Learning Media Studio, Lesson Planner, dan Assessment Studio versi PRO kadang tampil sebagai Free sampai guru mengetik, karena skrip editor bisa berjalan sebelum `edu-cloud.js`. Kini `web/src/lib/setelahCloud.ts` menunggu skrip itu di ruang kerja PRO; Free tidak berubah. Uji: `npm run test:bagikan:e2e`.
- Tanpa SQL, tanpa dependensi baru. Beban server: tidak ada tambahan; video adalah berkas statis, paling besar sekitar 2 MB, dan baru diunduh saat slidenya terlihat.
- Pembatalan: kembalikan PR ini. Rincian: `docs/BERANDA.md`. Uji: `npm run test:beranda:e2e`.

### Beranda: pameran aplikasi dengan karakter 3D dan video

- Kartu aplikasi "Mulai dari kebutuhan di kelas" diganti slide "Lihat cara kerjanya": satu aplikasi per slide, dengan karakter guru dan murid SD, SMP, serta SMA. Video berputar sendiri tanpa suara, lalu slide pindah otomatis.
- Tanpa SQL, tanpa dependensi baru. Beban server: tidak ada tambahan; gambar dan video adalah berkas statis yang diunduh saat terlihat.
- Pembatalan: kembalikan PR ini. Rincian: `docs/BERANDA.md`. Uji: `npm run test:beranda:e2e`.

### Penjelasan privasi sesuai versi Free dan PRO

- Kartu "Privasi sejak awal" di beranda dan prinsip privasi di halaman Tentang dulu menyebut tidak ada pengumpulan data. Itu hanya berlaku untuk versi Free. Kini keduanya menjelaskan bahwa Free menyimpan di peramban, sedangkan PRO dan Hadir menyimpan di cloud akun guru, dengan tautan ke Kebijakan privasi.
- Tanpa SQL, tanpa dependensi baru, tanpa beban server. Pembatalan: kembalikan PR ini.

### Beranda: bacaan bergaya majalah di bagian hitam

- Bagian hitam kini berjudul "Bacaan terbaru untuk guru": satu tulisan besar dan empat judul bergambar di sampingnya, lengkap dengan tanggal dan menit baca. Seluruh kartu bisa diketuk. Tombol cepat: Pusat belajar, Artikel, Panduan.
- Tanpa SQL, tanpa dependensi baru. Beban server: jumlah permintaan database tetap, tambahan paling banyak lima baris baca setiap halaman disusun ulang (cache lima menit).
- Pembatalan: kembalikan PR ini. Rincian: `docs/BERANDA.md`. Uji: `npm run test:beranda:e2e`.

### Worksheet Studio: tombol "Putar audio" langsung bersuara

- Setelah mengetik teks listening di editor LKPD, tekanan pertama pada "Putar audio" dulu hilang karena tombolnya dibangun ulang tepat saat ditekan. Kini tombol hanya dibangun ulang bila teks atau bahasanya berubah.
- Tanpa SQL, tanpa dependensi baru, tanpa beban server. Pembatalan: kembalikan PR ini. Uji: `npm run test:listening`.

### Beranda: warna bagian "Mulai dari kebutuhan di kelas"

- Latar biru polos diganti gradasi kuning ke biru yang menyambung dari bagian Empat pilar. Bayangan kartu pilar tidak lagi terpotong garis lurus.
- Tanpa SQL, tanpa dependensi baru, tanpa beban server. Pembatalan: kembalikan PR ini. Berkas: `web/public/edu.css`.

### Banyak guru masuk dan absen bersamaan

- Guru tidak lagi dikeluarkan dari akun saat layanan login sedang ramai. Sesi disimpan dan diperpanjang lagi otomatis, di Akun, Hadir, dan SADIRA PRO.
- Pesan jelas saat masuk terlalu ramai, email terlalu sering diminta, atau server sibuk.
- Membuat sesi presensi dicoba lagi otomatis paling banyak 3 kali bila server sibuk, tanpa sesi ganda dan tanpa menghapus isian.
- **Perlu SQL database cloud:** `supabase/migrations/20270113000000_edu_akun_ringan.sql`, sesudah `20270112000000`. Boleh dipasang sebelum atau sesudah web terbit. Pemeriksaan akun lebih ringan dan satu indeks ganda dihapus. Tidak mengubah data.
- Tanpa dependensi baru. Beban server turun; permintaan tambahan hanya saat server sibuk (ada jeda dan batas).
- Pembatalan: kembalikan PR ini; langkah SQL ada di `docs/EDU-PRO.md`, bagian "Banyak guru masuk bersamaan". Rincian juga di `docs/HADIR.md`.

### Aplikasi Android: memuat, tanpa internet, dan Play Billing (versi 1.2.0)

- Akun PRO tidak lagi melihat tulisan "belum memiliki akses" saat memuat atau tanpa internet. Beranda dan ruang kerja menampilkan pesan yang jelas, tombol Coba lagi, dan memuat ulang sendiri saat internet kembali.
- Hadir memakai kerangka sejak awal, tanpa layar putih. Bila daftar kelas gagal dimuat, guru melihat pesan dan tidak lagi diarahkan membuat kelas baru.
- Tombol dan isian Hadir di aplikasi minimal 44 piksel (40 di dalam tabel). Bilah langkah Worksheet Studio dan Quiz Studio tidak melompat saat dibuka.
- Bungkus Android 1.2.0 (`versionCode` 3): layanan yang dipakai Play Billing kini menyala; notifikasi web tetap mati. **Perlu AAB baru di Play Console.** Penjualan tetap tertutup selama `play_billing_on` bernilai 0.
- Tanpa SQL, tanpa dependensi baru, tanpa permintaan server tambahan selain pemuatan ulang saat internet kembali. Pembatalan: kembalikan PR ini. Rincian: `docs/play-store.md`.

### Halaman baca artikel dan panduan

- Sampul kini di kiri dengan ukuran wajar; judul, ringkasan bergaya kutipan, dan tombol bagikan di kanan. Isi lebih mudah dibaca, dengan daftar isi, tulisan terbaru, dan tulisan terkait bergambar.
- Tombol bagikan: Salin tautan, WhatsApp, Facebook, Telegram, X, dan menu Bagikan di ponsel. Tanpa pelacak pihak ketiga.
- Tanpa SQL dan tanpa dependensi baru. Beban server: satu pembacaan database kecil tambahan per halaman yang disusun ulang. Pembatalan: kembalikan PR ini. Rincian: `docs/EDITOR-KONTEN.md`.

### Template slide dua jenis dan langkah awal terkunci (PRO)

- Setiap topik di Library Template kini punya dua template slide: **Interaksi Kelas** (teks singkat, murid menjawab langsung) dan **Slide biasa** (penjelasan lengkap untuk belajar mandiri). Keduanya kontekstual, memakai tahap Memahami, Mengaplikasi, Merefleksi, serta bagian MOTS dan HOTS.
- Panel Template di editor dan Library Template punya pilihan Jenis slide. Di editor, pilihan itu mengikuti konsep di langkah 2.
- Layar awal Learning Media Studio: panduan langkah pembuatan tampil paling atas; langkah 2 dan 3 terkunci sampai judul, mata pelajaran, dan kelas terisi.
- Versi Free dan media yang sudah tersimpan tidak berubah. Tanpa SQL, tanpa dependensi baru, tanpa beban server tambahan (template disusun di peramban). Pembatalan: kembalikan PR ini. Rincian: `docs/COMMUNITY-LIBRARY.md`, `docs/INTERAKSI-KELAS.md`.

- **Aplikasi Android: tombol cetak Lesson Planner ada di atas dokumen.** Guru tidak perlu menggulir sampai akhir dokumen untuk mencetak. Versi web tetap memakai bilah bawah. Bilah atas berisi tombol Identitas juga tidak lagi ikut tercetak di ruang kerja PRO. Di perangkat Android, dokumen kini selalu mengikuti kertas dan orientasi yang dipilih di jendela cetak, sehingga tidak lagi mengecil dan menyisakan halaman kosong; pilihan ukuran kertas di halaman hanya tampil di komputer. Dokumen: `docs/TEMPLAT-CETAK.md`. Tanpa migrasi, tanpa beban server. **Deploy:** web saja. Uji: `npm run test:templat:e2e`.

### Konsep slide sejak awal, serta edit dan hapus interaksi (PRO)

- Layar awal Learning Media Studio dan panel Buat slide dengan AI menyediakan pilihan Interaksi Kelas atau Slide biasa, lengkap dengan gambar langkah dan tabel perbedaan. Prompt AI mengikuti pilihan itu.
- Bagikan → Interaksi Kelas: tiap jajak pendapat, jawaban terbuka, dan curah pendapat bisa diedit dan dihapus. Ada juga "Cara murid mengikuti (5 langkah)".
- Versi Free dan media lama tidak berubah. Tanpa SQL dan tanpa beban server tambahan. Rincian: `docs/INTERAKSI-KELAS.md`.
- Mengembalikan: batalkan commit ini. Data `opsi.konsep` yang tertinggal diabaikan versi lama.

- **PRO: satu tombol Bagikan.** Di editor slide, tombol Interaksi Kelas dan Bagikan digabung. Guru menekan Bagikan, lalu memilih **Interaksi Kelas** (murid mengikuti guru dengan kode) atau **Slide biasa** (murid membuka tautan sendiri, dengan centang Tanpa interaksi). Quiz Studio dan Worksheet Studio PRO kini memakai nama langkah yang sama, Bagikan, tanpa keterangan berulang dan tanpa baris jenis implementasi yang tidak bisa dipilih. Tautan yang sudah dibagikan tetap berlaku. Versi Free tidak berubah: Basic dan Connected tetap ada. Tanpa migrasi, tanpa beban server tambahan. **Deploy:** web saja. Dokumen: `docs/INTERAKSI-KELAS.md`, `docs/EDU-PRO.md`. Uji: `npm run test:bagikan:e2e`.
- **Kelas langsung: layar murid wajib penuh.** Begitu murid menekan Gabung di `/ikut`, layarnya menjadi penuh. Bila keluar dari layar penuh, slide ditutup sampai ia kembali; tulisan yang belum dikirim tidak hilang. iPhone tidak menyediakan layar penuh untuk halaman web, jadi di sana murid tetap ikut seperti biasa. Tanpa migrasi, tanpa beban server tambahan. **Deploy:** web saja. Dokumen: `docs/INTERAKSI-KELAS.md`. Uji: `npm run test:ikut:e2e`.
- **Beranda lebih rapi dan semua aplikasi bisa digeser.** Judul Hero tidak lagi tertutup bilah atas di tablet mendatar, laptop kecil, dan HP. Delapan aplikasi tampil dalam satu baris: usap di HP dan tablet, tombol panah atau tarik dengan mouse di PC. Klik tepat di gambar kartu kini membuka aplikasinya. Tanpa migrasi. **Deploy:** Worker dan web bersamaan. Dokumen: `docs/BERANDA.md`. Uji: `npm run test:beranda:e2e`.
- **Lima templat cetak baru untuk RPP dan ATP:** Dinas, Bingkai, Pita, Ringkas, dan Nusantara, dipilih di langkah 4 Lesson Planner. Tampilan Standar tetap menjadi bawaan dan tidak berubah. Tanpa migrasi. Dokumen: `docs/TEMPLAT-CETAK.md`. Uji: `npm run test:templat:e2e`.
- **Hadir punya tiga jalur absen: guru mapel, wali kelas, dan guru BK.** Guru wajib memilih peran dulu (boleh ketiganya), lalu mengisi data murid, lalu jadwal mapel bila ia guru mapel. Wali kelas mengabsen sekali sehari, guru BK hanya untuk murid yang diampunya. Pada dua jalur itu semua murid langsung dianggap hadir dan hanya yang tidak masuk yang disimpan. **Perlu migrasi database cloud** `supabase/migrations/20270111000000_hadir_jalur_absen.sql`, pasang sebelum versi ini tayang; tidak ada migrasi D1. Beban server: tanpa tabel baru, polling, atau cron; satu indeks kecil. Dokumen: `docs/HADIR.md`. Uji baru: `tests/hadir-jalur.mjs`, `tests/e2e-hadir-jalur.mjs`, `supabase/tests/hadir_jalur_absen.sql`.
- **PRO Gratis: 24 sesi absen per bulan** (sebelumnya 20), dihitung bersama untuk ketiga jalur. Migrasi database cloud `20270112000000_edu_gratis_24_sesi.sql`, sesudah `20270111000000`. Pasang sebelum merge supaya teks dan batasnya sama. Kembali ke semula: ubah angkanya di panel admin PRO Gratis. Halaman yang masih terbuka saat versi baru terbit kini memuat ulang sendiri bila tampilannya gagal. Dokumen: `docs/HADIR.md`, `docs/play-store.md`. Uji baru: `tests/e2e-versi-baru.mjs`.
- **Halaman Hapus akun menjelaskan cara menghapus sebagian data** tanpa menghapus akun, sesuai jawaban formulir Keamanan Data. Rincian jawaban: `docs/data-safety.md`.
- **Syarat penggunaan memuat aturan paket PRO.** Halaman `/terms/` kini membedakan versi Free, PRO Gratis, dan paket berbayar, lalu menjelaskan harga, pembayaran, masa aktif, data setelah paket berakhir, dan pengembalian dana. Di aplikasi Android, bagian itu diganti ketentuan Google Play tanpa cara bayar lain. Tanpa migrasi. Dokumen: `docs/EDU-PRO.md`.
- **Aplikasi Android: perpindahan Masuk/Daftar lebih halus.** Isian lama memudar dulu, panel biru bergeser di atas isian, lalu isian baru muncul. Tinggi kartu tidak lagi melompat, dan di HP halaman kembali ke atas kartu. Gumpalan biru di logo (penanda pilih teks Android) tidak muncul lagi. Kotak verifikasi keamanan kini berbahasa Indonesia, juga di web. Tidak perlu versi aplikasi baru. Tanpa migrasi. Dokumen: `docs/play-store.md`.
- **Aplikasi Android tampil tanpa bilah alamat.** Web kini mengenali aplikasi Hadir dari Play Store. Tidak perlu versi aplikasi baru; pasang ulang dari Play Store setelah web diperbarui. Tanpa migrasi. Dokumen: `docs/play-store.md`.
- **Uji akses pengunjung tanpa akun.** Setiap PR kini otomatis memeriksa bahwa pengunjung yang belum masuk tidak bisa membaca data dan masukan berbahaya tidak pernah menjadi perintah database. Tanpa perubahan aplikasi, tanpa migrasi. Dokumen: `docs/EDU-PRO.md`. Uji baru: `npm run test:suntikan` dan `supabase/tests/audit_anon.sql`.
- **Tombol masuk Google tidak terpotong.** Tepi kanannya kini utuh dan sejajar dengan kolom isian, termasuk setelah tablet diputar.
- **Kecepatan, papan ketik, dan hasil murid per halaman.**
  - **Lebih cepat dibuka:** Lesson Planner, Assessment Studio, Hadir, dan Game Studio tidak lagi memuat pustaka Excel saat dibuka. Isi halaman juga tidak meloncat saat memuat.
  - **Hasil murid:** dikirim per halaman, jadi pengumpul dengan ribuan kiriman besar tidak membebani memori server. Tampilan dan ekspor tetap memuat semuanya.
  - **Dialog:** Tab tetap di dalam jendela, Escape menutup, dan fokus kembali ke tombol asal. Isian yang sudah diketik tidak terbuang oleh Escape.
  - **Hadir:** tombol hijau dan tulisan abu-abu lebih gelap supaya terbaca. Semua saringan Jurnal punya nama untuk pembaca layar.
  - **Tombol bantuan:** menepi saat menggulir ke bawah.
  - **Pratinjau materi:** penyaring HTML lebih ketat. Tautan selalu membuka tab baru.
  - **Paket kode:** `package-lock.json` kini memuat sidik untuk semua paket. Tidak ada versi yang berubah.
  - Tanpa migrasi, tanpa dependensi baru. Dokumen: `docs/DIALOG-FOKUS.md`, `docs/EDU-PRO.md`, `docs/CHATBOT.md`. Uji baru: `npm run test:dialog:e2e`.
- **Pengamanan akun, undangan sekolah, halaman murid, dan pemberitahuan pembayaran.**
  - **Keluar:** sesi yang sudah keluar langsung ditolak database, dan paling lama dua menit kemudian oleh server aplikasi. Isian Hadir yang belum terkirim tetap ada di perangkat.
  - **Undangan paket sekolah:** semua undangan dijawab dengan kalimat yang sama. Guru yang sudah punya akun kini mendapat kursi saat membuka halaman Akun, tidak lagi seketika.
  - **Halaman murid:** tidak bisa memuat skrip atau gaya dari situs lain selain Google Fonts, dan isian kata sandi tidak ditampilkan. Berlaku juga untuk tautan lama.
  - **Google Play:** pemberitahuan pembayaran harus bertanda tangan Google. Variabel baru `PLAY_PUSH_EMAIL` menggantikan `PLAY_RTDN_TOKEN` yang tidak dipakai lagi.
  - **Uji database:** `tests/uji-sql.sh` kini gagal bila ada pemeriksaan yang bernilai salah. Dua uji lama disesuaikan dengan harga dan batas yang berlaku.
  - **Migrasi database cloud, sesudah `20270108000000`:** `20270109000000_edu_undangan_seragam.sql`, lalu `20270110000000_edu_sesi_keluar.sql`. Cadangkan dulu. Situs tetap jalan sebelum migrasi dipasang, dengan cara lama. Tanpa migrasi D1, tanpa dependensi baru.
  - Dokumen: `docs/EDU-PRO.md`, `docs/play-store.md`, `docs/BACKUP-RESTORE.md`.
- **Pengamanan kiriman murid, akses sementara, dan layanan umum.**
  - **Kiriman murid:** nama yang sama dari perangkat lain tidak lagi saling menutup. Keduanya disimpan dan ditandai supaya guru bisa mengecek. Nilai yang ditandai tidak masuk otomatis ke Hadir. Guru perlu memperbarui tautan lama supaya murid melihat peringatannya.
  - **Akses sementara 7 hari:** hanya sekali sampai ada pembayaran yang disetujui.
  - **PRO Gratis:** batas bulanan Hadir dihitung dari waktu server.
  - **Asisten dan Kontak:** ada jatah harian per jaringan. Permintaan hapus akun dan laporan halaman punya jatah terpisah.
  - **Halaman murid:** bilah atas "Halaman buatan guru" dengan tautan lapor.
  - **Umur data:** cadangan, tautan, game, dan catatan sesi langsung milik akun yang paketnya berakhir lebih dari 120 hari ikut dibersihkan. Karya Pustaka tetap ada selama akun ada. Log aktivitas admin disimpan dua tahun.
  - **Lain-lain:** pemeriksaan token masuk lebih lengkap. Karya yang ditarik dan artikel yang dihapus lebih cepat hilang. Peta situs menjawab "coba lagi" saat database terganggu.
  - **Migrasi database cloud:** `supabase/migrations/20270108000000_edu_akses_sementara_sekali.sql`, sesudah `20270107000000`. Cadangkan dulu. Sebelum dipasang, dua aturan (akses sementara dan batas bulanan) masih memakai cara lama.
  - **Bila proyek database dipindah:** ganti juga alamatnya di `web/public/_headers`. Dokumen: `docs/JATAH-HARIAN.md`, `docs/DRAF-JAWABAN-MURID.md`, `docs/EDU-PRO.md`.
- **Kelas langsung, ruang game, server, dan komputer bersama.**
  - **Interaksi Kelas:** guru bisa mengunci kelas dan mengeluarkan peserta. Sambungan asing tidak lagi menghabiskan kursi, dan ringkasan yang gagal disimpan dicoba lagi.
  - **Ruang game:** tetap bisa dibagikan, dimulai, dan ditutup setelah halaman dimuat ulang. Tampilan di HP tidak lagi terpotong. Kuota dihitung saat murid mulai bermain.
  - **Komputer bersama:** naskah studio dipisahkan per akun. Saat Keluar, guru bisa menghapus naskah dari perangkat.
  - **Pustaka:** lembar detail kini tampil lengkap dengan latar dan tombol tutup merah.
  - **Server:** gangguan database cloud tidak membuat guru tampak keluar atau kehilangan PRO. Batas paket tidak terlewati oleh permintaan bersamaan.
  - **Hapus akun:** dilaporkan berhasil hanya bila karya pustaka, jatah sesi, dan catatan kegiatan ikut terhapus.
  - **Hadir:** memilih menu saat panduan awal kini dijelaskan alasannya.
  - **Kiriman besar:** ditolak sebelum seluruh isinya dibaca server.
  - **Panel admin:** draf artikel tidak hilang, dan dua admin tidak saling menimpa.
  - Tanpa migrasi baru dan tanpa dependensi baru. **Deploy:** Worker dan web bersamaan. Dokumen: `docs/INTERAKSI-KELAS.md`, `docs/GAME-STUDIO.md`, `docs/SIMPAN-STUDIO.md`, `docs/EDU-PRO.md`, `docs/EDITOR-KONTEN.md`. Uji: `npm run test:live`, `test:game`, `test:ketahanan`, `test:akun:e2e`, `test:admin:e2e`.
- **Hadir: isian guru tidak hilang dan angkanya sesuai data.**
  - **Formulir:** pertemuan, jurnal, murid, kas, kelas, nilai, dan profil tetap terbuka bila gagal disimpan.
  - **Jurnal:** agenda otomatis tidak kembar dan tidak menimpa tulisan guru. Saringan bulan bekerja, dan yang dicetak sama dengan yang tampil.
  - **Impor murid:** baris yang dilewati disebutkan, NISN tidak lagi dibuat acak.
  - **Murid perlu perhatian:** dihitung dari nilai dan presensi yang ada, dengan penjelasan cara menghitung.
  - **Profil guru:** NUPTK, nomor WhatsApp, mapel, jabatan, dan bio ikut tersimpan.
  - **Migrasi database cloud:** `supabase/migrations/20270107000000_hadir_profil_lengkap.sql`, sesudah `20270106000000`. Cadangkan dulu. Sebelum dipasang, lima kolom profil itu belum tersimpan dan Hadir memberi tahu guru. Dokumen: `docs/HADIR.md`. Uji: `npm run test:hadir`, `test:hadir:e2e`, `test:jadwal`, `test:sql`.
- **Aturan paket: ditolak, blokir email, harga 12 bulan, dan ekspor.**
  - **Ditolak:** akun yang pembayaran atau pengajuannya ditolak hanya mendapat batas PRO Gratis.
  - **Indikasi kecurangan:** admin bisa memblokir email saat menolak atau dari detail pelanggan. Email itu tidak bisa masuk atau mendaftar lagi sampai blokirnya dibuka.
  - **Harga 12 bulan:** 12 × harga bulanan, dengan potongan satu kali per akun (bawaan 1 bulan, bisa diubah di panel admin).
  - **Perpanjangan admin:** menekan ulang sesudah koneksi putus tidak menambah masa aktif dua kali.
  - **Ekspor data:** satu ZIP berisi data Hadir, isi cadangan, jawaban murid, dan berkas.
  - **Migrasi database cloud:** `supabase/migrations/20270106000000_edu_blokir_diskon_tahun.sql`, sesudah `20270105000000_edu_perbaikan_tagihan.sql`. Cadangkan dulu. Situs tetap jalan sebelum migrasi dipasang; harga baru dan blokir baru aktif sesudahnya. Dokumen: `docs/EDU-PRO.md`. Uji: `npm run test:sql`, `test:edu`, `test:akun:e2e`.
- **Studio tidak lagi membuang pekerjaan guru.**
  - **Lesson Planner:** mengganti identitas atau tabel tidak membuang suntingan RPP. Unggahan baru bertanya dulu dan bisa diurungkan. Berkas yang bukan rencana ditolak.
  - **Dua tab:** studio memberi tahu bila berkas yang sama diubah di tab lain, dan tidak saling menimpa.
  - **Assessment Studio:** menghapus satu soal tidak menggeser pasangan indikatornya. Kisi-kisi ringkas memuat semua indikator.
  - **Cadangan:** kuis dan lembar kerja bisa dipulihkan tanpa menggandakan. Berkas rusak dijelaskan dengan bahasa biasa.
  - **Game Studio:** Pratinjau tidak mengosongkan editor, dan keluar dari editor bertanya dulu.
  - Tanpa migrasi, tanpa dependensi baru, tanpa beban server. Dokumen: `docs/SIMPAN-STUDIO.md`. Uji: `npm run test:suntingan`, `npm run test:simpan:e2e`.
- **Jawaban murid tidak hilang lagi saat halaman termuat ulang.**
  - **Murid:** kuis, LKPD, dan materi dari tautan murid tersimpan di perangkat dan bisa dilanjutkan. Uraian panjang sampai utuh ke guru. Nilai disebut sementara selama uraian belum dinilai. Bila kiriman gagal, jawaban bisa diunduh.
  - **Guru:** Ruang pengumpulan menampilkan murid yang sudah mulai tetapi belum mengumpulkan, dengan tombol **Beri kesempatan lagi**. Setiap media baru punya tautan dan rekap sendiri.
  - **Beban server:** satu permintaan Worker tambahan per pembukaan halaman murid. Dokumen: `docs/DRAF-JAWABAN-MURID.md`. Uji: `npm run test:tautan:e2e`.
- **Hadir tidak kehilangan presensi dan nilai, dan aplikasi Android lebih siap untuk Play.**
  - **Hadir:** presensi dan nilai yang gagal disimpan tetap ada di perangkat dan dikirim ulang otomatis, dengan bilah penanda di bawah layar. Nilai yang diisi di HP tidak lagi tertimpa halaman yang terbuka di laptop. Batasannya ditulis di `docs/HADIR.md`, bagian Antrean simpan.
  - **Aplikasi Android:** kebijakan privasi, syarat, hapus akun, lapor, dan kontak tampil di dalam aplikasi tanpa menu web, tautan paket, atau donasi. Versi web tidak berubah.
  - **Masuk:** di bawah tombol Google pada layar Masuk tertulis persetujuan ketentuan dan kebijakan privasi.
  - **Privasi dan hapus akun:** menyebut cadangan database mingguan yang terenkripsi dan terhapus setelah 90 hari.
  - **Uji emulator Android 16:** bagian izin ditolak dibuat tahan terhadap jeda sistem.
  - **Beban server:** nilai memakai lebih sedikit permintaan tulis. Memuat ulang nilai saat jendela dibuka lagi menambah sedikit baca.
  - Tanpa migrasi dan tanpa dependensi baru. **Deploy:** Worker dan web bersamaan. Formulir di aplikasi butuh `app.edu.rutusdev.com` di daftar hostname Turnstile. Uji: `npm run test:hadir:e2e`, `test:smoke`, `test:app`, `test:app:e2e`. Belum diuji di HP sungguhan.
- **Perbaikan temuan audit: gelombang 1 dan 2.**
  - **Tagihan:** tab tagihan guru tampil lagi, lengkap dengan isi paket. Batas "hingga 200 murid terdaftar" disebut di kartu harga, keranjang, dan faktur.
  - **SADIRA Free** dan **Ruang Kelas Game Studio** (murid masuk dengan kode dari HP) berjalan lagi.
  - **Hadir:** rekap mengikuti periode, murid yang belum diabsen tidak lagi ditulis Hadir, "Ganti Seluruh Murid" menjaga presensi dan nilai murid yang cocok, hapus kelas dan kas menyebut akibatnya, satu rumus nilai untuk layar, cetak, dan Excel. **Aturan nilai:** kosong berarti belum dinilai, 0 berarti nol. Nilai akhir sebagian murid bisa berubah. Catatan: `docs/HADIR.md`.
  - **Assessment Studio:** kunci jawaban cetak dan Excel benar untuk soal Sesuai/Tidak Sesuai; kartu soal tidak lagi mencetak analisis yang belum dihitung.
  - **Admin dan pencarian:** media yang tidak dipakai bisa dihapus, pencarian dengan kalimat panjang dan pencarian pengguna admin berjalan. Tautan Karya membuka tab Karya.
  - **Kesehatan server:** batas D1 dan database cloud mengikuti paket (`D1_LIMIT_MB`, `CLOUD_DB_LIMIT_MB`, bawaan 500 MB). Pemeriksaan yang gagal tidak lagi tampil Sehat.
  - **Cadangan:** workflow mingguan untuk D1 dan database cloud ke bucket R2 privat, terenkripsi, dengan uji pulih. Skrip pulih database cloud diperbaiki. Baris D1 yang sangat panjang kini bisa dipulihkan.
  - **Uji otomatis:** `.github/workflows/uji.yml` di setiap pull request. Uji baru: `test:cepat`, `test:d1`, `test:token`, `test:kesehatan`, `test:sql`, `test:pulih:cloud`, `test:cadangan`, `test:hadir:e2e`, `test:sadira:e2e`, `test:studio:e2e`, `test:akun:e2e`.
  - **Privasi:** kebijakan privasi dan panel tautan menjelaskan bahwa daftar nama kelas ikut di halaman tautan bila guru memilih kelas.
  - Standar audit proyek: `docs/STANDAR-AUDIT.md`.
  - **Migrasi database cloud:** `20270105000000_edu_perbaikan_tagihan.sql`. Boleh dijalankan sebelum atau sesudah deploy. Tanpa migrasi D1, tanpa dependensi baru.
  - **Beban server:** hanya cadangan mingguan yang membaca seluruh D1 dan database cloud sekali seminggu, ditambah ruang R2 untuk 90 hari cadangan. "Ganti Seluruh Murid" dan rekap membaca data per halaman, jadi kelas besar memakai beberapa permintaan lebih banyak.
  - **Pasang:** buat bucket dan empat secret (`docs/BACKUP-RESTORE.md`, bagian Jadwal otomatis), jalankan migrasi, deploy Worker dan web bersamaan.
- **Slide dikendalikan guru, 12 gaya slide baru, dan slide yang selalu lolos pemeriksa.**
  - Cara **Langsung di kelas**: slide tampil di ponsel murid dan berpindah mengikuti guru. Panel kontrol guru menampilkan jawaban murid seketika, per slide, per soal, dan per murid. Layar kelas untuk proyektor terpisah dari panel. Cara standar tidak berubah dan tidak punya kendali guru.
  - Gaya baru: Neobrutalis, Papan tulis, Buku catatan, Komik, Retro 70-an, Majalah, Neon malam, Pastel lembut, Cetak biru, Alam, Batik Nusantara, Piksel.
  - Pemeriksa otomatis, prompt AI, dan template memakai aturan yang sama. Hasil AI yang terlalu padat dipecah otomatis tanpa membuang isi, dan hasil pemeriksaan tampil sebelum slide dimuat.
  - Slide yang sudah disimpan tidak berubah. Pilih ulang template untuk memakai isi yang sudah dirapikan.
  - Catatan: `docs/INTERAKSI-KELAS.md`, `docs/GAYA-SLIDE.md`, `docs/PEMERIKSA-SLIDE.md`. Uji: `npm run test:kendali`, `test:gaya-slide`, `test:live`, `test:template`, `test:prompt`.
  - Tanpa migrasi dan tanpa dependensi baru. **Deploy:** Worker dan web bersamaan. Akhiri sesi langsung yang sedang berjalan sebelum deploy. Belum diuji di ponsel sungguhan.
- **Materi slide template ditulis ulang: lebih dalam, kontekstual, dan interaktif, dikelompokkan MOTS dan HOTS.**
  - Semua 140 topik SD, SMP, SMA, dan SMK (termasuk varian British) kini punya penjelasan utuh, empat kartu isi, dan contoh nyata untuk setiap konsep.
  - Kelompok MOTS: materi, Ayo Cocokkan (seret dan lepas), Contoh Terbimbing, Cek Pemahaman, Latihan 1 dan 2. Kelompok HOTS: Studi Kasus, Adu Pendapat, Latihan 3, Tantangan Mencipta.
  - Semua pertanyaan punya tempat menjawab: 18 sampai 19 jajak pendapat, jawaban terbuka, dan curah pendapat per materi.
  - Layar lebar: materi di kiri dan pertanyaan di kanan, sehingga hampir tidak perlu menggulir.
  - Batas teks template di Learning Media Studio naik dari 20.000 menjadi 40.000 karakter.
  - Materi yang sudah dibuka atau disimpan sebelumnya tidak berubah. Pilih ulang template untuk memakai isi baru.
  - Berkas: `web/src/akun/isi/kaya-*.ts`, `isi/index.ts`, `templateTurunan.ts`, `perangkat-ajar/materi/utils/`, `learning-media-studio/`, `tests/template-isi.mjs`. Uji: `npm run test:template`.
  - Tanpa migrasi dan tanpa dependensi baru. **Deploy:** web saja.
- **Tampilan studio tidak lagi berantakan setelah situs diperbarui.**
  - Sebabnya: saat situs sedang diperbarui, halaman baru bisa meminta berkas gaya yang belum sampai di server terdekat. Server menjawab dengan pengalihan `301`, dan peramban menyimpan jawaban itu terus, sehingga gaya tetap hilang walau berkasnya sudah ada.
  - `worker/index.ts`: berkas yang tidak ada dijawab 404 tanpa disimpan. `web/public/pulih.js` (dimuat di halaman Akun, Hadir, dan semua studio React): gaya atau skrip yang gagal dimuat diambil ulang; bila perlu halaman dimuat ulang, paling banyak sekali per menit.
  - Uji: `npm run test:pulih` setelah `npx vite build web`.
- **Pengingat mengajar di aplikasi Android, tahap 2, dan perapian halaman PRO.**
  - Aplikasi Hadir Guru: tombol **Pasang pengingat mengajar** dan **Matikan pengingat** di halaman Jadwal mengajar. Pilihan 5, 10, atau 15 menit, notifikasi lokal tiap minggu, tetap jalan saat luring dan setelah HP dinyalakan ulang. Versi 1.1.0 (`versionCode` 2).
  - Tombolnya hanya tampil di aplikasi Android. Web dan peramban biasa tidak berubah. Tanpa tabel, migrasi, endpoint, atau dependensi baru.
  - Halaman PRO: halaman Berkas tidak lagi melebar di HP, panel kuota diringkas di luar Beranda, tab aktif selalu terlihat, bilah atas studio tidak lagi tiga baris di HP, email dan status undangan sekolah tidak terpotong, dan bagian yang gagal dimuat menampilkan tombol Muat ulang, bukan halaman kosong.
  - Aksesibilitas: kontras kartu Hadir dan jadwal, label isian Quiz Studio, tabel hasil murid bisa digeser dengan papan ketik. Judul Learning Media Studio memakai huruf yang sama dengan studio lain.
  - Kebijakan privasi, `docs/data-safety.md`, `docs/play-store.md`, dan `docs/PENGINGAT-MENGAJAR.md` diperbarui.
  - Setelah dipasang: deploy web lebih dulu, baru unggah AAB baru dari workflow **Android AAB**. Pengingat belum diuji di HP sungguhan; langkahnya ada di `docs/PENGINGAT-MENGAJAR.md`.
- **43 skill 3D, web interaktif, dan animasi untuk agen AI.** Dipasang di `.claude/skills/` dan `.claude/kit/`. Daftar, lisensi, dan persiapan: `docs/SKILL-3D-ANIMASI.md`. Perhatikan `parametric-3d-printing` yang lisensinya hanya untuk keperluan nonkomersial. Tidak memengaruhi situs. Tanpa migrasi, tanpa deploy.
- **Pulau Misteri 3D, fase 2 sampai 4: lima kawasan Nusantara, teka-teki, dan jurnal.**
  - Lima bab: Pantai dan Desa Nelayan, Hutan Tropis, Sungai dan Gua Karst, Pelataran Candi, Puncak Mercusuar. Isinya antara lain rumah panggung, bambu, beringin, rotan, mangrove, gua, air terjun, candi, warga, dan satwa.
  - Teka-teki: pecahan peta, peti ke batu pijak, urutan tuas, arah arca, dan cermin cahaya. Gerbang terbuka setelah teka-teki dan pos misi di bab itu selesai.
  - Kompas, penunjuk tujuan, tombol aksi, jurnal (peta, bab, koleksi, lencana), dan pergi cepat ke kawasan yang sudah terbuka.
  - Soal yang pernah salah muncul lagi di Batu Ulasan pada bab berikutnya. Jawabannya tidak mengubah nilai.
  - XP jelajah, lencana, dan koleksi tersimpan di perangkat. Skor, soal guru, avatar, dan hasil yang dikirim ke guru tidak diubah.
  - Musik dan suara berbeda per kawasan. Bagian yang jauh tidak digambar agar ringan.
  - Tanpa dependensi baru. Catatan: `docs/PULAU-MISTERI-3D.md`. Uji: `npm run test:pulau`. Belum diuji di ponsel sungguhan.
  - Berkas: `web/src/game-studio/engine3d/`, `components/MysteryIsland3D.tsx`, `components/JurnalPulau.tsx`, `components/EditorView.tsx`, `App.tsx`, `templates.ts`, `contentAdapter.ts`, `audio.ts`, `tests/pulau-fisika.mjs`.
  - Tanpa migrasi. **Deploy:** web saja.
- **Pengingat mengajar Android, Tahap 1 (uji jalur saja).** Tombol "Uji kirim jadwal ke aplikasi" di halaman Jadwal mengajar, hanya di host aplikasi pada HP Android. Tombol membuka `ReminderActivity`, yang menampilkan jumlah baris yang diterima. Belum ada pengingat, penyimpanan, notifikasi, atau izin baru. Workflow Android AAB kini juga membuat `hadir-guru-apk-uji` untuk dipasang di HP. Cara menguji: `docs/PENGINGAT-MENGAJAR.md`. Tanpa migrasi, tanpa dependensi baru, tanpa beban server. **Deploy:** web, lalu pasang APK uji.
- **Pulau Misteri 3D, fase 1: fisika, kaki, kamera.**
  - Karakter tidak lagi menembus pohon, batu, pilar, gerbang, mercusuar, atau peti harta. Bentuk tabrakan mengikuti bentuk bendanya.
  - Kaki menapak di permukaan yang digambar, saat berjalan maupun diam, dan miring mengikuti lereng. Lompat punya tahap naik, turun, mendarat, dan pulih.
  - Kamera mendekat atau bergeser saat terhalang. Daun palem yang menutupi menjadi tembus pandang.
  - Peti kayu bisa didorong dan dinaiki. Suara langkah berbeda di pasir, rumput, tanah, batu, dan kayu.
  - Menu jeda: kecepatan putar kamera dan bantuan gerak.
  - **Perbaikan gerbang:** gerbang dulu terbuka satu zona lebih awal; kini terbuka setelah semua pos di zona sebelumnya selesai.
  - **Jawaban salah** di mode latihan menampilkan petunjuk, bukan kunci.
  - Kecepatan jalan diturunkan sekitar 15% agar langkahnya wajar.
  - Tanpa dependensi baru. Skor, XP, soal guru, avatar, dan penyimpanan tidak diubah. Catatan: `docs/PULAU-MISTERI-3D.md`. Uji: `npm run test:pulau`.
  - Tanpa migrasi. **Deploy:** web saja.
- **Rutusdev Kart Racing (2D): gas otomatis, karakter baru, ban berputar, gambar tidak terpotong.**
  - **Kendali:** kart melaju sendiri. Murid cukup belok, mengerem, drift, dan memakai turbo atau item. Bantuan kemudi menahan kart di jalur saat tombol dilepas. Tombol GAS dihapus.
  - **Karakter:** paket gambar 03 dibuat sendiri dari model 3D (RUTU, ARKA, KIRA, DINA), 16 arah hadap, proporsi seragam. Tidak ada bagian yang menyentuh tepi bingkai; pengemas gambar menolak bila terpotong.
  - **Ban:** keempat ban berputar 4 fase di semua arah, secepat laju kart.
  - **Ekspresi:** santai, senang, semangat, fokus, kaget, dan sedih, tampil di wajah saat balapan, di papan posisi, dan di hasil akhir.
  - Karakter baru juga dipakai Quiz Racing, Mystery Escape, dan Sort & Match. Quiz Racing tetap gas manual.
  - Berkas: `games/kart-racing/*`, `karakterBersama.ts`, `characterRenderer.ts`, `web/public/assets/kart/*`, `scripts/olah-karakter-kart.mjs`, `aset-sumber/karakter-kart-03/` (sumber model). Uji: `npm run test:kart`, `npm run test:aset`.
  - Tanpa migrasi. **Deploy:** web saja.
- **Logo sparkles dihapus dan dilarang.** Tiga ikon terakhir diganti: "Isi prompt" (Game Studio), "Susun Ulang Otomatis" (petualangan), dan "Susun Slide" (editor slide). Tanda bintang pada "Sorotan guru" di `/ikut` juga dihapus. Larangan ada di `docs/ATURAN-AI.md` nomor 7, `CLAUDE.md`, dan `AGENTS.md`. `npm run check:ikon` (baru) menggagalkan `typecheck` dan `deploy` bila sparkles muncul lagi. Bintang nilai di game tetap ada. Tanpa migrasi. **Deploy:** web saja.
- **Listening bersuara di Quiz Studio dan Worksheet Studio.**
  - **Kuis:** tiap soal punya panel "Tambah listening" (tertutup): teks yang dibacakan, bahasa, izin membuka teks, dan tombol coba. Format tempel: `AUDIO: teks | Bahasa: en-GB`. Kolom Excel/CSV: `audio`.
  - **LKPD:** blok baru **Listening** (`@dengar` dengan `teks:` dan `bahasa:`), juga di Excel dan cetakan. Kunci cetak guru memuat teks audionya.
  - **Murid:** Putar audio, Putar pelan, Berhenti. Teks tersembunyi; ditampilkan bila peramban tidak punya suara. Berjalan juga di berkas HTML yang diunduh.
  - **Prompt AI** kuis dan LKPD kini meminta listening bersuara bila mapelnya bahasa atau guru memintanya.
  - **Batas:** mutu dan ketersediaan suara mengikuti perangkat murid. Teks audio ada di berkas murid, jadi jangan diandalkan untuk ujian berisiko tinggi.
  - Berkas: `web/public/tools/suara.js` (baru), `quiz-studio/{core,engine,app}.js`, `worksheet-studio/{app,engine,excel,print,sw}.js`, `jalur-prompt.js`, kedua `engine.css` dan `index.html`, tutorial kuis dan LKPD. `workflow/materiHtml.ts` yang tidak terpakai dihapus, sehingga `npm run typecheck` kembali bersih. Uji: `npm run test:listening`. Tanpa migrasi dan dependensi baru. **Deploy:** web dan Worker (tutorial).
- **Prompt "Dibantu AI" lebih kaya di slide, kuis, dan LKPD.**
  - **Guru cukup bercerita:** kegiatan apa dan cara belajar yang diinginkan. Aplikasi membaca mapel, jenjang, model belajar, waktu, jumlah, dan larangan ("tanpa listening"), lalu menampilkan "Yang akan disusun" sebelum prompt disalin.
  - **Jalur otomatis:** 10 model belajar dengan tahap berurutan, ditambah alur khusus mapel bahasa dan Pembelajaran Mendalam sebagai pilihan bawaan. Tiap tahap dipetakan ke elemen yang benar-benar dikenal editor.
  - **Slide:** listening dan dialog bersuara, ilustrasi bergerak, `[Jajak]`, `[Terbuka]`, `[Curah]`, dan soal latihan bersuara (`| Audio:`). Contoh di prompt dibedakan untuk mapel bahasa (en-GB) dan mapel umum.
  - **Keluaran:** satu blok kode Markdown tanpa komentar. Bila AI tetap menambah kalimat pembuka atau penutup, kuis dan LKPD membuangnya saat ditempel.
  - Berkas: `web/public/tools/jalur-prompt.js` (baru), `workflow/jalurPrompt.ts` (baru), `ImporSlideAIPanel.tsx`, `slideKaya.ts`, `soalAI.ts`, `quiz-studio/app.js`, `worksheet-studio/{app,excel,sw}.js`, `learning-media-studio/App.tsx`. Uji: `npm run test:prompt`. Dokumen: `docs/PROMPT-AI.md`. Tanpa migrasi, tanpa request server, tanpa dependensi baru. **Deploy:** web saja.
- **Interaksi Kelas: Jajak Pendapat, Jawaban Terbuka, dan Curah Pendapat langsung di slide presentasi.**
  - **Format baris:** `[Jajak]`, `[Terbuka]`, dan `[Curah]` (beserta alias Polling dan Open-ended). Tombol tambahnya ada di tab baru **Interaksi Kelas** (PRO) dan di "Sisipkan elemen" pada kartu slide.
  - **Dua cara pakai.**
    - **Langsung di kelas** (PRO): murid bergabung di `edu.rutusdev.com/ikut` dengan kode atau QR tanpa akun. Hasil tampil seketika di layar presentasi: batang/lingkaran dengan jumlah dan %, kartu jawaban, awan kata, timer, tutup/buka, sorot jawaban pilihan guru, moderasi, anonim, hasil ke ponsel murid, kunci, dan akhiri sesi. Ringkasan masuk Riwayat, dengan ekspor CSV.
    - **Cara standar** (semua paket, tanpa sesi langsung): murid menjawab di slide yang dibagikan, dan jawabannya ikut di laporan Kirim nilai.
    - Kedua cara punya opsi **Murid hanya melihat**.
  - **Server:** Durable Object `LiveRoom` dengan WebSocket Hibernation (`worker/live.ts`), satu ruang per sesi, siaran digabung ≤1/detik. D1 hanya ditulis saat mulai dan saat selesai (migrasi `0047`), lalu penyimpanan ruang dihapus.
  - **Jatah:** PRO Gratis 8 sesi/bulan dengan 40 murid; PRO berbayar 100 sesi/bulan dengan 150 murid.
  - **Deploy:** binding DO `LIVE_ROOM` + migrasi `v2-live-room` dan ratelimit `RATE_LIMITER_LIVE` sudah ada di `wrangler.jsonc`. Jalankan `npm run d1:migrate`. Tidak ada secret baru.
  - **Uji:** `npm run test:interaksi`, `npm run test:live` (beban 20/40/100 murid di workerd lokal).
  - **Dokumen:** `docs/INTERAKSI-KELAS.md`, termasuk laporan efisiensi pada harga saat ini.
- **Beranda: jarak huruf judul dan subjudul hero lebih lega di PC dan tablet landscape.** Mulai lebar 600 px, judul "Aplikasi Digital untuk Guru Indonesia" memakai bobot 700, letter-spacing -0,02em (sebelumnya -0,055em), dan word-spacing 0,06em. Subjudul memakai bobot 600 dan -0,01em. Tampilan ponsel tidak berubah (`web/public/edu.css`).
- **Template slide siap pakai: ilustrasi bergerak, istilah bersuara, listening, dan latihan interaktif beragam.** Semua 148 template slide (`slideDasar` di `web/src/akun/templateTurunan.ts`) kini memakai fitur yang sudah ada di slide: `[Ilustrasi]` dengan gerak beragam di sampul, Tujuan, peta alur materi, konsep, Miskonsepsi, Tantangan, dan Refleksi; slide Istilah Kunci dengan kartu `[Kosakata]` bersuara; slide Listening/Menyimak (`[Dengar]` atau `[Dialog]`) untuk Bahasa Indonesia, Inggris (en-US/en-GB), dan Arab. Tiga slide Latihan kini menjadi slide soal interaktif dengan PG, Benar/Salah, Menjodohkan, Isian, Uraian menalar, dan PG listening (`Audio:`) untuk mapel bahasa. Penanda baru `[Soal]` di `slideKaya.ts` (format baris `soalLatihan.ts`) menjadikan slide itu `kind: 'soal'` di Learning Media Studio dan panel Impor slide AI. Tanpa request server baru dan tanpa dependensi baru. Uji: `npm run test:template` (5305 lulus), `npm run test:media` (34 lulus).
- **Notifikasi admin lebih cepat dari email pendaftaran.** Penyebab lambat: jalur instan database cloud ke Worker butuh `edu.notify_cfg` dan `NOTIFY_SECRET` yang diisi manual dan tidak terdokumentasi, sehingga kabar hanya masuk lewat cron 10 menit. Sekarang Worker memasang alamat dan kunci webhook sendiri setiap sapuan (kunci dari `NOTIFY_SECRET` atau diturunkan dari `SADIRA_DB_SECRET`), panel admin menarik kabar terbaru saat dibuka atau saat tab kembali aktif (paling sering sekali per menit), dan lonceng menampilkan peringatan bila `pg_net` belum aktif. Langkah deploy: jalankan migrasi database cloud `20270104000000_edu_notif_otomatis.sql` dan migrasi D1 `0046_admin_notif_meta.sql`, lalu deploy Worker. Jalur instan aktif paling lambat 10 menit setelah deploy (sapuan cron pertama) atau saat panel admin dibuka. Berkas: `worker/notif.ts`, `web/src/admin/Notif.tsx`, `web/src/admin/admin.css`, `tests/admin-notif.mjs`, `supabase/tests/edu_notif_otomatis.sql`, `docs/EDU-PRO.md`. Tanpa dependensi baru.
- **Web PRO: pill langkah editor masuk header kedua.** Di ruang kerja PRO web, bilah langkah Worksheet Studio (Lembar, Susun, Pratinjau, Cetak, Kirim, Rekap), Quiz Studio (Identitas, Soal, Atur, Terbit), dan Assessment Studio pindah dari pill bawah ke header kedua studio, sejajar dengan status Tersimpan, seperti di app.edu. Berlaku di semua lebar layar untuk Quiz dan Worksheet; Assessment Studio di layar lebar tetap memakai navigasi desktopnya. Versi Free mandiri dan app tidak berubah. Berkas: `web/public/edu-app.js`, `web/public/edu-head.css`, `tests/template-editor.mjs`, `docs/play-store.md`. Tanpa migrasi dan tanpa request server baru.
- **Editor kuis, LKPD, dan slide: Identitas dulu, lalu Manual · Template · Excel / File · Dibantu AI.** Worksheet Studio mendapat tab Manual dan bagian Identitas di atas tab (dipakai prompt AI dan mengisi kolom kosong lembar dari template, Excel, atau AI). Slide mendapat bagian Identitas di atas tab dan tab baru Excel / File (.xlsx, .csv, .md, .txt) dengan template CSV. Tab Markdown / AI di Quiz Studio menjadi Dibantu AI. Berkas: `web/public/tools/worksheet-studio/app.js`, `app.css`, `web/src/learning-media-studio/App.tsx`, `simpanan.ts`, `web/public/tools/quiz-studio/app.js`, `tests/template-editor.mjs`, `docs/COMMUNITY-LIBRARY.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Editor kuis, LKPD, dan slide: template dan cara isi dalam satu baris tab.** Tombol Template di bilah atas dipindah menjadi tab di editor. Quiz Studio: Manual · Template · Excel / File · Markdown / AI · Bank Soal, dengan pengaturan soal dan Bentuk Tes di atas tab sehingga prompt AI langsung memakai bentuk yang dicentang tanpa membuka Manual dulu. Worksheet Studio: kartu Mulai lembar baru dengan tab Template · Excel / File · Dibantu AI. Slide: tab Dibantu AI · Template · Tulis sendiri · Contoh. Berlaku di web dan app.edu (ruang kerja PRO). Berkas: `web/src/akun/templateJembatan.ts`, `web/src/akun/Ruang.tsx`, `web/public/edu-template.js`, `web/public/edu-template.css`, `web/public/tools/quiz-studio/app.js` dan `index.html`, `web/public/tools/worksheet-studio/app.js`, `app.css`, dan `index.html`, `web/src/learning-media-studio/App.tsx`, `web/tools/learning-media-studio/index.html`, `tests/template-editor.mjs`, `docs/COMMUNITY-LIBRARY.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Tautan murid: panduan lipat cara murid mengerjakan.** Kartu Tautan murid (LKPD, Quiz Studio, slide materi) kini punya panduan lima langkah bergambar yang bisa disembunyikan: Buat tautan, Bagikan, Murid membuka di peramban tanpa akun dan tanpa aplikasi, Kerjakan dan kirim, Lihat nilai di Ruang pengumpulan. Status buka/tutup diingat per perangkat. Berkas: `web/public/edu-cloud.js`, `web/public/edu-cloud.css`, `tests/app-host.mjs`, `docs/EDU-PRO.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Hadir: lambang kop dari berkas lokal.** Preset Tut Wuri Handayani, Garuda Pancasila, dan SMK Bermutu untuk Indonesia kini memakai gambar asli di `web/public/brand/kop/` (tut-wuri-handayani.png, garuda.png, smk-bermutu.png). Tautan Wikipedia dan SVG buatan (Garuda tiruan, SMK BISA) dihapus. Kop tersimpan yang masih memakai nilai lama otomatis dipindah ke berkas lokal; SMK BISA lama dilepas. Berkas: `hadir/utils/printConfig.ts`, `hadir/components/PrintConfigManualEditor.tsx`, `PrintableDocument.tsx`, `print/LetterheadPreview.tsx`, `print/LogoEmbedTab.tsx`, `tests/hadir-logo.mjs` (baru, `npm run test:logo`). Tanpa migrasi, tanpa dependensi baru.
- **Android: Game Studio benar-benar tertutup di aplikasi.** Sebelumnya kartu Game Studio di Ruang disembunyikan, tetapi akun PRO berfitur game masih bisa membukanya dari menu akun, rute `#app/game-studio`, atau kartu game di Library Template, sehingga tab Paket (harga Rp dan pembelian lewat WhatsApp) bisa tampil di app dan melanggar kebijakan pembayaran Play. Kini `canOpen` menolak `game-studio` saat `isApp()`, Library Template di app tanpa kartu game, dan `/tools/game-studio/` di host app mengalihkan ke `/akun/#ruang`. Web tidak berubah. Uji `tests/app-host.mjs` diperbarui (CSP Godot Greenway 3D yang sah, tiga pemeriksaan penutup Game Studio) dan `tests/e2e-app-nav.mjs` disesuaikan dengan tutorial SADIRA dan jadwal wajib Hadir. Syarat bila kelak Game Studio dimasukkan ke app ada di `docs/play-store.md`. Berkas: `akun/lib.ts`, `akun/Pustaka.tsx`, `game-studio/main.tsx`, `docs/data-safety.md`, `docs/play-store.md`. Tanpa migrasi, tanpa dependensi baru.
- **Kartu Sort & Match untuk semua mapel dan editor game lewat tiga jalur.** Library Template kini memuat 140 kartu game Sort & Match (satu per topik kurikulum, semua mapel SD sampai SMK) yang langsung terbuka di editor Game Studio dengan mapel dan kelas terisi. Editor game hanya terbuka lewat dialog tiga pilihan: Edit manual, Isi prompt, dan Pakai template. Pilihan Muat dari Template di dalam editor dihapus, dan panel prompt hanya tampil di jalur Isi prompt. Berkas: `akun/templateTurunan.ts`, `game-studio/App.tsx`, `game-studio/components/MulaiEditor.tsx` (baru), `game-studio/components/EditorView.tsx`, `game-studio/components/RancangMateri.tsx`, `game-studio/components/TutorialPro.tsx`, `tests/template-isi.mjs` (4723 pemeriksaan), `docs/GAME-STUDIO.md`, `docs/COMMUNITY-LIBRARY.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Varian British English untuk template Bahasa Inggris.** 8 topik Bahasa Inggris (SD sampai SMK) kini punya slide, kuis, dan LKPD versi British English (en-GB) di Library Template, di samping versi American English (en-US). Ejaan diseragamkan per varian, kosakata Amerika diganti padanan Inggris pada varian British, dan suara bacaan slide memakai en-GB dengan prioritas suara perempuan Inggris. Berkas: `akun/templateTurunan.ts`, `perangkat-ajar/materi/utils/materiHtml.ts`, `perangkat-ajar/workflow/materiHtml.ts`, `tests/template-isi.mjs` (3462 pemeriksaan), `docs/COMMUNITY-LIBRARY.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Materi slide Library Template diperdalam, nama penyedia di privasi dibuat umum, dan H1 beranda lebih SEO.**
  - **Pendalaman 140 topik** (`web/src/akun/isi/dalam-*.ts`, baru): tujuan pembelajaran spesifik, apersepsi, pemantik, mengapa penting, contoh terbimbing langkah demi langkah, miskonsepsi beserta koreksinya, 2 soal menantang berpembahasan, dan tugas penerapan berkriteria.
  - **Slide disusun ulang** sesuai standar Generator Prompt: Tujuan, Apersepsi dan Pemantik, Materi (satu konsep per slide), Contoh, Contoh Terbimbing, Miskonsepsi, Latihan Mudah, Sedang, Menantang, Pembahasan, Tantangan Penerapan, Refleksi spesifik. Slide generik (Menenangkan Diri, Tantangan Seru, refleksi 3-2-1 umum) dihapus. Kuis menjadi 9 soal (tambah 2 soal menalar dan soal miskonsepsi, uraian penerapan memakai tugas berkriteria). LKPD memakai tujuan spesifik, apersepsi, contoh terbimbing, soal miskonsepsi, dan tugas penerapan.
  - **Privasi:** nama penyedia infrastruktur diganti kategori umum ("penyedia infrastruktur cloud, jaringan, dan database cloud"), sesuai UU PDP dan GDPR Pasal 13 yang membolehkan kategori penerima. Google, AdSense, YouTube, dan Vimeo tetap disebut karena diwajibkan kebijakan AdSense; nama cookie tetap ditulis.
  - **Beranda:** H1 menjadi "Aplikasi Digital untuk Guru Indonesia".
  - Berkas: `akun/isi/index.ts`, `akun/isi/dalam-*.ts`, `akun/templateTurunan.ts`, `worker/public.ts`, `tests/template-isi.mjs` (3417 pemeriksaan), `docs/COMMUNITY-LIBRARY.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru. **Deploy:** deploy Worker dan web.
- **SEO, privasi cookie, dan meta halaman publik.** Judul halaman pilar dipendekkan tanpa kata menggantung (`judulPilar` di `worker/public.ts`). Kebijakan Privasi diberi bagian Cookie dan penyimpanan peramban, dan baris jaringan iklan hanya tampil bila iklan aktif. Deskripsi meta Game Studio, Quiz Studio, dan SADIRA dipangkas ke ≤160 karakter, dan judul `/tools/game-studio/` dibedakan dari `/apps/game-studio/`. Migrasi D1 `0045_seo_deskripsi_rapi.sql` (idempotent) memperbarui deskripsi SEO Game Studio (sebelumnya masih "1 game Quiz Racing") dan Lesson Planner. Uji baru di `tests/smoke.mjs`. Rekomendasi dasbor Cloudflare dan konten ada di `docs/ADSENSE.md`. **Deploy:** `npx wrangler d1 migrations apply` lalu deploy Worker. Tanpa dependensi baru.
- **Library Template siap pakai dan perapian UI PRO.**
  - **Template kurikulum (560):** 140 topik SD sampai SMK kini berisi materi sungguhan di `web/src/akun/isi/` (ringkasan, 3 konsep kunci, contoh, 4 soal pilihan ganda berpembahasan, 3 pasangan menjodohkan). Slide mendapat halaman Materi, Konsep Kunci, Contoh, Cek Pemahaman, dan Pembahasan; kuis menjadi 7 soal (4 PG, 1 menjodohkan, 2 uraian); LKPD mendapat bacaan, 3 PG, dan 1 menjodohkan. Kunci A–D seimbang (140 per huruf). Empat contoh LKPD bawaan Worksheet Studio juga diberi bacaan dan soal.
  - **Template game (9):** masing-masing 8 pos misi bermateri dengan pembahasan (`templateMisi.ts`); Sort & Match 10 item. Posisi dan lebar dunia tetap dalam batas klem server.
  - **UI:** langkah Rancang Materi berkartu biru muda dengan nomor biru tua; daftar pos misi di Editor dan dunia di Petualangan tertutup sampai dibuka guru; filter Koleksi Permainan memakai slider panah; kartu Pustaka biru muda (`rt-card-biru`); bilah atas ruang kerja `/akun/` turun baris di bawah 1024 px tanpa meluap; tombol ikon editor slide lebih lembut; tab utama Game Studio terlihat semua di 320 px (grid 2 kolom).
  - **Uji:** `npm run test:template` (baru, 1737 pemeriksaan); `tests/editor-pro.mjs` disesuaikan dengan kelas bilah baru.
  - Berkas: `akun/isi/*` (baru), `akun/templateTurunan.ts`, `akun/Pustaka.tsx`, `akun/Ruang.tsx`, `game-studio/templateMisi.ts` (baru), `game-studio/templates.ts`, `game-studio/App.tsx`, `GulirPanah.tsx`, `RancangMateri.tsx`, `EditorView.tsx`, `AdventureBuilder.tsx`, editor slide (`SlideEditor.tsx`, `SlideBlokEditor.tsx`, `SlideRichEditor.tsx`, `EditorIlustrasiKaya.tsx`), `perangkat-ajar/styles/rutus.css`, `public/tools/worksheet-studio/app.js`, `tests/template-isi.mjs`, `package.json`, `docs/COMMUNITY-LIBRARY.md`, `docs/GAME-STUDIO.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Game Studio: semua game 2D gratis, game 3D khusus PRO, dan Kart Racing lebih ringan.**
  - **Akses:** Paket Free kini membuka Adventure Quest, Sort & Match, Mystery Escape, dan Quiz Racing (juga Petualangan Dunia dengan level 2D). Mystery Island 3D dan Kart Racing hanya PRO. Server ikut: `DEFAULT_LIMITS.free.genres = GENRES_2D` dan migrasi D1 `0044_game_studio_free_2d.sql` (idempotent) memperbarui `tier_limits` serta deskripsi katalog.
  - **HTML mandiri untuk semua game 2D:** tombol Unduh di kartu game Free muncul untuk keempat game 2D. Berkas HTML membawa genre dan konfigurasinya; murid bermain lalu mengirim nilai lewat WhatsApp, grup WhatsApp, email, atau Google Spreadsheet (kode Apps Script tetap sama). Data HTML lama (Quiz Racing) tetap terbaca. Ukuran `pemain.js` naik dari sekitar 524 KB ke 737 KB.
  - **Teks dan tutorial:** deskripsi paket, katalog, meta halaman, Hub akun, chatbot, pesan server, dan panduan baru "Cara pakai Paket Free (5 langkah)" diperbarui. Label "Pratinjau lokal" di game diganti "Nilai di perangkat ini".
  - **Kart Racing:** lapisan statis dipanggang per potongan (lihat `docs/KART-RACING.md`); kerja per frame turun sekitar 4x. Quiz Racing diukur sudah ringan (sekitar 0,8 ms JS per frame), jadi tidak diubah.
  - Berkas: `access.ts`, `kirimNilai.ts`, `StudentLinkView.tsx`, `SharePanel.tsx`, `App.tsx`, `TutorialPro.tsx`, `templates.ts`, `GameCanvas.tsx`, `SortMatchGame.tsx`, `kart-racing/track/lapisanStatis.ts` (baru), `RaceScene.ts`, `worker/game.ts`, `worker/bot.ts`, `akun/Hub.tsx`, `akun/lib.ts`, `tools/game-studio/index.html`, `migrations/0044_game_studio_free_2d.sql`, `tests/game-studio.mjs`, dokumen. **Deploy:** `npx wrangler d1 migrations apply` lalu deploy Worker. Tanpa dependensi baru.
- **Karakter game dirapikan: lencana huruf dihapus, roda berputar alami, rambut ARKA utuh, wajah 3D berekspresi.**
  - **Kart:** lencana huruf R/A/K/D yang tampak ditempel dihapus dari semua pose dan diisi ulang dengan warna bodi kart. Ujung rambut ARKA di pose depan, yang terpotong di lembar asli, dilengkapi sehingga kepala di Kart Racing dan game 2D tidak lagi rata di atas.
  - **Roda:** roda piksel pihak ketiga diganti pelek yang dipotong dari sprite sendiri. Pelek berputar sesuai kecepatan dan dipipihkan mengikuti perspektif tiap roda, jadi diam pun bentuknya sama dengan gambar. ARKA, KIRA, dan DINA memakai pelek berjari RUTU yang diwarnai ulang sesuai warna pelek aslinya, karena pelek mangkuk polos mereka tidak terlihat berputar. Ban tetap dari gambar.
  - **Mystery Island 3D:** wajah gambar yang ditempel di kepala 3D dihapus; kepala memakai wajah 3D. Ekspresi berganti halus: gembira saat jawaban benar, sedih saat salah, kaget saat melompat, fokus saat berlari, dan berkedip.
  - Versi aset naik ke `?v=4`. Berkas: `aset-sumber/karakter-kart-02/characters/*`, `scripts/olah-karakter-kart.mjs`, `scripts/lib-roda.mjs`, `kart-racing/config/roda.ts`, `RaceScene.ts`, `engine3d/islandAssets.ts`, `MysteryIsland3D.tsx`, `karakterBersama.ts`, `web/public/assets/kart/*`, `tests/aset-lisensi.mjs`, `tests/game-studio-characters.mjs`, `docs/KART-RACING.md`, `docs/GAME-STUDIO.md`. `aset-sumber/roda-kart/` dihapus. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Keamanan dan skala PRO untuk 1000 guru, plus panel Kesehatan server.**
  - **Bug kehilangan data diperbaiki:** rekonsiliasi R2 harian menghapus halaman murid `/s/` (`edu/pages/`) yang berumur lebih dari 24 jam karena dianggap yatim. Kini hanya berkas datar yang diperiksa. Tautan murid yang sudah hilang: terbitkan ulang dari studio, alamatnya tetap.
  - **Gerbang kode salah per IP** (`RATE_LIMITER_MISS`, 60/menit, blokir 60 detik) di Game Studio publik, pengumpul kuis, halaman `/s/`, dan verifikasi token login. Info ruang dan halaman yang tidak ada di-cache.
  - **Kuota kuis tidak bisa dihabiskan dengan banjir tombol Mulai** (pengerjaan terbuka dihitung per nama unik, maks. 20% jatah).
  - **Jawaban game bersamaan tidak saling menimpa** (UPDATE bersyarat + 409 `busy`, klien mengulang otomatis). Handler progres ruang kelas memakai cache ruang 5 detik dan satu kueri JOIN.
  - **D1 lebih hemat:** isi cadangan baru di R2, hasil kiriman maks. 48 KB, cache hak akses 30 detik di memori.
  - **Database cloud:** RLS memakai `(select auth.uid())`, batas panjang teks Hadir, aksi `health`.
  - **Panel admin Kesehatan server** (D1, database cloud, dan analitik Cloudflare opsional) dengan peringatan harian di lonceng.
  - **Berkas:** `worker/util.ts`, `worker/game.ts`, `worker/edu.ts`, `worker/edu-cost.ts`, `worker/health.ts` (baru), `worker/notif.ts`, `web/src/game-studio/api.ts`, `web/src/admin/EduHealth.tsx` (baru), `EduPro.tsx`, `Notif.tsx`, `admin.css`, `wrangler.jsonc`, `supabase/migrations/20270103000000_edu_keamanan_skala.sql`, `supabase/tests/edu_keamanan_skala.sql`, `tests/edu.mjs`, `tests/game-studio.mjs`, `docs/EDU-PRO.md`, `docs/GAME-STUDIO.md`.
  - **Deploy:** jalankan migrasi database cloud `20270103000000_edu_keamanan_skala.sql`; deploy Worker (binding rate limit baru 2012 ikut `wrangler.jsonc`); opsional `npx wrangler secret put CF_ANALYTICS_TOKEN` (izin Account Analytics: Read) dan `npx wrangler secret put CF_ACCOUNT_ID`. Tanpa migrasi D1, tanpa dependensi baru.

- **Ruang kerja PRO: tombol Template dan Karya, form mulai kosong, footer Game Studio seragam.** Bilah atas setiap editor di `/akun/` kini punya tombol **Template** (Pustaka bagian Template) dan **Karya** (Pustaka bagian Karya saya), dan bilah turun baris di layar sempit agar tidak meluap di 320 px. Di PRO, Game Studio tidak lagi mengisi game contoh dan Assessment Studio mulai tanpa soal contoh (tombol reset menjadi Kosongkan semua data); jalur Free tidak berubah. Footer Game Studio kini memuat logo, teks PRO/Free, dan tombol donasi (tersembunyi di PRO) seperti studio lain. Berkas: `akun/Ruang.tsx`, `akun/Pustaka.tsx`, `game-studio/storage.ts`, `game-studio/components/AppFooter.tsx`, `assessment-studio/App.tsx`, `assessment-studio/components/BerandaView.tsx`, `tests/editor-pro.mjs` (`npm run test:editor-pro`), `docs/EDU-PRO.md`. Tanpa migrasi, tanpa request server baru, tanpa dependensi baru.
- **Game Studio: wujud karakter seragam dengan gambar asli di semua game (kecuali Godot).** Kepala tokoh di game 2D dan wajah model Mystery Island 3D memakai gambar asli (`<id>-tokoh.webp`, dibuat oleh `scripts/olah-karakter-kart.mjs`); mobil Quiz Racing memakai sprite kart yang sama dengan Kart Racing. Huruf di sisi kart diperbaiki (K/A/D, sebelumnya R dari lembar asli) dan tidak lagi terbalik pada arah cermin; pose belakang KIRA kini berkuncir. Versi aset naik ke `?v=3`. Berkas: `characterRenderer.ts`, `engine3d/islandAssets.ts`, `karakterBersama.ts`, `scripts/olah-karakter-kart.mjs`, `aset-sumber/karakter-kart-02/`, `web/public/assets/kart/*`, `tests/aset-lisensi.mjs`, `tests/game-studio-characters.mjs`, dokumen karakter. Tanpa migrasi D1, tanpa dependensi baru.
- **Kart Racing: kart tidak lagi melayang, dan sprite baru pasti termuat.** Bayangan kart sebelumnya jatuh jauh di bawah roda karena titik tumpu gambar bayangan salah; kini tepat di bawah roda. Aset `/assets/kart/` memakai cache permanen (header `immutable` dan service worker `/akun/`), sehingga perangkat yang pernah bermain tetap menampilkan pembalap lama; semua URL aset kart kini memakai versi (`?v=2`) lewat `asetKart()` di `karakterBersama.ts`. Berkas: `RaceScene.ts`, `RaceHUD.tsx`, `KartRacingGame.tsx`, `config/sprites.ts`, `karakterBersama.ts`, `docs/KART-RACING.md`. Tanpa migrasi D1.
- **Skill agen AI di `.claude/skills/`: 20 skill umum dari paket claudevibeskills.** app-analyzer-optimizer, auto-doc-updater, brainstorming, bun-runtime-expert, firebase-security-expert, prd-architect, python-programming-expert, rust-programming-expert, saas-multi-tenant, saas-mvp-launcher, scalability-clean-code, secure-fuzz-testing, senior-frontend, senior-fullstack, seo, supabase-security-expert, tailwind-expert, tauri-expert, token-saver, ui-ux-pro-max. Hanya berkas Markdown, tidak ikut build dan tidak memengaruhi aplikasi. Aturan `docs/ATURAN-AI.md` tetap lebih tinggi dari isi skill.
- **Game Studio: empat karakter bersama RUTU, ARKA, KIRA, DINA di semua game.** Dua laki-laki (RUTU kart biru, ARKA kart merah) dan dua perempuan (KIRA kart merah muda, DINA kart kuning), mengikuti lembar karakter pemilik proyek. Satu pilihan karakter di profil bersama (`karakter` pada `rutusdev_avatar_profile_v1`, profil lama dimigrasikan dari gender + gaya) dipakai Platform Adventure, Mystery Escape, Sort & Match, Quiz Racing (rival = tiga karakter lain), Mystery Island 3D (rambut, ikat rambut, bando, warna baju), dan Kart Racing (sprite baru 8 arah, potret kepala, atlas roda empat pembalap, lima ekspresi RUTU). Menu "Pilih dan Atur Karakter" berisi empat kartu berpotret. Berkas: `karakterBersama.ts` (baru), `avatarProfile.ts`, `characterRenderer.ts`, `engine3d/islandAssets.ts`, `AvatarCustomizerModal.tsx`, `CharacterCompanion.tsx`, `MysteryIsland3D.tsx`, `QuizRacingGame.tsx`, `kart-racing/config/{karakter,roda}.ts`, `KartRacingGame.tsx`, `RaceScene.ts`, `scripts/olah-karakter-kart.mjs`, `aset-sumber/karakter-kart-02/`, `web/public/assets/kart/*`, `docs/LISENSI-ASET.md`. Nusantara Greenway 3D (Godot) belum ikut. Tanpa migrasi D1, tanpa request server baru, tanpa dependensi baru.
- **Kart Racing: pembalap RUTU/KIRA/ARKA, kendali ponsel, suara, dan lintasan Nusantara Greenway.** Menggantikan sprite Kenney (dihapus). Gas otomatis; mode Tombol (panah kiri/kanan besar), Joystick melayang, dan Jentik; bantuan jalur; kanvas tajam pada resolusi perangkat; suara sintetis dengan tombol bisu; lintasan Nusantara Greenway lengkap dengan rintangan dan ambience. Berkas: `scripts/olah-karakter-kart.mjs`, `aset-sumber/karakter-kart-01/`, `config/karakter.ts`, `controls/*`, `KartRacingGame.tsx`, `RaceScene.ts`, `track/NusantaraEnvironment.ts`. Detail di `docs/KART-RACING.md`. Tanpa migrasi D1 baru.
- **Quiz Racing 2.0 lanjutan: target waktu dan medali, tantangan drift, boss race, near miss di hasil, dan tombol REM.**
  - **Layar hasil:** menampilkan medali Emas, Perak, atau Perunggu menurut waktu balapan (target menyesuaikan kendaraan), drift sempurna, near miss, bintang data, dan status boss.
  - **XP keterampilan:** drift sempurna (maks. satu per zona per game), boss disalip, dan medali Emas atau Perak memberi XP lewat `awardXpOnce` yang sudah ada, jadi tidak ada pemberian ganda. Skor dan nilai Hadir tidak berubah.
  - **Boss Race:** pengumuman saat 72% lintasan; menyalip boss memberi hadiah sekali per game.
  - **REM:** tombol di atas GAS, panah bawah atau S di keyboard; mengalahkan GAS dan membersihkan input saat dilepas atau jeda.
  - **Berkas:** `racing/challenges.ts` (baru), `masteryEngine.ts` (tiga aturan XP baru), `QuizRacingGame.tsx`, `tests/racing-challenge.mjs`, `docs/QUIZ-RACING-2.md`. Tanpa migrasi D1, tanpa dependensi baru.
- **Quiz Racing 2.0 fase 6: validasi, kurangi gerakan, dan regresi.** Diverifikasi di peramban: mode kurangi gerakan (jalan lurus, tanpa efek gerak), tiga kualitas grafis (resolusi kanvas turun pada Rendah), balapan penuh sampai finis, alur Free, dan menu jeda di 320 px. Seluruh uji lulus (`test:race` kini 129 uji). Daftar yang belum dibuat ada di `docs/QUIZ-RACING-2.md`.
- **Quiz Racing 2.0 fase 5 (sebagian): rival berkarakter dan near miss.**
  - **Rival:** tiga karakter (Agresif, Defensif, Adaptif) dengan keputusan jalur, kecepatan, dan Turbo yang berbeda; rival pengejar di 80% lintasan kini berlabel BOSS. Kecepatan dibatasi dan rival tidak berbagi jalur dengan pemain pada jarak dekat, jadi tetap bisa dikalahkan.
  - **Near miss:** lolos tipis dari penghalang memberi tambahan Turbo kecil dan label NEAR MISS. Tanpa tambahan skor atau XP.
  - **Belum dibuat:** Time Trial, Route Challenge, Drift Challenge, Boss Race penuh, XP Skill dari drift (perlu keputusan soal pemberian XP agar tidak ganda).
  - **Berkas:** `racing/rivalAI.ts` (baru), `QuizRacingGame.tsx`, `tests/racing-rival.mjs`, `docs/QUIZ-RACING-2.md`. Tanpa migrasi D1 dan tanpa dependensi baru.
- **Quiz Racing 2.0 fase 4: drift, kemiringan kamera, paralaks, asap ban, dan kualitas grafis.**
  - **Drift:** belok tajam dengan joystick memulai drift (kendaraan meluncur terkendali, badan miring, asap ban, bar muatan). Dilepas tepat waktu mengisi Turbo, terlalu lama membuat kehilangan kendali. Tanpa tambahan skor atau XP.
  - **Game feel:** kamera sedikit miring mengikuti kemudi dan tikungan, latar bergeser mengikuti tikungan. Dimatikan oleh mode kurangi gerakan.
  - **Kualitas grafis:** Otomatis, Rendah, Sedang, Tinggi di menu jeda; Otomatis menurunkan kualitas sendiri bila frame rata-rata di bawah 38 FPS. Membatasi DPR, partikel, hujan, garis kecepatan, dan dekorasi pada kualitas rendah.
  - **Berkas:** `racing/driftController.ts`, `racing/graphicsQuality.ts` (baru), `racing/vehiclePhysics.ts`, `QuizRacingGame.tsx`, `tests/racing-feel.mjs`, `docs/QUIZ-RACING-2.md`. Tanpa migrasi D1, tanpa dependensi baru.
- **Quiz Racing 2.0 fase 3: lintasan berbasis segmen (tikungan, tanjakan, permukaan).**
  - **Lintasan:** tiap zona punya rencana segmen sendiri (lurus, tikungan kiri dan kanan, tanjakan, turunan, jembatan, lompatan, jalan basah, lumpur, jalur boost) yang selalu diakhiri lurus dan datar menjelang finis. Jalan membelok dan menanjak secara mulus (proyeksi pseudo-3D di Canvas 2D, tanpa dependensi baru), mobil tetap di tengah jalan.
  - **Gameplay:** tanjakan memperlambat dan turunan mempercepat, permukaan basah dan lumpur menurunkan grip, jalur boost mempercepat, tikungan mendorong mobil pada kemudi analog. Mode kurangi gerakan mematikan tikungan dan tanjakan.
  - **Berkas:** `racing/roadTrack.ts`, `racing/roadProjection.ts` (baru), `racing/vehiclePhysics.ts` (gaya lateral), `QuizRacingGame.tsx`, `tests/racing-road.mjs` (skrip `test:race` kini menjalankan dua berkas uji), `docs/QUIZ-RACING-2.md`.
  - Tanpa migrasi D1, tanpa polling, seluruh perhitungan di klien.
- **Quiz Racing 2.0 tahap A: joystick jadi kemudi analog dengan fisika kendaraan.**
  - **Kemudi:** mode Joystick tidak lagi memindah jalur satu per satu, tetapi menggerakkan posisi lateral secara kontinu (zona mati 12%, kurva halus, momentum, redaman, grip, batas jalan). Dilepas = kendaraan meluncur lalu berhenti di tempat. Tombol, keyboard, dan Jentik tetap pindah jalur (pegas yang kini disetel per kendaraan).
  - **Karakter kendaraan:** mobil stabil, motor lincah, roket cepat tapi licin, sepeda lambat dan stabil (kemudi, laju jelajah, akselerasi). Genangan mengurangi grip; dinding jalan menahan, memantul ringan, memperlambat, dan menggetarkan layar.
  - **Stabilitas:** fisika memakai sub-langkah tetap 1/120 detik dan batas `dt` 0,05 detik sehingga tidak bergantung refresh rate. Masukan dibersihkan saat jari dilepas, dibatalkan, jendela kehilangan fokus, tab disembunyikan, atau game dijeda.
  - **Tidak berubah:** penilaian jawaban di server, XP, mastery, remedial, Solo, Kelas, PRO, dan Hadir. Tabrakan gerbang bergerak kini memakai posisi visual yang kontinu.
  - **Berkas:** `racing/analogController.ts`, `racing/vehicleHandling.ts`, `racing/vehiclePhysics.ts` (baru), `QuizRacingGame.tsx`, `tests/racing-physics.mjs` dan skrip `test:race`, dokumen `docs/QUIZ-RACING-2.md` dan `docs/GAME-STUDIO.md`.
  - **Belum dikerjakan:** mesin segmen jalan dan pseudo-3D, drift, kepribadian lawan, near miss, time trial, route challenge, boss race, tingkat grafis, visual zona (menunggu persetujuan tahap berikutnya).
  - Tanpa migrasi D1, tanpa polling, tanpa dependensi baru, seluruh fisika di sisi klien.
- **Petualangan Dunia universal: dua jalur, terbuka untuk Free, PRO Terbatas, dan PRO.**
  - **Dua jalur:** kartu Petualangan Dunia kini membuka pilihan **Gunakan Dunia Universal** (dunia dan cerita bawaan, guru pilih tema mapel dan isi materi lewat prompt AI) atau **Buat Petualangan Sendiri** (judul, cerita, nama dan urutan dunia, tema visual, game tiap dunia). Satu mesin, hanya `mode` kampanye yang berbeda.
  - **Dunia tidak lagi terikat jurusan:** urutan bawaan Gerbang Pengetahuan, Kota Tantangan, Zona Eksperimen, Menara Pemecahan Masalah, dan Arena Mastery; 10 tema (Universal, Matematika, Bahasa Indonesia, Bahasa Inggris, IPA, IPS, Informatika, Sejarah, PJOK, Produktif SMK) hanya mengganti nama dunia dan cerita. Contoh soal awal lintas mapel. Cerita tampil di peta.
  - **Semua paket:** Free memakai Petualangan Dunia dengan semua level Quiz Racing dan membagikannya lewat berkas HTML mandiri (peta dunia ikut di berkas murid, progres di perangkat murid, hasil gabungan dikirim lewat Spreadsheet, WhatsApp, atau email). PRO Terbatas memakai level 2D, PRO semua game. Batas jumlah game per paket tidak berubah; game contoh Free tidak dihitung dan diganti saat Free menyimpan game pertamanya.
  - **Berkas:** `campaign.ts`, `AdventureBuilder.tsx`, `WorldMapView.tsx`, `StudentLinkView.tsx`, `kirimNilai.ts`, `App.tsx`, `types.ts`, `worker/game.ts` (menyimpan `campaign.pack` yang tervalidasi), `tests/game-studio.mjs`, dokumen `docs/GAME-WORLD-SYSTEM.md` dan `docs/GAME-STUDIO.md`.
  - **Belum dikerjakan (tahap berikutnya dari usulan):** kesulitan adaptif per jenjang, misi cabang dan side quest, avatar dan koleksi, jenis misi Sequence, Problem Solving, dan Simulation, serta perpustakaan misi publik.
  - Tanpa migrasi D1, tanpa polling, tanpa dependensi baru. Berkas `pemain.js` Free bertambah karena memuat peta dunia.
- **Prompt AI Markdown tegas di semua alat, dan tombol menu Hadir dua garis.**
  - **Pola keluaran yang sama:** prompt Game Studio, Asesmen, Quiz Studio, Lembar Kerja, dan teks slide kini meminta AI membalas SATU blok kode (` ```markdown ` atau ` ```text `) tanpa salam, pengantar, penutup, atau pertanyaan balik, langsung mulai dari baris pertama format, lengkap dengan contoh FORMAT dan daftar "PERIKSA SEBELUM MEMBALAS" yang tidak boleh ditulis di jawaban. Alasannya: tombol Salin di chat AI menyalin teks mentah dari blok kode, sehingga Markdown tidak rusak oleh tampilan.
  - **Berkas:** `assessment-studio/utils/promptSoalAI.ts`, `public/tools/quiz-studio/app.js` (contoh format kini mencakup pilihan ganda, pilihan jamak, menjodohkan, isian singkat, esai), `public/tools/worksheet-studio/excel.js`, `perangkat-ajar/materi/utils/slideKaya.ts` dan `soalAI.ts`.
  - **Penguraian:** `QS.parseMarkdown` di Quiz Studio kini mengabaikan baris pagar kode. Penguraian Asesmen, Lembar Kerja, dan slide sudah diuji menerima jawaban polos, berpagar, maupun yang dibungkus kalimat pengantar. Prompt JSON, prompt induk Blogger (HTML), dan Prompt Studio admin sengaja tidak diubah karena bukan Markdown.
  - **Hadir:** tombol menu di dalam Hadir kini hanya ikon dua garis (area sentuh 44 px), tombol "Menu" berteks di header akun tetap satu-satunya yang bertulisan (`Navbar.tsx`, `edu-head.css`).
  - Tanpa migrasi D1, tanpa polling, tanpa dependensi baru. Uji `tests/worksheet-studio.mjs` menyesuaikan regex contoh FORMAT.
- **Game Studio: balap dengan tombol GAS, suara mesin, kendaraan lebih detail, kartu koleksi berilustrasi.**
  - **GAS:** tombol GAS besar di atas Turbo (tahan untuk melaju; di keyboard tahan panah atas atau W, Turbo = Spasi). Tanpa gas kendaraan berhenti pelan-pelan (mesin mengerem), Turbo tetap menyalakan nitro. Percepatan memakai kurva halus, tersedia di mode Tombol, Sentuh Jentik, dan Joystick; tombol multi-sentuh aman untuk ponsel (`touch-action: none`, pointer capture, gas dilepas saat jeda, ganti tab, atau layar kuis).
  - **Suara mesin:** sintetis lewat Web Audio (`audio.ts` `engineUpdate`/`engineStop`): nada mengikuti putaran mesin dengan pergantian gigi, denyut pembakaran, angin, dan gemuruh roket; beda untuk mobil, motor, roket. Tanpa file audio.
  - **Kendaraan:** mobil, motor, dan roket digambar ulang di `characterRenderer.ts` (gradasi bodi, kaca, sayap, ban dengan tapak berputar, lampu depan dan lampu rem menyala saat tidak digas, api knalpot saat digas).
  - **Chatbot:** ikon asisten disembunyikan selama game berjalan (`hideAssistant.ts`).
  - **Kartu Koleksi Permainan Anda:** sampul memakai ilustrasi genre (`GenreArt`) seperti kartu Pilih Game.
  - Tanpa migrasi D1, tanpa beban server baru.
- **Game Studio: perapian navigasi, editor berpusat pada prompt, XP ke nilai 1-100, joystick melayang, dan efek suara karakter.**
  - **Navigasi:** header ganda dan tombol Gabung Kode dihapus; satu baris tab (Permainan, Editor, Ruang Kelas, Paket) memakai gaya header dan footer aplikasi lain (`AppFooter`). Tab Laporan dihapus: hasil murid dan Ekspor Excel kini ada di panel tautan tugas (`LinkPanel`, tombol Unduh Excel dengan kolom Nilai 1-100). Ruang Kelas (Class Multiplayer) tetap diatur guru dan hanya terbuka sesuai paket (`limits.multiplayer`); paket lain melihat penjelasan. Paket Free tidak menampilkan Ruang Kelas dan Paket.
  - **Editor:** kartu Identitas & Mode Kampanye dihapus; Petualangan Dunia dimulai dari prompt AI dan Markdown, judul, mapel, kelas, dan peta dunia terisi otomatis. Prompt kini meminta AI membalas satu blok kode Markdown (agar tombol Salin AI tidak merusak format), ada daftar periksa internal, dan pembaca menerima baris `A.`/`Jawaban: B`.
  - **XP ke Hadir:** nilai game diubah ke 1-100 (`xpKeNilai` di `web/src/akun/nilaiHadir.ts`) dengan dua pengaturan: nilai terendah murid yang selesai dan target XP untuk nilai 100. Disimpan di peramban (`edu.game.konversi.<linkId>`), tanpa migrasi, dipakai juga oleh pemasukan otomatis.
  - **Kontrol:** joystick melayang sebagai mode ketiga selain Tombol dan Sentuh Jentik; kartu Petualangan Dunia jadi kartu pertama; gerakan lajur balap memakai pegas sehingga lebih halus.
  - **Efek karakter:** langkah kaki, teriakan saat terluka, sorakan, dan "uh-oh" saat salah (`audio.ts`); wajah karakter terluka kini berteriak dengan keringat. Semua sintetis, tanpa file audio, tanpa beban server.
  - Tanpa migrasi D1, tanpa polling baru, tanpa dependensi baru. Gambar tutorial `web/public/ill/alur/game-studio*.webp` adalah berkas biner: pastikan ikut ter-commit dan ter-deploy, bila tidak gambar tutorial di Akun tampil rusak.
- **Game Studio: Petualangan Dunia, Mystery Escape baru, prompt AI tegas, tutorial bergambar, dan nilai ke Hadir.**
  - **Petualangan Dunia:** kartu baru di Pilih Game (PRO Terbatas ke atas) yang menggabungkan beberapa game 2D menjadi peta dunia (dunia, level, bintang, lencana, Misi Terakhir). Pembuat Otomatis atau Atur Sendiri dengan bank soal tertutup, tanpa soal ganda antar level. Disimpan di `config.campaign` pada `edu_games.config_json`, jadi tanpa migrasi D1. Server membersihkan dan membatasi konfigurasi (maks. 8 dunia, 4 level per dunia) dan memeriksa paket untuk setiap genre level (`anyGenreDenied`); penilaian Sort & Match level dilakukan server.
  - **Mystery Escape:** lima ruang bertema, inventaris, benda tersembunyi, teka-teki, Pemulihan Konsep (jawaban salah tidak membuka kunci, petunjuk bertingkat), XP Pengetahuan dan XP Keterampilan, karakter laki-laki atau perempuan berkemampuan sama, progres bertahan setelah muat ulang, kontrol Tombol atau Sentuh Jentik seperti game lain. Ilustrasi karakter dan ruang digambar dengan Canvas 2D.
  - **Prompt AI untuk guru:** prompt per alur game, AI diminta membalas Markdown saja (tanpa pengantar atau penutup, tanpa blok kode) dan ditutup `## Selesai`. Penguraian tetap menerima jawaban AI yang kurang rapi. Tersedia juga di dalam editor Petualangan Dunia.
  - **Tutorial:** poster `web/public/ill/alur/game-studio.webp` (dan `-600`) memperbaiki gambar tutorial yang rusak di Akun, dan `TutorialPro` kini lima langkah.
  - **Nilai ke Hadir:** panel di laporan tautan tugas memasukkan nilai murid ke kolom Hadir (opsi otomatis lewat `sinkronOtomatis`, jeda 5 menit). `PUT /api/edu/links` kini menerima `kind = 'game'`. CSP `/tools/game-studio*` menambah `connect-src https://*.supabase.co` untuk membaca kelas dan menulis nilai (RLS per pengguna tetap berlaku).
  - **Game memakai versi paket (kecuali Mystery Island 3D, tetap versi lama atas permintaan pemilik):** Adventure Quest (engine dengan rintangan, gerbang teka-teki, peti rahasia), Sort & Match (kartu dan arena berilustrasi `CardArtwork`), selain Quiz Racing dan Mystery Escape. Kontrol tetap Tombol/Sentuh Jentik repo. Belum dibawa: panel analitik soal sulit untuk guru (`questionAnalytics`, `QuestionBlindSpotPanel`, `remedialBuilder`) karena butuh data telemetri tambahan di server; perlu persetujuan pemilik.
  - **Suara lebih dramatis:** mesin suara sintetis `audio.ts` kini berlapis (nada terdetune, bass, sapuan filter), memakai gema ruang dan kompresor, dengan dentuman, riser, dan akor untuk benar, salah, menang, turbo, hitung mundur, dan buka kunci. Tanpa file audio, tanpa dependensi, tanpa beban server. Juga memperbaiki game bisu karena volume awal terbaca 0.
  - **Quiz Racing baru:** versi balapan dari paket (trek berbiome, kendaraan lawan, turbo, bintang, HUD baru, Pemulihan Konsep dan XP) menggantikan versi lama, dengan kontrol Tombol/Sentuh Jentik dan layar penuh repo. Berkas HTML Free kini sekitar 380 KB.
  - **Halaman Free:** hanya Quiz Racing dan tanpa harga. Tab Paket (daftar harga dan paket lain) tidak tampil di Free, teks Editor dan kolom khusus game lain disembunyikan, dan prompt AI Free hanya memuat alur Quiz Racing. Tab Paket tetap ada untuk PRO Terbatas ke atas; kartu Paket Free di sana tanpa harga.
  - **Migrasi D1:** tidak ada.
  - **Beban server:** tanpa polling, tanpa cron, tanpa dependensi baru, tanpa tabel baru. Konfigurasi kampanye hanya menambah JSON kecil pada baris game yang sudah ada. Sengaja tidak dibawa dari paket AI Studio: tabel `edu_game_student_sync`, papan peringkat XP kelas yang polling, dan mode joystick (lihat `docs/GAME-WORLD-SYSTEM.md` bagian 6).
  - **Uji:** `npm run test:game` (ditambah 10 uji kampanye dan sambungan Hadir), `npm run test:edu`, `npm run test:library`, `npm run test:smoke`, `npx vite build web`. `npm run typecheck` masih gagal di `web/src/perangkat-ajar/workflow/materiHtml.ts` (23 galat yang sudah ada sebelum patch ini); proyek lain 0 galat.
  - Dokumen: `docs/GAME-WORLD-SYSTEM.md` (baru), `docs/REFERENSI-GAME-STUDIO.md` (baru), `docs/GAME-STUDIO.md`, `docs/EDU-PRO.md`.
- **Pustaka Guru (Community Library) tahap 1–3: dibangun.** Guru PRO menerbitkan kuis (Quiz Studio), lembar kerja (Worksheet Studio), dan dek media (Learning Media Studio) ke Pustaka; guru PRO lain mencari, melihat pratinjau, lalu **Gunakan karya ini** untuk mendapat salinan mandiri di perangkatnya. Rincian di `docs/COMMUNITY-LIBRARY.md` bagian 0.
  - Keputusan pemilik yang diterapkan: hanya paket JSON (tanpa PDF/PPTX); PRO Gratis boleh memakai 20 karya per bulan dan menerbitkan maks. 3 karya; halaman publik `/pustaka/` berisi metadata dan pratinjau saja, masuk sitemap. Bawaan lain: semua karya ditinjau admin dulu, tanpa FTS5, paket tidak bisa diunduh pengguna Free/anonim, hapus akun ikut menghapus karya.
  - Akun: tab **Pustaka** (Jelajahi, Favorit, Karya saya, Profil pembuat). Ruang Kerja: tombol **Pustaka** untuk menerbitkan dari studio yang sedang terbuka. Admin: tab **Pustaka Guru** (antrean tinjauan, laporan, unduh JSON paket, setujui/tolak/turunkan/pulihkan, batasi pembuat, ubah kuota; semua wajib alasan dan tercatat).
  - Server memeriksa ulang paket (batas 1.536 KB terkompres, 8 MB setelah dibuka), membuang alamat pengumpul jawaban dan kontak, dan membuat pratinjau sendiri tanpa kunci jawaban. Lisensi: Boleh digunakan, Boleh diadaptasi (karya turunan menyebut sumber), Khusus pembuat.
  - Perbaikan Worksheet Studio: impor lembar kerja JSON tanpa data halaman terbit tidak lagi galat (`cleanWs`). Service worker naik ke `worksheet-studio-v14`.
  - Syarat penggunaan `/terms/#pustaka` ditambah bagian Pustaka Guru.
  - **Migrasi D1:** `0040_community_library` (panduan dan rollback di `docs/migrasi/0040_community_library.md`). Jalankan sebelum guru memakai Pustaka. Tanpa migrasi, situs tetap jalan dan `/pustaka/` kosong.
  - **Beban server:** katalog dan detail dibaca dari D1 dengan indeks dan disimpan di cache edge 120 detik; pratinjau ada di kolom D1, jadi katalog tidak membaca R2. R2 satu objek per versi karya (versi lama dihapus). Pemakaian dihitung sekali per guru per karya. Tanpa polling, tanpa cron baru, tanpa dependensi baru.
  - **Uji:** `npm run test:library` (baru), ditambah uji yang sudah ada lulus. `npm run typecheck` masih gagal di `web/src/perangkat-ajar/workflow/materiHtml.ts` (23 galat impor yang sudah ada sebelum patch ini, bukan dari patch ini); proyek lain 0 galat.
- **Community Library: spesifikasi teknis (dokumen saja).** `docs/COMMUNITY-LIBRARY.md` memetakan usulan perpustakaan karya guru ke arsitektur repo: format paket karya `rutus-karya/1` per aplikasi, rancangan migrasi D1 `0040` (belum dibuat sebagai berkas), prefiks R2 `lib/` dengan aset bersama berbasis hash, rute `/api/lib/*`, hak akses dari `entitlement()`, lisensi, moderasi, kuota yang diatur admin, dan roadmap. Bagian 15 berisi keputusan yang perlu dikonfirmasi pemilik sebelum implementasi. Tanpa perubahan kode, tanpa migrasi D1, tanpa beban server baru.
- **Game Studio: perbaikan teks katalog `/apps/game-studio/`.** Console D1 menghapus baris baru di teks yang ditempel, sehingga daftar fitur dan bagian "Yang bisa dilakukan" menyatu. Migrasi `0039_game_studio_katalog_rapi` menulis ulang teks dengan `char(10)` (satu baris, aman untuk console); `0037` juga diubah ke pola yang sama. Isi katalog ikut diperbarui (unduh HTML Free, tautan tugas PRO, rancang soal dengan AI).
- **Game Studio: unduh HTML Free, Sentuh Jentik semua game, layar penuh wajib, rancang materi dengan AI.**
  - Paket Free: guru mengunduh satu berkas HTML game mandiri (bisa offline), bukan tautan. Nilai tetap dikirim murid lewat Apps Script, WhatsApp, atau email.
  - Semua game bisa memakai kontrol Tombol atau Sentuh Jentik (satu setelan untuk semua game).
  - Murid wajib layar penuh saat mengerjakan; keluar layar penuh menjeda game. Bisa landscape maupun portrait di ponsel dan tablet (tata letak khusus landscape pendek).
  - Tombol kembali (termasuk tombol kembali ponsel) kembali ke halaman sebelumnya.
  - Halaman awal disederhanakan: Pilih Game dengan ilustrasi kecil, lalu Koleksi Permainan dan Katalog Template. Panduan bergambar 4 langkah untuk paket PRO.
  - Editor: Rancang cepat dari materi (prompt AI + parser Markdown).
  - Tanpa migrasi baru, tanpa beban server baru (berkas HTML dibuat di peramban guru).
- **Game Studio: tautan tugas PRO bertoken.**
  - Guru PRO membuat tautan tugas per game: token acak 32 karakter (hanya hash di D1, tampil sekali), masa berlaku 1–30 hari, batas murid per tautan, dan kode akses kelas opsional. Guru bisa menutup tautan, membuat ulang token (tautan lama langsung mati), melihat laporan per murid, dan mengunduh CSV.
  - Saat murid mulai, server menerbitkan token sesi 40 karakter (3 jam, hanya untuk sesi itu). Jawaban dinilai server, kunci jawaban tidak dikirim, dan kiriman ulang atau "selesai" ganda tidak membuat hasil ganda. Satu perangkat satu sesi; membuka ulang melanjutkan sesi.
  - Pengaman: batas ukuran payload, batas laju per IP dan per tautan (40 murid mulai/menit), kursi atomik, kuota sesi bulanan guru, cek ulang paket guru, pantauan lonjakan di laporan guru dan panel admin.
  - Kuota: PRO Terbatas 1 tautan (30 murid), Paket PRO 10 tautan (200 murid), Paket Game Solo 5 (100), Paket Game Class 5 (200). Paket Free tidak bisa.
  - Perbaikan privasi: hapus akun kini ikut menghapus semua data Game Studio (sebelumnya tertinggal), halaman `/privacy/` menjelaskan data Game Studio dan retensi 180 hari.
  - **Migrasi D1:** `0038_game_studio_tautan_pro` (panduan dan rollback di `docs/migrasi/0038_game_studio_tautan_pro.md`). Jalankan sebelum guru memakai tautan tugas.
  - **Beban server:** setiap murid pada tautan tugas = 1 baris sesi + 1 tulis D1 per jawaban, sama seperti ruang kelas, dan dibatasi kuota sesi bulanan guru. Tanpa polling dan tanpa cron baru (pembersihan ikut cron harian yang sudah ada).
- **Game Studio: Paket Free tanpa server, kirim nilai murid, dan Quiz Racing lebih hidup.**
  - Tanpa akun PRO, Game Studio tidak memanggil `/api/game` sama sekali. Server juga menolak semua penulisan dari tingkat Free (402), jadi tidak ada data Free di D1.
  - Guru membagikan tautan game ke murid. Data game ada di bagian `#` URL yang tidak dikirim ke server. Murid bermain di perangkatnya, lalu mengirim nilai ke Spreadsheet guru (Apps Script milik guru), WhatsApp guru, grup WhatsApp, atau email.
  - Quiz Racing: hitung mundur, kontrol geser dan ketuk untuk ponsel, getar perangkat, serpihan, guncangan, kilatan, garis kecepatan, combo, teks melayang, konfeti finis, serta lingkungan yang lebih kaya. Efek mengikuti setelan kurangi gerakan.
  - Perbaikan: header `/tools/game-studio*` (sebelumnya `X-Frame-Options: DENY` membuat Game Studio tidak bisa tampil di ruang kerja `/akun/`), tombol tutup modal merah, panel di atas ikon chatbot.
  - Tanpa migrasi baru (0037 diperbarui: batas Free 0 game dan 0 sesi di server, kategori katalog aman bila belum ada). Beban server Paket Free: nol, kecuali hitungan kunjungan `visit.js` yang juga dipakai semua aplikasi Free.
- **Game Studio masuk repo, dengan tiga jalur paket yang tegas.**
  - Modul dari zip Game Studio dipasang: `web/src/game-studio/`, `web/tools/game-studio/index.html`, `worker/game.ts` (route `/api/game/*` dan `/api/admin/game/*`, pembersihan harian ikut cron 19.00 UTC), uji `tests/game-studio.mjs` (`npm run test:game`). Hanya bagian Game Studio yang diambil; file lain di zip berasal dari snapshot lama dan tidak menimpa repo. File lepasan yang diunggah terpisah (engine, Quiz Racing, Mystery Escape, Mystery Island 3D, islandAssets) lebih lama dari isi zip, jadi yang dipakai versi zip.
  - **Paket Free** (tanpa akun): hanya 1 game Quiz Racing, disimpan di peramban. Tab Ruang Kelas tidak tampil.
  - **Paket PRO**: *PRO Terbatas* (akun PRO Gratis) membuka 4 game 2D, 2 game tersimpan, 30 sesi/bulan, tanpa 3D dan ruang kelas. *Paket PRO* berbayar (fitur `studio`) membuka semua game termasuk Mystery Island 3D, 10 game, 600 sesi, ruang kelas 20 murid.
  - **Paket Khusus Game**: *Game Solo* dan *Game Class* (`gamesolo`, `gameclass` di Supabase, tetap `active = false`, belum dijual).
  - Penegakan di server: jenis game diperiksa saat buat, ubah, mulai sesi, dan buat ruang (HTTP 402); ruang dari pemilik yang paketnya berakhir menolak murid baru (410); `tier_limits` dari admin divalidasi per tingkat sebelum disimpan.
  - Akun: kartu Game Studio di Beranda dengan label paketnya (tidak tampil di aplikasi Android), Game Studio di daftar Paket Free, `edu-ruang.js` mengenali `game-studio`. Chatbot tahu pembagian paket.
  - Dependensi baru: `three` dan `@types/three` (dibutuhkan Mystery Island 3D, dimuat lazy hanya saat mode 3D dibuka).
  - **Migrasi D1:** `0034_game_studio`, `0035_game_studio_genres`, `0036_game_studio_3d`, `0037_game_studio_paket` (jalankan berurutan; panduan dan rollback di `docs/migrasi/`). **Supabase:** `20270102000000_edu_game_studio.sql` (paket game nonaktif).
  - **Beban server:** Paket Free tidak memanggil API game. Akun PRO memakai D1 dengan kuota sesi per bulan. Satu-satunya polling adalah papan skor ruang kelas tiap 7 detik saat guru membuka tab Ruang Kelas (bawaan zip). Sertakan ini dalam keputusan sebelum menyalakan paket Class untuk banyak guru.
- **Android: transisi Masuk/Daftar.** Di app (`isApp()`), panel biru kartu masuk bergeser pelan dari atas ke bawah saat beralih ke Daftar, dan naik lagi saat kembali ke Masuk (950 ms, `cubic-bezier(.65,0,.35,1)`). Tinggi kartu ikut berubah halus, lalu formulir muncul memudar dan bergeser. Dibuat dengan Web Animations API di `web/src/akun/Login.tsx`, tanpa dependensi. Animasi CSS lama dimatikan di app. Web tidak berubah, dan bila pengguna memilih "kurangi gerakan" animasi tidak dijalankan. Uji di `tests/e2e-app-nav.mjs`.
- **Privasi dan tata letak Hadir.**
  - Bagian "Pihak ketiga dan perannya" di `/privacy/` (`worker/public.ts`) disederhanakan menjadi empat poin: infrastruktur dan basis data (Supabase, Cloudflare), Google, penyedia video, Google AdSense.
  - Hadir di ruang kerja (web dan app): tombol menu pindah ke kiri bilah atas, pilihan kelas di kanan (`.eh-menu` di `Navbar.tsx`, aturan `.edu-ruang` di `edu-head.css`).
  - Label pojok (Ruang Pendidik dan label serupa di Dasbor, Rekap, Keuangan, Risiko) tidak lagi melayang di atas isi kartu pada layar di bawah 768 px; label tampil di baris sendiri. Uji di `tests/e2e-app-nav.mjs`.
- **Android: siap dibangun dan diaudit untuk Play.**
  - Footer donasi dihapus dari semua studio dan SADIRA di app (footer tidak dirender atau disembunyikan, `#donasi` tidak terbuka). Footer `/akun/` tetap (privasi, hapus akun).
  - Proyek TWA `android/` (Bubblewrap 1.28.1): API 36, `billing:1.2.0` (Play Billing Library 8), tanpa SDK iklan/analitik, kunci unggah hanya dari variabel lingkungan. Workflow `.github/workflows/android-aab.yml` membangun AAB dan mengunggahnya sebagai artefak.
  - `npm run test:android` (masuk `test:app`) mengaudit wrapper; `npm run test:release` gagal selama `assetlinks.json` belum berisi fingerprint Play App Signing.
  - Berkas `/media/edu/*`: `Cache-Control: private, max-age=86400` (sebelumnya `immutable` 1 tahun), `noindex`, `no-referrer`, `nosniff`. Hapus akun dan pembersihan retensi membuang cache semua berkas di host web dan app (sebelumnya hanya 200 pertama, dan retensi tidak membuang cache sama sekali). Peringatan "Jangan unggah data pribadi murid" di Berkas.
    - Beban server: peramban meminta ulang berkas paling cepat sekali sehari per orang; permintaan itu dilayani cache Worker, bukan R2.
  - Analitik mati di host app (kunjungan, peristiwa, Web Analytics). Data safety dan privasi diperbarui.
  - **Langkah manual:** secret GitHub kunci unggah, jalankan workflow Android AAB, isi fingerprint lalu `npm run test:release`, cek Web Analytics hanya untuk `edu.rutusdev.com`, uji jalur internal. Detail di `docs/play-store.md`.
- **Google Play Billing: prabayar dan purchase intent.**
  - Rilis pertama prabayar (tanpa perpanjangan otomatis). Produk `hadir_pro_guru` (base plan `monthly-prepaid`), opsional `hadir_pro_guru_tahunan` (`annual-prepaid`). Dua produk karena dari TWA hanya satu base plan per produk yang bisa dibeli (Android Browser Helper Billing 1.2.0).
  - Migrasi `supabase/migrations/20270101000006_edu_play_intent.sql` (idempotent): kolom `play_products.base_plan_id`, bawaan `billing = 'prepaid'`, tabel `edu.play_intents`, `server_play` baru (aksi `intent`, klaim token baru wajib niat beli, tanpa pengaitan ulang otomatis, perpanjangan hanya dari token milik akun yang sama).
  - Worker: `POST /api/edu/play/intent`; `verify` menerima `intent` dan menjawab 409 `intent` untuk token yang tidak dimulai dari akun itu.
  - UI: konfirmasi akun (email) sebelum Google Play dibuka, teks prabayar, "Aktif sampai …", tombol "Perpanjang lewat Google Play", "Lihat di Google Play". Perbaikan: pesan hasil pembelian tidak lagi hilang saat halaman dirender ulang.
  - Uji: `supabase/tests/edu_play_intent.sql`, `edu_play_billing.sql` diperbarui, `test:play`, `tests/e2e-play-billing.mjs`.
  - **Langkah manual:** terapkan migrasi `20270101000006` setelah `20270101000005`. Gerbang uji perangkat asli ada di `docs/play-store.md`.
- **Android: bilah langkah studio pindah ke atas, tutorial tanpa centang, tombol Google rapi.**
  - Di app, bilah langkah Assessment, Worksheet, dan Quiz Studio, serta pill langkah Lesson Planner, dipindah ke ruang kosong header atas studio (`edu-app-top`, `web/public/edu-app.js`, `web/public/edu-head.css`). Tidak lagi bertumpuk dengan navigasi bawah app.
  - Lesson Planner di app: tombol Kembali dan Lanjut dihapus; Cetak dan "Lewati Materi" tetap sebagai tombol biasa di akhir halaman (`StepNav.tsx`).
  - Tutorial ruang kerja: kotak centang dihapus. Tutorial tampil sekali, lalu bisa dibuka lagi lewat tombol ?.
  - Tombol Masuk dengan Google: tombol cadangan Google tidak lagi tampil sebagai logo raksasa dan teks ganda bila stylesheet Google belum termuat (`web/src/akun/index.css`).
  - Host app `/akun/`: `Permissions-Policy` `payment=(self)` agar Google Play Billing bisa berjalan; host web tetap `payment=()`.
  - Uji: `tests/e2e-app-nav.mjs` (bilah atas tiap studio, Lesson Planner tanpa Kembali/Lanjut, tutorial sekali), `tests/app-host.mjs` (Permissions-Policy).
- **Android: Google Play Billing (mati secara bawaan) dan tanpa versi Free mandiri.**
  - App hanya mendukung PRO Gratis terbatas dan PRO berbayar lewat Google Play. Halaman studio `/tools/<modul>/` (juga `?mandiri`) di host app dialihkan ke `/akun/#app/<modul>`; versi Free hanya di web. Web tidak berubah.
  - Migrasi `supabase/migrations/20270101000005_edu_play_billing.sql` (idempotent): `edu.play_products`, `edu.play_purchases` (kunci SHA-256 token pembelian, token asli tidak disimpan), kolom `edu.subscriptions.source` (`web`/`google_play`), saklar `edu.meta.play_billing_on = 0`, RPC `public.server_play` (hanya `service_role`). Hak akses tetap dari `edu.entitlement()`.
  - Worker `worker/play.ts`: `GET /api/edu/play/config`, `POST /api/edu/play/verify` (verifikasi `purchases.subscriptionsv2.get`, acknowledge), `POST /api/edu/play/rtdn?token=` (Pub/Sub). Secret baru: `PLAY_SA_JSON`, `PLAY_RTDN_TOKEN` (pakai `wrangler secret put`, jangan ke repo); variabel opsional `PLAY_PACKAGE`.
  - UI `web/src/akun/PlayBilling.tsx` (hanya `isApp()`): harga/periode/uji coba dari Play, teks perpanjangan otomatis, tombol beli, Pulihkan pembelian, Kelola atau batalkan di Google Play, status tidak tersedia tanpa jalur web. Dibungkus penangkap galat agar Beranda tidak kosong bila kartu gagal.
  - Privasi dan `docs/data-safety.md` menambah data langganan Google Play. Langkah menyalakan ada di `docs/play-store.md` bagian Google Play Billing.
  - Uji: `supabase/tests/edu_play_billing.sql`, `npm run test:play` (24 uji), `tests/e2e-play-billing.mjs` (ikut `test:app:e2e`).
  - **Langkah manual:** terapkan migrasi `20270101000005` di SQL Editor. Saklar tetap 0 sampai produk Play, secret, RTDN, dan uji license tester selesai.
- **Android: UI/UX disederhanakan.**
  - Navigasi bawah: **Beranda**, Perangkat, **Hadir** (tengah), Asesmen, **Lainnya** (Media, Kuis, LKPD). Tidak tampil di halaman masuk/daftar. Modul terkunci redup dengan gembok dan hanya memberi pesan.
  - Beranda app: modul terkunci diringkas jadi satu kartu, kuota satu baris lipat, tanpa kotak "Satu alur", tanpa pill PRO dan tombol kembali ganda di bingkai modul, jadwal hanya bila Hadir aktif. Tautan rutusdev.com di footer akun tidak dirender di app.
  - Bilah bawah juga disembunyikan saat mengetik di kolom dalam iframe studio.
  - Ikon sparkles dihapus (Gradebook, katalog ikon, glyph visual).
  - Uji: `tests/e2e-app-nav.mjs` dan `tests/e2e-jadwal.mjs` diperbarui.
- **Hadir: tautan publik wali murid dihapus total (web dan app).**
  - Bukan sekadar menyembunyikan tombol. Migrasi database cloud `supabase/migrations/20270101000004_hadir_tanpa_tautan_publik.sql` (idempotent) mencabut hak akses tabel, menandai semua tautan sebagai dicabut, menghapus seluruh baris, lalu menghapus fungsi `get_public_share` (akses `anon`), `hadir_share_create`, dan tabel `public_shares`. Data kelas, murid, presensi, nilai, dan kas tidak tersentuh.
  - Menu "Tautan wali murid", modal pembuat tautan, halaman portal, hook, dan layanan RPC dihapus. URL lama `/tools/hadir/?p=…` hanya menampilkan pesan statis "Tautan wali murid sudah tidak tersedia" tanpa memanggil server, dengan `noindex`, dan token dihapus dari bilah alamat.
  - Teks Privasi, Hapus akun, panduan Hadir, meta halaman, README, `docs/HADIR.md`, `docs/EDU-PRO.md`, dan `docs/data-safety.md` disesuaikan. Katalog D1: `migrations/0032_hadir_tanpa_tautan_wali.sql` (`docs/migrasi/0032_hadir_tanpa_tautan_wali.md`).
  - Uji: `supabase/tests/hadir_tanpa_tautan_publik.sql` (tautan lama terbuka sebelum migrasi, gagal sesudahnya, migrasi dua kali aman, data murid tetap). `hadir_smoke.sql` disesuaikan.
  - Langkah manual: jalankan migrasi itu di SQL Editor database cloud setelah `20270101000003_hadir_jadwal.sql`, lalu D1 0032. Sebelum migrasi dijalankan, tautan lama masih bisa dibuka lewat RPC walau UI sudah hilang.
- **Chatbot hanya di dasbor untuk pengguna paket PRO.** `edu-ruang.js` tidak memuat `bot-fab.js` di studio bila petunjuk ruang kerja (`edu.ruang`, cache hasil `edu.entitlement()` yang sudah ada) berisi aplikasi PRO. Di `/akun/` chatbot tetap tampil di dasbor, tersembunyi saat `#app/<modul>` dibuka, dan tidak ada di dalam iframe. Pengguna Free di web tidak berubah. Uji `tests/e2e-bot-pro.mjs` (ikut `test:app:e2e`).
- **Android: warna mengikuti tema web.** Navigasi bawah, lembar Kuis & LKPD, pemberitahuan AI, `theme-color`, dan `manifest.webmanifest` memakai palet web: latar `#fcfbfa`/putih, garis `#e5e0da`, teks `#0d0d0e`/`#5b5853`, biru utama `#0369A1` (aktif `#075985`). Warna navy/kuning lama dihapus. Bila AAB dibuat ulang lewat PWABuilder/Bubblewrap, warna bilah status ikut `#0369A1`.
- **Android (`app.edu.rutusdev.com`): navigasi bawah modul guru.**
  - Bilah bawah tetap dengan lima tombol: **Perangkat** (Lesson Planner), **Media**, **Hadir** (bulatan 60 px biru `#0369A1` bercincin terang di tengah, menonjol di atas bilah), **Asesmen**, dan **Kuis & LKPD** (lembar pilihan Kuis atau LKPD dengan tombol tutup merah). Tampil di `/akun/` dan semua studio serta Hadir; modul yang sedang dibuka ditandai aktif (`aria-current`).
  - Modul yang termasuk paket akun dibuka di ruang kerja `/akun/#app/<modul>`; modul lain membuka versi Free. Tidak ada harga atau tautan beli. Akun tetap lewat logo dan beranda.
  - Bilah disembunyikan saat mengetik (agar tidak menutupi kolom saat papan ketik terbuka), tidak ikut tercetak, dan tidak muncul di dalam iframe ruang kerja (tidak ganda). Ruang kerja, navigasi bawah Assessment Studio, tombol langkah Lesson Planner, dan tombol langkah Quiz Studio digeser ke atas bilah.
  - Kode: `web/public/edu-app.js` (dimuat di `/akun/`, Hadir, dan kelima studio; langsung berhenti di web) dan gaya `.edu-nav` di `web/public/edu-head.css`. `edu.rutusdev.com` tidak berubah. Tanpa migrasi dan tanpa beban server.
  - Uji `tests/e2e-app-nav.mjs` (ikut `test:app:e2e`).
- **Hadir: jadwal mengajar (web dan app).**
  - Tab baru **Jadwal mengajar** di menu Hadir: isi manual (hari, jam mulai–selesai atau rentang jam pelajaran dari preset, kelas Hadir atau kelas lain, mata pelajaran, ruang, catatan), atau **Tempel jadwal** dari spreadsheet, dokumen, atau pesan. Parser berjalan di peramban (`web/src/lib/jadwal.ts`): satu baris per jadwal ("Senin 07.00 - 08.20 VIII B Matematika"), blok per hari ("SENIN" lalu baris jam), tabel dengan kepala kolom Hari/Jam/Kelas/Mapel/Ruang (sel hari kosong mengikuti baris atas), dan "Jam ke-1-2"/"JP 3" yang memakai preset jam. Hasil baca tampil sebagai pratinjau yang bisa diubah; baris yang tidak terbaca disebut alasannya. Bisa juga membuka berkas CSV/TXT (maks. 200 KB). Pilihan **Tambahkan** atau **Ganti semua jadwal** (merah, dengan konfirmasi).
  - Terintegrasi: strip **Jadwal hari ini** di atas Presensi dengan tombol **Mulai presensi** (memilih kelas dan membuka formulir sesi dengan mapel dan jam terisi); formulir sesi presensi dan jurnal baru terisi otomatis dari jadwal kelas pada tanggal itu (bisa diubah); kartu **Jadwal hari ini** di Beranda `/akun/` (web dan `app.edu.rutusdev.com`) yang langsung membuka Hadir pada jadwal itu; saran mata pelajaran dan kelas dari jadwal pada kolom isian di kelima studio (lewat `edu-cloud.js`, hanya bila sudah masuk). Mode simulasi memakai jadwal contoh lokal. Cadangan JSON Hadir ikut memuat jadwal.
  - Migrasi `supabase/migrations/20270101000003_hadir_jadwal.sql`: tabel `public.teaching_schedules` (RLS per guru, kelas harus milik guru, maksimal 100 baris per guru, hapus kelas melepas tautan, hapus akun menghapus jadwal). Idempoten. Uji `supabase/tests/hadir_jadwal.sql`. **Langkah manual:** terapkan migrasi ini di SQL Editor proyek database cloud. Sebelum diterapkan, Hadir tetap berjalan dan tab Jadwal menampilkan "Fitur jadwal belum aktif di database cloud."; Beranda menyembunyikan kartunya. Rollback: `drop table if exists public.teaching_schedules; drop function if exists public.hadir_schedule_guard();`.
  - Beban server: satu kueri kecil (maks. 100 baris, berindeks `user_id, hari, jam_mulai`) saat Hadir dibuka (cache 5 menit) dan saat Beranda akun dibuka; di studio satu kueri per sesi peramban (cache 10 menit di `sessionStorage`) dan tidak ada sama sekali bila belum masuk. Tanpa Worker, D1, polling, atau cron.
  - Uji: `npm run test:jadwal` (parser, 32 uji) dan `tests/e2e-jadwal.mjs` (ikut `test:app:e2e`: Hadir 320 px, tempel, formulir, hapus, jurnal, Beranda web dan app, studio).
- **Host app: `/akun/` tanpa chatbot.** Di `app.edu.rutusdev.com`, Worker membuang `<script src="/bot-fab.js">` dari HTML `/akun/` (HTMLRewriter yang sama dengan penyisipan manifest), dan `bot-fab.js` sendiri berhenti bila berjalan di host app (atau `?app=1` di localhost). Tombol Asisten di `edu.rutusdev.com/akun/` tidak berubah. Tanpa migrasi, tanpa beban server baru.
- **Host app: tanpa tautan ke rutusdev.com.** Situs rutusdev.com memuat daftar harga jasa web, jadi kredit "developed by @hndx07" disembunyikan di mode app: aturan CSS `.edu-app a[href^="https://rutusdev.com"]` di `edu-head.css` (berlaku di `/akun/` dan semua alat yang memuat `edu-ruang.js`), dan skrip kecil baru `web/public/edu-app.js` untuk panduan SADIRA yang tidak memuat `edu-ruang.js`. Di web semua tautan tetap tampil.
- **Uji `test:app`: `/s/` di host web diuji sungguhan.** Mock kini punya binding `MEDIA` palsu; uji memeriksa status 200, isi guru utuh, tautan lapor, CSP sandbox, dan 404 untuk halaman yang tidak ada (sebelumnya hanya "bukan pengalihan", sementara Worker diam-diam melempar TypeError). Tanpa perubahan kode produksi.
- **Google Play: teks netral dan jalur lapor konten guru.**
  - Mode app: `APP_NOTE` kini "Akses mengikuti paket akun Anda." (sebelumnya "Kelola langganan di situs web."), juga di tab Sekolah, agar tidak terbaca sebagai arahan membayar di luar app. Web tidak berubah.
  - Syarat penggunaan: bagian baru "Konten yang Anda bagikan" (`/terms/#konten`).
  - Setiap halaman `/s/*` (di situs web) kini diakhiri tautan kecil **Laporkan halaman ini** yang ditambahkan Worker setelah HTML guru. Halaman baru `/lapor/` (formulir Turnstile) menyimpan laporan ke Pesan kontak berawalan `[Laporan konten] /s/<kode>`.
  - Admin Edu PRO: bagian **Laporan halaman murid** untuk memeriksa pemilik dan menurunkan halaman (alasan wajib, tercatat di log aktivitas).
  - Tanpa migrasi. Beban server: tidak ada kueri tambahan saat halaman murid dibuka (tautan ditambahkan pada aliran yang sama dan ikut di-cache edge); formulir lapor memakai batas harian kontak yang sudah ada; penurunan hanya saat admin bertindak.
- **Host app: halaman murid `/s/*` dibuka di situs web.** Di `app.edu.rutusdev.com`, `/s/*` kini dialihkan 301 ke `edu.rutusdev.com/s/*`, sehingga HTML buatan guru (yang boleh memuat skrip pihak ketiga, termasuk iklan atau analitik) tidak berjalan sebagai konten aplikasi Play; di TWA halaman itu terbuka di Custom Tab. Tautan murid dari studio sudah memakai domain web, jadi murid tidak merasakan perubahan. `edu.rutusdev.com` tidak berubah. Tanpa migrasi. Beban server: satu respons pengalihan tanpa database bila tautan host app dibuka.
- **Tes, dependensi, dan pagar pembelian di database.**
  - `npm run test:app` kini tanpa peramban (lulus langsung setelah `npm ci`). Uji Chromium pindah ke `npm run test:app:e2e` (`tests/app-no-purchase.mjs`, `tests/e2e-sadira-mode.mjs`, `tests/e2e-sadira-pulse.mjs`). Playwright `1.63.0` dipatok di `devDependencies`; browser dipasang sekali dengan `npx playwright install chromium`. Uji e2e Quiz Studio belum ikut karena usang sejak wizard dan perlu ditulis ulang.
  - Vite 5.4.21 → 6.4.6 (esbuild 0.21.5 → 0.25.12). Vite 5 tidak punya rilis tertambal untuk celah dev-server; 6.4.6 adalah rilis tertambal terdekat dan kompatibel dengan `@vitejs/plugin-react` 4 dan `@tailwindcss/vite` 4. `npm audit`: 0 celah. Hasil build tidak berubah perilaku.
  - Migrasi `supabase/migrations/20270101000002_edu_tolak_beli_app.sql`: `edu.assert_not_app_origin()` menolak RPC pembelian/pesanan yang datang dari `https://app.edu.rutusdev.com` (`edu_checkout`, `edu_order_submit`, `edu_order_cancel`, `teacher_payment_create`, `teacher_payment_submit`, `teacher_payment_cancel`). Badan fungsi disalin persis dari definisi yang berlaku, hanya ditambah satu baris di awal. Idempoten. Uji `supabase/tests/edu_tolak_beli_app.sql` (18 uji); uji SQL lama tetap lulus. **Langkah manual:** terapkan migrasi ini sesudah dua migrasi SADIRA. Rollback: terapkan ulang definisi fungsi dari migrasi sebelumnya lalu `drop function edu.assert_not_app_origin();`.
  - Beban server: tidak ada. Satu pembacaan pengaturan per panggilan RPC pembelian.
- **Kepatuhan Google Play (rilis pertama, konsumsi-saja).**
  - Hapus akun jujur: data D1/R2 dihapus lebih dulu (berulang sampai habis, termasuk akun dengan lebih dari 1000 berkas), baru akun di layanan akun. Bila salah satu gagal, respons 502 dan aman diulang; `{ ok: true }` hanya setelah keduanya selesai. Cron `purge_check` tetap ada.
  - Halaman publik `/hapus-akun/` (diindeks, di sitemap dan footer) untuk orang yang tidak bisa masuk atau sudah mencopot aplikasi: langkah, data yang terhapus dan tersisa, formulir permintaan (Turnstile, rate limit, masuk ke pesan kontak di panel admin, diproses manual setelah verifikasi email). URL ini dipakai di Play Console.
  - Kebijakan privasi dilengkapi: target guru dewasa, data murid yang dimasukkan guru, pihak ketiga dan perannya, retensi per jenis data, dua jalur hapus akun, kontak, tanggal pembaruan.
  - `docs/data-safety.md`: matriks Data safety dari audit kode.
  - Mode app: jendela pemberitahuan AI satu kali sebelum prompt AI pertama disalin. Tab Sekolah tidak lagi menawarkan PRO Sekolah 20 di app (hanya muncul bila akun punya sekolah).
  - Tes baru `tests/app-no-purchase.mjs` (Chromium, ikut `npm run test:app`): tanpa harga, tombol beli, paket sekolah, SADIRA, donasi, dan tautan pembayaran di mode app; `#paket`/`#keranjang`/`#checkout` dialihkan; pemberitahuan AI.
  - `scope` manifest dievaluasi dan tetap `/` (alasan di `docs/play-store.md`).
  - Tanpa migrasi. Beban server: tidak ada beban rutin baru. Hapus akun sedikit lebih banyak kueri D1 saat tombol ditekan; halaman `/hapus-akun/` di-cache edge; formulir memakai batas harian kontak yang sudah ada.
- **Host app siap PWABuilder.** `robots.txt` di `app.edu.rutusdev.com` kini mengizinkan `/.well-known/assetlinks.json` (tetap menolak yang lain), supaya verifikasi TWA tidak gagal dan aplikasi tidak tampil dengan address bar. Halaman `/akun/` di host app kini memuat `<link rel="manifest">` langsung di HTML (disisipkan Worker lewat HTMLRewriter), jadi PWABuilder bisa mendeteksinya tanpa menjalankan JavaScript. `edu.rutusdev.com/akun/` tetap tanpa manifest dan header-nya tidak berubah. Beban server: satu invokasi Worker per buka HTML `/akun/`, tanpa database.
- **Lesson Planner: cetak F4 dan A4 rapi.**
  - Baris tabel yang panjang (mis. Kegiatan Inti, Lingkungan Belajar) kini mengalir ke halaman berikutnya, tidak lagi dipindah utuh sehingga sisa halaman kosong. Yang tetap utuh hanya subjudul, butir bernomor, dan baris kecil. Paragraf boleh terbelah dengan minimal 2 baris di tiap halaman.
  - Perbaikan bug: aturan ukuran kertas `@page` sebelumnya tidak sah (`size: 210mm 297mm portrait`), sehingga browser mengabaikan pilihan kertas dan margin. Kini ukuran F4/A4 dan marginnya benar-benar dipakai.
  - Diperiksa dengan cetak PDF untuk A4 dan F4, potret dan lanskap. Tidak ada beban server.
- **SADIRA PRO: dua cara ambil nomor.** Guru memilih per sesi: **Dengan nama** (bawaan) atau **Langsung (sekali scan)**, yang membuat nomor keluar otomatis tanpa isian. Mode disimpan di server, dan QR tetap sama. Pengambilan nomor kini idempoten per perangkat: muat ulang, scan ulang, atau koneksi putus tidak pernah membuat tiket kedua atau melompatkan nomor. Batas pembuatan tiket per sesi, bukan untuk semua sesi. Tombol guru dikunci saat permintaan berjalan. **Langkah manual:** terapkan `supabase/migrations/20270101000001_sadira_mode_tiket.sql` sesudah migrasi denyut. Tidak ada beban server baru.
- **SADIRA PRO: antrean otomatis tanpa muat ulang.** Halaman tiket orang tua dan Kelola sesi guru memperbarui diri lewat denyut `GET /api/sadira/pulse` (hanya nomor antrean dan status, tanpa nama), di-cache 3 detik per sesi di Worker sehingga beban database ≤ ~20 kueri/menit per sesi berapa pun jumlah orang tuanya. Jeda 15/5/3 detik sesuai posisi, berhenti saat tab tersembunyi, getar + bunyi + judul berkedip saat dipanggil, wake lock layar untuk guru. Batas cek status kini per tiket (30/menit), bukan per IP. **Langkah manual:** terapkan `supabase/migrations/20270101000000_sadira_pulse.sql` di database cloud. Beban Worker dan perkiraan biaya di `docs/SADIRA.md` → Dampak beban.
- **Format tanggal Indonesia di semua aplikasi.** Helper baru `web/src/lib/tanggal.ts` (`tglPanjang`, `tglPendek`, `tglAngka`, `hariIniIso`). Hadir (pemilih pertemuan, jurnal, keuangan, portal wali murid, cetak, laporan WhatsApp, ekspor CSV jurnal), tanggal sesi SADIRA PRO, dan tanggal penyusunan Assessment Studio kini tampil tanggal-bulan-tahun. Tanggal tersimpan tetap `YYYY-MM-DD`. Perbaikan bug: tanggal awal presensi, jurnal, dan kas memakai tanggal perangkat, bukan UTC (sebelumnya sebelum pukul 07.00 WIB terisi tanggal kemarin). Aturan murid dan format tanggal ditambahkan ke `docs/ATURAN-AI.md`.
- **Hadir: istilah siswa menjadi murid.** Semua teks yang tampil (tabel, cetak, laporan WhatsApp, portal wali murid, keuangan, nilai, jurnal, impor) memakai "murid". Nilai kategori `Tabungan Siswa` tetap disimpan apa adanya karena dikunci aturan database, tetapi tampil sebagai "Tabungan Murid". Impor Excel tetap mengenali kolom berjudul "siswa" atau "peserta didik".
- **Jalur Play Store fase 3.** PWA Hadir Guru (manifest, ikon maskable, service worker `/akun/sw.js` khusus aset statis) hanya aktif di host app; `assetlinks.json` placeholder; fitur **Hapus akun** di footer `/akun/` (`DELETE /api/edu/account`) yang menghapus akun, data database cloud, D1, dan R2. Kebijakan privasi diperbarui. Detail di `docs/play-store.md`. Tidak ada beban rutin baru.
- **Jalur Play Store fase 0–1.** Audit hak akses dan risiko (`docs/audit-play.md`), host khusus aplikasi `app.edu.rutusdev.com` dengan mode app yang menyembunyikan harga, pembelian, SADIRA PRO, donasi, iklan, dan CTA. Situs web tidak berubah. Langkah manual (custom domain, redirect login, Turnstile, Google origins) di `docs/play-store.md`. Tes baru `npm run test:app`. Tidak ada beban server baru.
- **Hadir lebih sederhana.** Logo kop diunggah (bukan URL), tombol duplikat (Simpan Cloud, Link Publik, Keluar, kelola kelas, sesi) dihapus, presensi di HP tanpa geser tabel, dan Salin Teks WA menjadi Kirim WA. Detail di `docs/EDU-PRO.md`.
- **Rebranding PRO menjadi Rutusdev Edu: Hadir Guru.** Tab Ruang kerja menjadi Beranda dengan Hadir sebagai modul utama di atas, alur terintegrasi tiga langkah, modul mengajar 2 sampai 6 (Lesson Planner, Assessment, Quiz, Worksheet, Learning Media), dan SADIRA PRO sebagai modul terpisah. Judul halaman `/akun/`, header, Hub PRO Gratis, dan daftar Free ikut diurutkan Hadir lebih dulu. Detail di `docs/EDU-PRO.md`.
- **Halaman `/akun/`** adalah satu pintu untuk guru. Di sini guru masuk (Google atau email + Turnstile) dengan akun yang sama dengan Hadir dan SADIRA PRO. Tab yang tersedia:
  - **Paket & tagihan:** pemakaian, tagihan berjalan dengan instruksi transfer Mandiri, beli/perpanjang, riwayat.
  - **Sekolah:** kursi guru dan undangan lewat email.
  - **Pengumpul hasil:** pengganti Apps Script untuk Quiz Studio dan Worksheet Studio, dengan unduhan CSV.
  - **Cadangan cloud.**
  - **Berkas.**
- **Paket** (harga dari PDF arsitektur integrasi), dijual per 6 bulan atau 12 bulan (12 bulan = harga 10 bulan):
  - PRO Studio Rp39.000/bulan;
  - PRO Guru Complete Rp69.000/bulan (Studio + Hadir tanpa batas);
  - PRO Sekolah 10 Rp599.000/bulan;
  - PRO Sekolah 30 Rp1.599.000/bulan.
- **Pembayaran** lewat transfer Bank Mandiri dengan kode unik 500–999 dan idempotensi penuh.
  - Kode unik SADIRA PRO diubah menjadi 1–499, jadi nominal kedua produk tidak pernah sama.
  - Admin mengonfirmasi di `/admin` → **Edu PRO**. Tab ini memberi lencana jumlah tagihan menunggu dan formulir grant pilot.
- **Tombol ☁ Cloud** di Lesson Planner, Assessment Studio, Learning Media Studio, Quiz Studio, dan Worksheet Studio: simpan, pulihkan, hapus cadangan, dengan deteksi bentrok versi. Studio tetap gratis dan lokal tanpa akun.
- **Pengumpul hasil** di `/api/edu/q/:id` kompatibel dengan protokol Apps Script Quiz Studio.
  - Kunci jawaban di server, nilai dihitung server.
  - Worksheet Studio bisa mengirim ke alamat yang sama.
  - Quiz Studio: kartu "Pro Cloud" kini aktif dan mengarahkan ke mode Connected dengan alamat pengumpul.
- **Hadir** gratis 2 kelas. Kelas tanpa batas untuk PRO Guru Complete/Sekolah.
- **Retensi:**
  - jawaban murid 180 hari;
  - masa tenggang 30 hari setelah paket berakhir;
  - cadangan/berkas dihapus 120 hari setelah berakhir (cron harian 02:00 WIB).

  Halaman `/privacy/` diperbarui.
- **Lain-lain:**
  - Tautan "Akun dan paket PRO" di footer situs.
  - Tutorial Hadir dan Quiz diperbarui.
  - `test:quiz` diperbaiki (template CSV kini 5 soal).
  - `worker/security.ts` tidak menimpa header CORP yang sudah diset.
- **Better Auth tidak dipakai.** Alasannya ada di `docs/RANCANGAN-EDU-PRO.md`. Dokumentasi teknis lengkap ada di `docs/EDU-PRO.md`.

## Tambahan: satu halaman dan satu tempat masuk

- **`/akun/` sebelum masuk** menampilkan katalog semua paket PRO (termasuk SADIRA PRO), formulir masuk/daftar, dan daftar versi gratis.
  - Memilih paket lalu masuk membawa guru langsung ke pembayaran paket itu.
- **Hadir dan SADIRA PRO tidak lagi punya formulir masuk sendiri.**
  - Tanpa sesi, keduanya mengarahkan ke `/akun/?next=…`. Setelah masuk, guru kembali otomatis.
  - SADIRA PRO kini memakai sesi login bersama, jadi tidak perlu masuk dua kali.
  - Tautan tiket orang tua tetap publik.
- **Pembelian kuota SADIRA PRO pindah ke `/akun/`** bersama tagihan paket Edu. Panel guru SADIRA hanya menampilkan sisa kuota dan tombol "Beli kuota di Akun".
- **Tautan PRO diarahkan ke `/akun/`:**
  - portal SADIRA: "Pilih PRO dan masuk";
  - tombol Cloud studio: "Pilih paket dan masuk";
  - Hadir.
- **Versi gratis tetap berdiri sendiri:** studio dan SADIRA MANDIRI, dengan tombol donasi.
- **Halaman PRO tanpa tombol donasi:** `/akun/`, SADIRA PRO, Hadir.
- **Katalog paket publik** `GET /api/edu/plans` disimpan di cache 1 jam, jadi pengunjung anonim tidak menyentuh database.
- **`edu_me()`** kini juga mengembalikan status SADIRA PRO guru. Fungsi `edu.plans_json()` baru.

## Tambahan: keranjang, lisensi per aplikasi, dan ruang kerja berbayar

- Lisensi PRO per Aplikasi (Lesson Planner, Quiz Studio, Worksheet Studio, Assessment Studio, Learning Media Studio, Hadir); harga terbaru di bagian berikut.
- Keranjang dan checkout di `/akun/`; periode 1, 6, atau 12 bulan; satu transfer untuk seluruh keranjang.
- Setelah **Saya sudah transfer**, aplikasi langsung terbuka sementara 3 hari di ruang kerja akun sampai admin memverifikasi.
- Ruang kerja terintegrasi (aplikasi dibuka di dalam akun) hanya untuk paket berbayar. Akun gratis memakai aplikasi mandiri.
- Tampilan masuk/daftar `/akun/` mengikuti gaya login SADIRA.
- Pembedaan jelas **Paket PRO** dan **Paket Free** di semua tools; SADIRA tanpa keterangan harga, hanya pilihan paket PRO dan paket Free. Katalog D1 diperbarui lewat `migrations/0026_paket_pro_free.sql`.

## Tambahan: Lisensi PRO per Aplikasi, panel admin, retensi, dan kendali biaya

- Istilah baru: **Paket PRO Terintegrasi** dan **Lisensi PRO per Aplikasi** (pengganti "ketengan"). Lisensi studio Rp20.000/bulan, Lisensi Hadir Rp50.000/bulan. Paket terintegrasi tetap (Studio Rp39.000, Guru Complete Rp69.000, Sekolah 10 Rp599.000, Sekolah 30 Rp1.599.000).
- Admin Edu PRO: ringkasan bisnis (kontrak, kursi terpakai/sisa, pendapatan, perpanjangan), cari guru/sekolah, detail hak akses dan pemakaian, perpanjang/cabut/tangguhkan dengan alasan, ekspor pelanggan (CSV/JSON), editor harga dengan audit, daftar audit.
- Peringatan penghapusan data 30 dan 7 hari sebelumnya di halaman Akun, plus tombol **Unduh ekspor data**.
- Foto dikompres di browser (1600 px, WebP 0,78, tanpa EXIF); Worker menolak gambar > 750 KB atau > 2048 px, memeriksa isi berkas, dan memakai kunci hash sehingga berkas ganda tidak disimpan dua kali. Katalog paket ditembolok 5 menit dengan versi.
- Katalog D1 memakai istilah baru lewat `migrations/0027_lisensi_pro.sql`.

## Tambahan: biaya, laporan, rekonsiliasi R2, dan cadangan (P2)

- Panel admin Edu PRO: pendapatan dan retensi (MRR, ARPU, churn), biaya operasional dari pemakaian nyata, evaluasi harga per kursi, rekonsiliasi R2, cek integritas.
- Cron harian menyimpan metrik (`edu_metrics`, migrasi D1 0028) dan membersihkan objek R2 yatim.
- Berkas murid dilayani lewat cache tepi Worker.
- Prosedur cadangan/uji pulih: `docs/BACKUP-RESTORE.md` dan `scripts/cloud-backup.sh`, `scripts/cloud-restore-check.sh`. Evaluasi harga: `docs/EVALUASI-HARGA.md`.

## Tambahan: Worksheet Studio versi PRO (Pro Cloud)

- Jenis implementasi **Pro Cloud** di Worksheet Studio: buat pengumpul langsung dari ruang kerja PRO, hasil murid masuk ke Akun → Pengumpul hasil, konfirmasi terkirim tampil di lembar murid. Versi Free menautkan kartu ini ke paket PRO. Tidak ada migrasi baru.

## Tambahan: tombol kartu, Turnstile, dan ajakan PRO di footer

- Chip status di kartu aplikasi (Tersedia / Segera hadir) kini putih di semua warna kartu, seperti kartu SADIRA (`web/public/edu.css`).
- Turnstile di halaman masuk tidak lagi terpotong di layar 320 px: memakai ukuran ringkas bila wadah < 300 px (`web/src/akun/Turnstile.tsx`, `index.css`).
- Footer semua jalur Free (lima studio dan SADIRA MANDIRI) memuat "Ingin lebih mudah dan praktis? Beli paket PRO!" dengan tombol **Akses PRO** (`web/public/edu-ruang.js`, gaya di `web/public/edu-head.css`).
- Aturan sembunyi `edu-free` / `edu-pro` dipindah dari `<style>` sisipan (diblokir CSP) ke `edu-head.css`.
- Tombol "Lihat paket PRO" di pemilih Worksheet/Quiz kini rata tengah; cache Worksheet Studio `worksheet-studio-v12`.
- Kartu SADIRA di katalog `/akun/` kini berjudul SADIRA PRO dengan harga jelas (Rp20.000/sesi, dari `sadira_price`) tanpa menyebut paket Free.
- Footer seragam di semua jalur Free: logo Rutusdev Edu, deskripsi versi Free mandiri, tombol biru ♥ Free to donate, `</> developed by @hndx07` berikon biru, lalu ajakan Akses PRO. Menggantikan footer lama tiap aplikasi (`web/public/edu-ruang.js`, `web/public/edu-head.css`).
- Harga SADIRA PRO turun menjadi **Rp20.000 per sesi** lewat migrasi database cloud `supabase/migrations/20261223000000_sadira_harga.sql`. Tagihan yang sudah dibuat tetap memakai nominal lamanya.
- Selain migrasi harga itu, tanpa migrasi lain dan tanpa beban server tambahan.

## Tambahan: perbaikan audit harga, konektivitas, dan efisiensi

- Harga wajib kelipatan Rp1.000 (constraint database + validasi admin), sehingga kode unik Edu (500–999) dan SADIRA (1–499) tidak pernah tumpang tindih di mutasi.
- Lisensi Hadir mandiri Rp25.000/bulan (dari Rp50.000). Keranjang menampilkan saran **Hemat** bila gabungan lisensi aplikasi tercakup paket terintegrasi yang lebih murah.
- Periode 1 bulan diganti 3 bulan (×3). Pilihan sekarang 3, 6, atau 12 bulan (bayar 10). Isi keranjang lama yang 1 bulan otomatis menjadi 3 bulan.
- Kuota kiriman murid ×4: 1.200/bulan (Studio, lisensi Quiz/Worksheet) dan 2.400/bulan (Complete, Sekolah).
- Akses sementara 7 hari dengan batas rendah (5 cadangan, 100 MB, 100 kiriman). Tagihan yang dilapor transfer tetapi tidak diverifikasi 14 hari otomatis kedaluwarsa dan masuk **Tagihan usang** di admin.
- Admin mengetik nominal mutasi bank saat konfirmasi (Edu PRO dan SADIRA PRO).
- Batas laju pengumpul hasil dinaikkan untuk satu IP sekolah (binding baru `RATE_LIMITER_COLLECT` 600/menit di `wrangler.jsonc`); kiriman kuis dibatasi per sesi pengerjaan.
- Jawaban murid dari sesi yang sah selalu diterima walau paket berakhir atau kuota habis di tengah ujian.
- Pembersihan data akun bergiliran tanpa celah waktu, mencakup akun yang hanya pernah mendapat akses sementara.
- Panel biaya membaca catatan harian (tidak memindai tabel tiap dibuka) dan menghitung ukuran jawaban murid di D1 (migrasi D1 `0029_edu_biaya_jawaban.sql`).
- Skrip iklan pihak ketiga tidak dimuat bila ada sesi login di peramban.

## Tambahan: Asisten Rutusdev Edu (chatbot Workers AI)

- Tombol bot berlogo gaya Rutusdev Edu:
  - di pill navbar menggantikan **Tentang** (Tentang tetap di footer besar);
  - di header desktop;
  - mengambang di pojok kanan bawah pada halaman tanpa pill (ketujuh aplikasi dan `/akun/`).
- Ditekan → kartu mengambang dengan tombol X merah, chip topik, kolom tanya, dan tombol **Tanya admin di WhatsApp**.
- Hemat kuota:
  - skrip kartu dimuat hanya saat tombol ditekan;
  - empat chip dijawab tanpa AI;
  - jawaban yang sama di-cache 24 jam di edge;
  - 6 pertanyaan/menit per IP;
  - batas 400 jawaban AI/hari (`BOT_DAILY`), dengan `max_tokens` 320.
- Tombol mengambang naik otomatis di atas bilah bawah aplikasi (misalnya bilah langkah Lesson Planner), jadi tidak menutupi tombol "Lanjut".
- Tombol header "Jelajahi tools" diganti tombol **Masuk** (ikon masuk) ke `/akun/` (halaman masuk/daftar). Tetap di kanan atas pada semua layar; aplikasi tetap bisa dibuka dari menu Aplikasi dan tombol "Coba gratis" di pill.
- Tombol "Lanjutkan dengan Google" di `/akun/` kini memakai logo Google.
- Rincian ada di `docs/CHATBOT.md`. Tidak ada migrasi D1; penghitung harian memakai tabel `edu_kv` (0028).
- `wrangler.jsonc` berubah: binding `AI` dan rate limiter `RATE_LIMITER_BOT`. Tidak ada secret baru.

## Tambahan: kerapian tampilan ponsel

- Halaman detail aplikasi: tombol "Buka …" dan "Lihat tutorial" berada dalam satu baris rapi; di ponsel keduanya selebar layar dan bertumpuk dengan jarak seragam.
- Tombol "Tanya" di pill bawah: ikon bot dan tulisan menyatu dalam satu kapsul putih.
- `/akun/` di ponsel: panel biru masuk/daftar berada di atas formulir (setara panel kiri di desktop) dan bergeser ke bawah saat beralih ke Daftar.
- `/akun/`: footer menempel rapat ke bawah dan sisi layar; tombol "Masuk" di header halaman ini dihapus karena formulir masuk sudah ada di halaman yang sama. Tombol Masuk di header halaman lain tetap.
- Tidak ada migrasi D1 dan tidak ada tambahan beban server (hanya CSS/markup).

## Tambahan: PRO Gratis (Free → PRO Gratis → PRO Berbayar)

- Akun guru baru langsung mendapat **PRO Gratis**: kelima studio dan Hadir di ruang kerja akun, dengan kuota 60 murid untuk seluruh akun (kumulatif, sekali per akun; hapus murid tidak mengembalikan kuota), 2 kelas Hadir, per bulan 40 sesi presensi, 20 jurnal, 50 catatan kas, dan 120 kiriman murid, serta 2 cadangan cloud dan 20 MB.
- Semua batas ditegakkan di backend: trigger database Hadir dan Worker untuk kiriman/cadangan. Bila penuh, hanya penambahan data yang dikunci; data lama tetap bisa dibuka, diubah, dan diekspor.
- `/akun/` sebelum masuk: penjelasan PRO Gratis di atas formulir masuk, daftar harga paket berbayar yang hanya bisa dilihat (tanpa keranjang). Checkout hanya di dasbor setelah masuk.
- Dasbor guru: panel **Kuota dan pemakaian** dengan terpakai, sisa, status, dan tombol upgrade.
- Admin → Edu PRO → **PRO Gratis**: statistik, ubah batas (alasan wajib, diaudit), pemakaian dan log per guru, pulihkan kuota murid (alasan wajib, diaudit).
- Asisten chatbot mengenal PRO Gratis (kunci cache jawaban `bot/v2`).
- Semua tombol Keluar dan tombol berisiko kehilangan data (hapus, reset, kosongkan, ubah data, ganti semua, pulihkan kuota) kini merah di akun, admin, SADIRA, Hadir, studio React, Quiz, Worksheet (cache offline `worksheet-studio-v13`), dan alur. Aturan ditambahkan ke `docs/ATURAN-AI.md` nomor 12.
- **Migrasi database cloud baru:** `supabase/migrations/20261225000000_edu_pro_gratis.sql` (jalankan setelah migrasi 20261224). Tidak ada migrasi D1.
- **Beban server:** satu trigger ringan per penambahan murid/kelas/sesi/jurnal/kas (hitungan berindeks `user_id`) dan satu baris tambahan `edu_usage` per kiriman murid. Tidak ada polling atau panggilan baru di halaman publik; halaman masuk memakai katalog harga yang sudah ditembolok.

## Tambahan: harga baru, persetujuan PRO Gratis, batas berkas 5 MB

- **PRO Gratis jalan tengah:** kuota 30 murid seumur akun, 1 kelas Hadir, per bulan 20 sesi presensi, 10 jurnal, 30 catatan kas, 60 kiriman murid; 2 cadangan, 20 MB. Nilai lama di `edu.meta` hanya diganti bila belum pernah diubah admin.
- **Persetujuan admin:** PRO Gratis aktif setelah admin menekan Setujui di `/admin` → Edu PRO → PRO Gratis → Menunggu persetujuan. Tolak wajib alasan. Dasbor guru menampilkan status menunggu/ditolak. Akun yang sudah memakai PRO Gratis otomatis disetujui.
- **Katalog baru:** PRO Guru Rp29.000/bulan atau Rp249.000/12 bulan (200 murid terdaftar, 1 GB, 20 cadangan, 1.200 kiriman/bulan) dan PRO Sekolah 20 Rp249.000/bulan untuk 20 guru. PRO Studio, PRO Guru Complete, Sekolah 10, dan Sekolah 30 tidak dijual lagi; langganan yang berjalan tetap berlaku. Lisensi per aplikasi tetap.
- **Berkas cloud:** PDF dan MP3 maksimal 5 MB per berkas untuk semua paket (sebelumnya 10 MB). Gambar tetap maks. 750 KB setelah dikompres.
- **Asumsi biaya R2** di panel biaya: US$0,0185/GB-bulan (tarif langganan baru mulai 1 Januari 2027).
- **Migrasi database cloud baru:** `supabase/migrations/20261226000000_edu_harga_persetujuan.sql`, jalankan setelah 20261225. Aman dijalankan ulang. Tidak ada migrasi D1.
- **Beban server:** satu pembacaan hak akses tambahan per penambahan data Hadir oleh akun yang menunggu persetujuan; daftar menunggu dibatasi 100 akun dan hanya dibaca saat admin membuka panel.

## Tambahan: ruang kerja menunggu persetujuan, data semua pengguna, sesi SADIRA PRO gratis, unduh QR

- **Dasbor akun baru:** akun yang menunggu persetujuan PRO Gratis langsung membuka tab Ruang kerja. Isinya ruang kerja kosong berstatus "Menunggu persetujuan" (langkah persetujuan dan aplikasi yang terkunci), dengan kartu Harga paket di sebelahnya (di ponsel di bawahnya). Tombol Tambah ke keranjang langsung memakai harga server.
- **Panel admin → Edu PRO → Pelanggan dan pengguna:** daftar semua akun (Free, menunggu persetujuan, PRO Gratis, berbayar, paket berakhir, ditolak, ditangguhkan, guru SADIRA PRO) dengan cari email/nama/sekolah, filter status beserta jumlahnya, 50 akun per halaman, tombol Detail (riwayat tagihan, kontrak, kuota, persetujuan, tindakan admin), **Ekspor semua pengguna (CSV)**, dan **Ekspor pelanggan berbayar (CSV)**. Fungsi server `server_edu_users` hanya bisa dipanggil Worker (service role); ekspor tercatat di log admin.
- **SADIRA PRO coba gratis:** sesi antrean pertama setiap guru gratis, termasuk pengguna paket Free, setelah guru diverifikasi Admin Pusat. Sesi gratis tidak memotong kuota sekolah dan tercatat di tabel `sadira.free_uses`. Jumlahnya diatur `edu.meta` kunci `sadira_free` (bawaan 1; isi 0 untuk mematikan).
- **SADIRA PRO di ruang kerja:** header SADIRA tidak tampil ganda lagi di dalam akun, ada jarak antara tombol sesi dan panel QR, dan tombol **Unduh QR (PNG)** menyimpan QR siap cetak beserta nama kelas, tanggal, dan sekolah.
- **Migrasi database cloud baru:** `supabase/migrations/20261227000000_edu_akses_pengguna.sql`, jalankan setelah 20261226. Aman dijalankan ulang. Tidak ada migrasi D1 dan tidak ada secret baru.
- **Beban server:** daftar pengguna hanya dibaca saat admin membuka panel (satu kueri per halaman, 50 akun). Sesi gratis hanya menambah satu baris per guru. Unduh QR dibuat di peramban.

## Tambahan: ruang kerja PRO tanpa jalur Free/Connected, bot hanya sebelum masuk, pesan batas Hadir

- **Ruang kerja PRO hanya memakai Pro Cloud:** Quiz Studio dan Worksheet Studio di dalam akun langsung memakai Pro Cloud, tanpa pilihan Basic/Connected dan tanpa tombol Ganti jenis. Panduan Apps Script dan Google Spreadsheet di Quiz Studio, Lesson Planner, dan Learning Media Studio disembunyikan di ruang kerja; versi Free tidak berubah.
- **Bot:** tombol asisten hanya tampil sebelum masuk. Di dasbor akun setelah masuk dan di dalam ruang kerja, bot tidak tampil.
- **Hadir menampilkan alasan penolakan:** bila database menolak data baru (mis. batas PRO Gratis 1 kelas tercapai, batas bulanan, atau masih menunggu persetujuan), pesan aslinya kini tampil, bukan hanya "Gagal menyimpan kelas". Batas kelas PRO Gratis bisa diubah admin di `/admin` → Edu PRO → PRO Gratis → pengaturan `trial_cap_classes`.
- Perbaikan kecil: teks "null" di beranda Worksheet Studio hilang.
- Tidak ada migrasi baru.

## Tambahan: perbaikan hak akses tabel Hadir (guru tidak bisa menambah kelas)

- **Gejala:** Hadir gagal menambah kelas (dan data lain) dengan galat database `permission denied for table classes`, walau PRO Gratis sudah disetujui.
- **Penyebab:** migrasi Hadir mengandalkan hak akses bawaan database cloud untuk tabel baru. Proyek ini tidak memberikan hak itu otomatis, jadi role `authenticated` tidak bisa membaca/menulis tabel Hadir. Keamanan per guru tetap dijaga RLS (`auth.uid() = user_id`).
- **Perbaikan:** `supabase/migrations/20261228000000_hadir_hak_tabel.sql` memberi `select, insert, update, delete` pada delapan tabel Hadir untuk `authenticated`, mencabut semua akses `anon`, dan menegaskan ulang hak kolom `public_shares`. Aman dijalankan ulang.
- Uji database lokal kini dijalankan tanpa hak bawaan, sehingga hak yang lupa diberikan langsung ketahuan.

## Tambahan: SADIRA PRO nama orang tua, rekap kehadiran, poster alur

- Formulir wali murid: kolom "Label pengenal (opsional)" diganti **Nama orang tua / wali murid** dan wajib diisi. Teks persetujuan privasi disesuaikan.
- Kelola sesi: bagian **Rekap kehadiran** (nomor, nama, waktu datang, status) dan tombol **Unduh rekap (CSV)**. Data diambil dari muatan sesi yang sudah ada, tanpa panggilan server tambahan.
- Poster alur pengambilan rapor (`web/public/tools/sadira/img/`, WebP 75 KB untuk tampilan dan 277 KB untuk unduhan) tampil di panel guru (dengan tombol **Unduh poster**) dan di halaman wali murid. Dimuat lazy.
- Tidak ada migrasi database.

## Tambahan: SQL audit PRO Gratis dan Hadir

- `supabase/audit/audit_pro_gratis_hadir.sql` hanya membaca data, tidak mengubah apa pun. Jalankan di SQL Editor bila batas PRO Gratis terasa tidak berjalan.
- Hasilnya berupa daftar cek dengan kolom `catatan` (OK, PERIKSA, MASALAH): pengaturan `edu.meta`, fungsi, pemicu batas, hak tabel `authenticated`/`anon`, RLS, jumlah pengguna per status, akun PRO Gratis yang melebihi batas, dan rincian per pengguna.
- Bukan migrasi: jangan dimasukkan ke urutan langkah manual.

## Tambahan: admin membedakan PRO Gratis, PRO Guru, PRO Sekolah

- Daftar **Pelanggan dan pengguna** punya kolom **Jenis**: PRO Gratis · free tier, PRO Guru, PRO Sekolah, atau Lisensi aplikasi, ditambah sumbernya: **Berbayar** (lunas lewat tagihan) atau **Akses admin** (diberikan admin tanpa bayar). Jenis juga tampil di Detail.
- Filter Status punya pilihan PRO Guru, PRO Sekolah, Lisensi per aplikasi, dan Paket dari admin (tanpa bayar), masing-masing dengan jumlah akun.
- Formulir **Beri paket berbayar tanpa pembayaran (akses admin)** kini memperingatkan bahwa formulir ini memasang paket berbayar, bukan PRO Gratis, dan akun yang pernah memakai paket berbayar tidak bisa kembali ke PRO Gratis.
- Migrasi: `supabase/migrations/20261229000000_edu_jenis_pelanggan.sql` (fungsi `edu.user_tier`, kolom `tier`/`source` di `edu.user_row`, filter baru di `server_edu_users`). Uji: `supabase/tests/edu_jenis_pelanggan.sql` (14 uji).

## Tambahan: tutorial bergambar sebelum masuk studio PRO

- Di ruang kerja, setelah guru memilih aplikasi (Lesson Planner, Quiz Studio, Worksheet Studio, Assessment Studio, Learning Media Studio, Hadir, SADIRA PRO), halaman **Tutorial singkat** tampil lebih dulu: poster alur lima langkah, tombol **Mulai**, pilihan **Langsung buka studio lain kali**, dan tombol unduh gambar.
- Studio baru dimuat setelah **Mulai** ditekan. Tombol **?** (Tutorial) di header studio membuka poster lagi tanpa memuat ulang studio, jadi pekerjaan yang belum disimpan tidak hilang.
- Pilihan lewati disimpan per aplikasi di browser (`localStorage` kunci `edu.alur`), tanpa panggilan server.
- Gambar: `web/public/ill/alur/<slug>.webp` (1200×1800, sekitar 100 KB) dan `<slug>-600.webp` (sekitar 45 KB) lewat `srcset`.
- Tidak ada migrasi database.

## Tambahan: navigasi tab akun dengan panah kiri-kanan

- Baris tab di halaman akun (Ruang kerja, Paket & tagihan, Keranjang, Sekolah, Pengumpul hasil, Cadangan cloud, Berkas) kini memakai tombol panah kiri dan kanan di kedua sisinya (`web/src/akun/TabNav.tsx`).
- Panah menggeser baris tab; panah yang sudah di ujung diredupkan, dan keduanya disembunyikan bila semua tab sudah muat (desktop).
- Tab aktif otomatis digeser agar terlihat. Keyboard: panah kiri/kanan pindah tab, Home/End ke tab pertama/terakhir.
- Tanpa beban server tambahan; murni tampilan di peramban. Lolos 320px tanpa geser horizontal halaman.

## Tambahan: login Google tanpa menampilkan alamat database cloud

- Tombol Google di `/akun/` kini bisa memakai Google Identity Services (`web/src/akun/Google.tsx`). Google mengembalikan ID token langsung ke halaman, lalu halaman menukarnya ke database cloud (`signInWithIdToken`). Layar persetujuan Google menampilkan domain situs, bukan alamat database cloud.
- Aktif hanya bila `googleClientId` di `web/public/tools/sadira/pro/config.js` diisi. Selama kosong, atau bila skrip Google gagal dimuat, tombol otomatis kembali ke alur pengalihan lama.
- Keamanan: nonce acak 32 byte per tombol; Google menerima hash SHA-256, database cloud menerima nilai asli lalu mencocokkannya. Nonce dibuat ulang setiap kali login gagal. Mode daftar tetap mewajibkan centang ketentuan sebelum token dikirim.
- CSP `/akun*` di `web/public/_headers` ditambah `https://accounts.google.com/gsi/` (script, style, connect, frame). Jalur lain tidak berubah.
- Client ID Google bukan rahasia dan boleh ada di `config.js`. Client secret tetap hanya di pengaturan database cloud, jangan pernah di repo.
- Tanpa beban server tambahan.

### Langkah penyiapan (sekali)
1. Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (Web application) yang sudah dipakai login Google.
2. Di **Authorized JavaScript origins** tambahkan `https://edu.rutusdev.com` (dan domain lain tempat `/akun/` dibuka). Biarkan Authorized redirect URIs yang lama tetap ada untuk alur cadangan.
3. Di dasbor database cloud → Authentication → Sign In / Providers → Google: pastikan Client ID yang sama tercantum di kolom Client IDs, dan opsi *Skip nonce checks* tetap mati.
4. `googleClientId` di `web/public/tools/sadira/pro/config.js` sudah diisi dengan Client ID web aplikasi. Bila Client ID diganti, ubah nilai ini lalu deploy.
5. Uji: buka `/akun/`, tombol Google tampil sebagai tombol resmi Google; masuk berhasil tanpa halaman pengalihan.

## Catatan: langganan sekolah (pemilik dan guru undangan)

- Pemilik paket sekolah adalah admin pengendali: melihat kursi terpakai, menambah guru lewat email, membatalkan undangan, dan melepas guru (tab Sekolah). Pemilik ikut memakai satu kursi.
- Guru yang sudah punya akun langsung mendapat kursi; guru yang belum punya akun mendapat undangan yang otomatis diklaim saat pertama masuk dengan email itu (email atau Google).
- Guru dengan kursi langsung mendapat paket PRO sekolah tanpa persetujuan admin PRO Gratis, dan tidak bisa mengelola kursi. Guru yang dilepas kehilangan paket sekolah.
- Uji: `supabase/tests/edu_sekolah_undangan.sql` (11 cek).

## Tambahan: cetak RPP rapi

- Saat dicetak, kolom kiri tabel Langkah Pembelajaran sebelumnya masih memakai lebar layar (192px), padahal ruangnya hanya 48 mm. Garisnya jadi menutupi isi kolom kanan. Sekarang lebarnya mengikuti kolom cetak.
- Aturan cetak tabel langkah tidak lagi ikut mengenai tabel di dalam sel, sehingga kolom judul tabel kecil di dalam sel sejajar dengan isinya.
- Label baris (misalnya "Asesmen Awal (Diagnostik)", "Asesmen Proses (Formatif)") dan subjudul tebal tidak lagi tertinggal sendirian di akhir halaman.
- Berkas: `web/src/perangkat-ajar/styles/app.css`. Tanpa beban server tambahan.

## Tambahan: tindak lanjut laporan pemeriksaan keamanan web

- LOW-01: `/.well-known/security.txt` (dan `/security.txt`) dilayani Worker (`worker/index.ts`, rute di `wrangler.jsonc`). Isinya: kontak `halo@rutusdev.com`, halaman kontak, kebijakan privasi, dan `Expires` yang otomatis 180 hari ke depan sehingga tidak perlu diperbarui manual. Diuji di `npm run test:smoke`.
- LOW-02: halaman `/tools/*` sengaja memakai `frame-ancestors 'self'` dan `X-Frame-Options: SAMEORIGIN`, karena ruang kerja PRO di `/akun/` membuka studio di dalam iframe milik situs sendiri. Framing dari situs lain tetap ditolak. `/akun/` sendiri tetap `frame-ancestors 'none'` dan `DENY`. Jangan ubah ke `DENY`, karena ruang kerja PRO akan kosong.
- Saran pengujian terautentikasi (akses lintas pengguna, paket, cadangan cloud): sudah dicakup uji SQL di `supabase/tests/` dan audit `supabase/audit/`. RLS aktif di semua tabel. Kunci publishable di frontend memang kunci publik; kunci service_role hanya ada sebagai Secret Worker.

## Tambahan: tautan murid PRO (salin, WhatsApp, QR otomatis)

Masalah: di ruang kerja PRO, kolom "Alamat pengumpul cloud" berisi alamat API (`/api/edu/q/...`) yang tidak bisa dibuka murid, sementara jalur Blogger, unduh HTML, dan kirim WhatsApp/email manual masih tampil.

Perbaikan untuk semua studio PRO (Worksheet Studio, Quiz Studio, Learning Media Studio, Lesson Planner langkah Materi):

- Satu tombol **Buat tautan murid** mengunggah lembar ke cloud dan menghasilkan tautan `https://edu.rutusdev.com/s/<id>`. Setelah tautan jadi, langsung tampil:
  - kolom tautan dan tombol **Salin tautan**;
  - **Bagikan ke WhatsApp** (pesan + tautan), serta **Bagikan lainnya** bila perangkat mendukung;
  - kode QR otomatis dan **Unduh QR**;
  - **Hapus tautan** (merah, dengan konfirmasi).
- **Perbarui tautan murid** menimpa isi tanpa mengubah alamat dan QR.
- Worksheet dan Quiz: pengumpul hasil dibuat otomatis (dipakai ulang untuk lembar/kuis berikutnya), dan Quiz didaftarkan ke server otomatis sebelum diunggah. Guru tidak perlu lagi menyalin alamat pengumpul atau token admin. Pilihan "Pakai pengumpul lain" tetap ada di Quiz Studio dalam lipatan opsional.
- Di PRO, jalur Blogger, unduh HTML, WhatsApp/email manual, dan tempel tautan manual untuk QR disembunyikan. Paket Free tidak berubah.
- Akun → Berkas punya daftar **Tautan murid** (salin, buka, hapus).
- Keamanan: halaman `/s/` disajikan dengan CSP `sandbox` tanpa `allow-same-origin`, sehingga skrip di lembar tidak bisa membaca sesi akun di situs. `frame-ancestors 'none'`, `noindex`, Referrer-Policy `strict-origin`. Hanya pemilik yang bisa memperbarui atau menghapus tautannya.

Kode: `worker/edu.ts` (`pages`, `servePage`), `worker/security.ts`, `worker/index.ts`, `wrangler.jsonc` (`/s/*`), `web/public/edu-cloud.js` (`EDU_CLOUD.share`), studio terkait, `web/src/perangkat-ajar/workflow/TautanMurid.tsx`, `web/src/akun/Berkas.tsx`. Uji: `npm run test:edu`.

Langkah manual: jalankan migrasi D1 0030 (`docs/migrasi/0030_edu_tautan_murid.md`):
```
npx wrangler d1 migrations apply rutusdev-edu --remote
```

Dampak beban server:
- R2: satu objek HTML per tautan (maks. 5 MB, maks. 50 tautan per guru). Ukurannya dihitung dalam kuota penyimpanan paket, jadi tidak menambah biaya di luar kuota.
- D1: satu baris per tautan; ditulis hanya saat guru membuat, memperbarui, atau menghapus.
- Saat murid membuka tautan: dilayani dari edge cache 60 detik, jadi satu kelas yang membuka bersamaan hanya membaca R2 sekali per menit per lokasi. Tidak ada query database saat murid membuka.
- Penghapusan akun/purge ikut menghapus tautan dan objek R2-nya.

## Tambahan: rekap hasil murid satu pintu lewat cloud (PRO)

- **Worksheet Studio, tab Rekap (PRO):** tidak lagi mengimpor berkas JSON. Rekap diambil langsung dari pengumpul cloud lembar yang sedang dibuka, berisi nilai, jawaban per soal, skor dan catatan guru, serta Unduh rekap CSV.
- **Quiz Studio, langkah Terbit (PRO):** kartu Rekap hasil murid muncul di bawah Tautan murid.
- **Learning Media Studio dan Lesson Planner (PRO):** saat tautan murid dibuat, pengumpul cloud dibuat otomatis dan alamatnya disisipkan ke HTML materi. Tombol murid di slide terakhir menjadi **Kirim ke guru (Rutusdev Edu)**. Rekapnya ada di Atur slide → Bagikan.
- Semua rekap memakai data yang sama dengan Akun → Pengumpul hasil (jenis baru: Materi). Skor dan catatan guru disimpan di peramban, dan ikut di CSV.
- Lisensi per aplikasi Lesson Planner atau Learning Media kini boleh membuat pengumpul untuk aplikasinya sendiri.
- Alamat pengumpul `/api/edu/q/<id>` yang terbuka di peramban sekarang menampilkan halaman penjelasan ("bukan tautan murid"), bukan JSON mentah. Panggilan dari lembar dan kuis tetap JSON.

- **Satu pengumpul otomatis per guru:** semua studio PRO (Worksheet, Quiz, materi) memakai satu pengumpul bernama "Pengumpul otomatis" yang dibuat server saat tautan murid pertama dibuat (`POST /api/edu/collectors` dengan `auto: true`). Hasil dipisah per lembar/kuis/unit, dan rekap punya pilihan **Tampilkan kelas** berdasarkan kelas yang diisi murid. CSV mengikuti kelas yang dipilih.
- **Tabel tautan murid dibuat otomatis:** Worker menjalankan `CREATE TABLE IF NOT EXISTS edu_pages` sekali per instance sebelum rute guru dan cron, jadi tombol Buat tautan murid tidak gagal walau migrasi 0030 belum dijalankan. Migrasi 0030 tetap aman dijalankan kapan saja.
- **Unduh PDF dan Excel di rekap:** di samping CSV, rekap punya **Unduh PDF** (jendela cetak dengan tabel rapi A4 mendatar; pilih "Simpan sebagai PDF") dan **Unduh Excel** (.xlsx dibuat di peramban, baris judul beku dan filter). Keduanya mengikuti kelas yang dipilih dan memuat skor serta catatan guru. Tidak menambah beban server.
- **Nilai terkirim otomatis:** di tautan murid PRO, hasil Worksheet langsung terkirim ke cloud begitu murid menekan Selesai (tanpa tombol kirim lagi). Bila gagal, muncul **Kirim ulang ke guru**. Materi Lesson Planner dan Learning Media memakai satu tombol **Selesai dan kirim nilai**. Quiz Studio sejak awal mengirim saat selesai. Server mengabaikan kiriman ganda.
- **PRO hanya lewat cloud untuk materi:** di Learning Media Studio dan Lesson Planner versi PRO, pengaturan kirim nilai lewat WhatsApp, grup, dan email disembunyikan. Di tautan murid PRO, tombol WhatsApp/email di slide Kirim Hasil juga disembunyikan; nilai hanya masuk ke rekap cloud. Versi Free tidak berubah.
- **Ruang pengumpulan otomatis (tanpa langkah manual):** tab Akun → Pengumpul hasil berganti nama menjadi **Ruang pengumpulan**. Form Buat pengumpul, alamat pengumpul, Salin alamat, dan Token admin dihapus. Hasil dari semua studio PRO masuk ke satu kartu **Semua hasil murid** yang bisa difilter per kegiatan (kuis, lembar kerja, materi) dan per kelas. Quiz Studio PRO tidak lagi punya pilihan Pakai pengumpul lain. Setiap kali tautan murid dibuat atau diperbarui, studio meminta pengumpul otomatis ke server (satu panggilan ringan), jadi bila pengumpul pernah dihapus, studio membuat yang baru sendiri. Pengumpul lama yang dibuat manual tetap tampil sebagai pengumpul lama dan bisa dihapus.
- **Jawaban terkunci setelah dikirim (PRO):** setelah murid selesai, halaman hanya menampilkan nilai dengan ekspresi (🏆 ≥90, 🎉 ≥75, 👍 ≥60, 💪 di bawahnya, 📝 bila menunggu guru) serta jumlah benar, salah, dan dinilai guru. Tombol Unduh JSON, CSV, Cetak, Salin, Bagikan, dan Kembali ke lembar tidak ada lagi di halaman murid PRO. Server menolak kiriman kedua dengan nama dan kelas yang sama untuk lembar atau materi yang sama, lalu mengembalikan nilai lama. Worksheet memeriksa nama di awal (`rutus-worksheet-check`), jadi murid yang sudah mengirim langsung melihat nilainya. Materi mengunci semua isian setelah terkirim. Quiz memakai batas percobaan yang sudah ada. Versi Free tidak berubah.
- **Tombol kembali di ruang kerja PRO:** pindah tab Akun, membuka aplikasi, berpindah dari tutorial ke studio, dan langkah checkout kini tercatat di riwayat peramban. Gestur geser kembali atau tombol kembali peramban membawa guru ke halaman sebelumnya (misalnya dari studio ke tutorial, dari checkout ke keranjang), bukan langsung ke beranda dasbor. Pengalihan otomatis saat masuk tetap tidak menambah riwayat.
- **Nilai PRO terhubung ke Hadir:**
  - **Daftar murid dari Hadir ke tautan murid.** Di kartu Tautan murid (kuis, lembar kerja, materi) ada pilihan *Daftar murid dari Hadir*. Centang kelas, lalu buat atau perbarui tautan. Murid memilih kelas dan namanya dari daftar, tidak mengetik. Hanya nama dan nomor absen yang ikut di halaman murid; NISN, kontak orang tua, dan catatan tidak ikut.
  - **Nilai masuk ke buku nilai Hadir.** Di Akun → Ruang pengumpulan, pilih satu kegiatan, lalu panel *Masukkan ke nilai Hadir* muncul: pilih kelas Hadir dan kolom (Formatif 1–15, STS, SAS). Nama dicocokkan otomatis dan bisa diubah per murid. Nilai yang sudah terisi tidak ditimpa kecuali guru mencentang *Timpa*, dengan konfirmasi.
  - **Mode otomatis.** Centang *Masukkan otomatis setiap ada nilai baru*. Nilai baru masuk saat guru membuka Ruang pengumpulan atau Hadir: hanya nama yang sama persis dan kolom yang masih kosong.
  - Sambungan kegiatan ke kelas disimpan di tabel D1 `edu_grade_links` (dibuat otomatis oleh Worker; berkas migrasi `migrations/0031_edu_nilai_hadir.sql`). Nilai ditulis langsung dari peramban guru ke tabel `grades` dengan sesi guru sendiri (RLS), jadi tidak ada kunci rahasia baru.
- **Hadir: langkah awal wajib.** Bila guru belum punya kelas, Hadir menampilkan *Langkah 1: buat kelas pertama*. Setelah kelas dibuat (atau bila kelas aktif belum punya murid), muncul *Langkah 2: isi data murid* dengan dua cara: ketik manual (satu nama per baris) atau tempel/unggah lewat parser. Tombol *Selesai, mulai pakai Hadir* baru aktif setelah ada murid.
- **Kuota kiriman ditegakkan sejak murid mulai:** kuis menghitung murid yang sedang mengerjakan (sesi `issued` yang belum kedaluwarsa) bersama kiriman bulan ini, jadi ratusan murid yang mulai serentak tidak bisa melewati kuota. Lembar kerja dan materi PRO memeriksa kuota saat murid menekan Mulai (`rutus-worksheet-check`, `rutus-materi-check` baru), sehingga murid tidak sempat mengerjakan lalu ditolak. Murid yang sudah mulai tetap bisa mengirim (toleransi 10% untuk lembar kerja dan materi). Kartu Tautan murid menampilkan sisa kuota kiriman bulan ini.
- **Slide materi PRO dinilai otomatis (Learning Media Studio dan Lesson Planner):** di slide Kirim Hasil, murid tidak lagi menekan Hitung nilai. Selama masih ada soal belum dijawab, tampil "Kamu sudah menjawab X dari Y soal" dan tombol *Ke soal yang belum dijawab*. Setelah semua soal dijawab, tombol *Kirim nilai* muncul. Setelah terkirim, tampil kartu hasil dengan ekspresi, nilai, jumlah benar, dan jumlah uraian yang dinilai guru. Isian nama/kelas ganda, ringkasan teks, dan Salin ringkasan disembunyikan di PRO.
- **Perbaikan:** jawaban uraian dan refleksi dari slide materi dikirim sebagai teks, sedangkan Worker hanya menerima daftar, sehingga jawaban itu tidak tersimpan. Worker kini menerima keduanya.
- **Lesson Planner PRO tanpa jalur Manual: AI prompt:** langkah Materi hanya menampilkan tombol *Buka editor slide* dan cara membagikan ke murid. Jalur prompt AI tetap ada di versi Free.
- **Lesson Planner PRO tanpa kartu HTML materi:** kartu gelap *HTML materi — Unit N* di langkah Materi disembunyikan untuk PRO, jadi tombol *Buka editor slide* langsung tampil di bawah ringkasan ATP. Versi Free tidak berubah.
- **PRO Gratis langsung aktif untuk email sekolah:** migrasi database cloud `supabase/migrations/20261230000000_edu_setuju_sekolah.sql` memasang trigger pada akun baru. Akun dengan email berakhiran `.sch.id` yang sudah terverifikasi (daftar lewat Google, atau email konfirmasi sudah diklik) langsung tercatat *disetujui* di `edu.trial_reviews` dengan pelaku `otomatis`, dan tercatat di `edu.audit`. Gmail dan email lain tetap menunggu persetujuan admin. Akun yang pernah ditolak tetap ditolak. Migrasi juga menyetujui akun sch.id terverifikasi yang sudah ada, dan aman dijalankan ulang. Jalankan di SQL Editor database cloud.
- **Daftar lewat Google di atas formulir:** di halaman daftar, tombol Google tampil paling atas. Pendaftaran Google tidak mengirim email konfirmasi, jadi menghemat batas kirim email. Pengaturan dasbor yang dianjurkan (bukan kode): pasang SMTP sendiri di database cloud dan naikkan batas email di Auth → Rate Limits.
- **Pembatas mulai kuis per pengumpul:** binding baru `RATE_LIMITER_COLLECT_ALL` (3.000 mulai per menit per pengumpul, tanpa IP) di `wrangler.jsonc`. Ini menahan banjir permintaan dari banyak IP. Jumlah sesi menggantung sudah dibatasi oleh kuota (sesi `issued` dihitung sejak murid mulai), jadi tidak perlu batas tambahan.
- **Kapasitas D1 di panel admin:** Biaya operasional menampilkan KPI *Kapasitas D1* (cadangan + jawaban murid terhadap batas 10 GB per database). Di atas 60% kartu berwarna merah.
- **Masa simpan jawaban bisa diatur:** variabel Worker opsional `ATTEMPT_RETENTION_DAYS` (30–180, bawaan 180). Isi lebih kecil untuk menghemat D1. Nilainya tidak bisa melebihi 180 karena kebijakan privasi menjanjikan penghapusan setelah 180 hari. Minta guru mengunduh CSV dari Ruang pengumpulan sebelum menurunkannya.
- **Gambar PRO diunggah ke R2, tanpa tautan gambar:** di ruang kerja PRO, semua kolom tautan gambar (Google Drive atau https) diganti tombol unggah. Gambar dikompres di peramban guru lalu dikirim ke `POST /api/edu/files` dan disimpan di R2 (`/media/edu/...`). Tautan hanya tersisa untuk video, yang otomatis tersemat.
  - Kompresi (`EDU_CLOUD.image` di `web/public/edu-cloud.js`): WebP, sisi terpanjang 1280 px. Kualitas turun bertahap 0,62 → 0,36, lalu ukuran 1024 dan 800 px, sampai berkas ≤ 90 KB. Bila peramban tidak bisa membuat WebP (Safari lama), dipakai JPEG berlatar putih. Data lokasi (EXIF) ikut terbuang. Uji: PNG 4000×3000 berisi detail padat 5,1 MB menjadi WebP 85 KB (JPEG 92 KB) dan teks tetap terbaca.
  - Lesson Planner dan Learning Media Studio: logo Identitas sekolah, logo sampul, gambar slide, foto di editor tulisan slide, gambar soal latihan, HTML lampiran, dan foto/media lampiran RPP. Logo unggahan PRO kini ikut tampil di slide materi.
  - Quiz Studio (gambar soal), Worksheet Studio (blok Gambar), Assessment Studio (foto soal dan logo kop). Assessment Studio kini menerima foto dari cloud (`edu.rutusdev.com/media/edu/...`), selain foto lama berupa data URL.
  - Versi Free tidak berubah: gambar tetap disimpan di peramban, dan tautan Drive tetap tersedia.
  - Beban server: tiap unggahan = 1 permintaan, 1 tulis R2, 2 query D1. Ini dibatasi `RATE_LIMITER_UPLOAD` (20 per menit per guru) dan kuota penyimpanan paket (PRO Gratis 20 MB ≈ 230 gambar). Gambar disajikan dengan cache `immutable` 1 tahun. Cadangan cloud jadi lebih kecil karena tidak lagi memuat data URL gambar.
- **Istilah "peserta didik" menjadi "murid"** di semua teks yang tampil (profil konteks Lesson Planner, prompt AI Worksheet Studio, LKPD). Nama properti data (`kesiapanPesertaDidik`, `refleksiPesertaDidik`) dan pengenal judul kolom Excel lama sengaja tidak diubah, agar data dan berkas lama tetap terbaca.
- **Cache hak akses saat admin mengubah paket:** `plan_update` kini langsung menghapus cache hak akses (`edu_ent`) semua akun yang memakai paket itu, jadi perubahan batas tidak menunggu 10 menit.
- **Tautan murid lama ikut versi terbaru:** isi halaman `/s/...` disalin saat tautan dibuat, jadi tautan yang dibuat sebelum fitur baru masih memakai versi lama. Sekarang setiap kali guru membuka kartu Tautan murid, studio membandingkan sidik isi terbaru dengan yang terakhir diunggah; bila berbeda, tautan diperbarui otomatis (alamat dan QR tetap). Bila sama, tidak ada unggahan. Halaman murid PRO juga tidak menampilkan tombol Donasi.
- **Mode fokus murid di Worksheet:** saat murid menekan Mulai, lembar masuk layar penuh. Bila murid membuka aplikasi atau tab lain, atau keluar dari layar penuh, lembar tertutup peringatan sampai murid kembali, dan jumlahnya tercatat ("Keluar halaman") di laporan, rekap, PDF, Excel, dan CSV. Guru bisa mematikannya di Informasi lembar → Mode fokus murid. Catatan: peramban tidak mengizinkan halaman web benar-benar mengunci perangkat; yang bisa dilakukan adalah layar penuh, peringatan yang menutup lembar, dan pencatatan untuk guru. Quiz Studio sudah punya Pengawas ujian serupa.

Tidak ada migrasi baru. Beban server: rekap memanggil `GET /api/edu/collectors/:id/results?ref=` hanya saat tab dibuka atau tombol Muat ulang ditekan, dengan filter per lembar/kuis di D1 (indeks `collector, quiz_id` yang sudah ada). Satu kiriman materi = satu baris D1, dihitung dalam kuota kiriman.

## Langkah manual (berurutan)

1. **Database cloud (proyek SADIRA) → SQL Editor.** Tempel lalu Run:
   1. `supabase/migrations/20261218000000_hadir.sql`, bila belum dijalankan;
   2. `supabase/migrations/20261219000000_edu_pro.sql`;
   3. `supabase/migrations/20261220000000_edu_keranjang.sql` (keranjang, lisensi per aplikasi, akses sementara);
   4. `supabase/migrations/20261221000000_edu_lisensi_admin.sql` (harga lisensi Rp20.000, audit, penangguhan, aksi admin baru, metrik kursi). Aman dijalankan ulang.
   5. `supabase/migrations/20261222000000_edu_laporan.sql` (laporan pendapatan/retensi/churn dan cek integritas). Aman dijalankan ulang.
   6. `supabase/migrations/20261223000000_sadira_harga.sql` (harga SADIRA PRO Rp20.000 per sesi). Aman dijalankan ulang. Rollback: jalankan file yang sama dengan `select 50000`.
   7. `supabase/migrations/20261224000000_edu_perbaikan_harga.sql` (kelipatan Rp1.000, Hadir Rp25.000, periode 3 bulan, kuota ×4, akses sementara 7 hari, tagihan usang, `purge_check`). Aman dijalankan ulang.
   8. `supabase/migrations/20261225000000_edu_pro_gratis.sql` (PRO Gratis: hak akses, ledger kuota murid, batas aktivitas Hadir, `edu_me.trial`, fungsi admin). Aman dijalankan ulang.
   9. `supabase/migrations/20261226000000_edu_harga_persetujuan.sql` (batas PRO Gratis jalan tengah, persetujuan admin, PRO Guru dan PRO Sekolah 20, batas 200 murid paket berbayar). Aman dijalankan ulang.
   10. `supabase/migrations/20261227000000_edu_akses_pengguna.sql` (daftar semua pengguna untuk admin, sesi SADIRA PRO pertama gratis). Aman dijalankan ulang.
   11. `supabase/migrations/20261228000000_hadir_hak_tabel.sql` (hak akses tabel Hadir untuk guru yang masuk; perbaikan gagal tambah kelas). Aman dijalankan ulang.
   12. `supabase/migrations/20261229000000_edu_jenis_pelanggan.sql` (jenis pelanggan di panel admin: PRO Gratis, PRO Guru, PRO Sekolah, lisensi, akses admin). Aman dijalankan ulang.
2. **D1:** jalankan perintah berikut (menerapkan 0024 sampai 0030). SQL-nya ada di `docs/migrasi/0024_hadir.md` dan `docs/migrasi/0025_edu_pro_cloud.md`.
   ```
   npx wrangler d1 migrations apply rutusdev-edu --remote
   ```
3. **Authentication → URL Configuration → Redirect URLs.** Tambahkan `https://edu.rutusdev.com/akun/`. Hanya halaman ini yang punya formulir masuk.
4. Deploy Worker seperti biasa (push ke main).
5. **Secret `ADMIN_EMAILS`:** pastikan sudah terpasang di Worker (Settings → Variables and Secrets, tipe Secret) sebelum deploy, agar `/admin` tidak terkunci.
6. **Workers AI:** tidak perlu langkah tambahan. Binding `AI` di `wrangler.jsonc` aktif saat deploy. Opsional: atur variabel `BOT_DAILY` (default 400) di Worker → Settings → Variables.
7. **Kendali biaya (sekali):** aktifkan notifikasi pemakaian di Cloudflare (Billing → Notifications) dan spend cap di billing database cloud.

Tidak ada secret baru. Worker memakai `SADIRA_DB_URL` dan `SADIRA_DB_SECRET` yang sudah ada. `wrangler.jsonc` menambah binding `RATE_LIMITER_COLLECT`, `RATE_LIMITER_BOT`, dan `AI`.

## Rollback

- D1: lihat `docs/migrasi/0025_edu_pro_cloud.md`.
- Database cloud:
  ```sql
  drop trigger if exists hadir_class_limit on public.classes;
  drop schema edu cascade;
  drop function if exists public.edu_checkout(jsonb, text);
  ```
  Lalu jalankan ulang definisi `teacher_payment_create` dari migrasi SADIRA bila ingin kode unik 1–999 lagi.

## Dampak beban server

- Database cloud:
  - dipanggil saat `/akun/` dibuka;
  - dipanggil saat tembolok hak akses habis (paling sering 1× per 10 menit per guru aktif);
  - dipanggil saat tagihan dibuat atau dikonfirmasi;
  - tidak ada realtime, polling, atau outbox.
- D1:
  - satu baris per cadangan (gzip);
  - satu baris per kiriman murid;
  - penghapusan berkala dibatasi per putaran.
- R2: berkas dengan cache immutable 1 tahun.
- Asisten:
  - Workers AI hanya saat cache jawaban meleset, maksimal 400 jawaban/hari, dalam kuota gratis 10.000 neuron/hari;
  - D1: satu upsert `edu_kv` per jawaban AI;
  - database cloud tidak dipanggil per pertanyaan; harga diambil dari cache katalog yang sama dengan `/akun/`.

- Pemeriksaan nama di awal lembar kerja PRO menambah satu permintaan ringan (satu baca indeks D1) setiap murid menekan Mulai. Kiriman ganda kini ditolak lebih awal, jadi tulisan D1 berkurang.

- Sinkron nilai otomatis berjalan di peramban guru paling sering sekali per 5 menit per perangkat: satu baca daftar sambungan, lalu untuk tiap kegiatan otomatis satu baca hasil, satu baca murid dan nilai kelas, dan satu tulis nilai yang berubah saja. Tidak ada beban saat murid mengirim.
- Daftar murid untuk tautan dibaca sekali saat tautan dibuat atau diperbarui, lalu disimpan di halaman murid. Murid tidak membaca database saat memilih nama.

- Mulai kuis PRO menambah satu hitung sesi aktif guru (indeks `created_at` 2 hari terakhir), hanya bila kiriman bulan ini belum penuh. Mulai lembar kerja/materi PRO memakai pemeriksaan yang sudah ada plus satu baca hak akses (cache) dan satu baca pemakaian. Kartu Tautan murid memanggil `GET /api/edu/me` sekali saat dibuka.

## Tambahan: evaluasi harga diperbarui

- `docs/EVALUASI-HARGA.md` ditulis ulang untuk paket aktif (lisensi Rp20.000, Hadir Rp25.000, PRO Guru Rp29.000 atau Rp249.000/tahun, PRO Sekolah 20 Rp249.000, SADIRA PRO Rp20.000/sesi, PRO Gratis), biaya variabel termasuk tautan murid, titik impas, dan risiko kapasitas D1 10 GB. Tidak ada perubahan kode.

## Kartu editor Game Studio seragam dengan editor slide

Kartu di `EditorView.tsx` dan `AdventureBuilder.tsx` memakai kelas `gs-kartu-biru` (biru langit 15% dengan garis biru, sama dengan `KARTU_BIRU` editor slide). Panel yang dibuka tetap putih agar isian terbaca. Tidak ada perubahan database.

## Rutusdev Kart Racing: fase 0 dan 1 (prototipe)

Modul baru `web/src/game-studio/games/kart-racing/` dengan Phaser 4.3.0 (dependensi baru, dikunci, dimuat lazy). Dibuka lewat `?kart=prototipe`. Quiz Racing tidak diubah. Detail dan daftar yang belum dibuat ada di `docs/KART-RACING.md`. Tes: `npm run test:kart`. Tidak ada migrasi D1 dan tidak ada beban server tambahan.

## Kart Racing lanjutan: ramp, shortcut, respawn, 3 rival AI, item, Knowledge Racing

Menambah ramp dan lompatan, jalur pintas tanah, respawn, tiga rival AI berkarakter, tabrakan antar kart, peringkat, empat item, dan mode Knowledge Racing yang memakai kontrak soal, XP, dan Recovery yang sudah ada. Detail di `docs/KART-RACING.md`. Tes: `npm run test:kart` (83 pengujian). Tidak ada dependensi baru, tidak ada migrasi D1, tidak ada perubahan Worker dan tidak ada beban server tambahan.

## Kart Racing masuk katalog dan turnamen kelas

Genre `kart-racing` terdaftar di katalog, editor, dan paket PRO, Game Solo, serta Game Class. Free tetap hanya Quiz Racing; PRO Terbatas tidak mendapat Kart Racing. Di ruang kelas, solo berbayar, dan tautan, game memaksa Knowledge Racing dan jawaban dinilai server. Server menambahkan bonus podium (60, 40, 20 poin) lewat kiriman `race`, minimal 70 detik sejak sesi mulai, sekali per sesi, dan skor maksimum bertambah 60. **Jalankan migrasi D1 `0041_game_studio_kart`** (`docs/migrasi/0041_game_studio_kart.md`) agar paket berbayar menerima genre ini. Tidak ada polling, cron, atau tabel baru. Detail ada di `docs/KART-RACING.md`.

## Efisiensi kelas live, batas 40 murid, dan jatah sesi kelas

- Batas ruang kelas 40 murid (`MAX_ROOM_PLAYERS`) dan jatah sesi kelas per bulan (PRO 4, Game Class 20) di `tier_limits.class_sessions_month`. Satu sesi dihitung saat guru menekan Mulai, atomik, dikembalikan bila ruang ditutup dengan kurang dari 2 murid. Paket sesi tambahan 10 sesi Rp10.000 (90 hari) lewat tabel `edu_game_class_credits` dan `POST /api/admin/game/credits`. Add-on kapasitas 30/50/100 dihapus dari tampilan dan data harga.
- Efisiensi (P0 dokumen): batas laju per token dan per kode ruang (binding `RATE_LIMITER_GAME_TOKEN` 2010 dan `RATE_LIMITER_GAME_ROOM` 2011 di `wrangler.jsonc`), cache `module_enabled` dan `tier_limits` 30 detik, heartbeat 120 detik dengan satu UPDATE, polling ruang tunggu 8 detik dan papan skor 10 detik dengan jeda tab tersembunyi, jitter, dan backoff, cache Cache API 3 detik untuk info ruang, gabung event bintang tiap 15 detik. Migrasi harga Supabase diperbaiki (baris `game_capacity_price_*` dihapus, bukan dimasukkan).
- **Migrasi D1 wajib sebelum rilis:** `0042_game_studio_jatah_kelas` dan `0043_game_studio_indeks_kinerja` (SQL dan cara mengembalikan di `docs/migrasi/`). **Binding rate limiter baru** harus ikut terdeploy (`wrangler.jsonc`).
- Dampak beban: heartbeat turun dari 4 pernyataan D1 menjadi 1 dan dari 180 menjadi paling banyak 45 per murid per 90 menit; polling berkurang; tidak ada cron atau polling baru. Perkiraan hitungan (belum diukur di bawah beban nyata) ada di `docs/GAME-STUDIO.md`.
- Belum dikerjakan: P1 dokumen (gabung SELECT dan cache konfigurasi di `progress`, pengaman penulisan bersamaan, beacon kunjungan `visit.js`).

## Sprite kart Kenney (CC0) untuk Kart Racing

Kart geometris diganti sprite 16 arah dari Kenney Car Kit (CC0): 3 model x 6 warna, sheet 4 x 4 WebP 96 px, total sekitar 378 KB (`web/public/assets/kart/`), dibuat oleh `scripts/render-kart-sprites.mjs` (Three.js lewat Playwright). Model sumber disalin ke `aset-sumber/kenney-car-kit/` (5,8 MB, tidak ikut bundel web). Manifes lisensi: `docs/LISENSI-ASET.md` dan `web/public/assets/lisensi-aset.json`; halaman Kredit `?kredit=1`. Tidak ada migrasi D1 dan tidak ada beban server baru (aset statis, dimuat saat balapan dimulai, sekitar 3 x 21 KB per balapan). `npm run test:aset` menjaga kebijakan lisensi dan anggaran ukuran.
