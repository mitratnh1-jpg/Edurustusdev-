# Rutusdev Edu PRO

Paket berbayar untuk studio guru (Lesson Planner, Assessment Studio, Learning Media Studio, Quiz Studio, Worksheet Studio) dan Hadir. Semua dikelola dari satu halaman: **`/akun/`**.

## Satu pintu: `/akun/`

- **Belum masuk:** `/akun/` menampilkan katalog semua paket PRO (Studio, Complete, Sekolah 10/30, SADIRA PRO), formulir masuk/daftar (Google atau email + Turnstile), dan daftar versi gratis.
- **Hanya di sini ada formulir masuk.** Hadir, SADIRA PRO, dan tombol Cloud studio tidak punya layar masuk sendiri. Mereka mengarahkan ke `/akun/?next=<layanan>&pilih=<paket>` dan memakai sesi bersama (`localStorage` `sb-<ref>-auth-token`, satu domain).
- **Setelah masuk:**
  - Bila `pilih` adalah paket berbayar dan guru belum punya paket aktif, guru tetap di Paket & tagihan dengan kartu paket itu disorot. Ada spanduk "kembali ke <layanan>"; setelah paket aktif, guru diarahkan otomatis.
  - Bila tidak, guru langsung kembali ke `next`.
  - `next` hanya boleh salah satu jalur layanan yang dikenal (allowlist di `web/src/akun/lib.ts`). Tujuan lain diabaikan.
  - `next`/`pilih` disimpan di `sessionStorage`, jadi tetap ada setelah kembali dari Google.
- **Semua tagihan di satu halaman:** paket Edu PRO dan kuota SADIRA PRO (`teacher_billing`, `teacher_payment_create/submit/cancel`). Bagian SADIRA hanya memanggil database bila `edu_me().sadira.status = 'active'`.
- **Katalog publik:** `GET /api/edu/plans` mengambil `server_edu('plans')` lalu disimpan di cache Cloudflare 1 jam. Pengunjung anonim tidak menyentuh database.
- **Versi gratis tetap berdiri sendiri** tanpa akun: kelima studio dan SADIRA MANDIRI. Halaman PRO (`/akun/`, SADIRA PRO, Hadir) tidak menampilkan tombol donasi.

## Ruang kerja terintegrasi (khusus paket berbayar)

- **Hanya akun dengan paket aktif** (`entitlement.status = 'active'`, termasuk akses sementara) yang mendapat tab **Ruang kerja** di `/akun/`. Akun gratis hanya melihat Paket & tagihan, Keranjang, dan daftar aplikasi gratis mandiri.
- `/akun/#app/<slug>` membuka aplikasi dalam iframe layar penuh dengan bilah "← Ruang kerja". Aplikasi hanya terbuka bila paketnya mencakup aplikasi itu (`canOpen` di `web/src/akun/lib.ts`); aplikasi lain tampil **Terkunci** dengan tombol "Tambah ke keranjang".
- Iframe hanya pembungkus tampilan. Nilai berbayar (cadangan cloud, berkas, pengumpul hasil, Hadir tanpa batas kelas) tetap diperiksa di server per aplikasi (`canApp`, `canCollect`, `anyStudio` di `worker/edu.ts`, trigger `hadir_class_limit`). Pembeli ketengan Lesson Planner mendapat HTTP 402 bila menyimpan cadangan Quiz Studio.
- `web/public/edu-ruang.js` (dimuat di ketujuh aplikasi):
  - di dalam iframe akun: menandai `html.edu-ruang`, menyembunyikan tautan donasi, dan membuka tautan ke luar aplikasi di jendela atas (aplikasi lain → `/akun/#app/<slug>`);
  - di tingkat atas: bila petunjuk `localStorage edu.ruang` (ditulis `/akun/` hanya untuk akun berbayar, berlaku 30 hari) memuat aplikasi ini dan sesi ada, membuka `/akun/#app/<slug>`. Guru berbayar tidak dikembalikan ke halaman gratis. Tambahkan `?mandiri` untuk tetap membuka versi mandiri.
- Header: aplikasi hanya boleh dibingkai oleh domain sendiri (`frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`); `/akun/` sendiri tidak boleh dibingkai (`frame-ancestors 'none'`).

## Pembedaan paket PRO dan paket Free

- Istilah tetap di semua tools: **Paket PRO** (terintegrasi di Akun Rutusdev Edu) dan **Paket Free** (aplikasi mandiri). Kata "gratis" tidak dipakai di halaman PRO.
- Versi Free di tingkat atas menampilkan bilah `FREE` dari `edu-ruang.js` (tidak tampil di tautan murid yang memakai hash/query, dan tidak dicetak).
- Di ruang kerja akun, teks berkelas `edu-free` dan tombol donasi (`data-donasi`, tautan `/donasi/`) disembunyikan; teks berkelas `edu-pro` hanya tampil di sana. Bilah atas ruang kerja memberi label `PRO`.
- SADIRA tidak menampilkan harga di deskripsi: portal, tutorial, katalog (migrasi D1 0026), dan halaman Akun hanya menawarkan paket PRO dan paket Free. Nominal baru terlihat di tagihan kuota.

## Header seragam (`web/public/edu-head.css`)

- Semua tools memakai pola header SADIRA: logo Rutusdev Edu, garis pemisah, nama aplikasi dengan subjudul mono, lalu tombol aksi di kanan. Gaya warna dan tombol mengikuti Lesson Planner.
- Kelas: `eh-top`, `eh-nav`, `eh-brand` (`eh-logo` + `eh-mark` untuk layar ≤380 px), `eh-app`, `eh-sp`, `eh-acts`, `eh-btn` (`eh-pri`), `eh-pill`, `eh-tier`. Bantu: `eh-txt` (teks tombol disembunyikan ≤640 px), `eh-hide-sm`, `eh-hide-xs`.
- Versi Free menampilkan label `FREE` (`eh-tier eh-free`) yang menaut ke paket PRO di Akun.
- Di ruang kerja PRO, header Akun memuat nama aplikasi, label PRO, tombol Cloud, dan tombol kembali. Header aplikasi di dalam iframe hanya menampilkan aksi aplikasi, atau disembunyikan bila tidak ada aksi.

## Paket ketengan, keranjang, dan checkout

- Paket ketengan Rp50.000/bulan per aplikasi: `lesson`, `quiz`, `worksheet`, `assess`, `media`, `hadir` (`edu.plans.kind = 'app'`). Harga bisa diubah di `edu.plans`. Catatan: PRO Studio (Rp39.000) lebih murah dari satu ketengan studio; sesuaikan bila perlu.
- Semua paket bisa dibeli 1 bulan (×1), 6 bulan (×6), atau 12 bulan (×10).
- Keranjang disimpan di `localStorage edu.cart` (maks. 10 paket), bisa diisi sebelum masuk. Paket lengkap otomatis menghapus ketengan yang sudah tercakup; satu checkout hanya boleh satu paket sekolah.
- Checkout memanggil `edu_checkout(p_items, p_idempotency_key)`: satu tagihan, satu nominal transfer, banyak `edu.order_items`. Konfirmasi admin membuat satu langganan per item.
- **Akses sementara:** begitu guru menekan **Saya sudah transfer**, aplikasi di tagihan itu langsung terbuka selama 3 hari dari pengajuan tertua yang masih menunggu. Tidak berlaku bila dalam 60 hari terakhir ada tagihan yang ditolak. Tagihan yang sudah diajukan tidak bisa dibatalkan. Penolakan admin langsung mencabut akses (tembolok Worker dihapus untuk pengguna terkait).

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

| Kode | Nama | Bulanan | 6 bulan | 12 bulan (= 10 bulan) | Guru | Cadangan | Penyimpanan | Kiriman murid/bulan | Hadir |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `studio` | PRO Studio | Rp39.000 | Rp234.000 | Rp390.000 | 1 | 30 | 1 GB | 300 | 2 kelas |
| `complete` | PRO Guru Complete | Rp69.000 | Rp414.000 | Rp690.000 | 1 | 60 | 2 GB | 600 | Tanpa batas |
| `school10` | PRO Sekolah 10 | Rp599.000 | Rp3.594.000 | Rp5.990.000 | 10 | 60/guru | 2 GB/guru | 600/guru | Tanpa batas |
| `school30` | PRO Sekolah 30 | Rp1.599.000 | Rp9.594.000 | Rp15.990.000 | 30 | 60/guru | 2 GB/guru | 600/guru | Tanpa batas |

- Harga ada di tabel `edu.plans`, jadi bisa diubah dengan SQL tanpa deploy.
- Periode 1, 6, dan 12 bulan (12 bulan dihitung 10 bulan). Ada juga paket ketengan per aplikasi, lihat di atas.
- SADIRA PRO tetap terpisah: Rp50.000 per sesi antrean rapor.
- Tanpa paket, Hadir gratis untuk 2 kelas. Kelas ke-3 ditolak oleh trigger `hadir_class_limit`. Kelas yang sudah ada tidak pernah dihapus.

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

## Sekolah dan kursi

- Paket sekolah membuat sekolah dan langsung memberi kursi pertama kepada pemiliknya.
- Pemilik mengundang guru lewat email (`edu_seat_invite`). Undangan diterima otomatis saat guru itu membuka `/akun/` dengan email yang sama.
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
| `GET/POST /api/edu/files`, `DELETE /api/edu/files/:key` | Gambar, PDF, MP3 ≤ 10 MB ke R2; disajikan di `/media/edu/<kunci>` dengan cache immutable |
| `GET/POST /api/edu/collectors` | Pengumpul hasil |
| `GET /api/edu/collectors/:id/results` | Hasil murid |
| `POST /api/edu/collectors/:id/token`, `POST /api/edu/collectors/:id/active`, `DELETE /api/edu/collectors/:id` | Token admin baru, aktif/nonaktif, hapus |
| `POST /api/edu/q/:id` (publik) | Endpoint murid untuk kuis dan lembar kerja |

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

- Menghapus jawaban murid yang berumur lebih dari 180 hari.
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
- `supabase/tests/edu_pro_smoke.sql` di PostgreSQL 16: 30 pemeriksaan, antara lain tagihan, idempotensi, konfirmasi, kursi, masa tenggang, batas kelas Hadir, dan kode unik SADIRA.
