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
  'Gratis, tanpa akun. Perangkat ajar tersimpan di peramban yang Anda pakai, tidak dikirim ke server kami.',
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
  'Gratis, tanpa akun. Mulai dari kosong, data tersimpan di peramban yang Anda pakai.',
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

const TUTORIALS: Record<string, string> = { 'quiz-studio': quizTutorial, 'lesson-planner': lessonTutorial, 'assessment-studio': assessmentTutorial };

/** HTML tutorial untuk aplikasi ini, atau string kosong bila belum ada (mis. aplikasi "segera hadir"). */
export const appTutorial = (slug: string): string => TUTORIALS[slug] || '';
