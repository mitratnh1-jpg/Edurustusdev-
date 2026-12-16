# Cadangan dan pemulihan Edu PRO

Tiga tempat data: database cloud (akun, paket, tagihan, audit), D1 `rutusdev-edu` (cadangan studio, pengumpul, metadata berkas), dan R2 `edu/` (isi berkas). Semua perintah di bawah dijalankan dari komputer admin. Connection string dan token **tidak pernah** disimpan di repo; isi lewat variabel lingkungan sesaat.

## 1. Database cloud

**Cadangan (mingguan, dan sebelum migrasi besar):**
```
DATABASE_URL='postgresql://…'  bash scripts/cloud-backup.sh backup/
```
Menghasilkan `app-<waktu>.dump` (skema `edu`, `sadira`, `public`, termasuk hak akses fungsi), `auth-<waktu>.dump` (data `auth.users` dan `auth.identities`), dan `SHA256-<waktu>.txt`. Simpan di penyimpanan terenkripsi di luar repo (berisi email guru).

Cadangan harian otomatis dari penyedia database cloud tetap aktif; skrip ini untuk salinan independen dan uji pulih.

**Uji pulih (bulanan), ke proyek staging kosong, bukan produksi:**
```
STAGING_URL='postgresql://…staging…' PROD_REF='<ref-proyek-produksi>' \
  bash scripts/cloud-restore-check.sh backup/app-<waktu>.dump backup/auth-<waktu>.dump
```
Skrip menolak jalan bila `STAGING_URL` memuat ref produksi, memulihkan data auth lalu skema aplikasi, kemudian menjalankan `supabase/tests/restore_check.sql`. Hasil yang diharapkan: `PULIH: integritas lulus`. Pemeriksaan:
- jumlah baris per tabel (bandingkan dengan produksi: `/admin` → Edu PRO → **Cek integritas database**);
- tagihan lunas tanpa langganan, selisih total tagihan vs item, nominal = harga + kode unik, nominal terbuka ganda, rentang langganan;
- fungsi `server_edu` dan trigger audit ada; `authenticated` boleh `edu_checkout` tetapi tidak `server_edu` dan tidak membaca tabel `edu`.

Setelah lulus, coba masuk ke `/akun/` staging dengan satu akun uji dan pastikan paketnya tampil.

**Pulih darurat di produksi:** utamakan fitur pemulihan titik-waktu dari penyedia database cloud. Pakai `pg_restore` dari berkas skrip hanya bila itu tidak tersedia, dan selalu uji di staging dulu.

**Hasil uji di repo ini (16 Des 2026):** cadangan dari database uji (setelah `edu_pro_smoke.sql`) dipulihkan ke database kosong. `restore_check.sql` lulus, lalu `edu_me()` sebagai guru sekolah tetap mengembalikan paket `school10`.

## 2. D1

- **Time Travel** (bawaan D1, 30 hari): `npx wrangler d1 time-travel info rutusdev-edu` untuk melihat bookmark, `npx wrangler d1 time-travel restore rutusdev-edu --timestamp=<ISO>` untuk kembali ke titik waktu. Ini menimpa seluruh database: catat bookmark saat ini dulu.
- **Ekspor mingguan:** `npx wrangler d1 export rutusdev-edu --remote --output backup/d1-<tanggal>.sql`.
- **Uji pulih:** `npx wrangler d1 execute rutusdev-edu --local --file backup/d1-<tanggal>.sql`, lalu `SELECT COUNT(*) FROM edu_docs; SELECT COUNT(*) FROM edu_files;` dan bandingkan dengan panel Biaya.

## 3. R2

R2 tidak punya versi objek. Cadangan berkas guru:
- salin mingguan `edu/` ke bucket cadangan dengan `rclone sync` memakai token R2 API khusus baca (dibuat di dasbor Cloudflare, disimpan di komputer admin);
- isi berkas bisa juga diunduh guru sendiri lewat **Unduh ekspor data** di halaman Akun.

Kunci objek berbasis hash, jadi pemulihan cukup menyalin balik objek; catatan di `edu_files` (D1) memetakan kunci ke pemilik. Setelah pemulihan, jalankan **Periksa sekarang** di panel Rekonsiliasi: "baris tanpa objek" harus 0.

## Jadwal

| Kapan | Apa |
| --- | --- |
| Harian, otomatis | Cadangan penyedia database cloud, D1 Time Travel, cron metrik + rekonsiliasi R2 |
| Mingguan | `cloud-backup.sh`, `wrangler d1 export`, `rclone sync` R2, cek panel Biaya |
| Bulanan | Uji pulih database cloud ke staging, catat hasilnya di bagian "Hasil uji" di atas |
