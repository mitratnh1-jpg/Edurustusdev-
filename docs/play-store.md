# Jalur Play Store

Rencana bertahap: audit, host app dan mode app, Free Terbatas, PWA, TWA, uji tertutup, billing, rilis. Fase 0 ada di `docs/audit-play.md`. Rahasia (service account JSON, kunci SMTP, Client Secret) tidak pernah masuk repo; pakai `wrangler secret put`.

## Fase 1: host app dan mode app

Host khusus aplikasi: `app.edu.rutusdev.com`. Situs web `edu.rutusdev.com` tidak berubah perilakunya.

### Di Worker (`worker/app-host.ts`)

- `/` dialihkan ke `/akun/`.
- `/admin`, `/api/admin`, `/donasi`, dan daftar harga `/api/edu/plans` ditolak (403).
- `robots.txt` menolak semua perayap; sitemap, feed, dan `ads.txt` 404.
- `/api/*`, `/s/*`, `/media/*` tetap berjalan. Halaman lain yang lewat Worker dialihkan 301 ke situs web.
- Semua respons Worker di host app diberi `X-Robots-Tag: noindex, nofollow`.
- Pemeriksaan Origin API Edu dan event menerima asal host app hanya bila permintaan memang datang ke host app.

### Di peramban (`web/src/lib/appMode.ts`, `isApp()`)

Mode app aktif bila host adalah host app. Di localhost bisa diuji dengan `?app=1` (matikan dengan `?app=0`). Mode app menyembunyikan:

- tab Paket dan Keranjang, harga, tombol beli/perpanjang, daftar Free, dan teks ajakan berbayar; diganti catatan "Kelola langganan di situs web.";
- SADIRA PRO (tidak dijual di Android pada rilis awal);
- tautan donasi, CTA footer, tombol bot, dan iklan di studio.

PRO Sekolah hanya dijual di web.

### Langkah manual (sekali)

1. Cloudflare dashboard → Worker → Settings → Domains & Routes → tambah Custom Domain `app.edu.rutusdev.com`. Jangan ubah domain yang sudah ada.
2. Database cloud → Authentication → URL Configuration → Redirect URLs: tambah `https://app.edu.rutusdev.com/**`.
3. Turnstile → widget yang dipakai `/akun/` → Hostnames: tambah `app.edu.rutusdev.com`.
4. Google Cloud Console → OAuth client → Authorized JavaScript origins: tambah `https://app.edu.rutusdev.com`.

### Uji

`npm run test:app` memeriksa pengalihan, blokir, robots, noindex, Origin, dan logika `isApp()`, termasuk bahwa host web tidak berubah.

Beban server: tidak ada kueri baru. Mode app justru melewati pengambilan katalog harga.
