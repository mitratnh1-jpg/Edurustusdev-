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
  var RS = "(function(){var R=window.AX_ROSTER;if(!R||!R.length)return;var P=[['we-c','we-n',''],['qs-class','qs-name','qs-num'],['axgk','axgn',''],['axkl','axnm','']];function op(s,v,t){var o=document.createElement('option');o.value=v;o.textContent=t;s.appendChild(o)}function put(i,v){if(!i)return;i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}function lw(t){return String(t||'').trim().toLowerCase()}function mk(p){var c=document.getElementById(p[0]),n=document.getElementById(p[1]),u=p[2]?document.getElementById(p[2]):null;if(!n||n.getAttribute('data-axr'))return;n.setAttribute('data-axr','1');var sc=document.createElement('select'),sn=document.createElement('select');sc.className=sn.className=n.className;sc.setAttribute('aria-label','Pilih kelas');sn.setAttribute('aria-label','Pilih nama');sc.style.width=sn.style.width='100%';op(sc,'','Pilih kelas');R.forEach(function(k,i){op(sc,String(i),k.k)});function fill(){sn.textContent='';op(sn,'',sc.value===''?'Pilih kelas dulu':'Pilih nama');var k=R[+sc.value];if(sc.value!==''&&k)k.n.forEach(function(x,j){op(sn,String(j),x[0])});sn.disabled=sc.value===''}sc.onchange=function(){fill();put(c,sc.value===''?'':R[+sc.value].k);put(n,'');if(u)put(u,'')};sn.onchange=function(){var k=R[+sc.value],x=k&&k.n[+sn.value];put(n,x?x[0]:'');if(u)put(u,x&&x[1]?String(x[1]):'')};var ci=R.length===1?0:-1;R.forEach(function(k,i){if(c&&lw(c.value)&&lw(k.k)===lw(c.value))ci=i});if(ci>=0){sc.value=String(ci);if(c&&lw(c.value)!==lw(R[ci].k))put(c,R[ci].k)}fill();if(ci>=0&&n.value)R[ci].n.forEach(function(x,j){if(lw(x[0])===lw(n.value))sn.value=String(j)});sc.id=p[1]+'-rk';sn.id=p[1]+'-rn';function lab(i){var l=i.id?document.querySelector('label[for='+i.id+']'):null;if(!l&&i.previousElementSibling&&i.previousElementSibling.tagName==='LABEL')l=i.previousElementSibling;return l}n.style.display='none';if(c){c.style.display='none';var ln=lab(n),lc=lab(c),sw=!!(n.compareDocumentPosition(c)&4);if(sw){n.parentNode.insertBefore(sc,n);c.parentNode.insertBefore(sn,c);if(ln){ln.textContent='Kelas';ln.setAttribute('for',sc.id)}if(lc){lc.textContent='Nama';lc.setAttribute('for',sn.id)}}else{n.parentNode.insertBefore(sn,n);c.parentNode.insertBefore(sc,c);if(ln)ln.setAttribute('for',sn.id);if(lc)lc.setAttribute('for',sc.id)}}else{n.parentNode.insertBefore(sc,n);n.parentNode.insertBefore(sn,n)}if(R.length===1)sc.disabled=true}function run(){P.forEach(function(p){if(p[1]==='axnm'&&document.getElementById('axgn'))return;mk(p)})}function boot(){run();new MutationObserver(run).observe(document.body,{childList:true,subtree:true})}if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot)})();";
  var SV = '<svg viewBox="0 0 96 64" aria-hidden="true" focusable="false">';
  var ALUR = [
    ['Buat tautan', 'Pilih kelas Hadir, lalu tekan "Buat tautan murid". Isi terbaru diunggah ke server.', SV + '<rect width="96" height="64" rx="10" fill="#f4f1ec"/><rect x="10" y="10" width="50" height="44" rx="5" fill="#fff" stroke="#e5e0da"/><rect x="16" y="17" width="30" height="4" rx="2" fill="#0369a1"/><rect x="16" y="26" width="38" height="3" rx="1.5" fill="#cbd5e1"/><rect x="16" y="32" width="32" height="3" rx="1.5" fill="#cbd5e1"/><rect x="16" y="41" width="38" height="8" rx="4" fill="#0369a1"/><path d="M68 32h16M78 26l6 6-6 6" stroke="#0369a1" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
    ['Bagikan', 'Kirim lewat WhatsApp, salin tautan ke grup kelas, atau tampilkan QR di depan kelas.', SV + '<rect width="96" height="64" rx="10" fill="#f4f1ec"/><rect x="10" y="12" width="36" height="36" rx="4" fill="#fff" stroke="#e5e0da"/><rect x="15" y="17" width="9" height="9" fill="#0f172a"/><rect x="32" y="17" width="9" height="9" fill="#0f172a"/><rect x="15" y="34" width="9" height="9" fill="#0f172a"/><rect x="29" y="31" width="4" height="4" fill="#0f172a"/><rect x="35" y="37" width="6" height="6" fill="#0f172a"/><circle cx="70" cy="30" r="15" fill="#22a653"/><path d="M63 37l2-6a8 8 0 1 1 3 3z" fill="#fff"/><rect x="58" y="50" width="26" height="4" rx="2" fill="#cbd5e1"/></svg>'],
    ['Murid membuka', 'Murid membuka tautan di peramban HP atau laptop. Tanpa akun, tanpa memasang aplikasi.', SV + '<rect width="96" height="64" rx="10" fill="#7fd3f0"/><rect x="34" y="6" width="28" height="52" rx="5" fill="#0f172a"/><rect x="37" y="11" width="22" height="40" rx="2" fill="#fff"/><rect x="40" y="14" width="16" height="4" rx="2" fill="#e0f2fe"/><rect x="40" y="22" width="16" height="3" rx="1.5" fill="#cbd5e1"/><rect x="40" y="28" width="12" height="3" rx="1.5" fill="#cbd5e1"/><rect x="40" y="40" width="16" height="6" rx="3" fill="#0369a1"/><circle cx="18" cy="40" r="7" fill="#f6dfa8"/><path d="M8 58a10 10 0 0 1 20 0z" fill="#fb923c"/><circle cx="78" cy="22" r="6" fill="#fff" opacity=".8"/><circle cx="84" cy="24" r="4" fill="#fff" opacity=".8"/></svg>'],
    ['Kerjakan dan kirim', 'Murid memilih kelas dan namanya, mengerjakan, lalu menekan Kirim ke guru.', SV + '<rect width="96" height="64" rx="10" fill="#f4f1ec"/><rect x="10" y="10" width="76" height="44" rx="5" fill="#fff" stroke="#e5e0da"/><rect x="16" y="16" width="30" height="7" rx="3" fill="#e0f2fe" stroke="#0369a1"/><rect x="50" y="16" width="30" height="7" rx="3" fill="#e0f2fe" stroke="#0369a1"/><circle cx="20" cy="31" r="3" fill="#10b981"/><rect x="26" y="29.5" width="34" height="3" rx="1.5" fill="#cbd5e1"/><circle cx="20" cy="39" r="3" fill="none" stroke="#94a3b8"/><rect x="26" y="37.5" width="28" height="3" rx="1.5" fill="#cbd5e1"/><rect x="58" y="42" width="22" height="8" rx="4" fill="#22a653"/><path d="M64 46h10M71 43l3 3-3 3" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>'],
    ['Lihat nilai', 'Nilai dihitung server. Buka Akun, Ruang pengumpulan untuk rekap per kelas dan unduh CSV.', SV + '<rect width="96" height="64" rx="10" fill="#f4f1ec"/><rect x="10" y="10" width="50" height="44" rx="5" fill="#fff" stroke="#e5e0da"/><rect x="16" y="16" width="38" height="5" rx="1" fill="#e0f2fe"/><rect x="16" y="26" width="20" height="4" rx="1" fill="#cbd5e1"/><rect x="40" y="26" width="14" height="4" rx="1" fill="#10b981"/><rect x="16" y="34" width="20" height="4" rx="1" fill="#cbd5e1"/><rect x="40" y="34" width="10" height="4" rx="1" fill="#10b981"/><rect x="16" y="42" width="20" height="4" rx="1" fill="#cbd5e1"/><rect x="40" y="42" width="12" height="4" rx="1" fill="#10b981"/><rect x="66" y="34" width="6" height="18" rx="1" fill="#38bdf8"/><rect x="74" y="24" width="6" height="28" rx="1" fill="#0369a1"/><rect x="82" y="30" width="6" height="22" rx="1" fill="#22a653"/></svg>']
  ];
  var ALUR_KEY = 'edu.alur.murid';
  function alurMurid() {
    var d = h('details', { class: 'edc-alur' }), ol = h('ol', { class: 'edc-alur-l' });
    try { if (localStorage.getItem(ALUR_KEY) !== '0') d.open = true; } catch (e) { d.open = true; }
    d.addEventListener('toggle', function () { try { localStorage.setItem(ALUR_KEY, d.open ? '1' : '0'); } catch (e) { } });
    ALUR.forEach(function (x, i) {
      var g = h('span', { class: 'edc-alur-g' }); g.innerHTML = x[2];
      ol.append(h('li', {}, [g, h('b', { text: (i + 1) + '. ' + x[0] }), h('span', { text: x[1] })]));
    });
    d.append(h('summary', { text: 'Cara murid mengerjakan (5 langkah)' }), ol, h('p', { class: 'edc-help', text: 'Tautan selalu memakai alamat edu.rutusdev.com, jadi murid tidak perlu aplikasi Android. Satu murid yang selesai memakai satu kiriman dari kuota bulan ini.' }));
    return d;
  }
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
    // Halaman murid (PRO): tautan "developed by" ke rutusdev.com menjadi teks biasa dan tautan donasi dibuang. Berjalan di halaman murid, juga untuk footer yang dibuat skrip kuis/lembar kerja.
    function bersihkanTautan() {
      function f() {
        var a = document.querySelectorAll('a[href*="rutusdev.com"]'), i, e, h, s;
        for (i = 0; i < a.length; i++) {
          e = a[i]; h = e.getAttribute('href') || '';
          if (/\/donasi/.test(h)) { e.remove(); continue; }
          if (/^https?:\/\/(www\.)?rutusdev\.com\/?$/i.test(h)) { s = document.createElement('span'); s.className = e.className; s.innerHTML = e.innerHTML; e.parentNode.replaceChild(s, e); }
        }
      }
      f();
      document.addEventListener('DOMContentLoaded', f);
      new MutationObserver(f).observe(document.documentElement, { childList: true, subtree: true });
    }
    var BERSIH = '<script>(' + bersihkanTautan.toString() + ')()<\/script>';
    function prep(html, ros) { html = String(html || ''); var css = '<style>a[href*="/donasi"],.we-don,[data-donasi]{display:none!important}</style>' + BERSIH + (ros && ros.length ? '<script>window.AX_ROSTER=' + JSON.stringify(ros).replace(/</g, '\\u003c') + ';' + RS + '</script>' : ''); return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, css + '</head>') : css + html; }
    var rk = function () { var v = o.get(); return 'edu.roster.' + (v && v.id ? v.id : 'baru.' + APP); };
    function rsel() { try { var x = JSON.parse(localStorage.getItem(rk()) || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
    function rset(a) { try { if (a.length) localStorage.setItem(rk(), JSON.stringify(a)); else localStorage.removeItem(rk()); } catch (e) { } }
    function aget() { try { var x = JSON.parse(localStorage.getItem('edu.roster.alias') || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } }
    function aset(id, v) { var m = aget(); v = String(v || '').trim().slice(0, 30); if (v) m[id] = v; else delete m[id]; try { localStorage.setItem('edu.roster.alias', JSON.stringify(m)); } catch (e) { } }
    function rest(p) { return loadCfg().then(function (c) { cfg = c; return token(); }).then(function (t) { if (!t) throw { message: 'Sesi berakhir. Masuk lagi di halaman Akun.', code: 401 }; return fetch(cfg.apiUrl + '/rest/v1/' + p, { headers: { apikey: cfg.publishableKey || cfg.anonKey, Authorization: 'Bearer ' + t } }); }).then(function (r) { if (!r.ok) throw { message: 'Daftar Hadir belum bisa dibuka.' }; return r.json(); }); }
    function roster() {
      var sel = rsel(); if (!sel.length) return Promise.resolve(null);
      return Promise.all([rest('classes?select=id,nama_kelas&id=in.(' + sel.join(',') + ')'), rest('students?select=nama,no_urut,class_id&class_id=in.(' + sel.join(',') + ')&order=no_urut')]).then(function (x) {
        return x[0].map(function (k) { return { k: (aget()[k.id] || k.nama_kelas), n: x[1].filter(function (m) { return m.class_id === k.id; }).map(function (m) { return [m.nama, m.no_urut || 0]; }) }; }).filter(function (k) { return k.n.length; }).sort(function (a, b) { return a.k.localeCompare(b.k, 'id', { numeric: true }); });
      });
    }
    var rbox = h('details', { class: 'edc-ros', open: 'open' });
    function rdraw() {
      rbox.textContent = ''; var sel = rsel();
      var judul = function (n) { return 'Kelas dari Hadir' + (n ? ' (' + n + ' kelas dipilih)' : ' (belum dipilih)'); };
      rbox.append(h('summary', { text: judul(sel.length) }), h('p', { class: 'edc-help', text: 'Pilih kelas Hadir yang boleh membuka tautan ini. Murid memilih kelas dan namanya dari daftar, jadi nilai masuk ke kelas yang benar. Nama kelas di halaman murid bisa Anda ubah sebelum dibagikan. Hanya nama dan nomor absen yang ikut di tautan, dan daftar itu bisa dibaca siapa pun yang punya tautannya. Cocok untuk semua jenjang, termasuk SD: murid tinggal memilih, tidak perlu mengetik.' }));
      var list = h('div', { class: 'edc-ros-l' }, [h('p', { class: 'edc-help', text: 'Memuat kelas Hadir…' })]); rbox.append(list);
      rest('classes?select=id,nama_kelas&order=nama_kelas').then(function (ks) {
        list.textContent = '';
        if (!ks.length) return list.append(h('p', { class: 'edc-help', text: 'Belum ada kelas di Hadir. Buat kelas dan isi daftar murid di Hadir dulu.' }));
        var al = aget();
        ks.forEach(function (k) {
          var cb = h('input', { type: 'checkbox', value: k.id }); cb.checked = sel.indexOf(k.id) >= 0;
          var nm = h('input', { type: 'text', class: 'edc-in edc-ros-a', maxlength: '30', value: al[k.id] || k.nama_kelas, 'aria-label': 'Nama kelas di halaman murid untuk ' + k.nama_kelas });
          nm.disabled = !cb.checked;
          function perlu() { var v = o.get(); note(v && v.url ? 'Tekan \"Perbarui tautan murid\" agar perubahan kelas ikut di tautan.' : ''); }
          cb.addEventListener('change', function () { var a = rsel().filter(function (x) { return x !== k.id; }); if (cb.checked) a.push(k.id); rset(a); nm.disabled = !cb.checked; rbox.querySelector('summary').textContent = judul(a.length); perlu(); });
          nm.addEventListener('change', function () { var t = nm.value.trim(); aset(k.id, t && t !== k.nama_kelas ? t : ''); if (!t) nm.value = k.nama_kelas; perlu(); });
          list.append(h('div', { class: 'edc-ros-r' }, [h('label', { class: 'edc-ros-k' }, [cb, document.createTextNode(' ' + k.nama_kelas)]), nm]));
        });
        list.append(h('p', { class: 'edc-help', text: 'Ingin nilai tetap cocok dengan Hadir? Biarkan nama kelas sama seperti di Hadir. Mengubahnya hanya mengubah tulisan yang dilihat murid dan tercatat di rekap.' }));
      }, function (e) { list.textContent = ''; list.append(h('p', { class: 'edc-help', text: e.message || 'Daftar Hadir belum bisa dibuka.' })); });
    }
    function fp(t) { var x = 2166136261, i; for (i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36) + t.length.toString(36); }
    var busy = false, auto = false;
    function upload(quiet) {
      if (busy) return Promise.resolve(); busy = true; make.disabled = true; note(quiet ? 'Memeriksa versi tautan…' : 'Menyiapkan lembar…');
      var sum = '';
      var was = rk();
      return Promise.resolve(!!quiet).then(o.html).then(function (raw) { return roster().then(function (r) { return [raw, r]; }, function () { return [raw, null]; }); }).then(function (x) {
        var html = prep(x[0], x[1]), v = o.get(); sum = fp(html);
        if (quiet && v && v.h === sum) throw { message: 'sama' };
        note(quiet ? 'Memperbarui tautan ke versi terbaru…' : 'Mengunggah…');
        var hd = { 'Content-Type': 'text/html;charset=utf-8', 'X-App': APP, 'X-Title': encodeURIComponent(String(o.title() || A.name).slice(0, 120)) };
        if (v && v.id) { hd['X-Page'] = v.id; hd['X-Page-Tetap'] = '1'; }
        return call('pages', { method: 'POST', headers: hd, body: html });
      }).then(function (r) { return r.json(); }).then(function (d) {
        var sel = (function () { try { return localStorage.getItem(was); } catch (e) { return null; } })();
        o.set({ id: d.id, url: d.url, h: sum }); if (sel && rk() !== was) { try { localStorage.setItem(rk(), sel); localStorage.removeItem(was); } catch (e) { } } draw(); note(quiet ? 'Tautan diperbarui otomatis ke versi terbaru. Alamat dan QR tetap sama.' : d.updated ? 'Tautan diperbarui dengan isi terbaru.' : 'Tautan murid siap dibagikan.');
      }, function (e) { if (e && e.message === 'sama') note(''); else if (e && e.code === 410) { o.set(null); draw(); note(e.message, true); } else if (e && e.message !== 'batal') note(e && e.code === 401 ? 'Sesi berakhir. Masuk lagi di halaman Akun.' : (e && e.message) || 'Gagal membuat tautan.', true); else note(''); })
        .then(function () { busy = false; make.disabled = false; });
    }
    make.addEventListener('click', function () { upload(false); });
    var qbox = h('p', { class: 'edc-help' });
    call('me').then(function (r) { return r.json(); }).then(function (d) {
      var e = d.entitlement || {}, u = d.usage || {}, max = Number(e.submissions_month) || 0, left = Math.max(0, max - (Number(u.submissions_month) || 0));
      if (!max) return;
      qbox.textContent = 'Kuota kiriman bulan ini: sisa ' + left + ' dari ' + max + (e.trial ? ' (PRO Gratis)' : '') + '. Satu murid yang selesai memakai satu kiriman. Bila kuota habis, murid berikutnya tidak bisa mulai mengerjakan sampai bulan depan' + (e.trial ? ' atau sampai Anda memilih paket berbayar.' : ' atau sampai paket ditingkatkan.');
      if (left < Math.max(5, max * 0.2)) qbox.className = 'edc-help edc-bad';
    }, function () { });
    box.append(h('h2', { text: 'Tautan murid' }), alurMurid(), rbox, make, qbox, out, st);
    draw(); rdraw();
    var v0 = o.get(); if (v0 && v0.id && !auto) { auto = true; setTimeout(function () { upload(true); }, 300); }
    return box;
  }
  function cell(v) { var t = v == null ? '' : String(v); return '"' + (/^[=+\-@\t\r]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"'; }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CRC = null;
  function crc(b) { var c, i, k; if (!CRC) { CRC = []; for (i = 0; i < 256; i++) { c = i; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c >>> 0; } } c = 0xFFFFFFFF; for (i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var en = new TextEncoder(), parts = [], cd = [], off = 0, cs = 0, tot = 0;
    files.forEach(function (f) {
      var nb = en.encode(f[0]), db = en.encode(f[1]), c = crc(db), lh = new Uint8Array(30 + nb.length), v = new DataView(lh.buffer), ch = new Uint8Array(46 + nb.length), x = new DataView(ch.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(12, 33, true); v.setUint32(14, c, true); v.setUint32(18, db.length, true); v.setUint32(22, db.length, true); v.setUint16(26, nb.length, true); lh.set(nb, 30);
      x.setUint32(0, 0x02014b50, true); x.setUint16(4, 20, true); x.setUint16(6, 20, true); x.setUint16(8, 0x0800, true); x.setUint16(14, 33, true); x.setUint32(16, c, true); x.setUint32(20, db.length, true); x.setUint32(24, db.length, true); x.setUint16(28, nb.length, true); x.setUint32(42, off, true); ch.set(nb, 46);
      parts.push(lh, db); cd.push(ch); off += lh.length + db.length;
    });
    cd.forEach(function (x) { cs += x.length; });
    var e = new Uint8Array(22), ev = new DataView(e.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cs, true); ev.setUint32(16, off, true);
    parts = parts.concat(cd, [e]); parts.forEach(function (x) { tot += x.length; });
    var out = new Uint8Array(tot), p = 0; parts.forEach(function (x) { out.set(x, p); p += x.length; }); return out;
  }
  function col(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function xlsxOf(hd, body, name) {
    var X = function (t) { return esc(String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')); };
    var c = function (v, r, j, s) { var ref = col(j) + r; if (v === '' || v == null) return ''; if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (s ? ' s="1"' : '') + '><v>' + v + '</v></c>'; return '<c r="' + ref + '"' + (s ? ' s="1"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + X(v) + '</t></is></c>'; };
    var num = function (v) { return v !== '' && v != null && !isNaN(v) && String(v).trim() !== '' && !/^0\d/.test(String(v)) ? Number(v) : v; };
    var rowsX = [hd].concat(body).map(function (r, i) { return '<row r="' + (i + 1) + '">' + r.map(function (v, j) { return c(i ? (j >= 5 && j <= 12 ? num(v) : v) : v, i + 1, j, !i); }).join('') + '</row>'; }).join('');
    var w = [18, 24, 10, 8, 28, 12, 8, 8, 8, 10, 12, 12, 10, 30];
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" tabSelected="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + hd.map(function (_, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (w[i] || 14) + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + rowsX + '</sheetData><autoFilter ref="A1:' + col(hd.length - 1) + (body.length + 1) + '"/></worksheet>';
    return zip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + X(name) + '" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\'' + X(name) + '\'!$A$1:$' + col(hd.length - 1) + '$' + (body.length + 1) + '</definedName></definedNames></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF2FF"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
      ['xl/worksheets/sheet1.xml', sheet]
    ]);
  }
  function recap(o) {
    var KEY = 'edu.rekap.' + APP, st = h('p', { class: 'edc-status', role: 'status', 'aria-live': 'polite' }), out = h('div'), rows = [], box = h('div', { class: 'edc-share' });
    var all = [], kls = h('select', { id: 'rk-kls', class: 'edc-in' }), klsWrap = h('div', { hidden: 'hidden' }, [h('label', { for: 'rk-kls', text: 'Tampilkan kelas' }), kls]);
    function key(c) { return String(c || '').trim().toUpperCase().replace(/\s+/g, ' '); }
    function pick() { var v = kls.value; rows = v ? all.filter(function (r) { return (key(r.cls) || '-') === v; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id'); }) : all; draw(); }
    kls.addEventListener('change', pick);
    function fill() { var cur = kls.value, seen = {}; all.forEach(function (r) { var k = key(r.cls) || '-'; seen[k] = (seen[k] || 0) + 1; }); var ks = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, 'id', { numeric: true }); }); kls.textContent = ''; kls.append(h('option', { value: '', text: 'Semua kelas (' + all.length + ')' })); ks.forEach(function (k) { kls.append(h('option', { value: k, text: (k === '-' ? 'Tanpa kelas' : 'Kelas ' + k) + ' (' + seen[k] + ')' })); }); kls.value = seen[cur] ? cur : ''; klsWrap.hidden = ks.length < 2; }
    function notes() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
    function keep(id, k, v) { var m = notes(); m[id] = m[id] || {}; m[id][k] = v; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } }
    function note(t, bad) { st.textContent = t || ''; st.className = 'edc-status' + (bad ? ' edc-bad' : ''); }
    function score(r) { var x = r.result || {}; return x.score != null ? x.score : (x.manual_pending || x.pending) ? 'Dinilai guru' : '-'; }
    function guard(x) { return x.warnings != null ? x.warnings : x.violations; }
    function table() {
      var n = notes();
      return { hd: ['Waktu', 'Nama', 'Kelas', 'Nomor', 'Judul', 'Nilai otomatis', 'Benar', 'Salah', 'Kosong', 'Perlu dicek', 'Keluar halaman', 'Durasi (menit)', 'Skor guru', 'Catatan guru', 'Tanda'],
        body: rows.map(function (r) { var x = r.result || {}, m = n[r.id] || {}; return [when(r.created_at), r.name, r.cls, r.num, r.title, x.score, x.correct, x.wrong, x.unanswered, x.manual_pending != null ? x.manual_pending : x.pending, guard(x), Math.round((x.duration_seconds || 0) / 60), m.s, m.n, r.kembar ? 'Nama sama dari perangkat lain' : '']; }) };
    }
    function fname(ext) { return 'rekap-' + slug(o.title()) + (kls.value ? '-' + slug(kls.value) : '') + '.' + ext; }
    function save(blob, ext) { var u = URL.createObjectURL(blob), a = h('a', { href: u, download: fname(ext) }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
    function csv() {
      if (!rows.length) return note('Belum ada hasil untuk diunduh.');
      var t = table();
      save(new Blob(['\ufeff' + [t.hd].concat(t.body).map(function (r) { return r.map(cell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'csv');
    }
    function xlsx() {
      if (!rows.length) return note('Belum ada hasil untuk diunduh.');
      var t = table();
      save(new Blob([xlsxOf(t.hd, t.body, 'Rekap')], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'xlsx');
    }
    function pdf() {
      if (!rows.length) return note('Belum ada hasil untuk diunduh.');
      var t = table(), keep = [1, 2, 3, 5, 6, 7, 9, 10, 12, 13, 14], ttl = o.title() || 'Rekap hasil murid';
      var head = '<tr><th>No</th>' + keep.map(function (i) { return '<th>' + esc(t.hd[i]) + '</th>'; }).join('') + '</tr>';
      var body = t.body.map(function (r, j) { return '<tr><td>' + (j + 1) + '</td>' + keep.map(function (i) { return '<td>' + esc(r[i] == null ? '' : r[i]) + '</td>'; }).join('') + '</tr>'; }).join('');
      var sc = rows.filter(function (r) { return r.result && r.result.score != null; }), avg = sc.length ? Math.round(sc.reduce(function (a, r) { return a + Number(r.result.score); }, 0) / sc.length) : null;
      var doc = '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + esc(fname('pdf').replace(/\.pdf$/, '')) + '</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px/1.4 system-ui,Arial,sans-serif;color:#111;margin:0}h1{font-size:16px;margin:0 0 4px}p{margin:0 0 10px;color:#444}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eef2ff}tr{break-inside:avoid}thead{display:table-header-group}footer{margin-top:10px;color:#666;font-size:10px}</style></head><body><h1>' + esc(ttl) + '</h1><p>' + esc((kls.value ? 'Kelas ' + (kls.value === '-' ? 'tanpa kelas' : kls.value) + ' · ' : 'Semua kelas · ') + rows.length + ' kiriman' + (avg != null ? ' · rata-rata nilai otomatis ' + avg : '') + ' · dicetak ' + when(new Date().toISOString())) + '</p><table><thead>' + head + '</thead><tbody>' + body + '</tbody></table><footer>RUtusDev Edu · Rekap hasil murid</footer></body></html>';
      var f = h('iframe', { title: 'Cetak rekap', style: 'position:fixed;right:0;bottom:0;width:0;height:0;border:0' });
      document.body.append(f);
      var w = f.contentWindow; w.document.open(); w.document.write(doc); w.document.close();
      setTimeout(function () { try { w.focus(); w.print(); } catch (e) { note('Pratinjau cetak tidak bisa dibuka di peramban ini.', true); } setTimeout(function () { f.remove(); }, 60000); }, 150);
      note('Pilih "Simpan sebagai PDF" pada jendela cetak.');
    }
    function draw() {
      out.textContent = '';
      if (!rows.length) return out.append(h('p', { class: 'edc-help', text: 'Belum ada kiriman murid. Hasil muncul di sini begitu murid menekan Kirim di tautan murid.' }));
      var sc = rows.filter(function (r) { return r.result && r.result.score != null; }), n = notes();
      out.append(h('p', { class: 'edc-help', text: rows.length + ' kiriman' + (sc.length ? ' · rata-rata nilai otomatis ' + Math.round(sc.reduce(function (a, r) { return a + Number(r.result.score); }, 0) / sc.length) : '') }));
      if (rows.some(function (r) { return r.kembar; })) out.append(h('p', { class: 'edc-help edc-bad', text: 'Ada kiriman dengan nama dan kelas yang sama dari perangkat berbeda. Tanyakan ke murid mana yang benar, lalu buka Akun, Ruang pengumpulan, dan tekan Beri kesempatan lagi pada kiriman yang salah.' }));
      rows.slice(0, 300).forEach(function (r, i) {
        var x = r.result || {}, m = n[r.id] || {}, d = h('details', { class: 'edc-res' }, [h('summary', { text: (r.kembar ? 'Perlu dicek, nama sama · ' : '') + r.name + ' · ' + (r.cls || '-') + ' · ' + score(r) + (guard(x) ? ' · ⚠ ' + guard(x) : '') })]);
        d.append(h('p', { class: 'edc-help', text: when(r.created_at) + ' · benar ' + (x.correct || 0) + ' · salah ' + (x.wrong || 0) + (x.unanswered ? ' · kosong ' + x.unanswered : '') + ((x.manual_pending || x.pending) ? ' · perlu dicek ' + (x.manual_pending || x.pending) : '') + (guard(x) ? ' · keluar halaman ' + guard(x) + ' kali' : '') }));
        var lines = o.detail ? o.detail(r) : [];
        if (lines.length) d.append(h('ol', { class: 'edc-ans' }, lines.map(function (l) { return h('li', {}, [h('b', { text: l.q }), h('span', { text: l.a || '-' }), l.g ? h('small', { text: l.g }) : null]); })));
        var sid = 'rk-s-' + i, nid = 'rk-n-' + i, si = h('input', { id: sid, class: 'edc-in', type: 'number', min: '0', max: '100', inputmode: 'numeric', value: m.s || '' }), ni = h('input', { id: nid, class: 'edc-in', maxlength: '300', value: m.n || '' });
        si.addEventListener('input', function () { keep(r.id, 's', si.value); }); ni.addEventListener('input', function () { keep(r.id, 'n', ni.value); });
        d.append(h('label', { for: sid, text: 'Skor guru (0 sampai 100)' }), si, h('label', { for: nid, text: 'Catatan guru' }), ni);
        out.append(d);
      });
      if (rows.length > 300) out.append(h('p', { class: 'edc-help', text: 'Menampilkan 300 kiriman terbaru. PDF, Excel, dan CSV berisi semuanya.' }));
    }
    function load() {
      var id = o.collector();
      if (!id) { all = rows = []; fill(); draw(); return note('Belum ada pengumpul hasil. Buat tautan murid dahulu, lalu tekan Muat ulang. Rekap terisi otomatis dari cloud.'); }
      note('Memuat hasil…');
      var kumpul = [], ada = {};
      (function ambil(dari) {
        return call('collectors/' + id + '/results?ref=' + encodeURIComponent(o.ref()) + (dari ? '&dari=' + encodeURIComponent(dari) : '')).then(function (r) { return r.json(); }).then(function (d) {
          (d.results || []).forEach(function (r) { if (!ada[r.id]) { ada[r.id] = 1; kumpul.push(r); } });
          if (d.lanjut && d.lanjut !== dari) { note('Memuat hasil, ' + kumpul.length + ' kiriman sudah siap…'); return ambil(d.lanjut); }
        });
      })('').then(function () { all = kumpul; fill(); pick(); note(''); }, function (e) { note(e && e.code === 404 ? 'Pengumpul hasil tidak ditemukan. Buat ulang tautan murid.' : (e && e.message) || 'Hasil belum bisa dimuat.', true); });
    }
    box.append(h('h2', { text: 'Rekap hasil murid' }), h('p', { class: 'edc-help', text: 'Diambil langsung dari cloud, sama dengan Akun → Ruang pengumpulan. Skor dan catatan guru tersimpan di peramban ini dan ikut di unduhan PDF, Excel, dan CSV.' }),
      h('div', { class: 'edc-row' }, [h('button', { type: 'button', class: 'edc-b edc-pri', text: 'Muat ulang', onclick: load }), h('button', { type: 'button', class: 'edc-b', text: 'Unduh PDF', onclick: pdf }), h('button', { type: 'button', class: 'edc-b', text: 'Unduh Excel', onclick: xlsx }), h('button', { type: 'button', class: 'edc-b', text: 'Unduh CSV', onclick: csv }), h('a', { class: 'edc-b', href: '/akun/#pengumpul', target: '_top', text: 'Semua hasil di Akun' })]),
      klsWrap, st, out);
    load();
    return box;
  }
  function image(file) {
    if (!file || !/^image\//.test(file.type || '')) return Promise.reject(new Error('Pilih berkas gambar JPG, PNG, atau WebP.'));
    if (file.size > 15 * 1048576) return Promise.reject(new Error('Gambar maksimal 15 MB sebelum dikompres.'));
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); ok(i); };
      i.onerror = function () { URL.revokeObjectURL(u); no(new Error('Gambar tidak dapat dibaca. Pakai JPG, PNG, atau WebP.')); };
      i.src = u;
    }).then(function (img) {
      var W = img.naturalWidth, H = img.naturalHeight;
      if (!W || !H || W * H > 6e7) throw new Error('Resolusi gambar terlalu besar.');
      var c = document.createElement('canvas'), best = null, sides = [1280, 1024, 800], qs = [0.62, 0.52, 0.44, 0.36];
      function enc(t, q) { return new Promise(function (r) { c.toBlob(r, t, q); }); }
      function draw(side) {
        var k = Math.min(1, side / Math.max(W, H)); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
        var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height); return g;
      }
      function step(si, qi) {
        if (si >= sides.length) return Promise.resolve(best);
        var g = qi === 0 ? draw(sides[si]) : null;
        return enc('image/webp', qs[qi]).then(function (b) {
          if (!b || b.type !== 'image/webp') {
            var gg = g || c.getContext('2d'); gg.globalCompositeOperation = 'destination-over'; gg.fillStyle = '#fff'; gg.fillRect(0, 0, c.width, c.height); gg.globalCompositeOperation = 'source-over';
            return enc('image/jpeg', qs[qi] + 0.08);
          }
          return b;
        }).then(function (b) {
          if (b && (!best || b.size < best.size)) best = b;
          if (b && b.size <= 90 * 1024) return b;
          return qi + 1 < qs.length ? step(si, qi + 1) : step(si + 1, 0);
        });
      }
      return step(0, 0);
    }).then(function (b) {
      if (!b || b.size > 750 * 1024) throw new Error('Gambar masih terlalu besar setelah dikompres. Potong dulu gambarnya.');
      var nm = String(file.name || 'gambar').replace(/\.[a-z0-9]+$/i, '').slice(0, 80) + (b.type === 'image/webp' ? '.webp' : '.jpg');
      return call('files', { method: 'POST', headers: { 'Content-Type': b.type, 'X-Name': encodeURIComponent(nm) }, body: b });
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.url) throw new Error((d && d.detail) || 'Unggah gambar gagal.');
      return location.origin + d.url;
    }, function (e) { throw new Error(e && e.code === 401 ? 'Sesi berakhir. Masuk lagi di halaman Akun.' : (e && e.message) || 'Unggah gambar gagal.'); });
  }
  var JDW = 'edu.jadwal.saran';
  function masuk() { try { for (var i = 0; i < localStorage.length; i++) if (/^sb-[a-z0-9]{20}-auth-token$/.test(localStorage.key(i) || '')) return true; } catch (e) { } return false; }
  function jadwal() {
    try { var c = JSON.parse(sessionStorage.getItem(JDW) || 'null'); if (c && c.t > Date.now() - 600000 && Array.isArray(c.d)) return Promise.resolve(c.d); } catch (e) { }
    if (!masuk()) return Promise.resolve([]);
    return loadCfg().then(function (c) { cfg = c; return token(); }).then(function (t) {
      if (!t) return [];
      return fetch(cfg.apiUrl + '/rest/v1/teaching_schedules?select=hari,jam_mulai,jam_selesai,kelas,mapel&order=hari,jam_mulai&limit=100', { headers: { apikey: cfg.publishableKey || cfg.anonKey, Authorization: 'Bearer ' + t } })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (d) { d = Array.isArray(d) ? d : []; try { sessionStorage.setItem(JDW, JSON.stringify({ t: Date.now(), d: d })); } catch (e) { } return d; });
    }).catch(function () { return []; });
  }
  function saran(d) {
    var mp = {}, kl = {};
    d.forEach(function (r) { if (r && r.mapel) mp[String(r.mapel).slice(0, 120)] = 1; if (r && r.kelas) kl[String(r.kelas).slice(0, 60)] = 1; });
    if (!Object.keys(mp).length && !Object.keys(kl).length) return;
    function dl(id, o) { if (document.getElementById(id)) return; var l = h('datalist', { id: id }); Object.keys(o).slice(0, 40).forEach(function (v) { l.append(h('option', { value: v })); }); document.body.append(l); }
    dl('edu-jadwal-mapel', mp); dl('edu-jadwal-kelas', kl);
    function teks(el) {
      var t = [el.getAttribute('aria-label'), el.getAttribute('placeholder'), el.name, el.id].join(' '), lb = el.closest('label');
      if (!lb && el.id) lb = document.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]');
      if (lb) t += ' ' + lb.textContent;
      return t.toLowerCase();
    }
    function scan() {
      document.querySelectorAll('input[type="text"]:not([list]),input:not([type]):not([list])').forEach(function (el) {
        var t = teks(el);
        if (/mata pelajaran|\bmapel\b|\bsubject\b/.test(t)) el.setAttribute('list', 'edu-jadwal-mapel');
        else if (/(^|[^a-z])kelas([^a-z]|$)|class_label|\brombel\b/.test(t) && !/jumlah|sekolah|wali/.test(t)) el.setAttribute('list', 'edu-jadwal-kelas');
      });
    }
    var q = 0; scan();
    new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; scan(); }); }).observe(document.body, { childList: true, subtree: true });
  }
  jadwal().then(saran);
  if (!window.EDU_RUANG) return;
  document.head.append(h('link', { rel: 'stylesheet', href: '/edu-cloud.css' }));
  window.EDU_CLOUD = { open: open, share: share, recap: recap, name: A.name, api: call, image: image, jadwal: jadwal };
})();
