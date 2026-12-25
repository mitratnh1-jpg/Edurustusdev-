# Interaksi Kelas

Fitur untuk slide presentasi, tersedia di Learning Media Studio dan Lesson Planner. Ada tiga jenis slide:

- **Jajak Pendapat**: polling dengan pilihan ganda tunggal atau banyak, benar/salah, setuju/tidak, skala, atau "paham?". Kunci jawaban boleh ada, boleh tidak.
- **Jawaban Terbuka**: open-ended. Tiap murid mengirim paling banyak 2 jawaban, masing-masing maksimal 280 karakter.
- **Curah Pendapat**: brainstorming. Tiap murid mengirim paling banyak 5 ide, dan ide-ide itu tampil sebagai awan kata.

Istilah teknis (Durable Object, WebSocket) hanya dipakai di dokumen ini. Teks yang dilihat guru dan murid memakai bahasa sehari-hari: "Interaksi Kelas", "Slide biasa", "Tanpa interaksi", dan "Murid hanya melihat".

## Cara guru memakai

1. Tulis baris slide, atau tekan **+ Jajak Pendapat / + Jawaban Terbuka / + Curah Pendapat**. Tombolnya ada di **Bagikan → Interaksi Kelas** (khusus PRO) dan di "Sisipkan elemen" pada kartu slide (semua paket).

   ```
   [Jajak] Apakah tumbuhan butuh cahaya? | Ya | Tidak | Ragu-ragu | Kunci: A | Grafik: lingkaran
   [Jajak] Saya paham materi ini | Jenis: setuju        (preset: setuju, benar-salah, ya-tidak, skala, paham)
   [Jajak] Pilih bilangan prima | 2 | 4 | 5 | Kunci: A, C   (lebih dari satu kunci = boleh pilih banyak; bisa juga "Pilih: banyak")
   [Terbuka] Mengapa daun berwarna hijau?
   [Curah] Satu kata tentang fotosintesis
   ```

   Alias tag yang juga diterima: Polling, Poll, Voting, Survei, Open, Open-ended, Pertanyaan Terbuka, Brainstorm, Awan Kata.

2. Tekan **Bagikan** di editor slide (PRO), lalu pilih salah satu. Hanya ada satu tombol Bagikan; tombol Interaksi Kelas yang terpisah sudah tidak ada. Selama belum memilih, tidak ada permintaan ke server dan tautan lama tidak ikut diperbarui. Bila ada sesi yang masih berjalan, Bagikan langsung membuka Interaksi Kelas.

   Versi Free tidak punya pilihan ini; tombolnya tetap **Ekspor**, dan muridnya memakai cara di kolom Slide biasa.

| | **Interaksi Kelas** (PRO) | **Slide biasa** (semua paket) |
|---|---|---|
| Murid | Membuka `edu.rutusdev.com/ikut`, lalu memasukkan kode 6 karakter atau memindai QR. Tidak perlu akun. Slide guru tampil di ponsel dan berpindah mengikuti guru. | Membuka tautan dari Bagikan (PRO) atau berkas dari Ekspor (Free) |
| Hasil | Tampil seketika di slide guru: batang atau lingkaran berisi jumlah dan %, kartu jawaban, dan awan kata | Jawaban ikut terkirim bersama hasil latihan saat murid menekan Kirim nilai (WhatsApp/email/Apps Script/Rekap PRO) |
| Server | Satu ruang sesi selama paling lama 90 menit | Tidak ada; tidak memakai jatah |
| Murid hanya melihat | Tombol **Murid hanya melihat** di layar presentasi, atau dicentang sebelum sesi dimulai. Murid melihat pertanyaan dan hasil tanpa bisa menjawab; server juga menolak jawaban | Centang **Tanpa interaksi** (PRO, tampil bila ada slide interaktif). Slide interaktif tampil tanpa kolom jawaban; soal latihan tetap bisa dikerjakan. Tautan yang sudah ada berubah setelah guru menekan Perbarui tautan murid |

   Tiap interaksi di daftar **1. Slide interaktif** punya tombol **Edit** (pertanyaan, pilihan, jawaban benar, boleh pilih banyak, grafik) dan **Hapus** (merah, dengan konfirmasi). Hapus membuang barisnya dari isi slide; slide yang tidak punya isi lain ikut terhapus, sedangkan slide bergambar atau berisi teks tetap ada. Titik Riwayat disimpan sebelum edit dan hapus. Logikanya `ubahLive` dan `susunBarisLive` di `interaksiKelas.ts`. Menekan tombol tambah yang sama dua kali menghasilkan dua pertanyaan berbeda, dan formulir editnya langsung terbuka.

   Panel ini juga memuat **Cara murid mengikuti (5 langkah)** dengan gaya yang sama seperti "Cara murid mengerjakan" di Slide biasa. Buka-tutupnya diingat bersama (`edu.alur.murid`).

3. **Panel kontrol guru** (hanya Interaksi Kelas; Slide biasa tidak punya kendali guru):
   - Pindah slide dengan tombol, daftar slide, atau tombol panah. Ponsel semua murid dan layar kelas ikut berpindah.
   - **Buka layar kelas** membuka jendela bersih untuk proyektor. Nama dan jawaban murid tidak tampil di sana kecuali guru menampilkannya. **Tampilkan di sini** dipakai bila hanya ada satu layar.
   - Tab **Slide ini** dan **Semua soal**: jumlah penjawab, jumlah tepat, siapa memilih apa, isi jawaban, dan siapa yang belum menjawab. Tab **Per murid**: seluruh jawaban tiap murid beserta jumlah tepat.
   - Per soal: Tutup/Buka jawaban, timer 30 detik/60 detik/2 menit, Hasil di layar kelas, Hasil di ponsel murid, Tampilkan kunci, Hanya yang disorot, serta Sorot dan Sembunyikan per jawaban.
   - Ponsel murid: Jeda layar murid, Boleh buka slide sebelumnya, Murid hanya melihat.
   - Layar kelas: Tampilkan QR dan kode, Sembunyikan nama, Periksa jawaban dulu.
   - Akhiri sesi (merah, tekan dua kali). Menutup panel tidak mengakhiri sesi.
   - Soal yang ikut: `[Jajak]`, `[Terbuka]`, `[Curah]`, serta latihan pilihan ganda, isian, uraian, menjodohkan, dan refleksi. Kunci jawaban tidak dikirim ke ponsel murid sebelum guru menampilkannya.
   - Slide dikunci saat sesi dimulai. Bila guru mengedit slide sesudahnya, panel memberi tahu bahwa sesi baru diperlukan.

   - **Kunci kelas:** perangkat baru tidak bisa masuk; murid yang sudah bergabung tetap bisa menyambung lagi.
   - **Keluarkan** (tab Per murid, merah, dengan konfirmasi): jawaban murid itu terhapus dan perangkatnya tidak bisa masuk lagi ke sesi yang sama.
   - Kursi murid yang terputus lebih dari satu menit tanpa jawaban dipakai murid lain. Sambungan yang belum memperkenalkan diri diputus setelah 5 detik dan tidak menghabiskan kursi.
   - Bila ringkasan gagal disimpan saat sesi diakhiri, server mencoba lagi sendiri dan panel memberi tahu guru.

4. **Riwayat sesi**: daftar 30 sesi terakhir. Tiap sesi bisa dibuka ringkasannya, diekspor sebagai CSV (UTF-8, aman dari injeksi rumus spreadsheet), atau dihapus. Riwayat terhapus otomatis setelah 365 hari.

## Layar penuh di perangkat murid

- Begitu murid menekan **Gabung**, halaman `/ikut` masuk ke layar penuh. Tetap berlaku pada mode hanya lihat.
- Bila murid keluar dari layar penuh, penahan "Layar penuh wajib" menutup slide sampai ia menekan **Lanjutkan di layar penuh** atau **Keluar dari kelas**. Sambungan dan tulisan yang belum dikirim tetap ada.
- Browser hanya mengizinkan layar penuh setelah ketukan. Karena itu halaman yang dimuat ulang bisa menampilkan penahan dulu.
- Layar penuh dilepas saat sesi selesai, murid keluar, atau murid kembali ke formulir kode.
- Browser yang tidak menyediakan layar penuh untuk halaman web (umumnya iPhone) tidak ditahan, supaya murid tetap bisa ikut. Hal yang sama berlaku bila browser tetap menolak setelah tombol ditekan.
- Web tidak bisa mencegah murid keluar dari layar penuh atau berpindah aplikasi; yang bisa dilakukan hanya menahan slidenya.
- Kode game (diawali N) berpindah ke halaman game dan tidak memakai penahan ini.
- Tidak ada pesan tambahan ke server.

## Nama murid dan nilai ke Hadir

- Sebelum memulai sesi langsung, guru bisa mencentang kelas Hadir. Murid lalu memilih kelas dan nama di `/ikut`. Tanpa kelas, nama tetap boleh kosong seperti dulu.
- Di riwayat sesi, panel **Masukkan nilai ke Hadir** menghitung nilai 0 sampai 100 dari pertanyaan yang punya kunci. Guru memeriksa dan menyetujui sebelum nilai masuk.
- Sesi ini tidak membuat absen. Rincian di `docs/HADIR.md`.

## Jatah (paket PRO)

| | Sesi per bulan (WIB) | Murid per sesi |
|---|---|---|
| PRO Gratis | 8 | 40 |
| PRO berbayar (Learning Media Studio / Lesson Planner) | 100 | 150 |

Free tanpa akun tetap bisa memakai **Slide biasa** lewat Ekspor. Sesi langsung butuh akun guru supaya jatah bisa dihitung. Saat sesi baru dimulai, sesi lama yang masih aktif otomatis diakhiri dan ringkasannya disimpan.

## Arsitektur

- `worker/live.ts`
  - Durable Object `LiveRoom` (SQLite, binding `LIVE_ROOM`, tag migrasi `v2-live-room`). Satu DO per ruang melalui `idFromName('live:'+KODE)`.
  - WebSocket Hibernation: `ctx.acceptWebSocket` dengan tag `g` (guru) atau `m` (murid), `setWebSocketAutoResponse('ping','pong')` sehingga ping tidak membangunkan DO, dan `serializeAttachment` sehingga identitas soket bertahan saat DO hibernasi. Tidak ada HTTP polling.
  - Slide untuk ponsel murid (tanpa kunci, dibuat `deckMurid` di `deckLangsung.ts`) disimpan di DO sekali saat sesi dimulai, paling besar 1,8 MB. Tiap ponsel mengambilnya sekali lewat `GET /api/live/KODE/deck`. Setelah itu perpindahan slide hanya mengirim nomor slide.
  - Siaran digabung: jawaban murid paling banyak 1 kali per detik, perintah guru setelah 150 milidetik, lewat `setTimeout`. Guru menerima snapshot penuh sekali, lalu hanya **tambahan** jawaban yang berubah. Murid hanya menerima paket kecil berisi pertanyaan aktif (paling banyak 20).
  - Alarm hanya dipakai untuk batas 90 menit. Saat sesi berakhir, ringkasan ditulis ke D1 **sekali** (`UPDATE … WHERE ended_at IS NULL`, dicoba ulang 1×), semua soket ditutup, lalu `deleteAll()`.
- Rute WebSocket: `GET /api/live/KODE` dengan Upgrade. Dibatasi `RATE_LIMITER_LIVE` (600/menit per IP, agar satu sekolah dengan satu jaringan tidak tertahan) dan oleh pencatat salah-kode. Kunci guru (32 karakter) disimpan di DO hanya dalam bentuk hash SHA-256. Kunci dikirim di pesan pertama, bukan di URL, lalu dibandingkan dengan waktu konstan.
- API guru: `/api/edu/live` (daftar, mulai, ringkasan, akhiri, hapus) di `handleLive`. Sesi aktif tidak bisa dihapus. `purgeUser` mengakhiri ruang dan menghapus riwayat saat akun dihapus.
- Batas dan validasi di server:
  - Maksimal 60 pertanyaan; jajak 2–8 pilihan; teks soal 300 karakter.
  - Jawaban 280 karakter, atau 600 untuk uraian latihan; karakter kontrol dan bidi dibuang.
  - 600 jawaban per pertanyaan; pesan maksimal 1.500 byte; 25 pesan per 10 detik per soket murid, 80 untuk guru.
  - Kapasitas murid sesuai paket; guru paling banyak 8 sambungan (panel dan layar kelas dihitung terpisah).
  - Id perangkat murid (`p`) tidak pernah dikirim ke guru.
- Halaman murid `web/public/ikut/` adalah HTML, CSS, dan JS statis tanpa skrip inline (CSP situs), bertanda `noindex`. Id perangkat disimpan di `localStorage` agar murid bisa menyambung ulang ke jawabannya sendiri. Tersambung ulang otomatis dengan backoff sampai 15 detik.
- Layar presentasi: iframe `/tools/presentasi-live/` dengan sandbox `allow-scripts allow-forms`, tanpa akses data situs. CSP-nya sama dengan `/tools/pratinjau/`, ditambah `connect-src wss://edu.rutusdev.com`. Pesan dari iframe hanya diterima bila `e.source` adalah iframe itu.
- Deck: `interaksiKelasDeck.ts` (`CSS_LIVE`, `JS_LIVE`) hanya disisipkan bila deck berisi slide interaktif. `go()` memanggil `window.AXL` untuk memberi tahu server pertanyaan di slide yang sedang tampil. Tanpa `AX_LIVE`, deck berjalan dalam **cara standar**, dan `window.AXlv()` menambahkan jawaban ke laporan "Kirim nilai". Bila `lihatLive` aktif di opsi deck, `CFG.lv=1` dan kolom jawaban tidak dibuat.

## Uji

- `npm run test:interaksi`: parser, render dan escape, validasi server, estimasi biaya, serta slide biasa di Chromium pada lebar 320 dan 1280 px (memilih, Lihat kunci, laporan, tidak meluber, mode hanya lihat).
- `npm run test:live`: menjalankan runtime Cloudflare lokal (workerd lewat `wrangler dev`, tanpa internet).
  - Beban 20, 40, dan 100 murid; batas jawaban; kunci guru salah; tutup jawaban; mode hanya lihat; moderasi; sorot; banjir pesan; kapasitas.
  - Sambung ulang setelah soket ditutup; ringkasan ke D1; kode mati setelah selesai.
  - Alur peramban: layar guru dan 3 ponsel murid (320/390/360 px).

- `npm run test:ikut:e2e`: layar penuh di `/ikut` pada lima ukuran layar, penahan, muat ulang, sesi selesai, kelas penuh, serta browser yang menolak atau tidak mendukung.
- `npm run test:kendali`: panel kontrol guru, layar kelas, dan 3 ponsel murid di workerd lokal. Slide berpindah bersama, jawaban latihan masuk ke panel, kunci tidak bocor ke ponsel, jeda, hanya melihat, dan ringkasan per murid.

## Laporan efisiensi pada harga saat ini

Harga Cloudflare yang dipakai (dari tabel per 22 Desember 2026):

| | Workers Free | Workers Paid |
|---|---|---|
| Request | 100.000/hari | 1 juta/bulan termasuk, lalu $0,15 per juta |
| Durasi DO | 13.000 GB-s/hari | 400.000 GB-s/bulan termasuk, lalu $12,50 per juta GB-s |
| Penyimpanan SQLite | 5 GB | 5 GB |

Durasi dihitung selama DO aktif di memori (128 MB = 0,125 GB), **tidak** per murid. Pesan WebSocket masuk ditagih 20 pesan = 1 request.

### Hasil ukur lokal (workerd, `npm run test:live`)

Tiap murid mengirim 1 suara, 1 jawaban terbuka, dan 1 ide.

| Murid | Respons | Pesan masuk | Pesan keluar | Tulis ke penyimpanan | Siaran | Respons sampai di layar guru |
|---|---|---|---|---|---|---|
| 20 | 60 (+uji tambahan) | 141 | 225 | 118 | 11 | 453 ms |
| 40 | 120 | 162 | 204 | 164 | 3 | 452 ms |
| 100 | 300 | 402 | 504 | 404 | 3 | 453 ms |

Pengamatan:

- 300 respons dari 100 murid sampai ke guru dalam **1 siaran** gabungan, bukan 300.
- Pesan keluar naik sebanding jumlah murid hanya saat ada perubahan yang memang harus dilihat murid.
- Waktu terjaga lokal tidak mewakili produksi, karena workerd lokal tidak menidurkan DO. Angka durasi di bawah adalah model, lalu diperiksa di dasbor setelah sesi nyata.

### Model biaya per sesi (45 menit, 40 murid, 6 pertanyaan, ±2 respons per murid per pertanyaan)

Pesan masuk:

- Respons: 480
- Gabung: 40, sambung ulang ±20
- Ping 40 detik: ±2.750. Ping dijawab otomatis tanpa membangunkan DO, tetapi dihitung sebagai pesan masuk agar aman.

Totalnya ±3.300 pesan, setara ±165 request. Ditambah ±60 request sambungan, menjadi **±225 request**, atau $0,000034.

| Skenario | Terjaga | GB-s | Biaya di atas kuota | ≈ Rupiah (Rp16.500/$) |
|---|---|---|---|---|
| Terburuk mutlak (90 menit terjaga terus) | 90 mnt | 675 | $0,0084 | Rp139 |
| Terburuk sesi 45 menit (tidak pernah tidur) | 45 mnt | 337,5 | $0,0042 | Rp70 |
| Realistis (aktif saat menjawab, tidur di sela penjelasan) | ±20 mnt | ±150 | $0,0019 | Rp31 |
| Slide biasa | 0 | 0 | $0 | Rp0 |

Tambahan dari slide di ponsel murid: 1 request ambil slide per murid (±40 per sesi) dan 1 kali tulis ke DO. Database cloud tidak dipakai selama sesi, kecuali untuk memeriksa hak akses guru saat memakai API.

Kuota termasuk:

- Workers Paid: 400.000 GB-s/bulan cukup untuk ±1.185 sesi 45 menit terburuk, atau ±2.660 sesi realistis, **tanpa biaya tambahan**. Satu juta request cukup untuk ±4.400 sesi.
- Workers Free: 13.000 GB-s/hari cukup untuk ±38 sesi 45 menit terburuk per hari.
- D1 hanya ditulis 2 kali per sesi (mulai dan selesai). Penyimpanan DO dihapus seluruhnya saat sesi selesai, jadi tidak menumpuk.

Paparan jatah terburuk:

- Seorang guru PRO berbayar yang memakai 100 sesi penuh 90 menit menghasilkan 67.500 GB-s, atau $0,84/bulan **bila** seluruhnya di luar kuota.
- PRO Gratis (8 sesi) terburuk 5.400 GB-s, atau $0,07/bulan.
- Jumlah murid (40 atau 150) hampir tidak mengubah biaya, karena durasi dihitung per ruang, bukan per murid.

Pembanding HTTP polling tiap 2 detik:

- 40 murid × 45 menit menghasilkan ±54.000 request per sesi, ditambah pembacaan D1 dalam jumlah yang sama.
- Kuota 1 juta request habis dalam ±18 sesi.
- Hibernasi WebSocket ±240× lebih hemat request.

### Cara memastikan biaya nyata (butir 13 daftar penerimaan)

- Tiap sesi menyimpan penghitung di `edu_live.stats`: bangun, perkiraan terjaga, masuk, keluar, tulis, gabung, puncak, siaran, dan estimasi `biaya`.
- Panel Admin → Biaya operasional menampilkan KPI "Interaksi Kelas (30 hari)".
- Setelah 5–10 sesi nyata, cocokkan estimasi itu dengan dasbor Cloudflare: Workers & Pages → Durable Objects → `LiveRoom`, metrik Duration (GB-s) dan Requests. Bila durasi nyata jauh di atas model "Realistis", periksa apakah ada tab guru yang menahan ruang tetap terjaga.

## Belum diuji

- Belum dicoba di Cloudflare produksi. Hibernasi nyata dan biaya per sesi aktual baru bisa diukur setelah deploy.
- Belum diuji di jaringan seluler nyata. Sambung ulang diuji dengan menutup soket. Di uji peramban, mode offline Chromium belum tentu memutus sambungan ke localhost.

## Konsep slide sejak awal (PRO)

Guru memilih **Interaksi Kelas** atau **Slide biasa** di layar awal Learning Media Studio (langkah 2) dan di panel **Buat slide dengan AI** (juga di Lesson Planner). Kartunya bergambar.

- **Panduan di awal.** "Langkah pembuatan dan perbedaannya" (5 langkah bergambar dan tabel) tampil paling atas di layar awal, sebelum langkah 1, dan bisa dilipat (`LangkahKonsep`). Di panel Buat slide dengan AI panduan tetap di bawah pilihan konsep dan terlipat.
- **Langkah terkunci.** Langkah 2 dan 3 terkunci sampai judul, mata pelajaran, dan kelas di langkah 1 terisi (spasi tidak dihitung). Kotak kunci menyebut isian yang masih kurang. Bila isian dikosongkan lagi, langkah terkunci lagi; pilihan konsep yang sudah dibuat tidak hilang. Hanya PRO; versi Free tidak berubah.
- **Template dua jenis.** Tab Template memakai pilihan konsep sebagai saringan. Susunan tiap jenis ada di `docs/COMMUNITY-LIBRARY.md`.

- Pilihan disimpan di `opsi.konsep` (`'kelas'` atau `'biasa'`). Di Learning Media Studio berlaku per media; di Lesson Planner berlaku untuk semua unit karena opsi deck dipakai bersama.
- Bila kosong (media lama, belum memilih, atau versi Free), prompt AI sama persis seperti sebelumnya.
- Aturan prompt ada di `konsepSlide.ts`. Interaksi Kelas: teks singkat, 4 sampai 6 pertanyaan, tidak lebih dari dua slide berturut-turut tanpa interaksi, dan hanya bentuk teks sederhana. Slide biasa: penjelasan lengkap untuk belajar mandiri, contoh yang dikerjakan sampai selesai, latihan, rangkuman, tanpa `[Jajak]`, `[Terbuka]`, `[Curah]`.
- Permintaan atau larangan yang ditulis guru di ceritanya tetap menang.
- Bila hasil AI tidak sesuai konsep, langkah Periksa isi menampilkan catatan.
- Panel Bagikan memberi tanda "Pilihan awal Anda". Pilihan tidak dibuka otomatis, supaya membuka panel tidak memanggil server atau memperbarui tautan lama.
