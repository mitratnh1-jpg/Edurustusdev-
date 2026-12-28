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
- `/privacy/`, `/terms/`, `/hapus-akun/`, `/lapor/`, dan `/contact/` tampil di host app dengan kerangka ringkas (`layoutApp` di `worker/layout.ts`): isi sama dengan web, tanpa menu web, tautan paket, donasi, iklan, statistik, dan Asisten. Tautan ke halaman web lain di dalam isi diubah menjadi teks. Versi web tidak berubah. Formulirnya butuh hostname app di Turnstile (langkah manual nomor 3).
- Pustaka Guru di app tidak menampilkan tombol **Halaman publik**, karena halaman itu memuat menu web.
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

`npm run test:app` (tanpa peramban) memeriksa pengalihan, blokir, robots, noindex, Origin, manifest statis, dan logika `isApp()`, termasuk bahwa host web tidak berubah. `npm run test:app:e2e` menjalankan uji Chromium (`tests/app-no-purchase.mjs`, `tests/e2e-app-kebijakan.mjs`, dan uji e2e SADIRA); butuh `npx playwright install chromium` sekali.

Beban server: tidak ada kueri baru. Mode app justru melewati pengambilan katalog harga.

## Fase 3: PWA dan hapus akun

### PWA (hanya mode app)

- Manifest statis untuk PWABuilder: `/akun`, `/akun/`, dan `/akun/index.html` masuk `run_worker_first`. `akunPage()` di `worker/app-host.ts` mengambil aset apa adanya (header `_headers`, termasuk CSP, tetap utuh). Hanya di host app, HTMLRewriter menyisipkan `<link rel="manifest">` dan `theme-color` ke `<head>`. Di `edu.rutusdev.com` aset diteruskan tanpa diubah dan tanpa `secure()`. Beban server: satu invokasi Worker per buka halaman `/akun/` (HTML saja, bukan JS/CSS/gambar), tanpa D1, KV, atau database cloud.
- `installApp()` di `web/src/lib/appMode.ts` tetap menambahkan `<link rel="manifest">` dan `theme-color`, lalu mendaftarkan service worker `/akun/sw.js` (scope `/akun/`). Di `edu.rutusdev.com` tidak ada manifest dan tidak ada service worker.
- `web/public/manifest.webmanifest`: "Rutusdev Edu: Hadir Guru", short name "Hadir Guru", `start_url` `/akun/`, standalone, tema `#0369A1` (biru utama versi web), ikon 192/512 biasa dan maskable (`icon-maskable-*.png`).
- Service worker hanya menyimpan aset statis milik sendiri (`/assets/*` cache-first karena nama berkas ber-hash; CSS, JS, gambar lain stale-while-revalidate) dan halaman `/akun/` sebagai cadangan saat luring, maksimal 120 entri. Tidak pernah menyimpan `/api`, `/media`, `/s`, admin, donasi, permintaan selain GET, atau respons dari asal lain (database cloud). Presensi luring tidak dibuat (belum diputuskan); Hadir tetap butuh koneksi.
- CSP `/akun*` di `web/public/_headers`: `worker-src 'self'; manifest-src 'self'` (sebelumnya `worker-src 'none'`). Halaman lain tidak berubah.
- `web/public/.well-known/assetlinks.json`: paket `com.rutusdev.edu.hadir` disajikan `application/json`, berisi tiga fingerprint SHA-256 dari Play App Signing: sertifikat utama (`deployment_cert.der`) serta pasangan hibrida klasik dan pascakuantum yang disediakan Play untuk Android versi baru. Ketiganya sertifikat publik. Tanpa daftar ini aplikasi tetap jalan tetapi menampilkan bilah alamat.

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
- Persetujuan: pendaftaran memakai kotak centang. Di layar Masuk, tombol Google bisa membuat akun baru, jadi di bawahnya tertulis bahwa melanjutkan berarti menyetujui ketentuan penggunaan dan kebijakan privasi, dengan tautan keduanya.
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
- Setiap halaman `/s/*` punya bilah atas "Halaman buatan guru" dengan tautan **Laporkan halaman ini**. Bilah ada di luar bingkai isi guru, jadi isi guru tidak bisa menutup atau menghapusnya. Tautan membuka `/lapor/?h=<kode>`: formulir dengan Turnstile dan batas kontak yang sudah ada; laporan masuk ke Pesan kontak sebagai layanan "lainnya" dengan awalan `[Laporan konten] /s/<kode>`.
- Panel admin Edu PRO, bagian **Laporan halaman murid**: tempel alamat atau kode, lihat judul dan akun pemilik, lalu **Turunkan halaman** dengan alasan wajib. Berkas R2, baris D1, dan cache edge dihapus; tindakan tercatat di log aktivitas admin (`edu:takedown`).
- Langkah manual: tentukan siapa yang memeriksa Pesan kontak berawalan `[Laporan konten]` dan tenggatnya (disarankan 2 hari kerja; konten yang membahayakan murid segera).

### Langkah manual (bukan kode)

- Wrapper dan AAB: lihat bagian "Wrapper Android dan AAB" di bawah (API 36, Play Billing Library 8, fingerprint).
- Play Console: target audiens hanya dewasa (guru); listing tidak memasarkan untuk anak; screenshot dari aplikasi yang berjalan.
- Uji hapus akun dari aplikasi, dari Chrome tanpa sesi lama, dan lewat formulir publik, pada akun yang punya data Hadir, berkas, cadangan, pengumpul, dan tagihan.
- Isi Data safety (dari `docs/data-safety.md`), Ads (tidak ada iklan), content rating, dan app access setelah AAB final.


## Tanpa donasi dan tanpa analitik di aplikasi

- Footer studio (Lesson Planner, Asesmen, Hadir) tidak dirender saat `isApp()`. Footer Quiz (`.qs-foot-page`), Worksheet (`#ftr`), dan SADIRA (`footer.ft`, `.ft-donate`) disembunyikan lewat kelas `edu-app`. Hash `#donasi` tidak membuka halaman donasi di app, dan `/donasi` diblokir di host app. Footer `/akun/` tetap ada karena memuat tautan Kebijakan privasi dan Hapus akun. Uji: `tests/e2e-app-nav.mjs` ("tanpa footer donasi").
- Analitik mati di host app: `/visit.js` dan skrip Web Analytics dibuang dari `/akun/`, CSP `/akun/` tanpa `cloudflareinsights.com`, klien (`visit.js`, `kit.js`, `events.ts`) tidak mengirim, dan Worker menjawab `/api/public/visit` serta `/api/public/event` dari host app dengan 204 tanpa menulis D1. Uji: `tests/app-host.mjs`.
- Langkah manual: di Cloudflare → Web Analytics, pastikan situs hanya `edu.rutusdev.com` (atau aturan penyuntikan otomatis mengecualikan `app.edu.rutusdev.com`), karena halaman studio statis di host app tidak melewati Worker.

## Game Studio di aplikasi

Rilis pertama **tanpa Game Studio**. Penutupnya ada di tiga tempat dan diuji `tests/app-host.mjs`: `canOpen` menolak `game-studio` di host app (menu akun dan rute `#app/game-studio`), Library Template di app tanpa kartu game, dan halaman `/tools/game-studio/` di host app mengalihkan ke `/akun/#ruang`. Sebelum penutup ini, akun PRO berfitur game bisa membuka Game Studio dari menu akun atau kartu game Library, dan tab Paket Game Studio menampilkan harga Rp serta pembelian lewat WhatsApp.

Syarat bila kelak Game Studio dimasukkan ke app:

1. **Pembayaran.** Tab Paket (`PlansView.tsx`), harga `TIER_PLANS` dan `SESSION_PACK`, teks "dikonfirmasi admin lewat WhatsApp", dan tautan "Lihat paket di Akun" disembunyikan saat `isApp()`; paket sesi tambahan hanya lewat Google Play Billing atau tidak dijual di app. Perluas `tests/app-no-purchase.mjs` ke Game Studio.
2. **Tautan murid.** `LinkPanel.tsx`, `PapanRuang.tsx`, dan `kirimNilai.ts` memakai `window.location.origin`; di app ganti dengan `https://edu.rutusdev.com` agar murid bermain di web (Custom Tab), bukan di host app. Tombol Mainkan di app hanya untuk pratinjau guru.
3. **Audiens anak.** Game bergaya kartun dengan karakter dan balapan dapat dinilai Play "menarik bagi anak". Listing tetap untuk guru dewasa, screenshot memperlihatkan editor guru, dan murid tidak diarahkan memasang app. Isi ulang kuesioner Target audience dan content rating; jangan masuk program Designed for Families.
4. **Data safety.** Tambahkan data Game Studio (nama atau nama panggilan murid, kelas, jawaban, nilai, retensi 180 hari) ke `docs/data-safety.md` dan formulir Play.
5. **Free mandiri.** Unduh HTML, Apps Script, WhatsApp, dan email (jalur Free) tetap tidak tampil di app, sama seperti studio lain.
6. **Kinerja dan tampilan.** Uji di perangkat kelas menengah: game 3D dan Kart Racing di WebView, layar penuh dan orientasi lanskap, tombol kembali Android, bilah navigasi bawah tidak menutupi kontrol game, dan Greenway 3D (Godot, berat) cukup ditautkan ke web.
7. **Footer dan donasi.** `AppFooter` sudah kosong di app; periksa ulang tidak ada `/donasi/` atau tautan `rutusdev.com` lain.

## Wrapper Android dan AAB

Proyek TWA ada di `android/`, dibuat dengan Bubblewrap 1.28.1 (`@bubblewrap/core`) dari `android/twa-manifest.json`. Isinya:

- `compileSdkVersion 36`, `targetSdkVersion 36` (wajib untuk aplikasi baru sejak 31 Agustus 2026), `minSdkVersion 24`.
- `com.google.androidbrowserhelper:androidbrowserhelper:2.8.0` dan `com.google.androidbrowserhelper:billing:1.2.0` (Play Billing Library 8). `PaymentActivity`, `PaymentService`, dan `DigitalGoodsRequestHandler` sudah terpasang.
- Host `app.edu.rutusdev.com`, `startUrl` `/akun/`, paket `com.rutusdev.edu.hadir`, notifikasi web mati (`enableNotifications: false`), fallback Custom Tabs.
- `DelegationService` menyala (`enabled` dan `exported` bernilai `true`) sejak versi 1.2.0 (`versionCode` 3), karena Chrome memakainya untuk Digital Goods API. Templat Bubblewrap mengikat layanan ini ke `enableNotifications`, sehingga pada versi 1.0 dan 1.1 pembelian tidak bisa berjalan. Pemanggil layanan diperiksa oleh Android Browser Helper: hanya peramban yang membuka aplikasi yang dilayani. Notifikasi web tetap mati: `onAreNotificationsEnabled` dan `onNotifyNotificationWithChannel` mengembalikan `false`, dan perintah izin notifikasi web dijawab kosong. Setelah `bubblewrap update`, pasang kembali kedua hal ini.
- Di Android 12 ke atas Chrome hanya menyambung ke layanan itu bila Android sudah mengakui tautan `app.edu.rutusdev.com` milik aplikasi (`adb shell pm get-app-links com.rutusdev.edu.hadir` menampilkan `verified`). Aplikasi dari Play Store diakui lewat sidik jari di `assetlinks.json`; APK uji dari komputer tidak, dan akan menjawab `clientAppUnavailable`. `tests/android-emulator.mjs` meniru keadaan terverifikasi, lalu memastikan Chrome benar-benar tersambung ke layanan.
- Isi AAB diperiksa di GitHub Actions oleh `tests/android-paket.mjs`: versi Play Billing Library di dalam paket, layanan yang menyala, target API, nomor versi, daftar izin, dan tidak adanya SDK iklan atau analitik.
- Pengingat mengajar lokal (`docs/PENGINGAT-MENGAJAR.md`), sejak versi 1.1.0 (`versionCode` 2). Izinnya: `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`. `USE_EXACT_ALARM`, yang dibatasi kebijakan Google Play, tidak dipakai.
- Tanpa SDK iklan atau analitik. Tidak ada keystore, AAB, atau kata sandi di repo (`android/.gitignore`). Kunci unggah dibaca dari variabel lingkungan `ANDROID_KEYSTORE`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

Membuat AAB:

1. GitHub Actions → **Android AAB** (`.github/workflows/android-aab.yml`) → Run workflow. Workflow menjalankan `tests/android-wrapper.mjs`, lalu `./gradlew bundleRelease`, mencetak SHA-256 AAB, dan mengunggah AAB sebagai artefak (30 hari) untuk diaudit.
2. Agar AAB bisa diunggah ke Play, simpan kunci unggah (upload key, bukan kunci Play App Signing) sebagai **GitHub Secrets** repo: `ANDROID_UPLOAD_KEYSTORE_B64` (keystore dalam base64), `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`. Tanpa secret itu AAB dibuat tanpa tanda tangan (hanya untuk audit).
3. Alternatif lokal: JDK 17 + Android SDK, lalu `cd android && ./gradlew bundleRelease`, atau `bubblewrap build`.
4. Ubah versi: naikkan `appVersionCode` dan `appVersionName` di `android/twa-manifest.json`, lalu `bubblewrap update` (atau samakan `versionCode`/`versionName` di `android/app/build.gradle`). `bubblewrap update` menimpa `app/build.gradle`, `AndroidManifest.xml`, `LauncherActivity.java`, dan `res/`; pasang kembali blok `signingConfigs` yang membaca variabel lingkungan dan bagian pengingat mengajar, lalu jalankan `npm run test:android`.

Pembaruan untuk pengguna:

- **Perubahan web** (fitur Hadir, tampilan, teks, batas paket) langsung sampai ke aplikasi Android setelah `main` dirilis, karena aplikasi membuka web yang sama. Tidak perlu AAB baru, tidak perlu pasang ulang. Cukup tutup lalu buka lagi aplikasinya.
- **Perubahan bungkus Android** (isi folder `android/`: izin, ikon, versi SDK, Play Billing) perlu AAB baru dengan `versionCode` lebih tinggi. Play Store memperbaruinya di atas aplikasi yang sudah ada, tanpa menghapus aplikasi.
- Hapus lalu pasang ulang hanya perlu bila kunci penandatanganan aplikasi diganti atau aplikasi dipasang dari luar Play Store. Jangan mengganti kunci tanpa alasan kuat.

Digital Asset Links:

1. Setelah AAB pertama diunggah, salin **SHA-256 certificate fingerprint** dari Play Console → Dilindungi dengan Google Play → perlindungan Play Store → Kelola penandatanganan aplikasi Play. Unduhan `certificates.zip` di halaman itu memuat semua sertifikat; masukkan semuanya (`openssl x509 -inform der -in berkas.der -noout -fingerprint -sha256`). Tambahkan juga fingerprint kunci unggah bila APK lokal ikut diuji.
2. Isi `sha256_cert_fingerprints` di `web/public/.well-known/assetlinks.json` (format `AB:CD:…`, 32 pasang heksadesimal huruf besar) dan `fingerprints` di `android/twa-manifest.json`, lalu deploy.
3. `npm run test:release` gagal selama daftar fingerprint kosong atau versi tidak cocok. Jalankan sebelum setiap rilis. `npm run test:android` (bagian dari `test:app`) memeriksa format, API 36, billing, tanpa SDK iklan/analitik, dan tanpa kunci di repo.
4. Pasang aplikasi dari jalur internal Play, buka, dan pastikan tidak ada bilah alamat (mode tepercaya). Bila bilah alamat muncul, periksa dulu apakah Google sudah mengenali aplikasi: buka `https://digitalassetlinks.googleapis.com/v1/assetlinks:check` dengan `source.web.site`, `relation`, nama paket, dan fingerprint. Jawaban `"linked": true` untuk semua fingerprint berarti situs sudah benar dan penyebabnya ada di HP: aplikasi belum ditutup sejak perubahan, Chrome versi lama, atau aplikasi dipasang bukan dari Play Store. Tutup aplikasi, perbarui Chrome, lalu pasang ulang dari Play Store.

Uji manual sebelum rilis: lihat gerbang di bagian Play Billing. `play_billing_on` tetap 0 bila rilis pertama tanpa pembelian.

## Perpindahan Masuk dan Daftar

Di layar sampai 720 px, web dan aplikasi memakai gerakan atas-bawah yang sama; lihat `docs/EDU-PRO.md`, bagian "Perpindahan kartu Masuk dan Daftar". Urutan di bawah hanya berlaku di mode app (`isApp()`) pada layar yang lebih lebar, di `web/src/akun/Login.tsx`.

1. Isian dan isi panel lama memudar 130 ms. Ketukan kedua selama tahap ini diabaikan.
2. Mode diganti. Panel biru bergeser 820 ms, dengan lengkung sudut dan tinggi kartu berubah dalam irama yang sama. Panel selalu berada di atas isian (`z-index`).
3. Isian baru muncul setelah panel hampir lewat. Bila bagian atas kartu berada di luar layar, halaman bergulir kembali ke atas kartu.

`Turnstile.tsx` memesan tinggi kotak verifikasi (65 atau 140 piksel) sebelum kotaknya dimuat supaya kartu tidak melompat. Pilihan teks dihapus dan dimatikan pada panel, logo, judul, dan tombol, karena penanda pilih teks Android tertinggal di atas logo. Pengaturan "kurangi gerakan" di HP mematikan seluruh animasi ini. Uji: `tests/e2e-app-nav.mjs`.

## Navigasi bawah di aplikasi

Di host app, `web/public/edu-app.js` memasang bilah navigasi bawah berisi lima tombol: **Beranda** (dasbor `/akun/#ruang`), Perangkat (Lesson Planner), **Hadir** (bulatan besar di tengah), Asesmen, dan **Lainnya** (lembar pilihan Media, Kuis, LKPD dengan X merah; Escape menutup). Semua tombol membuka ruang kerja `/akun/#app/<modul>`; tidak ada tautan ke versi Free.

- Bilah hanya tampil bila ada sesi masuk (kunci `sb-*-auth-token` di `localStorage`). Halaman masuk dan daftar tanpa bilah. Bilah digambar ulang saat `hashchange`, event `edu-ruang` (dipancarkan `saveHint`, `clearHint`, dan perubahan sesi), dan `storage`.
- Modul yang belum termasuk paket (tidak ada di `edu.ruang`) tampil redup dengan ikon gembok. Menekannya hanya menampilkan pesan "<Modul> belum termasuk paket akun Anda. Akses mengikuti paket akun Anda." tanpa membuka apa pun.
- Halaman studio tingkat atas (`/tools/<modul>/`, termasuk `?mandiri`) di host app langsung dialihkan ke `/akun/#app/<modul>`, jadi versi Free mandiri tidak bisa dibuka di Android. Di web tidak berubah. Pengalihan ini di peramban karena `/tools/*` tidak melewati Worker.
- Bilah disembunyikan saat fokus di kolom isian, termasuk kolom di dalam iframe studio (sama origin), dan saat mencetak. Tidak dipasang di dalam iframe atau di halaman SADIRA.
- Elemen yang menempel di bawah layar diberi kelas `edu-sub-nav`, `edu-sticky-b`, atau `edu-sub-toast`, atau berupa `.qs-step`, agar digeser ke atas bilah. Elemen baru seperti itu juga perlu diberi salah satu kelas tersebut.

Warna mengikuti tema web: latar putih dan `#fcfbfa`, garis `#e5e0da`, teks `#0d0d0e`, biru utama `#0369A1` untuk tombol aktif dan bulatan Hadir.

Di dalam studio (iframe ruang kerja) di app, `edu-app.js` memberi kelas `edu-app-top` pada `<html>`. Bilah langkah yang tadinya di bawah layar (`.edu-sub-nav` Assessment Studio, `.ws-nav` Worksheet Studio, `.al-nav` Quiz Studio, dan `.edu-top-steps` Lesson Planner/Learning Media Studio) dipindah ke ruang kosong di header atas studio, di kiri tombol header. Lebar tombol header diukur dan disimpan di variabel CSS `--eh-r`; bilah bisa digeser ke samping, dan langkah aktif digulir ke tengah. Di Lesson Planner app tombol Kembali dan Lanjut dihapus (pindah langkah lewat bilah atas); tombol Cetak dan jalan pintas "Lewati Materi" tetap ada sebagai tombol biasa di akhir halaman. Di app hanya berlaku di layar di bawah 900 px. Di web, perilaku yang sama berlaku untuk studio yang dibuka di ruang kerja PRO (iframe di `/akun/`, kelas `edu-ruang`, kecuali SADIRA): `edu-app.js` memberi kelas `edu-web-top` lalu memanggil `topNav(false)`, jadi pill langkah masuk ke header kedua studio. Di layar 900 px ke atas, aturan tambahan di `edu-head.css` (`@media (min-width:900px)`, selektor `.edu-web-top`) juga memindah pill `.ws-nav` Worksheet Studio dan `.al-nav` Quiz Studio; navigasi desktop Assessment Studio tidak diubah. Versi Free mandiri (bukan di dalam ruang kerja) tetap memakai pill bawah. Bilah langkah baru di studio perlu memakai salah satu kelas itu.

Tutorial ruang kerja tidak lagi memakai kotak centang: tampil sekali saat modul pertama kali dibuka, lalu tidak muncul lagi setelah "Mulai"; bisa dibuka lagi lewat tombol ?.

Tombol Masuk dengan Google: bila stylesheet Google belum atau tidak termuat, tombol cadangan Google tampil tanpa gaya (logo raksasa, teks ganda). `web/src/akun/index.css` (`.au-gis`) kini membatasi ukuran logo, menata tombol cadangan, dan menyembunyikan label aksesibilitas ganda. Berlaku di web dan app.

Header `Permissions-Policy` `/akun/` di host app diubah Worker dari `payment=()` menjadi `payment=(self)` agar `PaymentRequest` Google Play Billing bisa dipanggil; host web tetap `payment=()`.

Beranda di app dipadatkan: tanpa kotak "Satu alur", tanpa pill PRO dan tombol kembali ganda di bingkai modul, kuota dalam satu baris yang bisa dibuka ("Kuota dan pemakaian"), modul terkunci diringkas dalam satu kartu "Belum termasuk paket", dan kartu Jadwal hari ini hanya tampil bila Hadir termasuk paket. Uji: `tests/e2e-app-nav.mjs`.

## Saat memuat dan saat internet putus

- **Beranda.** Selama data akun belum datang, kartu atas hanya menulis "Menyiapkan data akun Anda." Bila gagal, tertulis "Paket dan data Anda tidak berubah", kerangka berhenti, dan ada tombol Coba lagi. Teks "belum memiliki akses" hanya muncul bila server benar-benar menjawab demikian. Data dimuat lagi sendiri saat peristiwa `online`.
- **Ruang kerja (`Frame` di `web/src/akun/Ruang.tsx`).** Bila halaman aplikasi gagal dimuat, dokumen iframe tidak bisa dibaca. Keadaan itu menampilkan kartu "Tidak ada internet" dengan tombol Coba lagi dan pemuatan ulang sendiri saat `online`. Aplikasi yang sudah terbuka tidak ditutup ketika internet putus.
- **Hadir.** `web/src/hadir/main.tsx` langsung menggambar kerangka sebelum berkas lain dimuat; pemeriksaan sesi dan data kelas memakai kerangka yang sama (`components/common/Kerangka.tsx`), jadi tidak ada layar putih atau lingkaran berputar.
- **Data gagal dimuat bukan data kosong.** Bila daftar kelas atau murid gagal dimuat, Hadir menampilkan "Data kelas belum bisa dimuat" dan tidak membuka langkah awal, supaya guru tidak membuat kelas ganda. Penentunya `web/src/hadir/lib/statusMuat.ts`.
- **Ukuran tombol.** Di aplikasi (`.edu-app`), tombol dan isian Hadir minimal 44 piksel tingginya, dan 40 piksel di dalam tabel (`web/src/hadir/index.css`). Tampilan web tidak berubah.
- **Bilah langkah studio.** Kelas `edu-app-top` dan `edu-web-top` dipasang `edu-ruang.js` di awal halaman, sehingga bilah langkah tidak tampil di bawah dulu lalu pindah ke atas.

Uji: `tests/e2e-app-muat.mjs` (bagian dari `npm run test:akun:e2e`).

## Google Play Billing (khusus Android)

Paket di app: **PRO Gratis terbatas** (persetujuan admin, seperti sebelumnya) dan **PRO Guru berbayar lewat Google Play**. Versi Free mandiri hanya di web. Pembayaran web (transfer dan konfirmasi admin) tetap ada di web dan tetap ditolak dari app oleh `edu.assert_not_app_origin()`.

### Keputusan rilis pertama

- **Prabayar, tanpa perpanjangan otomatis.** PRO Guru dijual sebagai langganan Play dengan base plan prabayar (bulanan dan tahunan). Tidak ada tagihan berulang; tanggal kedaluwarsa tampil jelas ("Aktif sampai …"), dan guru memperpanjang sendiri (tombol "Perpanjang lewat Google Play"). Auto-renew kelak adalah perubahan produk tersendiri: teks penagihan berulang dan cara membatalkan sudah ada di kode untuk `billing = 'auto'`, tetapi tidak dipakai di rilis ini.
- **ID produk dan base plan.** Dari TWA hanya satu base plan per produk yang bisa dibeli. Android Browser Helper Billing 1.2.0 (Play Billing Library 8.3.0) menulis: "the library now returns the first eligible base plan or offer it finds" dan "ABH exposes only one of the eligible Play subscription plans/offers returned for that product". PaymentRequest hanya membawa `sku`. Karena itu bulanan dan tahunan dibuat sebagai **dua produk**, masing-masing satu base plan prabayar:
  - `hadir_pro_guru` → base plan `monthly-prepaid` (ID stabil utama, rilis pertama);
  - `hadir_pro_guru_tahunan` → base plan `annual-prepaid` (opsional, aktifkan bila harga tahunan sudah diputuskan).

  Kolom `edu.play_products.base_plan_id` mengunci base plan yang diharapkan; pembelian baru dengan base plan lain ditolak. Harga tidak ditanam di kode: harga lokal diatur di Play Console dan dibaca dari Digital Goods API. Harga web saat ini hanya titik pembanding; nominal Play ditetapkan setelah menghitung biaya Google dan margin.
- **Akses API dan Pub/Sub di bawah organisasi.** Owner/admin utama Play Console dan Google Cloud tetap akun Hendra atau organisasi Rutusdev, bukan akun pribadi developer sebagai satu-satunya pemilik. Service account khusus integrasi dibuat di project Google Cloud organisasi, dengan izin minimum di Play Console (lihat informasi aplikasi dan data keuangan, kelola pesanan dan langganan) yang dibatasi ke aplikasi ini. Topic dan push subscription Pub/Sub dibuat di project organisasi yang sama. Kredensial hanya di secret Worker, tidak di repo atau frontend.
- **Pengaitan ke akun Hadir ditentukan backend.** Dokumentasi TWA hanya menunjukkan `sku` pada data PaymentRequest; `obfuscatedAccountId` ada di alur native Billing Library. Jadi pengikatan yang dikonfirmasi Play tidak diasumsikan. Pengaitan memakai **purchase intent**:
  1. Guru harus masuk. Sebelum Google Play dibuka, kartu menampilkan konfirmasi "Paket akan dihubungkan ke akun <email> …" dengan tombol "Ya, lanjut ke Google Play" dan "Batal".
  2. `POST /api/edu/play/intent` membuat niat beli (`edu.play_intents`) yang terikat ke akun dan produk, berlaku 3 hari (sama dengan batas acknowledge), maksimal 20 per akun per hari.
  3. Token dari PaymentRequest diverifikasi ke Google, lalu `apply` hanya mengklaim token baru bila ada niat beli milik akun itu untuk produk itu, belum terpakai, belum kedaluwarsa, dan dibuat paling lambat 10 menit setelah waktu mulai pembelian menurut Google. Niat beli lalu ditandai terpakai bersama hash token.
  4. Token yang sudah diklaim tidak bisa dikaitkan ulang ke akun lain (409 `owner`), dan token tanpa niat beli yang sah ditolak (409 `intent`). Tidak ada pengaitan ulang otomatis.
  5. Perpanjangan prabayar atau ganti paket (`linkedPurchaseToken`) boleh diklaim tanpa niat beli baru hanya bila token lamanya milik akun yang sama.
  6. "Pulihkan pembelian" hanya menyinkronkan token milik akun itu, atau mengklaim pembelian yang verifikasinya sempat gagal bila masih ada niat beli terbuka yang cocok.

  Bila Google mengembalikan `obfuscatedExternalAccountId`, nilainya tetap wajib sama dengan `sha256('edu:'+uid)`.

### Alur teknis

1. `/akun/` di app memuat `GET /api/edu/play/config`. Bila saklar mati, kartu tidak tampil sama sekali.
2. Bila hidup, peramban memanggil Digital Goods API (`getDigitalGoodsService('https://play.google.com/billing')`) untuk judul, harga, dan periode dari Play.
3. Konfirmasi akun → `POST /api/edu/play/intent` → `PaymentRequest` metode `https://play.google.com/billing` dengan `data: { sku }` → `POST /api/edu/play/verify` (`token`, `product`, `intent`). Pembayaran hanya ditandai selesai setelah server memverifikasi.
4. Worker memanggil `purchases.subscriptionsv2.get`, memetakan status, lalu RPC `server_play` (`apply`) menulis `edu.play_purchases` dan baris `edu.subscriptions` (`source = 'google_play'`). Hak akses tetap dihitung `edu.entitlement()`. Setelah akses aktif, Worker melakukan acknowledge (wajib dalam 3 hari).
5. RTDN: Pub/Sub push ke `/api/edu/play/rtdn` dengan autentikasi. Worker memeriksa tanda tangan Google (RS256, kunci publik Google diingat satu jam), penerbit, tujuan (`aud` = alamat endpoint), masa berlaku, dan surel akun layanan (`PLAY_PUSH_EMAIL`); selain itu dijawab 401. Lalu Worker membaca ulang status dari Google (isi notifikasi tidak dipercaya), lalu `apply`; token yang belum diklaim diabaikan. Pembelian yang di-void memaksa `revoked`. Gagal Google atau database menjawab 503 agar Pub/Sub mengulang.

Keamanan: kunci idempotensi adalah SHA-256 token pembelian; token asli tidak disimpan di database. Token yang dikirim ulang tidak menambah masa aktif. Hanya paket satu kursi (`seats = 1`) yang bisa dijual. Batas laju per guru `RATE_LIMITER_ADMIN` (`play:<uid>`). Status yang membuka akses: `active`, `grace`, `canceled` (sampai masa berakhir).

Header `Permissions-Policy` `/akun/` di host app memakai `payment=(self)`; tanpa itu `PaymentRequest` diblokir.

Beban server: `config` satu RPC ringan saat Beranda app dibuka; `intent` satu RPC saat guru mengonfirmasi pembelian; `verify` dan RTDN masing-masing satu panggilan Google plus satu RPC. Token akses Google di-cache di memori Worker. Tidak ada polling.

### Gerbang sebelum tombol beli dirilis

Saklar `play_billing_on` tetap 0 sampai semua ini lulus di **perangkat asli, jalur internal**, dengan license tester:

1. Produk `hadir_pro_guru` tampil dengan harga Play dan periode yang benar; base plan yang dibeli memang `monthly-prepaid` (cek `edu.play_purchases.base_plan_id`).
2. Pembelian → niat beli terpakai → paket aktif di akun yang dikonfirmasi; tanggal kedaluwarsa benar.
3. Token yang sama di akun Hadir lain ditolak; "Pulihkan pembelian" di akun lain tidak mengaitkan ulang.
4. Perpanjangan prabayar menambah masa aktif dan menggantikan token lama.
5. Pengembalian dana (void) mencabut akses lewat RTDN.
6. Periksa apakah `obfuscatedExternalAccountId` terisi. Bila pengikatan kuat yang dikonfirmasi Play adalah syarat rilis dan nilainya kosong, tunda penjualan sampai wrapper memakai integrasi native yang mengirim ID itu.

### Langkah manual menyalakan Play Billing

1. Terapkan migrasi `20270101000005_edu_play_billing.sql` lalu `20270101000006_edu_play_intent.sql` di SQL Editor database cloud.
2. Play Console (akun organisasi): buat langganan `hadir_pro_guru` dengan satu base plan prabayar `monthly-prepaid`; opsional `hadir_pro_guru_tahunan` dengan `annual-prepaid`. Atur harga lokal di sana.
3. Daftarkan produk ke paket:
   ```sql
   insert into edu.play_products (product_id, plan_code, billing, base_plan_id, active, sort)
   values ('hadir_pro_guru', 'guru', 'prepaid', 'monthly-prepaid', true, 1)
   on conflict (product_id) do update set plan_code = excluded.plan_code, billing = excluded.billing, base_plan_id = excluded.base_plan_id, active = excluded.active;
   ```
4. Google Cloud (project organisasi): service account khusus, undang ke Play Console dengan izin minimum untuk aplikasi ini saja. Simpan JSON hanya sebagai secret: `wrangler secret put PLAY_SA_JSON`.
5. RTDN bertanda tangan (project organisasi di Google Cloud): buat Pub/Sub topic, beri `google-play-developer-notifications@system.gserviceaccount.com` peran Pub/Sub Publisher. Buat akun layanan khusus pengirim, tanpa peran lain. Buat push subscription ke `https://app.edu.rutusdev.com/api/edu/play/rtdn`, centang **Enable authentication**, pilih akun layanan itu, dan biarkan **Audience** kosong. Bila diminta, beri agen layanan Pub/Sub peran Service Account Token Creator. Isi surel akun layanan itu sebagai variabel `PLAY_PUSH_EMAIL` di Worker, lalu isi topic di Play Console → Monetisasi → RTDN. Tidak ada rahasia di alamat. Selama `PLAY_PUSH_EMAIL` kosong, semua pemberitahuan ditolak.
6. Opsional: variabel `PLAY_PACKAGE` bila nama paket bukan `com.rutusdev.edu.hadir`.
7. Bubblewrap/PWABuilder: aktifkan fitur `playBilling` (Android Browser Helper Billing 1.2.0 atau lebih baru; Play mewajibkan Play Billing Library 8 untuk pembaruan aplikasi), isi fingerprint di `assetlinks.json`.
8. Jalankan gerbang di atas.
9. Baru setelah semua lulus: `update edu.meta set v = 1 where k = 'play_billing_on';`. Mematikan: set `0`; paket yang sudah aktif tetap berjalan sampai tanggal berakhirnya.

Uji: `npm run test:play` (Worker, Google dan database ditiru), `tests/e2e-play-billing.mjs` (Chromium, Digital Goods dan PaymentRequest ditiru, bagian dari `test:app:e2e`), `supabase/tests/edu_play_billing.sql`, `supabase/tests/edu_play_intent.sql`.
