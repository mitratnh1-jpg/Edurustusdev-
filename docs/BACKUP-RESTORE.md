# Cadangan dan pemulihan Edu PRO

Tiga tempat data: database cloud (akun, paket, tagihan, audit), D1 `rutusdev-edu` (cadangan studio, pengumpul, metadata berkas), dan R2 `edu/` (isi berkas). Cadangan mingguan berjalan sendiri lewat GitHub Actions setelah dipasang (lihat **Jadwal otomatis**). Perintah lain dijalankan dari komputer admin. Connection string dan token **tidak pernah** disimpan di repo; isi lewat variabel lingkungan sesaat.

## 1. Database cloud

**Cadangan (mingguan, dan sebelum migrasi besar):**
```
DATABASE_URL='postgresql://…'  bash scripts/cloud-backup.sh backup/
```
Menghasilkan `app-<waktu>.dump` (skema `edu`, `sadira`, `public`, termasuk hak akses fungsi), `auth-<waktu>.dump` (data `auth.users` dan `auth.identities`), dan `SHA256-<waktu>.txt`. Simpan di penyimpanan terenkripsi di luar repo (berisi email guru).

`pg_dump` harus versi 17 atau lebih baru, sama dengan database cloud. Bila komputer admin memakai versi lama: `docker run --rm -e DATABASE_URL -v "$PWD:/w" -w /w postgres:17 bash scripts/cloud-backup.sh backup/`.

**Paket gratis database cloud tidak punya cadangan harian dan tidak punya pemulihan titik-waktu.** Selama memakai paket itu, berkas dari skrip ini satu-satunya cadangan akun, tagihan, murid, presensi, dan nilai. Di paket berbayar, cadangan harian penyedia menjadi lapisan pertama dan skrip ini lapisan kedua.

**Uji pulih (bulanan), ke proyek staging kosong, bukan produksi:**
```
STAGING_URL='postgresql://…staging…' PROD_REF='<ref-proyek-produksi>' \
  bash scripts/cloud-restore-check.sh backup/app-<waktu>.dump backup/auth-<waktu>.dump
```
Skrip menolak jalan bila `STAGING_URL` memuat ref produksi. Urutannya: data akun, skema aplikasi, lima pemicu akun baru (`scripts/pemicu-akun.sql`, karena tabel akun milik penyedia tidak ikut dicadangkan), lalu `supabase/tests/restore_check.sql`. Hasil yang diharapkan: `PULIH: integritas lulus`. Bila ada baris `ADA MASALAH`, skrip berhenti dengan galat dan cadangan itu belum boleh dianggap bisa dipulihkan. Pemeriksaan:
- jumlah baris per tabel (bandingkan dengan produksi: `/admin` → Edu PRO → Laporan → Pendapatan dan retensi → **Cek integritas database**);
- tagihan lunas tanpa langganan, selisih total tagihan vs item, nominal = harga + kode unik, nominal terbuka ganda, rentang langganan;
- fungsi `server_edu` dan trigger audit ada; `authenticated` boleh `edu_checkout` tetapi tidak `server_edu` dan tidak membaca tabel `edu`.

Setelah lulus, coba masuk ke `/akun/` staging dengan satu akun uji dan pastikan paketnya tampil.

**Uji pulih tanpa proyek staging:** `npm run test:pulih:cloud` membuat database lokal dari semua migrasi, mencadangkan, memulihkan sebagai pengguna biasa (bukan superuser), lalu membandingkan isinya. Uji ini juga berjalan di setiap pull request.

**Pulih darurat di produksi:** di paket berbayar, utamakan pemulihan dari penyedia database cloud. Di paket gratis, buat proyek baru, pulihkan berkas terakhir dengan `cloud-restore-check.sh`, periksa, baru arahkan aplikasi ke proyek itu. Jangan memulihkan langsung ke proyek produksi yang masih berisi.

**Sesudah pulih ke proyek baru:** jalankan ulang `supabase/migrations/20270110000000_edu_sesi_keluar.sql`. Pengaturan peran database tidak ikut dalam berkas cadangan, dan tanpa itu sesi yang sudah keluar tetap diterima database sampai masa berlakunya habis.

**Hasil uji di repo ini (16 Des 2026):** cadangan dari database uji (setelah `edu_pro_smoke.sql`) dipulihkan ke database kosong. `restore_check.sql` lulus, lalu `edu_me()` sebagai guru sekolah tetap mengembalikan paket `school10`.

## 2. D1

- **Time Travel** (bawaan D1, 7 hari di paket gratis dan 30 hari di Workers berbayar): `npx wrangler d1 time-travel info rutusdev-edu` untuk melihat bookmark, `npx wrangler d1 time-travel restore rutusdev-edu --timestamp=<ISO>` untuk kembali ke titik waktu. Ini menimpa seluruh database: catat bookmark saat ini dulu.
- **Ekspor mingguan:** `npx wrangler d1 export rutusdev-edu --remote --output backup/d1-<tanggal>.sql`.
- **Siapkan agar bisa dipulihkan:** `node scripts/pecah-sql.mjs backup/d1-<tanggal>.sql backup/d1-siap.sql`. D1 menolak satu perintah di atas 100 KB, sedangkan ekspor menulis satu baris data per perintah, sehingga artikel atau game yang panjang membuat pemulihan gagal. Skrip ini memecah baris panjang tanpa mengubah isinya. Uji: `npm run test:cadangan`.
- **Uji pulih:** `npx wrangler d1 execute rutusdev-edu --local --file backup/d1-siap.sql` di folder kerja yang database lokalnya kosong, lalu `SELECT COUNT(*) FROM edu_docs; SELECT COUNT(*) FROM edu_files;` dan bandingkan dengan panel Biaya.

## 3. R2

R2 tidak punya versi objek. Cadangan berkas guru:
- salin mingguan `edu/` ke bucket cadangan dengan `rclone sync` memakai token R2 API khusus baca (dibuat di dasbor Cloudflare, disimpan di komputer admin);
- isi berkas bisa juga diunduh guru sendiri lewat **Unduh ekspor data** di halaman Akun.

Kunci objek berbasis hash, jadi pemulihan cukup menyalin balik objek; catatan di `edu_files` (D1) memetakan kunci ke pemilik. Setelah pemulihan, jalankan **Periksa sekarang** di panel Rekonsiliasi: "baris tanpa objek" harus 0.

## Jadwal otomatis

Workflow **Cadangan mingguan** (`.github/workflows/d1-backup.yml`) berjalan tiap Senin pukul 02.17 WIB dan bisa dijalankan manual dari tab Actions. Isinya: ekspor D1, dipecah agar bisa dipulihkan, dienkripsi, disimpan ke bucket R2 privat, diunduh lagi, lalu dicoba dipulihkan ke database kosong. Database cloud dicadangkan dengan cara yang sama. Tidak ada berkas cadangan yang disimpan sebagai artefak GitHub, karena repo ini publik.

Pasang sekali:

1. Buat bucket privat dan hapus otomatis setelah 90 hari:
   ```
   npx wrangler r2 bucket create rutusdev-edu-cadangan
   npx wrangler r2 bucket lifecycle add rutusdev-edu-cadangan hapus-90-hari --expire-days 90
   ```
   Jangan memberi domain publik pada bucket ini.
2. Di GitHub: Settings, Secrets and variables, Actions, isi empat secret:

   | Secret | Isi |
   | --- | --- |
   | `CLOUDFLARE_API_TOKEN` | Token khusus cadangan dengan izin D1 Edit dan Workers R2 Storage Edit. Jangan memakai token deploy. |
   | `CLOUDFLARE_ACCOUNT_ID` | ID akun Cloudflare |
   | `BACKUP_PASSPHRASE` | Kata sandi enkripsi, minimal 20 karakter |
   | `CLOUD_DATABASE_URL` | Alamat koneksi *session pooler* database cloud (port 5432). Alamat langsung tidak bisa dipakai karena server GitHub tidak punya IPv6. |

Bila pencadangan database cloud gagal, catatan di tab Actions menyebut jenis kesalahannya (misalnya kata sandi ditolak atau alamat bukan Session pooler) tanpa menampilkan alamat atau kata sandi. Pemeriksanya `scripts/cek-alamat-db.mjs`.

3. Simpan `BACKUP_PASSPHRASE` juga di pengelola kata sandi. Tanpa kata sandi itu, cadangan tidak bisa dibuka oleh siapa pun.
4. Jalankan workflow sekali secara manual dan pastikan kedua pekerjaan hijau.

GitHub mengirim email bila workflow gagal. GitHub juga mematikan jadwal pada repo publik yang 60 hari tanpa aktivitas; aktifkan lagi dari tab Actions.

Membuka cadangan: unduh dengan `npx wrangler r2 object get rutusdev-edu-cadangan/d1/<nama> --file=c.gpg --remote`, lalu `gpg -d c.gpg | gunzip > d1.sql`. Untuk database cloud: `gpg -d c.gpg | tar -x`.

## Jadwal

| Kapan | Apa |
| --- | --- |
| Harian, otomatis | D1 Time Travel, cron metrik + rekonsiliasi R2 |
| Mingguan, otomatis setelah dipasang | Workflow **Cadangan mingguan**: D1 dan database cloud, dengan uji pulih D1 |
| Mingguan, manual | `rclone sync` R2, cek panel Biaya |
| Sebelum migrasi | `cloud-backup.sh` dan `wrangler d1 export` |
| Bulanan | Uji pulih database cloud ke staging, catat hasilnya di bagian "Hasil uji" di atas |
