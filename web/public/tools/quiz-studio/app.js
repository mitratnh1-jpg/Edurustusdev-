(function () {
  var K = window.Kit, h = K.h, KEY = 'edu.quizstudio.v1';
  var quiz = K.load(KEY, null) || { title: '', shuffle: false, explain: true, questions: [] };
  var bd = K.$('#builder'), out = K.$('#out');
  var TYPES = { mc: 'Pilihan ganda', tf: 'Benar / Salah', short: 'Isian singkat' };
  function persist() { K.save(KEY, quiz); }
  function blank(t) { return t === 'mc' ? { type: 'mc', q: '', opts: ['', '', '', ''], correct: 0, exp: '' } : t === 'tf' ? { type: 'tf', q: '', tf: true, exp: '' } : { type: 'short', q: '', answers: '', exp: '' }; }

  // Mesin kuis mandiri: TANPA ketergantungan luar (fungsi ini juga disisipkan apa adanya ke berkas HTML unduhan lewat toString()).
  function runQuiz(root, quiz) {
    function el(t, a) { var e = document.createElement(t); for (var k in a || {}) { if (k === 'class') e.className = a[k]; else e.setAttribute(k, a[k]); } for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); } return e; }
    function norm(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
    var order = quiz.questions.map(function (_, i) { return i; });
    if (quiz.shuffle) for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    function start() {
      root.textContent = ''; var form = el('form', { novalidate: 'novalidate' }), inputs = [];
      order.forEach(function (qi, n) {
        var q = quiz.questions[qi], fs = el('fieldset', { class: 'qcard' }, el('legend', {}, (n + 1) + '. ' + q.q)), res = el('p', { 'aria-live': 'polite' });
        if (q.type === 'short') { var inp = el('input', { type: 'text', 'aria-label': 'Jawaban soal ' + (n + 1), autocomplete: 'off' }); fs.append(inp); inputs.push({ q: q, get: function () { return inp.value; }, res: res, fs: fs }); }
        else { var name = 'q' + n, labs = q.type === 'tf' ? ['Benar', 'Salah'] : q.opts, radios = []; labs.forEach(function (o, k) { var r = el('input', { type: 'radio', name: name, value: String(k) }); radios.push(r); fs.append(el('label', { class: 'opt' }, r, ' ' + o)); }); inputs.push({ q: q, get: function () { var c = radios.filter(function (r) { return r.checked; })[0]; return c ? Number(c.value) : -1; }, res: res, fs: fs }); }
        fs.append(res); form.append(fs);
      });
      var sum = el('div', { 'aria-live': 'polite' }), btn = el('button', { type: 'submit', class: 'btn btn-sky' }, 'Periksa jawaban');
      form.addEventListener('submit', function (e) {
        e.preventDefault(); var ok = 0;
        inputs.forEach(function (x) {
          var q = x.q, v = x.get(), good = false, key = '';
          if (q.type === 'mc') { good = v === q.correct; key = q.opts[q.correct]; } else if (q.type === 'tf') { good = (v === 0) === !!q.tf && v !== -1; key = q.tf ? 'Benar' : 'Salah'; }
          else { var list = String(q.answers).split(';').map(norm).filter(Boolean); good = list.indexOf(norm(v)) > -1; key = String(q.answers).split(';')[0].trim(); }
          if (good) ok++; x.res.textContent = ''; x.res.append(el('b', { class: good ? 'ok' : 'bad' }, good ? 'Benar. ' : 'Belum tepat. Kunci: ' + key + '. '), quiz.explain && q.exp ? q.exp : '');
        });
        var total = inputs.length, pct = total ? Math.round(ok / total * 100) : 0;
        sum.textContent = ''; sum.append(el('p', {}, el('b', {}, 'Skor: ' + ok + ' / ' + total + ' (' + pct + '%)')), el('button', { type: 'button', class: 'btn btn-line' }, 'Ulangi'));
        sum.querySelector('button').addEventListener('click', start); sum.scrollIntoView({ behavior: 'smooth' });
      });
      form.append(btn, sum); root.append(el('h2', {}, quiz.title || 'Kuis'), form);
    }
    start();
  }

  function field(label, input) { return h('div', { class: 'fld' }, h('label', {}, label), input); }
  function bind(inp, obj, key, cast) { inp.addEventListener('input', function () { obj[key] = cast ? cast(inp.value) : inp.value; persist(); K.started(); }); return inp; }
  function card(q, i) {
    var body = [field('Pertanyaan', bind(h('textarea', { rows: 2 }, ''), q, 'q'))];
    body[0].querySelector('textarea').value = q.q;
    if (q.type === 'mc') {
      q.opts.forEach(function (o, k) {
        var t = h('input', { type: 'text', 'aria-label': 'Pilihan ' + 'ABCD'[k], placeholder: 'Pilihan ' + 'ABCD'[k] }); t.value = o; t.addEventListener('input', function () { q.opts[k] = t.value; persist(); });
        var r = h('input', { type: 'radio', name: 'c' + i, 'aria-label': 'Jawaban benar: ' + 'ABCD'[k] }); r.checked = q.correct === k; r.addEventListener('change', function () { q.correct = k; persist(); });
        body.push(h('div', { class: 'opt' }, r, t));
      });
      body.push(h('small', { class: 'muted' }, 'Pilih tombol radio pada jawaban yang benar.'));
    } else if (q.type === 'tf') {
      var s = h('select', {}, h('option', { value: '1' }, 'Pernyataan benar'), h('option', { value: '0' }, 'Pernyataan salah')); s.value = q.tf ? '1' : '0'; s.addEventListener('change', function () { q.tf = s.value === '1'; persist(); }); body.push(field('Kunci', s));
    } else { var a = h('input', { type: 'text' }); a.value = q.answers; body.push(field('Jawaban yang diterima (pisahkan dengan ;)', bind(a, q, 'answers'))); }
    var e = h('input', { type: 'text' }); e.value = q.exp || ''; body.push(field('Pembahasan (opsional)', bind(e, q, 'exp')));
    return h('div', { class: 'qcard' }, h('div', { class: 'hd2' }, h('b', {}, (i + 1) + '. ' + TYPES[q.type]), h('span', {}, K.btn('↑', function () { move(i, -1); }), ' ', K.btn('↓', function () { move(i, 1); }), ' ', K.btn('Hapus', function () { quiz.questions.splice(i, 1); persist(); draw(); }))), body);
  }
  function move(i, d) { var j = i + d; if (j < 0 || j >= quiz.questions.length) return; var t = quiz.questions[i]; quiz.questions[i] = quiz.questions[j]; quiz.questions[j] = t; persist(); draw(); }
  function valid() {
    if (!quiz.questions.length) return 'Tambahkan minimal satu soal.';
    for (var i = 0; i < quiz.questions.length; i++) { var q = quiz.questions[i]; if (!q.q.trim()) return 'Soal ' + (i + 1) + ' belum ada pertanyaan.'; if (q.type === 'mc' && q.opts.some(function (o) { return !o.trim(); })) return 'Soal ' + (i + 1) + ': semua pilihan harus diisi.'; if (q.type === 'short' && !String(q.answers).trim()) return 'Soal ' + (i + 1) + ': isi jawaban yang diterima.'; }
    return '';
  }
  function printView() {
    var e = valid(); if (e) return alert(e);
    out.textContent = ''; var o = h('div', {}); o.append(h('h1', {}, quiz.title || 'Lembar Soal'), h('p', { class: 'muted' }, 'Nama: ____________________   Kelas: ______   Tanggal: ____________'));
    quiz.questions.forEach(function (q, i) { o.append(h('p', {}, h('b', {}, (i + 1) + '. '), q.q)); if (q.type === 'mc') o.append(h('ol', { type: 'A' }, q.opts.map(function (x) { return h('li', {}, x); }))); else if (q.type === 'tf') o.append(h('p', {}, '☐ Benar     ☐ Salah')); else o.append(h('p', {}, 'Jawaban: ____________________')); });
    o.append(h('h2', { style: null, class: 'pb' }, 'Kunci jawaban'), h('ol', {}, quiz.questions.map(function (q) { return h('li', {}, q.type === 'mc' ? 'ABCD'[q.correct] + '. ' + q.opts[q.correct] : q.type === 'tf' ? (q.tf ? 'Benar' : 'Salah') : String(q.answers).split(';')[0].trim(), q.exp ? ' — ' + q.exp : ''); })));
    out.append(o, h('div', { class: 'acts' }, K.btn('Cetak / simpan PDF', function () { K.ev('document_exported'); window.print(); }, 'btn-sky'), K.btn('Tutup pratinjau', function () { out.textContent = ''; })));
  }
  function exportHtml() {
    var e = valid(); if (e) return alert(e);
    var data = JSON.stringify(quiz).replace(/</g, '\\u003c'), body = '<div id="app"></div><script>(' + runQuiz.toString() + ')(document.getElementById("app"), ' + data + ');<\/script>';
    var shell = K.docShell(quiz.title || 'Kuis', body).replace('</style>', '.qcard{border:1px solid #bbb;border-radius:12px;padding:.8rem;margin:.8rem 0}.opt{display:block;margin:.3rem 0}.ok{color:#0B6B3A}.bad{color:#B42318}input[type=text]{width:100%;padding:.4rem}.btn{padding:.5rem 1rem;border-radius:999px;border:1px solid #0A0F1C;background:#38BDF8;font-weight:700;cursor:pointer;margin:.4rem .4rem 0 0}</style>');
    K.download((K.$('#title').value || 'kuis').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.html', 'text/html', shell); K.ev('document_exported');
  }
  function draw() {
    bd.textContent = '';
    var title = h('input', { type: 'text', id: 'title', maxlength: 120 }); title.value = quiz.title; bind(title, quiz, 'title');
    var sh = h('input', { type: 'checkbox', id: 'sh' }); sh.checked = quiz.shuffle; sh.addEventListener('change', function () { quiz.shuffle = sh.checked; persist(); });
    var ex = h('input', { type: 'checkbox', id: 'ex' }); ex.checked = quiz.explain; ex.addEventListener('change', function () { quiz.explain = ex.checked; persist(); });
    var file = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Muat kuis dari JSON', class: 'sr' });
    file.addEventListener('change', function () { var f = file.files[0]; if (!f || f.size > 1e6) return; f.text().then(function (t) { try { var d = JSON.parse(t); if (!d || !Array.isArray(d.questions)) throw 0; quiz = { title: String(d.title || '').slice(0, 120), shuffle: !!d.shuffle, explain: d.explain !== false, questions: d.questions.slice(0, 100).map(function (q) { return q.type === 'mc' ? { type: 'mc', q: String(q.q || ''), opts: [0, 1, 2, 3].map(function (k) { return String((q.opts || [])[k] || ''); }), correct: Math.min(3, Math.max(0, Number(q.correct) || 0)), exp: String(q.exp || '') } : q.type === 'tf' ? { type: 'tf', q: String(q.q || ''), tf: !!q.tf, exp: String(q.exp || '') } : { type: 'short', q: String(q.q || ''), answers: String(q.answers || ''), exp: String(q.exp || '') }; }) }; persist(); draw(); } catch (e) { alert('Berkas bukan kuis yang valid.'); } }); });
    bd.append(h('h2', {}, 'Susun kuis'), field('Judul kuis', title), h('label', { for: 'sh' }, sh, ' Acak urutan soal'), h('br'), h('label', { for: 'ex' }, ex, ' Tampilkan pembahasan setelah diperiksa'),
      h('div', { class: 'acts' }, K.btn('+ Pilihan ganda', function () { quiz.questions.push(blank('mc')); persist(); draw(); }), K.btn('+ Benar/Salah', function () { quiz.questions.push(blank('tf')); persist(); draw(); }), K.btn('+ Isian singkat', function () { quiz.questions.push(blank('short')); persist(); draw(); })),
      quiz.questions.length ? quiz.questions.map(card) : h('p', { class: 'muted' }, 'Belum ada soal. Tambahkan dengan tombol di atas.'),
      h('div', { class: 'acts' }, K.btn('Coba kuis', function () { var e = valid(); if (e) return alert(e); out.textContent = ''; runQuiz(out, quiz); out.scrollIntoView({ behavior: 'smooth' }); K.ev('tool_workflow_completed'); }, 'btn-sky'), K.btn('Unduh kuis interaktif (HTML)', exportHtml), K.btn('Cetak soal + kunci', printView), K.btn('Simpan JSON', function () { K.download('kuis.json', 'application/json', JSON.stringify(quiz, null, 2)); }), K.btn('Muat JSON', function () { file.click(); }), file, K.btn('Hapus data', function () { if (confirm('Hapus semua soal di peramban ini?')) { K.clear(KEY); quiz = { title: '', shuffle: false, explain: true, questions: [] }; out.textContent = ''; draw(); } })),
      h('p', { class: 'privacy' }, 'Kuis hasil unduhan menilai jawaban di perangkat siswa dan tidak mengirim skor ke guru. Gunakan untuk latihan dan penilaian formatif.'), K.note());
  }
  draw();
})();
