# Hadir — catatan teknis

Hadir adalah aplikasi presensi, nilai, jurnal mengajar, kas kelas, rekap bulanan, dan tautan pantau wali murid. Asalnya dari repo Absenhndx, yang kini dipindah ke `web/src/hadir/` dan memakai merek Rutusdev Edu.

Acuan: *Rancangan Arsitektur Integrasi Rutusdev Edu × Supabase* (PDF).

## Posisi dalam ekosistem

- **Rutusdev Edu** adalah merek utama. SADIRA dan Hadir adalah sub-produk.
- Hadir dan SADIRA PRO memakai **proyek database cloud yang sama**, yaitu proyek SADIRA. Satu akun guru berlaku di keduanya.
  - Tabel SADIRA ada di skema privat `sadira`.
  - Tabel Hadir ada di skema `public` dan dilindungi RLS per guru.
  - Fungsi dan nama tabel kedua produk tidak bertabrakan.
- Paket Edu PRO, tagihan, dan hak akses ada di skema `edu` pada proyek yang sama (lihat `docs/EDU-PRO.md`), jadi tidak perlu sinkronisasi hak akses.
  - **Hadir gratis untuk 2 kelas.** Trigger `hadir_class_limit` pada `public.classes` menolak kelas ke-3 bila guru tidak punya fitur `hadir`, dengan pesan "Hadir gratis maksimal 2 kelas…".
  - Paket ketengan Hadir (Rp50.000/bulan), PRO Guru Complete, PRO Sekolah 10, dan PRO Sekolah 30 membuka kelas tanpa batas. Pengguna berbayar membuka Hadir di ruang kerja `/akun/#app/hadir`. Kelas yang sudah ada tidak dihapus saat paket berakhir.
- SSO lintas produk ditunda. Login cukup memakai sesi database cloud yang sama.

## Peta berkas

| Bagian | Berkas |
| --- | --- |
| Halaman | `web/tools/hadir/index.html` (entri Vite `hadir`), terbit di `/tools/hadir/` |
| Kode | `web/src/hadir/**` (React 18, React Query, Tailwind v4), `tsconfig.json` sendiri dan masuk `npm run typecheck` |
| Konfigurasi | Memakai `/tools/sadira/pro/config.js` (`apiUrl`, `publishableKey`, `turnstileSiteKey`). Tidak ada kunci di kode. |
| Skema database | `supabase/migrations/20261218000000_hadir.sql` |
| Uji database | `supabase/tests/hadir_smoke.sql` |
| Katalog D1 | `migrations/0024_hadir.sql`, `docs/migrasi/0024_hadir.md` |
| CSP | Blok `/tools/hadir*` di `web/public/_headers` |

## Perubahan dari Absenhndx

- **Konfigurasi:** modal isian URL/kunci database dihapus. Koneksi dibaca dari `config.js` SADIRA PRO, dengan cadangan `import.meta.env`.
- **Login:** Hadir tidak punya formulir masuk sendiri.
  - Tombol "Masuk dengan Akun Rutusdev Edu" membuka `/akun/?next=/tools/hadir/&pilih=hadir`. Setelah masuk (Google atau email + Turnstile), guru langsung kembali ke Hadir.
  - Sesi dibaca dari penyimpanan login bersama di domain yang sama.
  - Mode simulasi dengan data contoh lokal tetap ada.
- **Footer:** tanpa tombol donasi (layanan akun/PRO). Gantinya tombol "Akun dan paket PRO".
- **Tampilan:**
  - Gaya neobrutalist diganti tema Lesson Planner: latar `#fcfbfa`, garis `#e5e0da`, biru `#0369A1`, font Space Grotesk/Inter/JetBrains Mono.
  - Tombol tutup merah.
  - Footer gelap dengan tombol donasi.
  - Logo memakai `/logo-mark.svg`.
  - Komponen cetak (kop surat, dokumen) tidak diubah agar hasil cetak tetap sama.
- **Teks publik** tidak menyebut nama penyedia database. Istilah yang dipakai: "database cloud".
- **Tautan wali murid:**
  - Token tidak lagi disimpan mentah. `hadir_share_create` (security definer) membuat token acak dan menyimpan `token_hash` (sha256), lalu mengembalikan token satu kali saja.
  - Tautan lama untuk murid yang sama dicabut otomatis.
  - Batas pembuatan: 120 tautan per jam per guru. Masa aktif paling lama 365 hari.
  - Guru hanya bisa membaca metadata tautan dan mencabutnya (`update(revoked_at)`). Salin ulang tidak bisa; buat tautan baru.
  - `get_public_share(token)` membandingkan hash.
  - `anon` tidak punya akses tabel apa pun.
- **Bug yang diperbaiki:** versi asli memasukkan `public_shares` tanpa token padahal kolomnya `not null`, sehingga pembuatan tautan selalu gagal.
- **Risk scoring** diberi label "indikator pendukung" dan tidak dipakai sebagai keputusan tentang murid.

## CSP

`/tools/hadir*` memakai CSP sendiri. Bedanya dengan CSP bawaan:

- `img-src` menerima `https:` karena logo kop sekolah boleh berupa tautan gambar luar, misalnya Drive atau Wikimedia.
- `connect-src` hanya ke origin sendiri, Cloudflare Insights, `*.supabase.co`, dan Turnstile.

## Penerapan

1. Jalankan `supabase/migrations/20261218000000_hadir.sql` di SQL Editor proyek SADIRA.
   - Bila skema `public` sudah punya tabel bernama sama dari proyek lain (misalnya `profiles`), periksa strukturnya dulu. Migrasi memakai `if not exists`.
2. Authentication → URL Configuration: tambahkan `https://edu.rutusdev.com/tools/hadir/` ke Redirect URLs.
3. Branding Rutusdev Edu, dilakukan di dashboard:
   - Ganti nama proyek menjadi "Rutusdev Edu".
   - Site URL `https://edu.rutusdev.com/`.
   - Nama pengirim email auth "Rutusdev Edu".
4. Jalankan migrasi D1 `0024_hadir.sql` agar Hadir muncul di katalog, sitemap, dan `/apps/hadir/`.

## Cara menguji

```
psql -d th -v ON_ERROR_STOP=1 -f supabase/tests/stub_auth.sql
psql -d th -v ON_ERROR_STOP=1 -f supabase/migrations/20261218000000_hadir.sql
psql -d th -v ON_ERROR_STOP=1 -f supabase/tests/hadir_smoke.sql
```

Sebelumnya, pasang `pgcrypto` di skema `extensions` dan buat peran `service_role`, sama seperti uji SADIRA. Hasil yang diharapkan: `HADIR: semua uji lulus`.

Batas PRO Gratis (kuota 30 murid untuk seluruh akun lewat `edu.student_quota_take`, 1 kelas, 20 sesi presensi, 10 jurnal, dan 30 catatan kas per bulan; aktif setelah disetujui admin) dan batas 200 murid terdaftar PRO Guru/PRO Sekolah 20 ditegakkan trigger database; lihat `docs/EDU-PRO.md` bagian Tiga tingkat dan uji `supabase/tests/edu_pro_gratis.sql`.

Yang diperiksa uji ini:

- Token hanya dikembalikan saat dibuat; `token_hash` tidak terbaca.
- Insert langsung ditolak.
- Tautan lama dicabut.
- Guru B tidak bisa membaca atau mengubah data guru A.
- Portal anon berjalan. Token lama, acak, salah, atau dicabut menghasilkan null.
- `anon` tidak bisa membaca tabel.

## Dampak beban

- Halaman ini aset statis. Worker dan D1 tidak mendapat beban tambahan, selain satu baris katalog.
- Semua baca/tulis data berjalan dari browser ke database cloud dengan RLS. Tidak ada realtime, cron, atau polling.

## Hak akses tabel

Tabel Hadir di skema `public` diberi hak eksplisit lewat `20261228000000_hadir_hak_tabel.sql`: `authenticated` mendapat `select, insert, update, delete` (dibatasi RLS per guru), `anon` tidak mendapat apa pun, dan `public_shares` hanya kolom tertentu. Jangan mengandalkan hak bawaan database cloud untuk tabel baru; tambahkan `grant` di migrasinya.
