(function () {
  'use strict';

  var cfg = window.SADIRA_PRO_CONFIG || {};
  var BASE = String(cfg.apiUrl || cfg.supabaseUrl || '').trim().replace(/\/+$/, '');
  var KEY = String(cfg.publishableKey || '').trim();
  var REF = (/^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(BASE) || [])[1] || '';
  var AUTH_STORE = 'sb-' + REF + '-auth-token';
  var LOGIN = '/akun/?next=' + encodeURIComponent('/tools/sadira/pro/') + '&pilih=sadira';
  var DEVICE_STORE = 'sadira_pro_device';
  var UUID_OK = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var TICKET_STORE = 'sadira_pro_tickets';
  var LOCK_STORE = 'sadira_pro_lock_';
  var MODE_LABEL = { nama: 'Dengan nama', langsung: 'Langsung (sekali scan)' };
  var HOME = location.origin + '/tools/sadira/pro/';
  var view = document.getElementById('view');
  var statusEl = document.getElementById('status');
  var titleEl = document.getElementById('pageTitle');
  var signOutBtn = document.getElementById('signOut');
  var auth = null;
  var qrPromise = null;
  var TICKET_LABEL = { waiting: 'Menunggu', called: 'Dipanggil', serving: 'Sedang dilayani', completed: 'Selesai', skipped: 'Dilewati', cancelled: 'Dibatalkan' };
  var SESSION_LABEL = { draft: 'Draf', open: 'Dibuka', paused: 'Dijeda', closed: 'Ditutup', expired: 'Kedaluwarsa' };
  var KEY_STORE = 'sadira_pro_keys';
  var ACCOUNT_LABEL = { pending: 'Menunggu verifikasi', active: 'Aktif', rejected: 'Ditolak', suspended: 'Ditangguhkan' };
  var ACTIONS = {
    waiting: [['called', 'Panggil', 'secondary'], ['cancelled', 'Batalkan', 'danger']],
    called: [['serving', 'Mulai layani', 'primary'], ['completed', 'Selesai', 'secondary'], ['skipped', 'Lewati', 'secondary'], ['waiting', 'Kembalikan', 'secondary']],
    serving: [['completed', 'Selesai', 'primary'], ['skipped', 'Lewati', 'secondary']],
    skipped: [['waiting', 'Kembalikan ke antrean', 'secondary'], ['cancelled', 'Batalkan', 'danger']]
  };

  function keyIsPublic(k) {
    if (!k || /^sb_secret_/.test(k)) return false;
    if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(k)) return true;
    var parts = k.split('.');
    if (parts.length !== 3) return false;
    try {
      var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      return JSON.parse(atob(b64)).role === 'anon';
    } catch (e) {
      return false;
    }
  }

  function configured() {
    return /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(BASE) && keyIsPublic(KEY);
  }

  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'onclick' || k === 'onsubmit' || k === 'onchange') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    [].concat(children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }

  function put(el) {
    el.append.apply(el, [].slice.call(arguments, 1).filter(function (c) { return c !== null && c !== undefined && c !== false; }));
  }

  function btn(text, cls, fn, type) {
    return h('button', { class: 'button ' + cls, type: type || 'button', onclick: fn, text: text });
  }

  function field(label, input, help) {
    return h('div', { class: 'field' }, [h('label', { for: input.id, text: label }), input, help ? h('p', { class: 'help', text: help }) : null]);
  }

  function badge(value, labels) {
    return h('span', { class: 'badge b-' + value, text: labels[value] || value });
  }

  function note(text, type) {
    return h('p', { class: 'msg ' + (type || ''), role: type === 'error' ? 'alert' : 'status', text: text });
  }

  function setStatus(text, busy) {
    statusEl.replaceChildren();
    if (busy) statusEl.appendChild(h('span', { class: 'skeleton-line dark', 'aria-hidden': 'true' }));
    if (text) statusEl.appendChild(document.createTextNode(text));
    if (busy) statusEl.setAttribute('aria-busy', 'true'); else statusEl.removeAttribute('aria-busy');
  }

  function render(title, nodes, authMode) {
    stopPolls();
    blink(false);
    awake(false);
    document.body.classList.toggle('auth-mode', !!authMode);
    titleEl.textContent = title;
    view.replaceChildren.apply(view, [].concat(nodes).filter(Boolean));
    setStatus('');
    window.scrollTo(0, 0);
  }

  function flash(container, text, type) {
    var old = container.querySelector(':scope > .msg');
    if (old) old.remove();
    if (text) container.appendChild(note(text, type));
  }

  function busy(button, on, text) {
    if (!button) return;
    if (on) { button.dataset.text = button.textContent; button.textContent = text || 'Memproses…'; button.disabled = true; }
    else { button.textContent = button.dataset.text || button.textContent; button.disabled = false; }
  }

  var polls = [];
  var audioCtx = null;
  var blinkTimer = 0;
  var baseTitle = document.title;
  var wake = { want: false, lock: null, pending: false };
  var LIVE = { waiting: 1, called: 1, serving: 1 };
  var teacherSeen = {};

  function stopPolls() {
    polls.slice().forEach(function (p) { p.stop(); });
  }

  function poller(fn, o) {
    o = o || {};
    var min = o.min || 5000;
    var max = Math.max(min, o.max || 60000);
    var started = Date.now();
    var fail = 0;
    var timer = 0;
    var running = false;
    var last = 0;
    var live = true;
    var self = { stop: stop, on: function () { return live; } };
    function stop() {
      if (!live) return;
      live = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', kick);
      window.removeEventListener('pageshow', onShow);
      var i = polls.indexOf(self);
      if (i >= 0) polls.splice(i, 1);
    }
    function later(ms) {
      clearTimeout(timer);
      timer = 0;
      if (live && !document.hidden) timer = setTimeout(run, Math.round(ms * (1 + Math.random() * 0.2)));
    }
    function run() {
      timer = 0;
      if (!live || running || document.hidden) return;
      if (Date.now() - started > 216e5) return stop();
      running = true;
      last = Date.now();
      var p;
      try { p = Promise.resolve(fn()); } catch (e) { p = Promise.reject(e); }
      p.then(function (next) {
        running = false;
        fail = 0;
        if (next === false) return stop();
        later(typeof next === 'number' ? Math.min(max, Math.max(min, next)) : min);
      }, function () {
        running = false;
        fail++;
        later(Math.min(60000, min * Math.pow(2, fail)));
      });
    }
    function kick() {
      if (!live || running || document.hidden) return;
      if (Date.now() - last < 1000) return later(1000);
      clearTimeout(timer);
      run();
    }
    function onShow(e) {
      if (e && e.persisted) kick();
    }
    function onVis() {
      if (document.hidden) { clearTimeout(timer); timer = 0; } else kick();
    }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', kick);
    window.addEventListener('pageshow', onShow);
    polls.push(self);
    later(o.first == null ? min : o.first);
    return self;
  }

  function pulse(sid) {
    return fetch('/api/sadira/pulse?s=' + encodeURIComponent(sid), { credentials: 'omit', cache: 'no-store', headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('Denyut antrean ' + r.status);
      return r.json();
    }).then(function (p) {
      if (!p || typeof p.ok !== 'boolean') throw new Error('Denyut antrean tidak valid.');
      if (p.ok && !(Array.isArray(p.waiting) && Array.isArray(p.called) && Array.isArray(p.serving))) throw new Error('Denyut antrean tidak valid.');
      return p;
    });
  }

  function unlockSound() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try {
      if (!audioCtx) audioCtx = new A();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    } catch (e) { audioCtx = null; }
  }

  function beep() {
    if (!audioCtx || audioCtx.state !== 'running') return;
    try {
      [0, 0.35].forEach(function (d) {
        var o = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        var t0 = audioCtx.currentTime + d;
        o.type = 'sine';
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(t0);
        o.stop(t0 + 0.3);
      });
    } catch (e) {}
  }

  function blink(on) {
    if (blinkTimer) { clearInterval(blinkTimer); blinkTimer = 0; document.title = baseTitle; }
    if (!on || document.hasFocus()) return;
    var alt = false;
    blinkTimer = setInterval(function () {
      alt = !alt;
      document.title = alt ? 'Giliran Anda! · SADIRA' : baseTitle;
    }, 1000);
  }

  function alertCalled() {
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
    beep();
    blink(true);
  }

  function syncAwake() {
    var wl = navigator.wakeLock;
    if (!wl || typeof wl.request !== 'function') return;
    if (wake.want && !document.hidden) {
      if (wake.lock || wake.pending) return;
      wake.pending = true;
      wl.request('screen').then(function (l) {
        wake.pending = false;
        if (!wake.want || document.hidden) { l.release().catch(function () {}); return; }
        wake.lock = l;
        l.addEventListener('release', function () { if (wake.lock === l) wake.lock = null; });
      }, function () { wake.pending = false; });
    } else if (wake.lock) {
      var l = wake.lock;
      wake.lock = null;
      l.release().catch(function () {});
    }
  }

  function awake(on) {
    wake.want = on;
    if (on) syncAwake(); else setTimeout(syncAwake, 0);
  }

  function fmtDay(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    if (!m) return v || '';
    return Number(m[3]) + ' ' + ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][Number(m[2]) - 1] + ' ' + m[1];
  }

  function fmtTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function store(kind, key, value) {
    try {
      var s = kind === 'session' ? sessionStorage : localStorage;
      if (value === undefined) return JSON.parse(s.getItem(key) || 'null');
      if (value === null) s.removeItem(key); else s.setItem(key, JSON.stringify(value));
    } catch (e) {
      return null;
    }
    return null;
  }

  function friendly(message, status) {
    var m = String(message || '');
    if (/Invalid login credentials/i.test(m)) return 'Email atau kata sandi tidak benar.';
    if (/Email not confirmed/i.test(m)) return 'Email belum dikonfirmasi. Buka tautan konfirmasi di email Anda.';
    if (/User already registered/i.test(m)) return 'Email sudah terdaftar. Silakan masuk atau pulihkan kata sandi.';
    if (/Password should be/i.test(m)) return 'Kata sandi terlalu lemah. Gunakan minimal 10 karakter kombinasi.';
    if (/rate limit|too many/i.test(m) || status === 429) return 'Terlalu banyak percobaan. Tunggu beberapa menit.';
    if (/Invalid TOTP|invalid.*code/i.test(m)) return 'Kode autentikator salah atau kedaluwarsa.';
    if (/JWT|token/i.test(m) && status === 401) return 'Sesi login berakhir. Silakan masuk kembali.';
    if (status >= 500) return 'Layanan sedang bermasalah. Coba lagi beberapa saat lagi.';
    return m.length > 200 ? 'Permintaan ditolak.' : m;
  }

  function request(path, opts) {
    opts = opts || {};
    var headers = { apikey: KEY, 'Content-Type': 'application/json' };
    var token = !opts.anon && auth ? auth.access_token : (KEY.split('.').length === 3 ? KEY : '');
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(BASE + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    }).then(function (res) {
      return res.text().then(function (t) {
        var data = null;
        try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
        if (!res.ok) {
          var err = new Error(friendly(data && (data.message || data.msg || data.error_description || data.error), res.status));
          err.status = res.status;
          throw err;
        }
        return data;
      });
    }, function () {
      throw new Error('Koneksi gagal. Periksa internet lalu coba lagi.');
    });
  }

  function saveAuth(d) {
    if (!d || !d.access_token) return;
    var prev = store('local', AUTH_STORE) || {};
    var exp = Number(d.expires_at) || Math.floor(Date.now() / 1000) + (Number(d.expires_in) || 3600);
    auth = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: exp };
    store('local', AUTH_STORE, Object.assign({}, prev, d, { expires_at: exp, expires_in: Number(d.expires_in) || 3600, token_type: d.token_type || 'bearer', user: d.user || prev.user }));
    signOutBtn.hidden = false;
  }

  function clearAuth() {
    auth = null;
    store('local', AUTH_STORE, null);
    signOutBtn.hidden = true;
  }

  function toLogin() {
    setStatus('Mengalihkan ke halaman masuk…', true);
    (window.EDU_RUANG ? window.top : window).location.replace(window.EDU_RUANG ? '/akun/' : LOGIN);
  }

  function fresh() {
    if (!auth) return Promise.reject(new Error('Silakan masuk terlebih dahulu.'));
    if (auth.expires_at * 1000 - Date.now() > 60000) return Promise.resolve();
    return request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', anon: true, body: { refresh_token: auth.refresh_token } })
      .then(saveAuth, function (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) clearAuth(); throw e; });
  }

  function rpc(name, args) {
    return fresh().then(function () {
      return request('/rest/v1/rpc/' + name, { method: 'POST', body: args || {} });
    }).catch(function (e) {
      if (e.status === 401) { clearAuth(); staff(); }
      throw e;
    });
  }

  function publicRpc(name, args) {
    return request('/rest/v1/rpc/' + name, { method: 'POST', anon: true, body: args || {} });
  }

  function hashParams() {
    var out = {};
    new URLSearchParams(location.hash.replace(/^#/, '')).forEach(function (v, k) { out[k] = v; });
    return out;
  }

  function deviceKey() {
    var k = store('local', DEVICE_STORE);
    if (typeof k !== 'string' || !/^[A-Za-z0-9_-]{16,100}$/.test(k)) {
      var a = new Uint8Array(24);
      crypto.getRandomValues(a);
      k = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      store('local', DEVICE_STORE, k);
    }
    return k;
  }

  function savedTickets() {
    var l = store('local', TICKET_STORE);
    return Array.isArray(l) ? l.filter(function (t) { return t && /^[0-9a-f]{64}$/.test(t.token); }) : [];
  }

  function saveTicket(t) {
    var l = savedTickets().filter(function (x) { return x.token !== t.token && !(t.session && x.session === t.session && !x.done); });
    l.unshift(t);
    store('local', TICKET_STORE, l.slice(0, 10));
  }

  function markTicket(token, patch) {
    store('local', TICKET_STORE, savedTickets().map(function (x) {
      if (x.token !== token) return x;
      var y = {};
      Object.keys(x).forEach(function (k) { y[k] = x[k]; });
      Object.keys(patch).forEach(function (k) { y[k] = patch[k]; });
      return y;
    }));
  }

  function forgetTicket(token) {
    store('local', TICKET_STORE, savedTickets().filter(function (x) { return x.token !== token; }));
  }

  function activeTicket(sid) {
    return savedTickets().filter(function (t) { return t.session === sid && !t.done; })[0];
  }

  function loadQr() {
    if (window.QSQR) return Promise.resolve();
    if (qrPromise) return qrPromise;
    qrPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = '/tools/worksheet-studio/qr.js';
      s.onload = function () { window.QSQR ? resolve() : reject(new Error('Pustaka QR tidak tersedia.')); };
      s.onerror = function () { qrPromise = null; reject(new Error('QR gagal dimuat. Gunakan tautan sesi.')); };
      document.head.appendChild(s);
    });
    return qrPromise;
  }

  function drawQr(canvas, text) {
    return loadQr().then(function () {
      var m = window.QSQR(text);
      if (!m) throw new Error('Tautan terlalu panjang untuk QR.');
      var ctx = canvas.getContext('2d'), quiet = 4, count = m.length + quiet * 2, scale = Math.floor(canvas.width / count), off = Math.floor((canvas.width - scale * count) / 2);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#102033';
      for (var r = 0; r < m.length; r++) for (var c = 0; c < m.length; c++) if (m[r][c]) ctx.fillRect(off + (c + quiet) * scale, off + (r + quiet) * scale, scale, scale);
    });
  }

  function saveQr(text, title, sub, name, box) {
    var qr = document.createElement('canvas');
    qr.width = qr.height = 880;
    drawQr(qr, text).then(function () {
      var out = document.createElement('canvas'), W = 1080, H = 1360, ctx = out.getContext('2d');
      out.width = W; out.height = H;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#102033'; ctx.textAlign = 'center';
      ctx.font = '600 52px Inter, system-ui, sans-serif'; ctx.fillText(title, W / 2, 110, W - 80);
      ctx.font = '400 34px Inter, system-ui, sans-serif'; ctx.fillStyle = '#3f4b5b'; ctx.fillText(sub, W / 2, 168, W - 80);
      ctx.drawImage(qr, 100, 210);
      ctx.fillStyle = '#102033'; ctx.font = '500 36px Inter, system-ui, sans-serif'; ctx.fillText('Pindai untuk mengambil nomor antrean rapor', W / 2, 1160, W - 80);
      ctx.fillStyle = '#6b7280'; ctx.font = '400 26px Inter, system-ui, sans-serif'; ctx.fillText('SADIRA PRO · Rutusdev Edu', W / 2, 1220, W - 80);
      out.toBlob(function (b) {
        if (!b) { flash(box, 'QR gagal dibuat. Coba lagi.', 'error'); return; }
        var u = URL.createObjectURL(b), a = document.createElement('a');
        a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
      }, 'image/png');
    }).catch(function (err) { flash(box, err.message, 'error'); });
  }

  function copy(text, box) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(box, 'Tautan tersalin.', 'ok'); }, function () { flash(box, 'Salin manual: ' + text); });
    } else flash(box, 'Salin manual: ' + text);
  }

  function notConfigured() {
    render('SADIRA PRO belum aktif', [h('section', { class: 'panel' }, [
      h('p', { text: 'Layanan PRO belum dikonfigurasi pada situs ini. Pengelola Rutusdev Edu perlu mengisi alamat API database cloud dan kunci publik di config.js.' }),
      h('p', { class: 'help', text: 'Sambil menunggu, sekolah dapat memakai jalur SADIRA MANDIRI dengan Google Apps Script.' }),
      h('p', {}, h('a', { class: 'button primary', href: '/tools/sadira/#mandiri', text: 'Lihat SADIRA MANDIRI' }))
    ])]);
  }

  function publicSession(sid, code) {
    var mine = activeTicket(sid);
    if (mine) { location.replace('#t=' + mine.token); return; }
    setStatus('Memeriksa sesi…', true);
    publicRpc('public_session_info', { p_session_id: sid, p_code: code }).then(function (r) {
      if (!r || !r.ok) return render('Sesi tidak dapat dibuka', [h('section', { class: 'panel' }, [note(r ? r.error : 'Sesi tidak valid.', 'error')])]);
      var s = r.session;
      var direct = s.ticket_mode === 'langsung';
      var panel = h('section', { class: 'panel' });
      var sending = false;
      function done(t) {
        saveTicket({ token: t.token, number: t.queue_number, session: sid, k: code, className: s.class_name, savedAt: new Date().toISOString() });
        store('local', LOCK_STORE + sid, null);
        location.hash = 't=' + t.token;
      }
      function create(labelText, button, tries) {
        if (sending) return;
        sending = true;
        busy(button, true);
        store('local', LOCK_STORE + sid, Date.now());
        publicRpc('public_ticket_create', { p_session_id: sid, p_code: code, p_parent_label: labelText, p_consent: true, p_device_key: deviceKey() }).then(function (t) {
          sending = false;
          busy(button, false);
          store('local', LOCK_STORE + sid, null);
          if (!t || !t.ok) { flash(panel, t ? t.error : 'Permintaan gagal.', 'error'); if (direct) manual(); return; }
          done(t);
        }, function (err) {
          sending = false;
          busy(button, false);
          store('local', LOCK_STORE + sid, null);
          if ((!err.status || err.status >= 500) && tries > 0) {
            flash(panel, 'Koneksi tersendat. Mencoba lagi…', 'warn');
            setTimeout(function () { create(labelText, button, tries - 1); }, (3 - tries) * 1500 + 1500);
            return;
          }
          flash(panel, err.message, 'error');
          if (direct) manual();
        });
      }
      var takeBtn = btn('Ambil nomor', 'primary wide', function () { unlockSound(); create('', takeBtn, 2); });
      var waitNote = note('Menyiapkan nomor Anda…', '');
      function manual() {
        waitNote.hidden = true;
        takeBtn.hidden = false;
      }
      function auto() {
        if (navigator.webdriver) return manual();
        if (document.visibilityState !== 'visible') {
          document.addEventListener('visibilitychange', function once() {
            if (document.visibilityState !== 'visible') return;
            document.removeEventListener('visibilitychange', once);
            auto();
          });
          return;
        }
        var lock = Number(store('local', LOCK_STORE + sid)) || 0;
        if (Date.now() - lock < 8000) {
          setTimeout(function () {
            var t = activeTicket(sid);
            if (t) location.replace('#t=' + t.token); else auto();
          }, 1500);
          return;
        }
        if (location.hash.indexOf('s=' + sid) < 0) return;
        create('', takeBtn, 2);
      }
      var body;
      if (direct) {
        takeBtn.hidden = true;
        body = h('div', {}, [
          h('p', { class: 'help', text: 'Nomor antrean diambil otomatis untuk perangkat ini. SADIRA PRO menyimpan nomor antrean dan waktu kedatangan untuk mengatur antrean dan rekap kehadiran, lalu menghapusnya sesuai kebijakan retensi. Nama wali boleh diisi nanti di halaman tiket.' }),
          waitNote,
          takeBtn
        ]);
      } else {
        var label = h('input', { id: 'parentLabel', maxlength: '40', autocomplete: 'name', required: true, placeholder: 'Contoh: Bu Rina' });
        var consent = h('input', { id: 'consent', type: 'checkbox' });
        var submit = btn('Ambil nomor antrean', 'primary wide', null, 'submit');
        body = h('form', { novalidate: true, onsubmit: function (e) {
          e.preventDefault();
          if (!label.value.trim()) { label.focus(); return flash(panel, 'Isi nama orang tua / wali murid terlebih dahulu.', 'error'); }
          if (!consent.checked) return flash(panel, 'Centang persetujuan pemberitahuan privasi terlebih dahulu.', 'error');
          unlockSound();
          create(label.value, submit, 2);
        } }, [
          field('Nama orang tua / wali murid', label, 'Nama hanya terlihat oleh guru kelas untuk memanggil antrean dan rekap kehadiran.'),
          h('label', { class: 'check' }, [consent, h('span', { text: 'Saya memahami bahwa SADIRA PRO menyimpan nomor antrean, nama orang tua / wali, dan waktu kedatangan untuk mengatur antrean dan rekap kehadiran, lalu menghapusnya sesuai kebijakan retensi.' })]),
          submit
        ]);
      }
      put(panel,
        h('p', { class: 'eyebrow', text: s.school_name }),
        h('h2', { text: s.class_name + ' · ' + s.academic_year }),
        h('p', {}, [badge(s.status, SESSION_LABEL), ' ', h('span', { class: 'help inline', text: s.waiting + ' tiket menunggu · ' + fmtDay(s.session_date) })]),
        s.registration_open ? body : note('Pendaftaran sesi ini sedang tidak dibuka. Hubungi petugas sekolah.', 'warn')
      );
      render('Ambil nomor antrean', [panel, parentGuide()]);
      if (direct && s.registration_open) setTimeout(auto, 1000);
    }).catch(function (e) { render('Sesi tidak dapat dibuka', [note(e.message, 'error')]); });
  }

  function ticketView(token) {
    var panel = h('section', { class: 'panel' });
    var mine = savedTickets().filter(function (x) { return x.token === token; })[0];
    var sid = mine && UUID_OK.test(mine.session || '') ? mine.session : '';
    var t = null;
    var poll = null;
    var drawn = '';
    var stamp = h('p', { class: 'help' });
    var info = h('div');
    var nameInput = h('input', { id: 'waliLabel', maxlength: '40', autocomplete: 'name', placeholder: 'Contoh: Bu Rina' });
    var nameBtn = btn('Simpan', 'secondary', null, 'submit');
    var nameBox = h('form', { novalidate: true, class: 'subform', hidden: true, onsubmit: function (e) {
      e.preventDefault();
      if (!nameInput.value.trim()) { nameInput.focus(); return flash(nameBox, 'Isi nama wali terlebih dahulu.', 'error'); }
      if (nameBtn.disabled) return;
      busy(nameBtn, true);
      publicRpc('public_ticket_set_label', { p_token: token, p_label: nameInput.value }).then(function (r) {
        if (!r.ok) return flash(nameBox, r.error, 'error');
        nameInput.value = r.label;
        if (t) t.label = r.label;
        flash(nameBox, 'Nama wali tersimpan.', 'ok');
      }).catch(function (err) { flash(nameBox, err.message, 'error'); }).then(function () { busy(nameBtn, false); });
    } }, [field('Nama wali (untuk rekap kehadiran)', nameInput, 'Opsional. Hanya terlihat oleh guru kelas.'), nameBtn]);
    var refresh = btn('Perbarui status', 'primary', function () { unlockSound(); load(); });
    var actions = h('div', { class: 'actions' }, [refresh, btn('Salin tautan tiket', 'secondary', function () { copy(HOME + '#t=' + token, panel); })]);
    panel.replaceChildren(info, nameBox, actions, stamp);
    function liveT() {
      return !!t && !!LIVE[t.status] && t.session_status !== 'closed' && t.session_status !== 'expired';
    }
    function gap() {
      return t.status !== 'waiting' ? 3000 : t.position > 10 ? 15000 : 5000;
    }
    function draw() {
      var auto = !!poll && poll.on();
      stamp.textContent = (auto ? 'Diperbarui otomatis · terakhir ' : 'Diperbarui ') + fmtTime(t.at) + '. Tautan tiket bersifat pribadi.';
      var sig = [t.status, t.position, t.current_number, t.session_status, auto].join('|');
      if (sig === drawn) return;
      drawn = sig;
      var hint = { waiting: auto ? 'Mohon menunggu. Status diperbarui otomatis, halaman tidak perlu dimuat ulang.' : 'Mohon menunggu. Tekan Perbarui status untuk melihat posisi terbaru.', called: 'Giliran Anda. Silakan menuju guru sekarang.', serving: 'Anda sedang dilayani.', completed: 'Pelayanan selesai. Terima kasih.', skipped: 'Nomor Anda dilewati. Hubungi guru di lokasi.', cancelled: 'Tiket dibatalkan. Hubungi guru bila ini keliru.' }[t.status] || '';
      nameBox.hidden = !(t.ticket_mode === 'langsung' && LIVE[t.status]);
      if (t.status === 'completed' || t.status === 'cancelled') markTicket(token, { done: true });
      info.replaceChildren(
        h('div', { class: 'ticket-card' }, [h('small', { text: 'NOMOR ANTREAN ANDA' }), h('strong', { text: String(t.queue_number) }), h('span', { text: t.school_name + ' · ' + t.class_name })]),
        h('p', {}, [badge(t.status, TICKET_LABEL), h('span', { class: 'help inline', text: ' Sesi ' + String(SESSION_LABEL[t.session_status] || t.session_status).toLowerCase() })]),
        h('div', { class: 'facts two' }, [
          h('div', {}, [h('b', { text: t.status === 'waiting' ? String(t.position) : '-' }), h('span', { text: 'Posisi' })]),
          h('div', {}, [h('b', { text: t.current_number == null ? '-' : String(t.current_number) }), h('span', { text: 'Dipanggil' })])
        ]),
        note(hint, t.status === 'called' ? 'ok' : '')
      );
    }
    function changed(prev) {
      if (prev && prev !== 'called' && t.status === 'called') alertCalled();
    }
    function load() {
      busy(refresh, true, 'Memuat…');
      return publicRpc('public_ticket_status', { p_token: token }).then(function (r) {
        if (!r.ok) {
          flash(panel, r.error, 'error');
          if (/^Tiket tidak ditemukan/.test(r.error || '') && mine) {
            forgetTicket(token);
            var newer = activeTicket(mine.session);
            if (newer && newer.token !== token) { location.replace('#t=' + newer.token); return; }
            if (mine.k) put(panel, h('p', {}, h('a', { class: 'button primary', href: '#s=' + encodeURIComponent(mine.session) + '&k=' + encodeURIComponent(mine.k), text: 'Buka ulang nomor antrean' })));
          }
          return;
        }
        var prev = t && t.status;
        var hadLabel = !!t;
        t = r.ticket;
        if (!hadLabel && t.label && !nameInput.value) nameInput.value = t.label;
        t.at = new Date().toISOString();
        if (!sid && UUID_OK.test(t.session_id || '')) sid = t.session_id;
        if (liveT() && sid && !(poll && poll.on())) poll = poller(tick, { min: 3000, max: 15000, first: gap() });
        draw();
        changed(prev);
      }).catch(function (e) { flash(panel, e.message, 'error'); }).then(function () { busy(refresh, false); });
    }
    function settle() {
      return load().then(function () { return liveT() ? gap() : false; });
    }
    function tick() {
      return pulse(sid).then(function (p) {
        if (!p.ok || p.status === 'closed' || p.status === 'expired') return settle();
        var n = t.queue_number;
        var st = p.called.indexOf(n) >= 0 ? 'called' : p.serving.indexOf(n) >= 0 ? 'serving' : p.waiting.indexOf(n) >= 0 ? 'waiting' : '';
        if (!st) return settle();
        var cur = p.called.concat(p.serving);
        var prev = t.status;
        t.status = st;
        t.position = st === 'waiting' ? p.waiting.filter(function (x) { return x < n; }).length + 1 : 0;
        t.current_number = cur.length ? Math.max.apply(null, cur) : null;
        t.session_status = p.status;
        t.at = new Date().toISOString();
        draw();
        changed(prev);
        return gap();
      });
    }
    render('Tiket antrean', [panel, parentGuide()]);
    panel.addEventListener('pointerdown', unlockSound);
    load();
  }

  function staff() {
    signOutBtn.hidden = !auth;
    if (!auth) return toLogin();
    setStatus('Memuat akun…', true);
    rpc('my_profile').then(function (p) {
      if (p.role === 'super_admin') return p.aal === 'aal2' ? adminView() : mfaView();
      if (p.account_status === 'active') return teacherView();
      if (p.account_status === 'suspended') return render('Akun ditangguhkan', [h('section', { class: 'panel' }, note('Akses operasional akun ini dihentikan oleh Admin Pusat. Hubungi Rutusdev Edu bila ini keliru.', 'warn'))]);
      if (p.registered && p.account_status === 'pending') {
        return render('Menunggu verifikasi', [h('section', { class: 'panel' }, [
          h('p', { text: 'Pendaftaran Anda sudah diterima dan sedang diverifikasi Admin Pusat. Akun belum dapat mengelola antrean sampai disetujui.' }),
          h('div', { class: 'actions' }, [btn('Periksa status', 'primary', staff), btn('Ubah data pendaftaran', 'danger', function () { registrationView(p); })])
        ])]);
      }
      registrationView(p);
    }).catch(function (e) { if (auth) render('Terjadi kendala', [note(e.message, 'error'), btn('Coba lagi', 'primary', staff)]); });
  }

  function registrationView(p) {
    var panel = h('section', { class: 'panel' });
    var name = h('input', { id: 'regName', maxlength: '80', value: p.display_name || '', autocomplete: 'name' });
    var school = h('input', { id: 'regSchool', maxlength: '120' });
    var code = h('input', { id: 'regCode', maxlength: '20', placeholder: 'NPSN atau kode sekolah' });
    var contact = h('input', { id: 'regContact', maxlength: '40', inputmode: 'tel', placeholder: 'Opsional' });
    var info = h('input', { id: 'regNote', maxlength: '300', placeholder: 'Contoh: wali kelas VI A' });
    var submit = btn('Kirim pendaftaran', 'primary wide', null, 'submit');
    put(panel, 
      p.account_status === 'rejected' ? note('Pendaftaran sebelumnya ditolak. Perbaiki data lalu kirim ulang bila diperlukan.', 'warn') : null,
      h('form', { novalidate: true, onsubmit: function (e) {
        e.preventDefault();
        busy(submit, true);
        rpc('register_teacher', { p_display_name: name.value, p_school_name: school.value, p_school_code: code.value, p_contact: contact.value, p_note: info.value })
          .then(staff).catch(function (err) { flash(panel, err.message, 'error'); }).then(function () { busy(submit, false); });
      } }, [field('Nama lengkap guru', name), field('Nama sekolah', school), field('Kode sekolah', code), field('Nomor kontak', contact, 'Diisi bila Admin Pusat perlu menghubungi untuk verifikasi.'), field('Informasi verifikasi', info), submit])
    );
    render('Lengkapi pendaftaran guru', [panel]);
  }

  function mfaView() {
    var panel = h('section', { class: 'panel' });
    var codeInput = h('input', { id: 'totp', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', pattern: '[0-9]{6}' });
    var submit = btn('Verifikasi', 'primary wide', null, 'submit');
    var factorId = '';
    function verify(e) {
      e.preventDefault();
      if (!/^\d{6}$/.test(codeInput.value)) return flash(panel, 'Masukkan 6 digit kode dari aplikasi autentikator.', 'error');
      busy(submit, true);
      fresh().then(function () { return request('/auth/v1/factors/' + encodeURIComponent(factorId) + '/challenge', { method: 'POST', body: {} }); })
        .then(function (c) { return request('/auth/v1/factors/' + encodeURIComponent(factorId) + '/verify', { method: 'POST', body: { challenge_id: c.id, code: codeInput.value } }); })
        .then(function (d) { saveAuth(d); staff(); })
        .catch(function (err) { flash(panel, err.message, 'error'); }).then(function () { busy(submit, false); });
    }
    render('Verifikasi MFA Admin Pusat', [panel]);
    setStatus('Memeriksa faktor MFA…', true);
    fresh().then(function () { return request('/auth/v1/user'); }).then(function (u) {
      var factor = (u.factors || []).filter(function (f) { return f.factor_type === 'totp' && f.status === 'verified'; })[0];
      if (factor) {
        factorId = factor.id;
        put(panel, h('p', { text: 'Masukkan kode dari aplikasi autentikator untuk membuka panel admin.' }), h('form', { novalidate: true, onsubmit: verify }, [field('Kode 6 digit', codeInput), submit]));
        setStatus('');
        return;
      }
      var stale = (u.factors || []).filter(function (f) { return f.factor_type === 'totp' && f.status !== 'verified'; });
      return Promise.all(stale.map(function (f) { return request('/auth/v1/factors/' + encodeURIComponent(f.id), { method: 'DELETE' }); })).then(function () {
        return request('/auth/v1/factors', { method: 'POST', body: { factor_type: 'totp', friendly_name: 'SADIRA Admin ' + Date.now() } }).then(function (f) {
          factorId = f.id;
          var img = /^data:image\/svg\+xml/.test(f.totp.qr_code) ? h('img', { src: f.totp.qr_code, alt: 'Kode QR pendaftaran aplikasi autentikator', width: '200', height: '200' }) : null;
          put(panel, 
            h('p', { text: 'Admin Pusat wajib memakai MFA. Pindai QR berikut dengan aplikasi autentikator, lalu masukkan kodenya.' }),
            h('div', { class: 'qr-panel' }, [img, h('p', { class: 'help mono', text: 'Kunci manual: ' + f.totp.secret })]),
            h('form', { novalidate: true, onsubmit: verify }, [field('Kode 6 digit', codeInput), submit])
          );
          setStatus('');
        });
      });
    }).catch(function (e) { flash(panel, e.message, 'error'); setStatus(''); });
  }


  function newKey() {
    var a = new Uint8Array(16);
    crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }

  function formKey(name) {
    var all = store('session', KEY_STORE) || {};
    if (!/^[0-9a-f]{32}$/.test(all[name] || '')) { all[name] = newKey(); store('session', KEY_STORE, all); }
    return all[name];
  }

  function dropKey(name) {
    var all = store('session', KEY_STORE) || {};
    delete all[name];
    store('session', KEY_STORE, all);
  }

  function quotaPanel(b) {
    var open = (b.orders || []).filter(function (o) { return o.status === 'pending' || o.status === 'submitted'; }).length;
    return h('section', { class: 'panel', id: 'billing' }, [
      h('div', { class: 'head' }, [h('h2', { text: 'Kuota dan pembayaran' }), h('a', { class: 'button primary', href: '/akun/?pilih=sadira', text: 'Beli kuota di Akun' })]),
      b.schools.length ? h('div', { class: 'facts' + (b.schools.length === 1 ? ' one' : b.schools.length === 2 ? ' two' : '') }, b.schools.map(function (s) {
        return h('div', {}, [h('b', { text: String(s.balance) }), h('span', { text: 'Sisa kuota · ' + s.name })]);
      })) : null,
      h('p', { class: 'help', text: (Number(b.free_left || 0) > 0 ? 'Sesi pertama Anda gratis, tanpa memotong kuota sekolah. ' : '') + 'Satu kuota dipakai untuk satu sesi antrean satu kelas. Pembelian kuota, instruksi transfer, dan riwayat tagihan ada di halaman Akun Rutusdev Edu bersama paket PRO lainnya.' + (open ? ' Ada ' + open + ' tagihan berjalan.' : '') })
    ]);
  }

  function teacherView(message) {
    setStatus('Memuat kelas…', true);
    Promise.all([rpc('teacher_dashboard'), rpc('teacher_billing')]).then(function (all) {
      var d = all[0], bill = all[1];
      var left = {};
      bill.schools.forEach(function (s) { left[s.school_id] = s.balance; });
      var panel = h('section', { class: 'panel' });
      var classSel = h('select', { id: 'classSel' }, d.classes.map(function (c) { return h('option', { value: c.class_id, text: c.school_name + ' · ' + c.class_name + ' (' + c.academic_year + ')', 'data-school': c.school_id }); }));
      var date = h('input', { id: 'sessDate', type: 'date', value: new Date().toLocaleDateString('sv-SE') });
      var hours = h('input', { id: 'sessHours', type: 'number', min: '1', max: '24', value: '8', inputmode: 'numeric' });
      var max = h('input', { id: 'sessMax', type: 'number', min: '1', max: '2000', value: '300', inputmode: 'numeric' });
      var submit = btn('Buat sesi dan QR', 'primary wide', null, 'submit');
      var modeNama = h('input', { type: 'radio', name: 'ticketMode', value: 'nama', checked: true });
      var modeLangsung = h('input', { type: 'radio', name: 'ticketMode', value: 'langsung' });
      var modeBox = h('fieldset', { class: 'field' }, [
        h('legend', { text: 'Cara ambil nomor' }),
        h('label', { class: 'check' }, [modeNama, h('span', { text: 'Dengan nama: orang tua mengisi nama sebelum mendapat nomor.' })]),
        h('label', { class: 'check' }, [modeLangsung, h('span', { text: 'Langsung (sekali scan): nomor keluar otomatis, nama boleh diisi menyusul.' })])
      ]);
      put(panel, h('h2', { text: 'Buat sesi antrean' }));
      var quota = h('p', { class: 'help', 'aria-live': 'polite' });
      function showQuota() {
        var opt = classSel.options[classSel.selectedIndex];
        var n = opt ? Number(left[opt.getAttribute('data-school')] || 0) : 0, free = Number(bill.free_left || 0);
        quota.textContent = free > 0 ? 'Sesi pertama Anda gratis: membuat sesi ini tidak memotong kuota sekolah (sisa kuota sekolah ' + n + ').' : n > 0 ? 'Sisa kuota sekolah: ' + n + ' penggunaan. Membuat sesi memakai 1 penggunaan.' : 'Kuota sekolah habis. Beli kuota di halaman Akun.';
        quota.className = free > 0 || n > 0 ? 'help' : 'help warn-text';
      }
      classSel.addEventListener('change', showQuota);
      if (message) put(panel, note(message, 'ok'));
      if (!d.classes.length) put(panel, note('Belum ada kelas yang ditugaskan. Hubungi Admin Pusat.', 'warn'));
      else {
        showQuota();
        put(panel, h('form', { novalidate: true, onsubmit: function (e) {
          e.preventDefault();
          busy(submit, true);
          rpc('teacher_session_create', { p_class_id: classSel.value, p_session_date: date.value, p_hours: Number(hours.value), p_max_tickets: Number(max.value), p_idempotency_key: formKey('session') })
            .then(function (r) {
              dropKey('session');
              if (!modeLangsung.checked) return sessionDetail(r.session_id, true);
              return rpc('teacher_session_set_mode', { p_session_id: r.session_id, p_mode: 'langsung' }).then(function () {
                sessionDetail(r.session_id, true);
              }, function () {
                sessionDetail(r.session_id, true, 'Sesi dibuat dengan cara Dengan nama karena mode Langsung gagal disimpan. Ganti mode di bawah.');
              });
            })
            .catch(function (err) { flash(panel, err.message, 'error'); busy(submit, false); });
        } }, [field('Kelas', classSel), h('div', { class: 'grid-3' }, [field('Tanggal', date), field('Berlaku (jam)', hours), field('Kuota tiket', max)]), modeBox, quota, submit]));
      }
      var list = h('section', { class: 'panel' }, [h('div', { class: 'head' }, [h('h2', { text: 'Sesi 30 hari terakhir' }), btn('Muat ulang', 'secondary', function () { teacherView(); })])]);
      if (!d.sessions.length) put(list, h('p', { class: 'help', text: 'Belum ada sesi.' }));
      d.sessions.forEach(function (s) {
        put(list, h('div', { class: 'item' }, [
          h('div', {}, [h('strong', { text: s.class_name + ' · ' + fmtDay(s.session_date) }), h('p', { class: 'help' }, [badge(s.status, SESSION_LABEL), ' ' + s.issued + ' terbit · ' + s.waiting + ' menunggu'])]),
          btn('Kelola', 'secondary', function () { sessionDetail(s.session_id); })
        ]));
      });
      render('Panel guru', [panel, quotaPanel(bill), list, guidePanel()]);
    }).catch(function (e) { render('Panel guru', [note(e.message, 'error')]); });
  }

  var GUIDE = '/tools/sadira/img/alur-pengambilan-rapor';

  function guideImg() {
    return h('img', { class: 'guide-img', src: GUIDE + '-750.webp', srcset: GUIDE + '-750.webp 750w, ' + GUIDE + '.webp 1728w', sizes: '(min-width: 760px) 560px, 92vw', width: '750', height: '1000', loading: 'lazy', decoding: 'async', alt: 'Alur pengambilan rapor untuk orang tua: 1 masuk kelas, 2 pindai QR di lokasi, 3 isi nama orang tua atau wali, 4 tekan Ambil nomor antrean, 5 tunggu giliran sampai nomor dipanggil guru wali kelas.' });
  }

  function guidePanel() {
    return h('section', { class: 'panel guide' }, [
      h('div', { class: 'head' }, [h('h2', { text: 'Alur untuk orang tua / wali murid' }), h('a', { class: 'button secondary', href: GUIDE + '.webp', download: 'alur-pengambilan-rapor.webp', text: 'Unduh poster' })]),
      h('p', { class: 'help', text: 'Poster yang sama tampil di halaman wali murid setelah memindai QR. Cetak atau bagikan bersama QR sesi supaya orang tua tahu langkahnya.' }),
      guideImg()
    ]);
  }

  function parentGuide() {
    return h('section', { class: 'panel guide' }, [h('h2', { text: 'Alur pengambilan rapor' }), guideImg()]);
  }

  function csvCell(v) {
    var t = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return '"' + t.replace(/"/g, '""') + '"';
  }

  function recapPanel(s) {
    var rows = s.tickets.filter(function (t) { return t.status !== 'cancelled'; });
    var done = rows.filter(function (t) { return t.status === 'completed'; }).length;
    var box = h('section', { class: 'panel' });
    var dl = btn('Unduh rekap (CSV)', 'secondary', function () {
      var lines = [['Nomor', 'Nama orang tua / wali', 'Waktu datang', 'Status'].map(csvCell).join(',')].concat(rows.map(function (t) {
        return [t.queue_number, t.label || '-', fmtTime(t.created_at), TICKET_LABEL[t.status] || t.status].map(csvCell).join(',');
      }));
      var u = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      var a = h('a', { href: u, download: 'rekap-kehadiran-' + String(s.class_name || 'sesi').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + s.session_date + '.csv' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    });
    put(box, h('div', { class: 'head' }, [h('h2', { text: 'Rekap kehadiran' }), rows.length ? dl : null]),
      h('p', { class: 'help', text: rows.length + ' orang tua / wali hadir · ' + done + ' selesai dilayani' }));
    if (!rows.length) { put(box, h('p', { class: 'help', text: 'Belum ada orang tua yang mengambil nomor.' })); return box; }
    put(box, h('div', { class: 'recap', tabindex: '0', role: 'region', 'aria-label': 'Tabel rekap kehadiran' }, h('table', {}, [
      h('thead', {}, h('tr', {}, ['No', 'Nama orang tua / wali', 'Waktu datang', 'Status'].map(function (c) { return h('th', { scope: 'col', text: c }); }))),
      h('tbody', {}, rows.map(function (t) {
        return h('tr', {}, [h('td', { class: 'mono', text: String(t.queue_number) }), h('td', { text: t.label || '-' }), h('td', { text: fmtTime(t.created_at) }), h('td', {}, badge(t.status, TICKET_LABEL))]);
      }))
    ])));
    return box;
  }

  function sessionDetail(id, showQr, message, quiet) {
    if (!quiet) setStatus('Memuat sesi…', true);
    rpc('teacher_session_detail', { p_session_id: id }).then(function (s) {
      var panel = h('section', { class: 'panel' });
      var link = s.code ? HOME + '#s=' + encodeURIComponent(s.session_id) + '&k=' + encodeURIComponent(s.code) : '';
      var waiting = s.tickets.filter(function (t) { return t.status === 'waiting'; }).length;
      var cur = s.tickets.filter(function (t) { return t.status === 'called' || t.status === 'serving'; })[0];
      var canvas = h('canvas', { width: '320', height: '320', 'aria-label': 'Kode QR pendaftaran sesi' });
      var qrBox = h('div', { class: 'qr-panel', hidden: !showQr }, [h('div', { class: 'qr-frame' }, canvas), h('p', { class: 'help', text: 'Pasang QR di lokasi. QR tidak berlaku setelah sesi ditutup atau kedaluwarsa.' }), h('div', { class: 'share-actions' }, [btn('Unduh QR (PNG)', 'primary', function () { saveQr(link, s.class_name + ' · ' + fmtDay(s.session_date), s.school_name || 'Antrean pengambilan rapor', 'qr-sadira-' + String(s.class_name || 'sesi').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + s.session_date + '.png', panel); }), btn('Salin tautan sesi', 'secondary', function () { copy(link, panel); })])]);
      function act(fn, args, okText, button) {
        if (button && button.disabled) return;
        busy(button, true);
        rpc(fn, args).then(function () { sessionDetail(id, !qrBox.hidden, okText); }).catch(function (err) { busy(button, false); flash(panel, err.message, 'error'); });
      }
      var mode = s.ticket_mode === 'langsung' ? 'langsung' : 'nama';
      var other = mode === 'langsung' ? 'nama' : 'langsung';
      var live = s.status === 'open' || s.status === 'paused';
      put(panel, 
        btn('← Panel guru', 'secondary', function () { teacherView(); }),
        h('h2', { text: s.class_name + ' · ' + fmtDay(s.session_date) }),
        h('p', {}, [badge(s.status, SESSION_LABEL), h('span', { class: 'help inline', text: ' ' + s.school_name + ' · sampai ' + fmtTime(s.expires_at) + ' · kuota ' + s.max_tickets })]),
        h('div', { class: 'facts' }, [
          h('div', {}, [h('b', { text: String(waiting) }), h('span', { text: 'Menunggu' })]),
          h('div', {}, [h('b', { text: cur ? String(cur.queue_number) : '-' }), h('span', { text: 'Dipanggil' })]),
          h('div', {}, [h('b', { text: String(s.issued) }), h('span', { text: 'Terbit' })])
        ]),
        h('p', { class: 'help', text: 'Cara ambil nomor: ' + MODE_LABEL[mode] + '. Berlaku untuk tiket berikutnya; QR tetap sama.' }),
        h('div', { class: 'actions' }, [btn('Panggil berikutnya', 'primary', function (e) { act('teacher_call_next', { p_session_id: id }, 'Tiket berikutnya dipanggil.', e.currentTarget); })]),
        h('div', { class: 'actions' }, [
          link ? btn(showQr ? 'Sembunyikan QR sesi' : 'Tampilkan QR sesi', 'secondary', function (e) {
            qrBox.hidden = !qrBox.hidden;
            e.target.textContent = qrBox.hidden ? 'Tampilkan QR sesi' : 'Sembunyikan QR sesi';
            if (!qrBox.hidden) drawQr(canvas, link).catch(function (err) { flash(panel, err.message, 'error'); });
          }) : null,
          live ? btn(s.status === 'paused' ? 'Buka lagi pendaftaran' : 'Jeda pendaftaran', 'secondary', function (e) { act('teacher_session_set_status', { p_session_id: id, p_status: s.status === 'paused' ? 'open' : 'paused' }, 'Status sesi diperbarui.', e.currentTarget); }) : null,
          live ? btn('Ganti ke ' + (other === 'langsung' ? 'Langsung' : 'Dengan nama'), 'secondary', function (e) { act('teacher_session_set_mode', { p_session_id: id, p_mode: other }, 'Cara ambil nomor: ' + MODE_LABEL[other] + '.', e.currentTarget); }) : null,
          s.status !== 'closed' ? btn('Tutup sesi', 'danger', function (e) {
            var b = e.currentTarget;
            if (confirm('Tutup sesi ini? Pendaftaran baru ditolak dan QR tidak berlaku lagi. Tiket yang ada tetap dapat dilayani.')) act('close_session', { p_session_id: id }, 'Sesi ditutup.', b);
          }) : null
        ]),
        link ? qrBox : null
      );
      if (showQr && link) drawQr(canvas, link).catch(function (err) { flash(panel, err.message, 'error'); });
      var list = h('section', { class: 'panel' }, [h('div', { class: 'head' }, [h('h2', { text: 'Antrean berjalan' }), btn('Muat ulang', 'secondary', function () { sessionDetail(id, !qrBox.hidden); })])]);
      if (!s.tickets.length) put(list, h('p', { class: 'help', text: 'Belum ada tiket.' }));
      s.tickets.forEach(function (t) {
        put(list, h('div', { class: 'item' }, [
          h('div', {}, [h('strong', { text: 'Nomor ' + t.queue_number + ' · ' + (t.label || '(tanpa nama)') }), h('p', { class: 'help' }, [badge(t.status, TICKET_LABEL), ' ' + fmtTime(t.updated_at)])]),
          h('div', { class: 'item-actions' }, (ACTIONS[t.status] || []).map(function (a) {
            return btn(a[1], a[2] + ' small', function (e) {
              var b = e.currentTarget;
              if (a[0] === 'cancelled' && !confirm('Batalkan tiket nomor ' + t.queue_number + '? Nomor tidak dipakai ulang.')) return;
              act('teacher_update_ticket', { p_ticket_id: t.ticket_id, p_status: a[0] }, 'Nomor ' + t.queue_number + ': ' + TICKET_LABEL[a[0]] + '.', b);
            });
          }))
        ]));
      });
      if (message) put(panel, note(message, 'ok'));
      var y = quiet ? window.scrollY : 0;
      render('Kelola sesi', [panel, list, recapPanel(s)]);
      if (quiet) window.scrollTo(0, y);
      var v = 0;
      s.tickets.forEach(function (t) { var ms = Date.parse(t.updated_at); if (ms > v) v = ms; });
      var seen = s.status + '|' + s.tickets.length + '|' + Math.floor(v);
      var wait = 0;
      var watch = poller(function () {
        return pulse(id).then(function (p) {
          if (!p.ok) return false;
          var now = p.status + '|' + p.n + '|' + p.v;
          if (now === seen || now === teacherSeen[id]) return;
          teacherSeen[id] = now;
          clearTimeout(wait);
          wait = setTimeout(function () { if (watch.on()) sessionDetail(id, !qrBox.hidden, '', true); }, 1500);
        });
      }, { min: 5000, max: 5000 });
      awake(true);
    }).catch(function (e) { if (quiet) { delete teacherSeen[id]; return; } render('Kelola sesi', [note(e.message, 'error'), btn('← Panel guru', 'secondary', function () { teacherView(); })]); });
  }

  function adminView(message) {
    setStatus('Memuat data admin…', true);
    rpc('admin_overview').then(function (d) {
      var schoolsById = {};
      d.schools.forEach(function (s) { schoolsById[s.school_id] = s; });
      function act(fn, args, box, okText) {
        return rpc(fn, args).then(function () { adminView(okText); }).catch(function (err) { flash(box, err.message, 'error'); });
      }
      function classChecks(schoolId, selected, name) {
        return h('div', { class: 'checks' }, d.classes.filter(function (c) { return c.school_id === schoolId && c.status === 'active'; }).map(function (c) {
          return h('label', { class: 'check' }, [h('input', { type: 'checkbox', value: c.class_id, name: name, checked: selected.indexOf(c.class_id) >= 0 }), h('span', { text: c.class_name + ' (' + c.academic_year + ')' })]);
        }));
      }
      var reg = h('section', { class: 'panel' }, [h('h2', { text: 'Pendaftaran menunggu verifikasi' })]);
      if (!d.registrations.length) put(reg, h('p', { class: 'help', text: 'Tidak ada pendaftaran baru.' }));
      d.registrations.forEach(function (r, i) {
        var box = h('div', { class: 'item stack' });
        var sel = h('select', { id: 'regSchool' + i }, [h('option', { value: '', text: 'Pilih sekolah' })].concat(d.schools.filter(function (s) { return s.status === 'active'; }).map(function (s) { return h('option', { value: s.school_id, text: s.name + ' (' + s.school_code + ')' }); })));
        var checks = h('div');
        var memo = h('input', { id: 'regMemo' + i, maxlength: '300', placeholder: 'Catatan internal (opsional)' });
        sel.addEventListener('change', function () { checks.replaceChildren(classChecks(sel.value, [], 'reg' + i)); });
        var q = r.requested || {};
        put(box, 
          h('strong', { text: r.display_name + ' · ' + (r.email || '-') }),
          h('p', { class: 'help', text: 'Sekolah: ' + (q.school_name || '-') + ' · Kode: ' + (q.school_code || '-') + ' · Kontak: ' + (q.contact || '-') + ' · ' + (q.note || '') }),
          field('Sekolah yang dicocokkan', sel), checks, field('Catatan', memo),
          h('div', { class: 'actions' }, [
            btn('Setujui dan tugaskan', 'primary', function () {
              var ids = [].map.call(checks.querySelectorAll('input:checked'), function (x) { return x.value; });
              act('admin_review_registration', { p_registration_id: r.registration_id, p_decision: 'approve', p_school_id: sel.value || null, p_class_ids: ids, p_note: memo.value }, box, 'Guru disetujui.');
            }),
            btn('Tolak', 'danger', function () {
              if (confirm('Tolak pendaftaran ' + r.display_name + '?')) act('admin_review_registration', { p_registration_id: r.registration_id, p_decision: 'reject', p_school_id: null, p_class_ids: [], p_note: memo.value }, box, 'Pendaftaran ditolak.');
            })
          ])
        );
        put(reg, box);
      });

      var schoolName = h('input', { id: 'newSchoolName', maxlength: '120' });
      var schoolCode = h('input', { id: 'newSchoolCode', maxlength: '20', placeholder: 'Huruf besar, angka, tanda -' });
      var schools = h('details', { class: 'panel' }, [h('summary', { text: 'Sekolah (' + d.schools.length + ')' })]);
      d.schools.forEach(function (s) {
        var row = h('div', { class: 'item' }, [h('div', {}, [h('strong', { text: s.name }), h('p', { class: 'help', text: s.school_code + ' · ' + (s.status === 'active' ? 'Aktif' : 'Nonaktif') })])]);
        put(row, btn(s.status === 'active' ? 'Nonaktifkan' : 'Aktifkan', 'secondary small', function () { act('admin_school_save', { p_school_id: s.school_id, p_name: s.name, p_school_code: s.school_code, p_status: s.status === 'active' ? 'inactive' : 'active' }, schools, 'Sekolah diperbarui.'); }));
        put(schools, row);
      });
      put(schools, h('form', { novalidate: true, class: 'subform', onsubmit: function (e) { e.preventDefault(); act('admin_school_save', { p_school_id: null, p_name: schoolName.value, p_school_code: schoolCode.value.toUpperCase(), p_status: 'active' }, schools, 'Sekolah ditambahkan.'); } },
        [h('h3', { text: 'Tambah sekolah' }), field('Nama sekolah', schoolName), field('Kode sekolah', schoolCode), btn('Simpan sekolah', 'primary', null, 'submit')]));

      var cSchool = h('select', { id: 'newClassSchool' }, d.schools.map(function (s) { return h('option', { value: s.school_id, text: s.name }); }));
      var cName = h('input', { id: 'newClassName', maxlength: '60', placeholder: 'Contoh: VI A' });
      var cYear = h('input', { id: 'newClassYear', maxlength: '9', placeholder: '2026/2027' });
      var classes = h('details', { class: 'panel' }, [h('summary', { text: 'Kelas (' + d.classes.length + ')' })]);
      d.classes.forEach(function (c) {
        var s = schoolsById[c.school_id] || {};
        var row = h('div', { class: 'item' }, [h('div', {}, [h('strong', { text: c.class_name + ' · ' + c.academic_year }), h('p', { class: 'help', text: (s.name || '-') + ' · ' + (c.status === 'active' ? 'Aktif' : 'Diarsipkan') })])]);
        put(row, btn(c.status === 'active' ? 'Arsipkan' : 'Aktifkan', 'secondary small', function () { act('admin_class_save', { p_class_id: c.class_id, p_school_id: c.school_id, p_class_name: c.class_name, p_academic_year: c.academic_year, p_status: c.status === 'active' ? 'archived' : 'active' }, classes, 'Kelas diperbarui.'); }));
        put(classes, row);
      });
      if (d.schools.length) put(classes, h('form', { novalidate: true, class: 'subform', onsubmit: function (e) { e.preventDefault(); act('admin_class_save', { p_class_id: null, p_school_id: cSchool.value, p_class_name: cName.value, p_academic_year: cYear.value, p_status: 'active' }, classes, 'Kelas ditambahkan.'); } },
        [h('h3', { text: 'Tambah kelas' }), field('Sekolah', cSchool), field('Nama kelas', cName), field('Tahun ajaran', cYear), btn('Simpan kelas', 'primary', null, 'submit')]));

      var teachers = h('details', { class: 'panel' }, [h('summary', { text: 'Guru terverifikasi (' + d.teachers.length + ')' })]);
      d.teachers.forEach(function (t, i) {
        var box = h('div', { class: 'item stack' }, [h('strong', { text: t.display_name || 'Tanpa nama' }), h('p', { class: 'help', text: ACCOUNT_LABEL[t.account_status] || t.account_status })]);
        var schoolIds = {};
        d.classes.forEach(function (c) { if (t.class_ids.indexOf(c.class_id) >= 0) schoolIds[c.school_id] = true; });
        var sel = h('select', { id: 'tSchool' + i }, d.schools.map(function (s) { return h('option', { value: s.school_id, text: s.name, selected: schoolIds[s.school_id] ? 'selected' : null }); }));
        var checks = h('div');
        function drawChecks() {
          checks.replaceChildren(classChecks(sel.value, t.class_ids, 'tc' + i));
          [].forEach.call(checks.querySelectorAll('input'), function (inp) {
            inp.addEventListener('change', function () { act('admin_assign_class', { p_user_id: t.user_id, p_class_id: inp.value, p_assign: inp.checked }, box, inp.checked ? 'Kelas ditugaskan.' : 'Penugasan dicabut.'); });
          });
        }
        sel.addEventListener('change', drawChecks);
        if (d.schools.length) { put(box, field('Sekolah', sel), checks); drawChecks(); }
        put(box, h('div', { class: 'actions' }, [
          t.account_status === 'active'
            ? btn('Tangguhkan akun', 'danger', function () { if (confirm('Tangguhkan akun ' + t.display_name + '?')) act('admin_set_account_status', { p_user_id: t.user_id, p_status: 'suspended' }, box, 'Akun ditangguhkan.'); })
            : btn('Aktifkan akun', 'secondary', function () { act('admin_set_account_status', { p_user_id: t.user_id, p_status: 'active' }, box, 'Akun diaktifkan.'); })
        ]));
        put(teachers, box);
      });

      var days = h('input', { id: 'retDays', type: 'number', min: '7', max: '3650', value: '90', inputmode: 'numeric' });
      var retention = h('details', { class: 'panel' }, [h('summary', { text: 'Retensi data' }),
        h('p', { class: 'help', text: 'Menghapus sesi berstatus ditutup/kedaluwarsa beserta tiket dan event-nya bila tanggal sesi lebih lama dari jumlah hari berikut.' }),
        h('form', { novalidate: true, class: 'subform', onsubmit: function (e) {
          e.preventDefault();
          if (confirm('Hapus permanen data sesi lebih dari ' + days.value + ' hari?')) act('admin_purge_old_data', { p_days: Number(days.value) }, retention, 'Data lama dihapus.');
        } }, [field('Hari', days), btn('Hapus data lama', 'danger', null, 'submit')])]);

      render('Panel Admin Pusat', [message ? note(message, 'ok') : null, reg, schools, classes, teachers, retention]);
    }).catch(function (e) { render('Panel Admin Pusat', [note(e.message, 'error'), btn('Coba lagi', 'primary', adminView)]); });
  }

  function route() {
    var p = hashParams();
    var q = new URLSearchParams(location.search);
    if (!p.error_description && q.get('error_description')) p.error_description = q.get('error_description');
    if (p.access_token) {
      saveAuth({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: p.expires_in, expires_at: p.expires_at });
      history.replaceState(null, '', location.pathname);
      if (p.type === 'recovery') { location.replace('/akun/'); return; }
      return staff();
    }
    if (p.error_description) {
      history.replaceState(null, '', location.pathname);
      render('Tautan tidak berlaku', [note(p.error_description.slice(0, 200), 'error'), h('a', { class: 'button primary', href: LOGIN, text: 'Masuk lewat Akun Rutusdev Edu' })]);
      return;
    }
    if (p.t && /^[0-9a-f]{64}$/.test(p.t)) return ticketView(p.t);
    if (p.s && p.k && /^[0-9a-f-]{36}$/i.test(p.s)) return publicSession(p.s, p.k.slice(0, 40));
    staff();
  }

  signOutBtn.addEventListener('click', function () {
    var a = auth;
    clearAuth();
    if (a) fetch(BASE + '/auth/v1/logout', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + a.access_token }, credentials: 'omit' }).catch(function () {});
    location.replace('/akun/');
  });

  if (!configured()) { notConfigured(); return; }
  var saved = REF ? store('local', AUTH_STORE) : null;
  if (saved && saved.access_token && saved.refresh_token) { auth = { access_token: saved.access_token, refresh_token: saved.refresh_token, expires_at: Number(saved.expires_at) || 0 }; signOutBtn.hidden = false; }
  window.addEventListener('storage', function (e) {
    if (e.key !== AUTH_STORE) return;
    var v = null; try { v = JSON.parse(e.newValue || 'null'); } catch (x) { v = null; }
    if (v && v.access_token) auth = { access_token: v.access_token, refresh_token: v.refresh_token, expires_at: Number(v.expires_at) || 0 };
    else if (auth) { auth = null; toLogin(); }
  });
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', syncAwake);
  window.addEventListener('focus', function () { blink(false); });
  route();
}());
