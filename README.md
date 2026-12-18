# Rutusdev Edu

Portal dan CMS untuk guru Indonesia — `edu.rutusdev.com`. Implementasi dari dokumen *Rancangan Produk, Pengalaman Pengguna & Arsitektur Teknis v1.0*, memakai pola Rutusmaps (Cloudflare Workers + D1 + R2 + Access).

| Bagian | Lokasi | Catatan |
|---|---|---|
| Situs publik (SSR) | `worker/public.ts`, `worker/layout.ts`, `web/public/edu.css` | HTML langsung berisi konten, title, canonical, OG, JSON-LD. Tanpa JS wajib. |
| API admin + peran | `worker/admin.ts`, `worker/access.ts`, `shared/entities.ts` | JWT Access diverifikasi di Worker; admin/editor; log aktivitas. |
| CMS (React/Vite) | `web/src/admin/` → `/admin/` | Konten, Aplikasi, Media, Prompt Studio (+ impor Markdown), Pengaturan, Analitik, Log. |
| Media R2 | `worker/media.ts` | Validasi magic bytes, kunci acak, public/private, SVG ditolak. Gambar dikompres di peramban (WebP ≤1600px, target ~220 KB); server membatasi 2 MB / 4096px. |
| SEO | `worker/seo.ts` | `sitemap.xml` dari D1 (hanya published), `robots.txt`, redirect 301 slug. |
| Aplikasi guru (MVP) | `web/public/tools/*` | Quiz Studio 2.0 (jalur Basic + Connected Apps Script atau Pengumpul hasil PRO) — berjalan di peramban, tanpa akun. Lihat `docs/QUIZ-STUDIO.md`. |
| Assessment Studio | `web/tools/assessment-studio/index.html` + `web/src/assessment-studio/` → `/tools/assessment-studio/` | Kisi-Kisi & Kartu Soal (Identitas → Data Master → Data Soal → Cetak), React + Tailwind, dibangun Vite. Impor/ekspor Excel, Word, teks. Data di peramban (localStorage). Foto pendukung soal dan logo sekolah hanya lewat unggah dari perangkat (data URL di peramban); tanpa embed dan tautan gambar, sehingga memakai CSP bawaan yang ketat. |
| Lesson Planner | `web/tools/lesson-planner/index.html` + `web/src/perangkat-ajar/` → `/tools/lesson-planner/` | Perangkat Ajar Terpadu (ATP → RPP → Materi → Cetak), React + Tailwind, dibangun Vite. Data di peramban (localStorage). |
| Hadir | `web/tools/hadir/index.html` + `web/src/hadir/` → `/tools/hadir/` | Presensi, nilai, jurnal, kas kelas, dan tautan wali murid. Satu akun guru dengan SADIRA PRO di database cloud yang sama. Lihat `docs/HADIR.md`. |
| Akun dan Edu PRO | `web/akun/index.html` + `web/src/akun/` → `/akun/`, `worker/edu.ts`, `web/public/edu-cloud.js`, `migrations/0025_edu_pro_cloud.sql`, `supabase/migrations/20261219000000_edu_pro.sql` | Satu halaman untuk akun guru, paket PRO, tagihan transfer, kursi sekolah, pengumpul hasil, cadangan cloud, dan berkas. Tombol Cloud di kelima studio. Lihat `docs/EDU-PRO.md`. |
| Tutorial aplikasi | `worker/app-tutorial.ts`, `worker/quiz-tutorial.ts`, `web/public/tutorial.js`, `web/public/tutorial.css` | Tombol **Lihat tutorial** dan panel langkah di halaman `/apps/<slug>/` untuk Quiz Studio, Lesson Planner, dan Assessment Studio. Aplikasi baru: tambahkan tutorialnya di `TUTORIALS` pada `app-tutorial.ts`. |
| Kontak | `worker/contact.ts`, `web/public/contact.js`, `migrations/0006_kontak.sql` | Halaman Kontak + footer memuat WhatsApp/Telegram/Instagram/Email (diatur di CMS → Website). Formulir → D1, dibaca di CMS → Pesan masuk (admin). Turnstile wajib di produksi: isi `TURNSTILE_SITE_KEY` di `wrangler.jsonc`, lalu `npx wrangler secret put TURNSTILE_SECRET`. Tanpa itu formulir disembunyikan (fail-closed). |
| Iklan | `worker/ads.ts`, `web/public/ads.js`, `migrations/0009_iklan.sql`, `docs/ADSENSE.md` | Slot iklan 3 jalur (AdSense/sponsor/script), ads.txt, persetujuan, CSP nonce. Default mati. |
| Skema | `migrations/` | `0001_init`, `0002_seed_awal` (pilar, katalog, preset, pengaturan; tanpa konten palsu). |

## Mulai (lokal)

```bash
npm install
cp .dev.vars.example .dev.vars
npx wrangler d1 migrations apply rutusdev-edu --local   # npm run d1:migrate:local
npm run build && npm run dev:api                         # http://localhost:8787  (admin: /admin/)
```
Lokal tanpa Access: `ALLOWED_ORIGIN` di `wrangler.jsonc` harus `http://localhost:8787` dan `.dev.vars` berisi `DEV_ADMIN_EMAIL`. **Jangan** pakai ini di produksi (bypass hanya aktif untuk origin localhost).

## Deploy produksi

1. `npx wrangler d1 create rutusdev-edu` → isi `database_id` di `wrangler.jsonc`; `npx wrangler r2 bucket create rutusdev-edu-media`.
2. `npm run d1:migrate`.
3. Buat dua aplikasi Cloudflare Access (lihat `docs/CLOUDFLARE-ACCESS.md`), isi `CF_ACCESS_TEAM_DOMAIN` dan `CF_ACCESS_AUD` di `wrangler.jsonc`, lalu simpan `ADMIN_EMAILS` sebagai Secret (`npx wrangler secret put ADMIN_EMAILS`).
4. `npm run deploy` (menjalankan `check:release` → gagal bila masih ada placeholder).
5. Custom domain `edu.rutusdev.com` ke Worker; kirim sitemap ke Search Console.

## Pengujian

`npm run test:quiz`: schema/parser/importer Quiz Studio + Apps Script (layanan Google tiruan).

`npm run test:app`: host app (`app.edu.rutusdev.com`) tanpa peramban. Lulus langsung setelah `npm ci`.

`npm run test:app:e2e`: uji peramban (Chromium lewat Playwright): `tests/app-no-purchase.mjs`, `tests/e2e-sadira-mode.mjs`, `tests/e2e-sadira-pulse.mjs`. Playwright dipatok di `devDependencies` (`1.63.0`), tetapi browsernya tidak ikut `npm ci`. Pasang sekali:

```
npx playwright install chromium
```

`tests/e2e-quiz-studio.mjs` dan `tests/e2e-quiz-video.mjs` belum ikut `test:app:e2e`: keduanya usang sejak Quiz Studio menjadi wizard empat langkah dan perlu ditulis ulang.

`npm run test:edu` (Node ≥ 22.5): API Edu PRO (cadangan, pengumpul hasil, penilaian, kuota, admin, pembersihan) dengan D1 tiruan.

`npm run test:smoke` (Node ≥ 22.5): menjalankan Worker terhadap SQLite nyata dengan D1/R2 tiruan — SSR, SEO, 401 tanpa JWT, CSRF, peran editor, upload, redirect slug, cron scheduled.

## Status kejujuran

Sudah diuji: logika Worker lewat `test:smoke`, sintaks seluruh TS/JS, dan migrasi pada SQLite. **Belum diuji**: `tsc` penuh (butuh `npm install`), build Vite, panel admin di peramban, Access nyata (JWKS/AUD), R2/D1 sungguhan, Lighthouse/Core Web Vitals, WCAG audit, restore backup. Lihat `docs/OPERASIONAL.md` untuk daftar uji sebelum rilis.
