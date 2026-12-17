# Audit jalur Play Store (fase 0)

Catatan kondisi sistem sebelum aplikasi Android (TWA) dibangun. Dokumen ini tidak berisi rahasia; nilai kunci tetap di Worker Secret.

## Hak akses

- Satu sumber keputusan: fungsi database cloud `edu.entitlement()` (dibantu `edu.ent_base`, `edu.paid_students_cap`, `edu.student_quota_take`, `edu.students_used`). Tidak ada sistem hak akses kedua; mode app hanya mengubah tampilan.
- Worker memanggilnya lewat `entitlement()` di `worker/edu.ts` (RPC `server_edu`) dan menyimpan hasil di tabel D1 `edu_ent` selama 10 menit (`ENT_TTL`).
- Cache dihapus saat pembayaran dikonfirmasi, grant pilot, perubahan paket (`plan_update`), kursi sekolah diterima, dan pembersihan harian (lebih dari 1 hari).

## Kuota PRO Gratis (Hadir)

30 murid seumur akun, 1 kelas, 60 kiriman murid per bulan, 20 sesi, 10 jurnal, 30 catatan kas, 2 cadangan, 20 MB berkas.

## Endpoint publik

- Pengumpul hasil `/api/edu/q/:id` (start/submit) tanpa login, dibatasi `RATE_LIMITER_COLLECT` (600/menit per IP) dan `RATE_LIMITER_COLLECT_ALL` (3000/menit total).
- Endpoint lain dibatasi limiter publik, unggah, event, kontak, dan bot di `wrangler.jsonc`.

## Risiko dan penanganan

| Risiko | Penanganan |
|---|---|
| Pembayaran memakai RPC database cloud langsung dari peramban, jadi Worker tidak bisa memblokirnya di host app | Di mode app semua tombol beli, keranjang, paket, dan harga disembunyikan; hak akses tetap dihitung server |
| Aset statis (`/akun/`, `/tools/*`, `/assets/*`) tidak melewati Worker, jadi tidak mendapat header noindex di host app | `robots.txt` host app menolak semua perayap; host app tidak ditautkan dari mana pun |
| Penghapusan kursi sekolah tidak langsung menghapus cache `edu_ent` | Kedaluwarsa paling lama 10 menit; dicatat untuk perbaikan berikutnya |
| Login di host app butuh izin asal baru | Langkah manual di `docs/play-store.md` |
| Hapus akun lalu daftar ulang dengan email yang sama mereset kuota PRO Gratis seumur akun | Akun baru tetap melewati persetujuan admin (kecuali sch.id) |
| Token lama ES256 tetap lolos verifikasi Worker sampai kedaluwarsa setelah akun dihapus | Hak akses akun yang tidak ada bernilai `none`, jadi tidak bisa menulis; cron membersihkan sisa |
