// Rutusdev Edu — skrip inti (ringan). Modul berat (hero, pilar, tumpukan kartu) dimuat malas dari /js/ hanya bila elemennya ada dan mendekati layar.
(function () {
  var d = document, root = d.documentElement, W = window;
  var reduce = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IO = 'IntersectionObserver' in W;
  root.classList.add('js');

  // 1) CSS font non-blokir: dimuat dengan media=print lalu diaktifkan (tanpa JS tersedia lewat <noscript>).
  [].forEach.call(d.querySelectorAll('link[data-async]'), function (l) { l.media = 'all'; });

  // 2) Pemuat modul malas.
  function load(src) { var s = d.createElement('script'); s.src = src; s.async = true; d.head.appendChild(s); }
  function lazyMod(sel, src, margin) {
    var el = d.querySelector(sel); if (!el) return;
    if (!IO) { load(src); return; }
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); load(src); } }, { rootMargin: margin });
    io.observe(el);
  }
  lazyMod('.hero', '/js/hero.js?v=3', '0px');
  lazyMod('.pflow', '/js/pflow.js', '400px 0px');
  lazyMod('.pm', '/js/pamer.js?v=3', '400px 0px');
  lazyMod('.stack', '/js/stack.js', '400px 0px');

  // 3) Gambar malas dengan skeleton: kotak gambar bershimmer sampai gambar selesai dimuat, lalu memudar masuk.
  [].forEach.call(d.querySelectorAll('img[loading=lazy]'), function (im) {
    if (im.complete) return;
    var host = im.parentElement, show = host && host.matches('.tile-art,.post-img,figure');
    if (show) host.classList.add('skl');
    im.classList.add('lz');
    var done = function () { im.classList.add('ld'); if (show) host.classList.remove('skl'); };
    im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true });
  });

  // 4) Analitik produk agregat tanpa PII: hanya nama peristiwa dari daftar tetap + slug aplikasi/panduan.
  function send(name, ref) { try { var b = new Blob([JSON.stringify({ name: name, ref: ref || '' })], { type: 'application/json' }); navigator.sendBeacon('/api/public/event', b); } catch (e) { /* abaikan */ } }
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) send(a.getAttribute('data-ev'), a.getAttribute('data-ref')); });
  var v = d.querySelector('[data-ev-view]'); if (v) send(v.getAttribute('data-ev-view'), v.getAttribute('data-ref'));

  // 5) Prefetch halaman saat kursor singgah / jari menyentuh tautan, sehingga perpindahan terasa instan. Dilewati pada Save-Data dan jaringan 2G.
  (function () {
    var c = navigator.connection || {}; if (c.saveData || /2g/.test(c.effectiveType || '')) return;
    var done = {}, count = 0, t = 0;
    function internal(a) {
      var u; try { u = new URL(a.href, location.href); } catch (e) { return null; }
      if (u.origin !== location.origin || u.search || /^\/(admin|api|media)(\/|$)/.test(u.pathname) || /\.[a-z0-9]{2,5}$/i.test(u.pathname)) return null;
      if (u.pathname === location.pathname) return null; return u;
    }
    function pf(a) {
      var u = internal(a); if (!u || done[u.pathname] || count >= 20) return; done[u.pathname] = 1; count++;
      var l = d.createElement('link'); l.rel = 'prefetch'; l.href = u.pathname; l.as = 'document'; d.head.appendChild(l);
    }
    d.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.pointerType === 'touch') return; clearTimeout(t); t = setTimeout(function () { pf(a); }, 70); }, { passive: true });
    d.addEventListener('touchstart', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) pf(a); }, { passive: true });
  })();

  // 6) Skeleton transisi halaman: bila perpindahan lebih dari ±180 ms, tampilkan kerangka halaman (bukan layar kosong). Hilang otomatis saat halaman baru terbuka / kembali dari bfcache.
  (function () {
    var skel = null, tm = 0, kill = 0;
    function show() {
      if (skel) return;
      skel = d.createElement('div'); skel.className = 'skel-page'; skel.setAttribute('aria-hidden', 'true');
      skel.innerHTML = '<div class="wrap"><i class="sk sk-h"></i><i class="sk sk-l"></i><i class="sk sk-l s"></i><div class="sk-grid"><i class="sk sk-c"></i><i class="sk sk-c"></i><i class="sk sk-c"></i></div></div>';
      d.body.appendChild(skel); requestAnimationFrame(function () { if (skel) skel.classList.add('on'); });
      kill = setTimeout(hide, 10000);
    }
    function hide() { clearTimeout(tm); clearTimeout(kill); if (skel) { skel.remove(); skel = null; } }
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      if (/^\/(admin|api|media)(\/|$)/.test(u.pathname) || /\.[a-z0-9]{2,5}$/i.test(u.pathname)) return;
      clearTimeout(tm); tm = setTimeout(show, 180);
    });
    d.addEventListener('submit', function (e) { if (!e.defaultPrevented) { clearTimeout(tm); tm = setTimeout(show, 180); } });
    W.addEventListener('pageshow', hide);
  })();

  // 7) Efek gulir (bilah progres, header menyusut, pil menyembunyi saat gulir, elemen muncul bertahap). Dimatikan bila pengguna memilih "kurangi gerakan".
  if (reduce) return;
  var bar = d.createElement('div'); bar.className = 'sp'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
  var hd = d.querySelector('.hd'), pill = d.querySelector('.pill'), lastY = W.scrollY, ticking = false, pillT = 0, max = 0, stuck = false, away = false;
  function measure() { max = root.scrollHeight - W.innerHeight; } // di-cache: tidak membaca layout pada setiap frame gulir
  function onScroll() {
    ticking = false;
    var y = W.scrollY, dy = y - lastY;
    bar.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    var s = y > 8; if (hd && s !== stuck) { stuck = s; hd.classList.toggle('is-stuck', s); }
    if (pill && Math.abs(dy) > 1) {
      if (!away) { away = true; pill.classList.add('is-away'); }
      clearTimeout(pillT); pillT = setTimeout(function () { away = false; pill.classList.remove('is-away'); }, 220);
    }
    lastY = y;
  }
  W.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  W.addEventListener('resize', measure); W.addEventListener('load', measure);
  if ('ResizeObserver' in W) new ResizeObserver(measure).observe(d.body);
  measure(); onScroll();
  if (!IO) return;
  var sel = '.hero-in > *, .tile, .post, .card, .split > *, .sec .h2, .sec-title, .appbox, .ft-top > *, .ft-mark, .cta, .empty';
  var els = [].slice.call(d.querySelectorAll(sel)).filter(function (e) { return !e.closest('.prose') && !e.closest('.rv') && !e.closest('.hero') && !e.closest('.stack') && !e.closest('.pm-rel'); });
  root.classList.add('rv-on');
  var io = new IntersectionObserver(function (items) {
    items.forEach(function (it) {
      if (!it.isIntersecting) return;
      var e = it.target; io.unobserve(e); e.classList.add('in');
      setTimeout(function () { e.classList.remove('rv', 'in'); e.style.removeProperty('--d'); }, 1200);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  var seen = new Map();
  els.forEach(function (e) {
    var p = e.parentElement, n = seen.get(p) || 0; seen.set(p, n + 1);
    e.classList.add('rv'); e.style.setProperty('--d', Math.min(n, 5) * 70 + 'ms'); io.observe(e);
  });
})();
(function () {
  var d = document, busy = false;
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bot]');
    if (!b) return;
    e.preventDefault();
    if (window.EduBot) { window.EduBot.toggle(b); return; }
    if (busy) return; busy = true;
    var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = '/bot.css?v=3'; d.head.appendChild(l);
    var s = d.createElement('script'); s.src = '/bot.js?v=1'; s.defer = true;
    s.onload = function () { if (window.EduBot) window.EduBot.toggle(b); };
    s.onerror = function () { busy = false; var wa = b.getAttribute('data-wa'); if (wa) window.open(wa, '_blank', 'noopener'); };
    d.head.appendChild(s);
  });
})();
