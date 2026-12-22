# Quiz Studio 2.0 — catatan implementasi

Implementasi dari *Rancangan Produk dan Rekomendasi Development Quiz Studio v2.0 (11 Des 2026)*.
Cakupan sekarang: **Basic Manual** dan **Connected (Google Apps Script)**. **Pro Cloud belum dibangun** (opsi dinonaktifkan di UI; lanjut pada development berikutnya: auth guru, tabel D1 kuis, API publish/submit, dashboard, email Queue). Rancangan Pro Cloud: `docs/RANCANGAN-EDU-PRO.md` (menunggu persetujuan).

## Berkas (`web/public/tools/quiz-studio/`)
| Berkas | Isi |
|---|---|
| `core.js` | Schema v2, migrasi v1, validasi, parser Markdown/CSV/DOCX/XLSX, penilaian, pembantu laporan |
| `engine.js` + `engine.css` | Mesin murid: identitas, timer berbasis deadline, Exam Guard, event log, laporan, pengiriman (WhatsApp/email/Bagikan/unduh/Connected) |
| `app.js` | Editor: Buat Manual, Import File, Markdown, Bank Soal (IndexedDB), pengaturan, publikasi, wizard Connected |
| `Code.gs` | Template Apps Script resmi (versi 2.0.0) |

Ekspor HTML mandiri menyisipkan `core.js` + `engine.js` + `engine.css` apa adanya. Ekspor lama (v1) tetap berfungsi karena berkas mandiri; kuis lama di `edu.quizstudio.v1` dimigrasikan ke v2 otomatis (data lama tidak dihapus).

## Layar awal: pilih jenis implementasi
Saat kuis masih kosong dan jenisnya belum dipilih, editor menampilkan tiga tombol: **1. Basic**, **2. Connected**, **3. Pro Cloud** (segera hadir, tidak bisa dipilih), lengkap dengan penjelasan singkat dan ringkasan mode online/offline. Pilihan disimpan per kuis (`edu.quizstudio.v2.modepick.<id>` di localStorage) dan mengisi `quiz.collect.mode`. Kuis yang sudah berisi soal langsung masuk editor. Tombol **Ganti jenis** di atas editor membuka layar ini lagi; pemilih di panel Terbitkan tetap berfungsi.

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

## Video soal (YouTube, TikTok, Instagram)
Listening: setiap soal dapat memuat `question.audio` = `{text, lang, show?}` (teks maksimal 1.500 huruf). `QS.audioInfo` menyaringnya. Suara dibacakan peramban murid lewat `web/public/tools/suara.js`, jadi tidak ada berkas audio, unggahan, atau request server.

- Markdown: `AUDIO: teks | Bahasa: en-GB` di bawah pertanyaan. CSV/Excel: kolom `audio` dengan isi yang sama.
- Teks disembunyikan dari layar murid, kecuali guru mencentang "Murid boleh membuka teks audio". Teks tampil bila peramban tidak punya suara, dan di pembahasan setelah kuis dikumpulkan. Teks tetap ada di berkas kuis.
- Suara berhenti saat pindah soal, dijeda, dikumpulkan, atau halaman tersembunyi.
- `QS.hash` memasukkan audio hanya bila ada, sehingga kuis lama tidak perlu didaftarkan ulang.
- Ekspor HTML menyisipkan `suara.js` hanya bila ada soal bersuara. LKPD memakai modul yang sama lewat blok `dengar`. Uji: `npm run test:listening`.

Setiap soal dapat memuat satu video (`question.video`). Yang disimpan hanya `{provider, id, kind?, start?, caption?}`; URL embed **selalu dibangun ulang** dari pola tetap di `core.js` (`QS.videoEmbed`) dan ID divalidasi ketat, sehingga berkas kuis/tautan tidak bisa menyuntikkan alamat lain ke iframe.

| Penyedia | Tautan yang diterima | Embed |
|---|---|---|
| YouTube | `watch?v=`, `youtu.be/`, `shorts/`, `embed/`, `live/` (+ `t=`/`start=`) | `youtube-nocookie.com/embed/ID` |
| TikTok | tautan lengkap `/@akun/video/<angka>` (tautan pendek `vm.`/`/t/` ditolak karena butuh pengalihan) | `tiktok.com/player/v1/ID` |
| Instagram | `/p/`, `/reel/`, `/tv/` publik | `instagram.com/<jenis>/<kode>/embed/` |

**Penguncian di dalam aplikasi**: iframe memakai `sandbox="allow-scripts allow-same-origin"` (tanpa `allow-popups`, `allow-top-navigation`, `allow-forms`, `allow-modals`), tanpa `allowfullscreen`, `allow="encrypted-media"` saja, `referrerpolicy=strict-origin-when-cross-origin`. Parameter pemutar mematikan layar penuh (`fs=0` / `fullscreen_button=0`). `_headers` untuk `/tools/quiz-studio/*` membatasi `frame-src` ke tiga host itu dan mematikan `picture-in-picture`. Tautan asli tidak dirender sebagai `<a>` di layar murid.

**Efisiensi**: video tampil sebagai kartu tanpa permintaan jaringan sampai murid menekan *Putar*; hanya satu iframe hidup dan dibuang saat pindah soal; tanpa thumbnail pihak ketiga; maksimum 30 soal berisi video per kuis.

**Exam Guard**: menekan pemutar memindahkan fokus ke iframe sehingga `window.blur` terpicu. Engine tidak mencatatnya sebagai pelanggaran bila fokus berada di pemutar video; selama fokus di sana, `document.hasFocus()` dipantau tiap 1,5 dtk sehingga pindah aplikasi tetap tercatat. Peristiwa baru: `video_opened`.

**Batas yang jujur**
- Murid tetap bisa menemukan ID video lewat kode sumber halaman/berkas (Basic maupun Connected). Penguncian mencegah keluar *dari layar kuis*, bukan menyembunyikan video dari murid yang sengaja mencari.
- Embed YouTube meminta header Referer: dari berkas HTML yang dibuka sebagai `file://`/`content://` pemutar gagal (galat 153). Engine menolak memutar di luar `http(s)` dan menampilkan pesan; gunakan tautan *Terbitkan tautan* atau unggah HTML ke hosting https.
- Video pribadi, dibatasi usia, atau embed-nya dimatikan pemilik tidak akan tampil. Instagram hanya untuk konten publik dan kadang meminta login. Penyedia melihat IP murid setelah *Putar* ditekan.
- **Belum diuji** terhadap YouTube/TikTok/Instagram sungguhan, perangkat iOS/Android, atau dalam mode layar penuh Exam Guard; lakukan uji pilot.

## Tata letak responsif (mobile first)
`engine.css` (murid) dan `tools.css` + `local.css` (editor) ditulis mobile-first: dasar untuk ponsel, `min-width:640px` untuk tablet, `min-width:1000px` untuk PC (editor dua kolom pada 960px). Pada ponsel tombol Sebelumnya/Berikutnya menempel di bawah layar (`position:sticky`, memperhatikan `safe-area-inset`), navigasi soal berupa baris yang bisa digeser, target sentuh minimal 44 px, dan input 16 px agar iOS tidak memperbesar layar. Pada PC, navigasi soal berpindah ke kolom kanan yang menempel.

## Panduan & aturan di layar awal murid
Sebelum form nama, `engine.js` (`guide()`) menampilkan dua kartu: **Panduan mengerjakan** (5 langkah singkat) dan **Aturan kuis**. Aturan dibuat dari pengaturan kuis yang sedang berlaku, jadi tidak pernah salah: waktu, batas percobaan, soal diacak, simpan otomatis/Lanjutkan, kebutuhan internet (Connected dan video), serta blok kuning **Pengawasan browser** (tingkat Santai/Standar/Ketat, jeda 30 dtk atau kumpul otomatis pada ambang, salin-tempel, klik kanan). Kartu tidak tampil pada layar "Lanjutkan" dan "Lihat hasil". Di PC/tablet (>=720px) kedua kartu berdampingan; di ponsel bertumpuk dan halaman bisa digulir.

## Gulir dan layar penuh
Exam Guard meminta layar penuh pada pembungkus `.qs-shell` (berisi layar kuis + footer), bukan pada layar kuis itu sendiri. Pembungkus memakai `overflow-y:auto` saat `:fullscreen`, sehingga soal panjang tetap bisa digulir; sebelumnya elemen layar penuh memotong isi yang melebihi tinggi layar. Pindah soal otomatis kembali ke awal soal, dan nomor soal aktif digeser ke tengah pada baris navigasi (posisi gulir navigasi tidak lagi kembali ke awal setiap menjawab). Timer kini berada di kolom sendiri pada tablet/PC (sebelumnya menimpa teks progres).
Catatan uji: layar penuh sungguhan tidak dapat dijalankan di peramban tanpa jendela; perilaku gulir diuji dengan meniru deklarasi `:fullscreen` bawaan peramban. Cek manual di Chrome Android dan Safari iPad sebelum dipakai ujian.
