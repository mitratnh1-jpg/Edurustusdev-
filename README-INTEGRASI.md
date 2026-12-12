# Worksheet Studio: paket integrasi Rutusdev Edu

Ekstrak zip ini **di akar repo** (folder yang berisi `web/`, `worker/`, `migrations/`). Struktur sudah mengikuti repo.

## Isi

| Berkas | Fungsi |
|---|---|
| `web/public/tools/worksheet-studio/index.html` | Halaman alat (tanpa skrip/gaya inline, sesuai CSP situs) |
| `…/engine.js`, `engine.css` | Mesin murid: aktivitas, penilaian, laporan, pengiriman. Juga disalin ke berkas HTML mandiri saat guru mengekspor |
| `…/app.js`, `app.css` | Studio guru: editor blok, template, pembuat prompt AI, kirim, QR, rekap |
| `…/qr.js` | Pembuat QR (salinan dari Quiz Studio, MIT) |
| `…/sw.js`, `manifest.webmanifest` | PWA: alat bisa dibuka tanpa internet dan dipasang di layar utama |
| `…/Code.gs` | Google Apps Script milik guru untuk pengumpulan ke Spreadsheet |
| `web/public/_headers` | **Sudah ditambah** aturan `/tools/worksheet-studio/*` (CSP, Permissions-Policy, no-cache untuk `sw.js`) |
| `migrations/0014_worksheet_studio_tersedia.sql` | Mengubah Worksheet Studio dari "segera hadir" menjadi tersedia |

## Langkah

1. Ekstrak di akar repo. Bila `web/public/_headers` Anda sudah berubah sejak zip proyek diunggah, jangan timpa: salin hanya blok `# Worksheet Studio …` di bagian bawah.
2. Terapkan migrasi: `wrangler d1 migrations apply <nama-db> --remote` (lokal: `--local`).
3. Build dan deploy seperti biasa. Alat tersedia di `/tools/worksheet-studio/`, kartu aplikasi mengarah ke sana setelah migrasi.
4. Uji cepat: buka alat, pilih template SMK, tab Kirim, unduh HTML mandiri, buka berkasnya, kerjakan, selesai.

## Pengumpulan ke Google Spreadsheet (opsional, dilakukan guru)

Buat Spreadsheet > Ekstensi > Apps Script > tempel `Code.gs` > Terapkan > Aplikasi web (Jalankan sebagai: Saya, Akses: Siapa saja) > salin URL `/exec` ke kolom "Google Spreadsheet" di tab Kirim. `connect-src` situs sudah mengizinkan `script.google.com`. Foto dan gambar tidak ikut lewat jalur ini (batas ukuran); murid mengirim berkas JSON bila diminta.

## Catatan

- **Pratinjau QR** memakai tautan lembar yang guru unggah sendiri ke hosting statis. Aplikasi tidak menyimpan lembar di server.
- Ekspor HTML mengambil `engine.js` dan `engine.css` dari situs, jadi tombol ekspor perlu alat dibuka lewat `https://` (bukan `file://`). Cache PWA membuatnya tetap jalan offline setelah kunjungan pertama.
- Jika Anda mengubah isi berkas alat, naikkan `V` di `sw.js` agar cache pengguna diperbarui.
- Kunci jawaban ikut berada di berkas murid. Jangan dipakai untuk asesmen berisiko tinggi.
