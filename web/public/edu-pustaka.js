(function () {
  'use strict';
  var me = document.currentScript, APP = me && me.getAttribute('data-app');
  if (!window.EDU_RUANG || !window.fetch || !window.CompressionStream || !window.DecompressionStream) return;
  var NAMES = { 'quiz-studio': 'Quiz Studio', 'worksheet-studio': 'Worksheet Studio', 'learning-media-studio': 'Learning Media Studio' };
  var FMT = { 'quiz-studio': 'quizstudio/2', 'worksheet-studio': 'rutus-worksheet/1', 'learning-media-studio': 'lms-deck/1' };
  if (!NAMES[APP]) return;
  var IMPOR = 'edu.pustaka.impor', ASAL = 'edu.pustaka.asal', TERBIT = 'edu.pustaka.terbit';
  var LEVELS = ['SD', 'SMP', 'SMA', 'SMK', 'PAUD', 'Umum'], PHASES = [['', 'Tanpa fase'], ['Fondasi', 'Fondasi'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'E'], ['F', 'F']];
  var LIC = [['adaptasi', 'Boleh diadaptasi', 'Guru lain boleh memakai, mengubah, dan menerbitkan ulang dengan menyebut Anda sebagai sumber.'], ['pakai', 'Boleh digunakan', 'Guru lain boleh memakai di kelas, tetapi tidak boleh menerbitkan ulang.'], ['pribadi', 'Khusus pembuat', 'Hanya tampil sebagai portofolio; tidak bisa dipakai guru lain.']];
  var STATUS = { pending: 'Menunggu tinjauan', published: 'Terbit', rejected: 'Ditolak', withdrawn: 'Ditarik', removed: 'Diturunkan admin' };
  var dlg, body, statusEl;

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    [].concat(kids || []).forEach(function (c) { if (c) e.append(c); });
    return e;
  }
  function say(t, bad) { statusEl.textContent = t || ''; statusEl.className = 'edc-status' + (bad ? ' edc-bad' : ''); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function rnd() { var a = new Uint8Array(6); crypto.getRandomValues(a); return [].map.call(a, function (x) { return ('0' + x.toString(36)).slice(-2); }).join('').slice(0, 10); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function api(p, i) { return window.EDU_CLOUD && window.EDU_CLOUD.api ? window.EDU_CLOUD.api('lib/' + p, i) : Promise.reject(new Error('Layanan akun belum siap. Muat ulang halaman.')); }
  function gz(text) { return new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); }
  function ungz(buf) { return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }

  function idb(name, make) {
    return new Promise(function (res) {
      if (!window.indexedDB) return res(null);
      try { var r = indexedDB.open(name, 1); r.onupgradeneeded = function () { make(r.result); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; } catch (e) { res(null); }
    });
  }
  function tx(db, store, mode, fn) {
    return new Promise(function (res, rej) { var t = db.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = function () { db.close(); res(q && q.result); }; t.onerror = t.onabort = function () { db.close(); rej(t.error || new Error('Penyimpanan peramban gagal.')); }; });
  }
  function quizDb() { return idb('edu-quizstudio', function (db) { db.createObjectStore('quizzes', { keyPath: 'quiz.id' }); }); }
  function wsDb() { return idb('rutus-worksheet', function (db) { db.createObjectStore('kv'); }); }
  var EMPTY_KIRIM = { namaGuru: '', waGuru: '', waGrup: '', emailGuru: '', appScriptUrl: '' };

  var A = {
    'quiz-studio': {
      list: function () {
        return quizDb().then(function (db) {
          if (db) return tx(db, 'quizzes', 'readonly', function (s) { return s.getAll(); });
          var b = load('edu.quizstudio.v2.bank', {}); return Object.keys(b).map(function (k) { return b[k]; });
        }).then(function (rows) {
          return (rows || []).filter(function (r) { return r && r.quiz && Array.isArray(r.questions) && r.questions.length; }).map(function (r) {
            return { id: r.quiz.id, title: r.quiz.title || 'Kuis tanpa judul', info: r.questions.length + ' soal', subject: r.quiz.subject || '', grade: r.quiz.class_label || '', phase: r.quiz.fase || '', data: r };
          });
        });
      },
      prep: function (w) { var d = clone(w.data); delete d.quiz.collect; delete d.quiz.registered_hash; return d; },
      put: function (d, judul) {
        var QS = window.QS; if (!QS || !QS.normalize) return Promise.reject(new Error('Quiz Studio belum siap. Muat ulang halaman.'));
        var n = QS.normalize(d); if (n.error) return Promise.reject(new Error(n.error));
        var q = n.quiz, now = new Date().toISOString();
        q.quiz.id = 'quiz-' + rnd(); q.quiz.title = String(judul || q.quiz.title || '').slice(0, 120); q.quiz.version = 1; q.quiz.registered_hash = ''; q.quiz.created_at = now; q.quiz.updated_at = now;
        return quizDb().then(function (db) {
          if (db) return tx(db, 'quizzes', 'readwrite', function (s) { return s.put(q); });
          var b = load('edu.quizstudio.v2.bank', {}); b[q.quiz.id] = q; save('edu.quizstudio.v2.bank', b);
        }).then(function () { save('edu.quizstudio.v2.active', q.quiz.id); return q.quiz.id; });
      }
    },
    'worksheet-studio': {
      list: function () {
        return wsDb().then(function (db) {
          if (!db) return [];
          return tx(db, 'kv', 'readonly', function (s) { return s.getAll(); });
        }).then(function (rows) {
          return (rows || []).filter(function (w) { return w && w.schemaVersion === 1 && Array.isArray(w.blocks) && w.blocks.length && /^[\w-]{1,40}$/.test(w.id || ''); }).map(function (w) {
            return { id: w.id, title: w.title || 'Lembar kerja', info: w.blocks.length + ' blok', subject: w.subject || '', grade: w.kelas || '', phase: w.fase || '', level: w.level || '', data: w };
          });
        });
      },
      prep: function (w) { var d = clone(w.data); d.delivery = { group: '', wa: '', email: '', endpoint: '' }; delete d.link; delete d.page; delete d.pub; delete d.school; return d; },
      put: function (d, judul) {
        var c = window.WS_PUSTAKA && window.WS_PUSTAKA.clean(d);
        if (!c) return Promise.reject(new Error('Isi lembar kerja tidak valid.'));
        c.id = 'ws-' + rnd(); c.title = String(judul || c.title).slice(0, 120); c.version = 1; c.updated = Date.now();
        delete c.pub; delete c.page; c.link = ''; c.delivery = { group: '', wa: '', email: '', endpoint: '' };
        return wsDb().then(function (db) {
          if (!db) throw new Error('Penyimpanan peramban tidak tersedia.');
          return tx(db, 'kv', 'readwrite', function (s) { return s.put(c, 'ws:' + c.id); });
        }).then(function () { try { localStorage.setItem('wsr:last', c.id); } catch (e) { } return c.id; });
      }
    },
    'learning-media-studio': {
      replace: true,
      list: function () {
        var d = load('edu.lms.v1', null);
        if (!d || d.v !== 1 || !Array.isArray(d.slides) || !d.slides.length) return Promise.resolve([]);
        return Promise.resolve([{ id: 'deck', title: d.judul || 'Dek tanpa judul', info: d.slides.length + ' slide', subject: d.mapel || '', grade: d.kelas || '', data: d }]);
      },
      prep: function (w) { var d = clone(w.data); d.kirim = clone(EMPTY_KIRIM); d.jalur = 'tulis'; return d; },
      put: function (d, judul) {
        if (!d || d.v !== 1 || !Array.isArray(d.slides) || !d.slides.length) return Promise.reject(new Error('Isi dek tidak valid.'));
        var o = { v: 1, judul: String(judul || d.judul || '').slice(0, 120), mapel: String(d.mapel || '').slice(0, 80), kelas: String(d.kelas || '').slice(0, 30), slides: d.slides, opsi: d.opsi && typeof d.opsi === 'object' ? d.opsi : {}, jalur: 'tulis', kirim: clone(EMPTY_KIRIM) };
        try { localStorage.setItem('edu.lms.v1', JSON.stringify(o)); } catch (e) { return Promise.reject(new Error('Penyimpanan peramban penuh. Hapus data lama atau simpan ke Cloud dulu.')); }
        return Promise.resolve('deck');
      }
    }
  }[APP];

  function asalOf(id) { var m = load(ASAL, {}); return (m[APP] || {})[id] || null; }
  function setAsal(id, v) { var m = load(ASAL, {}); m[APP] = m[APP] || {}; m[APP][id] = v; save(ASAL, m); }
  function terbitOf(id) { var m = load(TERBIT, {}); return (m[APP] || {})[id] || ''; }
  function setTerbit(id, v) { var m = load(TERBIT, {}); m[APP] = m[APP] || {}; m[APP][id] = v; save(TERBIT, m); }

  function shell(title) {
    if (!dlg) {
      statusEl = h('p', { class: 'edc-status', role: 'status', 'aria-live': 'polite' });
      body = h('div', { class: 'edc-body' });
      dlg = h('dialog', { class: 'edc-dlg', 'aria-labelledby': 'edp-h' }, [
        h('div', { class: 'edc-head' }, [h('h2', { id: 'edp-h' }), h('button', { type: 'button', class: 'edc-x', 'aria-label': 'Tutup', text: '×', onclick: function () { dlg.close(); } })]),
        body, statusEl]);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg);
    }
    dlg.querySelector('#edp-h').textContent = title;
    body.textContent = ''; say('');
    if (!dlg.open) dlg.showModal();
  }
  function field(id, label, input, help) { input.id = id; return h('div', { class: 'edp-f' }, [h('label', { for: id, text: label }), input, help ? h('p', { class: 'edc-help', text: help }) : null]); }
  function input(v, max, ph) { return h('input', { class: 'edc-in', type: 'text', maxlength: String(max), value: v || '', placeholder: ph || null }); }
  function select(opts, v) { var s = h('select', { class: 'edc-in' }, opts.map(function (o) { return h('option', { value: o[0], text: o[1] }); })); s.value = v || opts[0][0]; return s; }

  function profile(next) {
    var name = input('', 60, 'Contoh: Bu Rina Wulandari'), school = input('', 120, 'Nama sekolah (opsional)');
    body.append(h('p', { text: 'Sebelum menerbitkan, isi nama tampil. Nama ini tercantum di setiap karya Anda dan dilihat guru lain. Jangan cantumkan email atau nomor telepon.' }),
      field('edp-nm', 'Nama tampil', name), field('edp-sc', 'Sekolah', school),
      h('div', { class: 'edc-row edc-gap' }, [h('button', { type: 'button', class: 'edc-b edc-pri', text: 'Simpan profil', onclick: function () {
        say('Menyimpan profil…');
        api('me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.value, school: school.value }) }).then(function () { next(); }, function (e) { say(e.message, true); });
      } })]));
  }

  function open() {
    shell('Terbitkan ke Pustaka · ' + NAMES[APP]); say('Memeriksa akun…');
    Promise.all([api('me').then(function (r) { return r.json(); }), A.list()]).then(function (x) {
      var me = x[0], works = x[1], ac = me.access || {}; say('');
      if (!ac.active) return body.append(h('p', { text: 'Menerbitkan ke Pustaka membutuhkan paket PRO aktif.' }), h('a', { class: 'edc-b edc-pri', href: '/akun/', target: '_top', text: 'Buka halaman Akun' }));
      if ((ac.apps || []).indexOf(APP) < 0) return body.append(h('p', { text: 'Hak akses Anda belum mencakup ' + NAMES[APP] + '.' }));
      if (!ac.enabled) return body.append(h('p', { text: 'Publikasi Pustaka sedang ditutup sementara oleh admin. Coba lagi nanti.' }));
      if (!me.author) return profile(open);
      form(me, works);
    }).catch(function (e) { say(e.message, true); });
  }

  function form(me, works) {
    var ac = me.access, mine = {}; (me.items || []).forEach(function (i) { mine[i.id] = i; });
    body.append(h('p', { class: 'edc-help', text: 'Karya diperiksa admin sebelum tampil. ' + (ac.trial ? 'PRO Gratis: ' : '') + 'Terpakai ' + ac.items + ' dari ' + ac.items_max + ' karya. Batas paket ' + ac.pkg_kb + ' KB setelah dikompres.' }));
    if (!works.length) return body.append(h('p', { text: 'Belum ada karya di perangkat ini untuk diterbitkan. Buat dulu di ' + NAMES[APP] + '.' }));
    var pick = select(works.map(function (w) { return [w.id, w.title + ' · ' + w.info]; }), works[0].id);
    var title = input('', 120), sum = h('textarea', { class: 'edc-in', rows: '3', maxlength: '600', placeholder: 'Untuk apa karya ini, cara memakainya, dan catatan untuk guru lain.' });
    var subject = input('', 60, 'Contoh: Informatika'), level = select(LEVELS.map(function (l) { return [l, l]; }), 'SMP'), grade = input('', 30, 'Contoh: VII'), phase = select(PHASES, '');
    var topic = input('', 120, 'Contoh: Jaringan komputer'), tags = input('', 240, 'Pisahkan dengan koma');
    var lic = select(LIC.map(function (l) { return [l[0], l[1]]; }), 'adaptasi'), licHelp = h('p', { class: 'edc-help' });
    var info = h('div', { class: 'edp-note', 'aria-live': 'polite' }), upd = h('input', { type: 'checkbox', id: 'edp-up', checked: true }), updBox = h('label', { class: 'edp-chk', for: 'edp-up' }, [upd, h('span', { text: 'Kirim sebagai versi baru dari karya yang sudah saya terbitkan' })]);
    var agree = h('input', { type: 'checkbox', id: 'edp-ok' }), send = h('button', { type: 'button', class: 'edc-b edc-pri', text: 'Kirim ke Pustaka' });
    function cur() { return works.filter(function (w) { return w.id === pick.value; })[0]; }
    function fill() {
      var w = cur(), t = terbitOf(w.id), it = t && mine[t], as = asalOf(w.id);
      title.value = it ? it.title : w.title; subject.value = it ? it.subject : w.subject; grade.value = it ? it.grade : w.grade;
      if (it) { sum.value = it.summary || ''; topic.value = it.topic || ''; tags.value = it.tags || ''; level.value = it.level; phase.value = it.phase || ''; lic.value = it.license; }
      else { sum.value = ''; topic.value = ''; tags.value = ''; phase.value = PHASES.some(function (p) { return p[0] === w.phase; }) ? w.phase : ''; if (w.level && LEVELS.indexOf(w.level) >= 0) level.value = w.level; }
      licHelp.textContent = LIC.filter(function (l) { return l[0] === lic.value; })[0][2];
      info.textContent = ''; updBox.hidden = !it; send.disabled = false;
      if (it) info.append(h('p', { text: 'Sudah diterbitkan sebagai "' + it.title + '" (' + (STATUS[it.status] || it.status) + ', versi ' + it.version + '). Versi baru ditinjau ulang admin.' }));
      if (as && !(as.item && mine[as.item])) {
        info.append(h('p', { text: 'Karya ini berasal dari Pustaka: "' + as.judul + '" oleh ' + as.pembuat + ' (' + (as.lisensi === 'adaptasi' ? 'Boleh diadaptasi' : 'Boleh digunakan') + ').' }));
        if (as.lisensi !== 'adaptasi') { info.append(h('p', { class: 'edc-bad', text: 'Lisensinya tidak mengizinkan penerbitan ulang. Anda tetap bisa memakainya di kelas.' })); send.disabled = true; }
        else info.append(h('p', { class: 'edc-help', text: 'Akan diterbitkan sebagai karya turunan dengan menyebut sumber aslinya.' }));
      }
    }
    pick.addEventListener('change', fill); lic.addEventListener('change', function () { licHelp.textContent = LIC.filter(function (l) { return l[0] === lic.value; })[0][2]; });
    send.addEventListener('click', function () {
      var w = cur(); if (!w) return;
      if (!agree.checked) return say('Centang pernyataan kepemilikan karya dulu.', true);
      var as = asalOf(w.id), t = terbitOf(w.id), useUpd = !!(t && mine[t] && upd.checked);
      var meta = { app: APP, title: title.value, summary: sum.value, subject: subject.value, level: level.value, grade: grade.value, phase: phase.value, topic: topic.value, tags: tags.value, license: lic.value, source_item: as && as.item && !mine[as.item] ? as.item : null };
      var pkg = { format: 'rutus-karya/1', app: APP, data_format: FMT[APP], judul: title.value, data: A.prep(w) };
      send.disabled = true; say('Mengemas dan mengirim…');
      gz(JSON.stringify(pkg)).then(function (blob) {
        if (blob.size > ac.pkg_kb * 1024) throw new Error('Ukuran karya ' + size(blob.size) + ' setelah dikompres, melebihi batas ' + ac.pkg_kb + ' KB. Kecilkan atau kurangi gambar di dalamnya.');
        var f = new FormData(); f.set('meta', JSON.stringify(meta)); f.set('package', blob, 'karya.json.gz');
        return api(useUpd ? 'items/' + t : 'items', { method: useUpd ? 'PUT' : 'POST', body: f });
      }).then(function (r) { return r.json(); }).then(function (d) {
        setTerbit(w.id, d.id);
        body.textContent = '';
        body.append(h('p', { text: 'Terkirim. "' + title.value + '" tampil di Pustaka setelah ditinjau admin. Pantau statusnya di halaman Akun.' }), h('a', { class: 'edc-b edc-pri', href: '/akun/#pustaka', target: '_top', text: 'Lihat karya saya di Akun' }));
        say('');
      }).catch(function (e) { send.disabled = false; say(e.message, true); });
    });
    body.append(field('edp-pick', 'Karya di perangkat ini', pick), info, updBox,
      field('edp-t', 'Judul', title), field('edp-s', 'Ringkasan', sum, 'Lima butir pertama tampil sebagai pratinjau publik. Kunci jawaban dan pembahasan tidak ditampilkan.'),
      h('div', { class: 'edp-grid' }, [field('edp-m', 'Mata pelajaran', subject), field('edp-l', 'Jenjang', level), field('edp-g', 'Kelas', grade), field('edp-p', 'Fase', phase)]),
      field('edp-tp', 'Topik', topic), field('edp-k', 'Kata kunci', tags), field('edp-lc', 'Lisensi', lic), licHelp,
      h('label', { class: 'edp-chk', for: 'edp-ok' }, [agree, h('span', { text: 'Karya ini milik saya atau boleh saya bagikan, tidak memuat data pribadi murid, dan saya setuju dengan Syarat penggunaan Pustaka Guru.' })]),
      h('p', { class: 'edc-help' }, [h('a', { href: '/terms/#pustaka', target: '_blank', rel: 'noopener', text: 'Baca Syarat penggunaan' })]),
      h('div', { class: 'edc-row edc-gap' }, [send]));
    fill();
  }

  function impor(t) {
    var A2 = A, label = A2.replace ? 'Ganti dek saat ini' : 'Tambahkan ke ' + NAMES[APP];
    shell('Gunakan karya dari Pustaka');
    var go = h('button', { type: 'button', class: 'edc-b ' + (A2.replace ? 'edc-red' : 'edc-pri'), text: label });
    body.append(h('p', {}, [h('b', { text: t.title || 'Karya Pustaka' }), document.createTextNode(t.author ? ' oleh ' + t.author : '')]),
      h('p', { text: A2.replace ? 'Learning Media Studio menyimpan satu dek. Dek yang sedang terbuka di perangkat ini akan diganti. Simpan dulu lewat tombol Cloud bila masih diperlukan.' : 'Karya ditambahkan sebagai salinan baru milik Anda. Karya asli tidak berubah, dan karya Anda yang lain tetap ada.' }),
      h('p', { class: 'edc-help', text: t.license === 'pakai' ? 'Lisensi Boleh digunakan: pakai di kelas Anda, tetapi jangan terbitkan ulang.' : 'Lisensi Boleh diadaptasi: boleh diubah dan diterbitkan ulang dengan menyebut sumber.' }),
      h('div', { class: 'edc-row edc-gap' }, [go]));
    go.addEventListener('click', function () {
      go.disabled = true; say('Mengunduh karya…');
      api('items/' + t.id + '/package').then(function (r) { return r.arrayBuffer(); }).then(ungz).then(function (txt) {
        var p = JSON.parse(txt);
        if (!p || p.format !== 'rutus-karya/1' || p.app !== APP || p.data_format !== FMT[APP]) throw new Error('Format karya tidak cocok dengan ' + NAMES[APP] + '.');
        return A2.put(p.data, p.judul).then(function (localId) {
          var a = p.asal || {}; setAsal(localId, { item: a.item || t.id, judul: p.judul || t.title || '', pembuat: a.pembuat || t.author || '', lisensi: a.lisensi || t.license || '' });
          say('Karya ditambahkan. Memuat ulang…'); setTimeout(function () { location.reload(); }, 700);
        });
      }).catch(function (e) { go.disabled = false; say(e.message, true); });
    });
  }

  function pending() {
    var t = load(IMPOR, null);
    if (!t || t.app !== APP || !/^[a-z0-9]{12}$/.test(t.id || '') || Date.now() - Number(t.at || 0) > 15 * 60000) return;
    try { localStorage.removeItem(IMPOR); } catch (e) { }
    impor(t);
  }

  if (!document.querySelector('link[href="/edu-cloud.css"]')) document.head.append(h('link', { rel: 'stylesheet', href: '/edu-cloud.css' }));
  window.EDU_PUSTAKA = { open: open };
  if (document.readyState === 'complete') setTimeout(pending, 300); else window.addEventListener('load', function () { setTimeout(pending, 300); });
})();
