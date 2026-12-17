// Rutusdev Edu — pemuat iklan. Dimuat HANYA pada halaman yang punya slot iklan berskrip (Worker menambahkan <script src="/ads.js">).
// Aturan: tidak ada skrip pihak ketiga yang dimuat sebelum persetujuan (kecuali slot AdSense pada mode "google", yang persetujuannya
// ditangani pesan privasi Google); sinyal Global Privacy Control dianggap penolakan; slot dimuat malas saat mendekati layar;
// slot yang tidak terisi disembunyikan lagi supaya tidak meninggalkan kotak kosong. Slot sponsor (gambar+tautan) tidak butuh skrip ini.
(function () {
  var d = document, W = window, KEY = 'rd_ads_consent', TTL = 180 * 864e5;
  var slots = [].slice.call(d.querySelectorAll('.adslot[data-ad]')).filter(function (e) { return e.getAttribute('data-ad') !== 'sponsor'; });
  if (!slots.length) return;
  if (location.hostname === 'app.edu.rutusdev.com') return;
  try { for (var i = 0; i < localStorage.length; i++) if (/^sb-[a-z0-9]{20}-auth-token$/.test(localStorage.key(i) || '')) return; } catch (e) { return; }
  var gpc = navigator.globalPrivacyControl === true;
  var gated = function (e) { return e.getAttribute('data-gate') === '1'; };

  function read() { try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.a && Date.now() - v.t < TTL) return v.a; } catch (e) { /* abaikan */ } return ''; }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify({ a: a, t: Date.now() })); } catch (e) { /* abaikan */ } }
  var state = gpc ? 'denied' : read(); // '' = belum memilih

  function on(el) { el.classList.add('on'); }
  function off(el) { el.classList.remove('on'); }

  // AdSense: skrip dimuat sekali; unit didorong ke antrean adsbygoogle (aman sebelum skrip selesai dimuat).
  var gsLoaded = {};
  function watch(el) {
    var ins = el.querySelector('ins'); if (!ins) return;
    if ('MutationObserver' in W) new MutationObserver(function () { if (ins.getAttribute('data-ad-status') === 'unfilled') off(el); }).observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    setTimeout(function () { if (!el.querySelector('iframe') && ins.getAttribute('data-ad-status') !== 'filled') off(el); }, 9000);
  }
  function startAdsense(el) {
    var client = el.getAttribute('data-client'); if (!/^ca-pub-\d+$/.test(client || '')) return;
    on(el);
    if (!gsLoaded[client]) { gsLoaded[client] = 1; var s = d.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client); d.head.appendChild(s); }
    try { (W.adsbygoogle = W.adsbygoogle || []).push({}); } catch (e) { /* abaikan */ }
    watch(el);
  }

  // Jaringan lain (jalur "script"): satu per satu, agar variabel global tiap slot tidak saling menimpa. Host sudah divalidasi Worker.
  var chain = [], busy = false;
  function pump() {
    if (busy) return; var el = chain.shift(); if (!el) return; busy = true;
    var src = el.getAttribute('data-src') || '', gv = el.getAttribute('data-gvar'), gj = el.getAttribute('data-gjson'), box = el.querySelector('[data-mount]');
    var done = function () { busy = false; pump(); };
    if (!/^https:\/\//.test(src) || !box) { done(); return; }
    try { if (gv && gj) W[gv] = JSON.parse(gj); } catch (e) { done(); return; }
    on(el);
    var s = d.createElement('script'); s.async = true; s.src = src; s.onload = s.onerror = done; box.appendChild(s);
    setTimeout(function () { if (!box.querySelector('iframe,img,ins,a,video')) off(el); }, 9000);
  }

  function arm(el) {
    if (el.getAttribute('data-armed')) return; el.setAttribute('data-armed', '1');
    var go = function () { if (el.getAttribute('data-ad') === 'adsense') startAdsense(el); else { chain.push(el); pump(); } };
    if (!('IntersectionObserver' in W)) { go(); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
  }

  // Spanduk persetujuan (hanya bila ada slot yang butuh persetujuan).
  function banner() {
    if (d.querySelector('.adbar')) return;
    var b = d.createElement('div'); b.className = 'adbar'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'false'); b.setAttribute('aria-labelledby', 'adbar-t');
    var t = d.createElement('b'); t.id = 'adbar-t'; t.textContent = 'Iklan di situs ini';
    var p = d.createElement('p'); p.appendChild(d.createTextNode('Sebagian halaman menampilkan iklan dari Google dan mitra iklan. Iklan baru dimuat bila Anda setuju; pilihan bisa diubah kapan saja lewat “Preferensi iklan” di footer. Alat guru tidak menampilkan iklan. '));
    var a = d.createElement('a'); a.href = '/privacy/#iklan'; a.textContent = 'Selengkapnya'; p.appendChild(a);
    var row = d.createElement('div'); row.className = 'row';
    function btn(txt, cls, val) { var x = d.createElement('button'); x.type = 'button'; x.className = 'btn ' + cls; x.textContent = txt; x.addEventListener('click', function () { choose(val); }); return x; }
    row.appendChild(btn('Setuju', 'btn-sky', 'granted')); row.appendChild(btn('Tolak', 'btn-line', 'denied'));
    b.appendChild(t); b.appendChild(p); b.appendChild(row); d.body.appendChild(b);
  }
  function choose(v) {
    var before = state; state = v; write(v);
    var b = d.querySelector('.adbar'); if (b) b.remove();
    if (v === 'granted') slots.forEach(arm);
    else if (before === 'granted') location.reload(); // skrip yang sudah dimuat tidak bisa ditarik: muat ulang tanpa iklan
  }

  function start() {
    slots.forEach(function (el) { if (!gated(el) || state === 'granted') arm(el); });
    if (!gpc && state === '' && slots.some(gated)) banner();
    [].forEach.call(d.querySelectorAll('[data-ads-prefs]'), function (b) {
      if (gpc || !slots.some(gated)) { b.hidden = true; return; }
      b.addEventListener('click', function () { banner(); var x = d.querySelector('.adbar .btn'); if (x) x.focus(); });
    });
  }
  // Mode "otomatis" (data-gate="2"): pengunjung EEA/Inggris/Swiss → persetujuan ditangani pesan privasi Google (tanpa gerbang situs); lainnya → gerbang situs.
  if (slots.some(function (e) { return e.getAttribute('data-gate') === '2'; })) {
    var resolve = function (eea) { slots.forEach(function (e) { if (e.getAttribute('data-gate') === '2') e.setAttribute('data-gate', eea ? '0' : '1'); }); start(); };
    try { fetch('/api/public/region', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) { resolve(!!(j && j.eea)); }, function () { resolve(false); }); } catch (e) { resolve(false); }
  } else start();
})();
