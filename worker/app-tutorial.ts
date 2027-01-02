// Tutorial pada halaman aplikasi sebelum masuk (/apps/<slug>/). Setiap aplikasi aktif punya satu tutorial.
import { quizTutorial } from './quiz-tutorial';

const step = (title: string, items: string[]) => `<li><h3>${title}</h3><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul></li>`;
const ask = (q: string, a: string) => `<details><summary>${q}</summary><p>${a}</p></details>`;
const shell = (title: string, intro: string, steps: string[], extra: string, faq: string[], href: string, label: string) => `<link rel="stylesheet" href="/tutorial.css"><dialog class="tut" id="tut" aria-labelledby="tut-title">
<div class="tut-head"><h2 id="tut-title">${title}</h2><button type="button" data-close>Tutup</button></div><div class="tut-body">
<p>${intro}</p>
<ol class="tut-grid">
${steps.join('\n')}
</ol>
${extra}
<h2>Pertanyaan umum</h2>
${faq.join('\n')}
<p><a class="btn btn-sky btn-lg" href="${href}">${label} →</a></p>
</div></dialog>`;

const lessonTutorial = shell('Cara memakai Lesson Planner',
  'Versi Free: tanpa akun. Perangkat ajar tersimpan di peramban yang Anda pakai, tidak dikirim ke server kami. Versi PRO menambah cadangan cloud dan ruang kerja terintegrasi di Akun Rutusdev Edu.',
  [
    step('1. ATP', ['Tekan <b>Isi manual</b>, lalu isi identitas sekolah dan guru. Logo boleh dilewati.', 'Butuh bantuan AI? Buka <b>Generator Prompt</b>, isi topik dan <b>alokasi waktu (JP)</b>, lalu salin ke Claude ai.', 'Unduh <b>template Excel</b>, isi CP, TP, dan RPP, lalu unggah kembali.', 'Periksa Alur Tujuan Pembelajaran dan daftar unit yang muncul.']),
    step('2. RPP', ['Pilih satu unit, lalu sunting isi RPP lewat <b>editor tabel</b>.', 'Tambahkan gambar atau thumbnail video untuk lampiran.', 'Ulangi untuk unit berikutnya.']),
    step('3. Materi (boleh dilewati)', ['Pilih <b>Instan</b> untuk menyalin slide ke Blogger, atau <b>Manual</b> untuk merancang lewat prompt AI.', 'Slide berisi tujuan, apersepsi, materi, soal, <b>refleksi</b>, lalu Kirim Hasil.', 'Nilai bisa dikirim lewat WhatsApp, email, atau Google Spreadsheet.', 'Untuk job sheet, buka <b>Worksheet Studio</b> dari bagian Aplikasi terkait.']),
    step('4. Cetak', ['Pilih dokumen: ATP, RPP + Lampiran, Lampiran saja, Semua RPP, atau ATP + Semua RPP.', 'Pilih kertas F4 atau A4, lanskap atau potret.', 'Tekan cetak, lalu pilih printer atau <b>Simpan sebagai PDF</b>.']),
  ],
  '<h2>Nilai otomatis ke Google Spreadsheet</h2><ol><li>Di langkah Materi, buka <b>Otomatis lewat Google Apps Script</b>, lalu tekan <b>Salin skrip</b>.</li><li>Di script.google.com buat proyek baru, tempel skrip, lalu simpan.</li><li>Pilih fungsi <b>siapkan</b>, tekan Jalankan, lalu izinkan akses.</li><li>Terapkan sebagai <b>Aplikasi web</b>: jalankan sebagai Saya, akses Siapa saja.</li><li>Tempel URL berakhiran /exec ke kolom tautan. Bila memakai Blogger, salin ulang HTML materinya.</li></ol>'
  + '<h2>Agar pekerjaan tidak hilang</h2><p>Data tersimpan otomatis di peramban. Pakai <b>ekspor Excel</b> secara berkala, lalu unggah kembali bila berganti perangkat atau data peramban dihapus.</p>',
  [
    ask('Apakah ATP dan RPP dibuat oleh AI?', 'Tidak. Isinya berasal dari Excel dan isian Anda. AI hanya membantu lewat prompt yang Anda salin sendiri.'),
    ask('Apakah perlu internet?', 'Perlu untuk membuka aplikasi. Setelah terbuka, ATP, RPP, dan cetak bisa dilanjutkan. Langkah Materi memerlukan internet karena memakai Claude ai, Blogger, atau Google Apps Script.'),
    ask('Apakah langkah Materi wajib?', 'Tidak. Anda bisa langsung dari RPP ke Cetak.'),
    ask('Cetak tidak sesuai ukuran kertas?', 'Pada jendela cetak, pilih ukuran kertas yang sama dengan pilihan di aplikasi (Folio/F4 atau A4).'),
    ask('Data hilang saat ganti perangkat?', 'Ya, data hanya ada di peramban. Ekspor ke Excel dulu, lalu unggah di perangkat baru.'),
  ], '/tools/lesson-planner/', 'Buka Lesson Planner');

const assessmentTutorial = shell('Cara memakai Assessment Studio',
  'Versi Free: tanpa akun. Mulai dari kosong, data tersimpan di peramban yang Anda pakai. Versi PRO menambah cadangan cloud dan ruang kerja terintegrasi di Akun Rutusdev Edu.',
  [
    step('1. Pilih cara mengisi', ['Tercepat: tekan <b>Impor / Ekspor</b>, buka tab <b>Unduh</b>, ambil template Excel, Word, atau teks.', 'Isi template, lalu unggah di tab <b>Impor</b>. Identitas, Data Master, dan Data Soal terisi sekaligus.', 'Atau isi langsung lewat empat langkah di bawah.']),
    step('2. Identitas', ['Isi sekolah, jenjang, kelas, mata pelajaran, tahun ajaran, dan guru.', 'Unggah logo sekolah bila ada.', 'Pratinjau kop dokumen langsung terlihat.']),
    step('3. Data Master', ['Isi capaian pembelajaran, alur tujuan pembelajaran, materi, dan indikator untuk setiap nomor soal.', 'Bagian ini menjadi isi kisi-kisi.']),
    step('4. Data Soal', ['Tulis soal, pilihan jawaban, kunci, dan skor.', 'Pilih bentuk: pilihan ganda, pilihan ganda kompleks (MCMA), atau benar/salah.', 'Tekan <b>Edit</b> pada soal untuk unggah satu foto pendukung dari perangkat.']),
    step('5. Cetak', ['Pilih <b>Naskah Soal</b>, <b>Kartu Soal</b>, <b>Kisi-Kisi</b>, atau <b>Lampiran</b>.', 'Pilih arah kertas A4 portrait atau landscape.', 'Tekan cetak, lalu pilih printer atau <b>Simpan sebagai PDF</b>.']),
  ],
  '<h2>Agar pekerjaan tidak hilang</h2><p>Buka <b>Impor / Ekspor</b> lalu <b>Unduh</b> dan pilih <b>Data saya</b> (Excel) secara berkala. Foto tidak ikut di file Excel atau teks, jadi tambahkan lagi setelah impor.</p>',
  [
    ask('Apakah perlu internet?', 'Perlu untuk membuka aplikasi. Setelah terbuka, mengisi data dan mencetak bisa dilanjutkan tanpa sinyal selama halaman tidak dimuat ulang.'),
    ask('Apakah soal dibuat otomatis?', 'Tidak. Soal, kunci, dan indikator berasal dari data yang Anda isi atau unggah. Tab Buat dengan AI hanya menyiapkan prompt yang Anda salin ke AI pilihan sendiri.'),
    ask('Bagaimana menambah gambar pada soal?', 'Buka Data Soal, tekan Edit pada soal, lalu unggah foto dari perangkat. Tautan gambar dan kode embed tidak dipakai.'),
    ask('Tombol Kembalikan ke data contoh untuk apa?', 'Di Beranda. Tombol ini mengosongkan identitas dan mengembalikan soal ke contoh. Ekspor dulu bila data Anda masih dipakai.'),
    ask('Data hilang saat ganti perangkat?', 'Ya, data hanya ada di peramban. Ekspor ke Excel dulu, lalu impor di perangkat baru.'),
  ], '/tools/assessment-studio/', 'Buka Assessment Studio');

const mediaTutorial = shell('Cara memakai Learning Media Studio',
  'Versi Free: tanpa akun. Slide tersimpan otomatis di peramban yang Anda pakai, tidak dikirim ke server kami. Versi PRO menambah cadangan cloud dan ruang kerja terintegrasi di Akun Rutusdev Edu.',
  [
    step('1. Pilih cara mulai', ['Isi <b>judul atau topik</b>. Mata pelajaran dan kelas boleh dikosongkan.', '<b>Buat dengan prompt AI</b>: ceritakan kebutuhan kelas, salin prompt ke AI pilihan Anda, lalu tempel jawabannya.', '<b>Tulis dan edit langsung</b>: mulai dari slide kosong. <b>Lihat contoh dulu</b>: memuat contoh lengkap yang bisa diubah.']),
    step('2. Susun slide', ['Di tab <b>Susun Slide</b>, tempel jawaban AI. Aplikasi memeriksanya dan membuat bacaan, kosakata bersuara, listening, dialog, dan ilustrasi bergerak.', 'Tekan <b>Tambah slide</b> untuk slide baru. Tiap kartu slide tertutup; tekan <b>Edit</b> untuk membukanya, lalu ubah judul, isi, warna kartu, gambar, atau video. Panah memindah urutan.', 'Tekan <b>Edit teks lebar</b> untuk ruang kerja besar dengan pratinjau satu halaman di sebelahnya.', 'Kode dari AI tidak pernah dijalankan; aplikasi hanya mengambil teksnya.']),
    step('3. Sampul, ikon, dan tampilan', ['Kartu <b>Sampul</b> (slide 1) bisa diedit: judul, teks tambahan, ikon, logo, label, dan nama sekolah.', 'Setiap judul slide punya <b>Ikon judul</b>: otomatis, tanpa ikon, atau pilih dari pustaka ikon untuk SD sampai SMK.', 'Tab <b>Gaya</b> mengatur warna, huruf, preset desain, dan efek perpindahan. Tab <b>Pratinjau</b> menampilkan hasil di desktop dan ponsel.', 'Tab <b>Periksa</b> menandai slide yang kurang rapi. Tab <b>Riwayat</b> mengembalikan versi sebelumnya. Tombol <b>Kosongkan</b> menghapus semua slide setelah konfirmasi.']),
    step('4. Atur kirim nilai (opsional)', ['Buka bagian <b>Kirim nilai murid</b>. Isi grup WhatsApp, WhatsApp guru, email, atau tautan Google Apps Script. Boleh lebih dari satu.', 'Murid mengisi nama dan kelas, mengerjakan latihan, lalu menekan tombol kirim di slide terakhir.']),
    step('5. Bagikan', ['<b>Blogger</b>: tab Ekspor, salin HTML, tempel di Tampilan HTML.', '<b>Hosting statis</b> (Cloudflare Pages, Vercel, Netlify, GitHub Pages): tekan <b>Unduh index.html</b> lalu unggah berkasnya.', 'Isi dahulu jalur kirim nilai sebelum mengunduh, karena tertanam di berkas.']),
  ],
  '<h2>Nilai otomatis ke Google Spreadsheet</h2><ol><li>Di bagian <b>Kirim nilai murid</b>, tekan <b>Salin kode</b>.</li><li>Di script.google.com buat proyek baru, tempel kode, lalu simpan.</li><li>Pilih fungsi <b>siapkan</b>, jalankan, dan izinkan akses.</li><li>Pilih <b>Terapkan, Deployment baru, Aplikasi web</b>. Jalankan sebagai <b>Saya</b>, akses <b>Siapa saja</b>.</li><li>Salin URL berakhiran <b>/exec</b>, tempel di kolom Tautan aplikasi web, lalu unduh atau salin ulang HTML.</li></ol>'
  + '<h2>Agar pekerjaan tidak hilang</h2><p>Data tersimpan di peramban perangkat ini. Unduh HTML sebagai cadangan sebelum membersihkan data peramban atau berganti perangkat. Tombol merah <b>Mulai media baru</b> menghapus pekerjaan yang sedang dibuka.</p>',
  [
    ask('Apakah harus memakai AI?', 'Tidak. Pilih Tulis dan edit langsung, atau mulai dari contoh.'),
    ask('Apakah perlu akun?', 'Tidak, baik untuk guru maupun murid.'),
    ask('Apakah suara kosakata selalu ada?', 'Suara memakai suara bawaan perangkat murid. Kualitasnya bergantung pada perangkat dan peramban.'),
    ask('Nilai murid tidak masuk ke Spreadsheet?', 'Pastikan tautan berakhiran /exec, akses deployment diatur Siapa saja, dan HTML diunduh atau disalin ulang setelah tautan diisi. Setelah mengubah kode, buat Versi baru pada deployment.'),
    ask('Data hilang saat ganti perangkat?', 'Ya, data hanya ada di peramban. Unduh HTML dulu sebagai cadangan.'),
  ], '/tools/learning-media-studio/', 'Buka Learning Media Studio');

const worksheetTutorial = shell('Cara memakai Worksheet Studio',
  'Versi Free: tanpa akun. Lembar kerja tersimpan otomatis di peramban yang Anda pakai. Versi PRO menambah jenis Pro Cloud (hasil murid masuk ke Akun Rutusdev Edu tanpa Apps Script), cadangan cloud, dan ruang kerja terintegrasi.',
  [
    step('1. Mulai lembar', ['Pilih template (SD, SMP, SMA, atau job sheet SMK) atau mulai dari kosong.', 'Mau dibantu AI? Isi topik, salin prompt ke AI pilihan Anda, lalu tempel hasilnya.']),
    step('2. Susun blok', ['Tambahkan blok teks, gambar, audio, video, pilihan ganda, isian, memasangkan, mengurutkan, tabel, checklist, foto bukti, refleksi, dan penilaian diri.', 'Untuk listening, tambah blok <b>Listening</b>, isi teks yang dibacakan, lalu pilih bahasanya. Suara dibacakan peramban murid.', 'Atur urutan blok. Pada job sheet SMK, langkah kerja terbuka bertahap.']),
    step('3. Periksa', ['Buka <b>Pratinjau</b> dan coba mengerjakan seperti murid.', 'Perubahan tersimpan otomatis; lihat penanda Tersimpan di bagian atas.']),
    step('4. Atur penerimaan hasil', ['Di bagian <b>Terima hasil</b>, isi tautan grup WhatsApp kelas, WhatsApp guru, email, atau Google Spreadsheet. Boleh lebih dari satu.', 'Versi PRO: pilih jenis <b>Pro Cloud</b>, lalu tekan <b>Buat pengumpul untuk lembar ini</b>. Hasil murid masuk ke halaman Akun &gt; Pengumpul hasil dan bisa diunduh sebagai CSV.']),
    step('5. Bagikan', ['Unduh <b>HTML mandiri</b> untuk dibagikan atau diunggah ke hosting, atau salin <b>tautan</b> dan <b>kode QR</b> lembar.']),
    step('6. Rekap kelas', ['Buka <b>Rekap kelas</b>, impor laporan murid, beri skor dan catatan guru, lalu unduh CSV.']),
  ],
  '<h2>Agar pekerjaan tidak hilang</h2><p>Gunakan <b>Cadangan dan pemulihan</b> untuk mengunduh JSON secara berkala, lalu impor kembali bila berganti perangkat atau data peramban dihapus.</p>'
  + '<h2>Perhatian</h2><p>Kunci jawaban ikut berada di berkas murid, jadi jangan dipakai untuk asesmen berisiko tinggi. Centang checklist bukan bukti pekerjaan; guru tetap memeriksa hasil dan foto praktik.</p>',
  [
    ask('Apakah perlu akun?', 'Versi Free tidak perlu akun, baik untuk guru maupun murid. Pro Cloud butuh akun guru dengan versi PRO; murid tetap tanpa akun.'),
    ask('Di mana data disimpan?', 'Di peramban perangkat Anda. Unduh cadangan JSON agar data aman.'),
    ask('Bagaimana hasil murid sampai ke guru?', 'Lewat grup WhatsApp, WhatsApp guru, email, atau Google Spreadsheet yang Anda atur di bagian Terima hasil. Di versi PRO, hasil juga bisa langsung masuk ke Akun Rutusdev Edu lewat Pro Cloud.'),
    ask('Apakah cocok untuk SMK?', 'Ya. Template job sheet menyediakan checklist K3 bertahap, tabel pengukuran, foto bukti, dan penilaian praktik.'),
  ], '/tools/worksheet-studio/', 'Buka Worksheet Studio');

const sadiraTutorial = shell('Cara memakai SADIRA',
  'SADIRA punya dua paket terpisah. Paket PRO dikelola Rutusdev Edu di database cloud dengan kuota sesi yang dibeli di Akun; paket Free (MANDIRI) dipasang guru di Google Apps Script dan Google Sheets miliknya. Data dan pengaturan kedua jalur tidak saling terhubung. PRO memakai Akun Rutusdev Edu yang sama dengan paket PRO lain.',
  [
    step('1. Pilih paket', ['Buka <a href="/tools/sadira/">portal SADIRA</a> dan bandingkan paket PRO dengan paket Free (MANDIRI).', 'Pilih <b>paket PRO</b> bila sekolah ingin layanan terkelola dengan verifikasi guru oleh Admin Pusat.', 'Pilih <b>paket Free (MANDIRI)</b> bila guru ingin memasang sendiri di akun Google tanpa akun Rutusdev Edu.']),
    step('2. PRO: masuk dan tunggu verifikasi', ['Tekan <b>Pilih PRO dan masuk</b> di portal. Masuk sekali di <a href="/akun/?pilih=sadira">Akun Rutusdev Edu</a> (Google atau email), lalu Anda diarahkan ke SADIRA PRO.', 'Lengkapi nama sekolah dan informasi verifikasi. Akun berstatus menunggu sampai Admin Pusat mencocokkan identitas dan menugaskan kelas.', 'Setelah aktif, buat sesi untuk kelas yang ditugaskan, tampilkan QR, lalu panggil antrean.']),
    step('3. PRO: beli kuota lewat transfer bank', ['Buka <a href="/akun/?pilih=sadira">Akun</a> → <b>Paket &amp; tagihan</b> → <b>SADIRA PRO</b>, pilih sekolah dan jumlah penggunaan, lalu tekan <b>Beli kuota</b>.', 'Transfer ke rekening bank admin Rutusdev Edu yang tertera di tagihan dengan <b>nominal persis</b> sesuai tagihan (sudah termasuk kode unik) dan tulis kode tagihan <b>SDR-…</b> di berita transfer.', 'Tekan <b>Saya sudah transfer</b>. Kuota bertambah setelah Admin Pusat mencocokkan mutasi; satu sesi antrean satu kelas memakai satu kuota.']),
    step('4. Free (MANDIRI): pasang di Google', ['Buat Google Spreadsheet, buka <b>Ekstensi → Apps Script</b>, lalu salin isi <b>Code.gs</b>, file HTML <b>Index</b>, dan file HTML <b>Qr</b> lewat tombol <b>Salin kode</b> pada <a href="/tools/sadira/#panduan">langkah instalasi di portal</a>.', 'Muat ulang Spreadsheet, jalankan menu <b>SADIRA → Inisialisasi</b>, <b>Atur PIN guru</b>, dan <b>Tambah kelas</b>.', 'Deploy sebagai Web app (<b>Execute as: Me</b>), buka URL <code>/exec</code>, masuk ke Panel guru, lalu buat sesi dan QR.']),
    step('5. Hari pengambilan rapor', ['Pasang QR sesi di lokasi. Orang tua memindai QR, mengisi label opsional, menyetujui pemberitahuan privasi, dan menerima nomor.', 'Guru menekan <b>Panggil berikutnya</b>, menandai dilayani/selesai/dilewati, lalu menutup sesi setelah selesai.', 'Orang tua membuka tiket dari tautan pribadinya dan menekan <b>Perbarui status</b> untuk melihat posisi terbaru.']),
  ],
  '<p class="tut-cta"><a class="btn btn-sky btn-lg" href="/tools/sadira/">Buka portal SADIRA</a><a class="btn btn-line btn-lg" href="/tools/sadira/panduan/">Panduan teknis MANDIRI</a></p>',
  [
    ask('Apa beda paket PRO dan paket Free?', 'Paket PRO dikelola terpusat oleh Rutusdev Edu di database cloud dengan verifikasi guru dan penugasan kelas. Paket Free (MANDIRI) dipasang dan dikelola guru sendiri di Google Apps Script dan Google Sheets.'),
    ask('Apakah data MANDIRI masuk ke server Rutusdev Edu?', 'Tidak. Data MANDIRI tersimpan di Google Sheets milik guru. Tidak ada sinkronisasi otomatis antara MANDIRI dan PRO.'),
    ask('Apakah orang tua perlu membuat akun?', 'Tidak. Orang tua cukup memindai QR sesi dan menyimpan tautan tiket pribadinya.'),
    ask('Data apa yang diminta dari orang tua?', 'Hanya label opsional seperti inisial dan persetujuan pemberitahuan privasi. Nama lengkap tidak diperlukan dan tidak ditampilkan kepada publik.'),
    ask('Bagaimana mencegah nomor ganda?', 'PRO menerbitkan nomor di dalam satu transaksi PostgreSQL dengan penguncian baris dan constraint unik. MANDIRI memakai LockService Apps Script.'),
    ask('Berapa lama QR berlaku?', 'Sesuai masa berlaku sesi yang dipilih guru (1–24 jam). QR tidak berlaku lagi setelah sesi ditutup atau kedaluwarsa.'),
    ask('Bagaimana kuota SADIRA PRO bekerja?', 'Kuota dibeli di halaman <a href="/akun/">Akun</a>. Satu kuota dipakai untuk satu sesi antrean pengambilan rapor satu kelas dan dipotong saat sesi dibuat. Paket Free (MANDIRI) tidak memakai kuota Rutusdev Edu, tetapi kuota Google berlaku.'),
    ask('Bagaimana jika saya menekan tombol dua kali atau koneksi putus?', 'Setiap tagihan dan pembuatan sesi membawa kunci idempoten. Permintaan yang terkirim ulang mengembalikan hasil yang sama, sehingga tidak ada tagihan ganda atau kuota terpotong dua kali.'),
  ], '/tools/sadira/', 'Buka SADIRA');

const hadirTutorial = shell('Cara memakai Hadir',
  'Hadir dipakai dengan akun guru. Akun baru mendapat PRO Gratis, langsung untuk email sch.id dan belajar.id atau setelah mengisi nama sekolah untuk email lain: 1 kelas dan kuota 30 murid untuk seluruh akun (sekali pakai), serta 24 sesi presensi, 10 jurnal, dan 30 catatan kas per bulan. Kelas tanpa batas tersedia lewat Lisensi PRO Hadir, PRO Guru (sampai 200 murid), atau PRO Sekolah 20. Masuk dengan akun guru Rutusdev Edu, yaitu akun yang sama dengan SADIRA PRO. Atau coba dulu dengan data contoh tanpa akun.',
  [
    step('1. Masuk', ['Tekan <b>Masuk dengan Akun Rutusdev Edu</b>. Masuk sekali dengan Google atau email, lalu Anda kembali ke Hadir.', 'Ingin mencoba dulu? Tekan <b>Data Contoh</b>. Data contoh hanya ada di peramban ini.']),
    step('2. Kelas dan murid', ['Buat kelas lewat menu kelas.', 'Tambahkan murid satu per satu atau impor dari Excel.']),
    step('3. Presensi dan jurnal', ['Buat sesi pertemuan, lalu tandai H, S, I, A, atau D untuk tiap murid.', 'Materi sesi otomatis masuk ke agenda mengajar.', 'Salin rekap ke WhatsApp atau unduh Excel.']),
    step('4. Nilai, kas, dan cetak', ['Isi nilai di buku nilai, catat kas kelas, lalu lihat rekap bulanan.', 'Atur kop surat dan logo sekolah, lalu cetak atau simpan sebagai PDF.']),
  ],
  '<h2>Jadwal mengajar</h2><p>Isi jadwal mingguan di menu Jadwal mengajar, satu per satu atau tempel teks jadwal. Jadwal hari ini tampil di atas presensi dan mengisi otomatis sesi presensi serta jurnal. Hadir tidak menyediakan tautan publik untuk wali murid.</p>',
  [
    ask('Apakah akun Hadir sama dengan SADIRA PRO?', 'Ya. Keduanya produk Rutusdev Edu dan memakai akun guru yang sama.'),
    ask('Siapa yang bisa melihat data kelas saya?', 'Hanya Anda. Data tiap guru dipisah di database cloud. Tidak ada tautan publik untuk wali murid.'),
    ask('Apakah skor risiko menentukan nasib murid?', 'Tidak. Skor risiko hanya indikator pendukung dari presensi dan nilai, dan tetap perlu dipadukan dengan penilaian guru.'),
    ask('Bagaimana wali murid melihat kehadiran anaknya?', 'Kirim rekap lewat WhatsApp dari Hadir. Tautan pantau wali murid sudah dihapus dan semua tautan lama sudah dicabut.'),
    ask('Berapa kelas di versi Free?', 'Dua kelas. Untuk kelas tanpa batas, pilih Lisensi PRO Hadir (Rp25.000/bulan), PRO Guru (Rp29.000/bulan, sampai 200 murid), atau PRO Sekolah 20 (sampai 200 murid per guru) di halaman <a href="/akun/">Akun</a>. Data kelas yang sudah ada tidak pernah dihapus saat paket berakhir.'),
  ], '/tools/hadir/', 'Buka Hadir');

const TUTORIALS: Record<string, string> = { 'sadira': sadiraTutorial, 'quiz-studio': quizTutorial, 'lesson-planner': lessonTutorial, 'assessment-studio': assessmentTutorial, 'learning-media-studio': mediaTutorial, 'worksheet-studio': worksheetTutorial, 'hadir': hadirTutorial };

/** HTML tutorial untuk aplikasi ini, atau string kosong bila belum ada (mis. aplikasi "segera hadir"). */
export const appTutorial = (slug: string): string => TUTORIALS[slug] || '';
