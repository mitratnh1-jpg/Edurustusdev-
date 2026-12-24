(function () {
  var K = window.Kit, QS = window.QS, h = K.h, bd = K.$('#builder'), out = K.$('#out'), saveEl = K.$('#savestate');
  var V1 = 'edu.quizstudio.v1', ACTIVE = 'edu.quizstudio.v2.active', DB = 'edu-quizstudio', STORE = 'quizzes';
  var picking = null, qz = null, tab = 'manual', bank = [], idb = null, memOnly = false, timer = null, imp = null, mdText = '', cerita = '', q = '', cache = {};

  // ---------- Penyimpanan: IndexedDB + cadangan localStorage ----------
  function openDB() {
    return new Promise(function (res) {
      if (!window.indexedDB) return res(null);
      try { var r = indexedDB.open(DB, 1); r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'quiz.id' }); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; } catch (e) { res(null); }
    });
  }
  function tx(mode, fn) { return new Promise(function (res, rej) { var t = idb.transaction(STORE, mode), s = t.objectStore(STORE), rq = fn(s); t.oncomplete = function () { res(rq && rq.result); }; t.onerror = t.onabort = function () { rej(t.error); }; }); }
  function putQuiz(x) { x.quiz.updated_at = new Date().toISOString(); if (idb) return tx('readwrite', function (s) { return s.put(x); }); var l = K.load('edu.quizstudio.v2.bank', {}); l[x.quiz.id] = x; return K.save('edu.quizstudio.v2.bank', l) ? Promise.resolve() : Promise.reject(new Error('penuh')); }
  function allQuizzes() { if (idb) return tx('readonly', function (s) { return s.getAll(); }); return Promise.resolve(Object.keys(K.load('edu.quizstudio.v2.bank', {})).map(function (k) { return K.load('edu.quizstudio.v2.bank', {})[k]; })); }
  function delQuiz(id) { if (idb) return tx('readwrite', function (s) { return s.delete(id); }); var l = K.load('edu.quizstudio.v2.bank', {}); delete l[id]; K.save('edu.quizstudio.v2.bank', l); return Promise.resolve(); }
  var TAB = window.EDU_TAB || { buka: function () {}, ditahan: function () { return false; }, tersimpan: function () {} };
  function kunciTab() { return 'kuis:' + qz.quiz.id; }
  function isiKuis(x) { return JSON.stringify(x, function (k, v) { return k === 'updated_at' || k === 'created_at' ? undefined : v; }); }
  function simpanKini() { var x = qz, k = kunciTab(), isi = isiKuis(x); return putQuiz(x).then(function () { TAB.tersimpan(k, isi); K.save(ACTIVE, x.quiz.id); }); }
  function pantauTab() { TAB.buka(kunciTab(), isiKuis(qz), persist); }
  function persist() {
    clearTimeout(timer); if (TAB.ditahan(kunciTab())) { saveEl.textContent = 'Belum disimpan: berkas ini diubah di tab lain'; return; }
    saveEl.textContent = 'Menyimpan...'; K.started();
    timer = setTimeout(function () { if (TAB.ditahan(kunciTab())) return persist(); simpanKini().then(function () { var d = new Date(); saveEl.textContent = 'Tersimpan di perangkat ini · ' + QS.pad(d.getHours()) + ':' + QS.pad(d.getMinutes()); }, function () { saveEl.textContent = 'GAGAL menyimpan: penyimpanan peramban penuh/diblokir. Unduh JSON sekarang.'; }); }, 350);
  }
  function flush() { clearTimeout(timer); if (TAB.ditahan(kunciTab()) && !confirm('Kuis ini juga diubah di tab lain. Simpan versi di tab ini? Pilih Batal untuk memakai versi dari tab lain.')) return Promise.resolve(); return simpanKini(); }

  // ---------- Helper UI ----------
  var nomorIsian = 0;
  function field(label, input, help) { var id = input && /^(INPUT|SELECT|TEXTAREA)$/.test(input.tagName) ? (input.id || (input.id = 'isian-' + (++nomorIsian))) : ''; return h('div', { class: 'fld' }, h('label', id ? { for: id } : {}, label), input, help ? h('small', { class: 'muted' }, help) : null); }
  function inp(obj, key, o) { o = o || {}; var i = h(o.rows ? 'textarea' : 'input', o.rows ? { rows: o.rows } : { type: o.type || 'text', maxlength: o.max || 200, min: o.min, max: o.maxv, placeholder: o.ph || '' }); i.value = obj[key] == null ? '' : obj[key]; i.addEventListener('input', function () { obj[key] = o.num ? (Number(i.value) || 0) : i.value; if (o.after) o.after(); persist(); }); return i; }
  function sel(obj, key, opts, after) { var s = h('select', {}, opts.map(function (o) { return h('option', { value: o[0] }, o[1]); })); s.value = String(obj[key]); s.addEventListener('change', function () { var v = s.value; obj[key] = v === 'true' ? true : v === 'false' ? false : v; if (after) after(); persist(); }); return s; }
  function chk(obj, key, label, after) { var c = h('input', { type: 'checkbox' }); c.checked = !!obj[key]; c.addEventListener('change', function () { obj[key] = c.checked; if (after) after(); persist(); }); return h('label', { class: 'qs-chk' }, c, ' ' + label); }
  function msg(text, cls) { return h('p', { class: cls || 'muted', 'aria-live': 'polite' }, text); }
  function setQuiz(x) { qz = x; pantauTab(); imp = null; picking = null; drawAll(); persist(); }

  // ---------- Video soal (YouTube / TikTok / Instagram) ----------
  function videoEditor(qq, changed) {
    var box = h('div', { class: 'qs-imged qs-vided' }), note = h('small', { class: 'muted', 'aria-live': 'polite' });
    function paint() {
      box.textContent = ''; var v = qq.video, link = h('input', { type: 'url', inputmode: 'url', maxlength: 500, placeholder: 'Tempel tautan YouTube, TikTok, atau Instagram', 'aria-label': 'Tautan video' });
      if (v) {
        var cap = h('input', { type: 'text', maxlength: 200, placeholder: 'Keterangan video (opsional)', 'aria-label': 'Keterangan video' }); cap.value = v.caption || ''; cap.addEventListener('input', function () { v.caption = cap.value; changed(); });
        box.append(h('p', { class: 'qs-vinfo' }, h('b', {}, QS.VIDEO_PROVIDERS[v.provider]), ' · ' + (v.kind ? v.kind + '/' : '') + v.id + (v.start ? ' · mulai detik ke-' + v.start : '')), cap, h('div', { class: 'acts' }, K.btn('Hapus video', function () { delete qq.video; changed(); paint(); })));
      }
      box.append(h('div', { class: 'acts' }, link, K.btn(v ? 'Ganti video' : 'Pasang video', function () {
        var r = QS.videoParse(link.value); if (!r.ok) { note.textContent = r.msg; return; }
        r.video.caption = v ? v.caption : ''; qq.video = r.video; note.textContent = ''; changed(); paint();
      })), note, h('small', { class: 'muted' }, 'Video diputar di dalam kuis dan terkunci di sana (tanpa tombol keluar ke aplikasi lain). Murid perlu internet dan membuka kuis lewat tautan https. Bagian Instagram hanya untuk postingan publik.'));
    }
    paint(); var d = h('details', {}, h('summary', {}, qq.video ? 'Video (terpasang)' : 'Tambah video'), box); d.open = !!qq.video; return d;
  }

  function audioEditor(qq, changed) {
    var box = h('div', { class: 'qs-imged' }), S = window.EDU_SUARA, a = qq.audio || {}, awal = (window.JALUR_PROMPT.baca({ mapel: qz.quiz.subject }).bahasa || {}).kode || 'id-ID';
    var teks = h('textarea', { rows: 3, maxlength: 1500, placeholder: 'Contoh: Hello, my name is Ana. I live near the market.', 'aria-label': 'Teks yang dibacakan' }), bhs = h('select', { 'aria-label': 'Bahasa suara' }), buka = h('input', { type: 'checkbox' }), coba = h('div', {});
    var pakai = a.lang || awal, daftar = S.BAHASA.some(function (b) { return b[0] === pakai; }) ? S.BAHASA : S.BAHASA.concat([[pakai, pakai]]);
    daftar.forEach(function (b) { bhs.append(h('option', { value: b[0] }, b[1])); });
    teks.value = a.text || ''; bhs.value = pakai; buka.checked = !!a.show;
    function lihat() { S.henti(); coba.textContent = ''; if (qq.audio) coba.append(S.blok(qq.audio, { btn: 'btn', label: 'Coba audio' })); }
    function simpan() { var r = QS.audioInfo({ text: teks.value, lang: bhs.value, show: buka.checked }); if (r) qq.audio = r; else delete qq.audio; lihat(); changed(); }
    teks.addEventListener('input', simpan); bhs.addEventListener('change', simpan); buka.addEventListener('change', simpan); lihat();
    box.append(field('Teks yang dibacakan', teks), field('Bahasa suara', bhs), h('label', { class: 'qs-chk' }, buka, ' Murid boleh membuka teks audio'), coba, h('small', { class: 'muted' }, 'Suara dibacakan peramban murid, tanpa unggah berkas. Kosongkan teks untuk menghapus.'));
    var d = h('details', {}, h('summary', {}, qq.audio ? 'Listening (terpasang)' : 'Tambah listening'), box); d.open = !!qq.audio; return d;
  }

  // ---------- Tab: Manual ----------
  function textIn(obj, key, ph, max, after) { var t = h('input', { type: 'text', maxlength: max || 500, placeholder: ph || '', 'aria-label': ph || '' }); t.value = obj[key] == null ? '' : obj[key]; t.addEventListener('input', function () { obj[key] = t.value; if (after) after(); }); return t; }

  // Pilihan ganda & pilihan ganda kompleks: satu editor, beda kontrol kunci (radio / kotak centang).
  function optionsEditor(qq, changed) {
    var multi = qq.type === 'multiple_select', box = h('div', { class: 'qs-opts' });
    function paint() {
      box.textContent = '';
      qq.options.forEach(function (o) {
        var t = textIn(o, 'text', 'Pilihan ' + o.id, 500, persist);
        var k = h('input', { type: multi ? 'checkbox' : 'radio', name: 'c' + qq.id, 'aria-label': 'Jawaban benar: ' + o.id }); k.checked = qq.answer_key.indexOf(o.id) > -1;
        k.addEventListener('change', function () {
          if (multi) qq.answer_key = qq.options.map(function (x) { return x.id; }).filter(function (id) { return id === o.id ? k.checked : qq.answer_key.indexOf(id) > -1; }); else qq.answer_key = [o.id];
          qq.review = false; changed();
        });
        box.append(h('div', { class: 'opt' }, k, h('b', {}, o.id + '.'), t));
      });
      var more = K.btn('+ Pilihan', function () { if (qq.options.length >= 8) return; qq.options.push({ id: QS.LETTERS[qq.options.length], text: '' }); persist(); drawAll(); }), less = K.btn('− Pilihan', function () { if (qq.options.length <= 2) return; var rm = qq.options.pop(); qq.answer_key = qq.answer_key.filter(function (id) { return id !== rm.id; }); persist(); drawAll(); });
      more.disabled = qq.options.length >= 8; less.disabled = qq.options.length <= 2;
      box.append(h('div', { class: 'acts' }, more, less), h('small', { class: 'muted' }, multi ? 'Centang semua jawaban yang benar (boleh lebih dari satu). Murid harus memilih persis semuanya agar benar.' : 'Pilih bulatan pada jawaban yang benar.'));
    }
    paint(); return box;
  }

  // Menjodohkan: satu baris per pasangan (kiri, kanan benar). Murid melihat sisi kanan dalam urutan acak.
  function pairsEditor(qq, changed) {
    var box = h('div', { class: 'qs-pairs' });
    function paint() {
      box.textContent = '';
      box.append(h('div', { class: 'qs-pair qs-pair-h' }, h('b', {}, 'Kiri (pernyataan)'), h('b', {}, 'Kanan (pasangan benar)'), h('span')));
      qq.pairs.forEach(function (pr, k) {
        var rm = K.btn('✕', function () { if (qq.pairs.length <= 2) return; qq.pairs.splice(k, 1); changed(); paint(); }); rm.setAttribute('aria-label', 'Hapus pasangan ' + (k + 1)); rm.disabled = qq.pairs.length <= 2;
        box.append(h('div', { class: 'qs-pair' }, textIn(pr, 'left', 'Kiri ' + (k + 1), 200, changed), textIn(pr, 'right', 'Kanan ' + (k + 1), 200, changed), rm));
      });
      var add = K.btn('+ Pasangan', function () { if (qq.pairs.length >= 10) return; qq.pairs.push({ left: '', right: '' }); changed(); paint(); }); add.disabled = qq.pairs.length >= 10;
      var bulk = h('textarea', { rows: 4, placeholder: 'Satu pasangan per baris, contoh:\nKucing = Cat\nAnjing = Dog', 'aria-label': 'Tempel banyak pasangan' }), bn = h('small', { class: 'muted', 'aria-live': 'polite' });
      var det = h('details', {}, h('summary', {}, 'Tempel banyak pasangan sekaligus'), bulk, h('div', { class: 'acts' }, K.btn('Ganti pasangan dengan isi ini', function () { var r = QS.parsePairs(bulk.value); if (r.length < 2) { bn.textContent = 'Tulis minimal 2 baris dengan tanda = (contoh: Kucing = Cat).'; return; } qq.pairs = r; changed(); paint(); })), bn);
      box.append(h('div', { class: 'acts' }, add), det, h('small', { class: 'muted' }, 'Tulis pasangan yang benar di setiap baris. Maksimal 10 pasangan. Nilai dihitung per pasangan yang tepat.'));
    }
    paint(); return box;
  }

  function answerEditor(qq, changed) {
    if (qq.type === 'multiple_choice' || qq.type === 'multiple_select') return optionsEditor(qq, changed);
    if (qq.type === 'matching') return pairsEditor(qq, changed);
    if (qq.type === 'true_false') { var s1 = h('select', {}, h('option', { value: 'true' }, 'Pernyataan benar'), h('option', { value: 'false' }, 'Pernyataan salah')); s1.value = qq.answer_key[0] || 'true'; s1.addEventListener('change', function () { qq.answer_key = [s1.value]; changed(); }); return field('Kunci', s1); }
    if (qq.type === 'essay') { var ta = h('textarea', { rows: 3, maxlength: 1000, placeholder: 'Contoh: memuat 3 ciri utama, memakai bahasa baku' }); ta.value = qq.answer_key[0] || ''; ta.addEventListener('input', function () { qq.answer_key = ta.value.trim() ? [ta.value] : []; changed(); }); return field('Pedoman penilaian (opsional)', ta, 'Soal uraian tidak dinilai otomatis: murid mengetik jawaban, guru yang menilai. Pedoman ini tampil di pembahasan murid.'); }
    var a = h('input', { type: 'text', maxlength: 600, placeholder: 'Contoh: kucing; cat' }); a.value = qq.answer_key.join('; '); a.addEventListener('input', function () { qq.answer_key = a.value.split(';').map(function (x) { return x.trim(); }).filter(Boolean); changed(); });
    return field('Jawaban yang diterima (pisahkan dengan ;)', a, 'Huruf besar/kecil dan aksen tidak dibedakan.');
  }

  function card(qq, i) {
    function changed() { persist(); drawStatus(); }
    var hasOptImg = (qq.options || []).some(function (o) { return o.image; }), isOpt = qq.type === 'multiple_choice' || qq.type === 'multiple_select';
    var optImgs = isOpt ? h('details', {}, h('summary', {}, hasOptImg ? 'Gambar pada pilihan (terpasang)' : 'Gambar pada pilihan'), qq.options.map(function (o) { return h('div', {}, h('small', { class: 'muted' }, 'Pilihan ' + o.id), window.QSImages.editor(o, K, qz, changed)); })) : null;
    if (optImgs) optImgs.open = hasOptImg;
    var more = h('details', { class: 'qs-extra' }, h('summary', {}, 'Tambahan: listening, gambar, video, pembahasan, skor'), audioEditor(qq, changed), window.QSImages.editor(qq, K, qz, changed), videoEditor(qq, changed), optImgs,
      field('Pembahasan (opsional)', inp(qq, 'explanation', { rows: 2, max: 2000 })), h('div', { class: 'acts' }, qq.type === 'essay' ? null : field('Skor soal', inp(qq, 'points', { type: 'number', num: true, min: 0, maxv: 100 })), field('Bagian (opsional)', inp(qq, 'section', { max: 120 }))));
    more.open = !!(qq.audio || qq.image || qq.video || hasOptImg || qq.explanation || qq.section || (qq.type !== 'essay' && Number(qq.points) !== 1));
    var body = [field('Pertanyaan', inp(qq, 'prompt', { rows: 3, max: 2000, after: drawStatus })), answerEditor(qq, changed), more];
    var flag = qq.review ? h('div', { class: 'qs-warn' }, 'Perlu ditinjau: ' + (qq.notes.join(' ') || 'hasil impor ambigu') + ' ', K.btn('Sudah saya tinjau', function () { qq.review = false; qq.notes = []; persist(); drawAll(); })) : null;
    return h('div', { class: 'qcard' + (qq.review ? ' qs-review' : '') }, h('div', { class: 'hd2' }, h('b', {}, (i + 1) + '. ' + QS.TYPES[qq.type]), h('span', {}, K.btn('↑', function () { move(i, -1); }), ' ', K.btn('↓', function () { move(i, 1); }), ' ', K.btn('Duplikat', function () { var c = JSON.parse(JSON.stringify(qq)); c.id = QS.uid('q'); qz.questions.splice(i + 1, 0, c); persist(); drawAll(); }), ' ', K.btn('Hapus', function () { if (qq.prompt.trim() && !confirm('Hapus soal ' + (i + 1) + '?')) return; qz.questions.splice(i, 1); persist(); drawAll(); }))), flag, body);
  }
  function move(i, d) { var j = i + d; if (j < 0 || j >= qz.questions.length) return; var t = qz.questions[i]; qz.questions[i] = qz.questions[j]; qz.questions[j] = t; persist(); drawAll(); }

  // Bentuk Tes: centang satu atau lebih. Yang dicentang menentukan tombol "+ soal" yang muncul.
  function formPicker() {
    var cur = QS.formsOf(qz), counts = {}, grid = h('div', { class: 'qs-forms' });
    qz.questions.forEach(function (x) { counts[x.type] = (counts[x.type] || 0) + 1; });
    QS.FORMS.forEach(function (t) {
      var c = h('input', { type: 'checkbox' }); c.checked = cur.indexOf(t) > -1;
      c.addEventListener('change', function () { var f = QS.formsOf(qz).filter(function (x) { return x !== t; }); if (c.checked) f.push(t); qz.quiz.forms = QS.FORMS.filter(function (x) { return f.indexOf(x) > -1; }); persist(); drawAll(); });
      grid.append(h('label', { class: 'qs-chk qs-form' }, c, QS.TYPES[t]));
    });
    var have = QS.FORMS.concat(['true_false']).filter(function (t) { return counts[t]; }).map(function (t) { return QS.TYPES[t] + ' ' + counts[t]; }).join(' · ');
    return h('div', { class: 'qs-formbox' }, h('div', { class: 'qs-formhead' }, h('b', {}, 'Bentuk Tes'), h('small', {}, 'Centang lebih dari satu bila tesnya campuran')), h('div', {}, grid, h('p', { class: 'muted qs-have' }, 'Soal saat ini: ' + (have || '—'))));
  }
  function addQuestion(t) {
    qz.questions.push(QS.blankQuestion(t)); persist(); drawAll();
    var cards = bd.querySelectorAll('.qcard'), last = cards[cards.length - 1];
    if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); var f = last.querySelector('textarea'); if (f) f.focus({ preventScroll: true }); }
  }
  function addBar() {
    var f = QS.formsOf(qz);
    if (!f.length) return h('p', { class: 'muted' }, 'Centang minimal satu Bentuk Tes di atas untuk menambah soal.');
    return h('div', { class: 'qs-addbar' }, h('b', {}, 'Tambah soal:'), f.map(function (t) { return K.btn('+ ' + QS.TYPES[t], function () { addQuestion(t); }, 'btn-sky'); }));
  }
  function aturSoal() {
    var m = qz.quiz, durI = h('input', { type: 'number', min: 0, max: 240 }); durI.value = Math.round(m.duration_seconds / 60); durI.addEventListener('input', function () { m.duration_seconds = Math.min(240, Math.max(0, Number(durI.value) || 0)) * 60; persist(); });
    return [
      h('div', { class: 'acts' }, field('Durasi (menit, 0 = tanpa batas)', durI), field('Batas percobaan (0 = tidak dibatasi)', inp(m, 'attempt_limit', { type: 'number', num: true, min: 0, maxv: 99 }))),
      h('div', { class: 'acts' }, chk(m, 'shuffle', 'Acak urutan soal'), chk(m, 'show_explanation', 'Tampilkan pembahasan setelah dikumpulkan')),
      formPicker()];
  }
  function manualTab() {
    return [qz.questions.length ? null : addBar(),
      qz.questions.length ? qz.questions.map(card) : h('p', { class: 'muted' }, 'Belum ada soal. Tambahkan dengan tombol di atas, atau pilih tab Template, Excel / File, atau Markdown.'),
      qz.questions.length ? addBar() : null];
  }
  var tplEl = null, tplOut = null;
  function templateTab() {
    if (!tplEl) {
      tplOut = h('div', { class: 'qs-tplout', tabindex: '-1' });
      tplEl = window.EDU_TPL.panel('quiz-studio', function (d) {
        var r = QS.parseMarkdown(String(d.md || '').slice(0, 60000));
        tplOut.textContent = '';
        if (!r.questions.length) { tplOut.append(msg('Template ini tidak berisi soal yang bisa dibaca.', 'bad')); return; }
        tplOut.append(h('p', {}, h('b', {}, 'Template dipilih: '), String(d.judul || r.title || '')), previewBox(r, function (rep) {
          var m = qz.quiz; if (!m.title) m.title = String(d.judul || r.title || '').slice(0, 120); if (!m.subject) m.subject = String(d.mapel || '').slice(0, 80); if (!m.class_label) m.class_label = String(d.kelas || '').slice(0, 60);
          tplOut.textContent = ''; applyImport(r, rep);
        }));
        tplOut.scrollIntoView({ behavior: 'smooth', block: 'center' }); tplOut.focus({ preventScroll: true });
      });
    }
    return [h('p', { class: 'muted' }, 'Template kuis dari Pustaka sesuai Kurikulum Merdeka. Pilih satu, periksa ringkasannya, lalu tambahkan ke kuis ini atau ganti semua soal.'), tplOut, tplEl];
  }

  // ---------- Tab: Import / Markdown ----------
  function previewBox(r, apply) {
    var rev = r.questions.filter(function (x) { return x.review; }).length, cnt = {}; r.questions.forEach(function (x) { cnt[x.type] = (cnt[x.type] || 0) + 1; });
    var box = h('div', { class: 'qs-prev' }, h('b', {}, 'Terdeteksi: ' + r.questions.length + ' soal (' + (Object.keys(cnt).map(function (t) { return cnt[t] + ' ' + QS.TYPES[t].toLowerCase(); }).join(', ') || '-') + ')'), h('p', {}, r.questions.filter(function (x) { return x.explanation; }).length + ' soal punya pembahasan; ' + r.questions.filter(function (x) { return x.answer_key.length; }).length + ' soal punya kunci.' + (rev ? ' ' + rev + ' soal perlu ditinjau.' : '')));
    if (r.warnings && r.warnings.length) box.append(h('ul', { class: 'qs-warn' }, r.warnings.slice(0, 30).map(function (w) { return h('li', {}, w); })));
    if (r.questions.length) box.append(h('div', { class: 'acts' }, K.btn('Tambahkan ke kuis ini', function () { apply(false); }, 'btn-sky'), K.btn('Ganti semua soal', function () { if (!qz.questions.length || confirm('Ganti seluruh soal kuis ini?')) apply(true); }), h('small', { class: 'muted' }, 'Soal bertanda perlu ditinjau tidak dapat diterbitkan sebelum Anda memeriksanya di tab Buat Manual.')));
    return box;
  }
  function applyImport(r, replace) { if (r.title && !qz.quiz.title) qz.quiz.title = r.title; var fm = QS.formsOf(qz); if (replace) qz.questions = []; r.questions.forEach(function (x) { x.id = QS.uid('q'); qz.questions.push(x); if (QS.FORMS.indexOf(x.type) > -1 && fm.indexOf(x.type) < 0) fm.push(x.type); }); qz.quiz.forms = QS.FORMS.filter(function (t) { return fm.indexOf(t) > -1; }); imp = null; mdText = ''; tab = 'manual'; persist(); drawAll(); }
  function importTab() {
    var file = h('input', { type: 'file', accept: '.docx,.xlsx,.csv,.txt,.md,.markdown,.json,.pdf', 'aria-label': 'Pilih berkas kuis' }), box = h('div', {});
    file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; box.textContent = ''; box.append(msg('Membaca ' + f.name + '...')); QS.importFile(f).then(function (r) { box.textContent = ''; if (r.backup) return pulihkan(r).then(function (t) { box.append(msg(t)); }); imp = r; box.append(h('p', { class: 'muted' }, 'Format terbaca: ' + r.format), previewBox(r, function (rep) { if (r.whole && rep) { var w = r.whole; w.quiz.id = QS.uid('quiz'); setQuiz(w); tab = 'manual'; drawAll(); } else applyImport(r, rep); })); }, function (e) { box.textContent = ''; box.append(msg(QS.pesanImpor(e), 'bad')); }); });
    return [h('p', {}, 'Format didukung: DOCX, XLSX, CSV, TXT, Markdown, JSON. File diproses di perangkat Anda; tidak diunggah.'), field('Pilih berkas', file), h('div', { class: 'acts' }, K.btn('Unduh template CSV/Excel', function () { K.download('template-kuis.csv', 'text/csv', QS.csvTemplate()); })), box,
      h('details', {}, h('summary', {}, 'Catatan format'), h('ul', {}, h('li', {}, 'XLSX/CSV: kolom question, type, option_a sampai option_d, answer, explanation, points, pairs. type: multiple_choice, multiple_select, matching, short_answer, essay.'), h('li', {}, 'Pilihan ganda kompleks: answer berisi beberapa huruf, contoh A;C. Menjodohkan: kolom pairs, contoh Kucing=Cat; Anjing=Dog.'), h('li', {}, 'DOCX/TXT: ikuti aturan Markdown (tab sebelah): nomor soal, opsi A./B., baris ANSWER:.'), h('li', {}, 'PDF belum didukung: salin teksnya ke tab Markdown. PDF pindaian butuh OCR dan wajib diperiksa manual.')))];
  }
  var EXAMPLE = '# Kuis Bahasa Inggris\n## Descriptive Text\n### 1. What is the purpose of descriptive text?\nA. To entertain readers\nB. To describe a person or place\nC. To explain a process\nD. To retell past events\nANSWER: B\nEXPLANATION: Descriptive text describes a particular subject.\n\n### 2. Which sentences use simple present tense?\nA. She reads a book\nB. He is running\nC. They play football\nANSWER: A, C\n\n### 3. Match the word with its meaning.\nPAIR: Big = Besar\nPAIR: Small = Kecil\nPAIR: Fast = Cepat\n\n### 4. Capital city of France?\nANSWER: Paris\n\n### 5. Describe your best friend.\nTYPE: essay\nANSWER: Pedoman: ada ciri fisik dan sifat';
  function markdownTab() {
    var ta = h('textarea', { rows: 12, placeholder: 'Tempel atau ketik soal di sini', 'aria-label': 'Teks Markdown kuis' }), box = h('div', {}); ta.value = mdText;
    function parse() { mdText = ta.value; box.textContent = ''; if (!mdText.trim()) return; var r = QS.parseMarkdown(window.JALUR_PROMPT.bersih(mdText)); box.append(previewBox(r, function (rep) { applyImport(r, rep); })); }
    ta.addEventListener('input', function () { clearTimeout(ta._t); ta._t = setTimeout(parse, 300); }); parse();
    return [field('Teks soal', ta), h('div', { class: 'acts' }, K.btn('Isi contoh', function () { ta.value = EXAMPLE; parse(); })), box,
      h('details', {}, h('summary', {}, 'Aturan penulisan'), h('ul', {}, h('li', {}, '# Judul kuis; ## Nama bagian (opsional).'), h('li', {}, 'Soal diawali nomor: "1." / "1)" / "### 1.". Opsi diawali "A." "B." (boleh dalam satu baris).'), h('li', {}, 'ANSWER: B (pilihan ganda), ANSWER: A, C (pilihan ganda kompleks), ANSWER: jawaban1; jawaban2 (isian singkat).'), h('li', {}, 'Menjodohkan: tulis satu baris PAIR: kiri = kanan untuk setiap pasangan.'), h('li', {}, 'Listening: tulis satu baris AUDIO: teks yang dibacakan | Bahasa: en-GB di bawah pertanyaan. Kode lain: id-ID, ar-SA.'), h('li', {}, 'Uraian: tulis TYPE: essay. ANSWER: boleh diisi sebagai pedoman penilaian (opsional).'), h('li', {}, 'EXPLANATION: pembahasan sampai soal berikutnya. POINTS: 2 untuk skor.'), h('li', {}, 'Kunci yang tidak cocok atau hilang ditandai "perlu ditinjau" dan tidak akan diterbitkan sebelum Anda memeriksanya.')))];
  }

  // ---------- Tab: Bank ----------
  function bankTab() {
    var s = h('input', { type: 'text', placeholder: 'Cari judul atau mata pelajaran', 'aria-label': 'Cari kuis' }), list = h('div', {}), file = h('input', { type: 'file', accept: '.json', class: 'sr', 'aria-label': 'Impor kuis JSON' }); s.value = q;
    function paint() {
      list.textContent = ''; var items = bank.filter(function (b) { var t = (b.quiz.title + ' ' + b.quiz.subject + ' ' + b.quiz.class_label).toLowerCase(); return !q || t.indexOf(q.toLowerCase()) > -1; }).sort(function (a, b) { return String(b.quiz.updated_at).localeCompare(a.quiz.updated_at); });
      if (!items.length) return list.append(h('p', { class: 'muted' }, 'Belum ada kuis tersimpan yang cocok.'));
      var groups = {}; items.forEach(function (b) { var g = b.quiz.subject || 'Tanpa mata pelajaran'; (groups[g] = groups[g] || []).push(b); });
      Object.keys(groups).sort().forEach(function (g) { list.append(h('h3', {}, g)); groups[g].forEach(function (b) {
        list.append(h('div', { class: 'rowx' }, h('b', {}, b.quiz.title || '(tanpa judul)'), h('small', { class: 'muted' }, b.questions.length + ' soal · diperbarui ' + String(b.quiz.updated_at).slice(0, 10) + (b.quiz.id === qz.quiz.id ? ' · sedang dibuka' : '')),
          h('div', { class: 'acts' }, K.btn('Buka', function () { flush().then(allQuizzes).then(function (l) { setQuiz((l || []).filter(function (x) { return x.quiz.id === b.quiz.id; })[0] || b); tab = 'manual'; drawAll(); }); }), K.btn('Duplikat', function () { var c = JSON.parse(JSON.stringify(b)); c.quiz.id = QS.uid('quiz'); c.quiz.title += ' (salinan)'; c.quiz.registered_hash = ''; putQuiz(c).then(refreshBank); }), K.btn('Ekspor JSON', function () { K.download((b.quiz.title || 'kuis').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json', 'application/json', JSON.stringify(b, null, 2)); }), K.btn('Hapus', function () { if (b.quiz.id === qz.quiz.id) return alert('Kuis yang sedang dibuka tidak dapat dihapus. Buka kuis lain dahulu.'); if (confirm('Hapus kuis "' + b.quiz.title + '" dari perangkat ini?')) delQuiz(b.quiz.id).then(refreshBank); }))));
      }); });
    }
    s.addEventListener('input', function () { q = s.value; paint(); });
    file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; file.value = ''; QS.importFile(f).then(function (r) { if (r.backup) return pulihkan(r).then(function (t) { alert(t); }); if (!r.whole) { alert('Untuk berkas selain JSON, pakai tab Excel / File.'); return; } r.whole.quiz.id = QS.uid('quiz'); return putQuiz(r.whole).then(refreshBank); }).catch(function (e) { alert(QS.pesanImpor(e)); }); });
    paint();
    return [h('div', { class: 'acts' }, K.btn('+ Kuis baru', function () { flush().then(function () { setQuiz(QS.blankQuiz()); tab = 'manual'; drawAll(); }); }, 'btn-sky'), K.btn('Impor JSON', function () { file.click(); }), file, K.btn('Cadangkan semua (JSON)', function () { K.download('cadangan-quiz-studio.json', 'application/json', JSON.stringify({ backup: true, quizzes: bank }, null, 2)); })), field('Cari', s), list,
      h('p', { class: 'privacy' }, 'Kuis tersimpan hanya di peramban ini (' + (idb ? 'IndexedDB' : 'localStorage') + ') dan tidak tersinkron antarperangkat. Menghapus data situs akan menghapus kuis; ekspor JSON secara berkala.')];
  }
  function pulihkan(r) {
    return flush().then(allQuizzes).then(function (l) {
      var ada = {}, baru = [], beda = [], sama = 0; (l || []).forEach(function (x) { ada[x.quiz.id] = x; });
      r.backup.forEach(function (x) { var y = ada[x.quiz.id]; if (!y) { baru.push(x); ada[x.quiz.id] = x; } else if (isiKuis(QS.normalize(y).quiz || y) === isiKuis(x)) sama++; else beda.push(x); });
      var ganti = beda.length > 0 && confirm(beda.length + ' kuis di cadangan sudah ada di perangkat ini dengan isi yang berbeda.\n\nOK: ganti dengan isi cadangan.\nBatal: simpan isi cadangan sebagai salinan, kuis yang sekarang tetap ada.');
      var kini = null, salinan = 0;
      beda.forEach(function (x) { if (ganti) { if (x.quiz.id === qz.quiz.id) kini = x; } else { x.quiz.id = QS.uid('quiz'); x.quiz.title = (x.quiz.title || 'Kuis') + ' (dari cadangan)'; x.quiz.registered_hash = ''; salinan++; } });
      return baru.concat(beda).reduce(function (p, x) { return p.then(function () { return putQuiz(x); }); }, Promise.resolve()).then(refreshBank).then(function () {
        if (kini) setQuiz(kini);
        var t = []; if (baru.length) t.push(baru.length + ' kuis dipulihkan'); if (ganti) t.push(beda.length + ' kuis diganti'); if (salinan) t.push(salinan + ' kuis disimpan sebagai salinan'); if (sama) t.push(sama + ' kuis sudah sama'); if (r.dilewati) t.push(r.dilewati + ' kuis rusak dilewati');
        return t.join(', ') + '. Buka dari tab Bank Soal.';
      });
    });
  }
  function refreshBank() { return allQuizzes().then(function (l) { bank = l || []; if (tab === 'bank') drawAll(); }); }

  // ---------- Pengaturan + Publikasi ----------
  function settingsPanel() {
    var m = qz.quiz, g = m.exam_guard, c = m.collect, idn = m.identity, rep = m.report;
    var pol = sel(g, 'policy', [['relaxed', 'Santai: hanya mencatat'], ['standard', 'Standar: peringatan + catatan'], ['strict', 'Ketat: ambang peringatan lalu tindakan']], drawAll);
    var guard = h('div', {}, chk(g, 'enabled', 'Aktifkan Exam Guard (pencatatan aktivitas browser)', drawAll));
    if (g.enabled) guard.append(field('Mode', pol), g.policy === 'strict' ? h('div', { class: 'acts' }, field('Ambang peringatan', inp(g, 'warning_threshold', { type: 'number', num: true, min: 1, maxv: 20 })), field('Tindakan saat ambang tercapai', sel(g, 'action', [['warn_only', 'Peringatan saja'], ['freeze', 'Jeda 30 detik'], ['auto_submit', 'Kumpulkan otomatis']]))) : null, h('div', { class: 'acts' }, chk(g, 'block_clipboard', 'Batasi salin/tempel di area kuis'), chk(g, 'block_contextmenu', 'Batasi menu klik kanan')),
      h('p', { class: 'privacy' }, 'Exam Guard hanya mendeteksi dan mencatat: perpindahan halaman, kehilangan fokus, keluar layar penuh. Ia tidak mengunci perangkat dan tidak dapat mencegah aplikasi lain, split-screen, atau perangkat kedua. Satu kejadian bukan bukti kecurangan. Untuk ujian berisiko tinggi gunakan perangkat terkelola/kiosk.'));
    return h('details', { class: 'qs-set' }, h('summary', {}, 'Pengaturan pengerjaan, identitas, dan Exam Guard'), h('div', { class: 'acts' }, chk(idn, 'ask_class', 'Minta kelas'), chk(idn, 'ask_number', 'Minta nomor absen (opsional bagi murid)')), h('div', { class: 'acts' }, chk(rep, 'include_answers', 'Sertakan jawaban per soal di laporan'), chk(rep, 'include_event_timeline', 'Tampilkan kronologi aktivitas')), guard);
  }
  function drawStatus() { var el = K.$('#qs-issues'); if (!el) return; var is = QS.issues(qz); el.textContent = ''; var ims = QS.images(qz); var nvid = QS.videos(qz).length; if (nvid) el.append(h('p', { class: 'muted' }, nvid + ' soal berisi video. Murid perlu internet dan membuka kuis lewat tautan https.')); if (ims.length) el.append(h('p', { class: 'muted' }, ims.length + ' gambar, ' + (QS.imageTotal(qz) / 1048576).toFixed(1) + ' MB lokal.' + (ims.some(function (i) { return !/^data:/.test(i.src); }) ? ' Murid perlu internet untuk gambar dari tautan.' : ''))); if (!is.length) { el.append(h('p', { class: 'ok' }, 'Kuis siap diterbitkan: ' + qz.questions.length + ' soal.')); return; } el.append(h('p', { class: 'bad' }, is.length + ' hal perlu diperbaiki sebelum diterbitkan:'), h('ul', {}, is.slice(0, 8).map(function (i) { return h('li', {}, i.msg); }))); }
  function ready() { var is = QS.issues(qz); if (window.QSImages.broken(qz)) is.push({ msg: 'Ada gambar yang gagal dimuat.' }); if (is.length) { alert(is[0].msg + (is.length > 1 ? ' (dan ' + (is.length - 1) + ' lainnya)' : '')); return false; } return true; }

  function fetchText(u) { if (cache[u]) return Promise.resolve(cache[u]); return fetch(u).then(function (r) { if (!r.ok) throw new Error('Gagal memuat ' + u); return r.text(); }).then(function (t) { cache[u] = t; return t; }); }
  function exportHtml(cb, fail) {
    if (!ready()) return; var c = qz.quiz.collect, connected = c.mode === 'connected', nv = QS.videos(qz).length;
    if (nv && typeof cb !== 'function' && !confirm('Kuis ini memuat ' + nv + ' video. Video hanya dapat diputar bila kuis dibuka lewat tautan https (mis. postingan Blogger atau berkas yang Anda unggah ke hosting), tidak dari berkas HTML yang dibuka langsung di perangkat. Tetap unduh HTML?')) return;
    if (connected) { if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$|^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\/[a-z0-9]{24}$/.test(c.endpoint)) return alert('URL Web App belum valid. Selesaikan langkah Connected terlebih dahulu.'); if (qz.quiz.registered_hash !== QS.hash(qz)) return alert(window.EDU_RUANG ? 'Soal berubah sejak terakhir didaftarkan. Tekan "Daftarkan kuis ke cloud" dahulu.' : 'Soal berubah sejak terakhir didaftarkan ke Spreadsheet. Tekan "Daftarkan kuis ke Spreadsheet" dahulu.'); }
    Promise.all([fetchText('/tools/quiz-studio/core.js'), fetchText('/tools/quiz-studio/engine.js'), fetchText('/tools/quiz-studio/engine.css'), qz.questions.some(function (q) { return q.audio; }) ? fetchText('/tools/suara.js') : '']).then(function (f) {
      var pkg = QS.publicPackage(qz, !connected); if (!connected) pkg.quiz.collect = { mode: 'basic', whatsapp: c.whatsapp, group: c.group, email: c.email };
      var data = JSON.stringify(pkg).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
      var body = '<div id="app"></div>' + (f[3] ? '<script>' + f[3].replace(/<\/script/gi, '<\\/script') + '<\/script>' : '') + '<script>' + f[0].replace(/<\/script/gi, '<\\/script') + '<\/script><script>' + f[1].replace(/<\/script/gi, '<\\/script') + '<\/script><script>QSEngine.run(document.getElementById("app"), ' + data + ');<\/script>';
      var shell = window.ALUR.withKop(K.docShell(qz.quiz.title || 'Kuis', body).replace('</style>', f[2] + '</style>'));
      if (typeof cb === 'function') return cb(shell);
      if (shell.length > 8e6) alert('Berkas HTML cukup besar (' + (shell.length / 1048576).toFixed(1) + ' MB). Bisa lambat di ponsel lama.');
      K.download((qz.quiz.title || 'kuis').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.html', 'text/html', shell); K.ev('document_exported');
    }, function (e) { if (fail) fail(e); else alert(e.message); });
  }
  function preview() { if (!ready()) return; out.textContent = ''; var p = QS.publicPackage(qz, true); p.quiz.collect = { mode: 'basic' }; window.QSEngine.run(out, p, { preview: true }); out.scrollIntoView({ behavior: 'smooth' }); K.ev('tool_workflow_completed'); }
  function printView() {
    if (!ready()) return; out.textContent = ''; var o = h('div', {}), kop = window.ALUR.kopNode(); if (kop) o.append(kop); o.append(h('h1', {}, qz.quiz.title || 'Lembar Soal'), h('p', { class: 'muted' }, 'Nama: ____________________   Kelas: ______   Tanggal: ____________'));
    qz.questions.forEach(function (x, i) {
      o.append(h('p', {}, h('b', {}, (i + 1) + '. '), x.prompt)); if (x.audio) o.append(h('p', { class: 'muted' }, 'Simak teks yang dibacakan guru.')); if (x.image) o.append(h('img', { src: x.image.src, alt: x.image.caption, style: 'max-width:60%' })); if (x.video) o.append(h('p', { class: 'muted' }, 'Video (' + QS.VIDEO_PROVIDERS[x.video.provider] + '): ' + QS.videoWatchUrl(x.video) + (x.video.caption ? ' — ' + x.video.caption : '')));
      if (x.type === 'multiple_choice') o.append(h('ol', { type: 'A' }, x.options.map(function (p) { return h('li', {}, p.text, p.image ? h('img', { src: p.image.src, alt: p.image.caption, style: 'display:block;max-width:40%' }) : null); })));
      else if (x.type === 'multiple_select') { o.append(h('p', { class: 'muted' }, 'Pilih semua jawaban yang benar.'), h('ol', { type: 'A' }, x.options.map(function (p) { return h('li', {}, '☐ ' + p.text, p.image ? h('img', { src: p.image.src, alt: p.image.caption, style: 'display:block;max-width:40%' }) : null); }))); }
      else if (x.type === 'matching') { var mp = QS.matchParts(x), rights = mp.rights.slice().sort(function (a, b) { return QS.norm(a).localeCompare(QS.norm(b)); }); o.append(h('p', { class: 'muted' }, 'Tulis huruf pasangan yang tepat pada kotak.'), h('table', {}, h('tr', {}, h('th', {}, 'Pernyataan'), h('th', {}, 'Pasangan')), mp.lefts.map(function (l, k) { return h('tr', {}, h('td', {}, '[ ] ' + (k + 1) + '. ' + l), h('td', {}, rights[k] != null ? QS.LETTERS[k] + '. ' + rights[k] : '')); }))); }
      else if (x.type === 'true_false') o.append(h('p', {}, '☐ Benar     ☐ Salah'));
      else if (x.type === 'essay') o.append(h('p', {}, '______________________________________________'), h('p', {}, '______________________________________________'), h('p', {}, '______________________________________________'));
      else o.append(h('p', {}, 'Jawaban: ____________________'));
    });
    o.append(h('h2', { class: 'pb' }, 'Kunci jawaban'), h('ol', {}, qz.questions.map(function (x) { var k = QS.keyOf(x); return h('li', {}, x.type === 'essay' ? (k.length ? 'Pedoman: ' + k[0] : 'Dinilai guru') : x.type === 'matching' ? (function () { var mp = QS.matchParts(x), rights = mp.rights.slice().sort(function (a, b) { return QS.norm(a).localeCompare(QS.norm(b)); }); return mp.lefts.map(function (l, n) { var ix = rights.map(QS.norm).indexOf(QS.norm(k[n])); return (n + 1) + '=' + (ix > -1 ? QS.LETTERS[ix] : '?'); }).join(', '); })() : QS.keyText(x), x.explanation ? ' — ' + x.explanation : '', x.audio ? ' Teks audio: ' + x.audio.text : ''); })));
    out.append(o, h('div', { class: 'acts' }, K.btn('Cetak / simpan PDF', function () { K.ev('document_exported'); window.print(); }, 'btn-sky'), K.btn('Tutup pratinjau', function () { out.textContent = ''; })));
  }

  // ---------- Connected: wizard ----------
  function connectedPanel() {
    var c = qz.quiz.collect, status = h('p', { 'aria-live': 'polite', class: 'muted' }), token = h('input', { type: 'text', autocomplete: 'off', placeholder: 'Token admin dari sheet Readme' }), tk = K.load('edu.quizstudio.admintoken', ''); token.value = tk; token.addEventListener('input', function () { K.save('edu.quizstudio.admintoken', token.value.trim()); });
    var url = inp(c, 'endpoint', { max: 300, ph: 'https://script.google.com/macros/s/.../exec' });
    function post(body) { return fetch(c.endpoint, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); }); }
    var PRO = !!window.EDU_RUANG;
    if (PRO) url.placeholder = 'https://edu.rutusdev.com/api/edu/q/...';
    function endpointOk() { var v = c.endpoint.trim(); return PRO ? /^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\/[a-z0-9]{24}$/.test(v) : /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$|^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\/[a-z0-9]{24}$/.test(v); }
    function guard() { if (!endpointOk()) { status.textContent = PRO ? 'Alamat belum valid. Tempel alamat pengumpul cloud dari Akun → Ruang pengumpulan.' : 'URL belum valid. Pakai URL Web App Apps Script (berakhiran /exec) atau alamat pengumpul cloud dari halaman Akun.'; return false; } return true; }
    var steps = h('ol', { class: 'qs-steps' }, [
      'Buka Spreadsheet milik Anda (atau buat baru). Jangan bagikan kepada murid.', 'Pilih Ekstensi > Apps Script, hapus isi bawaan, lalu tempel kode resmi (tombol di bawah).', 'Jalankan fungsi setup() sekali dan beri otorisasi. Token admin muncul di sheet Readme.',
      'Terapkan > Deployment baru > jenis "Aplikasi web". Jalankan sebagai: Saya. Yang memiliki akses: Siapa saja. (Murid tidak perlu login; keamanan dijaga token pengerjaan.)', 'Salin URL aplikasi web (berakhiran /exec) ke kolom di bawah, tempel token admin, lalu Uji koneksi.', 'Tekan "Daftarkan kuis ke Spreadsheet" (mengirim kunci jawaban ke Sheet Anda), lalu unduh kuis HTML.'].map(function (t) { return h('li', {}, t); }));
    var cloud = h('p', { class: 'privacy' }, h('b', {}, 'Ingin tanpa Apps Script? '), 'Paket PRO mengumpulkan hasil otomatis: buka kuis di ', h('a', { href: '/akun/', target: '_blank', rel: 'noopener' }, 'ruang kerja PRO'), ', lalu tekan Buat tautan murid. Tidak perlu menyalin alamat atau token.');
    var ping = K.btn('Uji koneksi', function () { if (!guard()) return; status.textContent = 'Menguji...'; post({ action: 'adminPing', admin_token: token.value.trim() }).then(function (r) { status.textContent = r.ok ? 'Terhubung ke pengumpul cloud.' : 'Gagal: ' + (r.message || r.code); }, function () { status.textContent = 'Tidak dapat terhubung. Periksa alamat pengumpul dan koneksi internet.'; }); });
    var reg = K.btn('Daftarkan kuis ke cloud', function () { if (!guard() || !ready()) return; var snap = QS.hash(qz), ver = qz.quiz.registered_hash && qz.quiz.registered_hash !== snap ? qz.quiz.version + 1 : qz.quiz.version; status.textContent = 'Mendaftarkan...'; var cfg = QS.configForSheet(qz); cfg.quiz_version = ver; post({ action: 'registerQuiz', admin_token: token.value.trim(), config: cfg }).then(function (r) { if (r.ok) { qz.quiz.version = ver; qz.quiz.registered_hash = snap; persist(); status.textContent = 'Terdaftar (' + r.registered + ' soal, versi ' + ver + '). Sekarang unduh kuis HTML.'; } else status.textContent = 'Gagal: ' + (r.message || r.code); }, function () { status.textContent = 'Tidak dapat terhubung ke server.'; }); }, 'btn-sky');
    if (PRO) return h('div', { class: 'qs-conn' }, h('p', { class: 'privacy' }, h('b', {}, 'Pro Cloud: '), 'tidak perlu membuat pengumpul atau menyalin alamat. Tekan "Buat tautan murid" di bawah; kuis didaftarkan otomatis dan hasil murid masuk ke ', h('a', { href: '/akun/#pengumpul', target: '_top' }, 'Ruang pengumpulan'), ' serta Rekap di bawah.'), status,
      h('p', { class: 'privacy' }, 'Pro Cloud: kunci jawaban disimpan di server dan tidak ada di lembar murid; nilai dihitung di server. Murid memerlukan internet saat mulai dan saat mengumpulkan. Rekap bisa diunduh sebagai PDF, Excel, atau CSV di bawah.'));
    return h('div', { class: 'qs-conn' }, cloud, h('p', { class: 'muted' }, 'Atau pakai Google Spreadsheet milik Anda:'), steps,
      h('div', { class: 'acts' }, K.btn('Salin kode Apps Script', function () { fetchText('/tools/quiz-studio/Code.gs').then(function (t) { K.copy(t).then(function (ok) { status.textContent = ok ? 'Kode disalin. Tempel di editor Apps Script.' : 'Gagal menyalin; gunakan Unduh Code.gs.'; }); }, function (e) { status.textContent = e.message; }); }), K.btn('Unduh Code.gs', function () { fetchText('/tools/quiz-studio/Code.gs').then(function (t) { K.download('Code.gs', 'text/plain', t); }); })),
      field('URL Web App (/exec) atau alamat pengumpul cloud PRO', url), field('Token admin (disimpan hanya di peramban ini, tidak pernah masuk berkas murid)', token),
      h('div', { class: 'acts' }, K.btn('Uji koneksi', function () { if (!guard()) return; status.textContent = 'Menguji...'; post({ action: 'adminPing', admin_token: token.value.trim() }).then(function (r) { status.textContent = r.ok ? 'Terhubung. Versi script ' + r.version + ', spreadsheet: ' + r.sheet + (String(r.version) < '2.1.0' ? '. Script ini versi lama: salin ulang kode terbaru agar pilihan ganda kompleks, menjodohkan, dan uraian dinilai benar.' : '') : 'Gagal: ' + (r.message || r.code); }, function () { status.textContent = 'Tidak dapat terhubung. Periksa URL, deployment ("Siapa saja"), dan koneksi internet.'; }); }),
        K.btn('Daftarkan kuis ke Spreadsheet', function () { if (!guard() || !ready()) return; var snap = QS.hash(qz), ver = qz.quiz.registered_hash && qz.quiz.registered_hash !== snap ? qz.quiz.version + 1 : qz.quiz.version; status.textContent = 'Mendaftarkan...'; var cfg = QS.configForSheet(qz); cfg.quiz_version = ver; var needNew = qz.questions.some(function (x) { return ['multiple_select', 'matching', 'essay'].indexOf(x.type) > -1; });
          (needNew ? post({ action: 'adminPing', admin_token: token.value.trim() }) : Promise.resolve({ ok: true, version: '9' })).then(function (pg) { if (pg.ok && String(pg.version) < '2.1.0') return { ok: false, message: 'Script Apps Script Anda masih versi lama dan belum bisa menilai pilihan ganda kompleks, menjodohkan, atau uraian. Salin ulang kode terbaru (tombol Salin kode Apps Script), tempel menggantikan kode lama, lalu Terapkan > Kelola deployment > Edit > Versi baru.' }; return post({ action: 'registerQuiz', admin_token: token.value.trim(), config: cfg }); }).then(function (r) { if (r.ok) { qz.quiz.version = ver; qz.quiz.registered_hash = snap; persist(); status.textContent = 'Terdaftar (' + r.registered + ' soal, versi ' + ver + '). Sekarang unduh kuis HTML.'; } else status.textContent = 'Gagal: ' + (r.message || r.code); }, function () { status.textContent = 'Tidak dapat terhubung ke server.'; }); }, 'btn-sky'),
        K.btn('Salin JSON kunci (manual)', function () { K.copy(JSON.stringify(QS.configForSheet(qz))).then(function (ok) { status.textContent = ok ? 'Disalin. Tempel pada sel answer_key di sheet QuizConfig jika pendaftaran otomatis gagal.' : 'Gagal menyalin.'; }); })), status,
      h('p', { class: 'privacy' }, 'Connected: kunci jawaban disimpan di Spreadsheet Anda dan tidak ada di berkas murid; nilai dihitung ulang oleh Apps Script. Kuota dan batas eksekusi Google berlaku. Murid memerlukan internet saat mulai dan saat mengumpulkan. Jika URL bocor: jalankan disableEndpoint() atau rotateAdminToken().'));
  }
  function proShare() {
    var C = window.EDU_CLOUD, PK = 'edu.quizstudio.pages', TK = 'edu.quizstudio.admintoken', RE = /^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\/([a-z0-9]{24})$/;
    if (!C || !C.share) return msg('Layanan cloud belum siap. Muat ulang ruang kerja.', 'privacy');
    function json(p, i) { return C.api(p, i).then(function (r) { return r.json(); }); }
    function post(body) { return fetch(qz.quiz.collect.endpoint, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); }); }
    function fresh() { var m = RE.exec(qz.quiz.collect.endpoint || ''); return json('collectors/' + m[1] + '/token', { method: 'POST' }).then(function (d) { K.save(TK, d.admin_token); return d.admin_token; }); }
    function col() {
      var c = qz.quiz.collect; c.mode = 'connected';
      return json('collectors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ auto: true, app: 'quiz-studio' }) })
        .then(function (d) { if (!d || !d.id) throw new Error((d && d.detail) || 'Pengumpul hasil belum bisa disiapkan.'); var ep = 'https://edu.rutusdev.com/api/edu/q/' + d.id; if (c.endpoint !== ep) { c.endpoint = ep; qz.quiz.registered_hash = ''; } K.save(TK, d.admin_token); persist(); return d.admin_token; });
    }
    function reg(tk, again) {
      var snap = QS.hash(qz); if (qz.quiz.registered_hash === snap) return Promise.resolve();
      var ver = qz.quiz.registered_hash ? qz.quiz.version + 1 : qz.quiz.version, cfg = QS.configForSheet(qz); cfg.quiz_version = ver;
      return post({ action: 'registerQuiz', admin_token: tk, config: cfg }).then(function (r) {
        if (r.ok) { qz.quiz.version = ver; qz.quiz.registered_hash = snap; persist(); return; }
        if (r.code === 'unauthorized' && !again) return fresh().then(function (t) { return reg(t, true); });
        throw new Error(r.message || 'Kuis belum bisa didaftarkan.');
      });
    }
    return C.share({
      title: function () { return qz.quiz.title || 'Kuis'; },
      get: function () { return K.load(PK, {})[qz.quiz.id] || null; },
      set: function (v) { var m = K.load(PK, {}); if (v) m[qz.quiz.id] = v; else delete m[qz.quiz.id]; K.save(PK, m); },
      text: function (u) { return 'Halo, silakan kerjakan kuis "' + (qz.quiz.title || 'Kuis') + '". Buka tautan ' + u + ' lalu kumpulkan jawaban di akhir kuis.'; },
      html: function (quiet) {
        if (quiet && (QS.issues(qz).length || window.QSImages.broken(qz))) return Promise.reject(new Error('batal'));
        if (!ready()) return Promise.reject(new Error('batal'));
        return col().then(reg).then(function () { return new Promise(function (ok, no) { exportHtml(ok, no); }); });
      }
    });
  }
  function proRecap() {
    var C = window.EDU_CLOUD; if (!C || !C.recap) return null;
    return C.recap({
      title: function () { return qz.quiz.title || 'kuis'; },
      ref: function () { return qz.quiz.id; },
      collector: function () { var m = /^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\/([a-z0-9]{24})$/.exec(qz.quiz.collect.endpoint || ''); return m ? m[1] : ''; },
      detail: function (r) { var a = (r.result || {}).answers || {}; return qz.questions.map(function (x, i) { return a[x.id] ? { q: (i + 1) + '. ' + x.prompt, a: [].concat(a[x.id]).join(', ') } : null; }).filter(Boolean); }
    });
  }
  function publishPanel() {
    var c = qz.quiz.collect, wrap = h('div', { class: 'qs-pub' });
    var modeSel = sel(c, 'mode', [['basic', 'Basic Manual (gratis, tanpa konfigurasi)'], ['connected', 'Connected: Google Spreadsheet milik Anda atau Pro Cloud']], drawAll);
    wrap.append(h('h2', {}, 'Terbitkan & kumpulkan hasil'), h('div', { id: 'qs-issues' }));
    if (c.mode === 'connected') wrap.append(connectedPanel());
    else wrap.append(h('div', { class: 'acts' }, field('Tautan grup WhatsApp (opsional)', inp(c, 'group', { max: 200, ph: 'https://chat.whatsapp.com/...' })), field('WhatsApp guru (opsional, mis. 628123456789)', inp(c, 'whatsapp', { max: 20, ph: '628...' })), field('Email guru (opsional)', inp(c, 'email', { type: 'email', max: 120 }))), h('p', { class: 'privacy' }, 'Basic: RUtusDev tidak menerima atau menyimpan jawaban murid. Murid mengirim laporan lewat WhatsApp, email, Bagikan, atau unduh file. Nilai dihitung di peramban murid dan kunci jawaban berada di berkas kuis sehingga dapat diperiksa; cocok untuk latihan dan penilaian formatif, bukan ujian berisiko tinggi.'));
    
    wrap.append(h('div', { class: 'acts' }, K.btn('Coba kuis (pratinjau)', preview, 'btn-sky'), window.EDU_RUANG ? null : K.btn('Unduh kuis interaktif (HTML)', exportHtml), K.btn('Cetak soal + kunci', printView), K.btn('Simpan JSON', function () { K.download((qz.quiz.title || 'kuis').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json', 'application/json', JSON.stringify(qz, null, 2)); })), h('p', { class: 'privacy' }, 'Sebelum membagikan: tingkat keamanan = ' + (c.mode === 'connected' ? 'lebih baik (penilaian di server, kunci tidak dikirim ke murid)' : 'dasar (penilaian di peramban murid)') + '. Exam Guard tidak menjamin perangkat terkunci.'));
    return wrap;
  }

  // ---------- Layar awal: pilih jenis implementasi ----------
  var MODE_NAME = { basic: 'Basic', connected: 'Connected', pro: 'Pro Cloud' };
  function modeKey() { return 'edu.quizstudio.v2.modepick.' + qz.quiz.id; }
  function needPick() { if (window.EDU_RUANG) { qz.quiz.collect.mode = 'connected'; return false; } return !qz.questions.length && !K.load(modeKey(), false); }
  function chooseMode(id) { qz.quiz.collect.mode = id; K.save(modeKey(), true); picking = false; tab = 'manual'; step = 'id'; flush(); drawAll(); window.scrollTo({ top: 0 }); }
  function pickCard(id, name, sub, lines, net, note) {
    var soon = false, cur = qz.quiz.collect.mode === id && K.load(modeKey(), false) && (id !== 'pro');
    return h('div', { class: 'qs-pick-card' + (soon ? ' soon' : '') + (cur ? ' cur' : '') },
      h('h3', {}, ({ basic: '1', connected: '2', pro: '3' })[id] + '. ' + name + (soon ? ' (segera hadir)' : '')), h('p', { class: 'qs-pick-sub' }, sub),
      h('ul', {}, lines.map(function (t) { return h('li', {}, t); })), h('p', { class: 'qs-pick-net' }, net),
      h('button', { type: 'button', class: 'btn ' + (soon ? 'btn-line' : 'btn-sky') + ' qs-pick-btn', 'data-mode': id, 'aria-disabled': soon ? 'true' : false, onclick: function () { if (soon) { note.textContent = 'Pro Cloud belum tersedia. Untuk sekarang pilih Basic atau Connected; jenis bisa diganti kapan saja lewat tombol Ganti jenis.'; return; } if (id === 'pro') { window.location.assign('/akun/?next=' + encodeURIComponent('/tools/quiz-studio/') + '&pilih=quiz'); return; } chooseMode(id); } }, soon ? 'Segera hadir' : id === 'pro' ? 'Masuk untuk Pro Cloud' : 'Pilih ' + name));
  }
  function chooser() {
    var note = h('p', { class: 'muted', 'aria-live': 'polite' }), back = K.load(modeKey(), false) ? K.btn('Kembali ke editor', function () { picking = false; drawAll(); }) : null;
    return [h('h2', {}, 'Pilih jenis implementasi kuis'), h('p', { class: 'muted' }, 'Tentukan dulu cara kuis dibagikan dan hasilnya dikumpulkan. Soal bisa dibuat setelah ini, dan jenis bisa diganti kapan saja.'),
      h('div', { class: 'qs-pick' },
        pickCard('basic', 'Basic', 'Paling mudah: langsung pakai, tanpa akun dan tanpa setup.', ['Kuis dibagikan sebagai file HTML atau tautan.', 'Murid mengirim hasil lewat WhatsApp, email, Bagikan, atau unduh file.', 'Kunci jawaban ada di dalam file, jadi cocok untuk latihan dan nilai harian, bukan ujian penting.'], 'Offline-friendly: murid boleh mengerjakan tanpa internet.', note),
        pickCard('connected', 'Connected', 'Hasil masuk otomatis ke Google Spreadsheet milik Anda.', ['Setup sekali lewat Google Apps Script (langkahnya dipandu di layar).', 'Kunci jawaban disimpan di Spreadsheet Anda, tidak ada di file murid; nilai dihitung ulang di server.', 'Lebih aman untuk ulangan, tetap gratis (kuota Google berlaku).'], 'Online: murid perlu internet saat mulai dan saat mengumpulkan.', note),
        pickCard('pro', 'Pro Cloud', 'Hasil masuk ke akun Rutusdev Edu, tanpa Apps Script.', ['Buka di ruang kerja PRO, tekan Buat tautan murid. Pengumpul hasil dibuat otomatis.', 'Nilai dihitung di server; kunci jawaban tidak ada di file murid.', 'Butuh paket PRO. Rekap hasil diunduh sebagai CSV dari halaman Akun; tombol Cloud di bilah atas ruang kerja PRO menyimpan bank soal ke akun.'], 'Online: murid perlu internet saat mulai dan saat mengumpulkan.', note)),
      note, h('div', { class: 'qs-net' }, h('h3', {}, 'Mode online dan offline, singkatnya'),
        h('p', {}, h('b', {}, 'Offline: '), 'murid mengerjakan tanpa internet setelah kuis diterima. File HTML bisa dibuka tanpa internet; tautan perlu internet sekali untuk dibuka. Cocok untuk sinyal lemah. Video dan gambar dari tautan tetap butuh internet.'),
        h('p', {}, h('b', {}, 'Online: '), 'murid tersambung ke server saat mulai dan saat mengumpulkan, sehingga hasil masuk otomatis dan kunci jawaban tidak dibawa murid. Jika sinyal buruk, murid tidak bisa mulai atau mengumpulkan.'),
        h('p', { class: 'muted' }, 'Ragu? Mulai dengan Basic; pindah ke Connected nanti tidak menghapus soal Anda.')), back];
  }
  function modeBar() {
    var m = qz.quiz.collect.mode;
    if (window.EDU_RUANG) return h('div', { class: 'qs-modebar' }, h('span', {}, 'Jenis implementasi: ', h('b', {}, 'Pro Cloud'), ' · Online, hasil masuk ke Akun (atur di bagian Terbitkan di bawah)'));
    return h('div', { class: 'qs-modebar' }, h('span', {}, 'Jenis implementasi: ', h('b', {}, MODE_NAME[m] || 'Basic'), ' · ', m === 'connected' ? 'Online (setup ada di bagian Terbitkan di bawah)' : 'Offline-friendly'), K.btn('Ganti jenis', function () { picking = true; drawAll(); }));
  }

  // ---------- Gambar utama ----------
  var step = 'id';
  function promptBox(excel) {
    var m = qz.quiz, J = window.JALUR_PROMPT, n = J.baca({ teks: cerita }).nSoal || 10;
    var ct = h('textarea', { rows: 4, maxlength: 2000, 'aria-label': 'Ceritakan kegiatan dan cara belajarnya', placeholder: 'Contoh: Ulangan siklus air setelah praktik menguapkan air. Murid suka soal cerita dan soal penalaran.' }), baca = h('p', { class: 'muted', role: 'status' }); ct.value = cerita;
    var out = h('textarea', { rows: 8, readonly: 'readonly', 'aria-label': 'Prompt AI' }), num = h('input', { type: 'number', min: 1, max: 50, value: n });
    function make() {
      var jl = J.baca({ teks: cerita, mapel: m.subject, kelas: m.class_label, topik: m.title }), rk = J.ringkas(jl, 'kuis');
      baca.textContent = 'Yang akan disusun: ' + rk.join(' · ') + '.';
      if (excel) jl.tautan = [];
      var arah = '\n\n' + (cerita.trim() ? 'CERITA GURU TENTANG KEGIATAN DAN CARA BELAJAR\n' + cerita.trim() + '\n\n' : '') + J.arah(jl, 'kuis');
      var fm = QS.formsOf(qz), nama = fm.map(function (t) { return QS.TYPES[t]; }), pg = fm.indexOf('multiple_choice') > -1, pk = fm.indexOf('multiple_select') > -1;
      var kepala = 'Anda penyusun soal kuis ' + (jl.asing ? 'Bahasa ' + jl.bahasa.nama + ' dengan petunjuk berbahasa Indonesia' : 'berbahasa Indonesia') + '. Kerjakan langsung tanpa bertanya balik; bila data kurang, buat asumsi yang wajar.\n\nTUGAS\nBuat tepat ' + n + ' soal untuk kuis ' + (m.title ? '"' + m.title + '"' : cerita.trim() ? 'dengan topik dari cerita guru di bawah (buat judulnya sendiri)' : 'dengan topik yang sesuai mata pelajaran (buat judulnya sendiri)') + ', mata pelajaran ' + (m.subject || '-') + ', kelas ' + (m.class_label || '-') + ', fase ' + (m.fase || '-') + ', ' + (m.school || 'sekolah -') + '.\nBentuk soal: ' + nama.join(', ') + '.\nCP/ATP:\n' + (m.cp || '- (sesuaikan dengan fase dan mapel)') + arah;
      var isi = '\n\nATURAN ISI\n- Pakai HANYA bentuk soal ini: ' + nama.join(', ') + '. Jangan memakai bentuk lain.' + (fm.length > 1 ? '\n- Bagi jumlah soal kira-kira rata di antara bentuk tersebut.' : '') + '\n- Bahasa baku sesuai jenjang. Urutkan dari mudah ke sulit.' + (pg ? '\n- Pilihan ganda: tepat 4 pilihan (A sampai D) dan tepat satu benar. Pengecoh harus masuk akal (miskonsepsi umum). Jangan pakai pilihan "semua benar", "semua salah", atau "A dan B".\n- Sebarkan kunci jawaban agar tidak menumpuk di satu huruf.' : '') + (pk ? '\n- Pilihan ganda kompleks: tepat 4 pilihan (A sampai D) dengan dua atau tiga jawaban benar.' : '') + '\n- Setiap soal wajib punya EXPLANATION (pembahasan) tepat satu kalimat yang menjelaskan alasan jawabannya, bukan mengulang kuncinya.\n- Jangan membuat gambar atau tautan gambar; guru menambahkannya sendiri.';
      if (excel) { out.value = kepala + isi + '\n\nFORMAT KELUARAN\nSaya melampirkan template CSV/Excel. Isi dengan kolom yang sama: question, type (' + fm.join(', ') + '), option_a sampai option_d, answer (huruf, mis. B atau A;C), explanation, points, pairs (mis. Kucing=Cat; Anjing=Dog)' + (jl.dengar ? ', audio (teks yang dibacakan, mis. Hello, I am Ana. | Bahasa: ' + J.kode(jl) + ')' : '') + '. Hapus baris contoh, lalu kembalikan sebagai file .xlsx atau .csv yang bisa saya unduh. Jangan menulis penjelasan tambahan.'; return; }
      var CONTOH = {
        multiple_choice: ['Pertanyaan pilihan ganda?\nA. Pilihan pertama\nB. Pilihan kedua\nC. Pilihan ketiga\nD. Pilihan keempat\nANSWER: B', 'Pilihan ganda memakai A. B. C. D. dan baris ANSWER: berisi satu huruf.'],
        multiple_select: ['Pertanyaan pilihan ganda kompleks (lebih dari satu benar)?\nA. Pilihan pertama\nB. Pilihan kedua\nC. Pilihan ketiga\nD. Pilihan keempat\nANSWER: A, C', 'Pilihan ganda kompleks: ANSWER: A, C.'],
        matching: ['Jodohkan pasangan yang tepat.\nPAIR: Kucing = Cat\nPAIR: Anjing = Dog', 'Menjodohkan: satu baris PAIR: kiri = kanan per pasangan (2 sampai 6 pasang).'],
        short_answer: ['Ibu kota Indonesia adalah ...\nANSWER: Jakarta', 'Isian singkat: tanpa pilihan, ANSWER: jawaban.'],
        essay: ['Jelaskan pengertian fotosintesis.\nTYPE: essay\nANSWER: Kunci jawaban singkat.', 'Uraian: tambah baris TYPE: essay dan ANSWER: kunci singkat.']
      };
      var contoh = fm.map(function (t, k) { return (k + 1) + '. ' + (jl.dengar && !k ? CONTOH[t][0].replace('\n', '\nAUDIO: Teks yang dibacakan. | Bahasa: ' + J.kode(jl) + '\n') : CONTOH[t][0]) + '\nEXPLANATION: Satu kalimat pembahasan.'; }).join('\n\n');
      out.value = kepala + isi + '\n\n' + J.keluaran() + '\n- Di dalam blok kode hanya struktur FORMAT. Tanpa huruf tebal, miring, emoji, tabel, HTML, atau LaTeX.\n- Baris pertama di dalam blok kode harus diawali "# " lalu judul kuis.\n- Kelompokkan soal menjadi 1 sampai 3 bagian dengan baris "## Nama bagian" (tanpa nomor). Nomor soal tetap berlanjut antarbagian.\n- Pisahkan setiap soal dengan satu baris kosong.\n' + fm.map(function (t) { return '- ' + CONTOH[t][1]; }).join('\n') + '\n\nPERIKSA SEBELUM MEMBALAS (jangan tulis hasil pemeriksaan)\n- Hanya satu blok kode, tanpa teks di luarnya.\n- Jumlah soal tepat ' + n + ', bernomor 1 sampai ' + n + '.\n- Hanya bentuk soal: ' + nama.join(', ') + '.\n- Setiap soal punya ANSWER (kecuali menjodohkan yang memakai PAIR) dan EXPLANATION.' + (pg ? '\n- Setiap pilihan ganda punya tepat 4 pilihan dan satu huruf kunci.' : '') + '\n\nFORMAT (salin strukturnya, ganti isinya)\n```markdown\n# ' + (m.title || 'Judul Kuis') + '\n## Pemahaman\n' + contoh + '\n```';
    }
    num.addEventListener('input', function () { n = Number(num.value) || 10; make(); }); make();
    var cp = K.btn('Salin prompt', function () { window.ALUR.copy(out.value, cp); }, 'btn-sky');
    ct.addEventListener('input', function () { cerita = ct.value; var k = J.baca({ teks: cerita }).nSoal; if (k) { n = k; num.value = k; } make(); });
    return [field('Ceritakan kegiatan dan cara belajarnya (opsional)', ct), baca, h('p', { class: 'muted' }, 'Prompt mengikuti Bentuk Tes yang dicentang di atas: ' + QS.formsOf(qz).map(function (t) { return QS.TYPES[t]; }).join(', ') + '.'), field('Jumlah soal', num), field('Prompt untuk AI', out), h('div', { class: 'acts' }, cp)];
  }
  function excelTab() {
    var p = importTab();
    return [h('h3', {}, '1. Unduh template'), p[2], h('h3', {}, '2. Isi sendiri atau dibantu AI'), h('p', { class: 'muted' }, 'Untuk AI: salin prompt, lampirkan template di aplikasi AI, lalu unduh file hasilnya.'), promptBox(true), h('h3', {}, '3. Unggah file'), p[0], p[1], p[3], p[4]];
  }
  function mdTab() {
    return [h('h3', {}, '1. Minta AI membuat soal (opsional)'), h('p', { class: 'muted' }, 'Salin prompt, tempel di aplikasi AI, lalu salin balasannya.'), promptBox(false), h('h3', {}, '2. Tempel hasilnya'), markdownTab()];
  }
  function flat(a) { return a.reduce(function (o, x) { return o.concat(Array.isArray(x) ? flat(x) : (x == null ? [] : [x])); }, []); }
  function drawAll() {
    if (picking === null) picking = needPick();
    window.EDU_SUARA.henti();
    bd.textContent = ''; if (picking) { bd.append.apply(bd, flat(chooser())); return; }
    var A = window.ALUR, m = qz.quiz;
    function go(x) { step = x; drawAll(); window.scrollTo({ top: 0 }); }
    var body;
    if (step === 'id') {
      m.fase = m.fase || '';
      var cls = field('Kelas', inp(m, 'class_label', { max: 60 }));
      body = [h('h2', {}, 'Identitas'), field('Judul kuis', inp(m, 'title', { max: 120 })), field('Sekolah (satuan pendidikan)', inp(m, 'school', { max: 120 })), field('Fase', sel(m, 'fase', ['', 'A', 'B', 'C', 'D', 'E', 'F'].map(function (f) { return [f, f ? 'Fase ' + f : 'Belum dipilih']; }))), cls, field('Mata pelajaran', inp(m, 'subject', { max: 80 })), A.cpList(m.cp, function (v) { m.cp = v; persist(); }), A.kopCard()];
    } else if (step === 'soal') {
      var adaTpl = !!(window.EDU_TPL && window.EDU_TPL.ada()), src = [['manual', 'Manual']].concat(adaTpl ? [['template', 'Template']] : [], [['import', 'Excel / File'], ['markdown', 'Dibantu AI'], ['bank', 'Bank Soal']]);
      if (tab === 'template' && !adaTpl) tab = 'manual';
      body = [h('h2', {}, 'Susun soal'), tab === 'bank' ? null : aturSoal(), h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Cara mengisi soal' }, src.map(function (t) { return h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === t[0]), onclick: function () { tab = t[0]; if (tab === 'bank') refreshBank(); drawAll(); } }, t[1]); }))].concat(tab === 'import' ? excelTab() : tab === 'markdown' ? mdTab() : tab === 'bank' ? bankTab() : tab === 'template' ? templateTab() : manualTab());
    } else if (step === 'atur') body = [settingsPanel()];
    else body = [publishPanel(), window.EDU_RUANG ? proShare() : A.hostCard(exportHtml, true), window.EDU_RUANG ? proRecap() : null, K.btn('Hapus kuis ini', function () { if (!confirm('Hapus kuis ini dari perangkat? Ekspor JSON dahulu bila perlu.')) return; delQuiz(qz.quiz.id).then(allQuizzes).then(function (l) { bank = l || []; step = 'id'; setQuiz(bank[0] || QS.blankQuiz()); }); }), K.note()];
    bd.append(modeBar());
    bd.append.apply(bd, flat(body));
    bd.append(h('nav', { class: 'al-nav', 'aria-label': 'Langkah' }, [['id', 'Identitas'], ['soal', 'Soal'], ['atur', 'Atur'], ['kirim', 'Terbit']].map(function (t) { return h('button', { type: 'button', 'aria-current': step === t[0] ? 'step' : false, onclick: function () { go(t[0]); } }, t[1]); })));
    drawStatus();
  }

  function takeTpl() {
    try {
      var d = JSON.parse(localStorage.getItem('edu.template.impor') || 'null');
      if (!d || d.app !== 'quiz-studio' || Date.now() - d.at > 900000 || typeof d.md !== 'string') return null;
      localStorage.removeItem('edu.template.impor');
      var x = QS.blankQuiz(), r = QS.parseMarkdown(String(d.md).slice(0, 60000)), fm = [];
      x.quiz.title = String(d.judul || r.title || '').slice(0, 120); x.quiz.subject = String(d.mapel || '').slice(0, 80); x.quiz.class_label = String(d.kelas || '').slice(0, 60);
      r.questions.forEach(function (q) { q.id = QS.uid('q'); x.questions.push(q); if (QS.FORMS.indexOf(q.type) > -1 && fm.indexOf(q.type) < 0) fm.push(q.type); });
      x.quiz.forms = QS.FORMS.filter(function (t) { return fm.indexOf(t) > -1; });
      return x.questions.length ? x : null;
    } catch (e) { return null; }
  }

  // ---------- Mulai ----------
  if (window.QSLocal.isLink()) { window.QSLocal.student(); return; }
  window.addEventListener('hashchange', function () { if (window.QSLocal.isLink()) location.reload(); });
  openDB().then(function (db) {
    idb = db; return allQuizzes();
  }).then(function (list) {
    bank = list || []; var act = K.load(ACTIVE, null), found = bank.filter(function (b) { return b.quiz.id === act; })[0];
    if (!found && !bank.length) { var old = K.load(V1, null); if (old && Array.isArray(old.questions) && old.questions.length) { found = QS.fromV1(old); } }
    var tpl = takeTpl(); qz = tpl || found || bank[0] || QS.blankQuiz(); if (tpl) { tab = 'manual'; step = 'soal'; } drawAll(); if (tpl || (!found && !bank.length)) persist(); else if (found) saveEl.textContent = 'Tersimpan di perangkat ini'; pantauTab();
  }).catch(function () { qz = QS.blankQuiz(); drawAll(); });
  window.addEventListener('pagehide', function () { if (qz && !TAB.ditahan(kunciTab())) simpanKini(); });
})();
