(function () {
  'use strict';
  var me = document.currentScript, APP = me && me.getAttribute('data-app');
  var APPS = {
    'lesson-planner': { name: 'Lesson Planner', ls: ['rpp-generator:', 'rt_deck_v1', 'rt_slides_v1'], idb: [] },
    'assessment-studio': { name: 'Assessment Studio', ls: ['kumer_'], idb: [] },
    'learning-media-studio': { name: 'Learning Media Studio', ls: ['edu.lms.'], idb: [] },
    'quiz-studio': { name: 'Quiz Studio', ls: ['edu.quizstudio.'], idb: ['edu-quizstudio', 'edu.quizstudio.publications'] },
    'worksheet-studio': { name: 'Worksheet Studio', ls: ['edu.ws.', 'edu.school', 'wsr:'], idb: ['rutus-worksheet'] }
  };
  var A = APPS[APP];
  var PRO = '/akun/?next=' + encodeURIComponent('/tools/' + APP + '/') + '&pilih=studio';
  if (!A || !window.fetch) return;
  var VER = 'edu.cloud.ver', MAX = 1500000, dlg, body, statusEl, cfg;

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); }
    [].concat(kids || []).forEach(function (c) { if (c) e.append(c); });
    return e;
  }
  function say(t, bad) { statusEl.textContent = t || ''; statusEl.className = 'edc-status' + (bad ? ' edc-bad' : ''); }
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function when(iso) { try { return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } }
  function slug(t) { return (String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)) || 'utama'; }
  function vers() { try { return JSON.parse(localStorage.getItem(VER) || '{}') || {}; } catch (e) { return {}; } }
  function setVer(slot, v) { var m = vers(); m[APP + ':' + slot] = v; try { localStorage.setItem(VER, JSON.stringify(m)); } catch (e) { } }

  function loadCfg() {
    if (window.SADIRA_PRO_CONFIG) return Promise.resolve(window.SADIRA_PRO_CONFIG);
    return new Promise(function (res, rej) {
      var s = h('script', { src: '/tools/sadira/pro/config.js' });
      s.onload = function () { window.SADIRA_PRO_CONFIG ? res(window.SADIRA_PRO_CONFIG) : rej(new Error('cfg')); };
      s.onerror = function () { rej(new Error('Layanan akun tidak dapat dimuat.')); };
      document.head.append(s);
    });
  }
  function storeKey() { var m = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(cfg.apiUrl || ''); return m ? 'sb-' + m[1] + '-auth-token' : ''; }
  function token() {
    var k = storeKey(), s;
    try { s = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { s = null; }
    if (s && s.currentSession) s = s.currentSession;
    if (!s || !s.access_token) return Promise.resolve('');
    if (Number(s.expires_at || 0) * 1000 > Date.now() + 60000) return Promise.resolve(s.access_token);
    if (!s.refresh_token) return Promise.resolve('');
    return fetch(cfg.apiUrl + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: cfg.publishableKey || cfg.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (n) {
        if (!n || !n.access_token) return '';
        n.expires_at = n.expires_at || Math.floor(Date.now() / 1000) + Number(n.expires_in || 3600);
        try { localStorage.setItem(k, JSON.stringify(n)); } catch (e) { }
        return n.access_token;
      }).catch(function () { return ''; });
  }
  function api(path, init) {
    init = init || {};
    return token().then(function (t) {
      if (!t) { var e = new Error('login'); e.code = 401; throw e; }
      init.headers = Object.assign({}, init.headers || {}, { Authorization: 'Bearer ' + t });
      return fetch('/api/edu/' + path, init);
    }).then(function (r) {
      if (r.ok) return r;
      return r.json().catch(function () { return {}; }).then(function (d) { var e = new Error(d.detail || 'Permintaan gagal (' + r.status + ').'); e.code = r.status; e.data = d; throw e; });
    });
  }

  function idbDump(name) {
    return new Promise(function (res) {
      var r; try { r = indexedDB.open(name); } catch (e) { return res(null); }
      r.onupgradeneeded = function () { r.transaction.abort(); };
      r.onerror = function () { res(null); };
      r.onsuccess = function () {
        var db = r.result, names = [].slice.call(db.objectStoreNames), out = { version: db.version, stores: {} };
        if (!names.length) { db.close(); return res(out); }
        var t = db.transaction(names, 'readonly');
        names.forEach(function (sn) {
          var st = t.objectStore(sn), meta = { keyPath: st.keyPath, autoIncrement: st.autoIncrement, indexes: [].slice.call(st.indexNames).map(function (i) { var x = st.index(i); return { name: x.name, keyPath: x.keyPath, unique: x.unique, multiEntry: x.multiEntry }; }) };
          var ka = st.getAllKeys(), va = st.getAll();
          va.onsuccess = function () { meta.keys = ka.result; meta.values = va.result; out.stores[sn] = meta; };
        });
        t.oncomplete = function () { db.close(); res(out); };
        t.onerror = t.onabort = function () { db.close(); res(null); };
      };
    });
  }
  function idbOpen(name, version, dump) {
    return new Promise(function (res, rej) {
      var r = version ? indexedDB.open(name, version) : indexedDB.open(name);
      r.onupgradeneeded = function () {
        var db = r.result;
        Object.keys(dump.stores).forEach(function (sn) {
          if (db.objectStoreNames.contains(sn)) return;
          var m = dump.stores[sn], o = {}; if (m.keyPath != null) o.keyPath = m.keyPath; if (m.autoIncrement) o.autoIncrement = true;
          var st = db.createObjectStore(sn, o);
          (m.indexes || []).forEach(function (i) { st.createIndex(i.name, i.keyPath, { unique: i.unique, multiEntry: i.multiEntry }); });
        });
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function (ev) { ev.preventDefault(); rej(r.error); };
    });
  }
  function idbRestore(name, dump) {
    if (!dump || !dump.stores) return Promise.resolve();
    return idbOpen(name, dump.version, dump).catch(function () { return idbOpen(name, 0, dump); }).then(function (db) {
      var names = Object.keys(dump.stores).filter(function (sn) { return db.objectStoreNames.contains(sn); });
      if (!names.length) { db.close(); return; }
      return new Promise(function (res, rej) {
        var t = db.transaction(names, 'readwrite');
        names.forEach(function (sn) {
          var st = t.objectStore(sn), m = dump.stores[sn]; st.clear();
          (m.values || []).forEach(function (v, i) { if (st.keyPath != null) st.put(v); else st.put(v, m.keys[i]); });
        });
        t.oncomplete = function () { db.close(); res(); };
        t.onerror = t.onabort = function () { db.close(); rej(t.error || new Error('Pemulihan gagal.')); };
      });
    });
  }
  function lsKeys() {
    var out = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && !/token/i.test(k) && A.ls.some(function (p) { return k === p || k.indexOf(p) === 0; })) out.push(k);
    }
    return out;
  }
  function snapshot() {
    var ls = {}; lsKeys().forEach(function (k) { ls[k] = localStorage.getItem(k); });
    return Promise.all(A.idb.map(idbDump)).then(function (d) {
      var idb = {}; A.idb.forEach(function (n, i) { if (d[i]) idb[n] = d[i]; });
      return { format: 'rutus-edu-cloud', v: 1, app: APP, at: new Date().toISOString(), ls: ls, idb: idb };
    });
  }
  function gzip(text) { return new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); }
  function gunzip(buf) { return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }

  function save(title, force) {
    var slot = slug(title);
    say('Menyiapkan data…');
    return snapshot().then(function (snap) { return gzip(JSON.stringify(snap)); }).then(function (buf) {
      if (buf.byteLength > MAX) throw new Error('Data studio terlalu besar untuk cadangan cloud (' + size(buf.byteLength) + ', maks. 1,5 MB). Pakai berkas cloud untuk gambar, lalu sisipkan tautannya.');
      say('Mengunggah ' + size(buf.byteLength) + '…');
      var hd = { 'Content-Type': 'application/octet-stream', 'X-Title': encodeURIComponent(title || 'Cadangan utama'), 'X-Base-Version': String(vers()[APP + ':' + slot] || 0) };
      if (force) hd['X-Force'] = '1';
      return api('docs/' + APP + '/' + slot, { method: 'PUT', headers: hd, body: buf });
    }).then(function (r) { return r.json(); }).then(function (d) {
      setVer(slot, d.version); say('Tersimpan ke cloud (versi ' + d.version + ').'); return list();
    }).catch(function (e) {
      if (e.code === 409 && e.data && e.data.error === 'conflict') {
        if (confirm(e.message + '\n\nTimpa cadangan di cloud dengan data dari perangkat ini?')) return save(title, true);
        return say('Penyimpanan dibatalkan.');
      }
      fail(e);
    });
  }
  function restore(d) {
    if (!confirm('Ganti data ' + A.name + ' di perangkat ini dengan cadangan "' + d.title + '" (' + when(d.updated_at) + ')? Data yang belum disimpan ke cloud akan hilang.')) return;
    say('Mengunduh cadangan…');
    var ver = 0;
    api('docs/' + APP + '/' + d.slot).then(function (r) { ver = Number(r.headers.get('X-Version')) || 0; return r.arrayBuffer(); }).then(gunzip).then(function (t) {
      var s = JSON.parse(t);
      if (!s || s.format !== 'rutus-edu-cloud' || s.app !== APP) throw new Error('Cadangan ini bukan untuk ' + A.name + '.');
      lsKeys().forEach(function (k) { localStorage.removeItem(k); });
      Object.keys(s.ls || {}).forEach(function (k) { if (A.ls.some(function (p) { return k === p || k.indexOf(p) === 0; })) localStorage.setItem(k, s.ls[k]); });
      return A.idb.reduce(function (p, n) { return p.then(function () { return idbRestore(n, (s.idb || {})[n]); }); }, Promise.resolve());
    }).then(function () {
      setVer(d.slot, ver); say('Cadangan dipulihkan. Memuat ulang…'); setTimeout(function () { location.reload(); }, 600);
    }).catch(fail);
  }
  function del(d) {
    if (!confirm('Hapus cadangan "' + d.title + '" dari cloud? Data di perangkat ini tidak ikut terhapus.')) return;
    api('docs/' + APP + '/' + d.slot, { method: 'DELETE' }).then(list).catch(fail);
  }
  function fail(e) {
    if (e && e.code === 401) return render(false);
    say(e && e.message ? e.message : 'Terjadi kendala. Coba lagi.', true);
    if (e && e.code === 402) statusEl.append(' ', h('a', { href: PRO, text: 'Pilih paket PRO' }));
  }

  var listEl;
  function list() {
    return api('docs?app=' + APP).then(function (r) { return r.json(); }).then(function (d) {
      listEl.textContent = '';
      if (!d.docs.length) return listEl.append(h('li', { class: 'edc-empty', text: 'Belum ada cadangan cloud untuk ' + A.name + '.' }));
      d.docs.forEach(function (x) {
        listEl.append(h('li', {}, [
          h('div', { class: 'edc-meta' }, [h('b', { text: x.title }), h('span', { text: when(x.updated_at) + ' · ' + size(x.bytes) + ' · versi ' + x.version })]),
          h('div', { class: 'edc-acts' }, [h('button', { type: 'button', class: 'edc-b', text: 'Pulihkan', onclick: function () { restore(x); } }), h('button', { type: 'button', class: 'edc-b edc-del', text: 'Hapus', onclick: function () { del(x); } })])
        ]));
      });
    }).catch(fail);
  }
  function render(logged) {
    body.textContent = '';
    if (!logged) {
      body.append(h('p', { text: 'Simpan data ' + A.name + ' ke akun Rutusdev Edu agar bisa dibuka di perangkat lain. Fitur ini bagian dari paket PRO: pilih paket lalu masuk sekali di Akun Rutusdev Edu, setelah itu Anda kembali ke sini.' }),
        h('a', { class: 'edc-b edc-pri', href: PRO, text: 'Pilih paket dan masuk' }));
      return say('');
    }
    var title = h('input', { id: 'edc-title', class: 'edc-in', maxlength: '80', value: 'Cadangan utama' });
    listEl = h('ul', { class: 'edc-list', 'aria-live': 'polite' });
    body.append(
      h('label', { for: 'edc-title', text: 'Nama cadangan' }),
      h('div', { class: 'edc-row' }, [title, h('button', { type: 'button', class: 'edc-b edc-pri', text: 'Simpan ke cloud', onclick: function () { save(title.value.trim()); } })]),
      h('p', { class: 'edc-help', text: 'Nama yang sama menimpa cadangan lama. Pakai nama berbeda untuk menyimpan beberapa versi.' }),
      h('h3', { text: 'Cadangan tersimpan' }), listEl,
      h('p', { class: 'edc-help' }, [h('a', { href: '/akun/', text: 'Kelola paket, berkas, dan pengumpul hasil di halaman Akun' })]));
    say('Memuat daftar…'); list().then(function () { if (!/gagal|kendala|batas|paket/i.test(statusEl.textContent)) say(''); });
  }
  function open() {
    if (!dlg) {
      statusEl = h('p', { class: 'edc-status', role: 'status' });
      body = h('div', { class: 'edc-body' });
      dlg = h('dialog', { class: 'edc-dlg', 'aria-labelledby': 'edc-h' }, [
        h('div', { class: 'edc-head' }, [h('h2', { id: 'edc-h', text: 'Cloud · ' + A.name }), h('button', { type: 'button', class: 'edc-x', 'aria-label': 'Tutup', text: '×', onclick: function () { dlg.close(); } })]),
        body, statusEl]);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg);
    }
    if (!window.CompressionStream || !window.DecompressionStream) { body.textContent = ''; say('Peramban ini belum mendukung cadangan cloud. Perbarui Chrome, Edge, Firefox, atau Safari.', true); return dlg.showModal(); }
    body.textContent = ''; say('Memeriksa akun…'); dlg.showModal();
    loadCfg().then(function (c) { cfg = c; return token(); }).then(function (t) { render(!!t); }).catch(fail);
  }
  function qrLoad() {
    if (window.QSQR) return Promise.resolve();
    return new Promise(function (ok, no) { var s = h('script', { src: '/tools/quiz-studio/qr.js' }); s.onload = ok; s.onerror = no; document.head.append(s); });
  }
  function call(p, i) { return loadCfg().then(function (c) { cfg = c; return api(p, i); }); }
  function share(o) {
    var st = h('p', { class: 'edc-status', role: 'status', 'aria-live': 'polite' }), out = h('div', { class: 'edc-out' }), make = h('button', { type: 'button', class: 'edc-b edc-pri' }), box = h('div', { class: 'edc-share' });
    function note(t, bad) { st.textContent = t || ''; st.className = 'edc-status' + (bad ? ' edc-bad' : ''); }
    function copy(u, field) {
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { note('Tautan tersalin. Tempel di grup kelas atau pesan.'); }, function () { field.focus(); field.select(); note('Salin manual: tautan sudah dipilih di kolom.'); });
    }
    function qr(u) {
      var w = h('div', { class: 'edc-qr' });
      qrLoad().then(function () {
        var m = window.QSQR(u); if (!m) return;
        var k = 6, c = h('canvas', { role: 'img', 'aria-label': 'Kode QR tautan murid' }), g; c.width = c.height = (m.length + 8) * k; g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
        m.forEach(function (r, y) { r.forEach(function (d, x) { if (d) g.fillRect((x + 4) * k, (y + 4) * k, k, k); }); });
        w.append(c, h('a', { class: 'edc-b', href: c.toDataURL('image/png'), download: slug(o.title()) + '-qr.png', text: 'Unduh QR' }));
      }, function () { w.append(h('p', { class: 'edc-help', text: 'Kode QR belum bisa dibuat. Muat ulang halaman.' })); });
      return w;
    }
    function draw() {
      var v = o.get(); out.textContent = '';
      make.textContent = v && v.url ? 'Perbarui tautan murid' : 'Buat tautan murid';
      if (!v || !v.url) return out.append(h('p', { class: 'edc-help', text: 'Tautan dibuat dari isi terbaru. Murid cukup membuka tautan atau memindai QR, tanpa akun dan tanpa mengunduh berkas.' }));
      var field = h('input', { class: 'edc-in', readonly: 'readonly', value: v.url, 'aria-label': 'Tautan murid', onfocus: function () { field.select(); } });
      var wa = 'https://wa.me/?text=' + encodeURIComponent(o.text(v.url));
      out.append(
        h('label', { text: 'Tautan murid' }),
        h('div', { class: 'edc-row' }, [field, h('button', { type: 'button', class: 'edc-b edc-pri', text: 'Salin tautan', onclick: function () { copy(v.url, field); } })]),
        h('div', { class: 'edc-row edc-gap' }, [
          h('a', { class: 'edc-b edc-wa', href: wa, target: '_blank', rel: 'noopener noreferrer', text: 'Bagikan ke WhatsApp' }),
          navigator.share ? h('button', { type: 'button', class: 'edc-b', text: 'Bagikan lainnya', onclick: function () { navigator.share({ title: o.title(), text: o.text(v.url) }).catch(function () { }); } }) : null,
          h('a', { class: 'edc-b', href: v.url, target: '_blank', rel: 'noopener', text: 'Buka tautan' })
        ]),
        qr(v.url),
        h('p', { class: 'edc-help', text: 'Setelah mengubah isi, tekan "Perbarui tautan murid". Tautan dan QR tetap sama.' }),
        h('button', { type: 'button', class: 'edc-b edc-red', text: 'Hapus tautan', onclick: function () {
          if (!confirm('Hapus tautan ini? Murid tidak bisa membukanya lagi. Hasil yang sudah terkirim tetap tersimpan.')) return;
          call('pages/' + v.id, { method: 'DELETE' }).then(function () { o.set(null); draw(); note('Tautan dihapus.'); }, function (e) { if (e.code === 404) { o.set(null); draw(); note('Tautan sudah tidak ada.'); } else note(e.message, true); });
        } }));
    }
    make.addEventListener('click', function () {
      make.disabled = true; note('Menyiapkan lembar…');
      Promise.resolve().then(o.html).then(function (html) {
        note('Mengunggah…');
        var v = o.get(), hd = { 'Content-Type': 'text/html;charset=utf-8', 'X-App': APP, 'X-Title': encodeURIComponent(String(o.title() || A.name).slice(0, 120)) };
        if (v && v.id) hd['X-Page'] = v.id;
        return call('pages', { method: 'POST', headers: hd, body: html });
      }).then(function (r) { return r.json(); }).then(function (d) {
        o.set({ id: d.id, url: d.url }); draw(); note(d.updated ? 'Tautan diperbarui dengan isi terbaru.' : 'Tautan murid siap dibagikan.');
      }, function (e) { if (e && e.message !== 'batal') note(e && e.code === 401 ? 'Sesi berakhir. Masuk lagi di halaman Akun.' : (e && e.message) || 'Gagal membuat tautan.', true); else note(''); })
        .then(function () { make.disabled = false; });
    });
    box.append(h('h2', { text: 'Tautan murid' }), make, out, st);
    draw();
    return box;
  }
  function cell(v) { var t = v == null ? '' : String(v); return '"' + (/^[=+\-@\t\r]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"'; }
  function recap(o) {
    var KEY = 'edu.rekap.' + APP, st = h('p', { class: 'edc-status', role: 'status', 'aria-live': 'polite' }), out = h('div'), rows = [], box = h('div', { class: 'edc-share' });
    function notes() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
    function keep(id, k, v) { var m = notes(); m[id] = m[id] || {}; m[id][k] = v; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } }
    function note(t, bad) { st.textContent = t || ''; st.className = 'edc-status' + (bad ? ' edc-bad' : ''); }
    function score(r) { var x = r.result || {}; return x.score != null ? x.score : (x.manual_pending || x.pending) ? 'Dinilai guru' : '-'; }
    function csv() {
      if (!rows.length) return note('Belum ada hasil untuk diunduh.');
      var n = notes(), hd = ['Waktu', 'Nama', 'Kelas', 'Nomor', 'Judul', 'Nilai otomatis', 'Benar', 'Salah', 'Kosong', 'Perlu dicek', 'Durasi (menit)', 'Skor guru', 'Catatan guru'];
      var body = rows.map(function (r) { var x = r.result || {}, m = n[r.id] || {}; return [when(r.created_at), r.name, r.cls, r.num, r.title, x.score, x.correct, x.wrong, x.unanswered, x.manual_pending != null ? x.manual_pending : x.pending, Math.round((x.duration_seconds || 0) / 60), m.s, m.n].map(cell).join(','); });
      var a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + [hd.map(cell).join(',')].concat(body).join('\r\n')], { type: 'text/csv;charset=utf-8' })), download: 'rekap-' + slug(o.title()) + '.csv' });
      document.body.append(a); a.click(); a.remove();
    }
    function draw() {
      out.textContent = '';
      if (!rows.length) return out.append(h('p', { class: 'edc-help', text: 'Belum ada kiriman murid. Hasil muncul di sini begitu murid menekan Kirim di tautan murid.' }));
      var sc = rows.filter(function (r) { return r.result && r.result.score != null; }), n = notes();
      out.append(h('p', { class: 'edc-help', text: rows.length + ' kiriman' + (sc.length ? ' · rata-rata nilai otomatis ' + Math.round(sc.reduce(function (a, r) { return a + Number(r.result.score); }, 0) / sc.length) : '') }));
      rows.slice(0, 300).forEach(function (r, i) {
        var x = r.result || {}, m = n[r.id] || {}, d = h('details', { class: 'edc-res' }, [h('summary', { text: r.name + ' · ' + (r.cls || '-') + ' · ' + score(r) })]);
        d.append(h('p', { class: 'edc-help', text: when(r.created_at) + ' · benar ' + (x.correct || 0) + ' · salah ' + (x.wrong || 0) + (x.unanswered ? ' · kosong ' + x.unanswered : '') + ((x.manual_pending || x.pending) ? ' · perlu dicek ' + (x.manual_pending || x.pending) : '') }));
        var lines = o.detail ? o.detail(r) : [];
        if (lines.length) d.append(h('ol', { class: 'edc-ans' }, lines.map(function (l) { return h('li', {}, [h('b', { text: l.q }), h('span', { text: l.a || '-' }), l.g ? h('small', { text: l.g }) : null]); })));
        var sid = 'rk-s-' + i, nid = 'rk-n-' + i, si = h('input', { id: sid, class: 'edc-in', type: 'number', min: '0', max: '100', inputmode: 'numeric', value: m.s || '' }), ni = h('input', { id: nid, class: 'edc-in', maxlength: '300', value: m.n || '' });
        si.addEventListener('input', function () { keep(r.id, 's', si.value); }); ni.addEventListener('input', function () { keep(r.id, 'n', ni.value); });
        d.append(h('label', { for: sid, text: 'Skor guru (0 sampai 100)' }), si, h('label', { for: nid, text: 'Catatan guru' }), ni);
        out.append(d);
      });
      if (rows.length > 300) out.append(h('p', { class: 'edc-help', text: 'Menampilkan 300 kiriman terbaru. CSV berisi semuanya.' }));
    }
    function load() {
      var id = o.collector();
      if (!id) { rows = []; draw(); return note('Belum ada pengumpul hasil. Buat tautan murid dahulu, lalu tekan Muat ulang. Rekap terisi otomatis dari cloud.'); }
      note('Memuat hasil…');
      call('collectors/' + id + '/results?ref=' + encodeURIComponent(o.ref())).then(function (r) { return r.json(); }).then(function (d) { rows = d.results || []; draw(); note(''); }, function (e) { note(e && e.code === 404 ? 'Pengumpul hasil tidak ditemukan. Buat ulang tautan murid.' : (e && e.message) || 'Hasil belum bisa dimuat.', true); });
    }
    box.append(h('h2', { text: 'Rekap hasil murid' }), h('p', { class: 'edc-help', text: 'Diambil langsung dari cloud, sama dengan Akun → Pengumpul hasil. Skor dan catatan guru tersimpan di peramban ini dan ikut di CSV.' }),
      h('div', { class: 'edc-row' }, [h('button', { type: 'button', class: 'edc-b edc-pri', text: 'Muat ulang', onclick: load }), h('button', { type: 'button', class: 'edc-b', text: 'Unduh rekap CSV', onclick: csv }), h('a', { class: 'edc-b', href: '/akun/#pengumpul', target: '_top', text: 'Semua hasil di Akun' })]),
      st, out);
    load();
    return box;
  }
  if (!window.EDU_RUANG) return;
  document.head.append(h('link', { rel: 'stylesheet', href: '/edu-cloud.css' }));
  window.EDU_CLOUD = { open: open, share: share, recap: recap, name: A.name, api: call };
})();
