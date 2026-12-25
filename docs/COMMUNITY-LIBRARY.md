# Community Library — spesifikasi teknis (rancangan)

Status: **tahap 1–3 sudah dibangun** (20 Desember 2026). Nama di antarmuka: **Pustaka Guru**. Bagian 1–13 adalah rancangan awal; bila berbeda, bagian 0 di bawah yang berlaku.

## 0. Yang benar-benar dibangun

| Bagian | Implementasi |
| --- | --- |
| Migrasi | `migrations/0040_community_library.sql`, panduan manual dan rollback di `docs/migrasi/0040_community_library.md`. Tujuh tabel: `lib_authors`, `lib_items`, `lib_uses`, `lib_favorites`, `lib_reports`, `lib_settings`, `lib_audit`. Tidak ada `lib_assets` dan tidak ada status `draft`: karya langsung `pending`. |
| Paket | Hanya JSON `rutus-karya/1` (gzip). Gambar ikut di dalam data sebagai data URL, jadi tidak ada tabel aset atau deduplikasi. Batas bawaan 1.536 KB setelah kompres. Satu objek R2 per versi: `lib/<id>/v<versi>.json.gz`; versi lama dihapus saat versi baru masuk. |
| Server | `worker/library.ts`, rute di bawah `/api/edu/lib/*` (memakai login dan hak akses Edu yang ada di `worker/edu.ts`). Server mendekompresi paket (batas 8 MB), memeriksa format, membuang alamat pengumpul jawaban, kontak, dan catatan guru, lalu membuat pratinjau sendiri tanpa kunci jawaban. Pratinjau disimpan di kolom `preview`, jadi katalog dan detail tidak membaca R2. |
| Katalog | `GET /api/edu/lib/items` dan `/items/<id>` publik, 24 per halaman (maks. 50 halaman), filter aplikasi, jenjang, mapel, kata kunci (≥ 3 huruf, `LIKE` pada judul/topik/kata kunci). Disimpan di Cache API edge 120 detik. |
| Gunakan karya | `GET /api/edu/lib/items/<id>/package` untuk PRO aktif. Pemakaian dihitung sekali per guru (`lib_uses`), kuota harian semua PRO dan kuota bulanan PRO Gratis. Salinan disimpan di peramban guru (IndexedDB/localStorage studio), bukan di server. |
| Studio | `web/public/edu-pustaka.js` dimuat Quiz Studio, Worksheet Studio, dan Learning Media Studio. Hanya aktif di dalam Ruang Kerja akun (`EDU_RUANG`). Tombol **Pustaka** di bilah Ruang Kerja membuka dialog terbit; impor berjalan otomatis lewat `localStorage` `edu.pustaka.impor` (berlaku 15 menit). |
| Akun | Tab **Pustaka** (`web/src/akun/Pustaka.tsx`): Jelajahi, Favorit, Karya saya, Profil pembuat; detail karya di FloatingSheet (`#pustaka/<id>`). |
| Admin | Tab **Pustaka Guru** (`web/src/admin/Pustaka.tsx`): antrean tinjauan, laporan, unduh JSON paket, setujui/tolak/turunkan/pulihkan, batasi pembuat, ubah kuota. Semua tindakan wajib alasan dan tercatat di `lib_audit` serta log admin. |
| SEO | Halaman publik `/pustaka/` dan `/pustaka/<id>/` (metadata dan pratinjau saja, JSON-LD `LearningResource`) dirender Worker, masuk sitemap. |
| Hapus akun | Karya, berkas R2, favorit, laporan, dan profil pembuat ikut dihapus. Ekspor data akun memuat daftar karya. |
| Uji | `npm run test:library` (`tests/library.mjs`). |

## 0.1 Keputusan pemilik (sudah diputuskan)

1. Isi katalog hanya paket karya JSON, tanpa PDF/PPTX: paling ringan untuk D1, R2, dan Worker.
2. PRO Gratis boleh menggunakan karya (20 per bulan) dan menerbitkan (maks. 3 karya).
3. SEO pilihan A, dengan halaman berisi metadata saja dan di-cache di edge.
4. Bawaan lain yang dipilih karena paling ringan: moderasi `pre`, tanpa FTS5, tanpa akses Free/anonim ke paket, hapus akun menghapus karya.

Disusun 20 Desember 2026.

## 1. Ringkasan keputusan arsitektur

| Hal | Usulan awal | Keputusan untuk repo ini | Alasan |
| --- | --- | --- | --- |
| Basis data | D1 + Supabase | **D1 `rutusdev-edu` saja** untuk katalog. Supabase hanya dibaca lewat `entitlement()` yang sudah ada | Data katalog sering dibaca, dekat Worker, tanpa beban baru ke database cloud. Sama seperti `edu_docs`, `edu_games`. |
| Berkas | R2 | **R2 `MEDIA`, prefiks `lib/`** | Bucket sudah ada, tidak perlu binding baru. |
| Server | Worker | **Modul baru `worker/library.ts`**, rute `/api/lib/*`, dipanggil dari `worker/index.ts` | Mengikuti pola `worker/game.ts` (modul terpisah, tabel sendiri). |
| Durable Objects | Tidak perlu | Tidak perlu | Tidak ada realtime. |
| Isi karya | PDF, PPTX, file 5 MB | **Paket karya JSON bawaan aplikasi** (`rutus-karya/1`), di-gzip, biasanya 20–300 KB | Inilah yang membuat karya bisa langsung dibuka dan diedit di aplikasi. PDF/PPTX tidak bisa diedit ulang di studio dan berisiko keamanan serta hak cipta. Lihat bagian 4. |
| Salinan | Copy-on-write | **Salinan hidup di perangkat/ruang kerja Guru B**, paket asli di R2 tidak pernah ditulis ulang | Studio menyimpan karya di `localStorage`/IndexedDB. "Gunakan karya ini" = unduh paket sekali, impor sebagai karya baru dengan id baru. Tidak ada file R2 yang digandakan. |

Akibatnya simulasi "100 GB per bulan" di usulan menjadi jauh lebih kecil: 1.000 karya × 20 pengguna × ±150 KB ≈ 3 GB. R2 tidak memungut biaya egress; yang dihitung adalah operasi baca (Class B), dan sebagian besar terserap cache edge (bagian 9).

## 2. Kondisi repo yang menentukan desain

- **Akun dan hak akses** ada di Supabase skema `edu`; Worker membaca lewat `entitlement(env, uid)` dan menembolok 10 menit di D1 `edu_ent`. Token guru diverifikasi `eduUser(req, env)` (`worker/edu.ts`). Community Library memakai keduanya tanpa perubahan.
- **Data studio ada di peramban**, bukan di server:
  - Quiz Studio: IndexedDB (`keyPath: 'quiz.id'`), schema v2 di `web/public/tools/quiz-studio/core.js`, gambar lokal sebagai data URL (≤200 KB per gambar).
  - Learning Media Studio: `localStorage` `edu.lms.v1`, dek slide `SlideEditor`/`buildMateriHtml`.
  - Worksheet Studio: format `rutus-worksheet`.
  - Lesson Planner, Assessment Studio: `localStorage` per aplikasi.
  - Cadangan cloud (`edu_docs`) menyimpan **snapshot seluruh aplikasi**, bukan per karya, jadi tidak bisa dipakai langsung sebagai item katalog.
- **Game Studio** satu-satunya yang menyimpan karya per baris di D1 (`edu_games.config_json`). Duplikasi game bisa dilakukan di server dengan satu `INSERT … SELECT`.
- **Tautan murid** (`edu_pages`) adalah HTML jadi. Tidak dipakai untuk katalog karena HTML pengguna tidak boleh disajikan di luar sandbox (aturan 13).

## 3. Konsep dan alur

```
Guru A (studio) ──Ekspor paket karya (peramban)──► POST /api/lib/items  (draft)
                                                     │  validasi + gzip ke R2 lib/<id>/v1.json.gz
                                                     ▼
                                      status pending ──► Admin setujui ──► published
                                                                              │
Guru B ──GET /api/lib/items?mapel=…── katalog (D1, cache edge) ──────────────┘
      ──Pratinjau── preview.json (tanpa kunci jawaban)
      ──Gunakan karya ini── GET /api/lib/items/:id/package (cek hak akses + lisensi)
                            → studio mengimpor sebagai karya baru, id baru, atribusi tersimpan
                            → POST /api/lib/items/:id/use (hitung pemakaian, catat salinan)
```

Prinsip yang dipertahankan dari usulan:
- Salinan Guru B independen. Mengedit salinan tidak mengubah karya asli, dan menarik karya asli tidak menghapus salinan yang sudah dipakai.
- Nama pembuat dan sumber selalu ikut ke salinan (`asal` di paket, lihat bagian 4).
- Satu tombol publikasi per aplikasi (aturan 9: tidak ada dua tombol dengan fungsi sama).

## 4. Format pertukaran: paket karya `rutus-karya/1`

Satu format pembungkus untuk semua aplikasi; isi `data` tetap format asli masing-masing aplikasi sehingga parser lama dipakai ulang.

```json
{
  "format": "rutus-karya/1",
  "app": "quiz-studio",
  "app_version": "2.1.0",
  "data_format": "quizstudio/2",
  "judul": "Sistem Jaringan Komputer",
  "ringkas": { "jumlah_soal": 40, "jenis": ["pg"] },
  "asal": { "item": "lib_7Hk2…", "versi": 1, "pembuat": "Bu Rina", "lisensi": "adaptasi" },
  "aset": [{ "ref": "a1", "hash": "sha256-…", "type": "image/webp", "bytes": 48211 }],
  "data": { }
}
```

| Aplikasi (`app`) | `data_format` | Isi `data` | Impor |
| --- | --- | --- | --- |
| `quiz-studio` | `quizstudio/2` | Objek kuis schema v2 tanpa `collect` (alamat pengumpul dan token tidak ikut) | `core.js` validasi + migrasi, simpan ke IndexedDB dengan `quiz.id` baru |
| `worksheet-studio` | `rutus-worksheet/…` | Lembar kerja tanpa alamat kirim | Parser worksheet yang ada |
| `learning-media-studio` | `lms-deck/1` | Satu dek slide (tanpa data guru lain di `edu.lms.v1`) | Tambah sebagai dek baru |
| `lesson-planner` | `lp-modul/1` | Satu modul/ATP/RPP | Tahap 4 |
| `assessment-studio` | `as-instrumen/1` | Satu instrumen | Tahap 4 |
| `game-studio` | `game/1` | `template_id`, `theme`, `config_json` | Server: salin baris ke `edu_games` milik Guru B |

Aturan paket:
- Dibuat **di peramban** oleh fungsi `eksporKarya()` per aplikasi, divalidasi ulang di Worker (bentuk dasar, ukuran, tipe) dan divalidasi lagi di peramban saat impor dengan validator aplikasi itu sendiri.
- Tidak ada HTML mentah. Teks kaya tetap dalam format teks/markdown aplikasi; tag dibuang oleh parser yang sudah ada.
- Data rahasia dibuang sebelum ekspor: token, alamat pengumpul, URL Apps Script `/exec`, nomor WhatsApp, email, nama murid, hasil murid. Kunci yang mengandung `token` sudah dikecualikan oleh `edu-cloud.js`; aturan yang sama dipakai.
- Batas bawaan: paket ≤ 1,5 MB setelah gzip (sama dengan `edu_docs`), ≤ 20 aset, aset gambar ≤ 750 KB setelah kompres (sama dengan `edu_files`).
- **Aset dideduplikasi dengan hash konten.** Gambar data URL di kuis diekstrak di peramban menjadi WebP, diunggah ke `lib/aset/<sha256>.<ext>`. Bila hash sudah ada, unggahan dilewati. Inilah "shared asset": 100 karya yang memakai gambar sama hanya menyimpan satu objek.

## 5. Skema D1 (usulan migrasi `0040_community_library.sql`)

Belum dibuat sebagai berkas migrasi agar tidak ikut terpasang sebelum disetujui. Saat disetujui, buat `migrations/0040_community_library.sql` dan `docs/migrasi/0040_community_library.md` (aturan 15).

```sql
CREATE TABLE IF NOT EXISTS lib_authors (
  uid TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  school TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  items INTEGER NOT NULL DEFAULT 0,
  bytes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'muted', 'banned')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lib_items (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  app TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  level TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT '',
  phase TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  license TEXT NOT NULL CHECK (license IN ('pakai', 'adaptasi', 'pribadi')),
  access TEXT NOT NULL DEFAULT 'pro' CHECK (access IN ('pro', 'semua')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'published', 'rejected', 'withdrawn', 'removed')),
  version INTEGER NOT NULL DEFAULT 1,
  pkg_key TEXT NOT NULL,
  pkg_bytes INTEGER NOT NULL,
  preview_key TEXT NOT NULL,
  cover_key TEXT,
  stats TEXT NOT NULL DEFAULT '{}',
  source_item TEXT,
  uses INTEGER NOT NULL DEFAULT 0,
  favs INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  reject_reason TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lib_items_browse_idx ON lib_items (status, app, subject, level, published_at);
CREATE INDEX IF NOT EXISTS lib_items_popular_idx ON lib_items (status, uses);
CREATE INDEX IF NOT EXISTS lib_items_uid_idx ON lib_items (uid, updated_at);
CREATE INDEX IF NOT EXISTS lib_items_queue_idx ON lib_items (status, updated_at);

CREATE TABLE IF NOT EXISTS lib_assets (
  hash TEXT PRIMARY KEY,
  key TEXT NOT NULL,
  type TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  refs INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lib_item_assets (
  item TEXT NOT NULL,
  hash TEXT NOT NULL,
  PRIMARY KEY (item, hash)
);

CREATE TABLE IF NOT EXISTS lib_uses (
  item TEXT NOT NULL,
  uid TEXT NOT NULL,
  version INTEGER NOT NULL,
  at TEXT NOT NULL,
  PRIMARY KEY (item, uid)
);
CREATE INDEX IF NOT EXISTS lib_uses_uid_idx ON lib_uses (uid, at);

CREATE TABLE IF NOT EXISTS lib_favorites (
  uid TEXT NOT NULL,
  item TEXT NOT NULL,
  at TEXT NOT NULL,
  PRIMARY KEY (uid, item)
);

CREATE TABLE IF NOT EXISTS lib_reports (
  id TEXT PRIMARY KEY,
  item TEXT NOT NULL,
  uid TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('hak_cipta', 'tidak_pantas', 'salah_isi', 'spam', 'lain')),
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done', 'dismissed')),
  created_at TEXT NOT NULL,
  UNIQUE (item, uid)
);
CREATE INDEX IF NOT EXISTS lib_reports_open_idx ON lib_reports (status, created_at);

CREATE TABLE IF NOT EXISTS lib_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lib_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  item TEXT,
  detail TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL
);
```

Rollback (dicantumkan juga di `docs/migrasi/0040_community_library.md`):

```sql
DROP TABLE IF EXISTS lib_audit;
DROP TABLE IF EXISTS lib_settings;
DROP TABLE IF EXISTS lib_reports;
DROP TABLE IF EXISTS lib_favorites;
DROP TABLE IF EXISTS lib_uses;
DROP TABLE IF EXISTS lib_item_assets;
DROP TABLE IF EXISTS lib_assets;
DROP TABLE IF EXISTS lib_items;
DROP TABLE IF EXISTS lib_authors;
```
Objek R2 di prefiks `lib/` dihapus terpisah (`npx wrangler r2 object delete` per kunci, atau aturan lifecycle bucket).

Pemetaan ke tabel usulan:

| Usulan | Di sini | Catatan |
| --- | --- | --- |
| `library_items` | `lib_items` | Prefiks `lib_` mengikuti gaya `edu_`, `edu_game_` |
| `library_categories` | Kolom `app`, `kind`, `subject`, `level`, `phase` | Daftar nilai sah disimpan di `lib_settings` (`kategori`), jadi admin bisa menambah tanpa migrasi |
| `library_tags` | Kolom `tags` (dipisah koma, maks. 8) | Tabel tag terpisah baru berguna bila ada FTS/halaman tag, tahap 5 |
| `library_assets` | `lib_assets` + `lib_item_assets` | Hash konten untuk deduplikasi |
| `library_copies` | `lib_uses` + `asal` di paket + `source_item` | Salinan fisik ada di perangkat Guru B; server hanya mencatat relasi. `source_item` dipakai bila salinan diterbitkan ulang sebagai karya turunan |
| `library_reviews` | Belum | Tahap 5 (`lib_reviews`) |
| `library_favorites` | `lib_favorites` | |
| `library_reports` | `lib_reports` | |
| `library_events` | Penghitung di `lib_items` (`uses`, `favs`, `reports`) | Tidak ada tabel log per tayangan: menghemat tulis D1. Tayangan katalog tidak dihitung di server; bila perlu, pakai Cloudflare Web Analytics yang sudah ada |

## 6. R2

| Kunci | Isi | Cache |
| --- | --- | --- |
| `lib/<id>/v<n>.json.gz` | Paket karya lengkap | Privat, disajikan Worker setelah cek hak akses; Cache API edge 1 hari dengan kunci internal |
| `lib/<id>/v<n>.preview.json` | Pratinjau: judul, ringkasan, ≤5 soal/slide/halaman pertama **tanpa kunci jawaban dan pembahasan** | Publik/sesuai `access`, edge 1 hari |
| `lib/<id>/cover.webp` | Sampul ≤ 80 KB, 640×360, dibuat di peramban | Publik, `immutable` (nama berubah tiap ganti) |
| `lib/aset/<sha256>.<ext>` | Aset bersama | Publik sesuai kebijakan, `immutable` |

Versi baru karya menulis `v<n+1>`; versi lama dihapus setelah 30 hari oleh pembersihan harian yang sudah ada (`eduCleanup`), karena guru yang sedang mengimpor mungkin masih memegang tautannya.

## 7. API Worker (`worker/library.ts`)

Semua rute guru: `Authorization: Bearer`, `Origin` situs sendiri, divalidasi `eduUser()`. Semua query D1 berparameter. Rate limit memakai binding yang sudah ada.

| Rute | Siapa | Fungsi | Rate limit |
| --- | --- | --- | --- |
| `GET /api/lib/items?app=&subject=&level=&grade=&q=&sort=baru\|populer&cursor=` | Publik (metadata) | Katalog, 24 per halaman, kursor `published_at,id` | `RATE_LIMITER_PUBLIC` |
| `GET /api/lib/items/:id` | Publik (metadata) | Detail + profil pembuat | `RATE_LIMITER_PUBLIC` |
| `GET /api/lib/items/:id/preview` | Sesuai bagian 8 | `preview.json` | `RATE_LIMITER_PUBLIC` |
| `GET /api/lib/items/:id/package` | PRO aktif, lisensi ≠ `pribadi` | Paket lengkap (gzip) | `RATE_LIMITER_EVENT` + kuota harian |
| `POST /api/lib/items/:id/use` | PRO aktif | Catat `lib_uses` (idempoten per guru), `uses + 1` hanya bila baris baru | `RATE_LIMITER_EVENT` |
| `POST /api/lib/items/:id/fork` | PRO, khusus `app = game-studio` | Salin ke `edu_games` milik pemanggil, lewat pemeriksaan kuota game yang ada di `worker/game.ts` | `RATE_LIMITER_EVENT` |
| `PUT/DELETE /api/lib/favorites/:id` | Akun | Favorit | `RATE_LIMITER_EVENT` |
| `GET /api/lib/me` | Akun | Karya saya, favorit, kuota publikasi, statistik | — |
| `PUT /api/lib/me/profile` | Akun | Nama tampil, sekolah, bio (teks polos, dipotong) | — |
| `POST /api/lib/items` | PRO aktif | Buat draft: multipart `meta` (JSON) + `package` (gzip) + `preview` + `cover` opsional | `RATE_LIMITER_UPLOAD` + kuota harian |
| `POST /api/lib/assets/check` | PRO aktif | Kirim daftar hash, dapat daftar yang belum ada | `RATE_LIMITER_UPLOAD` |
| `PUT /api/lib/assets/:hash` | PRO aktif | Unggah aset; Worker menghitung ulang SHA-256 dan `sniff()` tipe | `RATE_LIMITER_UPLOAD` |
| `PATCH /api/lib/items/:id` | Pemilik | Ubah metadata; ganti paket = versi baru, kembali `pending` | `RATE_LIMITER_UPLOAD` |
| `POST /api/lib/items/:id/submit` | Pemilik | `draft`/`rejected` → `pending` | — |
| `POST /api/lib/items/:id/withdraw` | Pemilik | → `withdrawn` (hilang dari katalog, data tetap) | — |
| `DELETE /api/lib/items/:id` | Pemilik | Hapus karya, objek R2, kurangi `refs` aset | — |
| `POST /api/lib/items/:id/report` | Akun | Laporan, satu per guru per karya; ambang laporan otomatis menyembunyikan sementara | `RATE_LIMITER_CONTACT` |

Admin (Cloudflare Access, pola `handleEduAdmin`): `GET/POST /api/admin/lib/<aksi>` dengan aksi `summary`, `queue`, `approve`, `reject` (alasan wajib), `remove` (alasan wajib), `restore`, `reports`, `report_close`, `author_mute`, `settings` (alasan wajib). Setiap aksi menulis `lib_audit`; antrean baru memakai `admin_notif` yang sudah ada.

Validasi masuk di Worker:
- `meta`: semua teks dibatasi panjang (judul 120, ringkasan 600, topik 120, tag 8 × 30), dinormalkan, tanpa HTML; `app`, `kind`, `subject`, `level`, `license` harus ada di daftar sah.
- `package`: ukuran ≤ batas, berhasil di-gunzip dengan `DecompressionStream` dengan batas byte hasil (anti zip bomb, mis. ≤ 8 MB), JSON valid, `format`, `app`, `data_format` cocok dengan `meta`, setiap `aset[].hash` terdaftar di `lib_assets`.
- `preview`: dibuat di peramban, tetapi Worker menolak bila mengandung kunci `kunci`, `jawaban_benar`, `answer`, `key`, `pembahasan` (daftar per `data_format`).
- Gambar: `sniff()` dari `worker/edu.ts` (tanda tangan berkas + dimensi).

## 8. Hak akses

Memakai `entitlement()` yang sudah ada. Fitur yang dibaca: `studio` (PRO Gratis dan paket berbayar) dan fitur aplikasi per lisensi.

| Fitur | Tanpa akun / Free | PRO Gratis | PRO berbayar / masa tenggang |
| --- | --- | --- | --- |
| Lihat katalog (metadata, sampul) | Ya | Ya | Ya |
| Pratinjau | Karya `access = semua`; lainnya hanya sampul + ringkasan | Ya | Ya |
| Gunakan karya | Hanya `access = semua` (bila disetujui pemilik) | Ya, dengan kuota per bulan | Ya, tanpa kuota bulanan (hanya rate limit) |
| Favorit | Tidak | Ya, maks. 20 | Ya |
| Publikasi | Tidak | **Keputusan pemilik** (usulan: maks. 3 karya, selalu moderasi) | Ya, sesuai kuota publikasi |
| Kelola karya sendiri | — | Ya | Ya; masa tenggang: tarik dan hapus saja |

- Gunakan karya hanya terbuka bila guru juga bisa membuka aplikasi tujuannya (`canApp`/`canOpen`). Pembeli lisensi Quiz Studio saja tidak bisa mengimpor dek Learning Media, tetapi bisa melihat pratinjaunya dan mendapat ajakan paket.
- **Karya tetap terbit setelah langganan pembuat berakhir** (permintaan usulan). Cron retensi 120–150 hari (`ended_users`) dan `purgeUser()` saat ini menghapus data guru; untuk Community Library:
  - Retensi karena langganan berakhir: **tidak** menghapus `lib_items` berstatus `published`. Draft dan `rejected` ikut dihapus.
  - **Hapus akun** (`DELETE /api/edu/account`): karya dan profil pembuat ikut dihapus, karena permintaan hapus akun dan `docs/data-safety.md` mewajibkan penghapusan data pengguna. Salinan yang sudah dipakai guru lain tetap ada di perangkat mereka dengan atribusi nama tampil.
- Akun `suspended` atau `banned` di `lib_authors`: karya disembunyikan dari katalog.

## 9. Beban server dan biaya

| Aktivitas | Yang terjadi | Beban |
| --- | --- | --- |
| Buka katalog | 1 query D1 berindeks, respons di Cache API edge 5 menit per kombinasi filter. Versi katalog di `lib_settings.catalog_v` ikut kunci cache, dinaikkan saat ada perubahan status, jadi tidak perlu purge | Sangat rendah |
| Detail karya | 1 query, cache edge 5 menit | Sangat rendah |
| Pratinjau, sampul, aset | R2 lewat Worker + Cache API, objek `immutable` | Rendah, tanpa egress R2 |
| Gunakan karya | Cek hak akses (tembolok `edu_ent`), 1 baca R2 (sering dari cache), 1 tulis `lib_uses` + 1 update penghitung | Rendah |
| Publikasi | 1 unggahan paket + aset baru saja (dedupe), beberapa tulis D1 | Rendah, jarang |
| Admin | Hanya saat dibuka | Sangat rendah |

Yang **sengaja tidak** dibuat: penghitung tayangan per kunjungan, log peristiwa per klik, polling, realtime, pemindaian file di server, konversi PDF/PPTX di Worker.

Pencarian teks:
- Versi 1: filter berindeks (`app`, `subject`, `level`, urutan `published_at`/`uses`) ditambah `q` sebagai `title LIKE ?` hanya **di dalam hasil filter** dan maks. 200 baris dipindai. Wajib minimal satu filter atau `q` ≥ 3 huruf.
- **Keputusan pemilik** untuk tahap 5: tabel virtual FTS5 (`lib_items_fts`) yang didukung D1. Menambah ukuran database dan tulis saat publikasi, tetapi membuat pencarian kata kunci jauh lebih ringan dari `LIKE`.

## 10. Kuota dan batas (disimpan di `lib_settings`, diubah admin)

| Kunci | Bawaan usulan | Keterangan |
| --- | --- | --- |
| `max_pkg_kb` | 1.536 | Paket gzip |
| `max_assets` | 20 | Per karya |
| `max_items_pro` | 50 | Karya terbit + menunggu per guru berbayar |
| `max_items_trial` | 3 | PRO Gratis (bila disetujui) |
| `max_bytes_author_mb` | 50 | Total paket + aset baru milik satu guru |
| `max_publish_day` | 5 | Draft baru + versi baru per hari |
| `max_use_day` | 50 | Unduhan paket per guru per hari |
| `trial_use_month` | 20 | Gunakan karya per bulan untuk PRO Gratis |
| `report_hide_at` | 3 | Laporan terbuka yang otomatis menyembunyikan karya sampai ditinjau |
| `moderation` | `pre` | `pre` = semua wajib disetujui admin; `post` = langsung terbit untuk pembuat tepercaya |
| `public_cap_gb` | 10 | Batas keras total `lib/`; publikasi baru ditolak bila terlampaui |

Penyimpanan Community Library **tidak** dihitung ke `storage_mb` akun (berkas pribadi), sesuai usulan; batasnya terpisah lewat tabel di atas.

## 11. Lisensi dan moderasi

| Nilai `license` | Label | Hak Guru B |
| --- | --- | --- |
| `pakai` | Boleh digunakan | Impor dan pakai di kelas. Studio menandai salinan **terkunci isi** (hanya pengaturan kelas, waktu, dan tautan murid yang boleh diubah); tidak bisa diterbitkan ulang |
| `adaptasi` | Boleh diadaptasi | Impor, ubah, terbitkan ulang sebagai karya turunan dengan `source_item` dan atribusi otomatis |
| `pribadi` | Khusus pembuat | Hanya tampil di profil pembuat sebagai portofolio, tanpa tombol Gunakan |

Catatan jujur: penguncian `pakai` ditegakkan di aplikasi, bukan teknis mutlak, karena salinan berada di perangkat Guru B. Perlindungan sesungguhnya adalah syarat penggunaan, atribusi, dan laporan.

Saat publikasi, guru wajib mencentang pernyataan: karya milik sendiri atau berlisensi untuk dibagikan, tidak memuat data murid, dan setuju syarat Community Library (tambahkan ke `/terms`).

Alur status:

```
draft ──submit──► pending ──approve──► published ──withdraw──► withdrawn
                     │                    │  └──laporan ≥ ambang──► pending (tersembunyi)
                     └──reject──► rejected└──remove (admin)──► removed
```

Pemeriksaan otomatis di Worker sebelum `pending` (murah, tanpa AI): ukuran, format, tanpa HTML, tanpa pola data pribadi sederhana (nomor HP, email) di teks, tanpa tautan luar selain domain yang diizinkan. Pemeriksaan isi dengan Workers AI **tidak** diusulkan di v1 (aturan 27); bisa dipertimbangkan bila antrean moderasi membesar.

## 12. Antarmuka

- **Tempat katalog:** tab baru **Pustaka** di `/akun/` (React, `web/src/akun/`), dimuat `React.lazy` + skeleton. Di dalam studio (iframe ruang kerja), tombol Pustaka di bilah atas membuka katalog yang sudah difilter ke aplikasi itu.
- **Di setiap studio**, panel Terbitkan/Simpan mendapat satu pilihan tambahan **Publikasikan ke Pustaka** (hanya di ruang kerja PRO, kelas `edu-pro`). Formulir publikasi memakai `FloatingSheet` dengan tombol X merah; panel lanjutan tertutup secara bawaan.
- **Kartu karya:** sampul, judul (`break-words`), mapel · kelas · jumlah soal/slide, nama pembuat, label lisensi, jumlah dipakai. Tombol **Pratinjau** dan **Gunakan karya ini**. Uji lebar 320 px.
- **Pratinjau** dirender di peramban dengan mesin aplikasi yang sama (mis. `engine.js` Quiz dalam iframe sandbox tanpa `allow-same-origin`), memakai `preview.json`.
- **Gunakan karya ini:** studio tujuan dibuka di ruang kerja dengan `#impor=lib:<id>`; studio mengambil paket, memvalidasi, menyimpan sebagai karya baru berjudul sama, lalu memanggil `/use`. Bila studio tidak terbuka di ruang kerja, arahkan ke `/akun/#app/<slug>`.
- Label teks memakai "murid" (aturan 30) dan tanggal format Indonesia (aturan 31, `web/src/lib/tanggal.ts`).
- Ikon secukupnya; tidak memakai ikon sparkles.

## 13. SEO (Keputusan pemilik)

Pilihan A, disarankan: halaman publik `/pustaka/` dan `/pustaka/<slug-karya>` dirender Worker (pola `worker/public.ts`), hanya metadata, sampul, dan ringkasan, `title` dan `meta description` unik, satu `h1`, masuk `sitemap.xml`. Ini membawa guru baru dari mesin pencari ke ekosistem. Isi lengkap dan kunci jawaban tidak pernah ada di halaman publik.

Pilihan B: katalog hanya di `/akun/` (tanpa SEO, `noindex`). Lebih sederhana, tanpa promosi organik.

## 14. Roadmap implementasi

| Tahap | Isi | Berkas utama |
| --- | --- | --- |
| 0 | Persetujuan keputusan di bagian 15 | Dokumen ini |
| 1 | Migrasi 0040, `worker/library.ts` (katalog, detail, publikasi, paket, admin setujui/tolak), pengaturan bawaan di `lib_settings` | `migrations/`, `worker/library.ts`, `worker/index.ts`, `worker/admin.ts` |
| 2 | Tab Pustaka di `/akun/`, pratinjau, Gunakan karya; integrasi **Quiz Studio** (ekspor/impor `quizstudio/2`, ekstraksi gambar ke aset) | `web/src/akun/Pustaka.tsx`, `web/public/tools/quiz-studio/app.js` |
| 3 | Integrasi Worksheet Studio dan Learning Media Studio | `web/public/tools/worksheet-studio/`, `web/src/learning-media-studio/` |
| 4 | Game Studio (`/fork` di server), Lesson Planner, Assessment Studio | `worker/game.ts`, studio terkait |
| 5 | Favorit lanjutan, ulasan dan rating (`lib_reviews`), FTS5, halaman profil pembuat | |
| 6 | Laporan, reputasi kontributor, moderasi `post` untuk pembuat tepercaya | |
| 7 | Karya turunan dan riwayat versi | |

Pengujian per tahap: `npm run typecheck`, `npx vite build web`, `npm run test:quiz` (tahap 2), uji baru `tests/library.mjs` untuk validasi paket (format salah, zip bomb, kunci jawaban di pratinjau, lisensi `pribadi`, akun tanpa hak akses, kuota harian, idempotensi `/use`).

## 15. Keputusan pemilik (diputuskan, lihat bagian 0.1)

1. Isi katalog v1 hanya **paket karya JSON** (tanpa unggah PDF/PPTX bebas). Setuju?
2. PRO Gratis: boleh **menggunakan** karya (kuota 20/bulan)? Boleh **mempublikasikan** (maks. 3)?
3. Moderasi awal `pre` (semua karya disetujui admin) — setuju?
4. SEO: pilihan A (halaman publik `/pustaka/`) atau B (hanya di akun)?
5. Boleh ada karya `access = semua` yang bisa dipakai pengguna Free tanpa akun?
6. Angka bawaan di bagian 10.
7. Hapus akun ikut menghapus karya terbit (usulan: ya, demi kewajiban penghapusan data).
8. FTS5 di tahap 5 (menambah ukuran D1 dan tulis saat publikasi).

## 16. Hal yang tetap perlu dipantau

- Operasi R2 Class A/B dan rasio cache hit di dasbor Cloudflare.
- Ukuran D1 (`lib_items` kecil; tumbuh terutama bila FTS5 aktif).
- Panjang antrean moderasi dan waktu tunggu rata-rata.
- Jumlah laporan per karya dan per pembuat.

## Tab Template (Pustaka)

- Tab pertama Pustaka adalah **Template**: katalog statis di sisi klien (tanpa server/migrasi) berisi template Game Studio (`GAME_TEMPLATES`, dimuat lazy) dan 4 template LKPD (Worksheet Studio). Tab **Karya guru** menampilkan karya guru lain dari katalog server.
- Tombol "Gunakan template" menulis `localStorage['edu.template.impor']` = `{app, id|n, at}` lalu membuka studio. Studio mengambilnya sekali (kedaluwarsa 15 menit), menghapus kuncinya, dan membuat salinan baru.
- Header setiap studio di `/akun` punya tombol **Template** yang membuka Pustaka.
- Di Game Studio mode akun, katalog template bawah diganti kartu tautan ke Pustaka; mode mandiri tetap memakai grid lama.
- "Rancang cepat dari materi" tertutup secara default.

## Template perangkat ajar Kurikulum Merdeka

- Sumber data: `web/src/akun/templateKurikulum.ts`, satu baris per template dengan format `jenjang|kelas|mapel|jurusan|topik|kegiatan|model|dimensi`. Dimuat lazy oleh tab Template; tidak memakai server, D1, atau migrasi.
- Cakupan awal: SD/MI (fase A sampai C), SMP/MTs (VII sampai IX), SMA, MA, dan SMK/MAK dengan berbagai mata pelajaran dan program keahlian. Agama non-Islam, seluruh mapel pilihan SMA, dan sebagian program keahlian SMK belum ada; tambahkan baris baru pada berkas data.
- Isi "kegiatan" adalah konteks guru untuk Bagian 1 prompt Lesson Planner. Sesuai kaidah prompt, ia hanya menjelaskan apa yang dilakukan murid dan tidak mengarang kondisi kelas, nama mitra, atau CP resmi. CP/ATP dibiarkan "Otomatis dicarikan AI".
- Dimensi memakai 8 nama resmi pada prompt (Keimanan dan Ketakwaan, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi). Model memakai nama pada `METODE_OPSI`.
- "Gunakan di Lesson Planner" menulis `localStorage['edu.template.impor']` = `{app:'lesson-planner', jenjang, kelas, mapel, jurusan, topik, kegiatan, model, dimensi, at}`. `perangkat-ajar/App.tsx` membaca lewat `rpp/utils/templateImpor.ts` (kedaluwarsa 15 menit, divalidasi, dipangkas panjangnya), lalu membuka Generator Prompt. Modal mengisi mapel, jenjang, fase, kelas, topik, kegiatan, pendekatan Deep Learning, model, Refleksi 3-2-1 dan Kaizen, rubrik KKTP, serta dimensi, lalu menghapus kuncinya. Identitas dan data guru tidak diubah.
- Tombol "Template" di header studio tidak muncul untuk Hadir dan SADIRA.

## Template slide, kuis, dan LKPD turunan

- `web/src/akun/templateTurunan.ts` membuat tiga template tambahan dari setiap baris `templateKurikulum.ts` (140 baris; slide dibuat dua jenis, Interaksi Kelas dan Slide biasa).
- **Template di dalam editor (Quiz Studio, Worksheet Studio, slide Learning Media Studio).** Tiga editor ini tidak lagi memakai tombol Template di bilah atas ruang kerja; tombol itu disembunyikan untuk ketiganya (`punyaTemplateEditor` di `web/src/akun/templateJembatan.ts`) dan tetap ada untuk aplikasi lain. Template dipilih dari tab di editor:
  - Pola sama di ketiga editor: isi Identitas dulu, lalu pilih cara mengisi Manual · Template · Excel / File · Dibantu AI.
  - Quiz Studio: Identitas ada di langkah pertama; langkah Soal punya tab Manual · Template · Excel / File · Dibantu AI · Bank Soal. Pengaturan soal (durasi, batas percobaan, acak, pembahasan, Bentuk Tes) ada di atas tab sehingga berlaku untuk semua cara isi kecuali Bank Soal. Prompt AI (Markdown dan Excel) memakai Bentuk Tes yang dicentang: hanya bentuk itu yang diminta, aturan dan contoh FORMAT ikut menyesuaikan. Template yang dipilih ditampilkan dulu ringkasannya, lalu guru memilih Tambahkan ke kuis ini atau Ganti semua soal.
  - Worksheet Studio, tab Lembar: kartu Mulai lembar baru berisi 1. Identitas (topik, mapel, sekolah, jenjang, kelas, fase, CP, tujuan; disimpan di `localStorage['edu.ws.ident']`) lalu 2. tab Manual · Template · Excel / File · Dibantu AI, hanya satu panel tampil (pilihan terakhir di `localStorage['edu.ws.src']`). Manual membuat lembar kosong berjudul topik. Prompt AI memakai Identitas. Lembar dari template, Excel, atau AI mengambil kolom Identitas yang masih kosong di lembar itu. Tab Template memuat lima template bawaan lalu Template dari Pustaka. Memakai template membuat lembar baru dengan id baru.
  - Slide: 1. Identitas (judul, mapel, kelas) lalu 2. tab Manual · Template · Excel / File · Dibantu AI. Excel / File menerima .xlsx dan .csv (satu baris satu slide, kolom judul dan isi; template CSV bisa diunduh) serta .md/.txt. Pembaca .xlsx/.csv memakai `web/public/tools/worksheet-studio/excel.js` yang dimuat saat dibutuhkan (`dataDariBaris`, `dataDariTeks`, `CSV_SLIDE` di `simpanan.ts`); maksimal 5 MB dan 60 slide.
  - Cara kerja: halaman Akun memasang `window.EDU_TEMPLATE` (`daftar(app)`, `muat(key)`) dari `templateTurunan.ts` yang dimuat lazy, hanya untuk tiga aplikasi itu. Editor di dalam iframe (asal yang sama) memakai `web/public/edu-template.js` (`EDU_TPL.panel`) dengan gaya `web/public/edu-template.css` (berkas, aman untuk CSP `style-src 'self'`): cari, jenjang, kelas, mapel, 12 kartu per halaman, kerangka saat memuat. Versi Free mandiri tidak punya `EDU_TEMPLATE`, jadi tab Template tidak tampil di Quiz Studio dan slide; Worksheet Studio tetap menampilkan template bawaan. Tanpa request server baru dan tanpa migrasi. Uji: `tests/template-editor.mjs` (bagian dari `npm run test:editor-pro`).
- Isi materi siap pakai ada di `web/src/akun/isi/` (`sd.ts`, `smp.ts`, `sma.ts`, `smk.ts`, diurai oleh `index.ts`). Setiap topik bernomor punya ringkasan, 3 konsep kunci, contoh kehidupan sehari-hari, 4 soal pilihan ganda dengan pembahasan, dan 3 pasangan menjodohkan. Format blok: `@N Topik`, `R` ringkasan, `K` konsep dipisah `|`, `C` contoh, `S soal ~ A ~ B ~ C ~ D ~ huruf ~ pembahasan`, `P kiri = kanan | ...`. Pencocokan memakai nomor baris dan teks topik sekaligus (ada judul topik kembar). Letak kunci jawaban diputar menurut nomor topik sehingga A, B, C, dan D seimbang. Topik tanpa isi memakai kerangka lama bertanda "Guru:".
- Pendalaman per topik ada di `isi/dalam-sd.ts`, `dalam-smp.ts`, `dalam-sma.ts`, `dalam-smk.ts` (140 blok), digabung ke isi dasar bila nomor dan teks topik sama. Kode baris: `T` tujuan (2-4, dipisah ` | `, diawali kata kerja operasional), `A` apersepsi, `Q` pertanyaan pemantik (dipisah ` | `), `W` mengapa penting, `L judul :: langkah | langkah | ...` (contoh terbimbing), `M keliru ~ benar` (miskonsepsi, boleh berulang), `H` soal menantang dengan format sama seperti `S` (2 soal, letak kunci diputar dari `no + 4`), `U tugas ~ pedoman` (tugas penerapan dengan kriteria berhasil). Jangan memakai `|` atau ` ~ ` di dalam kalimat.
- Materi mendalam untuk slide ada di `isi/kaya-sd.ts`, `kaya-smp.ts`, `kaya-sma.ts`, `kaya-smk.ts` (140 blok). Setiap blok: `@N`, lalu tiga baris `D judul :: penjelasan :: Judul: isi | Judul: isi | Judul: isi | Judul: isi :: contoh kontekstual :: interaksi` (urut sesuai baris `K`), satu baris `G instruksi :: kiri = kanan | ...` (4 sampai 6 pasang unik), dan satu baris `H judul kasus :: situasi :: pertanyaan :: petunjuk :: Nama: pendapat :: Nama: pendapat`. Interaksi: `J tanya ~ opsi ~ opsi ~ #b` (jajak berkunci, tanpa `#` berarti survei), `T pertanyaan` (jawaban terbuka), `C pertanyaan` (curah pendapat). Jangan memakai `|`, ` ~ `, atau ` :: ` di dalam kalimat, dan jangan memulai judul kartu dengan `Bahasa`, `Suara`, `Judul`, `Ikon`, atau `Kunci` karena dibaca sebagai opsi. Letak kunci jajak diputar menurut nomor topik oleh `barisInteraksi`.
- Struktur mengikuti standar Generator Prompt (Pembelajaran Mendalam dan scaffolding: pengetahuan awal, konsep, contoh terbimbing, latihan berjenjang, penerapan mandiri).
  - Slide (Learning Media Studio). Setiap topik punya **dua template terpisah** dari isi yang sama. Penyusunnya `web/src/akun/templateSlide.ts` (`slideKelas`, `slideBiasa`), dipanggil lewat `slideTeks(t, logat, konsep)`. Jenisnya tersimpan di `Tpl.konsep` (`kelas` atau `biasa`, lihat `konsepSlide.ts`) dan ikut menjadi `opsi.konsep` saat dibuka di editor.
    - **Interaksi Kelas** (kunci `learning-media-studio-kur-N`, kunci lama dipertahankan): 23 sampai 24 slide, teks singkat, 15 jawaban langsung, tidak pernah lebih dari dua slide berturut-turut tanpa jawaban murid. Urutan: curah pendapat pembuka, Tujuan, Apersepsi dan Pemantik, Tebak Dulu (kekeliruan umum tanpa kunci), Istilah Kunci; **MOTS**: tiap konsep lalu contohnya dengan pertanyaan, Menyimak (mapel bahasa), Ayo Cocokkan, Kerjakan Bersama (langkah terakhir disembunyikan), Langkah Terakhir, Cek Pemahaman, Hindari Miskonsepsi, Kuis Kilat; **HOTS**: Studi Kasus, Adu Pendapat, Buktikan Alasanmu, Uji Nalar, Tantangan Mencipta; penutup Refleksi yang kembali ke dugaan awal.
    - **Slide biasa** (kunci `...-kur-N-biasa`): 26 sampai 28 slide untuk belajar mandiri, tanpa interaksi langsung, penjelasan lengkap dan bisa didengarkan. Urutan: Tujuan, Apersepsi (tulis dugaan), Istilah Kunci; **MOTS**: Gambaran Umum, tiap konsep lengkap, contoh, dan latihannya, Contoh Terbimbing, Ayo Cocokkan, Hindari Miskonsepsi, Latihan 1 Memahami, Latihan 2 Menerapkan; **HOTS**: Studi Kasus, Cara Menganalisis Kasus, Menilai Dua Pendapat, Latihan 3 Menalar, Latihan 4 Menilai Pendapat, Tantangan Mencipta; penutup Pembahasan, Periksa Dugaan Awal, Rangkuman. Slide Refleksi Belajar bawaan deck yang mengirim refleksi ke guru.
    - Slide Tujuan di kedua jenis memakai tiga tahap Pembelajaran Mendalam: Memahami, Mengaplikasi, Merefleksi. Kasus, contoh, miskonsepsi, dan tugas diambil dari isi topik, bukan kalimat umum.
    - Pemilih: panel Template di editor punya pilihan **Jenis slide** yang mengikuti konsep di langkah 2; Library Template menampilkan pilihan yang sama saat jenis Slide dipilih. Kartu diberi label Interaksi Kelas atau Slide biasa. Memilih template menetapkan konsep media sesuai jenisnya.
    - Di layar lebar (minimal 1000 px dan mendatar), slide yang memuat interaksi disusun dua kolom: materi di kiri, pertanyaan di kanan (`interaksiKelasDeck.ts`).
  - Slide template memakai fitur slide kaya yang sudah ada:
    - **Ilustrasi bergerak** (`[Ilustrasi]`, ikon dari `ikonIlustrasi.ts`): kumpulan ikon mapel di sampul (`IKON_MAPEL`), alur Paham > Terapkan > Berhasil di Tujuan, peta alur konsep di Gambaran Umum, ikon konsep bila nama konsep dikenali, Keliru > Benar di Miskonsepsi, Coba > Periksa > Bagikan di Tantangan Mencipta, dan ikon refleksi. Gerak dibuat beragam: melayang, lompat, gelombang, berdenyut, goyang.
    - **Istilah Kunci** (Key Vocabulary, Kosakata Kunci) sebelum Materi: kartu `[Kosakata]` dari `pasang` dengan tombol suara (en-US/en-GB untuk Inggris, id-ID untuk lainnya) dan ikon bila dikenali.
    - **Listening untuk mapel bahasa** (Bahasa Indonesia, Bahasa Inggris, Bahasa Arab): slide Listening Practice / Menyimak sesudah Contoh dalam Kehidupan. Contoh berbentuk dialog (`A: "..." B: "..."`) menjadi `[Dialog]` bersuara; selain itu `[Dengar]` dengan teks tersembunyi dan tugas menyimak. Bahasa Arab memakai transliterasi Latin, jadi suaranya id-ID.
    - **Latihan interaktif beragam (Slide biasa).** Slide Latihan menjadi slide soal (`kind: 'soal'`, terkunci untuk murid sampai dijawab): Latihan 1 = PG + Benar/Salah (+ PG listening dengan `Audio:` untuk mapel bahasa); Latihan 2 = PG + Menjodohkan (dari `pasang`); Latihan 3 = PG menantang + Isian singkat + Uraian menalar dari miskonsepsi (pedoman jawaban dari `benar`). Pernyataan Benar/Salah dibuat dari soal ber-"..." yang tidak dipakai di slide, diisi opsi benar atau salah bergantian per topik; cadangannya miskonsepsi (Salah). Pembahasan menyebut "Latihan N, soal M".
  - Penanda baru `[Soal]` di `slideKaya.ts` memakai format baris `soalLatihan.ts` (PG, PG kompleks, Benar/Salah, Menjodohkan, Isian, Uraian, `Audio:`/`Bahasa:`). `drafDariTeksKaya` menjadikan slide yang berisi `[Soal]` slide soal (`DrafKaya.kind = 'soal'`); bila slide itu juga punya baris lain, baris lain tetap menjadi slide kartu dengan judul sama sebelum slide soal. Dipakai Learning Media Studio (`dataDariTemplate`, `dataDariTeks`) dan panel Impor slide AI. Di slide kartu, `[Soal]` tampil sebagai poin pertanyaan; `periksaKaya` memberi catatan bila baris berkunci tidak terbaca.
  - Game Sort & Match: setiap topik kurikulum punya kartu game `game-sort-kur-N` (140 kartu, semua mapel) dari `sortSpek` di `templateTurunan.ts`. Isinya 10 sampai 11 kartu sortir ke kategori Pernyataan tepat dan Pernyataan keliru: konsep kunci dan pasangan yang benar (tepat), pasangan yang ditukar dan miskonsepsi (keliru), masing-masing dengan pembahasan, ditambah 4 soal konsep berkunci. Latar mengikuti mapel (laboratorium untuk IPA, bengkel untuk kejuruan SMK, nusantara untuk IPS, agama, seni, dan budaya). Label maksimal 80 karakter, pembahasan 240. Total template kurikulum menjadi 872.
  - Varian British English: 8 topik Bahasa Inggris punya kartu tambahan "(British English)" untuk slide, kuis, dan LKPD (kunci `...-gb`), sehingga total template kurikulum 732 sebelum kartu Sort & Match. `logatBaris` di `templateTurunan.ts` menyeragamkan ejaan per baris (colour/color, favourite/favorite, behaviour/behavior, centre/center, metre/meter, organise/organize, dan lainnya), mengganti kosakata Amerika ke Inggris hanya pada varian British (vacation/holiday, mom/mum, soccer/football, movie/film, dan lainnya), dan mengganti penanda suara `en-US` menjadi `en-GB`. Baris yang memuat kata Indonesia tidak diubah. Varian bawaan memakai ejaan American English. Pemilih suara slide (`pickV` di kedua `materiHtml.ts`) juga mengutamakan suara perempuan Inggris (Serena, Kate, Libby, Sonia, Hazel, Google UK English Female) untuk `en-GB`.
  - Kuis (Quiz Studio): 9 soal. Memahami: 4 pilihan ganda dan 1 menjodohkan. Menalar: 2 pilihan ganda menantang. Mengaplikasi: tugas penerapan dengan pedoman. Merefleksi: soal miskonsepsi ("Temanmu berpendapat ...") dengan pedoman jawaban.
  - LKPD (Worksheet Studio): tujuan spesifik, apersepsi dan pemantik, bacaan ringkas, daftar konsep, contoh, contoh terbimbing, 3 soal pilihan ganda, 1 soal menjodohkan, soal miskonsepsi, lalu Mengaplikasi (checklist langkah dari kegiatan, tabel hasil, tugas penerapan, foto bukti) dan Merefleksi (refleksi dan penilaian diri berdasarkan dimensi profil).
  - Empat contoh LKPD bawaan Worksheet Studio (`TPL` di `public/tools/worksheet-studio/app.js`) juga berisi bacaan dan soal sungguhan.
  - Uji: `npm run test:template` memeriksa kelengkapan pendalaman 140 topik, mengurai semua kuis dengan parser Quiz Studio asli, memeriksa slide dengan `periksaKaya` serta urutan dan jumlah isi tiap slide, tiga slide soal dengan lima jenis soal, ilustrasi dan istilah bersuara, listening pada mapel bahasa, memeriksa jenis blok LKPD, keseimbangan kunci, serta misi kesembilan template game.
- Serah terima lewat `localStorage['edu.template.impor']`: `{app, ..., at}`. Quiz Studio membaca `md` (Markdown kuis), Worksheet Studio membaca `ws` (lewat `cleanWs`), Learning Media Studio membaca `teks` (format slide kaya). Semua kedaluwarsa 15 menit, divalidasi, dan kuncinya dihapus setelah dipakai. Learning Media Studio meminta konfirmasi bila sudah ada media yang sedang dikerjakan. Template baru selalu membuat salinan baru, kuis dan LKPD lama tidak ditimpa.
- Warna per jenis ada di `templateWarna.ts` (kuning RPP/ATP, biru slide, hijau kuis, oranye LKPD, ungu game, merah muda asesmen) dan dipakai di kartu template, tombol filter, serta kartu karya guru di Pustaka. Warna teks gelap di atas latar terang atau putih di atas latar gelap agar kontras.
- Pencarian: klien saja, tanpa server. Beberapa kata dicocokkan sekaligus (semua harus ada), tanpa memedulikan huruf besar, aksen, atau tanda baca. Kata sampai 3 huruf dicocokkan utuh (mis. "iv" tidak cocok dengan "aktivitas"), kata lebih panjang dicocokkan dari awal kata. Yang dicari: topik, kegiatan, mapel, jurusan, jenjang dan sinonimnya (SD/MI, SMP/MTs, ...), kelas, fase, model belajar, dimensi, dan jenis template. Filter jenis, jenjang, kelas, dan mapel saling menyaring, dengan jumlah per jenis dan tombol Atur ulang.
