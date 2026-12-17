(function () {
  'use strict';

  var cfg = window.SADIRA_PRO_CONFIG || {};
  var BASE = String(cfg.apiUrl || cfg.supabaseUrl || '').trim().replace(/\/+$/, '');
  var KEY = String(cfg.publishableKey || '').trim();
  var TS_KEY = /^[0-9A-Za-z_-]{10,80}$/.test(String(cfg.turnstileSiteKey || '').trim()) ? String(cfg.turnstileSiteKey).trim() : '';
  var TS_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  var AUTH_STORE = 'sadira_pro_auth';
  var DEVICE_STORE = 'sadira_pro_device';
  var TICKET_STORE = 'sadira_pro_tickets';
  var HOME = location.origin + '/tools/sadira/pro/';
  var view = document.getElementById('view');
  var statusEl = document.getElementById('status');
  var titleEl = document.getElementById('pageTitle');
  var signOutBtn = document.getElementById('signOut');
  var auth = null;
  var qrPromise = null;
  var tsPromise = null;
  var tsWidget = null;
  var TICKET_LABEL = { waiting: 'Menunggu', called: 'Dipanggil', serving: 'Sedang dilayani', completed: 'Selesai', skipped: 'Dilewati', cancelled: 'Dibatalkan' };
  var SESSION_LABEL = { draft: 'Draf', open: 'Dibuka', paused: 'Dijeda', closed: 'Ditutup', expired: 'Kedaluwarsa' };
  var ORDER_LABEL = { pending: 'Menunggu transfer', submitted: 'Menunggu verifikasi', paid: 'Lunas', rejected: 'Ditolak', cancelled: 'Dibatalkan', expired: 'Kedaluwarsa' };
  var BANK = { name: 'Bank Mandiri', holder: 'HENDRA SETIAWAN', account: '1390021407238' };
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
    dropTurnstile();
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
    auth = {
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: Number(d.expires_at) || Math.floor(Date.now() / 1000) + (Number(d.expires_in) || 3600)
    };
    store('session', AUTH_STORE, auth);
    signOutBtn.hidden = false;
  }

  function clearAuth() {
    auth = null;
    store('session', AUTH_STORE, null);
    signOutBtn.hidden = true;
  }

  function fresh() {
    if (!auth) return Promise.reject(new Error('Silakan masuk terlebih dahulu.'));
    if (auth.expires_at * 1000 - Date.now() > 60000) return Promise.resolve();
    return request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', anon: true, body: { refresh_token: auth.refresh_token } })
      .then(saveAuth, function (e) { clearAuth(); throw e; });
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
    var l = savedTickets().filter(function (x) { return x.token !== t.token; });
    l.unshift(t);
    store('local', TICKET_STORE, l.slice(0, 10));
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
    setStatus('Memeriksa sesi…', true);
    publicRpc('public_session_info', { p_session_id: sid, p_code: code }).then(function (r) {
      if (!r || !r.ok) return render('Sesi tidak dapat dibuka', [h('section', { class: 'panel' }, [note(r ? r.error : 'Sesi tidak valid.', 'error')])]);
      var s = r.session;
      var panel = h('section', { class: 'panel' });
      var existing = savedTickets().filter(function (t) { return t.session === sid; })[0];
      var label = h('input', { id: 'parentLabel', maxlength: '40', autocomplete: 'name', required: true, placeholder: 'Contoh: Bu Rina' });
      var consent = h('input', { id: 'consent', type: 'checkbox' });
      var submit = btn('Ambil nomor antrean', 'primary wide', null, 'submit');
      var form = h('form', { novalidate: true, onsubmit: function (e) {
        e.preventDefault();
        if (!consent.checked) return flash(panel, 'Centang persetujuan pemberitahuan privasi terlebih dahulu.', 'error');
        busy(submit, true);
        publicRpc('public_ticket_create', { p_session_id: sid, p_code: code, p_parent_label: label.value, p_consent: true, p_device_key: deviceKey() }).then(function (t) {
          if (!t.ok) {
            flash(panel, t.error, 'error');
            if (t.duplicate && existing) location.hash = 't=' + existing.token;
            return;
          }
          saveTicket({ token: t.token, number: t.queue_number, session: sid, className: s.class_name, savedAt: new Date().toISOString() });
          location.hash = 't=' + t.token;
        }).catch(function (err) { flash(panel, err.message, 'error'); }).then(function () { busy(submit, false); });
      } }, [
        field('Nama orang tua / wali murid', label, 'Nama hanya terlihat oleh guru kelas untuk memanggil antrean dan rekap kehadiran.'),
        h('label', { class: 'check' }, [consent, h('span', { text: 'Saya memahami bahwa SADIRA PRO menyimpan nomor antrean, nama orang tua / wali, dan waktu kedatangan untuk mengatur antrean dan rekap kehadiran, lalu menghapusnya sesuai kebijakan retensi.' })]),
        submit
      ]);
      panel.append(
        h('p', { class: 'eyebrow', text: s.school_name }),
        h('h2', { text: s.class_name + ' · ' + s.academic_year }),
        h('p', {}, [badge(s.status, SESSION_LABEL), ' ', h('span', { class: 'help inline', text: s.waiting + ' tiket menunggu · ' + fmtDay(s.session_date) })]),
        s.registration_open ? form : note('Pendaftaran sesi ini sedang tidak dibuka. Hubungi petugas sekolah.', 'warn'),
        existing ? h('p', {}, h('a', { href: '#t=' + existing.token, text: 'Buka tiket nomor ' + existing.number + ' yang tersimpan' })) : null
      );
      render('Ambil nomor antrean', [panel]);
    }).catch(function (e) { render('Sesi tidak dapat dibuka', [note(e.message, 'error')]); });
  }

  function ticketView(token) {
    var panel = h('section', { class: 'panel' });
    var refresh = btn('Perbarui status', 'primary', function () { load(); });
    function load() {
      busy(refresh, true, 'Memuat…');
      publicRpc('public_ticket_status', { p_token: token }).then(function (r) {
        if (!r.ok) return flash(panel, r.error, 'error');
        var t = r.ticket;
        var hint = { waiting: 'Mohon menunggu. Tekan Perbarui status secara berkala.', called: 'Giliran Anda. Silakan menuju guru sekarang.', serving: 'Anda sedang dilayani.', completed: 'Pelayanan selesai. Terima kasih.', skipped: 'Nomor Anda dilewati. Hubungi guru di lokasi.', cancelled: 'Tiket dibatalkan. Hubungi guru bila ini keliru.' }[t.status] || '';
        panel.replaceChildren(
          h('div', { class: 'ticket-card' }, [h('small', { text: 'NOMOR ANTREAN ANDA' }), h('strong', { text: String(t.queue_number) }), h('span', { text: t.school_name + ' · ' + t.class_name })]),
          h('p', {}, [badge(t.status, TICKET_LABEL), h('span', { class: 'help inline', text: ' Sesi ' + String(SESSION_LABEL[t.session_status] || t.session_status).toLowerCase() })]),
          h('div', { class: 'facts two' }, [
            h('div', {}, [h('b', { text: t.status === 'waiting' ? String(t.position) : '-' }), h('span', { text: 'Posisi' })]),
            h('div', {}, [h('b', { text: t.current_number == null ? '-' : String(t.current_number) }), h('span', { text: 'Dipanggil' })])
          ]),
          note(hint, t.status === 'called' ? 'ok' : ''),
          h('div', { class: 'actions' }, [refresh, btn('Salin tautan tiket', 'secondary', function () { copy(HOME + '#t=' + token, panel); })]),
          h('p', { class: 'help', text: 'Diperbarui ' + fmtTime(t.updated_at) + '. Tautan tiket bersifat pribadi.' })
        );
      }).catch(function (e) { flash(panel, e.message, 'error'); }).then(function () { busy(refresh, false); });
    }
    render('Tiket antrean', [panel]);
    load();
  }

  function staff() {
    signOutBtn.hidden = !auth;
    if (!auth) return loginView('login');
    setStatus('Memuat akun…', true);
    rpc('my_profile').then(function (p) {
      if (p.role === 'super_admin') return p.aal === 'aal2' ? adminView() : mfaView();
      if (p.account_status === 'active') return teacherView();
      if (p.account_status === 'suspended') return render('Akun ditangguhkan', [h('section', { class: 'panel' }, note('Akses operasional akun ini dihentikan oleh Admin Pusat. Hubungi Rutusdev Edu bila ini keliru.', 'warn'))]);
      if (p.registered && p.account_status === 'pending') {
        return render('Menunggu verifikasi', [h('section', { class: 'panel' }, [
          h('p', { text: 'Pendaftaran Anda sudah diterima dan sedang diverifikasi Admin Pusat. Akun belum dapat mengelola antrean sampai disetujui.' }),
          h('div', { class: 'actions' }, [btn('Periksa status', 'primary', staff), btn('Ubah data pendaftaran', 'secondary', function () { registrationView(p); })])
        ])]);
      }
      registrationView(p);
    }).catch(function (e) { if (auth) render('Terjadi kendala', [note(e.message, 'error'), btn('Coba lagi', 'primary', staff)]); });
  }

  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (tsPromise) return tsPromise;
    tsPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = TS_SRC;
      s.async = true;
      s.onload = function () { window.turnstile ? resolve(window.turnstile) : reject(new Error('Verifikasi keamanan tidak tersedia.')); };
      s.onerror = function () { tsPromise = null; reject(new Error('Verifikasi keamanan gagal dimuat. Periksa koneksi lalu muat ulang halaman.')); };
      document.head.appendChild(s);
    });
    return tsPromise;
  }

  function dropTurnstile() {
    if (tsWidget !== null && window.turnstile) { try { window.turnstile.remove(tsWidget); } catch (e) {} }
    tsWidget = null;
  }

  function mountTurnstile(box, onToken) {
    if (!TS_KEY) { onToken('skip'); return; }
    box.hidden = false;
    loadTurnstile().then(function (ts) {
      if (!box.isConnected) return;
      tsWidget = ts.render(box, {
        sitekey: TS_KEY,
        language: 'id',
        theme: 'light',
        size: box.clientWidth < 300 ? 'compact' : 'flexible',
        action: 'sadira-pro-auth',
        callback: function (token) { onToken(token); },
        'expired-callback': function () { onToken(''); },
        'error-callback': function () { onToken(''); }
      });
    }).catch(function (e) { onToken(''); box.replaceChildren(note(e.message, 'error')); });
  }

  function resetTurnstile(onToken) {
    if (!TS_KEY) return;
    onToken('');
    if (tsWidget !== null && window.turnstile) { try { window.turnstile.reset(tsWidget); } catch (e) {} }
  }

  function passInput(id, autocomplete) {
    var input = h('input', { id: id, type: 'password', autocomplete: autocomplete, minlength: '10', maxlength: '72', class: 'has-toggle' });
    var toggle = h('button', { class: 'eye', type: 'button', 'aria-label': 'Tampilkan kata sandi', 'aria-pressed': 'false', 'aria-controls': id });
    toggle.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    toggle.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
      toggle.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    });
    return { input: input, wrap: h('div', { class: 'pass' }, [input, toggle]) };
  }

  function passField(label, p, help) {
    return h('div', { class: 'field' }, [h('label', { for: p.input.id, text: label }), p.wrap, help ? h('p', { class: 'help', text: help }) : null]);
  }

  var AUTH_TEXT = {
    login: { title: 'Masuk ke SADIRA PRO', sub: 'Kelola sesi antrean, kelas, dan tiket orang tua di sekolah Anda.', submit: 'Masuk', side: 'Belum punya akun?', sideText: 'Daftar sebagai guru, lalu tunggu verifikasi Admin Pusat sebelum mengelola antrean.', sideBtn: 'Daftar sekarang', sideMode: 'signup' },
    signup: { title: 'Daftar akun guru', sub: 'Akun baru berstatus menunggu sampai Admin Pusat mencocokkan identitas Anda dengan sekolah.', submit: 'Daftar', side: 'Sudah punya akun?', sideText: 'Masuk untuk membuat sesi, menampilkan QR, dan memanggil antrean.', sideBtn: 'Masuk', sideMode: 'login' },
    recover: { title: 'Pulihkan kata sandi', sub: 'Masukkan email akun. Tautan untuk membuat kata sandi baru akan dikirim bila email terdaftar.', submit: 'Kirim tautan pemulihan', side: 'Ingat kata sandi?', sideText: 'Kembali ke halaman masuk dan lanjutkan mengelola antrean.', sideBtn: 'Masuk', sideMode: 'login' }
  };

  function loginView(mode, fromMode) {
    var t = AUTH_TEXT[mode] || AUTH_TEXT.login;
    var captcha = '';
    var sending = false;
    var formBox = h('div', { class: 'auth-form' });
    var email = h('input', { id: 'email', type: 'email', autocomplete: 'email', required: true, maxlength: '200', placeholder: 'nama@sekolah.sch.id' });
    var pass = passInput('password', mode === 'signup' ? 'new-password' : 'current-password');
    var pass2 = passInput('password2', 'new-password');
    var name = h('input', { id: 'displayName', maxlength: '80', autocomplete: 'name' });
    var agree = h('input', { id: 'agree', type: 'checkbox' });
    var tsBox = h('div', { class: 'ts-box', hidden: true });
    var submit = btn(t.submit, 'primary wide', null, 'submit');
    var gate = h('p', { class: 'help center', text: 'Selesaikan verifikasi keamanan untuk melanjutkan.', hidden: !TS_KEY });
    submit.disabled = !!TS_KEY;
    function onToken(token) {
      captcha = token === 'skip' ? '' : token;
      var ready = !TS_KEY || !!captcha;
      if (!sending) submit.disabled = !ready;
      gate.hidden = ready;
    }
    function security(body) {
      if (captcha) body.gotrue_meta_security = { captcha_token: captcha };
      return body;
    }
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var em = email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return flash(formBox, 'Masukkan email yang valid.', 'error');
      if (mode === 'signup' && name.value.trim().length < 3) return flash(formBox, 'Isi nama lengkap guru.', 'error');
      if (mode !== 'recover' && pass.input.value.length < 10) return flash(formBox, 'Kata sandi minimal 10 karakter.', 'error');
      if (mode === 'signup' && pass.input.value !== pass2.input.value) return flash(formBox, 'Ulangi kata sandi dengan isi yang sama.', 'error');
      if (mode === 'signup' && !agree.checked) return flash(formBox, 'Setujui ketentuan penggunaan untuk mendaftar.', 'error');
      if (TS_KEY && !captcha) return flash(formBox, 'Selesaikan verifikasi keamanan terlebih dahulu.', 'error');
      flash(formBox, '');
      sending = true;
      busy(submit, true);
      var p;
      if (mode === 'login') p = request('/auth/v1/token?grant_type=password', { method: 'POST', anon: true, body: security({ email: em, password: pass.input.value }) }).then(function (d) { saveAuth(d); staff(); });
      else if (mode === 'signup') p = request('/auth/v1/signup?redirect_to=' + encodeURIComponent(HOME), { method: 'POST', anon: true, body: security({ email: em, password: pass.input.value, data: { display_name: name.value.trim().slice(0, 80) } }) }).then(function (d) {
        if (d && d.access_token) { saveAuth(d); staff(); }
        else flash(formBox, 'Periksa email Anda dan buka tautan konfirmasi, lalu masuk untuk melengkapi data sekolah.', 'ok');
      });
      else p = request('/auth/v1/recover?redirect_to=' + encodeURIComponent(HOME), { method: 'POST', anon: true, body: security({ email: em }) }).then(function () {
        flash(formBox, 'Jika email terdaftar, tautan pemulihan telah dikirim.', 'ok');
      });
      p.catch(function (err) { flash(formBox, err.message, 'error'); }).then(function () {
        sending = false;
        busy(submit, false);
        if (formBox.isConnected) resetTurnstile(onToken);
      });
    } }, [
      mode === 'signup' ? field('Nama lengkap guru', name) : null,
      field('Email', email),
      mode !== 'recover' ? passField('Kata sandi', pass, mode === 'signup' ? 'Minimal 10 karakter. Jangan memakai kata sandi akun lain.' : null) : null,
      mode === 'signup' ? passField('Ulangi kata sandi', pass2) : null,
      mode === 'signup' ? h('label', { class: 'check', for: 'agree' }, [agree, h('span', {}, ['Saya menyetujui ', h('a', { href: '/terms/', target: '_blank', rel: 'noopener', text: 'ketentuan penggunaan' }), ' dan ', h('a', { href: '/privacy/', target: '_blank', rel: 'noopener', text: 'kebijakan privasi' }), '.'])]) : null,
      tsBox,
      submit,
      gate,
      mode === 'login' ? h('p', { class: 'center auth-link' }, h('a', { href: '#', text: 'Lupa kata sandi?', onclick: function (e) { e.preventDefault(); loginView('recover', mode); } })) : null
    ]);
    formBox.append(
      h('img', { class: 'auth-mark', src: '/logo-mark.svg', width: '44', height: '44', alt: '' }),
      h('h2', { class: 'auth-title', text: t.title }),
      h('p', { class: 'auth-sub', text: t.sub }),
      form
    );
    var side = h('div', { class: 'auth-side' }, [
      h('img', { class: 'auth-mark', src: '/logo-mark-dark.svg', width: '44', height: '44', alt: '' }),
      h('h2', { text: t.side }),
      h('p', { text: t.sideText }),
      h('button', { class: 'button ghost-light', type: 'button', text: t.sideBtn, onclick: function () { loginView(t.sideMode, mode); } })
    ]);
    var card = h('section', { class: 'auth' + (mode === 'signup' ? ' flip' : '') + (fromMode && fromMode !== mode ? ' swap' : ''), 'aria-label': t.title }, [formBox, side]);
    render(t.title, [card, h('p', { class: 'help center auth-foot', text: 'Orang tua tidak perlu akun. Pindai QR yang dipasang sekolah untuk mengambil tiket.' })], true);
    mountTurnstile(tsBox, onToken);
    if (fromMode) { var first = card.querySelector('input'); if (first) first.focus({ preventScroll: true }); }
  }

  function passwordResetView() {
    var panel = h('section', { class: 'panel' });
    var pass = h('input', { id: 'newPassword', type: 'password', autocomplete: 'new-password', minlength: '10', maxlength: '72' });
    var submit = btn('Simpan kata sandi baru', 'primary wide', null, 'submit');
    panel.append(h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      if (pass.value.length < 10) return flash(panel, 'Kata sandi minimal 10 karakter.', 'error');
      busy(submit, true);
      fresh().then(function () { return request('/auth/v1/user', { method: 'PUT', body: { password: pass.value } }); })
        .then(function () { flash(panel, 'Kata sandi diperbarui.', 'ok'); setTimeout(staff, 900); })
        .catch(function (err) { flash(panel, err.message, 'error'); }).then(function () { busy(submit, false); });
    } }, [field('Kata sandi baru', pass), submit]));
    render('Atur ulang kata sandi', [panel]);
  }

  function registrationView(p) {
    var panel = h('section', { class: 'panel' });
    var name = h('input', { id: 'regName', maxlength: '80', value: p.display_name || '', autocomplete: 'name' });
    var school = h('input', { id: 'regSchool', maxlength: '120' });
    var code = h('input', { id: 'regCode', maxlength: '20', placeholder: 'NPSN atau kode sekolah' });
    var contact = h('input', { id: 'regContact', maxlength: '40', inputmode: 'tel', placeholder: 'Opsional' });
    var info = h('input', { id: 'regNote', maxlength: '300', placeholder: 'Contoh: wali kelas VI A' });
    var submit = btn('Kirim pendaftaran', 'primary wide', null, 'submit');
    panel.append(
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
        panel.append(h('p', { text: 'Masukkan kode dari aplikasi autentikator untuk membuka panel admin.' }), h('form', { novalidate: true, onsubmit: verify }, [field('Kode 6 digit', codeInput), submit]));
        setStatus('');
        return;
      }
      var stale = (u.factors || []).filter(function (f) { return f.factor_type === 'totp' && f.status !== 'verified'; });
      return Promise.all(stale.map(function (f) { return request('/auth/v1/factors/' + encodeURIComponent(f.id), { method: 'DELETE' }); })).then(function () {
        return request('/auth/v1/factors', { method: 'POST', body: { factor_type: 'totp', friendly_name: 'SADIRA Admin ' + Date.now() } }).then(function (f) {
          factorId = f.id;
          var img = /^data:image\/svg\+xml/.test(f.totp.qr_code) ? h('img', { src: f.totp.qr_code, alt: 'Kode QR pendaftaran aplikasi autentikator', width: '200', height: '200' }) : null;
          panel.append(
            h('p', { text: 'Admin Pusat wajib memakai MFA. Pindai QR berikut dengan aplikasi autentikator, lalu masukkan kodenya.' }),
            h('div', { class: 'qr-panel' }, [img, h('p', { class: 'help mono', text: 'Kunci manual: ' + f.totp.secret })]),
            h('form', { novalidate: true, onsubmit: verify }, [field('Kode 6 digit', codeInput), submit])
          );
          setStatus('');
        });
      });
    }).catch(function (e) { flash(panel, e.message, 'error'); setStatus(''); });
  }

  function rupiah(n) {
    return 'Rp' + Number(n || 0).toLocaleString('id-ID');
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

  function copyValue(label, value, box) {
    return btn('Salin ' + label, 'secondary small', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(value).then(function () { flash(box, label.charAt(0).toUpperCase() + label.slice(1) + ' tersalin.', 'ok'); }, function () { flash(box, 'Salin manual: ' + value); });
      else flash(box, 'Salin manual: ' + value);
    });
  }

  function payRow(label, value, copyLabel, box, strong) {
    return h('div', { class: 'pay-row' }, [
      h('div', {}, [h('span', { class: 'help', text: label }), h(strong ? 'b' : 'span', { class: 'mono pay-val', text: value })]),
      copyLabel ? copyValue(copyLabel, value.replace(/[^0-9A-Z-]/g, ''), box) : null
    ]);
  }

  function orderItem(o, done) {
    var box = h('div', { class: 'item stack order' });
    var open = o.status === 'pending' || o.status === 'submitted';
    box.append(
      h('div', { class: 'order-head' }, [
        h('strong', { text: o.reference + ' · ' + o.quantity + ' penggunaan' }),
        badge(o.status, ORDER_LABEL)
      ]),
      h('p', { class: 'help', text: o.school_name + ' · dibuat ' + fmtTime(o.created_at) + (o.status === 'pending' ? ' · bayar sebelum ' + fmtTime(o.expires_at) : '') })
    );
    if (open) {
      box.append(h('div', { class: 'pay-box' }, [
        payRow('Bank', BANK.name, null, box),
        payRow('Atas nama', BANK.holder, null, box),
        payRow('Nomor rekening', BANK.account, 'nomor rekening', box, true),
        payRow('Nominal tepat (termasuk kode unik ' + o.unique_code + ')', rupiah(o.total_amount), 'nominal', box, true),
        payRow('Berita transfer', o.reference, 'berita', box, true)
      ]));
    }
    if (o.status === 'pending') {
      var sender = h('input', { id: 'snd' + o.order_id, maxlength: '80', autocomplete: 'name', placeholder: 'Nama di rekening pengirim' });
      var when = h('input', { id: 'tgl' + o.order_id, type: 'date', value: new Date().toLocaleDateString('sv-SE') });
      var send = btn('Saya sudah transfer', 'primary', null, 'submit');
      box.append(
        h('p', { class: 'help', text: 'Transfer dengan nominal persis seperti di atas agar pembayaran dapat dicocokkan otomatis dengan mutasi rekening.' }),
        h('form', { novalidate: true, onsubmit: function (e) {
          e.preventDefault();
          if (sender.value.trim().length < 2) return flash(box, 'Isi nama pemilik rekening pengirim.', 'error');
          busy(send, true);
          rpc('teacher_payment_submit', { p_order_id: o.order_id, p_sender_name: sender.value, p_transfer_date: when.value })
            .then(function () { done('Konfirmasi transfer ' + o.reference + ' terkirim. Admin akan memverifikasi.'); })
            .catch(function (err) { flash(box, err.message, 'error'); busy(send, false); });
        } }, [h('div', { class: 'grid-2' }, [field('Nama pengirim', sender), field('Tanggal transfer', when)]), h('div', { class: 'actions' }, [send, btn('Batalkan tagihan', 'danger', function () {
          if (!confirm('Batalkan tagihan ' + o.reference + '? Jangan batalkan bila sudah transfer.')) return;
          rpc('teacher_payment_cancel', { p_order_id: o.order_id }).then(function () { done('Tagihan ' + o.reference + ' dibatalkan.'); }).catch(function (err) { flash(box, err.message, 'error'); });
        })])])
      );
    } else if (o.status === 'submitted') {
      box.append(h('p', { class: 'help', text: 'Transfer dilaporkan atas nama ' + (o.sender_name || '-') + ' pada ' + (o.transfer_date || '-') + '. Kuota bertambah setelah admin mencocokkan mutasi.' }));
    } else if (o.status === 'rejected' && o.review_note) {
      box.append(note('Alasan: ' + o.review_note, 'warn'));
    } else if (o.status === 'paid') {
      box.append(h('p', { class: 'help', text: rupiah(o.total_amount) + ' diterima ' + fmtTime(o.verified_at) + '.' }));
    }
    return box;
  }

  function billingPanel(b, done) {
    var panel = h('section', { class: 'panel', id: 'billing' });
    var price = b.unit_price || 50000;
    panel.append(
      h('h2', { text: 'Kuota dan pembayaran' }),
      h('p', { class: 'help', text: 'Harga ' + rupiah(price) + ' per penggunaan. Satu penggunaan = satu sesi antrean pengambilan rapor untuk satu kelas. Kuota berkurang saat sesi dibuat, bukan saat tiket diambil.' }),
      h('details', { class: 'sub' }, [
        h('summary', { text: 'Aturan kuota dan tagihan' }),
        h('p', { class: 'help', text: 'Kuota milik sekolah, bukan milik guru. Semua guru yang ditugaskan di sekolah yang sama memakai saldo yang sama, dan siapa pun dari mereka boleh membeli kuota.' }),
        h('p', { class: 'help', text: 'Setiap kali guru menekan Buat sesi dan QR, saldo sekolah berkurang 1, berapa pun jumlah tiket yang diambil orang tua. Jumlah tiket dibatasi terpisah oleh Batas tiket di form sesi.' }),
        h('p', { class: 'help', text: 'Satu tagihan berisi 1–20 penggunaan. Satu sekolah boleh punya paling banyak 3 tagihan yang belum selesai, dan satu guru dapat membuat paling banyak 10 tagihan per jam.' }),
        h('p', { class: 'help', text: 'Tagihan yang belum ditransfer kedaluwarsa setelah 72 jam. Transfer harus tepat sesuai nominal beserta kode unik, dan kuota baru bertambah setelah Admin Pusat mencocokkan mutasi.' })
      ])
    );
    if (b.schools.length) {
      panel.append(h('div', { class: 'facts' + (b.schools.length === 1 ? ' one' : b.schools.length === 2 ? ' two' : '') }, b.schools.map(function (s) {
        return h('div', {}, [h('b', { text: String(s.balance) }), h('span', { text: 'Sisa kuota · ' + s.name })]);
      })));
    }
    if (b.schools.length) {
      var schoolSel = h('select', { id: 'paySchool' }, b.schools.map(function (s) { return h('option', { value: s.school_id, text: s.name }); }));
      var qty = h('input', { id: 'payQty', type: 'number', min: '1', max: '20', value: '1', inputmode: 'numeric' });
      var total = h('p', { class: 'help', 'aria-live': 'polite' });
      var buy = btn('Buat tagihan transfer', 'primary', null, 'submit');
      function preview() {
        var n = Math.floor(Number(qty.value));
        total.textContent = n >= 1 && n <= 20 ? 'Total ' + rupiah(n * price) + ' ditambah kode unik Rp1–Rp999 untuk memudahkan verifikasi.' : 'Isi jumlah 1–20.';
      }
      qty.addEventListener('input', preview);
      preview();
      var buyForm = h('details', { class: 'sub' }, [h('summary', { text: 'Beli kuota lewat transfer bank' }), h('form', { novalidate: true, onsubmit: function (e) {
        e.preventDefault();
        var n = Math.floor(Number(qty.value));
        if (!(n >= 1 && n <= 20)) return flash(panel, 'Jumlah penggunaan harus 1–20.', 'error');
        busy(buy, true);
        rpc('teacher_payment_create', { p_school_id: schoolSel.value, p_quantity: n, p_idempotency_key: formKey('pay') })
          .then(function (o) { dropKey('pay'); done('Tagihan ' + o.reference + ' dibuat. Transfer ' + rupiah(o.total_amount) + ' sesuai petunjuk.'); })
          .catch(function (err) { flash(panel, err.message, 'error'); busy(buy, false); });
      } }, [b.schools.length > 1 ? field('Sekolah', schoolSel) : null, field('Jumlah penggunaan', qty), total, buy])]);
      panel.append(buyForm);
    }
    var orders = b.orders || [];
    if (orders.length) {
      panel.append(h('h3', { text: 'Tagihan' }));
      orders.forEach(function (o) { panel.append(orderItem(o, done)); });
    }
    return panel;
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
      panel.append(h('h2', { text: 'Buat sesi antrean' }));
      var quota = h('p', { class: 'help', 'aria-live': 'polite' });
      function showQuota() {
        var opt = classSel.options[classSel.selectedIndex];
        var n = opt ? Number(left[opt.getAttribute('data-school')] || 0) : 0;
        quota.textContent = n > 0 ? 'Sisa kuota sekolah: ' + n + ' penggunaan. Membuat sesi memakai 1 penggunaan.' : 'Kuota sekolah habis. Beli kuota di bagian Kuota dan pembayaran.';
        quota.className = n > 0 ? 'help' : 'help warn-text';
      }
      classSel.addEventListener('change', showQuota);
      if (message) panel.append(note(message, 'ok'));
      if (!d.classes.length) panel.append(note('Belum ada kelas yang ditugaskan. Hubungi Admin Pusat.', 'warn'));
      else {
        showQuota();
        panel.append(h('form', { novalidate: true, onsubmit: function (e) {
          e.preventDefault();
          busy(submit, true);
          rpc('teacher_session_create', { p_class_id: classSel.value, p_session_date: date.value, p_hours: Number(hours.value), p_max_tickets: Number(max.value), p_idempotency_key: formKey('session') })
            .then(function (r) { dropKey('session'); sessionDetail(r.session_id, true); })
            .catch(function (err) { flash(panel, err.message, 'error'); busy(submit, false); });
        } }, [field('Kelas', classSel), h('div', { class: 'grid-3' }, [field('Tanggal', date), field('Berlaku (jam)', hours), field('Batas tiket', max)]), quota, submit]));
      }
      var list = h('section', { class: 'panel' }, [h('div', { class: 'head' }, [h('h2', { text: 'Sesi 30 hari terakhir' }), btn('Muat ulang', 'secondary', function () { teacherView(); })])]);
      if (!d.sessions.length) list.append(h('p', { class: 'help', text: 'Belum ada sesi.' }));
      d.sessions.forEach(function (s) {
        list.append(h('div', { class: 'item' }, [
          h('div', {}, [h('strong', { text: s.class_name + ' · ' + fmtDay(s.session_date) }), h('p', { class: 'help' }, [badge(s.status, SESSION_LABEL), ' ' + s.issued + ' terbit · ' + s.waiting + ' menunggu'])]),
          btn('Kelola', 'secondary', function () { sessionDetail(s.session_id); })
        ]));
      });
      render('Panel guru', [panel, billingPanel(bill, teacherView), list]);
    }).catch(function (e) { render('Panel guru', [note(e.message, 'error')]); });
  }

  function sessionDetail(id, showQr, message) {
    setStatus('Memuat sesi…', true);
    rpc('teacher_session_detail', { p_session_id: id }).then(function (s) {
      var panel = h('section', { class: 'panel' });
      var link = s.code ? HOME + '#s=' + encodeURIComponent(s.session_id) + '&k=' + encodeURIComponent(s.code) : '';
      var waiting = s.tickets.filter(function (t) { return t.status === 'waiting'; }).length;
      var cur = s.tickets.filter(function (t) { return t.status === 'called' || t.status === 'serving'; })[0];
      var canvas = h('canvas', { width: '320', height: '320', 'aria-label': 'Kode QR pendaftaran sesi' });
      var qrBox = h('div', { class: 'qr-panel', hidden: !showQr }, [h('div', { class: 'qr-frame' }, canvas), h('p', { class: 'help', text: 'Pasang QR di lokasi. QR tidak berlaku setelah sesi ditutup atau kedaluwarsa.' }), btn('Salin tautan sesi', 'secondary', function () { copy(link, panel); })]);
      function act(fn, args, okText) {
        rpc(fn, args).then(function () { sessionDetail(id, !qrBox.hidden, okText); }).catch(function (err) { flash(panel, err.message, 'error'); });
      }
      var live = s.status === 'open' || s.status === 'paused';
      panel.append(
        btn('← Panel guru', 'secondary', function () { teacherView(); }),
        h('h2', { text: s.class_name + ' · ' + fmtDay(s.session_date) }),
        h('p', {}, [badge(s.status, SESSION_LABEL), h('span', { class: 'help inline', text: ' ' + s.school_name + ' · sampai ' + fmtTime(s.expires_at) + ' · batas tiket ' + s.max_tickets })]),
        h('div', { class: 'facts' }, [
          h('div', {}, [h('b', { text: String(waiting) }), h('span', { text: 'Menunggu' })]),
          h('div', {}, [h('b', { text: cur ? String(cur.queue_number) : '-' }), h('span', { text: 'Dipanggil' })]),
          h('div', {}, [h('b', { text: String(s.issued) }), h('span', { text: 'Terbit' })])
        ]),
        h('div', { class: 'actions' }, [btn('Panggil berikutnya', 'primary', function () { act('teacher_call_next', { p_session_id: id }, 'Tiket berikutnya dipanggil.'); })]),
        h('div', { class: 'actions' }, [
          link ? btn(showQr ? 'Sembunyikan QR sesi' : 'Tampilkan QR sesi', 'secondary', function (e) {
            qrBox.hidden = !qrBox.hidden;
            e.target.textContent = qrBox.hidden ? 'Tampilkan QR sesi' : 'Sembunyikan QR sesi';
            if (!qrBox.hidden) drawQr(canvas, link).catch(function (err) { flash(panel, err.message, 'error'); });
          }) : null,
          live ? btn(s.status === 'paused' ? 'Buka lagi pendaftaran' : 'Jeda pendaftaran', 'secondary', function () { act('teacher_session_set_status', { p_session_id: id, p_status: s.status === 'paused' ? 'open' : 'paused' }, 'Status sesi diperbarui.'); }) : null,
          s.status !== 'closed' ? btn('Tutup sesi', 'danger', function () {
            if (confirm('Tutup sesi ini? Pendaftaran baru ditolak dan QR tidak berlaku lagi. Tiket yang ada tetap dapat dilayani.')) act('close_session', { p_session_id: id }, 'Sesi ditutup.');
          }) : null
        ]),
        link ? qrBox : null
      );
      if (showQr && link) drawQr(canvas, link).catch(function (err) { flash(panel, err.message, 'error'); });
      var list = h('section', { class: 'panel' }, [h('div', { class: 'head' }, [h('h2', { text: 'Antrean berjalan' }), btn('Muat ulang', 'secondary', function () { sessionDetail(id, !qrBox.hidden); })])]);
      if (!s.tickets.length) list.append(h('p', { class: 'help', text: 'Belum ada tiket.' }));
      s.tickets.forEach(function (t) {
        list.append(h('div', { class: 'item' }, [
          h('div', {}, [h('strong', { text: 'Nomor ' + t.queue_number + (t.label ? ' · ' + t.label : '') }), h('p', { class: 'help' }, [badge(t.status, TICKET_LABEL), ' ' + fmtTime(t.updated_at)])]),
          h('div', { class: 'item-actions' }, (ACTIONS[t.status] || []).map(function (a) {
            return btn(a[1], a[2] + ' small', function () {
              if (a[0] === 'cancelled' && !confirm('Batalkan tiket nomor ' + t.queue_number + '? Nomor tidak dipakai ulang.')) return;
              act('teacher_update_ticket', { p_ticket_id: t.ticket_id, p_status: a[0] }, 'Nomor ' + t.queue_number + ': ' + TICKET_LABEL[a[0]] + '.');
            });
          }))
        ]));
      });
      if (message) panel.append(note(message, 'ok'));
      render('Kelola sesi', [panel, list]);
    }).catch(function (e) { render('Kelola sesi', [note(e.message, 'error'), btn('← Panel guru', 'secondary', function () { teacherView(); })]); });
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
      if (!d.registrations.length) reg.append(h('p', { class: 'help', text: 'Tidak ada pendaftaran baru.' }));
      d.registrations.forEach(function (r, i) {
        var box = h('div', { class: 'item stack' });
        var sel = h('select', { id: 'regSchool' + i }, [h('option', { value: '', text: 'Pilih sekolah' })].concat(d.schools.filter(function (s) { return s.status === 'active'; }).map(function (s) { return h('option', { value: s.school_id, text: s.name + ' (' + s.school_code + ')' }); })));
        var checks = h('div');
        var memo = h('input', { id: 'regMemo' + i, maxlength: '300', placeholder: 'Catatan internal (opsional)' });
        sel.addEventListener('change', function () { checks.replaceChildren(classChecks(sel.value, [], 'reg' + i)); });
        var q = r.requested || {};
        box.append(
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
        reg.append(box);
      });

      var schoolName = h('input', { id: 'newSchoolName', maxlength: '120' });
      var schoolCode = h('input', { id: 'newSchoolCode', maxlength: '20', placeholder: 'Huruf besar, angka, tanda -' });
      var schools = h('details', { class: 'panel' }, [h('summary', { text: 'Sekolah (' + d.schools.length + ')' })]);
      d.schools.forEach(function (s) {
        var row = h('div', { class: 'item' }, [h('div', {}, [h('strong', { text: s.name }), h('p', { class: 'help', text: s.school_code + ' · ' + (s.status === 'active' ? 'Aktif' : 'Nonaktif') })])]);
        row.append(btn(s.status === 'active' ? 'Nonaktifkan' : 'Aktifkan', 'secondary small', function () { act('admin_school_save', { p_school_id: s.school_id, p_name: s.name, p_school_code: s.school_code, p_status: s.status === 'active' ? 'inactive' : 'active' }, schools, 'Sekolah diperbarui.'); }));
        schools.append(row);
      });
      schools.append(h('form', { novalidate: true, class: 'subform', onsubmit: function (e) { e.preventDefault(); act('admin_school_save', { p_school_id: null, p_name: schoolName.value, p_school_code: schoolCode.value.toUpperCase(), p_status: 'active' }, schools, 'Sekolah ditambahkan.'); } },
        [h('h3', { text: 'Tambah sekolah' }), field('Nama sekolah', schoolName), field('Kode sekolah', schoolCode), btn('Simpan sekolah', 'primary', null, 'submit')]));

      var cSchool = h('select', { id: 'newClassSchool' }, d.schools.map(function (s) { return h('option', { value: s.school_id, text: s.name }); }));
      var cName = h('input', { id: 'newClassName', maxlength: '60', placeholder: 'Contoh: VI A' });
      var cYear = h('input', { id: 'newClassYear', maxlength: '9', placeholder: '2026/2027' });
      var classes = h('details', { class: 'panel' }, [h('summary', { text: 'Kelas (' + d.classes.length + ')' })]);
      d.classes.forEach(function (c) {
        var s = schoolsById[c.school_id] || {};
        var row = h('div', { class: 'item' }, [h('div', {}, [h('strong', { text: c.class_name + ' · ' + c.academic_year }), h('p', { class: 'help', text: (s.name || '-') + ' · ' + (c.status === 'active' ? 'Aktif' : 'Diarsipkan') })])]);
        row.append(btn(c.status === 'active' ? 'Arsipkan' : 'Aktifkan', 'secondary small', function () { act('admin_class_save', { p_class_id: c.class_id, p_school_id: c.school_id, p_class_name: c.class_name, p_academic_year: c.academic_year, p_status: c.status === 'active' ? 'archived' : 'active' }, classes, 'Kelas diperbarui.'); }));
        classes.append(row);
      });
      if (d.schools.length) classes.append(h('form', { novalidate: true, class: 'subform', onsubmit: function (e) { e.preventDefault(); act('admin_class_save', { p_class_id: null, p_school_id: cSchool.value, p_class_name: cName.value, p_academic_year: cYear.value, p_status: 'active' }, classes, 'Kelas ditambahkan.'); } },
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
        if (d.schools.length) { box.append(field('Sekolah', sel), checks); drawChecks(); }
        box.append(h('div', { class: 'actions' }, [
          t.account_status === 'active'
            ? btn('Tangguhkan akun', 'danger', function () { if (confirm('Tangguhkan akun ' + t.display_name + '?')) act('admin_set_account_status', { p_user_id: t.user_id, p_status: 'suspended' }, box, 'Akun ditangguhkan.'); })
            : btn('Aktifkan akun', 'secondary', function () { act('admin_set_account_status', { p_user_id: t.user_id, p_status: 'active' }, box, 'Akun diaktifkan.'); })
        ]));
        teachers.append(box);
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
    if (p.access_token) {
      saveAuth({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: p.expires_in, expires_at: p.expires_at });
      history.replaceState(null, '', location.pathname);
      return p.type === 'recovery' ? passwordResetView() : staff();
    }
    if (p.error_description) {
      history.replaceState(null, '', location.pathname);
      render('Tautan tidak berlaku', [note(p.error_description.slice(0, 200), 'error'), btn('Kembali', 'primary', function () { loginView('login'); })]);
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
    loginView('login');
  });

  if (!configured()) { notConfigured(); return; }
  var saved = store('session', AUTH_STORE);
  if (saved && saved.access_token && saved.refresh_token) { auth = saved; signOutBtn.hidden = false; }
  window.addEventListener('hashchange', route);
  route();
}());
