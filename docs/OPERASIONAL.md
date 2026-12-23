# Operasional & daftar uji sebelum rilis

## Keputusan default MVP (dari dokumen rancangan)
Admin utama + editor terbatas; aplikasi tanpa akun murid (data di peramban); konten Bahasa Indonesia; tanpa paywall; gambar publik via R2 lewat Worker (Cloudflare Images belakangan); satu Worker + custom domain.

## Peran
- **admin**: semua, termasuk menerbitkan/menjadwalkan/mengarsipkan, menghapus, pengaturan, pengguna, log.
- **editor**: membuat/mengubah konten hanya sebagai `draft`/`review`; tidak dapat mengubah konten yang sudah terbit.

## Alur editorial
Prompt Studio → AI eksternal → tempel hasil → formulir terisi sebagai draft → tinjau fakta/pedagogi/hak gambar → `review` → admin `published` atau `scheduled` (cron tiap 10 menit menerbitkan). Slug berubah pada konten terbit → redirect 301 otomatis.

## Cache
HTML publik: `max-age=60, s-maxage=300` + Cache API. Simpan di admin membuang URL terkait di lokasi Worker; isi secret `CF_ZONE_ID` + `CF_API_TOKEN` (izin Cache Purge) untuk membuang di seluruh jaringan: `npx wrangler secret put CF_API_TOKEN`.

## Backup/restore
`.github/workflows/d1-backup.yml` mencadangkan D1 dan database cloud tiap minggu ke bucket R2 privat, terenkripsi, lalu mencoba memulihkannya. Workflow ini gagal sampai bucket dan empat secret dipasang; langkahnya di `docs/BACKUP-RESTORE.md` bagian **Jadwal otomatis**.

## Uji otomatis
`.github/workflows/uji.yml` berjalan di setiap pull request dan setiap perubahan di `main`: pemeriksaan tipe dan ikon, build, uji cepat (`npm run test:cepat`), semua migrasi dan uji SQL di PostgreSQL 17 (`npm run test:sql`, `npm run test:pulih:cloud`), serta uji peramban SADIRA Free, Hadir, Assessment Studio, Game Studio, dan halaman Akun. Agar perubahan yang gagal uji tidak bisa masuk, pemilik repo perlu mengaktifkan perlindungan branch: Settings, Branches, Add rule untuk `main`, Require status checks, lalu pilih tiga pekerjaan **Uji**.

## Checklist rilis (belum dijalankan; wajib sebelum mengumumkan)
- [ ] `npm install && npm run typecheck && npm run build && npm run test:smoke && npm run check:release`
- [ ] Workflow **Uji** hijau, atau `npm run test:cepat && npm run test:sql && npm run test:pulih:cloud` lulus di komputer sendiri
- [ ] Migrasi lokal & staging berulang tanpa galat
- [ ] Cadangan terbaru ada sebelum migrasi (`docs/BACKUP-RESTORE.md`)
- [ ] Struktur database cloud sama dengan repo: `DATABASE_URL='…' LOKAL_URL='postgresql://postgres@localhost/postgres' bash scripts/cek-struktur.sh` menjawab `SAMA`. Skrip ini hanya membaca database cloud.
- [ ] Access: 4 uji di `CLOUDFLARE-ACCESS.md`; JWT salah/tanpa AUD/kedaluwarsa ditolak
- [ ] Upload: batas ukuran, MIME, file private tidak bisa diakses publik
- [ ] `curl -s https://edu.rutusdev.com/apps/quiz-studio/ | grep -E "<title|canonical|ld\+json"` (HTML mentah berisi SEO)
- [ ] Validasi structured data, sitemap, robots, redirect, 404; kirim sitemap ke Search Console
- [ ] CSP: mulai `CSP_REPORT_ONLY=1`, periksa konsol di beranda, admin, dan tiga alat, lalu set `0`
- [ ] Lighthouse/WebPageTest di ponsel kelas menengah (LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1); audit WCAG 2.2 AA (keyboard, kontras, fokus, target sentuh)
- [ ] Tulis konten awal nyata (artikel/panduan) — situs sengaja tidak berisi konten contoh
- [ ] Isi CMS → Website: email kontak & tautan sosial; unggah gambar sampul dengan teks alternatif
- [ ] Kebijakan privasi ditinjau pemilik produk/hukum

## Batas yang disengaja
Alat guru memakai templat, bukan AI (tidak ada kunci API, biaya, atau data keluar). Kuis unduhan tidak mengirim skor. Tidak ada gambar OG bawaan: setiap artikel/aplikasi memakai sampulnya sendiri; tambahkan gambar OG default jika diinginkan.

## Game Studio: kelas live

- Batas kelas sementara 40 murid dan jatah sesi ruang kelas per bulan (PRO 4). Paket sesi tambahan (10 sesi, Rp10.000) ditambahkan admin setelah pembayaran dikonfirmasi lewat `POST /api/admin/game/credits` dengan `{ "uid": "...", "sessions": 10, "note": "..." }`.
- Perubahan batas dari admin (`POST /api/admin/game/config`) bisa tertunda sampai 30 detik karena cache pengaturan di isolate.
- Sebelum menaikkan batas atau membuka paket Game Class, jalankan `node scripts/simulasi-kelas.mjs <alamat> <kode ruang> 40` pada server lokal atau staging dan catat jumlah request, p95, dan jumlah 429. Target per kelas 20 murid: sekitar 2.500 request dan 1.800 tulis D1; kelas 40 murid sekitar 3.600 request.
- Migrasi D1 `0042_game_studio_jatah_kelas` dan `0043_game_studio_indeks_kinerja` perlu dijalankan sebelum kode baru dirilis. Tanpa 0042, mulai ruang kelas gagal karena kolom `rooms_started` dan tabel kredit belum ada.
