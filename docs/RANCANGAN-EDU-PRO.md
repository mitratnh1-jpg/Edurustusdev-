# Rancangan Rutusdev Edu PRO (Quiz, Worksheet, dan studio lain)

Status: **rancangan untuk disetujui. Belum ada kode.** Dokumen ini menyesuaikan *Rancangan Implementasi Rutusdev Edu PRO* (PDF, 16 Des 2026) dengan isi repo saat ini. Bagian yang bentrok dengan kode yang sudah ada ditandai **[Koreksi]**.

## 1. Keputusan dasar (mengikuti PDF)

| Hal | Keputusan |
|---|---|
| Infrastruktur | Worker `edurustusdev` + D1 `rutusdev-edu` + R2 `rutusdev-edu-media` yang sudah ada. Tidak ada proyek database baru. |
| Data Edu | Di D1, tabel berawalan `edu_`, lewat migrasi lanjutan mulai `0025`. Migrasi 0001–0024 tidak diubah (`0024` dipakai katalog Hadir). |
| SADIRA PRO | Tetap di Supabase, skema `sadira`, dengan harga Rp50.000 per sesi. Tidak digabung akun, skema, atau tagihannya dengan Edu pada fase ini. |
| Admin | Cloudflare Access untuk `/admin` dan `/api/admin`, tidak berubah. Verifikasi pembayaran Edu juga dari `/admin`. |
| Gratis | Basic Quiz, Connected Apps Script, editor lokal, dan ekspor tetap seperti sekarang. Data localStorage/IndexedDB tidak dipaksa pindah. |
| Prinsip | Benefit berbayar hanya untuk fitur yang sudah terukur (metering). Tidak ada "unlimited". |

## 2. Paket dan harga (harga uji pasar dari PDF)

| Paket | Bulanan | Tahunan | Guru | Cloud | Submission/bulan |
|---|---|---|---|---|---|
| PRO Guru | Rp39.000 | Rp390.000 | 1 | 2 GB | 300 |
| PRO Sekolah | Rp149.000 | Rp1.490.000 | 10 | 10 GB bersama | 3.000 |
| PRO Sekolah Plus | Rp299.000 | Rp2.990.000 | 30 | 30 GB bersama | 10.000 |

Tidak termasuk dalam paket: SADIRA PRO, kredit AI, hosting video, dan layanan pihak ketiga. Add-on (5 GB atau 500 submission seharga Rp15.000) baru diaktifkan setelah metering berjalan.

**[Koreksi] Periode tagihan.** Dengan transfer manual, langganan bulanan berarti admin mencocokkan satu transfer per pelanggan setiap bulan. Usulan untuk rilis pertama:
- Jual **tahunan** (harga PDF) dan **semester** (6 × harga bulanan: Rp234.000 / Rp894.000 / Rp1.794.000).
- Harga bulanan hanya ditampilkan sebagai pembanding.
- Langganan bulanan dibuka setelah ada payment gateway.

Harga disimpan di `edu_plans`, jadi admin bisa mengubahnya tanpa deploy.

## 3. Identitas guru

Repo belum punya login pelanggan Edu. Login SADIRA memakai Supabase Auth dan tidak dipakai bersama (sesuai PDF).

**[Koreksi] Pilihan mekanisme.** PDF mengusulkan Better Auth dengan adapter D1. Masalahnya:
- Better Auth adalah dependensi baru (aturan 18 mewajibkan konfirmasi).
- Login email + kata sandi butuh layanan pengiriman email untuk verifikasi dan reset kata sandi. Repo belum punya layanan email, jadi ini menambah layanan dan biaya pihak ketiga.

Usulan rilis pertama: **masuk dengan Google saja**, diverifikasi langsung oleh Worker.
- Guru memakai akun Google, termasuk akun `belajar.id`. Kata sandi, email verifikasi, dan reset ditangani Google.
- Worker memverifikasi ID token Google (JWKS Google, `aud` = Client ID, `iss`, `exp`, `email_verified`) dengan WebCrypto. Tidak ada pustaka baru.
- Sesi disimpan di `edu_sessions`: token acak, hanya hash yang disimpan, cookie `__Host-edu` dengan atribut `HttpOnly; Secure; SameSite=Lax`, rotasi saat login, dan bisa dicabut.
- Semua permintaan yang mengubah data memeriksa header `Origin` terhadap `ALLOWED_ORIGIN` dan memakai `RATE_LIMITER_PUBLIC` per IP serta per sesi.
- Client ID Google ditaruh di `vars`. Client secret tidak diperlukan untuk alur ID token. Jika nanti alur code dipakai, secret disimpan sebagai Secret Worker.

Login email + kata sandi bisa ditambahkan kemudian bila memang dibutuhkan, dan saat itu baru dipilih layanan emailnya.

**Akun terverifikasi vs sekolah terverifikasi.** Login Google dengan `email_verified` sudah cukup untuk membeli PRO Guru. Paket Sekolah memakai `edu_accounts.account_type = 'school'` dengan owner/admin dan undangan anggota. Verifikasi sekolah oleh Admin Pusat hanya dibutuhkan SADIRA, tidak untuk Edu PRO.

## 4. Skema D1 (`0025_edu_pro_core.sql`, sketsa)

Mengikuti daftar tabel di PDF, dengan penyesuaian. Semua id bertipe TEXT UUID, waktu dalam ISO-8601 UTC, dan setiap tabel pelanggan punya `account_id`.

```sql
CREATE TABLE edu_users (id TEXT PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, display_name TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')), created_at TEXT NOT NULL);
CREATE TABLE edu_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES edu_users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE edu_accounts (id TEXT PRIMARY KEY, account_type TEXT NOT NULL CHECK (account_type IN ('individual','school')), name TEXT NOT NULL, owner_user_id TEXT NOT NULL REFERENCES edu_users(id), status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL);
CREATE TABLE edu_members (account_id TEXT NOT NULL REFERENCES edu_accounts(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES edu_users(id) ON DELETE CASCADE, role TEXT NOT NULL CHECK (role IN ('owner','admin','teacher')), status TEXT NOT NULL DEFAULT 'active', joined_at TEXT NOT NULL, PRIMARY KEY (account_id, user_id));
CREATE TABLE edu_invites (token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES edu_accounts(id) ON DELETE CASCADE, role TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT);
CREATE TABLE edu_plans (code TEXT PRIMARY KEY, name TEXT NOT NULL, account_type TEXT NOT NULL, seats INTEGER NOT NULL, storage_mb INTEGER NOT NULL, submissions_month INTEGER NOT NULL, price_month INTEGER NOT NULL, price_semester INTEGER NOT NULL, price_year INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE edu_subscriptions (id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES edu_accounts(id), plan_code TEXT NOT NULL REFERENCES edu_plans(code), start_at TEXT NOT NULL, end_at TEXT NOT NULL, grace_until TEXT NOT NULL, order_id TEXT UNIQUE, grant_key TEXT UNIQUE, created_at TEXT NOT NULL);
CREATE TABLE edu_payment_orders (id TEXT PRIMARY KEY, order_code TEXT NOT NULL UNIQUE, account_id TEXT NOT NULL REFERENCES edu_accounts(id), plan_code TEXT NOT NULL, period TEXT NOT NULL CHECK (period IN ('semester','year')), unit_price INTEGER NOT NULL, unique_code INTEGER NOT NULL CHECK (unique_code BETWEEN 500 AND 999), amount_idr INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','submitted','paid','rejected','cancelled','expired')), idempotency_key TEXT NOT NULL, requested_by TEXT NOT NULL, expires_at TEXT NOT NULL, verified_by TEXT, paid_at TEXT, created_at TEXT NOT NULL, UNIQUE (requested_by, idempotency_key));
CREATE UNIQUE INDEX edu_orders_open_amount ON edu_payment_orders(amount_idr) WHERE status IN ('pending','submitted');
CREATE TABLE edu_usage_monthly (account_id TEXT NOT NULL, feature_code TEXT NOT NULL, period_ym TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (account_id, feature_code, period_ym));
CREATE TABLE edu_audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, account_id TEXT, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT, meta TEXT, created_at TEXT NOT NULL);
```

`edu_workspaces`, `edu_documents`, `edu_assets`, `edu_classes`, `edu_assignments`, dan `edu_submissions` masuk ke migrasi tahap masing-masing (bagian 8), bukan ke `0025`.

Aturan:
- Masa aktif dihitung dari tabel `edu_subscriptions`: aktif jika `now < end_at`, dan dalam masa tenggang jika `now < grace_until` (yaitu `end_at` + 30 hari).
- Langganan baru dimulai dari `max(now, end_at terakhir)`. Kolom `order_id UNIQUE` membuat verifikasi ganda tidak menambah masa aktif dua kali.
- Batas D1: satu string atau BLOB maksimal sekitar 2 MB. Payload dokumen dibatasi 1 MB. Gambar data URL (misalnya gambar soal Quiz dan foto) dipindah ke R2 sebelum disimpan.

## 5. Pembayaran manual

Alurnya mengikuti pola SADIRA yang sudah teruji (idempotency key, nominal unik, kedaluwarsa 72 jam, verifikasi admin), tetapi diterapkan di D1.

**[Koreksi] Nominal yang bisa tertukar antarsistem.** SADIRA dan Edu memakai rekening yang sama. SADIRA kini memakai kode unik 1–999, sehingga tagihan SADIRA `3 × 50.000 + 523` dan tagihan Edu bisa bernominal sama. Admin lalu tidak tahu transfer itu milik siapa. Usulan:
- Migrasi Supabase kecil: kode unik SADIRA baru dibatasi ke 1–499. Tagihan terbuka yang sudah ada tidak diubah.
- Kode unik Edu memakai 500–999 (lihat CHECK di atas).
- Awalan referensi berbeda: SADIRA `SDR-…`, Edu `EDU-…`.

Langkah verifikasi di D1 dijalankan dalam satu `DB.batch`:
1. `UPDATE … SET status='paid' WHERE id=? AND status IN ('pending','submitted')`
2. `INSERT INTO edu_subscriptions … SELECT … WHERE changes()`, dengan `order_id` unik
3. `INSERT` audit log

Klik dua kali atau permintaan ulang tidak menggandakan masa aktif. Nomor rekening hanya tampil di tagihan, diambil dari konfigurasi admin, tidak dari kode.

## 6. API

| Endpoint | Kontrol |
|---|---|
| `POST /api/edu/auth/google` | Verifikasi ID token Google, cek Origin, rate limit, buat sesi |
| `POST /api/edu/auth/logout` | Cabut sesi |
| `GET /api/edu/me` | Profil, akun, paket, masa aktif, kuota. Semua dihitung server |
| `POST /api/edu/orders` | Buat tagihan. Idempotency key wajib; nominal dihitung server |
| `POST /api/edu/orders/:id/submit` | Guru melaporkan transfer (nama pengirim, tanggal). Tanpa unggah bukti |
| `GET/POST /api/admin/edu/orders…` | Daftar dan verifikasi di `/admin` (Access) |
| `PUT /api/edu/assets/:id` | **[Koreksi]** Unggahan lewat Worker ke binding R2, bukan presigned URL. Presigned URL butuh kunci S3 API tambahan. Batas ukuran, MIME, dan magic bytes dicek; object key dibuat server di `pro/{account_id}/…` |
| `GET /api/edu/usage` | Pemakaian dan batas paket |

Semua endpoint guru memeriksa keanggotaan akun di server. `account_id`, `role`, dan paket dari browser tidak dipercaya.

## 7. Quiz Pro Cloud (tahap 3)

Tabel (migrasi tahap 3):
- `edu_quizzes`: id, account_id, owner, judul, `payload_json` **tanpa kunci jawaban dan pembahasan**, versi, buka/tutup, batas percobaan, status.
- `edu_quiz_keys`: quiz_id, versi, kunci jawaban + pembahasan. Tidak pernah dibaca oleh rute murid.
- `edu_quiz_attempts`: id, quiz_id, versi, `idem_key` (UNIQUE per quiz), alias murid, kelas, skor, jawaban, log Exam Guard ringkas, waktu mulai/kumpul.

Alur murid:
1. `GET /api/quiz/:id` mengirim soal tanpa kunci. Respons di-cache di edge selama 60 detik.
2. `POST /api/quiz/:id/start` diproteksi Turnstile. Server mengembalikan token pengerjaan bertanda tangan HMAC (quiz, versi, batas waktu). Tidak ada penulisan ke D1 di langkah ini.
3. `POST /api/quiz/:id/submit` membawa token dan `idem_key`. Server menilai dengan modul penilai yang sama dengan `core.js` (dipindah ke `shared/` agar dipakai browser dan Worker). Satu INSERT per pengumpulan, dan submit ulang mengembalikan hasil yang sama.

Batasan dan dashboard:
- Rate limit per IP dan per kuis. Payload maksimal 256 KB.
- Kuota submission/bulan dihitung di `edu_usage_monthly` dan diperiksa sebelum INSERT.
- Dashboard guru: daftar hasil dengan paginasi; analisis butir (proporsi benar, daya beda kelompok atas/bawah 27%, sebaran pengecoh) dihitung saat dibuka; ekspor CSV/XLSX di browser.

Nilai jual dibanding Connected (gratis): tidak bergantung pada kuota Google, bank soal tersinkron antarperangkat, analisis butir, dan riwayat percobaan.

## 8. Urutan tahap (PDF)

| Tahap | Isi | Kriteria selesai |
|---|---|---|
| 0 | Audit: skema lokal tiap studio, kunci penyimpanan, staging D1 | Daftar skema terdokumentasi, uji dasar lulus |
| 1 | PRO core: login Google, akun/anggota, paket, langganan, tagihan, metering, admin | Isolasi akun, pembayaran tidak ganda, audit ada |
| 2 | Dokumen cloud (Lesson Planner dulu) | Lintas perangkat, data lokal aman, ekspor/pulihkan |
| 3 | Quiz Pro Cloud | Kunci tidak pernah ke browser, submit idempoten, uji beban satu kelas |
| 4 | Worksheet Cloud | Isolasi kelas, murid tidak bisa mengubah kiriman orang lain |
| 5 | Assessment + Media | Unggahan privat aman, retensi berjalan |
| 6 | Workspace sekolah | Uji isolasi antarsekolah dan pergantian admin |

**Saran urutan:** tahap 3 (Quiz) dikerjakan sebelum tahap 2. Quiz punya nilai jual paling jelas, dan pilot 3–5 sekolah bisa dimulai lebih cepat. Selama pilot, akses diberikan admin lewat `grant_key` tanpa pembayaran. Ini tetap sesuai PDF, karena tahap 1 sudah menyiapkan langganan dan grant.

## 9. Data murid, retensi, dan biaya

- Data murid hanya alias/nama panggilan dan kelas. Tidak ada email murid, dan Quiz tidak menerima foto.
- **Retensi jawaban murid: 180 hari** sejak dikumpulkan (asumsi; belum diputuskan pemilik). Guru diberi pengingat ekspor 14 hari sebelumnya.
- Langganan yang berakhir: masa tenggang 30 hari (baca dan ekspor saja). Setelah itu data dihapus 90 hari kemudian (PDF).
- Pembersihan memakai cron `*/10` yang sudah ada, dengan DELETE berbatas (misalnya 500 baris per putaran). Tidak ada cron baru.
- Kebijakan privasi (`/privacy/`) perlu bagian khusus data murid, dan sekolah perlu memberi izin. Untuk UU PDP, sebaiknya konsultasikan dengan penasihat hukum.

Biaya (angka dari PDF, cek ulang sebelum go-live):
- Workers Paid US$5/bulan, sudah termasuk kuota D1 Paid.
- R2 gratis sampai 10 GB-bulan.
- Satu pengumpulan kira-kira 2–4 KB. 10.000 pengumpulan sebulan sekitar 40 MB, dan dengan retensi 180 hari sekitar 240 MB.
- Aktifkan spending limit dan alert di Cloudflare. Pastikan akun memakai Workers Paid sebelum rilis.

## 10. Keputusan yang dibutuhkan sebelum coding

1. Setujui arsitektur Worker + D1 + R2 dan akun Edu terpisah dari SADIRA. *(Sudah sesuai PDF.)*
2. Setujui harga Rp39.000 / Rp149.000 / Rp299.000, dijual **per semester dan tahunan** dulu.
3. Setujui **login Google saja** di rilis pertama (tanpa dependensi baru dan tanpa layanan email).
4. Setujui pemisahan kode unik transfer: SADIRA 1–499, Edu 500–999 (butuh satu migrasi kecil SADIRA).
5. Setujui retensi jawaban murid 180 hari.
6. Setujui urutan: tahap 1, lalu tahap 3 (Quiz, dengan pilot), lalu tahap 2, 4, 5, dan 6.
