# Jalur Play Store

Rencana bertahap: audit, host app dan mode app, Free Terbatas, PWA, TWA, uji tertutup, billing, rilis. Fase 0 ada di `docs/audit-play.md`. Rahasia (service account JSON, kunci SMTP, Client Secret) tidak pernah masuk repo; pakai `wrangler secret put`.

## Fase 1: host app dan mode app

Host khusus aplikasi: `app.edu.rutusdev.com`. Situs web `edu.rutusdev.com` tidak berubah perilakunya.

### Di Worker (`worker/app-host.ts`)

- `/` dialihkan ke `/akun/`.
- `/admin`, `/api/admin`, `/donasi`, dan daftar harga `/api/edu/plans` ditolak (403).
- `robots.txt` menolak semua perayap kecuali `/.well-known/assetlinks.json` (`Allow` ditulis sebelum `Disallow: /`), karena Digital Asset Links tidak boleh diblokir robots.txt. `/.well-known/` tidak pernah dialihkan. Sitemap, feed, dan `ads.txt` 404.
- `/api/*` dan `/media/*` tetap berjalan. `/s/*` (halaman murid berisi HTML buatan guru) dialihkan 301 ke `edu.rutusdev.com/s/*`, sehingga di TWA terbuka di Custom Tab, di luar konten aplikasi: HTML guru boleh memuat skrip `https:` apa pun, termasuk iklan atau analitik pihak ketiga, dan itu tidak boleh berjalan di dalam app. Tautan murid yang dibuat studio sudah memakai domain web, jadi alur murid tidak berubah. Halaman lain yang lewat Worker juga dialihkan 301 ke situs web.
- Tanpa tautan ke `rutusdev.com` di mode app (situs itu memuat daftar harga jasa): disembunyikan lewat `.edu-app` di `edu-head.css`, dan `edu-app.js` untuk halaman yang tidak memuat `edu-ruang.js`. Diuji `tests/app-no-purchase.mjs` di `/akun/` dan semua alat.
- `/akun/` di host app tanpa chatbot Asisten: Worker membuang `bot-fab.js` dari HTML, dan skripnya juga berhenti sendiri di host app.
- Semua respons Worker di host app diberi `X-Robots-Tag: noindex, nofollow`.
- Pemeriksaan Origin API Edu dan event menerima asal host app hanya bila permintaan memang datang ke host app.

### Di peramban (`web/src/lib/appMode.ts`, `isApp()`)

Mode app aktif bila host adalah host app. Di localhost bisa diuji dengan `?app=1` (matikan dengan `?app=0`). Mode app menyembunyikan:

- tab Paket dan Keranjang, harga, tombol beli/perpanjang, daftar Free, dan teks ajakan berbayar; diganti catatan netral "Akses mengikuti paket akun Anda." (`APP_NOTE`), tanpa menyebut atau mengarahkan ke tempat membeli;
- SADIRA PRO (tidak dijual di Android pada rilis awal);
- tautan donasi, CTA footer, tombol bot, dan iklan di studio.

PRO Sekolah hanya dijual di web.

### Langkah manual (sekali)

1. Cloudflare dashboard → Worker → Settings → Domains & Routes → tambah Custom Domain `app.edu.rutusdev.com`. Jangan ubah domain yang sudah ada.
2. Database cloud → Authentication → URL Configuration → Redirect URLs: tambah `https://app.edu.rutusdev.com/**`.
3. Turnstile → widget yang dipakai `/akun/` → Hostnames: tambah `app.edu.rutusdev.com`.
4. Google Cloud Console → OAuth client → Authorized JavaScript origins: tambah `https://app.edu.rutusdev.com`.

### Uji

`npm run test:app` (tanpa peramban) memeriksa pengalihan, blokir, robots, noindex, Origin, manifest statis, dan logika `isApp()`, termasuk bahwa host web tidak berubah. `npm run test:app:e2e` menjalankan uji Chromium (`tests/app-no-purchase.mjs` dan uji e2e SADIRA); butuh `npx playwright install chromium` sekali.

Beban server: tidak ada kueri baru. Mode app justru melewati pengambilan katalog harga.

## Fase 3: PWA dan hapus akun

### PWA (hanya mode app)

- Manifest statis untuk PWABuilder: `/akun`, `/akun/`, dan `/akun/index.html` masuk `run_worker_first`. `akunPage()` di `worker/app-host.ts` mengambil aset apa adanya (header `_headers`, termasuk CSP, tetap utuh). Hanya di host app, HTMLRewriter menyisipkan `<link rel="manifest">` dan `theme-color` ke `<head>`. Di `edu.rutusdev.com` aset diteruskan tanpa diubah dan tanpa `secure()`. Beban server: satu invokasi Worker per buka halaman `/akun/` (HTML saja, bukan JS/CSS/gambar), tanpa D1, KV, atau database cloud.
- `installApp()` di `web/src/lib/appMode.ts` tetap menambahkan `<link rel="manifest">` dan `theme-color`, lalu mendaftarkan service worker `/akun/sw.js` (scope `/akun/`). Di `edu.rutusdev.com` tidak ada manifest dan tidak ada service worker.
- `web/public/manifest.webmanifest`: "Rutusdev Edu: Hadir Guru", short name "Hadir Guru", `start_url` `/akun/`, standalone, tema `#0369A1` (biru utama versi web), ikon 192/512 biasa dan maskable (`icon-maskable-*.png`).
- Service worker hanya menyimpan aset statis milik sendiri (`/assets/*` cache-first karena nama berkas ber-hash; CSS, JS, gambar lain stale-while-revalidate) dan halaman `/akun/` sebagai cadangan saat luring, maksimal 120 entri. Tidak pernah menyimpan `/api`, `/media`, `/s`, admin, donasi, permintaan selain GET, atau respons dari asal lain (database cloud). Presensi luring tidak dibuat (belum diputuskan); Hadir tetap butuh koneksi.
- CSP `/akun*` di `web/public/_headers`: `worker-src 'self'; manifest-src 'self'` (sebelumnya `worker-src 'none'`). Halaman lain tidak berubah.
- `web/public/.well-known/assetlinks.json`: paket `com.rutusdev.edu.hadir` dengan daftar fingerprint kosong, disajikan `application/json`. Isi fingerprint SHA-256 dari Play App Signing pada fase 4.

### Hapus akun (wajib Play)

- Tautan **Hapus akun** (merah) di footer `/akun/`, juga lewat `/akun/#hapus-akun`. Bila belum masuk, halaman meminta masuk dulu lalu jendela terbuka setelah masuk.
- Jendela berisi daftar data yang terhapus, peringatan untuk paket berbayar aktif dan pemilik paket sekolah, tombol **Unduh ekspor data dulu**, kolom ketik `HAPUS`, dan tombol merah **Hapus akun permanen**.
- `DELETE /api/edu/account` dengan `{"confirm":"HAPUS"}`, urutan jujur:
  1. `purgeUser()` menghapus berkas R2 dan baris D1 (berulang per 1000 sampai habis, lalu memastikan tidak ada sisa). Bila gagal: 502 "Penghapusan data belum tuntas. Coba lagi." dan akun **tidak** dihapus.
  2. Pengguna dihapus lewat API admin layanan akun memakai kunci rahasia Worker (`SADIRA_DB_SECRET`, tidak pernah ke peramban). Bila gagal: 502, aman diulang (data D1/R2 sudah kosong, `purgeUser` idempoten).
  3. `{ ok: true }` hanya setelah keduanya selesai. Data database cloud ikut terhapus karena semua tabel memakai `on delete cascade` ke `auth.users`.
- `purgeUser` tidak bergantung pada keberadaan pengguna auth, jadi antrean penghapusan tidak dibutuhkan. Cron `purge_check` tetap ada sebagai jaring pengaman.
- Halaman publik `https://edu.rutusdev.com/hapus-akun/` (boleh diindeks, ada di sitemap dan footer): langkah lewat aplikasi atau `/akun/#hapus-akun`, data yang terhapus dan yang tersisa, serta formulir permintaan untuk yang tidak bisa masuk. Formulir memakai handler kontak (`service: "hapus-akun"`, Origin, Turnstile, rate limit, honeypot, batas harian) dan masuk ke **Sistem → contact_messages** di panel admin sebagai layanan `lainnya` dengan pesan berawalan `[Hapus akun]` (kolom `service` dibatasi CHECK, jadi tidak perlu migrasi). Admin memproses manual: balas ke email itu, minta konfirmasi dari pemilik email, lalu hapus akun dari panel database cloud.
- URL penghapusan untuk formulir Play Console: **`https://edu.rutusdev.com/hapus-akun/`**.

Beban server: tidak ada beban rutin baru. Hapus akun memakai beberapa penghapusan D1/R2 lalu satu panggilan ke layanan akun saat guru menekan tombol. Halaman `/hapus-akun/` di-cache edge seperti halaman publik lain. Service worker mengurangi unduhan ulang aset di aplikasi.

## Kepatuhan Google Play (rilis pertama)

Model monetisasi rilis pertama: **konsumsi-saja**. Tidak ada pembelian, keranjang, harga, upgrade, atau tautan checkout di host app; teks netral "Akses mengikuti paket akun Anda." tanpa tautan dan tanpa menyebut situs web, karena arahan mengelola atau membeli di luar app pun dapat dinilai ajakan ke metode pembayaran lain. `tests/app-no-purchase.mjs` memeriksa teks seperti "di situs web" atau "kelola langganan" tidak muncul. Play Billing hanya dikerjakan bila nanti diputuskan menjual di dalam app.

- Kebijakan privasi (`/privacy/`): target pengguna guru dewasa, data murid yang dimasukkan guru, pihak ketiga dan perannya, retensi per jenis data, dua jalur hapus akun, kontak, tanggal pembaruan.
- Matriks Data safety: `docs/data-safety.md`.
- Pemberitahuan AI (`web/src/lib/aiNotice.ts`, hanya `isApp()`): jendela satu kali (tanda `edu.ai-notice` di localStorage) sebelum prompt AI pertama disalin di Lesson Planner (Prompt Induk, impor slide AI, panduan Excel) dan Assessment Studio. Fitur AI di app hanya menyalin prompt untuk ditempel guru ke layanan AI pilihannya; Asisten (Workers AI) hanya ada di situs web. X membatalkan tanpa menandai.
- Tes tanpa jalur beli: `tests/app-no-purchase.mjs`, dijalankan oleh `npm run test:app:e2e` (lihat `docs/audit-play.md`).
- Penolakan di database cloud: migrasi `supabase/migrations/20270101000002_edu_tolak_beli_app.sql` menambah `edu.assert_not_app_origin()`, yang membaca `current_setting('request.headers', true)` dan menolak bila `origin` = `https://app.edu.rutusdev.com` (huruf besar dan garis miring akhir dinormalkan). Dipanggil di awal `edu_checkout`, `edu_order_submit`, `edu_order_cancel`, `teacher_payment_create`, `teacher_payment_submit`, dan `teacher_payment_cancel`. Panggilan dari Worker (tanpa Origin) dan dari situs web tetap berjalan. Fungsi ini tidak bisa dipanggil langsung oleh `anon`/`authenticated`. Uji: `supabase/tests/edu_tolak_beli_app.sql` (18 uji). Origin bisa dipalsukan oleh klien selain peramban, jadi ini pagar tambahan agar app tidak bisa membeli, bukan kontrol keamanan; hak akses tetap dihitung server. **Langkah manual:** terapkan migrasi ini di database cloud. Bila nanti ada migrasi yang mengganti salah satu fungsi itu, sertakan lagi `perform edu.assert_not_app_origin();` di awal badannya.
- Tidak ada SDK iklan atau analitik di paket Android.

### Evaluasi `scope` manifest

`scope` tetap `/`, tidak diubah ke `/akun/`:

- Di ruang kerja, aplikasi dibuka dalam iframe `/tools/...`, tetapi Hadir dan SADIRA juga dibuka sebagai halaman penuh (`window.location.replace` setelah masuk dari tautan `/tools/hadir/`). Dengan `scope: /akun/`, PWA yang dipasang menampilkan bilah URL di halaman penuh itu, padahal Hadir modul utama aplikasi.
- Di TWA, bilah Custom Tab muncul saat meninggalkan **origin** yang terverifikasi Digital Asset Links, bukan saat keluar dari `scope`. Mengubah `scope` tidak akan mengeluarkan `/s/...` dari app; karena itu `/s/*` dialihkan ke origin web oleh Worker (lihat di atas).
- Login Google memakai Google Identity Services dengan `ux_mode: 'popup'` dan tetap di `/akun/`; tidak terpengaruh `scope`, tetapi tetap perlu diuji di perangkat setelah AAB jadi.

### Konten buatan guru (UGC)

Halaman `/s/*`, kuis, dan lembar kerja dibuat guru di dalam app lalu dibuka murid, jadi diperlakukan sebagai konten buatan pengguna:

- Aturan konten ada di `/terms/#konten` (data pribadi murid, konten tidak pantas, ujaran kebencian, penipuan, skrip pelacak atau iklan, hak cipta) beserta hak menurunkan konten dan menghentikan akun.
- Setiap halaman `/s/*` diakhiri tautan **Laporkan halaman ini** yang ditambahkan Worker setelah HTML guru (isi guru tidak diubah). Tautan membuka `/lapor/?h=<kode>`: formulir dengan Turnstile dan batas kontak yang sudah ada; laporan masuk ke Pesan kontak sebagai layanan "lainnya" dengan awalan `[Laporan konten] /s/<kode>`.
- Panel admin Edu PRO, bagian **Laporan halaman murid**: tempel alamat atau kode, lihat judul dan akun pemilik, lalu **Turunkan halaman** dengan alasan wajib. Berkas R2, baris D1, dan cache edge dihapus; tindakan tercatat di log aktivitas admin (`edu:takedown`).
- Langkah manual: tentukan siapa yang memeriksa Pesan kontak berawalan `[Laporan konten]` dan tenggatnya (disarankan 2 hari kerja; konten yang membahayakan murid segera).

### Langkah manual (bukan kode)

- PWABuilder: target API Android 16 (API 36) atau lebih tinggi.
- Isi fingerprint SHA-256 di `web/public/.well-known/assetlinks.json` setelah Play App Signing aktif (kunci Play, dan kunci PWABuilder bila menguji APK).
- Play Console: target audiens hanya dewasa (guru); listing tidak memasarkan untuk anak; screenshot dari aplikasi yang berjalan.
- Uji hapus akun dari aplikasi, dari Chrome tanpa sesi lama, dan lewat formulir publik, pada akun yang punya data Hadir, berkas, cadangan, pengumpul, dan tagihan.
- Isi Data safety (dari `docs/data-safety.md`), Ads (tidak ada iklan), content rating, dan app access setelah AAB final.


## Navigasi bawah di aplikasi

Di host app, `web/public/edu-app.js` memasang bilah navigasi bawah berisi lima tombol: Perangkat, Media, Hadir, Asesmen, serta Kuis & LKPD. Hadir ada di tengah sebagai bulatan besar. Modul yang termasuk paket membuka ruang kerja `/akun/#app/<modul>` (daftarnya dibaca dari `edu.ruang` di `localStorage`; `saveHint` memancarkan event `edu-ruang` saat daftar berubah). Modul lain membuka versi Free.

Warna mengikuti tema web: latar putih dan `#fcfbfa`, garis `#e5e0da`, teks `#0d0d0e`, biru utama `#0369A1` untuk tombol aktif dan bulatan Hadir.

Bilah disembunyikan saat fokus ada di kolom isian dan saat mencetak. Bilah tidak dipasang di dalam iframe atau di halaman SADIRA. Elemen yang menempel di bawah layar diberi kelas `edu-sub-nav`, `edu-sticky-b`, atau `edu-sub-toast`, atau berupa `.qs-step`, agar digeser ke atas bilah. Elemen baru seperti itu juga perlu diberi salah satu kelas tersebut.
