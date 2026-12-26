# Hadir — catatan teknis

Hadir adalah aplikasi presensi, nilai, jurnal mengajar, kas kelas, rekap bulanan, dan jadwal mengajar. Hadir tidak menyediakan tautan publik untuk wali murid. Asalnya dari repo Absenhndx, yang kini dipindah ke `web/src/hadir/` dan memakai merek Rutusdev Edu.

Acuan: *Rancangan Arsitektur Integrasi Rutusdev Edu × Supabase* (PDF).

## Posisi dalam ekosistem

- **Rutusdev Edu** adalah merek utama. SADIRA dan Hadir adalah sub-produk.
- Hadir dan SADIRA PRO memakai **proyek database cloud yang sama**, yaitu proyek SADIRA. Satu akun guru berlaku di keduanya.
  - Tabel SADIRA ada di skema privat `sadira`.
  - Tabel Hadir ada di skema `public` dan dilindungi RLS per guru.
  - Fungsi dan nama tabel kedua produk tidak bertabrakan.
- Paket Edu PRO, tagihan, dan hak akses ada di skema `edu` pada proyek yang sama (lihat `docs/EDU-PRO.md`), jadi tidak perlu sinkronisasi hak akses.
  - **Tanpa paket aktif** (belum berlangganan, pengajuan atau pembayaran ditolak, atau paket sudah berakhir) Hadir memakai batas **PRO Gratis**: kelas, murid, sesi presensi, jurnal, dan kas dihitung dengan aturan yang sama (`edu.batas_gratis`). Data lama tetap bisa dibuka dan diubah. Paket aktif yang tidak mencakup Hadir dan masa tenggang tetap maksimal 2 kelas (trigger `hadir_class_limit`).
  - Paket ketengan Hadir (Rp50.000/bulan), PRO Guru Complete, PRO Sekolah 10, dan PRO Sekolah 30 membuka kelas tanpa batas. Pengguna berbayar membuka Hadir di ruang kerja `/akun/#app/hadir`. Kelas yang sudah ada tidak dihapus saat paket berakhir.
- SSO lintas produk ditunda. Login cukup memakai sesi database cloud yang sama.

## Peta berkas

| Bagian | Berkas |
| --- | --- |
| Halaman | `web/tools/hadir/index.html` (entri Vite `hadir`), terbit di `/tools/hadir/` |
| Kode | `web/src/hadir/**` (React 18, React Query, Tailwind v4), `tsconfig.json` sendiri dan masuk `npm run typecheck` |
| Konfigurasi | Memakai `/tools/sadira/pro/config.js` (`apiUrl`, `publishableKey`, `turnstileSiteKey`). Tidak ada kunci di kode. |
| Skema database | `supabase/migrations/20261218000000_hadir.sql` |
| Uji database | `supabase/tests/hadir_smoke.sql`, `supabase/tests/hadir_tanpa_tautan_publik.sql` |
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
- **Tautan wali murid (dihapus):** fitur tautan pantau wali murid sudah dihapus, termasuk mekanisme backend-nya. Lihat bagian *Penghapusan tautan wali murid*.
- **Risk scoring** diberi label "indikator pendukung" dan tidak dipakai sebagai keputusan tentang murid.

## Penghapusan tautan wali murid

Menyembunyikan tombol saja tidak cukup, karena tautan lama tetap bisa dibuka selama fungsi publiknya masih ada. Penghapusan dilakukan di tiga lapis:

1. **Database cloud** (`supabase/migrations/20270101000004_hadir_tanpa_tautan_publik.sql`, idempotent):
   - Mencabut hak `anon` dan `authenticated` pada `public.public_shares`, menandai semua tautan aktif sebagai dicabut, lalu menghapus seluruh barisnya.
   - Menghapus fungsi `get_public_share(text)`, satu-satunya pintu `anon` ke data murid, dan `hadir_share_create(...)`.
   - Menghapus tabel `public.public_shares`.
   - Data kelas, murid, presensi, nilai, dan kas tidak tersentuh.
2. **Aplikasi:** menu "Tautan wali murid", modal pembuat tautan, halaman portal, dan layanan pemanggil RPC dihapus. URL lama `/tools/hadir/?p=<token>` hanya menampilkan pesan statis "Tautan wali murid sudah tidak tersedia". Halaman ini tidak memanggil server, memasang `noindex`, dan menghapus token dari bilah alamat.
3. **Teks:** katalog (D1 `0032_hadir_tanpa_tautan_wali.sql`), meta halaman, panduan, halaman Privasi, halaman Hapus akun, dan `docs/data-safety.md` tidak lagi menyebut tautan wali murid.

Uji `supabase/tests/hadir_tanpa_tautan_publik.sql` membuat tautan dengan skema lama, memastikan tautan itu terbuka, menjalankan migrasi dua kali, lalu memastikan tabel dan kedua fungsi hilang, tautan lama gagal dibuka (`undefined_function`), tautan baru tidak bisa dibuat, dan data murid tetap ada.

Rollback: tidak disediakan. Token lama hanya tersimpan sebagai hash dan sudah dihapus, sehingga tautan lama tidak bisa dipulihkan. Bila fitur ini diperlukan lagi, buat migrasi baru dengan rancangan baru.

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

Batas PRO Gratis (kuota 30 murid untuk seluruh akun lewat `edu.student_quota_take`, 1 kelas, 24 sesi presensi, 10 jurnal, dan 30 catatan kas per bulan; aktif setelah disetujui admin) dan batas 200 murid terdaftar PRO Guru/PRO Sekolah 20 ditegakkan trigger database; lihat `docs/EDU-PRO.md` bagian Tiga tingkat dan uji `supabase/tests/edu_pro_gratis.sql`.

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

## Jadwal mengajar

Guru mengisi jadwal mengajar sekali, lalu jadwal itu dipakai di semua jalur, baik `edu.rutusdev.com` maupun `app.edu.rutusdev.com`.

| Bagian | Berkas |
| --- | --- |
| Tabel | `public.teaching_schedules` (`supabase/migrations/20270101000003_hadir_jadwal.sql`), uji `supabase/tests/hadir_jadwal.sql` |
| Parser dan akses data bersama | `web/src/lib/jadwal.ts` (dipakai Hadir dan `/akun/`), uji `npm run test:jadwal` |
| Hadir | Tab `jadwal` (`components/jadwal/JadwalView.tsx`, `JadwalForm.tsx`, `JadwalTempel.tsx`), strip `JadwalHariIni.tsx` di tab Presensi, hook `hooks/useJadwal.ts`, repositori `schedules` (cloud dan simulasi) |
| Beranda akun | `web/src/akun/JadwalBeranda.tsx` |
| Studio | `web/public/edu-cloud.js`: `EDU_CLOUD.jadwal()` dan saran `<datalist>` untuk kolom mata pelajaran dan kelas |
| Uji peramban | `tests/e2e-jadwal.mjs` (bagian dari `npm run test:app:e2e`) |

Aturan data:

- Satu baris berisi hari (1 = Senin sampai 7 = Minggu), jam mulai dan selesai, kelas (teks, dan `class_id` bila kelas ada di Hadir), mata pelajaran, ruang, dan catatan.
- RLS per guru. `class_id` harus kelas milik guru yang sama.
- Batas 100 baris per guru ditegakkan trigger `hadir_schedule_guard`. Trigger juga merapikan spasi, mengunci `user_id`, dan memperbarui `updated_at`.
- Menghapus kelas membuat `class_id` jadi null, sehingga jadwal tetap ada dengan nama kelasnya. Menghapus akun menghapus jadwal lewat kaskade dari `auth.users`.

Format yang dibaca parser:

- Satu baris per jadwal, misalnya `Senin 07.00 - 08.20 VIII B Matematika R.12`. Pemisah jam boleh `-`, `s.d.`, `sampai`, atau `hingga`, dan pemisah kolom boleh koma, `|`, `;`, atau tab.
- Blok per hari: satu baris berisi nama hari saja, diikuti baris-baris jam.
- Tabel dengan kepala kolom (Hari, Jam atau Mulai/Selesai, Kelas, Mapel, Ruang, Catatan). Sel hari yang kosong mengikuti baris di atasnya, sesuai hasil salinan sel gabungan dari spreadsheet.
- `Jam ke-1-2` atau `JP 3` dihitung dari preset jam pelajaran guru. Preset tersimpan di perangkat. Bila preset belum ada, baris diberi catatan dan tidak bisa disimpan sebelum jamnya diisi.
- Nama kelas dicocokkan dengan kelas Hadir. Bila tidak cocok, parser mengenali pola kelas seperti `VII A`, `7C`, atau `X TKJ 1`. Romawi `I` tanpa pemisah tidak dianggap kelas, sehingga `IPA` tetap terbaca sebagai mata pelajaran.
- Baris kembar (hari, jam mulai, dan kelas sama) digabung. Masukan dibatasi 400 baris dan 40.000 karakter.

Integrasi:

- **Presensi:** tombol Mulai presensi memilih kelas lalu membuka formulir sesi dengan mapel dan jam dari jadwal. Formulir sesi biasa juga memakai jadwal kelas pada tanggal yang dipilih, selama guru belum mengubah kolom itu.
- **Jurnal:** formulir jurnal baru memilih kelas yang sedang atau akan diajar hari ini, lalu mengisi mapel dan jam dengan cara yang sama.
- **Beranda akun:** kartu Jadwal hari ini. Tombolnya menyimpan penanda `edu.jadwal.mulai` di `sessionStorage`, lalu membuka Hadir, di ruang kerja atau di `/tools/hadir/`. Hadir memakai penanda itu sekali. `?jadwal=<id>` atau `?tab=jadwal` di URL Hadir juga bisa dipakai.
- **Studio:** bila guru sudah masuk, kolom teks berlabel mata pelajaran atau kelas mendapat daftar saran dari jadwal. Saran ini hanya bantuan ketik dan tidak mengubah data studio.

## Antrean simpan presensi dan nilai (24 Desember 2026)

Setiap perubahan presensi dan nilai masuk antrean di perangkat (`web/src/hadir/services/antrean.ts`) sampai server menyatakan tersimpan.

- **Gagal simpan tidak menghapus isian.** Koneksi putus, server galat, atau sesi habis: perubahan tetap tampil dan dicoba lagi otomatis (2, 5, 15, 30, lalu 60 detik, juga saat online lagi dan saat halaman dibuka lagi). Bilah "N perubahan belum tersimpan" muncul di bawah layar.
- **Ditolak server** (misalnya di luar batas): bilah menampilkan alasan, tombol **Coba kirim lagi** dan **Buang**. Satu baris yang ditolak tidak menahan baris lain.
- **Dua perangkat.** Nilai disimpan per kolom, bukan satu baris utuh. Laptop yang terbuka sejak pagi tidak lagi menimpa nilai yang baru diisi di HP. Nilai dimuat ulang saat jendela dibuka lagi bila datanya lebih dari 30 detik.
- **Isian lama yang tertahan kalah** dari data server yang lebih baru, dan guru diberi tahu.
- **Keluar akun** menunggu pengiriman paling lama 4 detik, lalu menyebut jumlah yang belum terkirim. Isian itu tetap di perangkat dan dikirim saat akun yang sama masuk lagi. Isinya kode murid, status, keterangan, dan nilai, tanpa nama murid.
- **Batas:** perbandingan "lebih baru" memakai jam perangkat. Dua perangkat yang mengubah nilai formatif murid yang sama dalam beberapa detik yang sama masih bisa saling menimpa.
- **Beban:** nilai memakai satu baca kecil dan satu tulis per kelompok murid, menggantikan satu permintaan per murid. Muat ulang nilai saat jendela dibuka lagi menambah sedikit baca. Tanpa migrasi.
- Uji: `node tests/e2e-hadir-antrean.mjs` (bagian dari `npm run test:hadir:e2e`).

## Membuat sesi saat server sibuk (26 Desember 2026)

- `createAttendanceSession` mencoba lagi sendiri paling banyak 3 kali (jeda sekitar 1, 2,5, lalu 5 detik, diacak 20%) bila koneksi putus, server menjawab 408, 429, atau 5xx, atau tidak menjawab dalam 10 detik. Guru melihat pemberitahuan "Server sedang sibuk".
- Id sesi dibuat di perangkat dan tetap sama di semua percobaan. Bila percobaan pertama sebenarnya sudah tersimpan tetapi jawabannya hilang, sesi itu dibaca ulang lewat id dan dipakai. Tidak ada sesi ganda.
- Penolakan aturan (batas 24 sesi, tanggal kembar, hak akses) tidak dicoba ulang. Isian formulir tetap ada bila semua percobaan gagal.
- Beban: tidak ada permintaan tambahan saat server normal.
- Uji: `node tests/e2e-ramai.mjs` (bagian dari `npm run test:akun:e2e`).

## Aturan nilai dan rekap (23 Desember 2026)

- **Satu rumus** untuk layar, cetak, dan Excel: `web/src/hadir/utils/nilaiAkhir.ts`. Nilai akhir = rata-rata formatif 50%, STS 25%, SAS 25%.
- **Kosong berarti belum dinilai, 0 berarti nol.** Bagian yang kosong tidak dihitung nol: nilainya memakai rata-rata bagian yang sudah ada. Murid tanpa satu pun nilai tampil sebagai belum dinilai. Akibatnya nilai akhir sebagian murid bisa berbeda dari versi sebelumnya.
- **Isian** STS, SAS, dan formatif dibatasi 0 sampai 100, menerima koma, dan tersimpan saat halaman ditutup.
- **Daftar panjang** dibaca berhalaman (`services/semuaBaris.ts`), sehingga kelas dengan lebih dari 1.000 catatan presensi tampil lengkap.
- **Rekap** hanya menghitung pertemuan dalam periode yang dipilih (`utils/periodeRekap.ts`).
- **Belum diabsen bukan Hadir.** Pesan WhatsApp dan laporan menyebut murid yang belum diabsen apa adanya. Tombol "Semua Hadir" tidak menimpa Sakit, Izin, dan Alpa tanpa konfirmasi.
- **Ganti Seluruh Murid** mencocokkan murid lama (`utils/imporMurid.ts`), menyebut jumlah murid, presensi, dan nilai yang akan hilang, dan baru menghapus setelah konfirmasi. Murid yang cocok tetap membawa presensi dan nilainya.
- **Hapus kelas dan transaksi kas** menampilkan akibatnya sebelum dijalankan.
- Data contoh memakai nama rekaan.
- Uji: `npm run test:hadir` dan `npm run test:hadir:e2e`.

## Tiga jalur absen: guru mapel, wali kelas, guru BK (25 Desember 2026)

Peran melekat pada kelas, bukan pada akun. Satu guru boleh menjadi guru mapel di tiga kelas, wali di satu kelas, dan guru BK di kelas lain; satu kelas boleh memakai ketiganya sekaligus.

**Langkah awal yang wajib:** 1 pilih peran, 2 isi data murid, 3 isi jadwal mapel. Langkah 3 hanya muncul bila kelas itu berperan guru mapel. Kelas lama yang belum berperan (`classes.jalur` masih `null`) diminta memilih sekali saat Hadir dibuka. Peran diubah lewat **Atur peran** di menu Presensi atau Rekap.

| Jalur | Isi `jalur` | Satuan | Yang disimpan |
| --- | --- | --- | --- |
| Guru mapel | `mapel` | per pertemuan, mengikuti jadwal | satu baris per murid, agenda jurnal ikut dibuat (tidak berubah) |
| Wali kelas | `harian` | sekali per tanggal | satu baris sesi, ditambah baris untuk murid yang tidak hadir atau diberi keterangan |
| Guru BK | `bk` | sekali per tanggal | sama dengan harian, hanya untuk murid yang diampu |

- **Tanpa catatan berarti hadir** pada `harian` dan `bk`. Layar, rekap, cetak, Excel, dan WhatsApp melengkapinya di perangkat (`utils/jalur.ts`, fungsi `lengkapiHadir`). Siapa pun yang membaca tabel mentah harus memakai aturan ini. Pada `mapel`, tanpa catatan tetap berarti belum diisi.
- Murid yang ditambahkan sesudah absen dibuka tidak dianggap hadir pada tanggal itu; ia tampil kosong.
- **Murid yang diampu guru BK** ada di `classes.bk_murid`: `null` berarti semua murid, selain itu peta kode murid ke waktu mulai diampu (`""` berarti sejak awal, kunci `*` berarti murid lain sejak waktu itu).
- Membuka halaman tidak menulis apa pun. Baris sesi baru dibuat saat guru menekan **Mulai absen**. Satu kelas hanya punya satu absen harian dan satu absen BK per tanggal; dijaga indeks unik.
- Absen harian dan BK tidak membuat agenda jurnal dan tidak ikut dihitung sebagai nomor pertemuan.
- **Beban:** tidak ada tabel baru, polling, atau cron. Ketiga jalur memakai satu permintaan daftar sesi yang sudah ada, jadi berganti peran tidak memuat ulang daftar. Kelas 30 murid dengan dua yang tidak hadir menulis 3 baris per hari, bukan 31. Ada satu indeks kecil baru yang hanya memuat sesi harian dan BK.
- **PRO Gratis:** batas 24 sesi per bulan dihitung dari ketiga jalur bersama-sama. Angkanya dinaikkan dari 20 oleh `supabase/migrations/20270112000000_edu_gratis_24_sesi.sql`; angka yang sudah diubah admin di panel tidak ditimpa. Uji: `supabase/tests/edu_gratis_24_sesi.sql`.
- **Sebelum SQL dipasang,** Hadir berjalan seperti semula dan pilihan peran tidak ditampilkan di menu Presensi.
- Uji: `tests/hadir-jalur.mjs`, `tests/e2e-hadir-jalur.mjs`, `supabase/tests/hadir_jalur_absen.sql`.

SQL yang dipasang (`supabase/migrations/20270111000000_hadir_jalur_absen.sql`, aman dijalankan ulang):

```sql
alter table public.classes add column if not exists jalur text[];
alter table public.classes add column if not exists bk_murid jsonb;
alter table public.attendance_sessions add column if not exists jalur text not null default 'mapel';

alter table public.classes drop constraint if exists classes_jalur_sah;
alter table public.classes add constraint classes_jalur_sah
  check (jalur <@ array['mapel', 'harian', 'bk'] and cardinality(jalur) >= 1 and cardinality(jalur) <= 3 and array_position(jalur, null) is null);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'classes_bk_murid_sah' and conrelid = 'public.classes'::regclass) then
    alter table public.classes add constraint classes_bk_murid_sah
      check (bk_murid is null or (jsonb_typeof(bk_murid) = 'object' and pg_column_size(bk_murid) <= 32768));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'attendance_sessions_jalur_sah' and conrelid = 'public.attendance_sessions'::regclass) then
    alter table public.attendance_sessions add constraint attendance_sessions_jalur_sah
      check (jalur in ('mapel', 'harian', 'bk'));
  end if;
end $$;

create unique index if not exists attendance_sessions_satu_per_hari
  on public.attendance_sessions (class_id, jalur, tanggal) where jalur <> 'mapel';

notify pgrst, 'reload schema';
```

Cara mengembalikan: pasang dulu versi aplikasi sebelumnya, lalu jalankan SQL ini. Absen harian dan BK dihapus karena versi lama akan membacanya sebagai pertemuan kosong; unduh cadangan lebih dulu.

```sql
delete from public.attendance_sessions where jalur <> 'mapel';
drop index if exists public.attendance_sessions_satu_per_hari;
alter table public.attendance_sessions drop column if exists jalur;
alter table public.classes drop column if exists jalur, drop column if exists bk_murid;
notify pgrst, 'reload schema';
```

## Formulir, jurnal, dan profil (24 Desember 2026)

- **Formulir tidak menutup sebelum data tersimpan.** Semua formulir memakai `hooks/useSimpanForm.ts`: hasil `null` atau `false` berarti gagal, jendela dan isiannya tetap. Tombol simpan terkunci selama proses, jadi tekan dua kali tidak menyimpan dua kali.
- **Agenda otomatis** (`services/journalSync.ts`) memakai id yang sama dengan pertemuannya. Agenda lama dicocokkan lewat tanggal dan nomor sebelum diubah. Tulisan guru pada materi dan catatan tidak ditimpa; hanya bagian catatan kehadiran otomatis yang diperbarui. Menghapus pertemuan hanya ikut menghapus agenda yang belum ditulisi guru.
- **Nomor pertemuan** melanjutkan nomor terbesar di kelas dan mapel yang sama. Nomor kembar hanya diberi tahu, tidak dilarang.
- **Impor murid** (`utils/bacaMurid.ts`) mengenali kolom dari judulnya, menampilkan semua baris, dan menyebut baris yang dilewati. NISN yang tidak sah dikosongkan. NISN tanpa nol di depan dianggap sama. NISN tidak lagi dibuat acak; NISN acak dari versi lama tidak bisa dikenali otomatis dan perlu dibetulkan guru.
- **Nomor WhatsApp** (`utils/nomorWa.ts`) diubah ke bentuk 62. Nomor yang tidak sah tidak membuka WhatsApp.
- **Murid perlu perhatian** (`services/riskScoringService.ts`): skor 0 sampai 100 dari nilai di bawah KKM (35 + 1,5 per angka, paling banyak 70), alpa (paling banyak 60), sakit dan izin di atas 10% pertemuan (paling banyak 15), dan formatif yang turun (paling banyak 10). Tinggi mulai 60, sedang 35, rendah 15. Murid tanpa nilai dan presensi berstatus "Belum ada data".
- **Catatan rapor otomatis** hanya mengisi yang kosong. Mengganti yang sudah ada perlu persetujuan dan bisa diurungkan.
- **Profil guru:** NUPTK, nomor WhatsApp, mapel utama, jabatan, dan bio disimpan sesudah `supabase/migrations/20270107000000_hadir_profil_lengkap.sql` dipasang. Sebelum itu, Hadir menyebut kolom yang belum tersimpan. Profil tidak bisa disimpan selama data lamanya belum termuat.
- **Ganti semua jadwal** menambah baris baru dulu, lalu menghapus yang lama. Bila jumlah keduanya lebih dari 100 baris, urutannya terbalik dan jadwal lama dikembalikan kalau gagal.
- **Jam pelajaran** disimpan tanpa " WIB" karena sekolah bisa memakai WITA atau WIT. Nilai lama yang memuat zona tetap terbaca.
- **Arsip data (JSON)** hanya untuk disimpan sendiri. Hadir tidak punya fitur memuatnya kembali.
- **Uji:** `npm run test:hadir`, `test:hadir:e2e` (termasuk `tests/e2e-hadir-formulir.mjs`), `test:jadwal`, `test:sql`.

## Daftar kelas untuk tautan murid (24 Desember 2026)

- **Absen hanya dibuat di Hadir.** Aplikasi lain tidak membuat atau mengubah presensi. Aplikasi lain hanya meminjam daftar nama dan mengirim nilai yang sudah disetujui guru.
- Alur yang sama di semua kegiatan murid: buat materi, centang kelas Hadir, buat tautan atau kode, murid memilih kelas dan nama, guru memeriksa, lalu nilai masuk ke kolom Hadir.
- Dipakai oleh Quiz Studio, Worksheet Studio, tautan tugas Game Studio, slide **Interaksi Kelas**, dan Main Bersama Ekspedisi Nusantara. Quiz Studio dan Worksheet Studio sudah punya jalurnya sendiri sejak sebelumnya dan tidak diubah; tiga yang lain memakai kode bersama di `web/src/lib/`: `PilihKelasHadir.tsx`, `sambungHadir.ts`, `daftarMurid.ts`, `PilihNama.tsx`, dan `KeHadir.tsx`. Pemeriksaan server ada di `worker/daftar.ts` (paling banyak 12 kelas, 60 murid per kelas, 400 nama).
- Nilai ditulis dari peramban guru langsung ke Supabase dengan RLS. Worker tidak memegang nilai Hadir.
- Tautan murid tanpa akun (`#main=` dan `#ekspedisi`) tidak menyentuh server, jadi murid tetap mengetik nama dan nilainya dikirim ke WhatsApp, email, atau Spreadsheet guru.

## Halaman yang sedang terbuka saat versi baru terbit

Aplikasi Android dan peramban bisa masih memegang halaman lama ketika web diperbarui. Berkas lama lalu tidak ada lagi di server, sehingga bagian yang belum termuat gagal tampil.

- `web/src/lib/versiBaru.ts` membandingkan berkas utama halaman yang terbuka dengan yang ada di server. Halaman dimuat ulang **hanya** bila tampilannya sudah gagal dan versinya memang berbeda, jadi isian yang masih tampil tidak terganggu dan tidak ada muat ulang berulang.
- Dipakai oleh `hadir/components/AppErrorBoundary.tsx`, `hadir/main.tsx`, dan `akun/Batas.tsx`. Tanpa polling: permintaan hanya dikirim saat ada kegagalan.
- Uji: `tests/e2e-versi-baru.mjs`.
