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

Model monetisasi: **konsumsi-saja, lalu Google Play Billing** (lihat bagian Google Play Billing di bawah, mati secara bawaan). Tidak ada keranjang, harga web, upgrade web, atau tautan checkout web di host app; teks netral "Akses mengikuti paket akun Anda." tanpa tautan dan tanpa menyebut situs web, karena arahan mengelola atau membeli di luar app pun dapat dinilai ajakan ke metode pembayaran lain. `tests/app-no-purchase.mjs` memeriksa teks seperti "di situs web" atau "kelola langganan" tidak muncul saat Play Billing mati. Satu-satunya jalur beli di app adalah Google Play Billing.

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

Di host app, `web/public/edu-app.js` memasang bilah navigasi bawah berisi lima tombol: **Beranda** (dasbor `/akun/#ruang`), Perangkat (Lesson Planner), **Hadir** (bulatan besar di tengah), Asesmen, dan **Lainnya** (lembar pilihan Media, Kuis, LKPD dengan X merah; Escape menutup). Semua tombol membuka ruang kerja `/akun/#app/<modul>`; tidak ada tautan ke versi Free.

- Bilah hanya tampil bila ada sesi masuk (kunci `sb-*-auth-token` di `localStorage`). Halaman masuk dan daftar tanpa bilah. Bilah digambar ulang saat `hashchange`, event `edu-ruang` (dipancarkan `saveHint`, `clearHint`, dan perubahan sesi), dan `storage`.
- Modul yang belum termasuk paket (tidak ada di `edu.ruang`) tampil redup dengan ikon gembok. Menekannya hanya menampilkan pesan "<Modul> belum termasuk paket akun Anda. Akses mengikuti paket akun Anda." tanpa membuka apa pun.
- Halaman studio tingkat atas (`/tools/<modul>/`, termasuk `?mandiri`) di host app langsung dialihkan ke `/akun/#app/<modul>`, jadi versi Free mandiri tidak bisa dibuka di Android. Di web tidak berubah. Pengalihan ini di peramban karena `/tools/*` tidak melewati Worker.
- Bilah disembunyikan saat fokus di kolom isian, termasuk kolom di dalam iframe studio (sama origin), dan saat mencetak. Tidak dipasang di dalam iframe atau di halaman SADIRA.
- Elemen yang menempel di bawah layar diberi kelas `edu-sub-nav`, `edu-sticky-b`, atau `edu-sub-toast`, atau berupa `.qs-step`, agar digeser ke atas bilah. Elemen baru seperti itu juga perlu diberi salah satu kelas tersebut.

Warna mengikuti tema web: latar putih dan `#fcfbfa`, garis `#e5e0da`, teks `#0d0d0e`, biru utama `#0369A1` untuk tombol aktif dan bulatan Hadir.

Di dalam studio (iframe ruang kerja) di app, `edu-app.js` memberi kelas `edu-app-top` pada `<html>`. Bilah langkah yang tadinya di bawah layar (`.edu-sub-nav` Assessment Studio, `.ws-nav` Worksheet Studio, `.al-nav` Quiz Studio, dan `.edu-top-steps` Lesson Planner/Learning Media Studio) dipindah ke ruang kosong di header atas studio, di kiri tombol header. Lebar tombol header diukur dan disimpan di variabel CSS `--eh-r`; bilah bisa digeser ke samping, dan langkah aktif digulir ke tengah. Di Lesson Planner app tombol Kembali dan Lanjut dihapus (pindah langkah lewat bilah atas); tombol Cetak dan jalan pintas "Lewati Materi" tetap ada sebagai tombol biasa di akhir halaman. Hanya berlaku di layar di bawah 900 px dan hanya di app; web tidak berubah. Bilah langkah baru di studio perlu memakai salah satu kelas itu.

Tutorial ruang kerja tidak lagi memakai kotak centang: tampil sekali saat modul pertama kali dibuka, lalu tidak muncul lagi setelah "Mulai"; bisa dibuka lagi lewat tombol ?.

Tombol Masuk dengan Google: bila stylesheet Google belum atau tidak termuat, tombol cadangan Google tampil tanpa gaya (logo raksasa, teks ganda). `web/src/akun/index.css` (`.au-gis`) kini membatasi ukuran logo, menata tombol cadangan, dan menyembunyikan label aksesibilitas ganda. Berlaku di web dan app.

Header `Permissions-Policy` `/akun/` di host app diubah Worker dari `payment=()` menjadi `payment=(self)` agar `PaymentRequest` Google Play Billing bisa dipanggil; host web tetap `payment=()`.

Beranda di app dipadatkan: tanpa kotak "Satu alur", tanpa pill PRO dan tombol kembali ganda di bingkai modul, kuota dalam satu baris yang bisa dibuka ("Kuota dan pemakaian"), modul terkunci diringkas dalam satu kartu "Belum termasuk paket", dan kartu Jadwal hari ini hanya tampil bila Hadir termasuk paket. Uji: `tests/e2e-app-nav.mjs`.

## Google Play Billing (khusus Android)

Paket di app: **PRO Gratis terbatas** (persetujuan admin, seperti sebelumnya) dan **PRO berbayar lewat Google Play**. Versi Free mandiri hanya di web. Pembayaran web (transfer dan konfirmasi admin) tetap ada di web dan tetap ditolak dari app oleh `edu.assert_not_app_origin()`.

Alur:

1. `/akun/` di app memuat `GET /api/edu/play/config`. Bila saklar mati, kartu tidak tampil sama sekali.
2. Bila hidup, peramban memanggil Digital Goods API (`getDigitalGoodsService('https://play.google.com/billing')`) untuk harga, periode, masa uji coba, dan harga perkenalan dari Play. Harga tidak pernah ditulis di kode.
3. Tombol "Berlangganan lewat Google Play" membuka `PaymentRequest` metode `https://play.google.com/billing`. Token pembelian dikirim ke `POST /api/edu/play/verify`. Pembayaran hanya ditandai selesai setelah server memverifikasi.
4. Worker memanggil `purchases.subscriptionsv2.get`, memetakan status, lalu RPC `server_play` (`apply`) menulis `edu.play_purchases` dan baris `edu.subscriptions` (`source = 'google_play'`). Hak akses tetap dihitung `edu.entitlement()`; tidak ada sistem hak akses kedua. Setelah akses aktif, Worker melakukan acknowledge (wajib dalam 3 hari) dan mencatatnya.
5. Pemulihan: sekali per sesi, `listPurchases()` diverifikasi ulang; tombol "Pulihkan pembelian" melakukan hal yang sama.
6. RTDN: Pub/Sub push ke `/api/edu/play/rtdn?token=<rahasia>`. Worker membaca ulang status dari Google (isi notifikasi tidak dipercaya), lalu `apply`. Pembelian yang di-void memaksa `revoked`. Gagal Google atau database menjawab 503 agar Pub/Sub mengulang.

Keamanan dan idempotensi:

- Kunci idempotensi adalah SHA-256 token pembelian (`token_hash`); token asli tidak disimpan di database. Token yang dikirim ulang tidak menambah masa aktif.
- Token milik akun lain ditolak (409). Bila Google mengembalikan `obfuscatedExternalAccountId`, nilainya harus sama dengan `sha256('edu:'+uid)` (field `account` di config).
- Hanya paket satu kursi (`seats = 1`) yang bisa dijual; paket sekolah dan SADIRA tidak dijual lewat Play.
- `linkedPurchaseToken` (upgrade/downgrade) mengakhiri langganan lama.
- Batas laju per guru memakai `RATE_LIMITER_ADMIN` (`play:<uid>`).
- Status yang membuka akses: `active`, `grace`, `canceled` (sampai masa berakhir). `pending`, `on_hold`, `paused`, `expired`, `revoked` menutup akses.

Teks wajib di kartu: harga dan periode dari Play, keterangan diperpanjang otomatis setiap periode sampai dibatalkan atau dibayar sekali di muka, masa uji coba, tautan "Kelola atau batalkan di Google Play" (`https://play.google.com/store/account/subscriptions?sku=..&package=..`), dan catatan bahwa menghapus aplikasi atau akun tidak membatalkan langganan. Bila Digital Goods tidak tersedia, tampil "Pembelian lewat Google Play sementara tidak tersedia" dan "Coba lagi", tanpa jalur web.

Beban server: `config` satu RPC ringan saat Beranda app dibuka; `verify` dan RTDN masing-masing satu panggilan Google plus satu RPC, hanya saat membeli, memulihkan, atau saat Google mengirim notifikasi (kira-kira sekali per perpanjangan per pelanggan). Token akses Google di-cache di memori Worker. Tidak ada polling.

### Langkah manual menyalakan Play Billing

1. Terapkan migrasi `supabase/migrations/20270101000005_edu_play_billing.sql` di SQL Editor database cloud.
2. Play Console: buat produk langganan (mis. `pro_guru_bulanan`) dengan base plan, harga, dan masa uji coba. ID produk harus cocok dengan regex di tabel.
3. Daftarkan produk ke paket:
   ```sql
   insert into edu.play_products (product_id, plan_code, billing, active, sort)
   values ('pro_guru_bulanan', 'guru', 'auto', true, 1)
   on conflict (product_id) do update set plan_code = excluded.plan_code, billing = excluded.billing, active = excluded.active;
   ```
4. Google Cloud: service account dengan akses Play Developer API (Play Console → Pengguna dan izin: lihat data keuangan, kelola pesanan dan langganan). Simpan JSON hanya sebagai secret: `wrangler secret put PLAY_SA_JSON`. Jangan pernah ke repo.
5. Buat rahasia acak minimal 24 karakter: `wrangler secret put PLAY_RTDN_TOKEN`. Pub/Sub topic + push subscription ke `https://app.edu.rutusdev.com/api/edu/play/rtdn?token=<rahasia>`, lalu isi topic di Play Console → Monetisasi → RTDN.
6. Opsional: variabel `PLAY_PACKAGE` bila nama paket bukan `com.rutusdev.edu.hadir`.
7. Bubblewrap/PWABuilder: aktifkan fitur `playBilling` di TWA, isi fingerprint di `assetlinks.json`.
8. Uji di jalur internal dengan license tester (pembelian uji ditandai "pembelian uji").
9. Baru setelah semua lulus: `update edu.meta set v = 1 where k = 'play_billing_on';`. Mematikan: set `0`; langganan yang sudah aktif tetap berjalan sampai masa berakhir.

Uji: `npm run test:play` (Worker, Google dan database ditiru), `tests/e2e-play-billing.mjs` (Chromium, Digital Goods dan PaymentRequest ditiru, bagian dari `test:app:e2e`), `supabase/tests/edu_play_billing.sql`.

Keputusan terbuka: perpanjangan otomatis atau prabayar, ID produk dan harga di Play Console, siapa memegang akses Play Developer API dan Pub/Sub, dan apakah TWA mengisi `obfuscatedAccountId` (belum diverifikasi di perangkat; tanpa itu, pengikatan akun memakai pemilik token pertama).
