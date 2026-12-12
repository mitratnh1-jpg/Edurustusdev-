# Quiz Studio 2.0 — catatan implementasi

Implementasi dari *Rancangan Produk dan Rekomendasi Development Quiz Studio v2.0 (11 Des 2026)*.
Cakupan sekarang: **Basic Manual** dan **Connected (Google Apps Script)**. **Pro Cloud belum dibangun** (opsi dinonaktifkan di UI; lanjut pada development berikutnya: auth guru, tabel D1 kuis, API publish/submit, dashboard, email Queue).

## Berkas (`web/public/tools/quiz-studio/`)
| Berkas | Isi |
|---|---|
| `core.js` | Schema v2, migrasi v1, validasi, parser Markdown/CSV/DOCX/XLSX, penilaian, pembantu laporan |
| `engine.js` + `engine.css` | Mesin murid: identitas, timer berbasis deadline, Exam Guard, event log, laporan, pengiriman (WhatsApp/email/Bagikan/unduh/Connected) |
| `app.js` | Editor: Buat Manual, Import File, Markdown, Bank Soal (IndexedDB), pengaturan, publikasi, wizard Connected |
| `Code.gs` | Template Apps Script resmi (versi 2.0.0) |

Ekspor HTML mandiri menyisipkan `core.js` + `engine.js` + `engine.css` apa adanya. Ekspor lama (v1) tetap berfungsi karena berkas mandiri; kuis lama di `edu.quizstudio.v1` dimigrasikan ke v2 otomatis (data lama tidak dihapus).

## Keputusan & batas yang perlu diketahui
- **CSP**: `web/public/_headers` ditambah `script.google.com` dan `script.googleusercontent.com` pada `connect-src` agar "Uji koneksi" dari editor berjalan. Kuis yang diunduh dibuka di luar situs sehingga tidak terkena CSP.
- **Basic**: nilai dihitung di peramban, kunci ada di berkas. Tidak ada panggilan ke Worker/D1/R2 selama pengerjaan.
- **Connected**: berkas murid tanpa `answer_key`/pembahasan; kunci didaftarkan ke sheet `QuizConfig` lewat token admin. Apps Script menerbitkan token pengerjaan (hash disimpan), menilai ulang, menolak submit ganda/kedaluwarsa, membatasi ukuran payload/event/laju, menetralkan injeksi rumus Sheet, memakai `LockService`, serta punya kill switch (`disableEndpoint`) dan rotasi token admin. Murid perlu internet saat **mulai** dan **kumpul**.
- **Exam Guard**: hanya pencatatan/peringatan (visibility, blur, fullscreen, navigasi, salin/tempel/klik kanan opsional). Mode Santai/Standar/Ketat; Ketat dapat memberi jeda 30 dtk atau kumpul otomatis. "Ujian terkelola" (kiosk) di luar lingkup browser.
- **Progres murid** disimpan di `localStorage` (bukan IndexedDB) karena tulis sinkron lebih andal saat tab ditutup; editor memakai IndexedDB (fallback localStorage).
- **PDF**: belum didukung (butuh pustaka ekstraksi/OCR). Pesan di UI mengarahkan ke tab Markdown/DOCX. DOCX/XLSX dibaca tanpa pustaka (ZIP + `DecompressionStream`); tabel/gambar DOCX tidak diimpor.
- Soal hasil impor yang kuncinya ambigu ditandai "perlu ditinjau" dan **memblokir** ekspor/pratinjau sampai ditinjau guru.

## Pengujian
- `npm run test:quiz` — parser, migrasi, impor DOCX/XLSX, dan seluruh alur Apps Script (start, submit, idempoten, token salah/kedaluwarsa, payload besar, injeksi rumus, rate limit, kill switch, rotasi token).
- `tests/e2e-quiz-studio.mjs` — Chromium nyata: editor → Markdown → ekspor Basic/Connected → pengerjaan → laporan; Exam Guard ketat; timer habis.
- **Belum diuji**: Apps Script sungguhan di akun Google (hanya layanan tiruan), perangkat iOS/Android nyata, kuota Google. Lakukan uji pilot satu kelas sebelum dipakai untuk penilaian.

## Gambar soal
Unggah lokal (maks. 200 KB setelah kompresi, total 10 MB), Google Drive, atau URL HTTPS. Gambar lokal disimpan sebagai data URL di dalam kuis (IndexedDB) dan ikut ke HTML mandiri.
Kuis bergambar lokal biasanya melebihi batas tautan, jadi bagikan sebagai HTML. Host gambar eksternal dapat melihat alamat IP murid.

## Local Publish (tautan tanpa cloud)
Tersedia pada jalur Basic. Paket kuis dikompresi ke `#/q/<payload>` (maks. 12.000 karakter, 100 soal); lebih besar gunakan HTML mandiri.
Keterbatasan: kunci jawaban dapat diekstrak, tautan tidak bisa dicabut, checksum hanya mendeteksi kerusakan (bukan tanda tangan).
Arsip publikasi ada di IndexedDB; cadangkan secara berkala.
