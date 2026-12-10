(function () {
  var K = window.Kit, h = K.h, KEY = 'edu.lessonplanner.v1';
  // Draf dibuat dari TEMPLAT + masukan guru (bukan AI). Guru wajib menyesuaikan dengan capaian pembelajaran dan kondisi kelas.
  var MODELS = {
    discovery: { name: 'Discovery Learning', pend: ['Salam, presensi, dan apersepsi: mengaitkan {t} dengan pengalaman siswa.', 'Guru menyampaikan pertanyaan pemantik dan tujuan pembelajaran.'], inti: ['Stimulasi: siswa mengamati contoh/fenomena terkait {t}.', 'Identifikasi masalah: siswa merumuskan pertanyaan dari pengamatan.', 'Pengumpulan data: siswa menyelidiki dan mencatat temuan secara berkelompok.', 'Pengolahan data: kelompok menganalisis dan menarik pola.', 'Pembuktian: siswa menguji dugaan dengan contoh lain.', 'Generalisasi: kelompok menyajikan simpulan tentang {t}.'], pen: ['Guru dan siswa menyimpulkan konsep {t}.', 'Refleksi singkat dan penugasan tindak lanjut.'] },
    pbl: { name: 'Problem Based Learning', pend: ['Salam, presensi, dan apersepsi tentang {t}.', 'Guru memaparkan tujuan dan kaitan {t} dengan kehidupan nyata.'], inti: ['Orientasi masalah: guru menyajikan masalah kontekstual terkait {t}.', 'Pengorganisasian: siswa dibagi kelompok dan membagi tugas penyelidikan.', 'Penyelidikan: kelompok mencari informasi dan mengembangkan solusi.', 'Penyajian hasil: kelompok mempresentasikan solusi dan menerima tanggapan.', 'Analisis dan evaluasi proses pemecahan masalah bersama guru.'], pen: ['Menyimpulkan pelajaran dari solusi yang muncul.', 'Refleksi proses kerja kelompok dan tindak lanjut.'] },
    pjbl: { name: 'Project Based Learning', pend: ['Salam, presensi, dan apersepsi tentang {t}.', 'Guru menyampaikan pertanyaan esensial dan gambaran produk akhir.'], inti: ['Penentuan pertanyaan mendasar dan rancangan proyek terkait {t}.', 'Penyusunan jadwal dan pembagian peran dalam proyek.', 'Pelaksanaan proyek dengan pemantauan guru melalui lembar kemajuan.', 'Penyajian dan penilaian produk menggunakan rubrik.', 'Evaluasi pengalaman: umpan balik teman dan guru.'], pen: ['Menyimpulkan capaian dan pembelajaran dari proyek.', 'Refleksi dan rencana perbaikan produk.'] },
    langsung: { name: 'Pembelajaran Langsung Interaktif', pend: ['Salam, presensi, dan apersepsi tentang {t}.', 'Menyampaikan tujuan dan relevansi {t}.'], inti: ['Penjelasan dan demonstrasi konsep {t} oleh guru dengan contoh.', 'Latihan terbimbing: siswa mencoba dengan arahan dan umpan balik guru.', 'Pengecekan pemahaman melalui tanya jawab atau kuis singkat.', 'Latihan mandiri: siswa mengerjakan soal/tugas {t}.'], pen: ['Rangkuman bersama dan klarifikasi miskonsepsi.', 'Refleksi dan penugasan tindak lanjut.'] }
  };
  var ASES = { diagnostik: 'Asesmen diagnostik: pertanyaan pemantik lisan atau kuis awal 3–5 soal tentang prasyarat {t}.', formatif: 'Asesmen formatif: observasi diskusi, pertanyaan pengecekan pemahaman, dan umpan balik pada tugas {t}.', sumatif: 'Asesmen sumatif: tes tertulis/produk/unjuk kerja dengan rubrik yang dibagikan sebelum penilaian.' };
  var data = K.load(KEY, {}), form = K.$('#form'), out = K.$('#out');
  var fs = {
    mapel: K.f('mapel', 'Mata pelajaran', { value: data.mapel, ph: 'mis. Informatika' }), fase: K.f('fase', 'Jenjang / fase / kelas', { value: data.fase, ph: 'mis. Kelas X / Fase E' }),
    topik: K.f('topik', 'Topik / materi pokok', { value: data.topik, ph: 'mis. Algoritma dan pemrograman dasar' }), durasi: K.f('durasi', 'Durasi satu pertemuan (menit)', { type: 'number', min: 10, max: 480, value: data.durasi || 90 }),
    guru: K.f('guru', 'Nama guru (opsional)', { value: data.guru }), tujuan: K.f('tujuan', 'Tujuan pembelajaran (satu per baris)', { rows: 4, value: data.tujuan, ph: 'Siswa dapat …' }),
    model: K.f('model', 'Model pembelajaran', { options: Object.keys(MODELS).map(function (k) { return [k, MODELS[k].name]; }), value: data.model || 'discovery' }),
    kelas: K.f('kelas', 'Catatan kondisi kelas (opsional)', { rows: 2, value: data.kelas, ph: 'mis. 36 siswa, laboratorium terbatas' })
  };
  var checks = h('fieldset', { class: 'fld' }, h('legend', {}, 'Asesmen'), Object.keys(ASES).map(function (k) { var c = h('input', { type: 'checkbox', id: 'as-' + k, value: k }); c.checked = (data.ases || ['formatif']).indexOf(k) > -1; return h('label', { for: 'as-' + k, style: null }, c, ' ' + k); }));
  function vals() { var o = {}; Object.keys(fs).forEach(function (k) { o[k] = fs[k].control.value.trim(); }); o.ases = Array.prototype.map.call(checks.querySelectorAll('input:checked'), function (i) { return i.value; }); return o; }
  function sub(s, t) { return s.replace(/\{t\}/g, t); }
  function round5(n) { return Math.max(5, Math.round(n / 5) * 5); }
  function build(v) {
    var m = MODELS[v.model] || MODELS.discovery, d = Math.min(480, Math.max(10, Number(v.durasi) || 90)), t = v.topik || 'topik ini';
    var p1 = round5(d * 0.15), p3 = round5(d * 0.15), p2 = Math.max(5, d - p1 - p3), goals = v.tujuan ? v.tujuan.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : ['(Tulis tujuan pembelajaran Anda)'];
    return [
      { t: 'Identitas', rows: [['Mata pelajaran', v.mapel || '…'], ['Jenjang / fase / kelas', v.fase || '…'], ['Topik', v.topik || '…'], ['Alokasi waktu', d + ' menit'], ['Model pembelajaran', m.name], ['Guru', v.guru || '…'], ['Catatan kelas', v.kelas || '—']] },
      { t: 'Tujuan pembelajaran', items: goals },
      { t: 'Pertanyaan pemantik', items: ['Apa yang sudah kamu ketahui tentang ' + t + '?', 'Di mana kamu menemukan ' + t + ' dalam kehidupan sehari-hari?', 'Mengapa memahami ' + t + ' penting bagimu?'] },
      { t: 'Pendahuluan (± ' + p1 + ' menit)', items: m.pend.map(function (s) { return sub(s, t); }) },
      { t: 'Kegiatan inti (± ' + p2 + ' menit)', items: m.inti.map(function (s) { return sub(s, t); }) },
      { t: 'Penutup (± ' + p3 + ' menit)', items: m.pen.map(function (s) { return sub(s, t); }) },
      { t: 'Asesmen', items: (v.ases.length ? v.ases : ['formatif']).map(function (k) { return sub(ASES[k], t); }) },
      { t: 'Diferensiasi', items: ['Konten: sediakan contoh dengan tingkat kesulitan berjenjang.', 'Proses: kelompok fleksibel dan pendampingan lebih untuk siswa yang membutuhkan.', 'Produk: beri pilihan bentuk hasil (tulisan, presentasi, atau praktik).'] },
      { t: 'Refleksi', items: ['Siswa: Apa yang sudah kupahami? Bagian mana yang masih sulit?', 'Guru: Apakah tujuan tercapai? Apa yang akan saya ubah pada pertemuan berikutnya?'] }
    ];
  }
  function render(v) {
    var secs = build(v); out.textContent = '';
    out.append(h('h1', { contenteditable: 'true' }, 'Rencana Pembelajaran: ' + (v.topik || '…')), h('p', { class: 'muted' }, 'Draf awal dari templat. Edit langsung di halaman ini, lalu cetak atau unduh. Sesuaikan dengan capaian pembelajaran dan kondisi kelas Anda.'));
    secs.forEach(function (s) {
      out.append(h('h2', {}, s.t));
      if (s.rows) out.append(h('table', {}, h('tbody', {}, s.rows.map(function (r) { return h('tr', {}, h('th', { scope: 'row' }, r[0]), h('td', { contenteditable: 'true' }, r[1])); }))));
      else out.append(h('ol', {}, s.items.map(function (i) { return h('li', { contenteditable: 'true' }, i); })));
    });
    out.append(h('div', { class: 'acts' }, K.btn('Cetak / simpan PDF', function () { K.ev('document_exported'); window.print(); }, 'btn-sky'), K.btn('Unduh HTML', function () { var c = out.cloneNode(true); c.querySelectorAll('.acts').forEach(function (a) { a.remove(); }); c.querySelectorAll('[contenteditable]').forEach(function (e) { e.removeAttribute('contenteditable'); }); K.download('rencana-pembelajaran.html', 'text/html', K.docShell('Rencana Pembelajaran', c.innerHTML)); K.ev('document_exported'); }), K.btn('Salin teks', function () { K.copy(out.innerText); })));
  }
  form.append(h('h2', {}, 'Rancang pembelajaran'), fs.mapel, fs.fase, fs.topik, fs.durasi, fs.guru, fs.tujuan, fs.model, checks, fs.kelas,
    h('div', { class: 'acts' }, K.btn('Buat draf', function () { var v = vals(); K.save(KEY, v); render(v); K.ev('tool_workflow_completed'); out.scrollIntoView({ behavior: 'smooth' }); }, 'btn-sky'), K.btn('Hapus data', function () { if (confirm('Hapus draf tersimpan di peramban ini?')) { K.clear(KEY); location.reload(); } })), K.note());
  if (data.topik) render(data); else out.append(h('p', { class: 'muted' }, 'Isi formulir lalu tekan "Buat draf". Hasil muncul di sini dan dapat diedit langsung.'));
})();
