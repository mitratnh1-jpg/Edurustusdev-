# SADIRA — catatan teknis PRO dan MANDIRI

Acuan: *Spesifikasi Teknis SADIRA PRO dan MANDIRI* versi 1.0 (15 Desember 2026). Dokumen ini mencatat cara implementasi di repo, keputusan yang diambil, dan cara menguji.

## Peta berkas

| Bagian | Berkas |
| --- | --- |
| Portal pemilihan jalur | `web/public/tools/sadira/index.html`, `app.css`, `app.js` (launcher deployment MANDIRI di browser) |
| MANDIRI (Apps Script) | `web/public/tools/sadira/Code.gs`, `Index.html`, `Qr.html`, `README.md`, halaman HTML `panduan/index.html` |
| PRO frontend | `web/public/tools/sadira/pro/index.html`, `pro/app.js`, `pro/config.js` |
| PRO admin di /admin | `worker/sadira-admin.ts`, rute `/api/admin/sadira*` di `worker/admin.ts`, `web/src/admin/SadiraPro.tsx`, migrasi `supabase/migrations/20261216000000_sadira_pro_admin_server.sql`, uji `supabase/tests/sadira_pro_server_admin.sql` |
| PRO backend | `supabase/migrations/20261215000000_sadira_pro.sql` |
| Mode tiket | migrasi `supabase/migrations/20270101000001_sadira_mode_tiket.sql`, uji `supabase/tests/sadira_mode_tiket.sql`, `tests/e2e-sadira-mode.mjs` |
| Denyut antrean | `worker/sadira-pulse.ts` (`GET /api/sadira/pulse`), migrasi `supabase/migrations/20270101000000_sadira_pulse.sql`, uji `tests/sadira-pulse.mjs`, `tests/e2e-sadira-pulse.mjs`, `supabase/tests/sadira_pulse.sql` |
| Uji | `tests/sadira.mjs` (`npm run test:sadira`), `supabase/tests/stub_auth.sql`, `supabase/tests/sadira_pro_smoke.sql` |
| Katalog D1 | `migrations/0020_sadira_pro_mandiri.sql`, `docs/migrasi/0020_sadira_pro_mandiri.md` |
| Tutorial `/apps/sadira/` | `worker/app-tutorial.ts` |

## Prinsip pemisahan

- Portal tidak menyimpan data antrean dan tidak memanggil backend mana pun. Ia hanya menautkan ke `/tools/sadira/pro/` atau panduan MANDIRI.
- Tidak ada endpoint yang menggabungkan dua database. PRO hanya berbicara dengan Supabase; MANDIRI hanya dengan Apps Script milik guru.
- Kode bersama hanya tampilan (`app.css`) dan pembuat QR lokal (`/tools/worksheet-studio/qr.js`, disalin identik ke `Qr.html` untuk Apps Script; `tests/sadira.mjs` memastikan isinya sama).
- Proyek database cloud SADIRA PRO juga dipakai Hadir (`docs/HADIR.md`), dengan satu akun guru untuk keduanya. Rutusdev Edu adalah merek utama, sedangkan SADIRA dan Hadir adalah sub-produk. Tabel Hadir ada di skema `public` dengan RLS per guru dan tidak menyentuh skema `sadira`.
- Tidak ada `service_role` atau rahasia Apps Script di frontend. `pro/app.js` menolak berjalan bila `publishableKey` berupa `sb_secret_…` atau JWT dengan peran selain `anon`.

## SADIRA PRO

### Model data

Tabel berada di skema privat `sadira` yang **tidak** diekspos PostgREST. Client hanya dapat memanggil fungsi RPC di skema `public` yang berjalan `security definer` dengan `search_path = ''` dan memeriksa `auth.uid()`, peran, status akun, serta penugasan kelas di setiap panggilan. RLS tetap diaktifkan pada semua tabel dengan kebijakan `select` sebagai lapis pertahanan bila skema kelak diekspos; tidak ada hak tulis langsung untuk `anon`/`authenticated`.

Tabel mengikuti §3.4 spesifikasi: `schools`, `profiles`, `teacher_registrations`, `classes`, `teacher_assignments`, `queue_sessions`, `queue_tickets`, `queue_events`, `admin_audit_logs`. Tambahan:

- `queue_sessions.last_queue_number` sebagai counter atomik dan `max_tickets` sebagai kuota per sesi.
- `queue_session_codes` menyimpan kode sesi mentah agar guru yang ditugaskan dapat menampilkan ulang QR. Validasi publik memakai `event_code_hash`. Baris dihapus saat sesi ditutup.
- `queue_tickets.device_key_hash` untuk aturan satu tiket aktif per perangkat per sesi.
- `rate_limits` untuk pembatasan permintaan publik per sidik jari IP (di-hash).
- Konsistensi `school_id` dijaga foreign key komposit `(class_id, school_id) → classes(id, school_id)` pada `teacher_assignments` dan `queue_sessions`.

### Alokasi nomor

`public_ticket_create` mengunci baris sesi (`select … for update`), memeriksa status/kedaluwarsa/kuota/duplikasi, menaikkan `last_queue_number`, lalu memasukkan tiket dalam satu transaksi. Constraint `unique (session_id, queue_number)` menjadi pengaman terakhir. Browser tidak pernah menentukan nomor. Uji 40 pendaftaran paralel menghasilkan nomor 1–40 tanpa duplikat.

### API (RPC)

| Spesifikasi §3.7 | RPC | Akses |
| --- | --- | --- |
| register-teacher | `register_teacher` (+ trigger profil `pending` saat signup) | Pengguna login; peran/status tidak bisa diatur dari form |
| admin-review-registration | `admin_review_registration` | Super admin + MFA (`aal2`) |
| teacher-session-create | `teacher_session_create` | Guru aktif pada kelas yang ditugaskan |
| public-session-info | `public_session_info` | Publik dengan kode sesi |
| public-ticket-create | `public_ticket_create` | Publik dengan kode sesi |
| public-ticket-status | `public_ticket_status` | Pemegang token tiket |
| (mode tiket) | `teacher_session_set_mode`, `public_ticket_set_label` | Guru aktif pada kelas sesi; pemegang token tiket |
| (denyut) | `public_session_pulse` lewat Worker `/api/sadira/pulse` | Publik dengan id sesi; hanya nomor dan status |
| teacher-call-next / update-ticket | `teacher_call_next`, `teacher_update_ticket` | Guru aktif pada kelas sesi |
| close-session | `close_session` | Guru berwenang atau super admin + MFA |

Tambahan: `my_profile`, `teacher_dashboard`, `teacher_session_detail`, `teacher_session_set_status`, `admin_overview`, `admin_school_save`, `admin_class_save`, `admin_set_account_status`, `admin_assign_class`, `admin_purge_old_data`. Semua operasi admin menulis `admin_audit_logs`.

**Mengapa RPC, bukan Edge Function:** seluruh operasi sensitif sudah berjalan di server PostgreSQL dengan JWT yang diverifikasi PostgREST, tanpa membutuhkan `service_role`. Ini memenuhi §3.5 (validasi JWT dan kewenangan sebelum operasi admin, kunci rahasia tidak di browser) dengan permukaan serangan dan biaya operasional lebih kecil. Edge Function dapat ditambahkan kelak untuk integrasi pihak ketiga (misalnya notifikasi) tanpa mengubah skema.

### Keamanan

- Super admin hanya dibuat melalui SQL (lihat langkah penerapan). Pendaftaran publik selalu `teacher` + `pending`.
- Admin wajib MFA TOTP: `sadira.require_admin()` menolak JWT tanpa `aal = aal2`. Frontend memandu pendaftaran dan verifikasi faktor.
- Token tiket 32 byte acak (`gen_random_bytes`), hanya hash SHA-256 yang disimpan. Kode sesi 12 karakter dari alfabet tanpa huruf/angka mirip.
- Batas permintaan: percobaan kode sesi salah 20 per 10 menit per IP per sesi; token salah 30 per 10 menit per IP; pembuatan tiket 60/menit per IP; info sesi 300 per 10 menit per IP per sesi; cek status 30/menit **per tiket** (sejak migrasi denyut; sebelumnya 120/menit per IP sehingga satu Wi-Fi sekolah berbagi kuota); denyut 300/menit per IP di Worker. Ember batas database memang per IP lewat `sadira.client_fingerprint()`, bukan global. Batas longgar karena banyak orang tua memakai Wi-Fi sekolah dengan IP yang sama; yang ketat hanya percobaan salah.
- Realtime database tidak dipakai; pembaruan otomatis memakai denyut (lihat bagian berikut). Tidak ada nama orang tua/murid yang dipublikasikan; nama orang tua / wali (≤ 40 karakter) hanya terlihat guru kelas untuk memanggil antrean dan rekap kehadiran.
- Token login disimpan di `sessionStorage` (hilang saat tab ditutup). Parameter QR dan tiket memakai fragmen URL (`#s=…&k=…`, `#t=…`) sehingga tidak terkirim ke server atau log akses.

### Harga, kuota, dan pembayaran PRO

Migrasi `supabase/migrations/20261217000000_sadira_pro_billing.sql`.

- **Harga:** `sadira.price_per_use()` = Rp50.000. **Satu penggunaan = satu sesi antrean pengambilan rapor untuk satu kelas** (satu baris `queue_sessions`). Jumlah tiket per sesi tetap dibatasi `max_tickets`, bukan oleh kuota bayar.
- **Sesi pertama gratis per guru** (juga pengguna Free): dicatat di `sadira.free_uses`, tidak memotong kuota sekolah; atur jumlahnya di `edu.meta` kunci `sadira_free`.
- **Kuota per sekolah**, bukan per guru, sehingga semua guru yang ditugaskan di sekolah memakai saldo yang sama. Saldo = `sum(delta)` dari `sadira.credit_ledger` (buku besar hanya-tambah). Jenis baris: `purchase` (+jumlah, `order_id` unik), `grant` (+jumlah, `grant_key` unik), `use` (−1, `session_id` unik). Constraint unik membuat satu tagihan tidak bisa dikreditkan dua kali dan satu sesi tidak bisa memotong kuota dua kali, bahkan bila fungsi dipanggil bersamaan.
- **Tagihan** (`sadira.payment_orders`): kode `SDR-XXXXXX`, jumlah 1–20, nominal `jumlah × 50.000 + kode unik 1–499` (500–999 dipakai tagihan Edu PRO, jadi nominal kedua produk tidak bentrok). Indeks unik parsial pada `total_amount` untuk status `pending`/`submitted` menjamin tidak ada dua tagihan terbuka bernominal sama, jadi admin cukup mencocokkan nominal mutasi. Tagihan `pending` kedaluwarsa 72 jam (diperbarui malas saat data dibaca, tanpa cron). Maksimal 3 tagihan terbuka per sekolah dan 10 pembuatan tagihan per jam per guru.
- **Rekening:** rekening bank admin Rutusdev Edu (sama dengan halaman donasi). Rinciannya hanya ditampilkan di tagihan pada Panel guru (`pro/app.js`), tidak di katalog, portal, atau tutorial; database tidak menyimpannya.

Idempotensi (tidak saling menimpa):

| Operasi | Kunci | Perilaku bila diulang |
| --- | --- | --- |
| `teacher_payment_create(p_school_id, p_quantity, p_idempotency_key)` | `unique (requested_by, idempotency_key)` | Mengembalikan tagihan yang sama (`replayed: true`); jumlah baru diabaikan |
| `teacher_session_create(…, p_idempotency_key)` | `unique (created_by, create_key)` + `pg_advisory_xact_lock` per sekolah | Mengembalikan sesi yang sama tanpa memotong kuota lagi |
| `teacher_payment_submit(order_id, nama, tanggal)` | baris dikunci `for update` | Tetap `submitted`; `submitted_at` pertama dipertahankan |
| `teacher_payment_cancel(order_id)` | status | Sudah batal → `already: true` |
| `payment_confirm` (admin) | `for update` + `credit_ledger.order_id` unik + `on conflict do nothing` | Sudah lunas → `already: true`, kuota tidak bertambah |
| `grant_credit` (admin) | `credit_ledger.grant_key` unik | Kunci sama → `already: true` |

`payment_confirm` wajib membawa `expected_total` yang harus sama dengan nominal tagihan, sehingga admin yang membuka data usang tidak mengonfirmasi tagihan yang salah. Pembuatan sesi mengunci dompet sekolah dengan advisory lock sebelum memeriksa saldo, sehingga 12 permintaan serentak pada saldo 3 menghasilkan tepat 3 sesi (diuji).

Browser membuat kunci 128 bit (`crypto.getRandomValues`) per formulir dan menyimpannya di `sessionStorage` (`sadira_pro_keys`) sampai server menjawab sukses. Bila koneksi putus lalu guru menekan tombol lagi, kunci yang sama dikirim ulang. Panel `/admin` membuat kunci baru untuk setiap pemberian kuota manual setelah sukses.

Alur guru: Panel guru → **Kuota dan pembayaran** → **Beli kuota lewat transfer bank** → isi jumlah → **Buat tagihan transfer** → transfer nominal persis dengan berita `SDR-…` → **Saya sudah transfer** (nama pengirim dan tanggal). Alur admin: `/admin` → SADIRA PRO → **Pembayaran Bank Mandiri** → ketik nominal dari mutasi di kotak cari → **Konfirmasi lunas** atau **Tolak** (wajib alasan). Dasbor dan lencana menu ikut menghitung pembayaran yang menunggu verifikasi. Panel Admin Pusat cadangan di halaman PRO tidak memuat pembayaran; verifikasi pembayaran hanya lewat `/admin` agar tercatat atas email Access.

Retensi `admin_purge_old_data` menghapus sesi lama, tetapi baris `use` di buku besar tetap ada (`session_id` tanpa foreign key), sehingga saldo tidak berubah.

### Admin Pusat lewat panel /admin (satu login)

Verifikasi guru, sekolah, kelas, penugasan, dan retensi dikelola dari menu **Aplikasi → SADIRA PRO** di panel `/admin`. Login cukup sekali lewat Cloudflare Access. Panel Admin Pusat di halaman PRO (login Supabase + MFA) tetap ada sebagai cadangan.

Alur:

1. Browser admin memanggil `/api/admin/sadira`, `/api/admin/sadira/summary`, atau `POST /api/admin/sadira` dengan `{ action, args }`.
2. Worker memverifikasi JWT Cloudflare Access (fail-closed), mewajibkan peran `admin` (editor ditolak), memeriksa Origin dan `X-Requested-With` untuk POST, menerapkan `RATE_LIMITER_ADMIN`, lalu memvalidasi aksi dari daftar tetap (`school_save`, `class_save`, `review_registration`, `set_account_status`, `assign_class`, `purge_old_data`, `payment_confirm`, `payment_reject`, `grant_credit`) beserta UUID, panjang teks, format kode sekolah, dan tahun ajaran.
3. Worker memanggil RPC `public.server_admin(p_actor_email, p_action, p_args)` dengan secret key Supabase dan batas waktu 8 detik. Pesan kesalahan teknis dari database disamarkan; hanya pesan validasi buatan sendiri yang diteruskan.
4. `server_admin` hanya bisa dijalankan peran `service_role` (grant dan pemeriksaan JWT di dalam fungsi). Fungsi ini menyimpan email admin dalam pengaturan transaksi `sadira.actor_email`, lalu memanggil fungsi `admin_*` yang sudah ada. `sadira.require_admin()` menerima konteks server ini; jalur pengguna biasa tetap wajib `super_admin` + `aal2`. Pengguna yang memalsukan `sadira.actor_email` tetap ditolak karena perannya bukan `service_role`.
5. Audit Supabase (`admin_audit_logs.actor_email`) dan log aktivitas D1 (`sadira:<aksi>`) mencatat email Access.

Notifikasi: saat panel `/admin` dibuka, aplikasi meminta `sadira/summary` sekali (tanpa polling). Dasbor menampilkan kartu "SADIRA PRO: N pendaftar menunggu verifikasi" dengan tombol **Tinjau pendaftar**, dan menu SADIRA PRO diberi lencana angka. Ringkasan dimuat ulang setelah setiap aksi.

Pemasangan:

1. Jalankan `supabase/migrations/20261216000000_sadira_pro_admin_server.sql` lalu `20261217000000_sadira_pro_billing.sql` di Supabase → SQL Editor (setelah migrasi `20261215000000`).
2. Supabase → Project Settings → API Keys → buat **secret key** (`sb_secret_…`). Kunci ini melewati RLS, jadi hanya disimpan sebagai secret Worker, tidak pernah di repo, `wrangler.jsonc`, atau browser.
3. Simpan dua secret Worker:
   ```bash
   npx wrangler secret put SADIRA_DB_URL
   npx wrangler secret put SADIRA_DB_SECRET
   ```
   Isi pertama `https://<ref>.supabase.co`, kedua secret key. Bisa juga lewat Cloudflare → Workers → edurustusdev → Settings → Variables and Secrets (tipe Secret).
4. Perkuat aplikasi Cloudflare Access untuk `/admin*` dan `/api/admin*`: login Google dengan verifikasi 2 langkah aktif, atau OTP email, dan masa sesi singkat (misalnya 8–24 jam). Access kini menjadi satu-satunya gerbang Admin Pusat.
5. Buka `/admin/#/sadira_pro`. Bila muncul "SADIRA PRO belum dihubungkan", periksa langkah 1–3.

Rotasi: bila secret key terpapar, buat kunci baru di Supabase, perbarui `SADIRA_DB_SECRET`, lalu hapus kunci lama.

### Penerapan PRO (urutan)

1. Buat proyek Supabase **produksi** terpisah dari proyek pengembangan/uji.
2. Terapkan `supabase/migrations/20261215000000_sadira_pro.sql` dengan `supabase db push` atau tempel di SQL Editor.
3. Authentication → URL Configuration: Site URL `https://edu.rutusdev.com/tools/sadira/pro/`, tambahkan URL yang sama ke Redirect URLs. Aktifkan konfirmasi email.
4. Authentication → MFA: aktifkan TOTP.
5. Daftar akun admin melalui halaman PRO, konfirmasi email, lalu di SQL Editor:
   ```sql
   update sadira.profiles set role = 'super_admin', account_status = 'active'
   where user_id = (select id from auth.users where email = 'email-admin@domain');
   ```
6. Isi `apiUrl` di `web/public/tools/sadira/pro/config.js` dengan URL proyek (`https://<ref>.supabase.co`) dan **publishable/anon key**. Jangan pernah memasukkan `service_role`/secret key. CSP aset statis (`web/public/_headers`) mengizinkan `https://*.supabase.co`; persempit ke host proyek bila sudah pasti.
7. Aktifkan Turnstile untuk masuk, daftar, dan pemulihan kata sandi:
   1. Cloudflare → Turnstile → Add widget. Hostname `edu.rutusdev.com` (tambahkan host staging bila ada), mode **Managed**. Catat site key dan secret key.
   2. Supabase → Authentication → Attack Protection → **Enable Captcha protection** → provider **Turnstile**, tempel **secret key** di sana. Secret key hanya disimpan di Supabase, tidak pernah di repo.
   3. Isi `turnstileSiteKey` di `pro/config.js` dengan **site key** (publik). Urutan aman: isi site key dan deploy dulu, baru aktifkan captcha di Supabase. Bila captcha Supabase aktif sementara site key kosong, login dan pendaftaran akan ditolak.
   4. Masuk, daftar, dan pemulihan kata sandi kini hanya ada di `/akun/` (lihat `docs/EDU-PRO.md`), yang memuat Turnstile dan mengirim token sebagai `captchaToken`. `pro/app.js` tidak lagi punya layar masuk.
8. Login Google: diatur sekali untuk seluruh Akun Rutusdev Edu.
   1. Google Cloud Console → OAuth client ID tipe **Web application**, Authorized redirect URI `https://<ref>.supabase.co/auth/v1/callback`.
   2. Supabase → Authentication → Sign In / Providers → **Google** → aktifkan, tempel Client ID dan Client secret (secret hanya di Supabase).
   3. Redirect URLs cukup berisi `https://edu.rutusdev.com/akun/`.
   4. Alur: SADIRA PRO tanpa sesi mengalihkan ke `/akun/?next=/tools/sadira/pro/&pilih=sadira`. Setelah masuk, guru kembali ke SADIRA PRO. `pro/app.js` memakai sesi login bersama (`localStorage` kunci `sb-<ref>-auth-token`) dan menulis ulang token yang diperbarui ke kunci yang sama. Tautan orang tua (`#s=…&k=…`, `#t=…`) tetap publik tanpa login.
   5. Pembelian kuota dan riwayat tagihan SADIRA PRO ada di `/akun/` → Paket & tagihan → SADIRA PRO. Panel guru SADIRA hanya menampilkan sisa kuota dan tombol "Beli kuota di Akun".
9. Terapkan `supabase/migrations/20270101000000_sadira_pulse.sql` (denyut dan batas cek status per tiket), lalu `20270101000001_sadira_mode_tiket.sql` (mode tiket dan idempotensi). Worker membaca `SADIRA_DB_URL` (secret yang sudah ada) dan var publik `SADIRA_PUBLIC_KEY` di `wrangler.jsonc`, serta binding `RATE_LIMITER_PULSE` (namespace 2009). Bila migrasi belum diterapkan, denyut gagal dan klien tetap bisa memakai tombol Perbarui status.
10. Siapkan backup (Point-in-Time Recovery atau `pg_dump` terjadwal), pemantauan kuota, dan prosedur insiden. Rotasi kunci bila terpapar.
11. Jalankan uji beban pendaftaran bersamaan pada staging sebelum hari pengambilan rapor.

Rollback skema (hanya di proyek uji atau bila belum ada data nyata): `drop schema sadira cascade;` lalu hapus fungsi `public.public_*`, `public.teacher_*`, `public.admin_*`, `public.my_profile`, `public.register_teacher`, `public.close_session`, dan trigger `sadira_on_auth_user_created` pada `auth.users`.

## SADIRA MANDIRI

Lihat `web/public/tools/sadira/README.md` untuk instalasi pengguna. Catatan teknis:

- Template versi 2.0.0 memakai sheet CONFIG, CLASSES, SESSIONS, TICKETS, EVENTS sesuai §4.3. Sheet versi 1 tidak disentuh.
- Parameter Web App dibaca dengan `google.script.url.getLocation` dan tautan tiket diperbarui dengan `google.script.history.replace`, karena halaman Apps Script berjalan di iframe sandbox (versi 1 salah membaca `location.search`).
- Penguncian nomor memakai `LockService.getScriptLock()` dengan `tryLock(20000)`; `last_queue_number` dinaikkan di dalam kunci.
- Fungsi publik membungkus error internal menjadi pesan umum (`safe_`/`guard_`).
- `initializeApp` publik hanya berjalan bila pengguna aktif sama dengan pemilik skrip, sehingga tidak dapat dipicu pengunjung anonim.

## Keputusan §9 yang dipakai sebagai default

| Pertanyaan | Default implementasi |
| --- | --- |
| Satu guru banyak kelas | Ya (PRO: `teacher_assignments`; MANDIRI: satu PIN mengelola semua kelas di deployment) |
| Satu kelas banyak guru | Ya pada PRO; semua guru yang ditugaskan berhak memanggil. Aturan koordinator ditetapkan sekolah secara operasional |
| Data orang tua | Nama orang tua / wali ≤ 40 karakter (wajib di formulir PRO) + persetujuan privasi |
| Tiket ganda | Satu tiket aktif per perangkat per sesi (MANDIRI dapat dimatikan lewat `app_settings`) |
| Masa berlaku sesi/QR | Default 8 jam, dapat diubah 1–24 jam per sesi |
| Paket PRO | Rp50.000 per penggunaan (1 sesi antrean satu kelas), bayar transfer Bank Mandiri dengan kode unik |
| Update template MANDIRI | Ganti berkas → Inisialisasi (menambah kolom tanpa menghapus) → deploy versi baru pada deployment yang sama |

## Status kriteria penerimaan §10

| Kode | Status |
| --- | --- |
| AC-01 | Portal menampilkan dua pilihan dengan perbandingan singkat |
| AC-02 | Registrasi, verifikasi admin, dan login Supabase tersedia; perlu proyek Supabase dan `config.js` terisi |
| AC-03 | Diuji di PostgreSQL lokal: guru tidak bisa membuat sesi kelas lain atau mengubah peran sendiri |
| AC-04 | MANDIRI berjalan di akun Google guru tanpa akun PRO |
| AC-05 | MANDIRI tidak memiliki kode yang menghubungi Supabase |
| AC-06 | Kedua jalur: buat sesi, tiket unik, panggil, tutup (diuji `tests/sadira.mjs` dan smoke SQL) |
| AC-07 | Orang tua memakai QR dan tiket tanpa akun |
| AC-08 | Tidak ada secret server di browser; hanya publishable key |
| AC-09 | Responsif, state loading/kosong/error, status berlabel teks |
| AC-10 | Retensi, cadangan, kuota, dan pemulihan didokumentasikan di sini dan di README MANDIRI |

## Istilah di halaman publik

Teks yang dibaca guru, orang tua, dan admin (portal, halaman PRO, panduan, katalog, tutorial, panel `/admin`) memakai istilah "database cloud" atau "database SADIRA PRO", tidak menyebut nama penyedia. Nama penyedia hanya muncul di dokumen teknis ini, nama folder `supabase/`, dan validasi host di kode. Variabel Worker memakai nama umum `SADIRA_DB_URL` dan `SADIRA_DB_SECRET`; `config.js` memakai `apiUrl`.

## Tampilan

Portal `/tools/sadira/` dan halaman PRO memakai tema Lesson Planner (Perangkat Ajar Terpadu): latar `#fcfbfa`, obsidian `#080B14`, biru `#0369A1`, aksen langit `#38BDF8`, garis `#e5e0da`; font Space Grotesk (judul), Inter (isi), JetBrains Mono (label). Header berupa bilah terang melayang berisi logo `/logo-rutusdev-edu.png` dan nama aplikasi. Hero gelap berlatar titik. Layar masuk/daftar PRO berupa kartu terbelah: formulir dengan logo Rutusdev Edu di satu sisi dan panel biru melengkung berisi ajakan beralih (daftar ↔ masuk) di sisi lain. Panel bergeser ke sisi berlawanan saat mode berganti (animasi dimatikan bila `prefers-reduced-motion`). Di layar ≤ 720 px panel biru turun ke bawah formulir. Footer gelap bersudut atas 28 px meniru `AppFooter.tsx`: pill "developed by @hndx07" ke rutusdev.com, teks gratis/open source dengan tautan privasi, dan satu tombol "Free to donate" ke `/donasi/` (halaman statis tidak bisa membuka modal donasi React). Semua gaya ada di `app.css`; tidak ada gaya inline sehingga CSP `style-src 'self' https://fonts.googleapis.com` tetap terpenuhi.

`Index.html` MANDIRI berjalan di Google Apps Script, jadi paletnya diselaraskan tanpa memuat font atau CSS dari situs. Di bagian bawah ada footer Rutusdev Edu seperti pada kuis HTML Quiz Studio: pita gelap berisi logo (PNG yang disematkan sebagai data URI, sama dengan `quiz-studio/engine.js`), tautan "</> developed by @hndx07" ke rutusdev.com, dan "♡ Donasi" ke `/donasi/`. Kedua tautan dibuka di tab baru, dan footer disembunyikan saat dicetak. Halaman tetap berdiri sendiri tanpa permintaan jaringan tambahan.

## Berkas sumber dan panduan

- Langkah 2 instalasi di portal punya tombol **Salin kode** dan **Unduh** untuk `Code.gs`, `Index.html`, dan `Qr.html`. `app.js` mengambil berkas dengan `fetch` dari origin sendiri, memastikan isinya cocok (penanda `function doGet`, `google.script.run`, `window.QSQR`), lalu menyalin ke clipboard atau mengunduh sebagai Blob `text/plain;charset=utf-8`. Pengguna tidak lagi membuka kode mentah di tab browser.
- `web/public/_headers` memberi `Content-Type: text/plain; charset=utf-8`, `Content-Disposition: attachment`, dan `X-Robots-Tag: noindex` untuk ketiga berkas dan `README.md`, sebagai cadangan bila berkas dibuka langsung. Sebelumnya README tampil dengan huruf rusak karena tidak ada charset.
- `panduan/index.html` adalah versi HTML dari `README.md`, dirender dengan `shared/md.ts` lalu dibungkus header dan footer SADIRA. Bila README berubah, render ulang bagian isinya agar kedua berkas tetap sama.
- Migrasi `0022` menambahkan harga dan cara bayar PRO ke teks katalog dan menghapus nama penyedia database dari teks publik.
- Migrasi `0021` menulis ulang teks katalog dengan `char(10)` karena baris baru pada migrasi 0020 hilang ketika SQL ditempel di Console D1.

## Cara menguji

- `npm run test:sadira` — logika Code.gs dengan tiruan layanan Google, sintaks skrip `Index.html`, `app.js`, `pro/app.js`, dan kesamaan `Qr.html`.
- PostgreSQL 15+ lokal:
  ```
  createdb sadira_test
  psql -d sadira_test -v ON_ERROR_STOP=1 -f supabase/tests/stub_auth.sql
  psql -d sadira_test -v ON_ERROR_STOP=1 -f supabase/migrations/20261215000000_sadira_pro.sql
  psql -d sadira_test -v ON_ERROR_STOP=1 -f supabase/migrations/20261216000000_sadira_pro_admin_server.sql
  psql -d sadira_test -v ON_ERROR_STOP=1 -f supabase/migrations/20261217000000_sadira_pro_billing.sql
  psql -d sadira_test -f supabase/tests/sadira_pro_smoke.sql
  psql -d sadira_test -f supabase/tests/sadira_pro_server_admin.sql
  psql -d sadira_test -f supabase/tests/sadira_pro_billing.sql
  ```
  Sebelum dua berkas uji terakhir, buat peran `service_role` dan beri `usage` pada skema `auth` dan `extensions`. `sadira_pro_billing.sql` memeriksa: sesi tanpa kuota ditolak, tagihan dengan kunci sama tidak berlipat, submit ulang idempoten, nominal salah ditolak, konfirmasi ulang tidak menambah kuota, kuota manual dengan kunci sama hanya sekali, sesi dengan kunci sama tidak memotong kuota lagi, dan batas 3 tagihan terbuka.
  Hasil yang diharapkan: admin tanpa MFA ditolak, kelas sekolah lain ditolak saat persetujuan, guru pending/lain ditolak, kode salah ditolak, tiket duplikat perangkat ditolak, kuota penuh ditolak, transisi status tidak sah ditolak, sesi dijeda/ditutup menolak tiket, dan pembatasan percobaan kode salah aktif.
- Denyut: `npm run test:pulse` (Worker: cache, gabungan permintaan, kunci publik, 400/405/429/502/503) dan `supabase/tests/sadira_pulse.sql` setelah semua migrasi (tanpa nama, versi, kedaluwarsa, batas per tiket). E2E opsional dengan Playwright: `node tests/e2e-sadira-pulse.mjs` dan `node tests/e2e-sadira-mode.mjs` (mode Langsung sekali scan, muat ulang/scan ulang/galat jaringan/dua tab tetap satu nomor, mode nama tanpa ambil otomatis, guru memilih dan mengganti mode, ketukan ganda Panggil). Mode tiket diuji juga oleh `supabase/tests/sadira_mode_tiket.sql`. (jeda 15/5/3 detik, tab tersembunyi tanpa permintaan, getar saat dipanggil, berhenti di status akhir dan saat rute berganti, guru memuat detail hanya saat berubah, wake lock).
- Uji konkurensi: buat sesi berkuota besar, jalankan 40 proses `psql` paralel yang memanggil `public_ticket_create`, lalu periksa `count(*) = count(distinct queue_number)`.

## Antrean otomatis tanpa muat ulang (denyut)

- **Denyut** `GET /api/sadira/pulse?s=<id sesi>` berisi `{ok, status, v, n, waiting[], called[], serving[]}`: status sesi (dihitung `expired` bila lewat waktu), versi `v` (waktu ubah tiket terakhir dalam milidetik), jumlah tiket, dan **hanya nomor antrean** per status. Tanpa nama, label, token, atau id tiket. Jangan menambahkan nama atau label ke denyut.
- Worker (`worker/sadira-pulse.ts`) memakai **kunci publik** (`SADIRA_PUBLIC_KEY`, publishable key yang sama dengan `pro/config.js`), bukan `SADIRA_DB_SECRET`. Respons ke browser `Cache-Control: no-store` dan `noindex`. Di sisi Worker ada memo 3 detik per isolate, penggabungan permintaan yang sedang berjalan, dan cache edge (`caches.default`, 3 detik) per sesi, sehingga ratusan orang tua dalam satu sesi tetap menjadi paling banyak sekitar 20 panggilan database per menit per pusat data Cloudflare. Batas longgar `RATE_LIMITER_PULSE` 300/menit per IP. Melewati `appGuard` seperti API lain.
- **Klien** (`pro/app.js`, helper `poller`): `setTimeout` berantai dengan jitter 0–20%, berhenti saat tab tersembunyi dan langsung menyegarkan saat tab terlihat lagi, kembali online, atau halaman dipulihkan dari bfcache. Saat gagal, jeda berlipat sampai 60 detik. Berhenti saat rute berganti, status akhir, atau setelah 6 jam.
- **Orang tua** (`#t=…`): satu `public_ticket_status` saat dibuka, lalu denyut. Posisi = jumlah nomor menunggu yang lebih kecil + 1, nomor dipanggil = nomor terbesar di `called` + `serving`. Jeda 15 detik bila posisi > 10, 5 detik bila ≤ 10, 3 detik saat dipanggil/dilayani. Saat nomor keluar dari daftar atau sesi ditutup/kedaluwarsa, `public_ticket_status` dipanggil sekali untuk status akhir, lalu berhenti. Saat berubah menjadi **Dipanggil**: getar `[200,100,200]`, bunyi pendek WebAudio (dibuka oleh tombol Ambil nomor antrean atau sentuhan pertama di halaman tiket), dan judul tab berkedip sampai jendela difokus. Tombol **Perbarui status** tetap ada. Tiket yang dibuka di perangkat lain mendapat id sesi dari `public_ticket_status` (`session_id`).
- **Guru** (Kelola sesi): denyut tiap 5 detik selama terlihat. `teacher_session_detail` hanya dipanggil bila `status`, `n`, atau `v` berubah, dengan jeda 1,5 detik, tanpa menggulir halaman. Setelah aksi guru, data dimuat seketika. Screen Wake Lock aktif selama halaman antrean terlihat, dilepas saat tersembunyi, diabaikan bila browser tidak mendukung.
- Tab tersembunyi atau layar HP terkunci tidak mengirim permintaan, jadi getar/bunyi hanya terjadi saat halaman tiket terbuka. Halaman tiket memberi tahu bahwa status diperbarui otomatis.

## Dua cara ambil nomor dan idempotensi

- Guru memilih **Cara ambil nomor** per sesi saat membuat sesi, dan bisa menggantinya di Kelola sesi:
  - **Dengan nama** (bawaan): orang tua mengisi nama sebelum mendapat nomor.
  - **Langsung (sekali scan)**: nomor keluar otomatis setelah pemberitahuan privasi singkat.
- Mode disimpan di server (`queue_sessions.ticket_mode`), bukan di tautan, jadi mode Dengan nama tidak bisa dilewati dengan mengubah URL. QR sama untuk kedua mode, dan perubahan mode berlaku untuk tiket berikutnya.
- `teacher_session_create` tidak diubah. Bila pilihan Langsung gagal disimpan, sesi tetap Dengan nama dan guru melihat peringatan.
- `public_ticket_create` (tanda tangan sama):
  - Mode Dengan nama menolak nama kosong. Mode Langsung mewajibkan kunci perangkat (`deviceKey()` di `localStorage`).
  - **Idempoten per perangkat:** bila perangkat sudah punya tiket aktif di sesi itu, server membuat token baru untuk tiket yang sama dan membalas `existing:true` dengan nomor yang sama. `last_queue_number` tidak naik, dan token lama tidak berlaku lagi. Penguncian baris sesi menyerialkan permintaan ganda.
  - Tiket lama tetap bisa diambil ulang walau sesi dijeda. Tiket baru hanya untuk sesi `open`.
  - Bila percobaan ulang membawa nama dan tiket belum bernama, namanya diisi.
- Batas pembuatan tiket kini 120/menit per sesi (per IP, karena ember memakai `client_fingerprint`). Sebelumnya 60/menit per IP untuk semua sesi.
- `public_ticket_set_label`: orang tua mode Langsung bisa mengisi **Nama wali (untuk rekap kehadiran)** di halaman tiket. Token diperiksa, hanya untuk tiket aktif, nama dibersihkan (≤ 40 karakter), idempoten, dibatasi 20/menit per tiket. Nama kosong ditolak agar mode Dengan nama tidak bisa dikosongkan.
- Klien orang tua:
  - Tiket aktif yang tersimpan untuk sesi itu langsung dibuka tanpa memanggil server. Tiket selesai atau dibatalkan ditandai `done`.
  - Mode Langsung memanggil `public_ticket_create` sekali, sekitar 1 detik setelah halaman terlihat. Tidak otomatis bila `navigator.webdriver`; galat jaringan diulang paling banyak 2 kali.
  - Kunci `localStorage` singkat mencegah dua tab mengirim bersamaan. Bila token sebuah tab sudah diganti tab lain, halaman tiket pindah ke token terbaru.
  - Bila tiket tidak ditemukan, tersedia tombol **Buka ulang nomor antrean**, yang memakai kunci perangkat yang sama sehingga nomornya tetap.
- Guru: tombol Panggil, aksi tiket, Jeda, Ganti mode, dan Tutup dikunci (`busy`) sampai respons datang. `teacher_call_next` sudah menolak memanggil nomor kedua selama masih ada yang dipanggil/dilayani, jadi parameter `p_expect` tidak ditambahkan (menambah parameter membuat panggilan lama dengan satu argumen ambigu).

## Dampak beban

Halaman PRO dan MANDIRI adalah aset statis. Pembayaran tidak menambah endpoint publik atau cron: guru memanggil RPC database langsung, dan panel `/admin` hanya memanggil `/api/admin/sadira` saat admin membuka atau menekan tombol. Kedaluwarsa tagihan diperbarui saat data dibaca. Beban MANDIRI di kuota Google pemilik deployment.

Denyut PRO (perkiraan satu sesi 300 orang tua, semua layar menyala, terburuk):

| Bagian | Perkiraan |
| --- | --- |
| Database cloud | ≤ ~20 `public_session_pulse`/menit per sesi per pusat data (cache 3 detik), ditambah satu `public_ticket_status` per tiket di akhir dan `teacher_session_detail` hanya saat ada perubahan. Kueri denyut memakai indeks `queue_tickets(session_id, status)`. |
| Permintaan Worker | ~290 × 4/menit + ~10 × 12/menit + ~2 × 20/menit + guru 12/menit ≈ 1.350/menit (~22/detik). Sesi 4 jam ≈ 320 ribu permintaan. Dalam praktik jauh lebih kecil karena tab tersembunyi dan layar terkunci berhenti. |
| Biaya | Paket Workers berbayar: ±US$0,10 per sesi 4 jam seperti di atas. Paket gratis (100 ribu permintaan/hari) bisa habis bila beberapa sesi besar berjalan bersamaan; pantau grafik Workers saat hari rapor. |

Sebelumnya orang tua menekan tombol berulang ke `public_ticket_status` langsung ke database, yang tidak di-cache.

## Rekap kehadiran dan poster alur (PRO)

- Formulir orang tua meminta **Nama orang tua / wali murid** (dulu "Label pengenal (opsional)"). Disimpan di kolom yang sama (`minimal_parent_fields.label`, maks. 40 karakter), jadi tidak ada migrasi.
- Halaman **Kelola sesi** menampilkan **Rekap kehadiran**: nomor, nama orang tua / wali, waktu datang (`created_at` tiket), dan status, tanpa tiket yang dibatalkan. Tombol **Unduh rekap (CSV)** membuat berkas di browser (BOM UTF-8, sel diawali `= + - @` diberi tanda kutip agar aman dibuka di spreadsheet).
- Rekap memakai data `teacher_session_detail` yang sudah dimuat untuk antrean, sehingga tidak menambah panggilan ke server.
- Poster **Alur pengambilan rapor** juga tampil di halaman wali murid (formulir ambil nomor dan halaman tiket).
- Panel guru menampilkan poster **Alur untuk orang tua / wali murid** (`/tools/sadira/img/alur-pengambilan-rapor-750.webp`, versi penuh untuk unduhan `alur-pengambilan-rapor.webp`). Gambar dimuat `loading=lazy` dan disajikan dari aset statis.

