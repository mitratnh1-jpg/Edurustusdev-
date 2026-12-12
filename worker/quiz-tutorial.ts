// Tutorial Quiz Studio pada halaman sebelum masuk (/apps/quiz-studio/).
const step = (title: string, items: string[]) => `<li><h3>${title}</h3><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul></li>`;
const ask = (q: string, a: string) => `<details><summary>${q}</summary><p>${a}</p></details>`;
export const quizTutorial = `<link rel="stylesheet" href="/tutorial.css"><dialog class="tut" id="tut" aria-labelledby="tut-title">
<div class="tut-head"><h2 id="tut-title">Cara memakai Quiz Studio</h2><button type="button" data-close>Tutup</button></div><div class="tut-body">
<p>Gratis, tanpa akun. Kuis tersimpan di peramban yang Anda pakai untuk membuatnya.</p>
<ol class="tut-grid">
${step('1. Buat soal', ['Isi judul, mata pelajaran, dan kelas.', 'Ketik soal di <b>Buat Manual</b>, atau masukkan berkas lewat <b>Import File</b> atau <b>Markdown</b>.', 'Tandai jawaban benar pada setiap soal.'])}
${step('2. Tambah gambar (boleh dilewati)', ['Tekan <b>Tambah gambar</b> pada soal atau pilihan jawaban.', 'Unggah dari perangkat, atau tempel tautan Google Drive (akses: siapa saja yang memiliki link).', 'Gambar dari tautan memerlukan internet saat murid mengerjakan.'])}
${step('3. Atur pengerjaan', ['Buka <b>Pengaturan pengerjaan, identitas, dan Exam Guard</b>.', 'Exam Guard hanya mencatat aktivitas, tidak mengunci perangkat.'])}
${step('4. Tentukan tujuan hasil', ['Pada <b>Jalur pengumpulan hasil</b> pilih <b>Basic Manual</b>.', 'Isi salah satu atau beberapa: tautan grup WhatsApp, nomor WhatsApp guru, email guru.'])}
${step('5. Coba lalu bagikan', ['Tekan <b>Coba kuis (pratinjau)</b>.', '<b>Terbitkan tautan</b>: murid cukup membuka tautan atau memindai QR. Cocok untuk kuis pendek.', '<b>Unduh kuis interaktif (HTML)</b>: untuk kuis panjang atau bergambar unggahan.'])}
${step('6. Murid mengerjakan', ['Isi nama dan kelas, jawab soal, lalu kumpulkan.', '<b>Grup WhatsApp</b>: tekan tombol kirim, <b>pilih sendiri grupnya</b>, lalu tekan kirim.', '<b>Email</b>: tekan tombol email, lalu tekan Send.', '<b>Laporan lengkap</b>: unduh, lalu lampirkan bila diminta guru.'])}
</ol>
<h2>Rapikan email hasil di Gmail</h2>
<p>Subjek email berbentuk <b>[QUIZ STUDIO] [KELAS] [JUDUL] Nama</b>. Di Gmail, buat filter dengan subjek <b>QUIZ STUDIO</b>, lalu pilih <b>Terapkan label</b>.</p>
<h2>Pertanyaan umum</h2>
${ask('Apakah hasil terkirim otomatis?', 'Tidak pada Basic Manual. Murid harus menekan kirim sendiri.')}
${ask('Apakah nilai di grup terlihat teman?', 'Ya. Semua anggota grup bisa membaca. Jika nilai perlu dirahasiakan, pakai email atau nomor guru.')}
${ask('Amankah untuk ujian penting?', 'Basic Manual cocok untuk latihan. Kunci jawaban ada di berkas kuis dan laporan bisa diubah. Untuk penilaian di server, pakai jalur Connected.')}
${ask('Tombol tidak membuka aplikasi?', 'Gunakan Salin ringkasan atau Unduh laporan, lalu kirim secara manual.')}
${ask('Bagaimana agar soal tidak hilang?', 'Buka Bank Soal dan tekan Cadangkan semua secara berkala.')}
<p><a class="btn btn-sky btn-lg" href="/tools/quiz-studio/">Buka Quiz Studio →</a></p>
</div></dialog>`;
