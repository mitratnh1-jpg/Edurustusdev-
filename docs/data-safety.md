# Matriks Data safety (Play Console)

Bahan untuk mengisi formulir Data safety aplikasi Android **Hadir Guru** (`com.rutusdev.edu.hadir`, TWA ke `app.edu.rutusdev.com`). Disusun dari audit kode pada 18 Desember 2026, bukan dari ingatan. Perbarui bila skema atau alur data berubah.

Halaman "Pengumpulan dan keamanan data":

- Mengumpulkan atau membagikan data: **Ya**. Dienkripsi saat pengiriman: **Ya**.
- Metode pembuatan akun: **Nama pengguna dan sandi** (email dan kata sandi) serta **OAuth** (tombol Google).
- URL penghapusan akun: `https://edu.rutusdev.com/hapus-akun/`. Meminta data dihapus: **Ya**, dengan URL yang sama (bagian "Menghapus sebagian data").
- Jenis data yang dicentang, semuanya **dikumpulkan**, tidak dibagikan, dan tidak diproses sementara:

| Jenis data di formulir | Wajib/opsional | Tujuan |
| --- | --- | --- |
| Nama; ID pengguna | Wajib | Fungsi aplikasi, pengelolaan akun |
| Alamat email | Wajib | Fungsi aplikasi, pengelolaan akun, keamanan |
| Diagnostik (log server) | Wajib | Fungsi aplikasi, keamanan |
| Histori pembelian | Opsional | Fungsi aplikasi, pengelolaan akun, keamanan |
| Nomor telepon; info pribadi lain; info keuangan lainnya (kas kelas); pesan dalam aplikasi lainnya (Kontak, laporan); foto; file audio lainnya (MP3 di Berkas); file dan dokumen; konten buatan pengguna lainnya; tindakan lainnya (presensi, nilai) | Opsional | Fungsi aplikasi |

Keterangan "Sakit" di presensi tidak dihitung sebagai info kesehatan karena bukan rekam medis atau gejala. Tinjau lagi bila nanti ada kolom kesehatan.

Formulir ini tidak wajib selama aplikasi hanya ada di uji internal, dan wajib sebelum uji tertutup.

Jawaban umum untuk formulir:

- Aplikasi **mengumpulkan** data. Jangan isi "tidak mengumpulkan data".
- Data **tidak dibagikan** ke pihak ketiga dalam arti Play (tidak dijual, tidak untuk iklan). Supabase, Cloudflare, dan Google bertindak sebagai pemroses layanan (*service provider*), yang menurut definisi Play bukan "berbagi".
- Semua data **dienkripsi saat transit** (HTTPS; HSTS dari `worker/security.ts`).
- Pengguna **bisa meminta penghapusan**: menu Hapus akun di aplikasi, `https://edu.rutusdev.com/akun/#hapus-akun`, dan formulir publik `https://edu.rutusdev.com/hapus-akun/`.
- Pengingat mengajar menyimpan salinan jadwal (hari, jam mulai, kelas, mapel, ruang) hanya di HP. Salinan itu tidak dikirim ke server mana pun dan tidak ikut cadangan Google, jadi tidak termasuk "dikumpulkan". Jawaban formulir tidak berubah.
- Cadangan database mingguan (D1 dan database cloud) terenkripsi, disimpan di bucket privat Cloudflare, dan terhapus otomatis setelah 90 hari. Data yang dihapus guru masih bisa berada di salinan ini paling lama 90 hari; hal ini tertulis di `/privacy/` dan `/hapus-akun/`.
- Presensi dan nilai yang belum terkirim disimpan sementara di perangkat (kode murid, status, keterangan, nilai) dan terhapus setelah tersimpan di server.
- Tidak ada SDK iklan atau analitik di paket Android. Tidak ada iklan di host app.
- Game Studio tidak tersedia di aplikasi Android: kartunya disembunyikan, `canOpen` di `web/src/akun/lib.ts` menolak `game-studio` saat `isApp()`, Library Template di app tidak menampilkan kartu game, dan `/tools/game-studio/` di host app langsung dialihkan ke `/akun/#ruang` oleh `web/src/game-studio/main.tsx` (berkas statis tetap tersaji karena `/tools/*` tidak lewat Worker). Jadi datanya tidak masuk matriks ini. Rincian data Game Studio di web ada di `docs/GAME-STUDIO.md` dan halaman `/privacy/`.

## Pemroses

| Kode | Pemroses | Peran | Sumber di repo |
| --- | --- | --- | --- |
| SB | Supabase | Autentikasi, database cloud (Hadir, paket, tagihan, SADIRA PRO) | `supabase/migrations/`, `web/src/akun/lib.ts` |
| CF | Cloudflare | Workers (server), D1, R2, Workers AI, Turnstile, Web Analytics | `worker/`, `wrangler.jsonc` |
| GO | Google | Sign-In (opsional); Apps Script milik guru (Quiz Studio Connected) | `web/src/akun/Login.tsx`, `web/public/tools/quiz-studio/` |

## Matriks

| Jenis data | Kategori Play | Contoh kolom | Tujuan | Disimpan di | Wajib/opsional | Dibagikan | Transit terenkripsi | Bisa dihapus | Retensi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Email guru | Info pribadi: Email | `auth.users.email`, `profiles.email` | Akun, masuk, komunikasi tagihan | SB | Wajib | Tidak | Ya | Ya, hapus akun | Selama akun ada |
| Sidik email terverifikasi | Info pribadi: Email (sidik SHA-256) | `edu.email_pemilik` | Pencegahan penipuan: satu email satu akun | SB | Wajib | Tidak | Ya | Ya, ikut akun | Selama akun ada |
| Sidik email akun yang diblokir karena indikasi kecurangan | Info pribadi: Email (sidik SHA-256 dan petunjuk tersamar) | `edu.email_blokir` | Pencegahan penipuan, keamanan | SB | Hanya bila admin memblokir | Tidak | Ya | Dihapus saat blokir dibuka | Sampai blokir dibuka, termasuk setelah akun dihapus |
| Nama guru, NIP, foto profil | Info pribadi: Nama, ID pengguna lain | `profiles.nama_lengkap`, `nip`, `avatar_url` | Fungsi aplikasi (kop cetak, jurnal) | SB | Opsional | Tidak | Ya | Ya | Selama akun ada |
| NUPTK, nomor WhatsApp, mata pelajaran, jabatan, dan bio guru | Info pribadi: ID pengguna lain, Telepon, lainnya | `profiles.nuptk`, `phone`, `mapel_utama`, `jabatan`, `bio` | Fungsi aplikasi (profil guru) | SB | Opsional | Tidak | Ya | Ya, kosongkan kolomnya atau hapus akun | Selama akun ada |
| Tanggal dan nama aplikasi saat guru menyimpan pekerjaan, tanggal kegiatan terakhir | Aktivitas aplikasi: interaksi | `edu.aktivitas_hari`, `edu.aktivitas` (`docs/KEAKTIFAN.md`) | Analitik, pengelolaan akun | SB | Otomatis | Tidak | Ya | Ya, ikut akun | Harian 40 hari; tanggal terakhir selama akun ada |
| Tanggal email ajakan dan pilihan menolak email | Info pribadi: lainnya | `edu.email_ajakan` | Komunikasi developer | SB | Bisa ditolak | Tidak | Ya | Ya, ikut akun | Selama akun ada |
| Nama sekolah tempat mengajar (email selain sch.id dan belajar.id) | Info pribadi: lainnya | `edu.asal_sekolah` | Pengelolaan akun, pencegahan penipuan | SB | Wajib untuk PRO Gratis | Tidak | Ya | Ya, ikut akun | Selama akun ada |
| Nama sekolah | Info pribadi: lainnya | `profiles.nama_sekolah`, `edu.schools` | Fungsi aplikasi, paket sekolah | SB | Opsional | Tidak | Ya | Ya | Selama akun ada |
| Data murid (nama, NISN, nomor absen, jenis kelamin, kontak orang tua, catatan) | Info pribadi: Nama, Telepon, lainnya | `public.students` | Fungsi aplikasi (daftar kelas) | SB | Diisi guru | Tidak | Ya | Ya, hapus murid/kelas atau hapus akun | Selama akun ada |
| Presensi | Aktivitas aplikasi: lainnya | `attendance_sessions`, `attendance_records` | Fungsi aplikasi | SB | Diisi guru | Tidak | Ya | Ya | Selama akun ada |
| Nilai | Aktivitas aplikasi: lainnya | `grades`, D1 `edu_grade_links` | Fungsi aplikasi | SB, CF (D1) | Diisi guru | Tidak | Ya | Ya | Selama akun ada |
| Jurnal mengajar | Aktivitas aplikasi: lainnya | `journals` | Fungsi aplikasi | SB | Diisi guru | Tidak | Ya | Ya | Selama akun ada |
| Jadwal mengajar (hari, jam, kelas, mapel, ruang) | Aktivitas aplikasi: lainnya | `teaching_schedules`; salinan sementara di `sessionStorage` peramban (`edu.jadwal.saran`, 10 menit) | Fungsi aplikasi | SB | Diisi guru | Tidak | Ya | Ya | Selama akun ada |
| Kas kelas | Info keuangan: lainnya | `finances` | Fungsi aplikasi | SB | Diisi guru | Tidak | Ya | Ya | Selama akun ada |
| Jawaban murid (nama, kelas, nomor absen, jawaban) | Info pribadi: Nama; Aktivitas aplikasi | D1 `edu_attempts` | Penilaian otomatis | CF (D1) | Diisi murid lewat tautan guru | Tidak | Ya | Ya | 180 hari (`ATTEMPT_RETENTION_DAYS`, cron `eduCleanup`) |
| Draf jawaban murid yang belum dikirim | Tidak dikumpulkan | IndexedDB `rutu-murid` di peramban murid (halaman `/s/ID`) | Melanjutkan pekerjaan setelah halaman termuat ulang | Tidak ada | Diisi murid lewat tautan guru | Tidak | Tidak keluar dari perangkat | Ya | 30 hari, dihapus saat halaman dibuka lagi |
| Cadangan cloud dokumen | File dan dokumen | D1 `edu_docs` | Cadangan atas permintaan guru | CF (D1) | Opsional | Tidak | Ya | Ya | Dihapus 120 hari setelah paket berakhir |
| Berkas unggahan, halaman dibagikan | Foto dan video; File audio; File dan dokumen | R2 `edu/…`, D1 `edu_files`, `edu_pages` | Fungsi aplikasi | CF (R2, D1) | Opsional | Tidak | Ya | Ya | Dihapus 120 hari setelah paket berakhir |
| Tagihan (paket, nominal, nama pengirim, tanggal transfer, status) | Info keuangan: riwayat pembelian | `edu.orders`, `edu.subscriptions` | Pengelolaan akun, verifikasi pembayaran | SB | Hanya bila membeli (di web) | Tidak | Ya | Ya, ikut hapus akun | Selama akun ada |
| Langganan Google Play (sidik SHA-256 token pembelian, produk, base plan, status, perpanjangan otomatis, masa aktif, nomor pesanan Google, tanda pembelian uji) | Info keuangan: riwayat pembelian | `edu.play_purchases`, `edu.play_intents` (niat beli: akun, produk, waktu dibuat dan dipakai, sidik token), `edu.subscriptions` (`source = google_play`) | Pengelolaan akun, verifikasi pembayaran | SB, Google Play (pemroses pembayaran) | Hanya bila berlangganan di aplikasi Android | Tidak | Ya | Ya, ikut hapus akun (langganan Google Play dibatalkan pengguna di Google Play) | Selama akun ada |
| Pertanyaan ke Asisten | Pesan: lainnya | tidak disimpan; cache jawaban 24 jam | Fungsi aplikasi (AI) | CF (Workers AI, cache) | Opsional, hanya di situs web | Tidak | Ya | Tidak disimpan | Cache 24 jam |
| Statistik kunjungan dan peristiwa agregat (tanggal, halaman, domain asal, perkiraan negara/provinsi/kota) | Hanya situs web, **tidak dikumpulkan di aplikasi Android** | D1 `visit_counts`, `event_counts` | Analitik situs web | CF (D1) | Otomatis, tanpa identitas | Tidak | Ya | Tidak terkait akun | 400 hari |
| Alamat IP jaringan yang berkali-kali ditolak, negara, alamat halaman tersamar, jumlah, waktu | Diagnostik (log server) | D1 `keamanan_ip` (`docs/KEAMANAN-PANTAU.md`) | Keamanan, pencegahan penyalahgunaan | CF (D1) | Hanya bila melewati ambang curiga | Tidak | Ya | Tidak terkait akun | 30 hari |
| Diagnostik (log Worker) | Info aplikasi dan performa: diagnostik | Log Cloudflare Workers, tanpa isi permintaan | Diagnostik | CF | Otomatis | Tidak | Ya | Tidak terkait akun | Sesuai retensi log Cloudflare |
| Hitungan harian asisten dan formulir Kontak | Tidak dikumpulkan sebagai data pengguna: sidik berkunci dari alamat jaringan, alamatnya tidak disimpan | D1 `edu_kv` (`jatah:*`) | Keamanan, pencegahan penyalahgunaan | CF (D1) | Otomatis | Tidak | Ya | Tidak terkait akun | Paling lama dua hari |
| Kunci acak perangkat murid pada kiriman | ID lain (acak, dibuat per tautan, bukan ID perangkat) | D1 `edu_attempts.token_hash` (sidik) | Menandai kiriman ganda dan nama yang sama | CF (D1) | Otomatis | Tidak | Ya | Ya, bersama kiriman | 180 hari |
| Token Turnstile | Info aplikasi: lainnya | tidak disimpan | Keamanan, anti-bot | CF | Wajib di formulir dan masuk | Tidak | Ya | Tidak disimpan | Tidak disimpan |
| Pesan kontak, permintaan hapus akun, dan laporan konten (alamat halaman `/s/` dan alasan) | Info pribadi: Nama, Email; Pesan | D1 `contact_messages` | Dukungan | CF (D1) | Opsional, di situs web | Tidak | Ya | Ya, atas permintaan | 365 hari |
| Antrean SADIRA PRO (nomor, status, isian minimal orang tua) | Info pribadi: Nama | `sadira.queue_tickets` | Fungsi aplikasi | SB | Tidak ada di app Android | Tidak | Ya | Ya | Sesuai retensi admin (`admin_purge_old_data`) |

## Catatan audit

- Hapus akun: `deleteAccount` di `worker/edu.ts` menghapus data D1/R2 lebih dulu (`purgeUser`), baru pengguna auth. Tabel database cloud memakai `on delete cascade` ke `auth.users`, sehingga data Hadir, tagihan, dan SADIRA PRO ikut terhapus. `{ ok: true }` hanya dikirim setelah keduanya selesai.
- Data di localStorage peramban tidak dikirim ke server dan tidak termasuk "dikumpulkan" menurut Play, tetapi disebutkan di kebijakan privasi.
- Google Apps Script jalur Connected dipasang dan dimiliki guru; data tidak melewati server Rutusdev Edu.
- Web Analytics Cloudflare dan AdSense hanya di situs web publik, tidak di host app. Di host app, `/visit.js` dan skrip Web Analytics dibuang dari `/akun/`, CSP `/akun/` tidak mengizinkan `cloudflareinsights.com`, klien tidak mengirim kunjungan atau peristiwa, dan `/api/public/visit` serta `/api/public/event` menjawab 204 tanpa mencatat. Jadi untuk aplikasi Android, jawaban Data safety untuk analitik adalah **tidak dikumpulkan**.
- Berkas unggahan guru (`/media/edu/*`) dapat dibuka siapa pun yang memegang tautan acaknya; UI Berkas meminta guru tidak mengunggah data pribadi murid. Data kelas (murid, presensi, nilai) hanya di database cloud dengan RLS, tidak di R2.
- Bila guru memilih kelas Hadir saat membuat tautan kuis atau lembar kerja, nama dan nomor absen murid kelas itu ikut di halaman `/s/ID` (tanpa indeks mesin pencari, terbuka untuk pemegang tautan). Bawaannya tidak ada kelas yang dipilih, dan murid mengetik namanya sendiri.
- Tautan tugas game, slide Interaksi Kelas, dan Main Bersama Ekspedisi Nusantara memakai cara yang sama: nama dan nomor absen kelas yang dicentang guru bisa dibaca pemegang tautan atau kode selama tautan atau ruang aktif. Nama tidak ikut di alamat tautan.
- Tautan publik wali murid sudah dihapus (migrasi `20270101000004_hadir_tanpa_tautan_publik.sql`). Tabel `public_shares` dan fungsi `get_public_share` tidak ada lagi, jadi tidak ada data murid yang bisa dibuka tanpa akun guru. Jangan menyebut berbagi data ke wali murid di formulir Data safety. Satu-satunya jalur ke wali murid adalah rekap WhatsApp yang dikirim guru sendiri dari ponselnya.
