# Audit jalur Play Store (fase 0)

Catatan kondisi sistem sebelum aplikasi Android (TWA) dibangun. Dokumen ini tidak berisi rahasia; nilai kunci tetap di Worker Secret.

## Hak akses

- Satu sumber keputusan: fungsi database cloud `edu.entitlement()` (dibantu `edu.ent_base`, `edu.paid_students_cap`, `edu.student_quota_take`, `edu.students_used`). Tidak ada sistem hak akses kedua; mode app hanya mengubah tampilan.
- Worker memanggilnya lewat `entitlement()` di `worker/edu.ts` (RPC `server_edu`) dan menyimpan hasil di tabel D1 `edu_ent` selama 10 menit (`ENT_TTL`).
- Cache dihapus saat pembayaran dikonfirmasi, grant pilot, perubahan paket (`plan_update`), kursi sekolah diterima, dan pembersihan harian (lebih dari 1 hari).

## Kuota PRO Gratis (Hadir)

30 murid seumur akun, 1 kelas, 60 kiriman murid per bulan, 24 sesi, 10 jurnal, 30 catatan kas, 2 cadangan, 20 MB berkas.

## Endpoint publik

- Pengumpul hasil `/api/edu/q/:id` (start/submit) tanpa login, dibatasi `RATE_LIMITER_COLLECT` (600/menit per IP) dan `RATE_LIMITER_COLLECT_ALL` (3000/menit total).
- Endpoint lain dibatasi limiter publik, unggah, event, kontak, dan bot di `wrangler.jsonc`.

## Risiko dan penanganan

| Risiko | Penanganan |
|---|---|
| Pembayaran memakai RPC database cloud langsung dari peramban (`edu_checkout`, `edu_order_cancel`, `teacher_payment_create`, `teacher_payment_cancel`), jadi Worker tidak bisa memblokirnya di host app | Yang dijamin hanya **tidak ada antarmuka beli** di host app: tombol beli, keranjang, paket, harga, paket sekolah, SADIRA, dan donasi disembunyikan, dan `#paket`, `#keranjang`, `#checkout` dialihkan ke beranda. Hak akses tetap dihitung server. Diuji oleh `tests/app-no-purchase.mjs` (`npm run test:app:e2e`). Sejak migrasi `20270101000002_edu_tolak_beli_app.sql`, RPC pembelian juga menolak permintaan ber-Origin host app (`edu.assert_not_app_origin()`) |
| Halaman murid `/s/*` berisi HTML buatan guru yang boleh memuat skrip `https:` apa pun (iklan, analitik) | Di host app, `/s/*` dialihkan 301 ke `edu.rutusdev.com`, jadi di TWA terbuka di Custom Tab, bukan sebagai konten app. Diuji `tests/app-host.mjs` |
| Konten buatan guru (UGC) tanpa jalur lapor dan penurunan | Aturan konten di `/terms/#konten`, tautan **Laporkan halaman ini** di bilah atas setiap `/s/*` menuju `/lapor/`, dan aksi admin turunkan halaman. Diuji `tests/edu.mjs` dan `tests/smoke.mjs` |
| Aset statis (`/tools/*`, `/assets/*`) tidak melewati Worker, jadi tidak mendapat header noindex di host app | `robots.txt` host app menolak semua perayap (kecuali `assetlinks.json`); host app tidak ditautkan dari mana pun. HTML `/akun/` kini lewat Worker dan diberi noindex di host app |
| Penghapusan kursi sekolah tidak langsung menghapus cache `edu_ent` | Kedaluwarsa paling lama 10 menit; dicatat untuk perbaikan berikutnya |
| Login di host app butuh izin asal baru | Langkah manual di `docs/play-store.md` |
| Hapus akun lalu daftar ulang dengan email yang sama mereset kuota PRO Gratis seumur akun | Akun baru tetap melewati persetujuan admin (kecuali sch.id dan belajar.id) |
| Token lama ES256 tetap lolos verifikasi Worker sampai kedaluwarsa setelah akun dihapus | Hak akses akun yang tidak ada bernilai `none`, jadi tidak bisa menulis; cron membersihkan sisa |

## Tes tanpa jalur beli

`tests/app-no-purchase.mjs` (`npm run test:app:e2e`, butuh `npx playwright install chromium`) membangun `web/dist` (lewati dengan `APP_NO_BUILD=1` bila sudah dibangun), menyajikannya di localhost, lalu membuka `/akun/?app=1` di Chromium dengan sesi tiruan dan respons database cloud tiruan. Yang diperiksa:

- kontrol: tampilan web (`?app=0`) memang punya harga atau tombol beli, sehingga pemeriksaan tidak lulus kosong;
- mode app untuk akun PRO dan akun tanpa paket: tidak ada teks `Rp`, tombol beli/perpanjang/upgrade/keranjang/checkout/bayar, paket sekolah, SADIRA, donasi, atau tautan pembayaran, di beranda dan semua tab;
- `#paket`, `#keranjang`, `#checkout` dialihkan ke `#ruang`;
- `/api/edu/plans`, `/admin`, `/donasi` 403 di host app;
- pemberitahuan AI: isi wajib, X merah, X membatalkan, setuju menandai sekali, tidak muncul di mode web.

Tes ini menemukan tab Sekolah masih menawarkan PRO Sekolah 20 di mode app; kini tab itu hanya muncul bila akun punya sekolah atau keanggotaan sekolah.
