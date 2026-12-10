# Operasional & daftar uji sebelum rilis

## Keputusan default MVP (dari dokumen rancangan)
Admin utama + editor terbatas; aplikasi tanpa akun siswa (data di peramban); konten Bahasa Indonesia; tanpa paywall; gambar publik via R2 lewat Worker (Cloudflare Images belakangan); satu Worker + custom domain.

## Peran
- **admin**: semua, termasuk menerbitkan/menjadwalkan/mengarsipkan, menghapus, pengaturan, pengguna, log.
- **editor**: membuat/mengubah konten hanya sebagai `draft`/`review`; tidak dapat mengubah konten yang sudah terbit.

## Alur editorial
Prompt Studio → AI eksternal → tempel hasil → formulir terisi sebagai draft → tinjau fakta/pedagogi/hak gambar → `review` → admin `published` atau `scheduled` (cron tiap 10 menit menerbitkan). Slug berubah pada konten terbit → redirect 301 otomatis.

## Cache
HTML publik: `max-age=60, s-maxage=300` + Cache API. Simpan di admin membuang URL terkait di lokasi Worker; isi secret `CF_ZONE_ID` + `CF_API_TOKEN` (izin Cache Purge) untuk membuang di seluruh jaringan: `npx wrangler secret put CF_API_TOKEN`.

## Backup/restore
`.github/workflows/d1-backup.yml` (ekspor terenkripsi mingguan). **Uji restore** ke D1 staging: `wrangler d1 execute rutusdev-edu-staging --remote --file d1.sql`. R2: atur lifecycle/replikasi sesuai kebutuhan.

## Checklist rilis (belum dijalankan; wajib sebelum mengumumkan)
- [ ] `npm install && npm run typecheck && npm run build && npm run test:smoke && npm run check:release`
- [ ] Migrasi lokal & staging berulang tanpa galat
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
