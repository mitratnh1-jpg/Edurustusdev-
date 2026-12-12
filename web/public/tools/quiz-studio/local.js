/* Local Publish: paket kuis dibawa di URL fragment (#), tanpa backend. */
(function (root) {
  var QS = root.QS, L = {}, MAX = 12000, MAX_RAW = 200000, PREFIX = '#/q/';
  L.MAX = MAX;
  function sum(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return ('0000000' + (x >>> 0).toString(16)).slice(-8); }
  function b64(u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); }
  function pipe(bytes, stream) {
    var r = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [], n = 0;
    return (function next() { return r.read().then(function (x) { if (x.done) return new Blob(parts).arrayBuffer().then(function (b) { return new Uint8Array(b); }); n += x.value.length; if (n > MAX_RAW) { r.cancel(); throw new Error('Paket terlalu besar.'); } parts.push(x.value); return next(); }); })();
  }
  L.encode = function (qz) {
    var c = qz.quiz.collect, pkg = QS.publicPackage(qz, true); delete pkg.quiz.collect;
    var raw = new TextEncoder().encode(JSON.stringify({ format: 'rutus-quiz-link', format_version: 1, created_at: new Date().toISOString(), quiz: pkg, delivery: { mode: 'basic', teacher_whatsapp: QS.phone(c.whatsapp), teacher_email: QS.email(c.email), whatsapp_group: QS.group(c.group) } }));
    var z = root.CompressionStream ? pipe(raw, new CompressionStream('gzip')) : Promise.resolve(null);
    return z.then(function (g) { var d = b64(g || raw); return (g ? 'g' : 'j') + '.' + sum(d) + '.' + d; });
  };
  L.decode = function (payload) {
    return Promise.resolve().then(function () {
      if (payload.length > MAX) throw new Error('Tautan melebihi batas ukuran.');
      var m = /^([gj])\.([0-9a-f]{8})\.([\w-]+)$/.exec(payload);
      if (!m || sum(m[3]) !== m[2]) throw new Error('Tautan rusak atau terpotong. Minta guru mengirim ulang tautan lengkap.');
      if (m[1] === 'g' && !root.DecompressionStream) throw new Error('Peramban ini terlalu lama. Buka dengan Chrome atau Safari terbaru.');
      return m[1] === 'g' ? pipe(unb64(m[3]), new DecompressionStream('gzip')) : unb64(m[3]);
    }).then(function (bytes) {
      var e = JSON.parse(new TextDecoder().decode(bytes));
      if (!e || e.format !== 'rutus-quiz-link' || e.format_version !== 1) throw new Error('Versi tautan tidak didukung.');
      var list = e.quiz && e.quiz.questions; if (!Array.isArray(list) || list.length > 100) throw new Error('Isi kuis tidak valid.');
      var n = QS.normalize(e.quiz); if (n.error || QS.issues(n.quiz).length) throw new Error(n.error || 'Isi kuis tidak lengkap.');
      var d = e.delivery || {}; n.quiz.quiz.collect = { mode: 'basic', whatsapp: QS.phone(d.teacher_whatsapp), email: QS.email(d.teacher_email), group: QS.group(d.whatsapp_group) };
      n.quiz.quiz.id += '.' + sum(payload); return n.quiz;
    });
  };
  L.isLink = function () { return location.hash.indexOf(PREFIX) === 0; };

  L.student = function () {
    var main = document.querySelector('main'), box = document.createElement('div'); document.body.classList.add('qs-student'); main.textContent = ''; main.append(box); box.textContent = 'Membuka kuis...';
    L.decode(location.hash.slice(PREFIX.length)).then(function (p) { root.QSEngine.run(box, p, {}); }).catch(function (e) { box.className = 'qs-root'; box.textContent = ''; var n = document.createElement('p'); n.className = 'qs-notice'; n.textContent = e instanceof SyntaxError ? 'Isi tautan tidak dapat dibaca.' : e.message; box.append(n); });
    root.addEventListener('hashchange', function () { location.reload(); });
  };

  // ---------- Arsip publikasi (IndexedDB) ----------
  function db(mode, fn) {
    return new Promise(function (ok, no) {
      var o = indexedDB.open('edu.quizstudio.publications', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('pub', { keyPath: 'id' }); };
      o.onerror = function () { no(o.error); };
      o.onsuccess = function () { var t = o.result.transaction('pub', mode), r = fn(t.objectStore('pub')); t.oncomplete = function () { o.result.close(); ok(r && r.result); }; t.onerror = function () { no(t.error); }; };
    });
  }
  function valid(p) { return p && typeof p.id === 'string' && typeof p.payload === 'string' && p.payload.length <= MAX && /^[gj]\.[0-9a-f]{8}\.[\w-]+$/.test(p.payload); }
  function url(p) { return location.origin + location.pathname + PREFIX + p.payload; }

  L.panel = function (qz, K, ready, exportHtml) {
    var h = K.h, status = h('p', { class: 'note', 'aria-live': 'polite' }), result = h('div', {}), list = h('div', {});
    function say(t) { status.textContent = t; }
    function fail() { say('Penyimpanan peramban tidak tersedia. Salin tautan dan simpan sendiri.'); }
    function copy(p) { K.copy(url(p)).then(function (ok) { say(ok ? 'Tautan disalin.' : 'Gagal menyalin. Pilih teks tautan lalu salin.'); }); }
    function show(p) {
      var t = h('textarea', { rows: 3, readonly: 'readonly', 'aria-label': 'Tautan kuis' }); t.value = url(p); result.textContent = '';
      result.append(h('p', {}, h('b', {}, p.title), ' (' + p.payload.length + ' dari ' + MAX + ' karakter)'), t, h('div', { class: 'acts' }, K.btn('Salin tautan', function () { copy(p); }, 'btn-sky'), K.btn('Tampilkan QR', function () {
        var m = root.QSQR(url(p)); if (!m) return say('Tautan terlalu panjang untuk QR. Bagikan tautannya langsung.');
        var s = 4, c = h('canvas', { class: 'qs-qr', role: 'img', 'aria-label': 'Kode QR tautan kuis' }), g; c.width = c.height = (m.length + 8) * s; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
        m.forEach(function (row, y) { row.forEach(function (on, x) { if (on) g.fillRect((x + 4) * s, (y + 4) * s, s, s); }); }); var old = result.querySelector('canvas'); if (old) old.remove(); result.append(c);
      })));
    }
    function paint() {
      db('readonly', function (s) { return s.getAll(); }).then(function (all) {
        list.textContent = ''; if (!all.length) return list.append(h('p', { class: 'note' }, 'Belum ada publikasi di perangkat ini.'));
        all.sort(function (a, b) { return String(b.at).localeCompare(a.at); }).forEach(function (p) {
          list.append(h('div', { class: 'rowx' }, h('b', {}, p.title), h('small', { class: 'muted' }, String(p.at).slice(0, 10) + (p.off ? ', diarsipkan' : '')), h('div', { class: 'acts' },
            p.off ? null : K.btn('Buka', function () { show(p); }), K.btn(p.off ? 'Aktifkan' : 'Arsipkan', function () { p.off = !p.off; result.textContent = ''; db('readwrite', function (s) { s.put(p); }).then(paint, fail); }), K.btn('Hapus', function () { if (confirm('Hapus dari daftar? Tautan yang sudah dibagikan tetap bisa dibuka.')) db('readwrite', function (s) { s.delete(p.id); }).then(paint, fail); }))));
        });
      }, fail);
    }
    function publish() {
      var c = qz.quiz.collect; result.textContent = ''; if (!ready()) return;
      if (String(c.whatsapp || '').trim() && !QS.phone(c.whatsapp)) return say('Nomor WhatsApp tidak valid. Contoh: 628123456789.');
      if (String(c.email || '').trim() && !QS.email(c.email)) return say('Alamat email tidak valid.');
      if (String(c.group || '').trim() && !QS.group(c.group)) return say('Tautan grup tidak valid. Contoh: https://chat.whatsapp.com/...');
      if (!QS.phone(c.whatsapp) && !QS.email(c.email) && !QS.group(c.group)) return say('Isi tautan grup, nomor WhatsApp, atau email guru dahulu.');
      if (qz.questions.length > 100) return say('Tautan maksimal 100 soal. Gunakan HTML mandiri.');
      L.encode(qz).then(function (payload) {
        if (payload.length > MAX) { say('Kuis terlalu besar untuk tautan (' + payload.length + ' karakter). Bagikan sebagai file HTML.'); result.append(K.btn('Unduh HTML mandiri', exportHtml, 'btn-sky')); return; }
        var p = { id: qz.quiz.id + '.' + sum(payload.slice(11)), title: qz.quiz.title || 'Kuis', at: new Date().toISOString(), payload: payload };
        say('Tautan siap dibagikan.'); show(p); db('readwrite', function (s) { s.put(p); }).then(paint, fail);
      }).catch(function (e) { say(e.message); });
    }
    var file = h('input', { type: 'file', accept: '.json', class: 'sr', 'aria-label': 'Berkas cadangan publikasi' });
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f || f.size > 3e6) return say('Berkas tidak valid.');
      f.text().then(function (t) { var a = (JSON.parse(t).publications || []).filter(valid); return db('readwrite', function (s) { a.forEach(function (p) { s.put({ id: p.id, title: String(p.title).slice(0, 120), at: String(p.at).slice(0, 30), payload: p.payload, off: !!p.off }); }); }).then(function () { say(a.length + ' publikasi dipulihkan.'); paint(); }); }).catch(function () { say('Cadangan tidak dapat dibaca.'); });
    });
    paint();
    return h('div', { class: 'qs-local' }, h('h3', {}, 'Local Publish (tanpa cloud)'), h('p', { class: 'note' }, 'Murid cukup membuka tautan. Kunci jawaban ikut di dalam tautan, jadi pakai hanya untuk latihan atau penilaian formatif.'),
      h('div', { class: 'acts' }, K.btn('Terbitkan tautan', publish, 'btn-sky')), status, result, h('h3', {}, 'Publikasi saya'), list,
      h('div', { class: 'acts' }, K.btn('Cadangkan', function () { db('readonly', function (s) { return s.getAll(); }).then(function (a) { K.download('cadangan-publikasi.json', 'application/json', JSON.stringify({ publications: a })); }, fail); }), K.btn('Pulihkan', function () { file.click(); }), file));
  };
  root.QSLocal = L;
})(typeof globalThis !== 'undefined' ? globalThis : this);
