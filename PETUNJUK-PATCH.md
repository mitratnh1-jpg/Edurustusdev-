# Patch SADIRA multi-instance untuk Rutusdev Edu

## Ringkasan

- Menambahkan `/tools/sadira/` sebagai launcher SADIRA di dalam Rutusdev Edu dengan tampilan responsif yang mengikuti tema situs.
- Mendukung beberapa deployment mandiri: setiap guru/sekolah dapat menyimpan nama dan URL Apps Script masing-masing di browser, memilih deployment yang ingin dibuka, dan mengelola konfigurasi tersebut.
- Membuat QR di browser menggunakan utilitas QR yang sudah tersedia di repo dan memuatnya hanya ketika diminta. Tautan dapat dibagikan melalui fitur berbagi browser atau disalin.
- Menyediakan file instalasi Apps Script, panduan teknis multi-instance, panduan aplikasi, metadata SEO, canonical, Open Graph, dan structured data.
- Membatasi total pendaftaran awal hingga 500 tiket per deployment per hari (dapat disesuaikan pada sheet Pengaturan). CacheService menolak pembacaan/penulisan antrean lanjutan setelah batas tercapai; kode kegiatan tetap harus dibagikan terbatas dan pendaftaran ditutup setelah acara.
- Mengamankan fungsi provisioning/pengaturan Apps Script dengan akhiran `_` agar tidak dapat dipanggil dari halaman Web App melalui `google.script.run`. Login guru dibatasi sementara setelah lima kegagalan dalam jangka lima menit, best-effort melalui CacheService. String masukan yang ditulis ke Sheet dinetralkan dari formula injection. Token sesi tidak lagi disimpan di localStorage.
- Menghapus polling otomatis tiket/dashboard setiap 12 detik. Status diperbarui melalui tombol manual agar deployment Apps Script/Sheets tidak menerima permintaan latar terus-menerus.
- Memperluas `docs/ATURAN-AI.md` dengan aturan kompatibilitas, pengendalian beban, reuse dependensi, keamanan API, dan perlindungan kredensial.

## Model penggunaan dan batas penyimpanan

Setiap guru atau sekolah membuat Google Spreadsheet dan Google Apps Script sendiri. Rutusdev Edu menjadi katalog, petunjuk, konfigurator, dan launcher; Web App antrean tetap berjalan di deployment Google yang dipilih. Nama konfigurasi dan URL disimpan lokal pada browser/perangkat, bukan di akun Rutusdev Edu, sehingga tidak tersinkron antarperangkat. URL dapat dipakai untuk membuka deployment, tetapi tidak ada PIN/kredensial yang disimpan di halaman Edu.

Wali murid menerima URL langsung atau kode QR ke Web App Google sekolah. Data antrean, tiket, akun guru, dan pengaturan tetap berada pada Google Sheets/Apps Script deployment masing-masing. Pemilik sekolah bertanggung jawab atas kebijakan akses, retensi data, privasi, kuota, dan pemantauan.

## Migrasi D1

Ada migrasi baru: `migrations/0019_sadira_tersedia.sql`. Migrasi ini hanya menambahkan atau memperbarui metadata aplikasi SADIRA dalam tabel `applications`; tidak membuat tabel atau menyimpan konfigurasi guru. Jalankan `npm run d1:migrate` setelah menerapkan file, atau tempel SQL identik di `docs/migrasi/0019_sadira_tersedia.md` ke Cloudflare → D1 → `rutusdev-edu` → Console. Rollback untuk entri katalog baru: `DELETE FROM applications WHERE slug = 'sadira';`. Jika slug sudah ada sebelum penerapan, simpan row aplikasi dan referensi artikel/panduan sesuai langkah backup serta pemulihan di `docs/migrasi/0019_sadira_tersedia.md`.

Sitemap akan mencantumkan halaman alat `/tools/sadira/` melalui mekanisme yang sudah ada, setelah entri aplikasi published dan migrasi diterapkan. Halaman `/apps/sadira/` mendapat tutorial melalui `worker/app-tutorial.ts`.

## Dampak beban, dependensi, dan keamanan

Tidak ada endpoint Worker, query runtime D1 baru, cron, polling otomatis, backup tambahan, atau dependensi baru. QR dihitung di browser, memakai file pustaka yang telah ada di repo dan dimuat hanya saat tombol QR digunakan. Halaman awal menampilkan skeleton saat JavaScript menginisialisasi konfigurasi. Permintaan ke Apps Script terjadi saat pengguna membuka Web App, menyegarkan status, login, atau melakukan aksi antrean.

Apps Script tetap membaca Google Sheets sesuai kebutuhan, sehingga kuota dan skala data menjadi tanggung jawab pemilik deployment. Batas pendaftaran 500/hari (dapat disesuaikan) membatasi pertumbuhan antrean; kode kegiatan bukan kontrol lokasi dan data palsu masih mungkin masuk sampai batas tersebut, jadi bagikan kode hanya di lokasi dan tutup pendaftaran setelah acara. Pembatasan login berbasis CacheService mengurangi percobaan berulang per email, tetapi bukan rate limit berbasis IP dan bersifat best-effort. Sebelum dipakai untuk data nyata, uji deployment, kontrol akses, dan kuota sesuai perkiraan acara. Spreadsheet tidak boleh dibuat publik.

## Uji dan batas verifikasi

- Lulus: pemeriksaan sintaks `app.js`, `Code.gs`, skrip inline `Index.html`, dan QR utility; pemeriksaan satu `h1`, lang/meta/canonical/JSON-LD; serta uji launcher mock untuk validasi URL, simpan profil, aktifkan launcher, dan buat QR.
- Lulus: migrasi 0019 diterapkan pada SQLite memakai migrasi repo 0001–0018; row SADIRA terbit. SQL di manual D1 identik dengan file migrasi.
- Belum dapat dijalankan penuh: `npm run typecheck` terhenti karena `vite/client` tidak tersedia; `npm run test:smoke` gagal karena paket `typescript` tidak tersedia; `npm run build` gagal karena `vite` tidak tersedia. Lingkungan tidak memiliki `node_modules`; tidak ada `npm install` yang dijalankan.
- Uji deployment Apps Script sungguhan, peran guru, batas pendaftaran, QR dari perangkat lain, dan tampilan ponsel tetap perlu dijalankan di Codespace/Google milik pemilik.

## Perintah Codespace

Simpan ZIP patch di root repo Codespace dengan nama `PATCH-SADIRA-MULTI-INSTANCE.zip`, lalu jalankan:

```bash
unzip -o PATCH-SADIRA-MULTI-INSTANCE.zip && rm PATCH-SADIRA-MULTI-INSTANCE.zip && git add -A && git commit -m "Integrasikan SADIRA multi-instance" && git push
```

Migrasi D1 dijalankan terpisah setelah file patch diterapkan. Perintah instalasi paket tidak disertakan.
