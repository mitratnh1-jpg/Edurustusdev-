# Jatah harian per alamat, teks kiriman, dan umur data

## Jatah harian per alamat

Dua layanan umum tidak meminta login: asisten PRO (`/api/bot`) dan formulir Kontak (termasuk laporan halaman dan permintaan hapus akun). Jatah hariannya dipakai bersama semua orang. Supaya satu jaringan tidak menghabiskannya, `jatahHarian` di `worker/util.ts` menghitung pemakaian per alamat.

| Layanan | Per alamat per hari | Bersama per hari |
| --- | --- | --- |
| Asisten PRO | 60 pertanyaan (`PER_ALAMAT` di `worker/bot.ts`) | `BOT_DAILY` |
| Kontak biasa | 15 pesan | 200 |
| Hapus akun dan laporan halaman | 15 pesan, dihitung terpisah | 400 |

- Hari dihitung dengan waktu UTC. Alamat IPv6 dihitung per jaringan (/64).
- Satu sekolah biasanya memakai satu alamat bersama. Naikkan angka di atas bila ada sekolah yang melapor sering ditolak.
- Kunci hitungan di tabel D1 `edu_kv` berbentuk `jatah:<jenis>:<hari>:<sidik>`. Alamat tidak disimpan. Sidiknya dicampur rahasia server (`NOTIFY_SECRET` atau `TURNSTILE_SECRET`). `eduCleanup` menghapus hitungan yang berumur lebih dari satu hari.
- Bila D1 gagal menghitung, permintaan tetap dilayani. Jatah bersama dan pembatas lain tetap bekerja.
- Beban: satu penulisan D1 kecil untuk setiap pertanyaan asisten atau pesan Kontak.

Asisten hanya menerima pertanyaan guru sebagai riwayat. Jawaban asisten yang dikirim balik oleh peramban diabaikan.

## Teks kiriman

`teks` dan `sebaris` di `worker/util.ts` membuang karakter pengendali, penanda arah tulisan, dan spasi tanpa lebar. `sebaris` juga menyatukan baris. Dipakai untuk nama murid, kelas, judul, label, profil Pustaka, dan nama peserta kelas langsung. Jawaban murid tetap boleh berbaris banyak. Isi yang bukan teks atau angka menjadi kosong.

## Umur data

`eduCleanup` berjalan harian lewat cron.

- `TABEL_PEMILIK` di `worker/edu.ts` memuat semua tabel D1 milik guru yang ikut aturan 120 hari setelah paket berakhir. Kelayakan tetap ditanyakan ke database cloud (`purge_check`), jadi pemilik akun gratis yang masih aktif tidak tersentuh.
- `TABEL_SELAMA_AKUN` memuat tabel Pustaka. Isinya disimpan selama akun ada dan dihapus saat guru menghapus karya atau akunnya.
- **Tabel baru yang punya kolom `uid` wajib masuk salah satu daftar itu.** `tests/retensi.mjs` membaca semua migrasi dan gagal bila ada yang tertinggal.
- Log aktivitas admin (`activity_logs`) disimpan dua tahun. Melihat halaman tidak dicatat, hanya perubahan. Editor hanya melihat aktivitasnya sendiri di dasbor.

## Salinan sementara di jaringan

`buang` di `worker/cache.ts` menghapus alamat tertentu dari simpanan sementara: artikel yang dihapus, serta karya Pustaka yang diubah, ditarik, atau diturunkan. Penghapusan langsung di semua lokasi memerlukan `CF_ZONE_ID` dan `CF_API_TOKEN`. Tanpa keduanya, lokasi lain bisa menampilkan salinan lama sampai masa simpannya habis. Berkas guru disimpan sementara paling lama satu jam.

## Alamat database di `_headers`

`web/public/_headers` mengizinkan sambungan hanya ke alamat database cloud milik proyek ini. Bila proyek database dipindah, ganti alamatnya di `_headers` bersama `web/public/tools/sadira/pro/config.js`. `tests/app-host.mjs` gagal bila keduanya berbeda.

## Token masuk

Token yang diperiksa di Worker harus diterbitkan proyek database cloud ini, ditujukan untuk `authenticated`, sudah berlaku, dan belum habis.

## Uji

`npm run test:cepat` (memuat `smoke`, `edu`, `retensi`, `token`, `library`, `app-host`).
