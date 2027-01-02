# Keaktifan guru dan email ajakan

Letak: admin, Edu PRO, Pengguna, **Keaktifan dan email ajakan**. Hanya peran admin. Kode: `worker/keaktifan.ts`, `web/src/admin/EduKeaktifan.tsx`, migrasi `supabase/migrations/20270116000000_edu_keaktifan.sql`.

## Kelompok

| Kelompok | Syarat |
| --- | --- |
| Sering aktif | Kegiatan di 4 hari berbeda atau lebih dalam 30 hari (WIB) |
| Sesekali | Kegiatan di 1 sampai 3 hari dalam 30 hari |
| Mulai pasif | Pernah berkegiatan, tetapi tidak dalam 30 hari |
| Belum mulai | Daftar lebih dari 7 hari, belum ada kegiatan |
| Baru daftar | Daftar dalam 7 hari terakhir, belum ada kegiatan |

Akun yang belum konfirmasi email atau ditangguhkan tidak ikut.

## Yang dihitung

- Database cloud: kelas, murid, presensi, nilai, jurnal, kas, dan jadwal di Hadir; sesi SADIRA PRO.
- D1: cadangan studio, halaman murid, berkas, pengumpul hasil, game, tugas game, ruang Main Bersama, kelas langsung, dan karya Pustaka Guru.
- Yang dikirim ke database cloud hanya akun, tanggal, dan nama aplikasi. Isi dokumen dan nama murid tidak dibaca.
- Dokumen yang disimpan berkali-kali hanya punya tanggal simpan terakhir. Karena hitungan berjalan tiap malam, hari sebelumnya tetap tercatat. Pada hitungan pertama, hari-hari lama bisa kurang dari yang sebenarnya.
- Tidak terbaca: versi Free tanpa akun, guru yang hanya melihat-lihat, dan data yang sudah dihapus sebelum hitungan pertama.

## Jadwal dan simpanan

Cron harian pukul 02.00 WIB, atau tombol **Hitung sekarang**. Penanda ada di D1 `edu_kv` kunci `keaktifan`; bila gagal, penanda tidak maju dan hitungan diulang. Rincian harian (`edu.aktivitas_hari`) dihapus setelah 40 hari.

## Email ajakan

- Ada dua tombol: **Buka Gmail** (di peramban) dan **Buka aplikasi email** (cocok di Android). Keduanya menaruh alamat di BCC. Paling banyak 50 alamat sekali buka. Server tidak mengirim email.
- Guru ditandai saat tombol ditekan, belum tentu email benar-benar terkirim. Ada tombol untuk membatalkan tanda.
- Guru yang sudah ditandai tidak masuk daftar lagi selama 30 hari. Yang membalas BERHENTI ditandai admin lewat **Jangan dikirimi**. Pendaftar yang ditolak admin tidak ikut.
- Penandaan tercatat di audit.

## Langkah manual (wajib)

Jalankan isi `supabase/migrations/20270116000000_edu_keaktifan.sql` di SQL Editor database cloud. Aman diulang.

## Cara mengembalikan

Kembalikan kode Worker lebih dulu, lalu:

```sql
drop function if exists public.server_edu_keaktifan(text, text, jsonb);
drop function if exists edu.keaktifan();
drop function if exists edu.hari_wib(timestamptz);
drop table if exists edu.email_ajakan, edu.aktivitas_jalan, edu.aktivitas, edu.aktivitas_hari;
```

Uji: `supabase/tests/edu_keaktifan.sql`, `tests/keaktifan.mjs`, `tests/e2e-paket-aturan.mjs`.
