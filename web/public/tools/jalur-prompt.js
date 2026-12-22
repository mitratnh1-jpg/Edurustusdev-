(function (root) {
  'use strict';

  var BAHASA = [
    ['Inggris', 'en-GB', /\b(?:bahasa\s+inggris|b\.?\s*inggris|inggris|english)\b/i, 'Pakai ejaan British English.'],
    ['Arab', 'ar-SA', /\b(?:bahasa\s+arab|b\.?\s*arab|arab|arabic)\b/i, 'Beri harakat lengkap pada setiap kata Arab.'],
    ['Jepang', 'ja-JP', /\b(?:bahasa\s+jepang|jepang|japanese)\b/i, 'Sertakan cara baca romaji pada kosakata.'],
    ['Mandarin', 'zh-CN', /\b(?:bahasa\s+mandarin|mandarin|chinese)\b/i, 'Sertakan pinyin pada kosakata.'],
    ['Korea', 'ko-KR', /\b(?:bahasa\s+korea|korean)\b/i, 'Sertakan cara baca latin pada kosakata.'],
    ['Jerman', 'de-DE', /\b(?:bahasa\s+jerman|german)\b/i, ''],
    ['Prancis', 'fr-FR', /\b(?:bahasa\s+pe?rancis|french)\b/i, ''],
    ['Indonesia', 'id-ID', /\b(?:bahasa\s+indonesia|b\.?\s*indonesia)\b/i, '']
  ];

  var MODEL = [
    ['pbl', 'Problem Based Learning', /\bpbl\b|problem[\s-]*based|berbasis\s+masalah/i, [['Orientasi masalah nyata', 'pantik'], ['Menggali informasi', 'amati'], ['Konsep yang dibutuhkan', 'konsep'], ['Menyelidiki dan menyusun solusi', 'latih'], ['Menyajikan solusi', 'bahas'], ['Mengevaluasi dan refleksi', 'refleksi']]],
    ['pjbl', 'Project Based Learning', /\bpjbl\b|project[\s-]*based|berbasis\s+pro[jy]ek|pro[jy]ek/i, [['Pertanyaan mendasar', 'pantik'], ['Bekal konsep', 'konsep'], ['Rencana dan jadwal proyek', 'praktik'], ['Mengerjakan dan memantau', 'latih'], ['Memamerkan hasil', 'bahas'], ['Refleksi', 'refleksi']]],
    ['discovery', 'Discovery Learning', /discovery|penemuan/i, [['Stimulasi', 'pantik'], ['Identifikasi masalah', 'bahas'], ['Pengumpulan data', 'amati'], ['Pengolahan data', 'latih'], ['Pembuktian', 'konsep'], ['Menarik kesimpulan', 'refleksi']]],
    ['inkuiri', 'Inkuiri terbimbing', /inkuiri|inquiry|\b5e\b/i, [['Mengamati gejala', 'pantik'], ['Merumuskan pertanyaan dan dugaan', 'bahas'], ['Mengumpulkan data', 'amati'], ['Menjelaskan konsep', 'konsep'], ['Menguji pada kasus baru', 'latih'], ['Menyimpulkan dan refleksi', 'refleksi']]],
    ['genre', 'Pembelajaran berbasis teks', /genre|berbasis\s+teks|\bbkof\b|\bjcot\b/i, [['Membangun konteks', 'pantik'], ['Menelaah teks model', 'amati'], ['Kosakata dan unsur kebahasaan', 'konsep'], ['Menyusun teks bersama', 'latih'], ['Menyusun teks mandiri', 'bahas'], ['Refleksi', 'refleksi']]],
    ['praktik', 'Demonstrasi dan praktik', /prakti[kc]\w*|demonstrasi|percobaan|eksperimen|job\s*sheet|bengkel|teaching\s+factory|\btefa\b/i, [['Tujuan dan gambaran hasil kerja', 'pantik'], ['Konsep, alat, dan bahan', 'konsep'], ['Prosedur kerja', 'praktik'], ['Latihan terbimbing', 'latih'], ['Pemeriksaan hasil', 'bahas'], ['Refleksi', 'refleksi']]],
    ['permainan', 'Belajar sambil bermain', /permainan|gamifikasi|\bgame\b|bermain|ice\s*break/i, [['Tantangan pembuka', 'pantik'], ['Bekal misi', 'konsep'], ['Misi 1: mudah', 'latih'], ['Misi 2: menantang', 'amati'], ['Berbagi strategi', 'bahas'], ['Refleksi', 'refleksi']]],
    ['kooperatif', 'Pembelajaran kooperatif', /kooperatif|jigsaw|think[\s-]*pair|\btps\b|\bstad\b|gallery\s*walk|kelompok|berpasangan/i, [['Pemantik bersama', 'pantik'], ['Bahan tiap kelompok', 'amati'], ['Konsep kunci', 'konsep'], ['Tugas kelompok', 'latih'], ['Berbagi hasil', 'bahas'], ['Refleksi', 'refleksi']]],
    ['diskusi', 'Diskusi terbimbing', /diskusi|debat|tanya\s*jawab|socrat|sokrat/i, [['Isu pemantik', 'pantik'], ['Data dan sudut pandang', 'amati'], ['Konsep kunci', 'konsep'], ['Bertukar pendapat', 'bahas'], ['Menguji alasan', 'latih'], ['Refleksi', 'refleksi']]],
    ['langsung', 'Pembelajaran langsung', /pembelajaran\s+langsung|direct\s+instruction|ceramah|eksplisit/i, [['Mengaitkan pengalaman murid', 'pantik'], ['Penjelasan bertahap', 'konsep'], ['Contoh yang dikerjakan', 'praktik'], ['Latihan terbimbing', 'latih'], ['Latihan mandiri', 'bahas'], ['Refleksi', 'refleksi']]]
  ];
  var MODEL_BAHASA = ['ppp', 'Pajanan, latihan, lalu produksi', null, [['Konteks dan pemantik', 'pantik'], ['Menyimak dan membaca model', 'amati'], ['Kosakata dan pola kalimat', 'konsep'], ['Latihan terbimbing', 'latih'], ['Memakai bahasa sendiri', 'bahas'], ['Refleksi', 'refleksi']]];
  var MODEL_UMUM = ['mendalam', 'Pembelajaran Mendalam', null, [['Pemantik yang dekat dengan murid', 'pantik'], ['Memahami: mengamati contoh', 'amati'], ['Memahami: konsep inti', 'konsep'], ['Mengaplikasi: latihan bertahap', 'latih'], ['Mengaplikasi: kasus nyata', 'bahas'], ['Merefleksi', 'refleksi']]];

  var CARI = {
    dengar: /listening|menyimak|mendengar\w*|dengar\w*|simak\w*|\baudio\b|bersuara|\bsuara\b/i,
    ilustrasi: /ilustrasi|gambar|ikon|visual|animasi|bergerak|efek/i,
    dialog: /dialog\w*|percakapan|conversation|bermain\s+peran|role\s*play/i,
    kosakata: /kosa\s*kata|vocab\w*|istilah|glosarium/i,
    praktik: /prakti[kc]\w*|percobaan|eksperimen|bengkel|job\s*sheet|demonstrasi/i,
    interaktif: /polling|jajak|voting|survei|open[\s-]*ended|jawaban\s+terbuka|curah\s+pendapat|brainstorm\w*|awan\s+kata/i,
    kelompok: /kelompok|berpasangan|jigsaw|kooperatif/i,
    hots: /\bhots?\b|tingkat\s+tinggi|penalaran|berpikir\s+kritis|\bakm\b|\btka\b|olimpiade|menantang/i,
    pemula: /pemula|dasar\s+sekali|remedial|belum\s+lancar|kesulitan|lambat\s+belajar|kemampuan\s+rendah/i,
    beragam: /diferensiasi|berdiferensiasi|kemampuan\s+(?:beragam|berbeda)|inklusi/i,
    mendalam: /mendalam|deep\s*learning|bermakna|berkesadaran|mindful|joyful|menggembirakan/i
  };

  var SLIDE = {
    pantik: '[Ilustrasi] bergerak yang menggambarkan situasi nyata, lalu {tanya}',
    amati: '{simak}[Bacaan] berisi kasus, data, atau teks yang bisa diamati',
    konsep: '[Bacaan] ringkas dengan ==sorot== pada gagasan kunci, [Kosakata] istilah penting, [Ilustrasi] alur atau hubungan antarbagian',
    latih: '{latih}[Langkah] contoh yang dikerjakan bertahap dan [Tips]',
    praktik: '[Langkah] prosedur berurutan{k3} dan [Ilustrasi] alur kerja',
    bahas: '{bahas}[Bacaan] kasus singkat dan [Info] hal yang perlu diperhatikan saat berdiskusi',
    refleksi: '{tutup}[Penting] kesimpulan inti dalam satu kalimat'
  };
  var LKPD = {
    pantik: '@text cerita pemantik 3 sampai 5 kalimat, lalu @short untuk dugaan awal murid',
    amati: '{simak}@text data, kasus, atau bacaan lengkap, lalu @table untuk mencatat pengamatan',
    konsep: '@match istilah dengan artinya, atau @blank kalimat konsep kunci',
    latih: '@mc, @sort, atau @order dari mudah ke sulit',
    praktik: '@checklist persiapan (kunci langkah: ya), @order urutan kerja, @table hasil, dan @photo bukti kerja',
    bahas: '@essay yang meminta alasan, atau @draw untuk menggambar gagasan',
    refleksi: '@reflect satu pertanyaan jujur tentang belajar murid dan @rubric penilaian diri'
  };

  var ROMAWI = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 };
  var TOLAK = /(?:tanpa|jangan|bukan|tidak)(?:\s+(?:perlu|usah|ada|pakai|memakai|menggunakan|butuh|ingin|mau|membuat|buat|sertakan|menyertakan)){0,2}(?:\s+(?:ada|fitur|slide|latihan|soal))?\s*$/i;

  function str(v, n) { return String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim().slice(0, n || 6000); }
  function status(teks, pola) {
    var g = new RegExp(pola.source, 'gi'), m, ada = 0;
    while ((m = g.exec(teks))) {
      if (!TOLAK.test(teks.slice(Math.max(0, m.index - 48), m.index))) return 1;
      ada = -1;
    }
    return ada;
  }
  function angkaKelas(v) {
    var m = /(\d{1,2}|[ivx]{1,4})(?![a-z0-9])/i.exec(String(v || '').replace(/^\s*kelas\s*/i, ''));
    if (!m) return 0;
    var n = /\d/.test(m[1]) ? Number(m[1]) : ROMAWI[m[1].toLowerCase()] || 0;
    return n >= 1 && n <= 12 ? n : 0;
  }
  function cariKelas(teks) {
    var m = /\b(?:kelas|kls\.?)\s*(\d{1,2}|[ivx]{1,4})(?![a-z0-9])/i.exec(teks);
    return m ? angkaKelas(m[1]) : 0;
  }
  function cariJenjang(o, teks, kelas) {
    var s = str(o.jenjang, 20).toUpperCase();
    if (/^(SD|SMP|SMA|SMK)/.test(s)) return s.slice(0, 3);
    var kejuruan = /\b(?:SMK|MAK)\b/.test(teks);
    if (kejuruan) return 'SMK';
    if (kelas) return kelas <= 6 ? 'SD' : kelas <= 9 ? 'SMP' : 'SMA';
    return /\b(?:SD|MI)\b/.test(teks) ? 'SD' : /\b(?:SMP|MTs)\b/.test(teks) ? 'SMP' : /\b(?:SMA|MA)\b/.test(teks) ? 'SMA' : '';
  }
  function cariMapel(teks) {
    var m = /(?:mata\s+pelajaran|mapel)\s*[:=]?\s*([^\n.,;|]{2,60}?)(?=\s+(?:kelas|fase|topik|untuk)\b|[\n.,;|]|$)/i.exec(teks);
    return m ? m[1].trim() : '';
  }
  function cariBahasa(mapel, topik, teks) {
    var sumber = mapel ? [mapel] : [topik, teks], i, k;
    for (i = 0; i < sumber.length; i++) for (k = 0; k < BAHASA.length; k++) {
      var b = BAHASA[k], pola = mapel ? b[2] : new RegExp('\\b(?:bahasa|b\\.)\\s*' + b[0] + '\\b' + (b[0] === 'Inggris' ? '|\\benglish\\b' : ''), 'i'), di = sumber[i].search(pola);
      if (di >= 0 && !/(?:dalam|dengan|memakai|pakai)\s+$/i.test(sumber[i].slice(0, di))) return { nama: b[0], kode: b[1], catatan: b[3], asing: b[0] !== 'Indonesia' };
    }
    return null;
  }
  function angka(teks, pola) { var m = pola.exec(teks); return m ? Number(m[1]) : 0; }

  function baca(o) {
    o = o || {};
    var cerita = str(o.teks), semua = [cerita, str(o.unit), str(o.topik, 300), str(o.tujuan, 1500)].filter(Boolean).join('\n');
    var mapel = str(o.mapel, 100) || cariMapel(semua), kelas = angkaKelas(o.kelas) || cariKelas(semua), h = { cerita: cerita, mapel: mapel, kelas: kelas };
    h.jenjang = cariJenjang(o, [str(o.kelas, 40), semua].join('\n'), kelas);
    h.bahasa = cariBahasa(mapel, str(o.topik, 300), semua);
    h.minta = {};
    var pokok = [cerita, str(o.topik, 300)].filter(Boolean).join('\n');
    Object.keys(CARI).forEach(function (k) { h.minta[k] = status(pokok, CARI[k]) || (k === 'dengar' || k === 'praktik' ? status(semua, CARI[k]) : 0); });
    var kena = MODEL.filter(function (m) { return status(pokok, m[2]) > 0; });
    h.dipilihGuru = kena.length > 0 || h.minta.mendalam > 0;
    if (h.bahasa && kena.length && kena[0][0] === 'kooperatif') kena.unshift(MODEL_BAHASA);
    h.model = h.minta.mendalam > 0 && !kena.length ? MODEL_UMUM : kena[0] || (h.bahasa ? MODEL_BAHASA : MODEL_UMUM);
    h.pendukung = kena.slice(1, 3).map(function (m) { return m[1]; });
    h.asing = !!(h.bahasa && h.bahasa.asing);
    h.dengar = h.minta.dengar > 0 || (h.minta.dengar === 0 && !!h.bahasa);
    h.ilustrasi = h.minta.ilustrasi >= 0;
    h.dialog = h.minta.dialog > 0 || (h.minta.dialog === 0 && h.asing);
    h.kosakata = h.minta.kosakata >= 0;
    h.interaktif = h.minta.interaktif >= 0;
    h.praktik = h.minta.praktik > 0 || h.model[0] === 'praktik';
    h.k3 = h.praktik && (h.jenjang === 'SMK' || /laborator|\blab\b|bengkel|kimia|listrik|\bk3\b/i.test(semua));
    h.menit = angka(cerita, /(\d{2,3})\s*menit/i);
    h.nSlide = Math.min(40, angka(cerita, /(\d{1,2})\s*(?:halaman\s+)?slide\b/i));
    h.nSoal = Math.min(50, angka(cerita, /(\d{1,2})\s*(?:butir\s+|buah\s+)?(?:soal|pertanyaan)\b/i));
    h.tautan = (cerita.match(/https:\/\/[^\s<>"')\]|]+/g) || []).map(function (u) { return u.replace(/[.,;:!?]+$/, ''); }).slice(0, 5);
    return h;
  }

  function kalimatMaks(h) { return h.jenjang === 'SD' ? (h.kelas && h.kelas <= 3 ? 8 : 12) : h.jenjang === 'SMP' ? 16 : h.jenjang ? 22 : 18; }

  function ringkas(h, alat) {
    var r = [h.model[1] + (h.dipilihGuru ? '' : ' (pilihan otomatis)')];
    if (h.jenjang || h.kelas) r.push([h.jenjang, h.kelas ? 'kelas ' + h.kelas : ''].filter(Boolean).join(' '));
    if (h.bahasa) r.push('Bahasa ' + h.bahasa.nama);
    if (h.dengar) r.push('listening bersuara');
    if (alat === 'slide') {
      if (h.dialog) r.push('dialog bersuara');
      if (h.ilustrasi) r.push('ilustrasi bergerak');
      if (h.interaktif) r.push('jajak pendapat dan jawaban terbuka');
    }
    if (h.praktik) r.push(h.k3 ? 'langkah praktik dan K3' : 'langkah praktik');
    if (h.minta.hots > 0) r.push('soal penalaran');
    if (h.minta.pemula > 0) r.push('murid pemula');
    if (h.minta.beragam > 0) r.push('tugas bertingkat');
    if (h.menit) r.push(h.menit + ' menit');
    return r;
  }

  function isiSlide(fungsi, h, dipakai) {
    function sekali(k, a, b) { if (!h.interaktif) return b; if (dipakai[k]) return b; dipakai[k] = 1; return a; }
    var t = SLIDE[fungsi];
    if (fungsi === 'pantik') t = t.replace('{tanya}', sekali('jajak', '[Jajak] tentang pengalaman atau dugaan murid', '[Info] satu pertanyaan pemantik'));
    if (fungsi === 'amati') t = t.replace('{simak}', h.dengar ? '[Dengar] teks simakan dengan Tugas, ' : '');
    if (fungsi === 'latih') t = t.replace('{latih}', h.dialog ? '[Dialog] 4 sampai 8 ujaran, ' : '');
    if (fungsi === 'praktik') t = t.replace('{k3}', h.k3 ? ', [K3] bahaya dan alat pelindung' : ', [Penting] hal yang tidak boleh terlewat');
    if (fungsi === 'bahas') t = t.replace('{bahas}', sekali('curah', h.minta.kelompok > 0 || h.model[0] === 'diskusi' ? '[Terbuka] pertanyaan diskusi, ' : '[Curah] ide singkat murid, ', ''));
    if (fungsi === 'refleksi') t = t.replace('{tutup}', sekali('tutup', '[Terbuka] refleksi atau [Jajak] dengan "| Jenis: paham", ', ''));
    if (!h.ilustrasi) t = t.replace('[Ilustrasi] bergerak yang menggambarkan situasi nyata, lalu ', '').replace(/, \[Ilustrasi\] [^,]+$/, '').replace(/ dan \[Ilustrasi\] alur kerja/, '');
    if (!h.kosakata) t = t.replace('[Kosakata] istilah penting, ', '').replace(', [Kosakata] istilah penting', '');
    return t;
  }

  function kode(h) { return h.bahasa ? h.bahasa.kode : 'id-ID'; }

  function arah(h, alat) {
    var b = ['ARAH PEMBELAJARAN (sudah ditetapkan aplikasi dari cerita guru; ikuti, jangan ditanyakan lagi):'], dipakai = {}, maks = kalimatMaks(h);
    b.push('- Permintaan guru selalu menang. Bila guru menyebut jumlah, urutan, tema, atau larangan, ikuti persis walau berbeda dari arah di bawah.');
    b.push('- Model: ' + h.model[1] + (h.pendukung.length ? ', dipadukan dengan ' + h.pendukung.join(' dan ') : '') + '.');
    if (alat === 'slide' || alat === 'lkpd' || alat === 'json') {
      b.push('- Alur wajib, berurutan. ' + (alat === 'lkpd' ? 'Tiap tahap diawali @heading berisi judul yang ramah murid (jangan menulis nama tahap teknis):' : 'Tiap tahap menjadi 1 sampai 2 slide berjudul ramah murid (jangan menulis nama tahap teknis):'));
      h.model[3].forEach(function (t, i) { b.push('  ' + (i + 1) + '. ' + t[0] + (alat === 'json' ? '' : ' -> ' + (alat === 'slide' ? isiSlide(t[1], h, dipakai) : LKPD[t[1]].replace('{simak}', h.dengar ? '@dengar teks simakan, lalu soal tentang isinya, ' : ''))) + '.'); });
    }
    b.push('- Murid: ' + ([h.jenjang, h.kelas ? 'kelas ' + h.kelas : ''].filter(Boolean).join(' ') || 'sesuaikan dengan konteks') + '. Tulis langsung kepada murid ("kamu"), paling panjang ' + maks + ' kata per kalimat, satu gagasan per kalimat.');
    b.push('- Contoh, nama orang, tempat, dan benda diambil dari keseharian murid di Indonesia dan saling terhubung dalam satu cerita atau tema dari awal sampai akhir.');
    if (h.asing) b.push('- Bahasa: teks yang dipelajari (bacaan, simakan, dialog, kosakata, contoh, pilihan jawaban) ditulis dalam bahasa ' + h.bahasa.nama + '; petunjuk dan arti dalam bahasa Indonesia.' + (h.bahasa.catatan ? ' ' + h.bahasa.catatan : ''));
    else b.push('- Bahasa: Indonesia baku yang mudah dipahami. Jelaskan istilah asing atau teknis saat pertama muncul.');
    if (h.minta.pemula > 0) b.push('- Murid masih pemula: mulai dari contoh yang sangat dikenal, beri satu contoh selesai sebelum latihan, dan pakai kosakata dasar.');
    if (h.minta.beragam > 0) b.push('- Kemampuan murid beragam: beri tugas bertingkat (dasar, menengah, tantangan) untuk tujuan yang sama.');
    if (h.menit) b.push('- Waktu tersedia ' + h.menit + ' menit: pilih isi yang benar-benar selesai dalam waktu itu.');
    if (alat === 'slide') {
      b.push('- Jumlah slide: ' + (h.nSlide ? 'tepat ' + h.nSlide + ' (di luar soal latihan)' : h.menit && h.menit <= 45 ? '7 sampai 9' : '8 sampai 12') + '.');
      if (h.dengar) b.push('- Listening: minimal 2 baris [Dengar] di slide berbeda, 2 sampai 5 kalimat per audio, selalu dengan "Judul:", "Tugas:" yang menanyakan isi audio, dan "Teks: sembunyi". Jangan bocorkan jawabannya di slide yang sama. Tambahkan "| Suara: ya" pada bacaan utama.');
      if (h.ilustrasi) b.push('- Ilustrasi dan efek: [Ilustrasi] minimal di setengah jumlah slide, sesuai isi slide itu, bukan hiasan. Tanda ">" untuk proses atau urutan, koma untuk kumpulan. Ganti-ganti geraknya: melayang untuk suasana, berdenyut untuk hal penting, gelombang untuk aliran, putar untuk mesin atau siklus, lompat untuk pembuka yang ceria. Pakai "| ukuran: besar" bila hanya satu atau dua ikon.');
      if (h.interaktif) b.push('- Interaksi: 2 sampai 4 baris [Jajak], [Terbuka], atau [Curah] di seluruh slide. Pilihan [Jajak] singkat dan setara; tulis "Kunci:" hanya bila ada jawaban benar.');
    }
    if (alat === 'kuis') {
      var berat = h.minta.hots > 0 ? '20% memahami, 30% menerapkan, 50% menalar' : h.minta.pemula > 0 ? '50% memahami, 40% menerapkan, 10% menalar' : '30% memahami, 40% menerapkan, 30% menalar';
      b.push('- Sebaran tingkat berpikir: sekitar ' + berat + '. Jangan menulis label tingkatnya.');
      b.push('- Minimal setengah soal memakai stimulus singkat di dalam pertanyaan (kasus, data, kutipan teks, atau ' + (h.asing ? 'dialog pendek' : 'situasi sehari-hari') + ') sebanyak 1 sampai 4 kalimat. Jawabannya harus ditemukan dengan memahami stimulus, bukan menebak.');
      b.push('- Setiap soal berdiri sendiri: jangan menulis "teks di atas", "gambar berikut", atau merujuk soal lain.');
      if (h.dengar) b.push('- Listening: sekitar sepertiga soal memakai audio yang dibacakan otomatis. Tulis tepat di bawah pertanyaan satu baris "AUDIO: teks yang dibacakan | Bahasa: ' + kode(h) + '" berisi 2 sampai 5 kalimat dari satu pembicara (perkenalan, pengumuman, cerita, atau pesan suara). Pertanyaannya meminta murid menyimak dan tidak membocorkan isi audio. Soal listening tidak memerlukan stimulus tertulis.');
      if (h.tautan.length) b.push('- Tautan YouTube, TikTok, atau Instagram dari guru boleh dipakai dengan baris "VIDEO: tautan" tepat di bawah pertanyaan terkait. Salin tautannya persis: ' + h.tautan.join(' , '));
    }
    if (alat === 'lkpd') {
      b.push('- LKPD harus bisa dikerjakan tanpa penjelasan tambahan: setiap aktivitas punya bahan (@text) dan petunjuk yang menyebut apa yang dilakukan, dengan apa, dan hasilnya seperti apa.');
      if (h.minta.kelompok > 0) b.push('- Tulis pembagian peran kelompok di @text sebelum tugas kelompok.');
      if (h.k3) b.push('- Awali praktik dengan @checklist K3 (kunci langkah: ya). Ikuti prosedur umum dan arahkan murid mengikuti instruksi guru serta manual alat.');
      if (h.tautan.length) b.push('- Tautan dari guru boleh dipakai: audio atau video dengan @media Judul, gambar dengan @image, masing-masing diikuti baris "tautan: https://..." dan "deskripsi: ...". Salin tautannya persis, jangan membuat tautan lain: ' + h.tautan.join(' , '));
      if (h.dengar) b.push('- Listening: pakai 1 sampai 2 blok @dengar yang dibacakan otomatis. Isinya baris "teks:" (2 sampai 5 kalimat dalam satu baris, satu pembicara) dan baris "bahasa: ' + kode(h) + '". Teksnya tidak tampil ke murid, jadi jangan diulang di @text. Lanjutkan dengan @mc, @short, atau @blank tentang isi audio.');
    }
    b.push('- Fakta, angka, dan istilah harus benar. Bila tidak yakin, pakai pernyataan umum yang pasti benar; jangan mengarang data, kutipan, atau sumber.');
    return b.join('\n');
  }

  function keluaran(o) {
    var b = ['ATURAN KELUARAN (WAJIB, GURU AKAN MENYALIN JAWABANMU APA ADANYA):',
      '- Balas dengan SATU blok kode saja: baris pertama ```markdown, isi sesuai FORMAT, baris terakhir ```. Seluruh jawabanmu adalah blok kode itu.',
      '- Jangan menulis apa pun sebelum atau sesudah blok kode: tanpa salam, pengantar, penutup, catatan, saran, atau pertanyaan balik.',
      '- Di dalam blok kode dilarang ada komentar, catatan untuk guru, alasan pilihanmu, atau teks isian seperti "[isi di sini]", "(opsional)", dan "dan seterusnya". Semua isi sudah jadi dan langsung dipakai murid.',
      '- Selesaikan sampai baris terakhir. Bila terlalu panjang, pendekkan kalimat, bukan mengurangi jumlah atau berhenti di tengah.'];
    return b.concat(o && o.tambahan || []).join('\n');
  }

  function bersih(teks) {
    var t = String(teks == null ? '' : teks).replace(/\r\n?/g, '\n'), b = t.split('\n'), awal = -1, akhir = -1, isi = -1, i;
    for (i = 0; i < b.length; i++) {
      if (/^\s*(?:`{3,}|~{3,})/.test(b[i])) { if (awal < 0) awal = i; else akhir = i; }
      else if (isi < 0 && /^\s*(?:#{1,4}\s|\d{1,3}[.)]\s|@\s*[a-z]|\[\s*[a-z]|(?:ANSWER|JAWABAN|KUNCI)\s*:)/i.test(b[i])) isi = i;
    }
    if (awal < 0 || (isi >= 0 && isi < awal)) return t.trim();
    return b.slice(awal + 1, akhir > awal ? akhir : b.length).join('\n').trim();
  }

  root.JALUR_PROMPT = { kode: kode, baca: baca, ringkas: ringkas, arah: arah, keluaran: keluaran, bersih: bersih };
})(typeof globalThis !== 'undefined' ? globalThis : this);
