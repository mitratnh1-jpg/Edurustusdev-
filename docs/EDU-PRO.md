# Rutusdev Edu PRO

Paket berbayar untuk studio guru (Lesson Planner, Assessment Studio, Learning Media Studio, Quiz Studio, Worksheet Studio) dan Hadir. Semua dikelola dari satu halaman: **`/akun/`**.

## Satu pintu: `/akun/`

- **Belum masuk:** `/akun/` menampilkan penjelasan **PRO Gratis** di atas formulir masuk/daftar (Google atau email + Turnstile), daftar harga paket berbayar yang hanya bisa dilihat (tanpa keranjang), dan daftar versi Free. Pesanan dan checkout hanya setelah masuk, di dasbor guru.
- **Hanya di sini ada formulir masuk.** Hadir, SADIRA PRO, dan tombol Cloud studio tidak punya layar masuk sendiri. Mereka mengarahkan ke `/akun/?next=<layanan>&pilih=<paket>` dan memakai sesi bersama (`localStorage` `sb-<ref>-auth-token`, satu domain).
- **Setelah masuk:**
  - Bila `pilih` adalah paket berbayar dan guru belum punya paket aktif, guru tetap di Paket & tagihan dengan kartu paket itu disorot. Ada spanduk "kembali ke <layanan>"; setelah paket aktif, guru diarahkan otomatis.
  - Bila tidak, guru langsung kembali ke `next`.
  - `next` hanya boleh salah satu jalur layanan yang dikenal (allowlist di `web/src/akun/lib.ts`). Tujuan lain diabaikan.
  - `next`/`pilih` disimpan di `sessionStorage`, jadi tetap ada setelah kembali dari Google.
- **Semua tagihan di satu halaman:** paket Edu PRO dan kuota SADIRA PRO (`teacher_billing`, `teacher_payment_create/submit/cancel`). Bagian SADIRA hanya memanggil database bila `edu_me().sadira.status = 'active'`.
- **Katalog publik:** `GET /api/edu/plans` mengambil `server_edu('plans')` lalu disimpan di cache Cloudflare 1 jam. Pengunjung anonim tidak menyentuh database.
- **Versi gratis tetap berdiri sendiri** tanpa akun: kelima studio dan SADIRA MANDIRI. Halaman PRO (`/akun/`, SADIRA PRO, Hadir) tidak menampilkan tombol donasi.

## Perpindahan kartu Masuk dan Daftar

Berlaku di layar sampai 720 px, di web dan di aplikasi Android (`luncur()` di `web/src/akun/Login.tsx`, gaya `au-geser` di `web/src/akun/index.css`).

- Panel biru meluncur dari atas ke bawah saat membuka Daftar, dan dari bawah ke atas saat kembali ke Masuk. Lamanya 1,4 detik, diatur di `LUNCUR` (Login.tsx) dan `animation-duration` untuk `au-kartu` (index.css). Kedua angka harus sama.
- Panel bekerja seperti tirai: isian lama terlihat di sisi yang belum dilewati, isian baru di sisi yang sudah dilewati. Batasnya selalu tepat di tengah panel, jadi tidak pernah terlihat.
- Tulisan di panel berganti bergiliran, bukan bertumpuk.
- "Lupa kata sandi" tidak memindahkan panel, jadi isiannya memudar bergantian.
- Memakai View Transitions bawaan peramban, tanpa pustaka tambahan. Peramban yang belum mendukung memakai geseran 820 ms yang lama.
- Animasi dilepas setelah selesai. Bila tertinggal, ia ikut menempel pada perpindahan berikutnya.
- Bila perangkat memilih gerak minimal, kartu berganti tanpa animasi.
- Layar lebih lebar dari 720 px tetap bergeser kiri kanan seperti semula.
- Uji: `tests/e2e-app-nav.mjs`, baris berawalan "app HP" dan "web HP".

## Tiga tingkat: Free → PRO Gratis → PRO Berbayar

| Tingkat | Untuk siapa | Batas |
| --- | --- | --- |
| Free | Tanpa akun, aplikasi mandiri | Data di perangkat; tidak ada ruang kerja akun |
| PRO Gratis | Akun guru yang belum pernah berlangganan dan sudah aktif (email sekolah, isian sekolah, atau persetujuan admin) | Kuota 30 murid untuk seluruh akun (kumulatif, sekali per akun), 1 kelas Hadir, per bulan kalender WIB: 24 sesi presensi, 10 jurnal, 30 catatan kas, 60 kiriman murid; 2 cadangan cloud, 20 MB berkas |
| PRO Berbayar | Paket di `edu.plans` | Sesuai paket dan periode langganan |

- **Hak akses:** `edu.entitlement` (migrasi `20261225000000_edu_pro_gratis.sql`) memberi `plan = 'trial'`, `trial = true`, fitur `studio` + `hadir`, bila akun tidak ditangguhkan, tidak punya langganan/akses sementara yang hidup, dan **belum pernah** punya langganan (`edu.last_end` kosong). Pernah membayar lalu berakhir tidak kembali ke PRO Gratis (masa tenggang lalu retensi berlaku seperti biasa).
- **Penegakan di backend, bukan di tampilan:**
  - Kuota murid (satu ledger per akun untuk seluruh ekosistem): `edu.student_quota(user_id, used)` dan log `edu.student_quota_log(user_id, app, delta, at)`. Setiap aplikasi yang menyimpan murid wajib memanggil `edu.student_quota_take(uid, n, app)` dari trigger database (advisory lock per akun, ledger diisi awal dari jumlah murid yang sudah ada). Saat ini hanya Hadir yang menyimpan murid di cloud: trigger `hadir_student_limit` di `public.students`. Quiz dan Worksheet memakai nama bebas, jadi kirimannya tidak mengurangi kuota murid. Menghapus murid tidak mengembalikan kuota. Impor massal yang melewati sisa kuota ditolak utuh. Mengubah dan upsert murid lama tetap boleh. Ledger tidak bisa ditulis guru (RLS + revoke).
  - Aktivitas Hadir: trigger `hadir_trial_volume` membatasi kelas (total, `trial_cap_classes`) serta sesi presensi, jurnal, dan catatan kas per bulan (`trial_month_*`, dihitung dari `created_at` sejak awal bulan WIB, `edu.month_start()`). Catatan presensi dan nilai sudah terbatas oleh jumlah sesi × murid.
  - Kiriman murid: kuota bulanan terpisah (`submissions_month` = `trial_submissions`, bawaan 60), diisi ulang awal bulan, toleransi 10% untuk lembar kerja seperti paket berbayar. Worker juga menulis penghitung total `edu_usage(month = 'all')` untuk pemantauan admin saja. Menghapus pengumpul tidak mengembalikan jatah bulan itu.
  - Cadangan dan berkas: batas `docs_limit`/`storage_mb` biasa, dengan pesan ajakan paket berbayar.
- **Saat kuota habis:** hanya penambahan data yang dikunci. Data lama tetap bisa dibuka, diubah, dan diekspor.
- **Dasbor guru:** panel **Kuota dan pemakaian** (`web/src/akun/Kuota.tsx`) di atas tab, berisi terpakai, sisa, dan status (Tersedia, Hampir penuh, Terkunci). `edu_me()` mengembalikan `hadir_students` dan objek `trial` (`students_used`, `students_cap`, pemakaian kelas/sesi/jurnal/kas bulan ini, dan `caps`), `null` di luar PRO Gratis. Harga, durasi, dan checkout ada di tab Paket & tagihan.
- **Admin** (`/admin` → Edu PRO → Paket dan kuota → **Batas PRO Gratis**, `GET/POST /api/admin/edu/trial`, fungsi `public.server_edu_trial`): statistik (akun tanpa langganan, kuota penuh, total murid, konversi), ubah batas (`edu.meta` `trial_*`, alasan wajib, tercatat di `edu.audit`, tembolok hak akses dihapus), dan di detail pelanggan: pemakaian murid dan aktivitas Hadir (bulan ini dan total), log kuota murid, serta tombol kembalikan kuota murid (alasan wajib, tercatat). Kiriman bulanan tidak dipulihkan manual karena terisi ulang tiap bulan. `trial_on = 0` mematikan PRO Gratis untuk akun baru maupun lama.
- **Retensi:** akun PRO Gratis berstatus aktif, jadi datanya tidak ikut dihapus cron retensi. Ukurannya kecil karena batas di atas. Egress per akun tidak terukur dari aplikasi; pantau di dasbor penyedia.
- **Persetujuan admin** (migrasi `20261226000000_edu_harga_persetujuan.sql`, `edu.meta.trial_approval = 1`): akun baru berstatus `trial_pending` (hak akses `none`) sampai admin menekan **Setujui** di `/admin` → Edu PRO → Perlu tindakan → Pendaftar baru. **Tolak** wajib alasan; akun yang ditolak (`trial_rejected`) tetap bisa membeli paket berbayar. Keputusan disimpan di `edu.trial_reviews` dan dicatat di `edu.audit` (`trial_approve`, `trial_reject`); tembolok hak akses akun itu langsung dihapus. Selama menunggu, trigger `hadir_trial_pending` dan `hadir_student_limit` menolak data Hadir baru. Akun yang sudah memakai PRO Gratis sebelum migrasi (punya ledger kuota atau kelas) otomatis disetujui. Matikan kewajiban ini dengan `trial_approval = 0`.
- **Persetujuan otomatis email sekolah** (migrasi `20261230000000_edu_setuju_sekolah.sql`): trigger `edu_setuju_sekolah` pada `auth.users` (insert, atau update `email`/`email_confirmed_at`) menulis `approved` dengan pelaku `otomatis` bila email terverifikasi berakhiran `.sch.id`, dan sejak migrasi `20270114000000_edu_email_tunggal.sql` juga `belajar.id` beserta semua subdomainnya (`guru.sma.belajar.id`, dan seterusnya). `on conflict do nothing`, jadi penolakan admin tidak tertimpa. Daftar "Menunggu persetujuan" otomatis tidak memuat akun itu karena sudah punya baris di `edu.trial_reviews`.
- **Isian sekolah untuk email lain** (migrasi `20270115000000_edu_asal_sekolah.sql`): akun terverifikasi selain sch.id dan belajar.id diminta mengisi nama sekolah tempat mengajar di Beranda akun setelah masuk. RPC `edu_isi_sekolah` menyimpannya di `edu.asal_sekolah`, lalu menulis `approved` dengan pelaku `otomatis`.
  - Pengaturan di `/admin` → Edu PRO → Paket dan kuota → Batas PRO Gratis: `trial_school_auto` (1 = aktif otomatis, 0 = tunggu admin) dan `trial_school_day` (jatah aktif otomatis per hari WIB, bawaan 50). Di atas jatah itu, pendaftar masuk antrean admin.
  - Selama otomatis menyala, antrean hanya memuat yang sudah mengisi sekolah tetapi belum aktif. Yang belum mengisi tampil sebagai **Belum mengisi sekolah** dan tidak menambah angka tindakan.
  - Akun yang ditolak, ditangguhkan, atau pernah berlangganan tidak bisa aktif lewat isian ini. Nama sekolah adalah pernyataan guru, tidak dicocokkan dengan data resmi.
  - Beban: satu baris per akun dan satu panggilan saat mengisi. Tidak ada pekerjaan berkala.
  - Pembatalan: ubah `trial_school_auto` menjadi 0. Persetujuan kembali manual dan data tidak berubah.
  - Uji: `supabase/tests/edu_asal_sekolah.sql`.
- **Satu email satu akun** (migrasi `20270114000000_edu_email_tunggal.sql`): trigger `edu_email_tunggal` pada `auth.users` mencatat sidik SHA-256 email terverifikasi di `edu.email_pemilik` (kunci utama, jadi dua pendaftaran bersamaan pun hanya satu yang masuk).
  - Yang dianggap sama: huruf besar kecil, `+tag`, titik di Gmail, dan `googlemail.com`. Aturannya `edu.email_sidik`, sama dengan blokir email.
  - Ditolak saat email diverifikasi, bukan saat formulir dikirim. Jadi orang lain tidak bisa memesan email Anda lewat alias, dan formulir daftar tidak membocorkan email siapa yang sudah terdaftar. Pendaftaran Google ditolak seketika karena emailnya sudah terverifikasi.
  - Email lama tetap milik akun itu walaupun akunnya berganti email, supaya satu email sekolah tidak dipakai membuka banyak akun. Melepasnya: `delete from edu.email_pemilik where sidik = edu.email_sidik('<email>');`. Akun yang dihapus otomatis melepas emailnya.
  - **Menunggu persetujuan** hanya memuat email yang sudah diverifikasi. Sisanya dihitung di **Belum verifikasi email**.
  - Pembatalan: `drop trigger edu_email_tunggal on auth.users;`. Data akun tidak berubah.
  - Uji: `supabase/tests/edu_email_tunggal.sql`.
- **Batasan yang disadari:** satu inbox hanya bisa punya satu akun, tetapi satu orang tetap bisa memakai dua email yang berbeda. Untuk email selain sch.id dan belajar.id, itu bergantung pada penilaian admin. Batas per akun tetap menekan biaya per akun; pantau "Menunggu persetujuan" dan "Akun tanpa langganan" di panel admin. Pengaman biaya di tingkat penyedia (notifikasi tagihan Cloudflare, spend cap database cloud) tetap wajib, lihat Kendali biaya.

## Ruang kerja terintegrasi (PRO Gratis dan paket berbayar)

- **Akun dengan hak akses aktif** (`entitlement.status = 'active'`: PRO Gratis, paket berbayar, atau akses sementara) mendapat tab **Beranda** (dahulu Ruang kerja) di `/akun/`. Akun tanpa hak akses (ditangguhkan atau setelah retensi) hanya melihat Paket & tagihan, Keranjang, dan daftar aplikasi Free.
- `/akun/#app/<slug>` membuka aplikasi dalam iframe layar penuh dengan bilah "← Beranda". Aplikasi hanya terbuka bila paketnya mencakup aplikasi itu (`canOpen` di `web/src/akun/lib.ts`); aplikasi lain tampil **Terkunci** dengan tombol "Tambah ke keranjang".
- Iframe hanya pembungkus tampilan. Nilai berbayar (cadangan cloud, berkas, pengumpul hasil, Hadir tanpa batas kelas) tetap diperiksa di server per aplikasi (`canApp`, `canCollect`, `anyStudio` di `worker/edu.ts`, trigger `hadir_class_limit`). Pembeli ketengan Lesson Planner mendapat HTTP 402 bila menyimpan cadangan Quiz Studio.
- `web/public/edu-ruang.js` (dimuat di ketujuh aplikasi):
  - di dalam iframe akun: menandai `html.edu-ruang`, menyembunyikan tautan donasi, dan membuka tautan ke luar aplikasi di jendela atas (aplikasi lain → `/akun/#app/<slug>`);
  - di tingkat atas: bila petunjuk `localStorage edu.ruang` (ditulis `/akun/` hanya untuk akun berbayar, berlaku 30 hari) memuat aplikasi ini dan sesi ada, membuka `/akun/#app/<slug>`. Guru berbayar tidak dikembalikan ke halaman gratis. Tambahkan `?mandiri` untuk tetap membuka versi mandiri.
- Bilah atas ruang kerja (kecuali Hadir dan SADIRA) memuat tombol **Template** (`#pustaka/template`, bagian Template di Pustaka) dan **Karya** (`#pustaka/saya`, bagian Karya saya). `Pustaka.tsx` membaca bagian dari rute. Di bawah 560 px tombol bilah turun ke baris kedua agar tidak meluap di 320 px.
- Form di ruang kerja mulai kosong. Game Studio tidak mengisi game contoh (`demo-*`) dan menyembunyikan game contoh yang tersimpan dari jalur Free; saat menyimpan, game contoh itu dikembalikan ke penyimpanan agar jalur Free tetap utuh (`storage.ts`). Assessment Studio mulai tanpa Data Master dan Data Soal contoh; contoh lama yang belum diubah dikosongkan, dan tombol reset menjadi **Kosongkan semua data**. Jalur Free tetap memuat contoh seperti sebelumnya.
- Footer Game Studio di ruang kerja memakai susunan yang sama dengan studio lain: logo Rutusdev Edu, `developed by @hndx07`, teks `edu-pro`, serta teks `edu-free` dan tombol donasi yang hanya tampil di Free.
- Header: aplikasi hanya boleh dibingkai oleh domain sendiri (`frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`); `/akun/` sendiri tidak boleh dibingkai (`frame-ancestors 'none'`).

## Pembedaan paket PRO dan paket Free

- **Game Studio** punya tiga jalur yang dibedakan di server: Paket Free (tanpa akun, semua game 2D, unduh HTML), Paket PRO (PRO Terbatas untuk PRO Gratis: 4 game 2D berkuota; Paket PRO berbayar: semua game dan Main Bersama Ekspedisi Nusantara), dan Paket Khusus Game (`gamesolo`, `gameclass`, belum dijual). Rincian di `docs/GAME-STUDIO.md`.
- Istilah tetap di semua tools: **Paket PRO** (terintegrasi di Akun Rutusdev Edu, termasuk **PRO Gratis** berkuota) dan **Paket Free** (aplikasi mandiri). Selain nama "PRO Gratis", kata "gratis" tidak dipakai di halaman PRO. Di katalog dan kartu paket dipakai "Paket PRO Terintegrasi" dan "Lisensi PRO per Aplikasi".
- Versi Free di tingkat atas menampilkan bilah `FREE` dari `edu-ruang.js` (tidak tampil di tautan murid yang memakai hash/query, dan tidak dicetak).
- Di ruang kerja akun, teks berkelas `edu-free` dan tombol donasi (`data-donasi`, tautan `/donasi/`) disembunyikan; teks berkelas `edu-pro` hanya tampil di sana. Bilah atas ruang kerja memberi label `PRO`.
- Aturan sembunyi `edu-free` / `edu-pro` dan gaya ajakan PRO ada di `web/public/edu-head.css` (CSP `style-src 'self'` memblokir `<style>` sisipan). `edu-ruang.js` menautkan `edu-head.css` bila halaman belum memuatnya (SADIRA).
- Footer seragam jalur Free: `edu-ruang.js` menyembunyikan footer halaman lama (`.edu-ft-old`, bukan footer pratinjau murid) dan menyisipkan `footer.edu-ft` tepat setelahnya: logo Rutusdev Edu, deskripsi versi Free mandiri + kebijakan privasi, tombol biru ♥ **Free to donate** (`/donasi/`, tab baru), `</> developed by @hndx07` dengan ikon kode biru, lalu baris "Ingin lebih mudah dan praktis? Beli paket PRO!" dengan tombol **Akses PRO** ke `/akun/?next=<aplikasi>&pilih=<paket>`. Berlaku di lima studio dan portal SADIRA (MANDIRI); tidak di Hadir, SADIRA PRO, maupun ruang kerja akun (footer PRO lama tetap). Learning Media Studio yang tak punya footer mendapat footer ini di akhir halaman. Jarak bawah footer lama (>24 px, untuk navigasi bawah ponsel) disalin. Tidak dicetak.
- Turnstile di `/akun/`: bila wadah lebih sempit dari 300 px (layar 320 px), widget memakai ukuran `compact` agar tidak terpotong.
- Tombol Google di `/akun/` (`web/src/akun/Google.tsx`): bingkai dari Google 20 px lebih lebar dari tombolnya dan digeser margin -10 px, jadi `.au-gis iframe` tidak boleh diberi `max-width: 100%` (tepi kanan terpotong). Tombol digambar ulang bila lebar wadah berubah, misalnya saat tablet diputar. Dijaga `tests/e2e-akun-paket.mjs`.
- SADIRA tidak menampilkan harga di deskripsi: portal, tutorial, katalog (migrasi D1 0026), dan halaman Akun hanya menawarkan paket PRO dan paket Free. Nominal baru terlihat di tagihan kuota.

## Header seragam (`web/public/edu-head.css`)

- Semua tools memakai pola header SADIRA: logo Rutusdev Edu, garis pemisah, nama aplikasi dengan subjudul mono, lalu tombol aksi di kanan. Gaya warna dan tombol mengikuti Lesson Planner.
- Kelas: `eh-top`, `eh-nav`, `eh-brand` (`eh-logo` + `eh-mark` untuk layar ≤380 px), `eh-app`, `eh-sp`, `eh-acts`, `eh-btn` (`eh-pri`), `eh-pill`, `eh-tier`. Bantu: `eh-txt` (teks tombol disembunyikan ≤640 px), `eh-hide-sm`, `eh-hide-xs`.
- Versi Free menampilkan label `FREE` (`eh-tier eh-free`) yang menaut ke paket PRO di Akun.
- Di ruang kerja PRO, header Akun memuat nama aplikasi, label PRO, tombol Cloud, dan tombol kembali. Header aplikasi di dalam iframe hanya menampilkan aksi aplikasi, atau disembunyikan bila tidak ada aksi.

## Lisensi PRO per Aplikasi, keranjang, dan checkout

- Istilah untuk pelanggan: **Paket PRO Terintegrasi** (beberapa aplikasi, satu ruang kerja), **Lisensi PRO per Aplikasi** (label kartu: "Lisensi satu aplikasi"), **kursi pengguna** (bukan "seat"), **hak akses** (bukan "entitlement"). Istilah "ketengan" tidak dipakai lagi.
- Lisensi studio Rp20.000/bulan: `lesson`, `quiz`, `worksheet`, `assess`, `media`. Lisensi Hadir mandiri Rp25.000/bulan (`hadir`, diubah dari Rp50.000 oleh `20261224000000_edu_perbaikan_harga.sql`). Semuanya `edu.plans.kind = 'app'`; migrasi `20261221000000_edu_lisensi_admin.sql` mengubah 50.000 → 20.000 untuk kelima studio dan mencatatnya di `edu.price_log`.
- Semua paket dibeli 3 bulan (×3, `quarter`), 6 bulan (×6), atau 12 bulan (×10). Periode 1 bulan tidak dijual lagi karena setiap tagihan butuh verifikasi transfer manual; tagihan lama 1 bulan tetap sah.
- Semua harga wajib kelipatan Rp1.000 (constraint `plans_price_1000`, validasi `plan_update` di database dan Worker). Kode unik Edu 500–999 dan SADIRA 1–499 hanya terpisah bila harga dasar kelipatan 1.000.
- Kuota kiriman murid: 1.200/bulan (PRO Studio, lisensi Quiz Studio dan Worksheet Studio) dan 2.400/bulan (Complete dan Sekolah). Kuota antarpaket diambil nilai terbesar, tidak dijumlah.
- Keranjang menampilkan saran **Hemat** bila dua lisensi aplikasi atau lebih tercakup satu paket terintegrasi yang lebih murah (atau paling mahal Rp10.000/bulan lebih mahal), dengan tombol ganti (`saving` di `web/src/akun/lib.ts`).
- Keranjang disimpan di `localStorage edu.cart` (maks. 10 paket), bisa diisi sebelum masuk. Paket PRO Terintegrasi otomatis menghapus lisensi aplikasi yang sudah tercakup; satu checkout hanya boleh satu paket sekolah.
- Checkout memanggil `edu_checkout(p_items, p_idempotency_key)`: satu tagihan, satu nominal transfer, banyak `edu.order_items`. Konfirmasi admin membuat satu langganan per item.
- **Akses sementara:** begitu guru menekan **Saya sudah transfer**, aplikasi di tagihan itu langsung terbuka selama 7 hari dari pengajuan tertua yang masih menunggu, dengan batas rendah: 5 cadangan, 100 MB, 100 kiriman murid per bulan. Tagihan berstatus submitted yang tidak diverifikasi 14 hari otomatis kedaluwarsa (kode unik dan jatah 3 tagihan dibebaskan) dan muncul di **Tagihan usang** di admin; admin tetap bisa mengonfirmasinya bila mutasi ada. Tagihan submitted lebih dari 3 hari ditandai Usang. Tidak berlaku bila dalam 60 hari terakhir ada tagihan yang ditolak. Tagihan yang sudah diajukan tidak bisa dibatalkan. Penolakan admin langsung mencabut akses (tembolok Worker dihapus untuk pengguna terkait).
- **Akses sementara hanya sekali sampai ada pembayaran yang disetujui**, sejak migrasi `20270108000000_edu_akses_sementara_sekali.sql`. Bila tagihan yang sudah diajukan berakhir tanpa disetujui (kedaluwarsa, ditolak, atau dibatalkan), tagihan berikutnya baru membuka aplikasi setelah admin memverifikasi mutasi. Satu pembayaran yang disetujui mengembalikan hak itu. `edu_me()` mengirim `sementara_habis` untuk teks di keranjang dan tagihan; panel admin menampilkan jumlah laporan transfer lama yang tidak disetujui (`klaim_lama`). Uji: `supabase/tests/edu_akses_sementara_sekali.sql`.
- **Batas bulanan Hadir PRO Gratis dihitung dari waktu server.** Kolom `created_at` sesi presensi, jurnal, dan catatan kas diisi database, bukan kiriman aplikasi (migrasi yang sama).
- **Kiriman murid dengan nama sama** tidak ditolak, tetapi ditandai untuk dicek guru. Lihat `docs/DRAF-JAWABAN-MURID.md`.

## Arsitektur singkat

| Bagian | Tempat | Alasan |
| --- | --- | --- |
| Akun guru | Database cloud proyek SADIRA (Auth) | Satu akun untuk Hadir, SADIRA PRO, dan Edu PRO. Sesi login dipakai bersama karena satu domain. |
| Paket, tagihan, kursi sekolah, hak akses | Database cloud, skema `edu` (`supabase/migrations/20261219000000_edu_pro.sql`) | Satu tempat dengan identitas, jadi tidak perlu antrean sinkron (outbox). Hadir langsung memeriksa hak akses lewat trigger. |
| Cadangan studio, pengumpul hasil, berkas | D1 `rutusdev-edu` (tabel `edu_*`, migrasi 0025) + R2 `edu/` | Data besar dan sering ditulis tetap di Cloudflare, dekat Worker, murah, dan tidak membebani database cloud. |
| Verifikasi pembayaran | `/admin` → **Edu PRO** (Cloudflare Access) | Sama dengan SADIRA PRO; admin tidak perlu login kedua. |

**Perbedaan dari PDF rancangan.** PDF mengusulkan Better Auth di D1 dan sinkron hak akses lewat outbox. Itu tidak dipakai:
- Better Auth butuh layanan email sendiri. Akun SADIRA sudah punya email, Google, dan Turnstile.
- Outbox menambah antrean dan cron. Hak akses kini dibaca langsung dari sumbernya dan ditembolok 10 menit di D1.

## Paket

Dijual sejak migrasi `20261226000000_edu_harga_persetujuan.sql`:

| Kode | Nama | Bulanan | 3 bulan | 6 bulan | 12 bulan | Guru | Cadangan | Penyimpanan | Kiriman murid/bulan | Hadir |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `guru` | PRO Guru | Rp29.000 | Rp87.000 | Rp174.000 | Rp348.000, pembayaran tahunan pertama Rp319.000 | 1 | 20 | 1 GB | 1.200 | Kelas tanpa batas, maks. 200 murid terdaftar |
| `school20` | PRO Sekolah 20 | Rp249.000 | Rp747.000 | Rp1.494.000 | Rp2.988.000, pembayaran tahunan pertama Rp2.739.000 | 20 | 20/guru | 1 GB/guru | 1.200/guru | Kelas tanpa batas, maks. 200 murid terdaftar per guru |

- **Harga 12 bulan = 12 × harga bulanan**, sejak migrasi `20270106000000_edu_blokir_diskon_tahun.sql`. Kolom lama `edu.plans.year_price` tidak dibaca lagi, jadi mengubah harga bulanan otomatis mengubah harga tahunan.
- **Potongan pembayaran tahunan:** bawaan 1 × harga bulanan, **satu kali per akun**. Disimpan di `edu.meta` (`tahun_diskon_bulan` 0–6, `tahun_diskon_sekali` 0/1) dan diubah di `/admin` → Edu PRO → Paket dan kuota → **Produk dan harga** → **Potongan pembayaran 12 bulan**. Potongan dianggap terpakai bila akun punya tagihan tahunan berpotongan yang masih berjalan atau sudah lunas; tagihan yang ditolak, dibatalkan, atau kedaluwarsa mengembalikan haknya. Nilainya dicatat di `edu.order_items.discount`. `edu_checkout` memakai kunci per akun, sehingga dua checkout bersamaan tidak memakai potongan dua kali.
- `edu.plans_json()` mengembalikan `year_price` (12 ×), `year_first_price`, `year_discount_months`, dan `year_discount_once`. `edu_me` mengembalikan `year_discount_months` milik akun itu (0 bila sudah dipakai). Halaman Akun selalu memakai angka dari server, jadi tetap benar sebelum migrasi dipasang.
- `edu.plans.students_cap` (opsional) membatasi murid **terdaftar** di Hadir untuk paket berbayar (`edu.paid_students_cap`, dicek trigger `hadir_student_limit` dengan advisory lock). Berbeda dari PRO Gratis, murid yang dihapus membuka slot lagi. Bila salah satu paket aktif yang mencakup Hadir tidak punya batas (misalnya Lisensi PRO Hadir), murid tanpa batas.
- Paket lama `studio`, `complete`, `school10`, `school30` dinonaktifkan dari katalog (tercatat di `edu.price_log`). Langganan yang sudah berjalan tetap memakai batas paket lamanya sampai berakhir, tetapi tidak bisa dibeli atau diperpanjang lagi.

- Harga ada di tabel `edu.plans`. Ubah lewat `/admin` → Edu PRO → Paket dan kuota → **Produk dan harga** (aksi `plan_update`: wajib alasan, memeriksa harga lama, mencatat sebelum/sesudah di `edu.price_log` dan `edu.audit`, menaikkan versi katalog `edu.meta`). Jangan ubah harga langsung dengan SQL kecuali darurat.
- Periode 3, 6, dan 12 bulan (12 × bulanan, dikurangi potongan pembayaran tahunan). Ada juga Lisensi PRO per Aplikasi, lihat di atas.
- SADIRA PRO tetap terpisah: Rp20.000 per sesi antrean rapor (`sadira.price_per_use()`, diubah dari Rp50.000 oleh migrasi `20261223000000_sadira_harga.sql`; tagihan yang sudah dibuat tetap memakai harga lamanya).
- Tanpa paket aktif, Hadir memakai batas PRO Gratis (`edu.batas_gratis`). Paket aktif tanpa Hadir dan masa tenggang tetap maksimal 2 kelas. Kelas yang sudah ada tidak pernah dihapus.

## Pembayaran (transfer Bank Mandiri)

1. Guru mengisi keranjang lalu checkout di `/akun/`. Fungsi `edu_checkout` membuat tagihan `EDU-XXXXXX` dengan nominal `harga + kode unik 500–999`.
   - Kode unik SADIRA PRO kini 1–499, jadi nominal kedua produk tidak pernah bentrok.
   - Ada indeks unik pada nominal tagihan terbuka.
2. Guru transfer persis sebesar nominal, lalu menekan **Saya sudah transfer**.
3. Admin mencocokkan nominal mutasi di **Edu PRO**, lalu menekan **Konfirmasi**.
   - Masa aktif diperpanjang dari tanggal berakhir terakhir, di bawah advisory lock.
   - Tembolok hak akses guru terkait dihapus, jadi paket aktif seketika.

**Idempotensi:**
- `(user_id, idempotency_key)` unik: klik ganda mengembalikan tagihan yang sama.
- Konfirmasi ulang mengembalikan `replayed: true` tanpa menambah masa aktif.
- Konfirmasi memeriksa `expected_total`.
- Grant pilot memakai `grant_key` unik.

**Batas:**
- Maksimal 3 tagihan terbuka per guru.
- Tagihan `pending` kedaluwarsa setelah 72 jam.
- Laju pembuatan tagihan dibatasi lewat `sadira.hit_limit`.

**Teks syarat penggunaan:** `TERMS_WEB` dan `TERMS_APP` di `worker/public.ts`. Bila aturan tagihan (72 jam), akses sementara (7 hari), periode (3, 6, 12 bulan), masa tenggang (30 hari), penghapusan data (hari ke-120), atau pengembalian dana berubah, perbarui teks web dan tanggal "Diperbarui". Teks app tidak boleh menyebut harga atau cara bayar di luar Google Play.

## Sekolah dan kursi

- Paket sekolah membuat sekolah dan langsung memberi kursi pertama kepada pemiliknya.
- Pemilik mengundang guru lewat email (`edu_seat_invite`). Undangan diterima otomatis saat guru itu membuka `/akun/` dengan email yang sama.
- Sejak migrasi `20270109000000_edu_undangan_seragam.sql`, semua undangan disimpan dan dijawab dengan cara yang sama. Kursi baru terisi setelah guru yang diundang membuka `/akun/`. Undangan yang belum diterima tetap memakai satu kursi dan bisa dibatalkan pemilik.
- Bila paket di `edu_me()` berbeda dari catatan Worker, `/akun/` meminta Worker membaca ulang hak akses satu kali, jadi kursi baru langsung berlaku di studio.
- Data tiap guru tetap terpisah; pemilik sekolah tidak bisa membuka cadangan guru lain.
- Kapasitas mengikuti paket sekolah yang aktif.

## Hak akses (`edu.entitlement`)

- Hasilnya `status` (`active`/`grace`/`none`), `plan`, `features`, dan batas pemakaian. Bila ada beberapa langganan (pribadi dan kursi sekolah), yang dipilih adalah paket terbaik.
- **Masa tenggang 30 hari** setelah paket berakhir: data bisa dibuka, dipulihkan, dan diunduh, tetapi tidak bisa menyimpan baru (HTTP 402 dengan pesan jelas).
- Worker menembolok hasil di `edu_ent` selama 10 menit.
  - Bila database cloud tidak terjangkau, tembolok lama dipakai paling lama 60 menit. Setelah itu dianggap tidak aktif (fail closed).
  - Pengumpul hasil selalu memeriksa ulang saat murid mulai mengerjakan.

## API Worker (`worker/edu.ts`)

Semua rute guru memakai `Authorization: Bearer <token akun>`. Token diverifikasi lewat JWKS database cloud (ES256/RS256), dengan cadangan `/auth/v1/user` yang ditembolok 5 menit. Header `Origin` harus dari situs sendiri.

| Rute | Fungsi |
| --- | --- |
| `GET /api/edu/me` | Hak akses + pemakaian (`?fresh` untuk mengabaikan tembolok) |
| `GET /api/edu/docs[?app=]` | Daftar cadangan |
| `GET/PUT/DELETE /api/edu/docs/:app/:slot` | Cadangan gzip ≤ 1,5 MB; `X-Base-Version` untuk deteksi bentrok (409), `X-Force` untuk menimpa |
| `GET/POST /api/edu/files`, `DELETE /api/edu/files/:key` | Gambar ≤ 750 KB setelah dikompres, PDF dan MP3 ≤ 5 MB ke R2; disajikan di `/media/edu/<kunci>` (tautan acak, `private, max-age=86400`, `noindex`, `no-referrer`) |
| `GET/POST /api/edu/collectors` | Pengumpul hasil |
| `GET /api/edu/collectors/:id/results` | Hasil murid, per halaman (lihat "Hasil murid per halaman") |
| `POST /api/edu/collectors/:id/token`, `POST /api/edu/collectors/:id/active`, `DELETE /api/edu/collectors/:id` | Token admin baru, aktif/nonaktif, hapus |
| `POST /api/edu/q/:id` (publik) | Endpoint murid untuk kuis dan lembar kerja |
| `GET/POST /api/edu/pages`, `DELETE /api/edu/pages/:id` | Tautan murid: unggah HTML ≤ 5 MB (`Content-Type: text/html`, `X-App`, `X-Title`, `X-Page` untuk memperbarui), maks. 50 per guru, dihitung dalam kuota penyimpanan |
| `GET /s/:id` (publik) | Halaman murid dalam CSP `sandbox` tanpa `allow-same-origin`, edge cache 60 detik |

Admin (`/api/admin/edu/...`, Cloudflare Access, khusus peran admin): `summary`, `overview`, `payment_confirm`, `payment_reject`, `grant`.

## Pengumpul hasil (pengganti Apps Script)

- `/api/edu/q/:id` berbicara dengan protokol yang sama dengan `Code.gs` Quiz Studio: `ping`, `adminPing`, `registerQuiz`, `deactivateQuiz`, `start`, `submit`.
- Guru cukup menempel alamat pengumpul dan token admin di Quiz Studio mode Connected, tanpa memasang Apps Script.
- Kunci jawaban disimpan di `edu_quiz_cfg` dan tidak pernah dikirim ke murid. Penilaian di server memakai aturan yang sama dengan `Code.gs`.
- Worksheet Studio memakai format `rutus-worksheet-submit` ke alamat yang sama; kiriman ulang yang sama tidak dihitung dua kali.
- Kuota kiriman per bulan dihitung di `edu_usage`, dengan zona waktu WIB.
- Hasil bisa dilihat dan diunduh sebagai CSV di `/akun/#pengumpul`. CSV memakai BOM untuk Excel dan dilindungi dari injeksi rumus.

## Tombol Cloud (khusus paket PRO)

- Tidak ada tombol Cloud mengambang di versi Free. `web/public/edu-cloud.js` hanya aktif bila studio dibuka di ruang kerja akun (`window.EDU_RUANG` dari `edu-ruang.js`), lalu menyediakan `window.EDU_CLOUD.open()`.
- Tombol **☁ Cloud** ada di bilah atas ruang kerja (`Frame` di `web/src/akun/Ruang.tsx`) dan hanya muncul untuk aplikasi yang mendukung cadangan cloud (kelima studio).
- Cloud mengambil snapshot data studio dari localStorage dan IndexedDB, mengompres dengan gzip, lalu menyimpannya ke slot cadangan. Kunci yang mengandung `token` tidak ikut disimpan.
- **Pulihkan** menulis ulang data lalu memuat ulang studio di dalam ruang kerja.

## Retensi dan pembersihan

Cron Worker berjalan setiap hari pukul 19:00 UTC (02:00 WIB):

- Menghapus jawaban murid yang berumur lebih dari `ATTEMPT_RETENTION_DAYS` hari (30–180, bawaan 180).
- Menghapus percobaan yang tidak pernah dikirim setelah 2 hari.
- Menghapus tembolok hak akses yang berumur lebih dari 1 hari.
- Menghapus hitungan bulanan yang berumur lebih dari 13 bulan.
- Untuk guru yang langganan terakhirnya berakhir 120–150 hari lalu (`ended_users`), menghapus cadangan, berkas R2, dan pengumpulnya.

Penghapusan dibatasi per putaran, jadi D1 tidak terkunci lama.

## Efisiensi beban

- Database cloud hanya dipanggil:
  - saat `/akun/` dibuka;
  - saat tembolok hak akses habis (paling sering 1× per 10 menit per guru aktif);
  - saat tagihan dibuat atau dikonfirmasi.
- Tidak ada realtime, polling, atau outbox.
- Cadangan disimpan satu baris per slot dalam bentuk gzip. Hitungan pemakaian dibaca dengan satu `batch`.
- Berkas berada di R2 dengan cache 1 tahun, jadi tidak membebani Worker setelah unduhan pertama.

## Deploy

1. Database cloud (SQL Editor), berurutan:
   - `supabase/migrations/20261218000000_hadir.sql`, bila belum dijalankan;
   - `supabase/migrations/20261219000000_edu_pro.sql`.
2. D1: `npx wrangler d1 migrations apply rutusdev-edu --remote` (0024 dan 0025).
3. Auth → URL Configuration → Redirect URLs, tambahkan `https://edu.rutusdev.com/akun/`. Ini satu-satunya halaman masuk; URL Hadir/SADIRA lama boleh dibiarkan.
4. Tidak ada secret baru. Worker memakai `SADIRA_DB_URL` dan `SADIRA_DB_SECRET` yang sudah ada.

## Uji

- `npm run test:edu`: Worker dengan D1 tiruan. Mencakup token, cadangan, bentrok versi, batas paket, berkas, pengumpul, penilaian, kuota, admin, dan pembersihan.
- `supabase/tests/edu_pro_gratis.sql`: 46 pemeriksaan PRO Gratis (batas bawaan jalan tengah, persetujuan admin: menunggu, daftar, tolak wajib alasan, setuju + audit, ditolak; katalog PRO Guru 87rb/249rb dan Sekolah 20; PRO Guru 200 murid terdaftar; hak akses 2 cadangan/20 MB/120 kiriman, 2 kelas, 60 murid kumulatif, impor massal, hapus tidak mengembalikan kuota, upsert, ledger tertutup untuk guru, 40 sesi/bulan dan pengisian ulang bulan berikutnya, 20 jurnal/bulan, pemulihan admin + audit, pengaturan admin, berbayar membuka batas, tidak kembali ke PRO Gratis, akun ditangguhkan, trial_on, purge). Jalankan setelah `edu_pro_smoke.sql`.
- `supabase/tests/edu_pro_smoke.sql` di PostgreSQL 16 (mematikan PRO Gratis di awal agar perilaku paket lama tetap teruji): 87 pemeriksaan, antara lain tagihan, idempotensi, konfirmasi, kursi, masa tenggang, batas kelas Hadir, dan kode unik SADIRA.


## Harga, cache, dan audit

- Katalog `/api/edu/plans` ditembolok 5 menit (`max-age=300`, kunci `plans/v2`) dan memuat `version` (dari `edu.meta`). Setelah `plan_update`, Worker menghapus tembolok di lokasi admin; lokasi lain menyusul paling lama 5 menit.
- Checkout selalu menghitung ulang harga dari `edu.plans` di database. Nominal tagihan tersimpan di `edu.order_items.amount`, jadi perubahan harga tidak mengubah tagihan yang sudah dibuat.
- Setiap perubahan status tagihan (dibuat, dilaporkan, lunas, ditolak, dibatalkan, kedaluwarsa) dicatat trigger `edu_orders_audit` di `edu.audit` (aktor, waktu, tagihan, pengguna). Penambahan/pelepasan kursi sekolah dicatat trigger `edu_seats_audit`.
- Setelah **Saya sudah transfer**, halaman Akun memanggil `reload(true)` (`/api/edu/me?fresh=1`) sehingga Worker melewati tembolok. Konfirmasi, penolakan, perpanjangan, pencabutan, dan penangguhan admin menghapus tembolok hak akses pengguna terkait.
- Saat database cloud tidak terjangkau, Worker memakai tembolok hak akses paling lama 60 menit untuk membuka/menyimpan cadangan. Tindakan sensitif (checkout, perubahan paket, pencabutan, penangguhan) langsung ke database dan gagal tertutup.

## Pembayaran atau pengajuan ditolak

- **Ditolak biasa:** akun tetap bisa masuk dan membeli paket. Haknya hanya PRO Gratis. Akun yang pembayarannya ditolak langsung berstatus PRO Gratis (trigger `edu_gratis_setelah_ditolak`, berlaku juga untuk penolakan lama). Akun yang pengajuan PRO Gratis-nya ditolak hanya memakai Hadir dengan batas PRO Gratis, tanpa penyimpanan cloud.
- **Ditolak karena indikasi kecurangan:** admin mencentang **blokir email** di formulir tolak, atau menekan **Blokir email** di detail pelanggan. Alasan wajib dan tercatat di audit.
  - Email itu tidak bisa masuk, mendaftar lagi, atau dipakai sebagai email baru akun lain. Variasi titik dan `+tag` Gmail dianggap sama.
  - Hak akses langsung `none` + `suspended` + `blocked`. Data tidak dihapus.
  - Yang disimpan di `edu.email_blokir` adalah sidik SHA-256 email dan petunjuk tersamar, bukan emailnya. Sidik tetap ada walaupun akunnya dihapus, supaya blokir tidak bisa dilewati dengan menghapus akun.
  - Email admin tidak bisa diblokir.
  - Buka lewat **Email yang diblokir** di panel Edu PRO.
- Alurnya ada di Worker (`POST /api/admin/edu/aturan`): halaman masuk dikunci dulu, baru dicatat di database. Bila pencatatan gagal, kuncinya dilepas lagi, jadi tidak ada keadaan setengah jadi. RPC `server_edu_aturan` hanya untuk `service_role`.
- Pemblokiran tidak menghapus sesi. Sesi yang sedang terbuka saat diblokir bisa bertahan sampai tokennya habis (paling lama sekitar satu jam). Selama itu data baru ditolak, dan halaman Akun mengeluarkan pengguna begitu dimuat ulang.

## Ekspor data

Tombol **Unduh ekspor data** membuat satu ZIP di peramban (`web/src/akun/ekspor.ts`, `zip.ts`, tanpa dependensi): tabel Hadir (CSV + JSON, dengan nama kelas dan murid), isi cadangan cloud, jawaban murid, dan berkas unggahan. Bagian yang gagal diambil disebut di layar dan di `TIDAK-LENGKAP.txt` di dalam ZIP. Tidak ada penyimpanan di server. Permintaan baca bertambah satu per cadangan, pengumpul, dan berkas, hanya saat tombol ditekan.

## Panel admin Edu PRO

Panel dibagi lima menu di atas halaman. Alamatnya `/admin/#/edu_pro/<menu>`, jadi tombol kembali peramban dan notifikasi lonceng langsung menuju menu yang benar.

| Menu | Alamat | Isi |
|---|---|---|
| Perlu tindakan (bawaan) | `tindakan` | Pendaftar baru (yang menunggu selalu paling atas, lalu lima akun terbaru), pembayaran menunggu, laporan halaman murid |
| Pengguna | `pengguna` | Cari dan saring akun, detail akun, keaktifan dan email ajakan (`docs/KEAKTIFAN.md`), email yang diblokir, ekspor CSV |
| Pembayaran | `pembayaran` | Tagihan terbuka, tagihan kedaluwarsa yang sudah dilapor, beri paket tanpa pembayaran, riwayat, langganan terbaru |
| Paket dan kuota | `paket` | Produk dan harga, potongan 12 bulan, batas dan pemakaian PRO Gratis |
| Laporan | `laporan` | Ringkasan bisnis, pendapatan, biaya, kesehatan server (`laporan/server`), audit |

- **Angka tindakan** (menu dan bilah samping) = `signups_waiting + payments_waiting + reports_new` dari `GET /api/admin/edu/summary`. `signups_waiting` memakai aksi `pending` (paling banyak 100). `reports_new` menghitung Pesan masuk berawalan `[Laporan konten]` yang statusnya masih `baru`. Beban tambahan per pemuatan ringkasan: satu panggilan RPC dan satu hitungan D1.
- **Data dimuat per menu.** Pendapatan, biaya, kesehatan server, dan daftar blokir baru diminta saat bagiannya dibuka.
- **Label "Aktif otomatis"** ditentukan di panel dari akhiran email (`sch.id`, `belajar.id`) pada akun berstatus PRO Gratis. Ini penanda tampilan; pencatatan resminya tetap di audit dengan pelaku `otomatis`.
- **"Belum verifikasi email"** tampil di bawah antrean untuk akun berstatus menunggu yang belum membuka tautan verifikasi. Akun ini bisa disetujui atau ditolak lebih dulu, tetapi tidak menambah angka tindakan. Persetujuan berlaku setelah guru membuka tautannya, karena tanpa itu akun tidak bisa masuk.
- Detail akun dibuka sebagai dialog, jadi posisi daftar tidak hilang.
- Berkas: `EduPro.tsx` (kerangka, pengguna, paket, laporan), `EduTindakan.tsx`, `EduTagihan.tsx`, `EduBagian.tsx` (kotak, lipatan, baris).

Rincian tiap bagian:

1. **Ringkasan bisnis** (`overview.metrics`): pelanggan aktif, kontrak aktif (pemegang × paket), guru ber-PRO, kursi sekolah terpakai/kapasitas/sisa, pelanggan baru 30 hari, pendapatan 30 hari dan bulan berjalan, perpanjangan 30 hari, kontrak berakhir ≤14 hari, tagihan menunggu, akun ditangguhkan.
2. **Pelanggan dan pengguna:** daftar semua akun dari `server_edu_users` (`POST /api/admin/edu/users`, aksi `list` dengan `q`, `state` ∈ all/pending/trial/paid/ended/rejected/free/suspended/sadira, `page` 0–1000, 50 per halaman; aksi `export` maks. 10.000 baris CSV). Status dihitung `edu.user_state` langsung dari tabel tanpa memanggil `edu.entitlement` per akun. Kolom: email, nama, cara masuk, tanggal daftar, masuk terakhir, status, paket, kelas/murid Hadir, status SADIRA PRO, sesi SADIRA gratis, total bayar, sekolah. Cari email, nama, atau nama sekolah (pola `like` di-escape), buka detail (`user_detail` + pemakaian penyimpanan D1), lalu:
   - **Perpanjang** guru atau kontrak sekolah (`extend`: paket, hari 1–400, alasan wajib, kunci idempoten: kunci dibuat saat formulir dibuka dan baru diganti setelah berhasil, jadi menekan ulang sesudah koneksi putus tidak menambah masa aktif dua kali).
   - **Cabut akses** (`revoke`): mengakhiri langganan sekarang; data tidak dihapus, akun masuk masa tenggang lalu retensi.
   - **Tangguhkan / buka tangguhan** (`suspend`/`unsuspend`, tabel `edu.accounts`): hak akses menjadi `none` + `suspended`, checkout ditolak trigger `edu_orders_guard`, ekspor/unduh cadangan ditolak; data tetap disimpan sesuai retensi. Membuka tangguhan juga membuka blokir email.
   - **Blokir email** (indikasi kecurangan), lihat bagian di bawah.
   - **Ekspor data pelanggan** (JSON) dan **Ekspor semua (CSV)** (`customers_export`, sel diawali `= + - @` dinetralkan).
3. **Pembayaran:** verifikasi transfer, tolak dengan alasan, akses pilot (`grant`, alasan wajib).
4. **Produk dan harga:** ubah harga, kuota, nama, status jual dengan konfirmasi sebelum/sesudah.
5. **Audit terbaru:** 40 baris terakhir `edu.audit`, ditambah log admin D1.

Semua aksi tulis butuh alasan minimal 5 karakter dan dicatat atas email admin dari Cloudflare Access.

## Retensi dan ekspor

- Jawaban murid di pengumpul dihapus setelah 180 hari.
- Setelah paket berakhir: 30 hari masa tenggang (`grace`), lalu data cloud (cadangan, berkas R2, pengumpul) dihapus cron antara hari ke-120 dan ke-150 setelah masa aktif terakhir (`ended_users`).
- `edu.entitlement` memuat `delete_at` (masa aktif terakhir + 120 hari) selama paket tidak aktif. Halaman Akun menampilkan peringatan 30 hari dan 7 hari (merah) sebelum tanggal itu, dengan tombol **Unduh ekspor data**.
- `GET /api/edu/export` mengunduh manifest JSON: daftar cadangan (dengan alamat pulih), berkas (tautan), dan pengumpul. Tersedia selama aktif, masa tenggang, dan sampai `delete_at`; tidak untuk akun ditangguhkan.

## Kendali biaya

- **Foto:** dikompres di browser sebelum diunggah (halaman Akun → Berkas): sisi terpanjang 1600 px, WebP kualitas 0,78 (JPEG 0,78 bila WebP tidak didukung), dikodekan ulang sehingga EXIF/GPS hilang; masukan maks. 8 MB.
- **Worker** menerima gambar maks. 750 KB dan 2048 px per sisi, memeriksa tanda tangan berkas (PNG/JPEG/WebP/GIF/PDF/MP3) dan dimensi dari header, PDF/MP3 maks. 5 MB, kuota penyimpanan per paket (1 GB PRO Guru dan PRO Sekolah 20; paket lama Studio 1 GB, Complete/Sekolah 2 GB), batas cadangan, ukuran cadangan 1,5 MB, kiriman murid per bulan, dan rate limit per pengguna/IP.
- **Kunci objek berbasis hash** (`sha256(uid + isi)`), jadi unggahan berkas yang sama tidak menambah objek R2 maupun pemakaian kuota. Objek disajikan `Cache-Control: private, max-age=86400` dengan `X-Robots-Tag: noindex` dan `Referrer-Policy: no-referrer`, supaya berkas yang dihapus hilang dari peramban paling lama 1 hari.
- **Video hanya sematan:** studio menyimpan penyedia + ID video (YouTube, Vimeo, Google Drive; Quiz/Worksheet juga TikTok/Instagram), bukan HTML iframe mentah; tautan non-https dan domain lain ditolak. Bandwidth video ditanggung penyedia; tidak ada janji putar luring. Unggahan video tidak diterima.
- Materi publik untuk murid dilayani Worker + R2 + D1, bukan database cloud. Tidak ada Realtime dan tidak ada AI tanpa batas.

**Daftar periksa operasional (di luar repo):**
- Cloudflare: aktifkan notifikasi tagihan/pemakaian (Billing → Notifications) untuk Workers, R2, dan D1.
- Database cloud: aktifkan spend cap di pengaturan billing proyek (aktif bawaan pada paket Pro).
- Tarif R2 Standard naik ke US$0,0185/GB-bulan untuk langganan baru mulai 1 Januari 2027 (asumsi bawaan `edu-cost.ts`); 10 GB pertama tetap gratis. Bila asumsi sudah disimpan di panel admin, ubah nilainya di Edu PRO → Laporan → Biaya operasional.
- Pantau mingguan: R2 GB-bulan dan operasi kelas B, request/CPU Worker, egress database cloud.

## Biaya, laporan, dan pemeliharaan (P2)

- **Pendapatan dan retensi** (`/admin` → Edu PRO): MRR (dari nilai bulanan item tagihan yang langganannya aktif), ARPU, pendapatan 12 bulan, pelanggan baru, aktif awal/akhir bulan, berhenti, churn 3 bulan. Sumber: `public.server_edu_report('reports')` di migrasi `20261222000000_edu_laporan.sql`.
- **Biaya operasional:** pemakaian nyata R2 dan D1 (`GET /api/admin/edu/costs`), riwayat 90 hari dari `edu_metrics` (migrasi D1 0028, diisi cron harian 02.00 WIB), perkiraan biaya bulanan dan margin kotor terhadap MRR, 10 akun dengan penyimpanan terbesar, dan tabel **Evaluasi harga per kursi**. Asumsi tarif disimpan di `edu_kv.cost_cfg`.
- **Rekonsiliasi R2:** cron memeriksa 5 halaman (5.000 objek) per hari dengan kursor di `edu_kv.r2_cursor`, menghapus objek `edu/` tanpa baris `edu_files` yang berumur > 24 jam, dan melaporkan baris yang objeknya hilang. Admin bisa **Periksa sekarang** (tanpa hapus) lalu **Hapus objek yatim**.
- **Cache tepi berkas:** `/media/edu/*` disimpan di cache Worker 1 hari, mengurangi operasi baca R2. Menghapus berkas, hapus akun, dan pembersihan retensi membuang cache semua berkas di host web dan app (tidak lagi dibatasi 200 berkas); lokasi tepi lain kedaluwarsa paling lama 1 hari.
- **Integritas database:** `server_edu_report('integrity')` dan `supabase/tests/restore_check.sql`. Prosedur cadangan dan uji pulih: `docs/BACKUP-RESTORE.md`.
- **Evaluasi harga Sekolah 30:** `docs/EVALUASI-HARGA.md` (kesimpulan: harga dipertahankan, pantau kursi terpakai).

## Worksheet Studio: jenis Pro Cloud

- Pemilih jenis implementasi (`/tools/alur.js`) kini punya tiga pilihan: Basic, Connected (Google Spreadsheet), dan **Pro Cloud**. Di versi Free, kartu Pro Cloud hanya menaut ke paket PRO; di ruang kerja PRO (`window.EDU_RUANG`) bisa dipilih.
- Di langkah **Kirim**, kartu "Pengumpul hasil cloud (PRO)" punya tombol **Buat pengumpul untuk lembar ini** (`POST /api/edu/collectors` lewat `EDU_CLOUD.api`, sesi akun yang sama), kolom alamat pengumpul (hanya `https://edu.rutusdev.com/api/edu/q/<id>`), dan tautan ke Akun → Pengumpul hasil.
- Berkas HTML murid mengirim `rutus-worksheet-submit` ke pengumpul dengan CORS biasa dan menampilkan konfirmasi server (terkirim, sudah pernah terkirim, atau pesan kuota/nonaktif). Kiriman ganda diabaikan server.
- Butuh hak akses Worksheet Studio (Lisensi PRO per Aplikasi atau Paket PRO Terintegrasi) saat murid mengirim; kuota kiriman bulanan dan retensi 180 hari sama dengan Quiz Studio.
- Nilai lembar kerja dihitung di berkas murid (kunci ada di berkas). Untuk ulangan penting tetap disarankan Quiz Studio Pro Cloud yang menilai di server.

## Perbaikan audit harga dan konektivitas (migrasi `20261224000000_edu_perbaikan_harga.sql`, D1 0029)

- **Konfirmasi nominal:** admin mengetik nominal dari mutasi bank di kartu tagihan (Edu PRO dan SADIRA PRO). Angka itu yang dikirim sebagai `expected_total`, jadi server membandingkan mutasi dengan tagihan, bukan tagihan dengan dirinya sendiri.
- **Batas laju pengumpul:** `start`, kiriman lembar kerja, dan aksi guru memakai `RATE_LIMITER_COLLECT` (600 permintaan/menit per pengumpul dan IP), cukup untuk beberapa kelas di satu wifi sekolah. `submit` kuis dibatasi per sesi pengerjaan (`RATE_LIMITER_PUBLIC`, 60/menit per `attempt_id`).
- **Jawaban tidak hilang:** paket dan kuota guru hanya diperiksa saat `start`. `submit` dari sesi yang sah (token cocok, belum lewat batas waktu) selalu diterima dan dihitung, walau paket berakhir atau kuota habis di tengah ujian. Lembar kerja (tanpa `start`) diberi toleransi 10% di atas kuota.
- **Retensi tanpa celah:** cron harian mengambil hingga 500 akun pemilik data D1 (`edu_docs`, `edu_files`, `edu_collectors`) bergiliran dengan kursor `purge_cursor` di `edu_kv`, lalu menanyakan `purge_check`. Akun dihapus datanya bila tidak aktif dan aktivitas terakhirnya (akhir langganan, akses sementara, tagihan, atau tanggal daftar) lebih dari 120 hari, atau akunnya sudah tidak ada. Tidak ada batas bawah, jadi cron yang gagal berhari-hari tidak membuat data lolos permanen. Akun yang hanya pernah mendapat akses sementara ikut tercakup. `ended_users` tetap ada untuk Worker lama.
- **Panel biaya:** membaca catatan harian (`edu_metrics`, cron 02.00 WIB) dan daftar 10 akun terbesar dari `edu_kv` `cost_top`, tidak memindai tabel tiap dibuka. Tombol **Hitung ulang sekarang** memanggil `GET /api/admin/edu/costs-fresh`. Taksiran D1 kini menjumlahkan cadangan dan jawaban murid (`attempt_bytes` = panjang `result` + 300 byte per baris).
- **Iklan dan sesi login:** `ads.js` tidak memuat skrip iklan pihak ketiga bila peramban menyimpan sesi Akun Rutusdev Edu (`sb-<ref>-auth-token`). Slot sponsor (gambar dan tautan) tetap tampil. Pemisahan subdomain untuk akun dan aplikasi PRO tetap disarankan sebagai langkah lanjutan.
- **Secret admin:** pastikan Secret `ADMIN_EMAILS` terpasang di Worker sebelum deploy (lihat `docs/CLOUDFLARE-ACCESS.md`); tanpa itu `/admin` hanya terbuka bagi baris aktif di `admin_users`.

## Ruang kerja menunggu persetujuan dan sesi SADIRA PRO gratis (migrasi `20261227000000_edu_akses_pengguna.sql`)

- Akun dengan `trial_pending` membuka tab **Ruang kerja** lebih dulu: ruang kerja kosong berstatus menunggu persetujuan dan kartu **Harga paket** (Paket PRO Terintegrasi, Lisensi PRO per Aplikasi, SADIRA PRO) di sebelahnya.
- `public.teacher_session_create` memakai jatah gratis lebih dulu bila `sadira.free_left(uid) > 0` (`edu.meta.sadira_free`, bawaan 1 per guru); sesi itu dicatat di `sadira.free_uses` (unik per sesi) dan tidak membuat baris `use` di `credit_ledger`. Kunci `pg_advisory_xact_lock` per guru mencegah dua sesi gratis bersamaan. `teacher_billing` dan respons pembuatan sesi menyertakan `free_left`.
- Uji: `supabase/tests/sadira_gratis.sql` (14 uji: jatah gratis, replay idempoten, sesi kedua butuh kuota, tabel tertutup, daftar/filter/ekspor pengguna, validasi filter dan identitas admin). `supabase/tests/sadira_pro_billing.sql` mematikan jatah gratis agar alur kuota berbayar tetap teruji.

## Jenis pelanggan di panel admin

`edu.user_tier(uid)` mengembalikan `{tier, source}`. `tier`: `gratis` (PRO Gratis yang disetujui), `guru` (paket satu kursi), `sekolah` (langganan sekolah atau paket lebih dari satu kursi), `lisensi` (paket `kind = 'app'`), atau `null`. Bila ada beberapa kontrak aktif, sekolah diutamakan, lalu guru, lalu lisensi. `source`: `bayar` bila ada kontrak aktif dari tagihan lunas, `admin` bila semua kontrak aktif berasal dari pemberian admin (`grant_key`), `gratis` untuk PRO Gratis. Akun ditangguhkan tidak punya jenis. `server_edu_users` menerima filter `guru`, `sekolah`, `lisensi`, `akses_admin` dan mengembalikan hitungan `tiers`.

## Tutorial bergambar di ruang kerja

`Frame` di `web/src/akun/Ruang.tsx` menampilkan `Guide` sebelum iframe studio untuk aplikasi yang belum ditandai di `localStorage['edu.alur']`. Iframe baru dibuat setelah tombol Mulai, lalu disembunyikan (bukan dilepas) saat tutorial dibuka lagi lewat tombol Tutorial, sehingga status studio tetap utuh. Poster ada di `web/public/ill/alur/`, satu per slug aplikasi. Poster `game-studio` (1200x1800 dan `-600`) memuat lima langkah: Pilih game, Isi dengan AI, Susun dunia, Bagikan ke murid, Nilai ke Hadir. Tutorial singkat di dalam Game Studio (`TutorialPro.tsx`) memakai lima langkah yang sama.


## Tautan murid (`/s/:id`)

- **Yang boleh dimuat halaman murid** (`PAGE_CSP` di `worker/edu.ts`): skrip hanya yang ada di dalam berkas, gaya dalam berkas dan Google Fonts, gambar serta media `https:`, sematan video dari daftar tetap, dan kiriman ke situs ini atau Google Apps Script guru. Menambah pustaka dari situs lain ke hasil studio berarti pustaka itu harus disisipkan ke dalam berkas. Aturan berlaku juga untuk tautan lama, tanpa menerbitkan ulang.
- **Isian kata sandi tidak ditampilkan** di halaman murid (`CSS_AMAN` di `worker/draf-murid.ts`). Kunci keluar atau kode kelas harus memakai isian teks biasa.
- Semua studio PRO memakai kartu bersama `EDU_CLOUD.share()` dari `web/public/edu-cloud.js`; studio React memakai pembungkus `web/src/perangkat-ajar/workflow/TautanMurid.tsx`.
- Panduan lipat **Cara murid mengerjakan (5 langkah)** dengan gambar kecil (Buat tautan, Bagikan, Murid membuka, Kerjakan dan kirim, Lihat nilai) tampil di atas kartu, gaya sama dengan tutorial Game Studio. Terbuka pertama kali; status buka/tutup disimpan di `localStorage['edu.alur.murid']`. Karena kartu ini dipakai bersama, panduan muncul di LKPD (Worksheet Studio), Quiz Studio, dan slide materi (`alurMurid` di `web/public/edu-cloud.js`).
- Kartu: Buat/Perbarui tautan murid, Salin tautan, Bagikan ke WhatsApp, Bagikan lainnya (`navigator.share`), QR otomatis + Unduh QR, Hapus tautan.
- Worksheet: id tautan disimpan di lembar (`ws.page`). Quiz: `localStorage` `edu.quizstudio.pages` per id kuis. Slide materi: `localStorage` `edu.pages.slide` per kunci unit.
- Di ruang kerja PRO, langkah berbagi bernama **Bagikan** di slide, Quiz Studio, dan Worksheet Studio, dan masing-masing hanya punya satu tempat berbagi. Baris "Jenis implementasi" tidak tampil di PRO karena tidak ada yang bisa dipilih. Versi Free tetap memakai Basic dan Connected dengan nama langkah semula (**Terbit** dan **Kirim**).
- Uji: `npm run test:bagikan:e2e` (PRO di 320, 800, dan 1280 px, serta jalur Free).
- Pengumpul dibuat otomatis lalu dipakai ulang (`edu.ws.procol`, `edu.quizstudio.procol`). Quiz mendaftarkan kunci jawaban sebelum unggah; bila token admin tidak cocok, token baru diminta lewat `POST /api/edu/collectors/:id/token` lalu dicoba sekali lagi.
- Halaman berjalan di origin buram (sandbox), jadi `localStorage`/IndexedDB situs tidak bisa diakses dari lembar murid. Kiriman ke `/api/edu/q/:id` tetap jalan karena endpoint itu memakai CORS `*`.

## Hasil murid per halaman

`GET /api/edu/collectors/:id/results` menjawab `{ results, lanjut }`. Satu jawaban memuat paling banyak 500 kiriman atau sekitar 4 MB isi, mana yang lebih dulu tercapai. Jadi pengumpul dengan ribuan kiriman besar tidak lagi dibaca sekaligus oleh server.

| Parameter | Arti |
| --- | --- |
| `ref` | Hanya kiriman untuk satu lembar, kuis, atau unit |
| `dari` | Isi `lanjut` dari jawaban sebelumnya. Kosong berarti halaman pertama |
| `ringkas=1` | Tanpa isi jawaban, hanya data nilai. Sampai 1.000 kiriman per halaman |
| `semua=1` | Sertakan kiriman kembar yang ditandai |

- `lanjut` bernilai `null` pada halaman terakhir.
- Halaman web mengambil semua halaman satu per satu lewat `semuaHasil()` di `web/src/akun/hasil.ts`, dan `load()` di `web/public/edu-cloud.js`. Selama memuat, guru melihat jumlah kiriman yang sudah siap.
- Penandaan nama kembar dihitung database dari seluruh kiriman, bukan dari satu halaman, sehingga hasilnya tetap sama.

## Rekap cloud di studio

- `EDU_CLOUD.recap({ title, ref, collector, detail })` dari `web/public/edu-cloud.js` menampilkan kiriman dari `GET /api/edu/collectors/:id/results?ref=<id lembar/kuis/unit>`.
- Worksheet (tab Rekap), Quiz (langkah Bagikan), dan slide materi (Atur slide → Bagikan → Slide biasa, lewat `BagikanSlidePanel.tsx` dan `TautanMurid.tsx`) memakainya.
- Materi mengirim format `rutus-materi-submit` (`ref`, `app`, `materi`, `nama`, `kelas`, `nilai`, `benar`, `soal`, `uraian`, `refleksi`) ke pengumpul. Kiriman disimpan sebagai `kind = 'materi'`, dan kiriman yang sama persis tidak dihitung dua kali.
- Alamat pengumpul untuk materi disisipkan saat tautan dibuat (`window.AX_EXEC`, `AX_REF`, `AX_APP`), disimpan di `localStorage` `edu.materi.procol`.
- Pengumpul otomatis: `POST /api/edu/collectors {auto:true, app}` mengembalikan pengumpul "Pengumpul otomatis" milik guru (dibuat sekali, token admin diperbarui tiap panggilan). Rekap memfilter per kelas di peramban (`Tampilkan kelas`).
- `ensurePages()` membuat tabel `edu_pages` bila belum ada, sekali per instance Worker.
- `share()` menyimpan sidik FNV isi (`h`) bersama `{id,url}`. Saat kartu dibuka, `o.html(true)` dipanggil (mode senyap: Quiz tidak menampilkan peringatan) dan diunggah ulang ke `X-Page` yang sama hanya bila sidiknya berbeda. `pack()` Worksheet tidak lagi memasukkan `page` dan `updated` agar sidik stabil. Sebelum unggah, gaya penyembunyi tautan donasi disisipkan ke `<head>`.
- `Pengumpul.tsx` (Ruang pengumpulan) tidak lagi membuat pengumpul manual dan tidak menampilkan alamat atau token. Studio selalu memanggil `POST /api/edu/collectors {auto:true, app}` saat menyiapkan tautan murid; endpoint disimpan ulang bila berubah. API pembuatan dengan `label` tetap ada untuk kompatibilitas.
- Unduhan rekap: `table()` di `recap()` menyusun baris yang sama untuk CSV, Excel (`xlsxOf`, zip tanpa kompresi buatan sendiri, tanpa pustaka luar), dan PDF (iframe tersembunyi + `print()`).
- Worksheet mengirim `guard: {violations, hidden, fullscreen_exit}` bersama `rutus-worksheet-submit`; Worker menyimpannya sebagai `result.warnings`. Rekap membaca `warnings` (worksheet dan kuis) atau `violations`.
- `ws.guard === false` mematikan mode fokus untuk satu lembar. Kiriman cloud worksheet berjalan otomatis di `report()`; status terkirim disimpan di `rep.sent` agar tidak terkirim ulang saat halaman dimuat lagi.
- Kunci setelah kirim: `sudah(kind, ref, name_key)` di Worker membaca `edu_attempts` (collector, kind, quiz_id, name_key). `rutus-worksheet-check` mengembalikan `{already, result}`; kiriman worksheet/materi kedua mengembalikan `{duplicate:true, already:true, result}` tanpa menulis. Engine worksheet (`cloudEp()`, `done()`, `cloudReport()`) dan engine quiz (`cloudResult()`) menampilkan kartu nilai berekspresi tanpa unduhan. Materi mematikan semua isian setelah sukses.

## Riwayat navigasi akun

- `go(r, rep)` di `web/src/akun/App.tsx` memakai `pushState({edu:1})` untuk perpindahan oleh guru dan `replaceState` untuk pengalihan otomatis. `Frame` di `Ruang.tsx` mencatat langkah `{step:'studio'|'guide'}` pada hash yang sama dan membacanya lewat `popstate`. `CartView` mendorong `#checkout` dan mendengar `hashchange`.

## Integrasi nilai dan daftar murid Hadir

- `share()` di `edu-cloud.js` membaca `classes` dan `students` lewat REST database cloud dengan token guru (RLS). Pilihan kelas disimpan di `localStorage` `edu.roster.<id tautan>`. `prep(html, ros)` menyisipkan `window.AX_ROSTER=[{k:kelas, n:[[nama, no_urut]]}]` dan skrip `RS` yang mengganti isian nama/kelas (`we-n/we-c`, `qs-name/qs-class/qs-num`, `axgn/axgk`, `axnm/axkl` bila tanpa gerbang) dengan pilihan kelas lalu nama. Isian asli tetap ada dan diisi lewat event `input`, jadi engine tidak berubah.
- `web/src/akun/nilaiHadir.ts` dipakai Akun dan Hadir: `kelasHadir`, `muridHadir`, `nilaiHadir`, `cocokkan` (sama persis, lalu awalan unik bila longgar), `terapkan` (isi kolom `f0..f14`/`sts`/`sas`, lewati yang terisi kecuali timpa), `simpan` (upsert `grades` per `class_id,student_id`), `sinkronOtomatis` (jeda 5 menit, `edu.nilai.sync`).
- `sinkronOtomatis` juga menangani sambungan `kind = 'game'` (nilai tautan tugas Game Studio): `ref` dan `collector` berisi id tautan game, laporan dibaca dari `GET /api/game/links/:id/report`, skor = skor ÷ skor maksimal × 100 dari percobaan selesai terbaik per nama, dan filter nama kelas dilewati karena laporan game tidak memuat kelas. Panel pemasukan ada di `web/src/game-studio/components/KeHadirGame.tsx`.
- API Worker `GET/PUT/DELETE /api/edu/links` untuk `edu_grade_links (uid, kind, ref, collector, title, class_id, class_name, kolom, auto, synced_at)`, maksimal 200 per guru. `kind = 'game'` hanya diterima bila `collector` berupa UUID yang sama dengan `ref` dan tautan game itu milik guru yang sama.
- Hadir memanggil `sinkronOtomatis` saat masuk (bukan mode simulasi) lalu menyegarkan kueri `grades`.
- `SetupWizard` di Hadir tampil selama belum ada kelas atau kelas aktif belum punya murid; `ClassManagementModal` menerima `startAdd` agar langsung membuka formulir kelas baru.

## Pembatasan kiriman murid

- Satu kiriman = satu murid yang selesai (kuis, lembar kerja, atau materi). Batas per guru per bulan dari `submissions_month` paket: PRO Gratis 60 (pengaturan `trial_submissions`), PRO Guru 1.200, PRO Sekolah 20 1.200 per guru. Admin bisa mengubahnya di panel admin.
- `ownerOk(env, uid, app, slack, reserve)`: `reserve` (kuis saat `start`) menambahkan sesi `issued` yang belum kedaluwarsa. Lembar kerja/materi memeriksa ketat di awal (`slack` 1) dan memberi toleransi 1,1 saat kirim.
- Sesi kuis yang ditinggal tetap memegang satu slot sampai kedaluwarsa (durasi kuis + 10 menit, atau 6 jam 10 menit tanpa timer).


## Gambar PRO di R2

- `window.EDU_CLOUD.image(file)` (`web/public/edu-cloud.js`, hanya ada di ruang kerja PRO) mengompres di peramban lalu memanggil `POST /api/edu/files`. Hasilnya URL absolut `<origin>/media/edu/<24 hex>.<webp|jpg>`. Kompresi: WebP sisi 1280 px, kualitas 0,62 → 0,36, lalu 1024 dan 800 px, sampai ≤ 90 KB; JPEG bila WebP tidak didukung.
- React: `gambarPro()` dan `unggahGambarPro()` di `web/src/perangkat-ajar/workflow/TautanMurid.tsx`, komponen `UnggahGambarPro.tsx`; `fileToCompressedDataUrl` otomatis mengunggah ke R2 di PRO. Assessment Studio: `fotoPro()`, `unggahFotoPro()`, dan `adalahFotoUnggahan()` (menerima data URL atau URL `/media/edu/`) di `web/src/assessment-studio/utils/media.ts`. Quiz Studio: `QSImages.pro()`. Worksheet Studio: blok Gambar.
- Di PRO, kolom tautan gambar disembunyikan. Tautan hanya untuk video (YouTube dan sejenisnya), yang tersemat otomatis.
- Gambar dihitung dalam `storage_mb` paket dan dapat dihapus guru di Akun → Berkas.

## Rebranding PRO: Rutusdev Edu: Hadir Guru

- Ruang kerja PRO tampil dengan nama **Rutusdev Edu: Hadir Guru** dan tagline "Administrasi mengajar, lebih tertata." (`BRAND` dan `TAGLINE` di `web/src/akun/lib.ts`). Tema warna tetap.
- Tab **Ruang kerja** sekarang bernama **Beranda** (id rute tetap `ruang`, jadi tautan lama `/akun/#ruang` tetap berjalan).
- Urutan `APPS`: Hadir, Lesson Planner, Assessment Studio, Quiz Studio, Worksheet Studio, Learning Media Studio, lalu SADIRA PRO sebagai modul terpisah. Path dan kode paket tidak berubah.
- Beranda berisi: kartu utama Hadir (jumlah kelas, murid, presensi hari ini, tombol Buka Hadir atau Siapkan kelas bila belum ada kelas), alur "Satu alur, tanpa ribet" tiga langkah dengan tombol ke Ruang pengumpulan, modul mengajar bernomor 2 sampai 6, dan bagian **Modul terpisah** untuk SADIRA PRO.
- Bilah studio dalam iframe menampilkan "Hadir Guru · PRO" atau "Hadir Guru · PRO Gratis" dan tombol kembali "Beranda".
- Beban server: Beranda menjalankan dua kueri hitung kecil ke database cloud (`classes` dan `attendance_sessions` dengan `head: true`, hanya jumlah baris milik guru lewat RLS) sekali per kunjungan Beranda. Jumlah murid memakai `hadir_students` yang sudah ada di respons akun.

## Penyederhanaan tombol Hadir

- Logo kop cetak tidak lagi memakai URL. Guru menekan **Unggah logo**; gambar dikompres otomatis (WebP, sisi maksimal 512 px dan di bawah 40 KB di PRO, diunggah ke R2 lewat `/api/edu/files`; di luar PRO sisi maksimal 256 px dan di bawah 20 KB, disimpan sebagai data URL di peramban). Lambang bawaan: Tut Wuri Handayani, Garuda Pancasila, SMK Bermutu untuk Indonesia, dan Logo Hadir. Tiga lambang pertama adalah berkas lokal `web/public/brand/kop/*.png` (PNG 320–480 px, dari gambar yang diberikan pemilik), tanpa tautan luar; preset SMK BISA buatan sendiri diganti logo SMK Bermutu. Kop lama yang masih menyimpan tautan Wikipedia Tut Wuri atau SVG Garuda lama otomatis diganti berkas lokal saat dimuat (`logoLama` di `hadir/utils/printConfig.ts`), SVG SMK BISA lama dilepas. Uji: `npm run test:logo`. Tombol **Lepas logo** merah dan meminta konfirmasi. `parseLogoEmbed` kini menerima data URL raster (webp/jpeg/png base64, maks. 60.000 karakter); SVG dan HTML tetap ditolak. Logo lama berupa tautan tetap tampil dengan catatan agar diganti.
- Tombol **Simpan Cloud** di Presensi, Nilai, Jurnal, Murid, dan Kas dihapus karena data sudah tersimpan otomatis (tombol itu hanya memunculkan notifikasi).
- **Link Publik** di tiga tab digabung menjadi satu menu **Tautan wali murid** di menu samping. Fitur ini kemudian dihapus seluruhnya (lihat `docs/HADIR.md`, bagian Penghapusan tautan wali murid).
- Pengaturan kelas hanya lewat pemilih kelas di bilah atas (tombol Ganti/Kelola di menu samping dihapus).
- Keluar hanya di menu samping (merah, dengan konfirmasi) dan disembunyikan di Hadir Guru PRO karena akun sudah punya tombol Keluar. Tombol Keluar di halaman profil dihapus.
- Presensi: kartu sesi ganda, deretan chip pertemuan, dan tombol "Set Semua Hadir"/"Edit Sesi" kedua dihapus; hapus murid hanya di menu Murid. Di layar kecil, tombol H/S/I/A/D, WA, dan keterangan tampil di bawah nama murid tanpa geser tabel.
- **Salin Teks WA** diganti **Kirim WA** yang langsung membuka WhatsApp dengan rekap pertemuan; jendela WhatsApp per murid hanya punya satu tombol **Kirim WA**.
- Kolom formatif hanya diatur lewat **Atur kolom** (pemilih 3/5/8/10 TP di header dihapus). Tombol cetak tidak lagi berwarna merah; merah khusus aksi berisiko. Gaya tombol seragam di `web/src/hadir/components/common/btn.ts`.
- Beban server: tidak ada kueri baru. Unggah logo PRO memakai satu permintaan unggah berkas kecil saat guru mengganti logo.

## Mode app (Play Store)

- `isApp()` di `web/src/lib/appMode.ts` aktif di host `app.edu.rutusdev.com` (atau `?app=1` di localhost). Di mode ini `/akun/` membuka Beranda, tab Paket dan Keranjang tidak ada, harga dan tombol beli disembunyikan, SADIRA PRO tidak tampil, dan teks upsell diganti "Akses mengikuti paket akun Anda.". Hak akses tetap dari `edu.entitlement()`.
- Detail host, blokir Worker, dan langkah manual di `docs/play-store.md`.
- Google Play Billing (khusus app, mati secara bawaan): `edu.play_products`, `edu.play_purchases`, `edu.play_intents` (niat beli terikat akun), `edu.subscriptions.source = 'google_play'`, RPC `server_play`, rute `/api/edu/play/*`. Hak akses tetap dari `edu.entitlement()`. Detail dan langkah menyalakan di `docs/play-store.md`.
- Di app tidak ada versi Free mandiri: hanya PRO Gratis terbatas dan PRO berbayar lewat Google Play.

## Keamanan dan skala (1000 guru bersamaan)

- **Gerbang kode salah per IP** (`noteMiss`, `missBlocked` di `worker/util.ts`, binding `RATE_LIMITER_MISS` 60/menit): pengumpul tidak ditemukan, token admin salah, sesi atau token kuis salah, halaman `/s/` tidak ada, dan token login yang ditolak layanan akun dihitung per IP. Melewati batas, IP itu ditolak 60 detik sebelum menyentuh D1, R2, atau layanan akun. Halaman `/s/` yang tidak ada di-cache 60 detik.
- **Jatah kuis tidak bisa dihabiskan dengan banjir tombol Mulai:** pengerjaan yang dimulai tetapi belum dikirim dihitung per nama + kelas unik, dan paling banyak memakan 20% jatah bulanan. Bila jumlahnya melewati jatah + 50, Mulai ditolak sementara (batas jumlah baris D1).
- **Cadangan di R2:** isi cadangan baru disimpan di `edu/docs/<uid>/<app>/<slot>.gz`, D1 hanya menyimpan metadata (`body` kosong). Cadangan lama tetap terbaca dari D1 dan pindah ke R2 saat disimpan ulang. Hapus cadangan dan hapus akun ikut menghapus objek R2. Biaya: cadangan R2 dihitung di kartu Penyimpanan R2.
- **Hasil kiriman dipangkas** paling besar 48 KB per jawaban (`fitResult`): teks jawaban dipendekkan bertahap, lalu baris dikurangi, dan hasil diberi tanda `trimmed`. Kiriman di atas 150 KB tetap ditolak seperti sebelumnya.
- **Cache hak akses:** hasil `entitlement()` disimpan 30 detik di memori isolate (selain cache D1 10 menit). Perubahan dari admin langsung berlaku di isolate yang menerimanya; isolate lain menyusul paling lama 30 detik.
- **Rekonsiliasi R2:** pembersihan objek yatim kini hanya menyentuh berkas datar `edu/<key>`. Sebelumnya halaman `/s/` (`edu/pages/`) ikut terhapus setelah 24 jam; tautan murid yang sudah hilang dipulihkan dengan menerbitkan ulang dari studio (alamatnya tetap sama).
- **Database cloud:** migrasi `20270103000000_edu_keamanan_skala.sql` menulis ulang kebijakan RLS menjadi `(select auth.uid())` (dievaluasi sekali per kueri, makna tetap), menambah batas panjang teks Hadir (`NOT VALID`, data lama tidak diperiksa), dan aksi `health` pada `server_edu_report`. Uji: `supabase/tests/edu_keamanan_skala.sql`.
- **Batas yang tetap ada:** nilai Worksheet dan materi dihitung di peramban murid (kunci jawaban ada di halaman), jadi murid yang paham teknis bisa mengirim nilai palsu; kuis Quiz Studio dinilai di server. D1 adalah satu database dengan batas 10 GB dan kueri berurutan; pantau di panel Kesehatan server.

### Banyak guru masuk bersamaan (26 Desember 2026)

- **Sesi tidak hilang saat server ramai.** Layanan akun membatasi permintaan per alamat jaringan. Bila perpanjangan sesi dijawab 429, `jagaSesi` (`web/src/lib/sesiAkun.ts`, dipakai Akun dan Hadir) menunggu 1,5 sampai 4 detik lalu meneruskannya sebagai gangguan sementara, sehingga pustaka login mencoba lagi dan tidak menghapus sesi. SADIRA PRO juga hanya menghapus sesi bila ditolak tegas, bukan saat 429, 5xx, atau internet putus.
- **Pesan masuk:** ramai dari satu jaringan, email terlalu sering diminta, dan server sibuk punya pesan sendiri (`friendly` di `web/src/akun/lib.ts`). Bila sesi lama belum bisa diperpanjang, halaman masuk memberi tahu bahwa guru belum keluar dan membuka sendiri setelah server lega.
- **Database cloud:** migrasi `20270113000000_edu_akun_ringan.sql`, sesudah `20270112000000`. Delapan fungsi pembantu `edu_me` ditulis ulang sebagai `plpgsql` agar rencana kuerinya disimpan per koneksi. Hasil, hak akses, dan aturan tidak berubah. Indeks `idx_att_records_session` dihapus karena indeks unik `(session_id, student_id)` sudah mencakupnya.
- **Mundur:** `create index if not exists idx_att_records_session on public.attendance_records(session_id);` lalu jalankan ulang definisi fungsi dari migrasi sebelumnya. Tidak ada data yang diubah.
- **Batas masuk per jaringan** diatur di Dashboard database cloud: Authentication, Rate Limits. Naikkan sebelum dipakai satu sekolah penuh sekaligus.
- **Uji beban lokal** (data tiruan 1.000 guru dan 3,5 juta baris presensi, PostgREST dengan 10 koneksi, 1 inti CPU, paling banyak 300 guru): 300 guru mulai dalam 10 detik, buat sesi, dan absen tanpa galat; 95% simpan presensi di bawah 10 ms. Semua mulai dalam 1 detik: buka Hadir (nilai tengah) 2,1 sampai 2,3 detik sebelum migrasi dan 1,4 sampai 1,5 detik sesudahnya, tanpa galat. Angka ini tidak memuat jarak jaringan dan servernya berbeda dari produksi, jadi hanya perkiraan.
- Uji: `supabase/tests/edu_akun_ringan.sql`, `node tests/e2e-ramai.mjs` (bagian dari `npm run test:akun:e2e`).

## Notifikasi admin (lonceng di panel admin)

Kabar admin: pendaftar baru, tagihan, pembayaran menunggu verifikasi, paket aktif, pembelian Google Play, pendaftar dan pembayaran SADIRA PRO, langganan habis, kesehatan server.

Alur:

1. Trigger di database cloud (`edu.emit_event`, migrasi `20270101000007_edu_admin_notif.sql`) mencatat kabar di `edu.admin_events`.
2. Jalur instan: trigger yang sama memanggil `POST /api/edu/notify` lewat `pg_net` dengan header `X-Notify-Key`. Worker menyimpan kabar di D1 `admin_notif` lalu menyiarkannya ke lonceng lewat WebSocket Durable Object `NotifHub`. Biasanya tiba dalam satu sampai dua detik.
3. Jalur cadangan: cron 10 menit (`notifSweep`) menarik kabar dua jam terakhir. Membuka panel admin, membuka lonceng, atau kembali ke tab admin juga menarik kabar, paling sering sekali per menit (D1 `admin_notif_meta.sweep_at`, migrasi D1 `0046_admin_notif_meta.sql`).

Jalur instan terpasang sendiri (migrasi `20270104000000_edu_notif_otomatis.sql`):

- Setiap sapuan, Worker mengirim alamat `https://<ALLOWED_ORIGIN>/api/edu/notify` dan kunci webhook ke `server_edu_notify`. Fungsi itu mengisi `edu.notify_cfg` bila berbeda. Hanya https dan hanya jalur `/api/edu/notify` yang diterima. Hanya `service_role` yang boleh memanggil.
- Kunci webhook: secret `NOTIFY_SECRET` bila diatur, minimal 16 karakter. Bila tidak, Worker menurunkannya dari `SADIRA_DB_SECRET` dengan HMAC-SHA256, sehingga tidak perlu secret baru. Kunci tidak ditulis di repo.
- Status jalur instan tampil di panel lonceng. Bila ekstensi `pg_net` belum aktif, aktifkan di Dashboard database cloud: Database, Extensions, pg_net. Sampai saat itu kabar tetap masuk paling lambat 10 menit atau saat panel dibuka.

Uji: `npm run test:notif` (Worker) dan `supabase/tests/edu_notif_otomatis.sql` (setelah `stub_auth.sql` dan semua migrasi; hasil `NOTIF OTOMATIS: semua uji lulus`).

## Perbaikan tagihan (migrasi `20270105000000_edu_perbaikan_tagihan.sql`)

- `edu.order_json` mengembalikan rincian `items`, sehingga tab Tagihan dan faktur menampilkan isi paket. Halaman Akun juga tahan terhadap tagihan tanpa rincian, jadi aman bila web terbit lebih dulu.
- `edu.plans_json` mengembalikan `students_cap`. Kartu harga, keranjang, dan faktur menyebut "hingga 200 murid terdaftar", dan pesan penolakan Hadir menunjuk Lisensi Hadir untuk murid tanpa batas.
- Fungsi lama `edu_order_create` dihapus; semua pembelian lewat `edu_checkout`.
- Hak `truncate`, `references`, dan `trigger` pada tabel `public` dicabut dari `anon` dan `authenticated`.
- Uji: `npm run test:sql` (`supabase/tests/edu_perbaikan_tagihan.sql`) dan `npm run test:akun:e2e`.
- Mundur: jalankan ulang definisi `edu.order_json`, `edu.plans_json`, dan `hadir_student_limit` dari migrasi sebelumnya. Tidak ada data yang diubah.

## Ketahanan saat database cloud terganggu

- Token guru tetap diperiksa. Bila daftar kunci belum termuat, server menjawab 503 (coba lagi), bukan 401, sehingga guru tidak tampak keluar.
- Paket yang terakhir diketahui tetap dipakai: paket berbayar sampai 24 jam, lainnya sampai 1 jam. Sesudahnya server menjawab 503.
- Cadangan cloud, percobaan kuis, dan sesi Interaksi Kelas memeriksa batas di dalam perintah tulisnya. Dua perangkat yang menyimpan bersamaan: satu berhasil, yang lain diberi tahu ada versi lebih baru.
- Peta situs menjawab 503 dengan `Retry-After` bila database tidak tersedia.
- Uji: `npm run test:ketahanan`.

## Panel Kesehatan server

- `GET /api/admin/edu/health` (`worker/health.ts`), tampil di Edu PRO → Laporan → Kesehatan server (`web/src/admin/EduHealth.tsx`).
- **D1:** ukuran database (dari `meta.size_after` atau analitik Cloudflare) terhadap batas paket (`D1_LIMIT_MB` di `vars`, bawaan 500 MB), jumlah jawaban, sesi game, cadangan yang masih di D1, tautan murid, dan aktivitas 24 jam.
- **Database cloud:** ukuran database, 12 tabel terbesar, koneksi terhadap `max_connections`, kueri aktif terlama, rasio cache, jumlah akun dan pendaftar 24 jam, lewat `server_edu_report('health')` (hanya service_role).
- **Cloudflare (opsional):** permintaan dan galat Worker, CPU p99, kueri dan baris D1, ukuran D1, serta isi R2 selama 24 jam lewat GraphQL Analytics, disimpan 5 menit per isolate. Aktifkan dengan API token berizin **Account Analytics: Read** saja: `npx wrangler secret put CF_ANALYTICS_TOKEN` dan `npx wrangler secret put CF_ACCOUNT_ID`. `D1_DATABASE_ID` dan `R2_BUCKET` ada di `vars`.
- **Ambang:** ukuran D1 dan ukuran database cloud ≥ 70% peringatan, ≥ 85% kritis; D1 tidak bisa dibaca kritis; database cloud tidak bisa diperiksa peringatan; koneksi database cloud ≥ 80%; galat Worker > 2%; kueri aktif ≥ 30 detik; rasio cache < 95%; ≥ 300 pendaftar per hari; > 5000 kuis dimulai belum dikirim.
- **Batas mengikuti paket:** bawaan `D1_LIMIT_MB` dan `CLOUD_DB_LIMIT_MB` di `wrangler.jsonc` adalah 500, sesuai paket gratis. Bila sudah Workers berbayar isi `D1_LIMIT_MB` 10240, dan bila database cloud sudah berbayar isi `CLOUD_DB_LIMIT_MB` 8192, lalu deploy. Uji: `npm run test:kesehatan`.
- **Peringatan harian:** cron 02.00 WIB menulis satu notifikasi `health` per hari ke lonceng admin bila status bukan Sehat.
- **Tidak terpantau dari panel:** tagihan, egress, dan MAU database cloud butuh token akses pribadi akun penyedia yang berhak penuh atas semua proyek, jadi sengaja tidak disimpan di Worker. Pasang batas belanja dan notifikasi pemakaian di dasbor penyedia.

## Hapus akun

- Footer `/akun/` punya tautan merah **Hapus akun** (juga `/akun/#hapus-akun`). Jendelanya meminta ketik `HAPUS` dan menawarkan ekspor data dulu.
- `DELETE /api/edu/account` menghapus pengguna lewat API admin layanan akun (kunci rahasia Worker), lalu `purgeUser()` menghapus `edu_pages`, `edu_files`, `edu_docs`, `edu_grade_links`, pengumpul beserta jawaban dan konfigurasi kuis, `edu_usage`, `edu_ent`, serta objek R2-nya. Cron harian memakai `purgeUser()` yang sama.

## Sesi berakhir begitu Keluar (migrasi `20270110000000_edu_sesi_keluar.sql`)

Keluar menghapus sesi di layanan akun. Sejak migrasi ini, setiap permintaan guru juga memeriksa apakah sesinya masih ada.

- **Database:** `public.periksa_sesi()` dijalankan sebelum setiap permintaan API (`pgrst.db_pre_request` pada peran `authenticator`). Sesi yang tidak ada dijawab 401 dengan kode `EDU401`. Permintaan tanpa akun, permintaan server, dan token tanpa id sesi tidak diperiksa.
- **Worker:** `eduUser` memanggil `public.server_sesi` (hanya `service_role`) sesudah token lolos. Jawaban "masih masuk" diingat dua menit per salinan Worker, jadi `/api/edu/*` menolak sesi yang sudah keluar paling lama dua menit kemudian. Bila migrasi belum dipasang, database terganggu, atau jawaban lebih dari 2,5 detik, token tetap diterima sampai masa berlakunya habis.
- **Aplikasi:** jawaban 401 di `/akun/` dan Hadir memicu `periksaSesi()` (`web/src/lib/sesiAkun.ts`). Sesi yang masih sah disegarkan. Sesi yang dipastikan berakhir dihapus dari perangkat dan guru diminta masuk lagi. Bila balasannya tidak jelas, layanan akun ditanya dulu. Gangguan jaringan tidak mengeluarkan guru. Isian Hadir yang belum terkirim tetap disimpan di perangkat.
- **Beban:** satu pencarian kunci utama per permintaan database, dan paling banyak satu panggilan ringan per guru per dua menit dari tiap salinan Worker.
- **Hanya satu fungsi pra-permintaan** yang bisa dipasang per proyek. Migrasi berhenti dengan pesan bila sudah ada yang lain; panggil `public.periksa_sesi()` dari fungsi itu.
- **Mematikan:** `alter role authenticator reset pgrst.db_pre_request; notify pgrst, 'reload config';`
- **Memeriksa:** `select setconfig from pg_db_role_setting where setrole = 'authenticator'::regrole;`

Uji: `supabase/tests/edu_sesi_keluar.sql`, `npm run test:token`, `tests/e2e-sesi-keluar.mjs` (bagian dari `test:akun:e2e`).

## Uji akses pengunjung tanpa akun

Dua uji menjaga agar perubahan baru tidak membuka data ke pengunjung yang belum masuk. Keduanya memakai database lokal kosong dan berjalan otomatis di setiap PR.

- **Database cloud:** `supabase/tests/audit_anon.sql` (bagian dari `npm run test:sql`), 15 pemeriksaan. Isinya daftar fungsi yang boleh dipanggil pengunjung, hak tabel dan kolom, pembatas baris, jalur pencarian fungsi, serta masukan berbahaya ke semua fungsi antrean publik.
- **Server situs:** `npm run test:suntikan` (`tests/suntikan.mjs`, juga bagian dari `test:cepat`). Setiap masukan membawa penanda. Uji gagal bila penanda itu muncul di teks perintah D1, bukan sebagai isian, atau bila ada galat database, jawaban 500, atau HTML mentah.

**Menambah fungsi untuk pengunjung:** beri hak secara eksplisit di migrasi, lalu tambahkan namanya ke daftar di baris pertama `audit_anon.sql`. Fungsi yang tidak ada di daftar membuat uji gagal.
**Menambah alamat publik di Worker:** tambahkan alamatnya ke `tests/suntikan.mjs`. Nilai dari pengunjung selalu lewat `bind()`.
