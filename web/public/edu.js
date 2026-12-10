
// Empat pilar: kartu geser bergaya coverflow (kartu tetangga miring 3D), berputar tanpa ujung (loop), tab dan titik penanda tersinkron.
(function () {
  var d = document, fl = d.querySelector('.pflow'); if (!fl) return;
  var track = fl.querySelector('.ptrack'), orig = [].slice.call(fl.querySelectorAll('.pcard')), tabs = [].slice.call(d.querySelectorAll('.ptab')), dots = d.querySelector('.pdots'), n = orig.length, cur = 0;
  if (!n || !track) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var loop = n > 1;
  // Gandakan kartu: [salinan] [asli] [salinan]. Pengguna selalu berada di set tengah; saat berhenti di set tepi, posisi dilompatkan senyap ke set tengah.
  if (loop) {
    var before = d.createDocumentFragment(), after = d.createDocumentFragment();
    function clone(c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.setAttribute('inert', ''); k.removeAttribute('id'); return k; }
    orig.forEach(function (c) { before.appendChild(clone(c)); after.appendChild(clone(c)); });
    var firstReal = orig[0], lastReal = orig[n - 1];
    track.insertBefore(before, firstReal);
    lastReal.parentNode.insertBefore(after, lastReal.nextSibling);
  }
  var cards = [].slice.call(track.querySelectorAll('.pcard'));
  var dotEls = orig.map(function (c, i) {
    var b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Kartu ' + (i + 1));
    b.addEventListener('click', function () { go(i); }); if (dots) dots.appendChild(b); return b;
  });
  function mod(i) { return ((i % n) + n) % n; }
  function pos(k) { var c = cards[k]; return c.offsetLeft + c.offsetWidth / 2 - fl.clientWidth / 2; }
  function idx() { var mid = fl.scrollLeft + fl.clientWidth / 2, best = 0, bd = 1e9; cards.forEach(function (c, k) { var dd = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (dd < bd) { bd = dd; best = k; } }); return best; }
  function goRaw(k, smooth) { fl.scrollTo({ left: pos(k), behavior: smooth && !reduce ? 'smooth' : 'auto' }); }
  // go(i): ke kartu i (0..n-1) lewat salinan terdekat, sehingga dari kartu terakhir ke pertama terasa maju terus.
  function go(i) {
    if (!loop) { goRaw(Math.max(0, Math.min(n - 1, i)), true); return; }
    var here = idx(), target = mod(i), bestK = n + target, bd = 1e9;
    for (var s = 0; s < 3; s++) { var k = s * n + target, dd = Math.abs(k - here); if (dd < bd) { bd = dd; bestK = k; } }
    goRaw(bestK, true);
  }
  function step(dir) { goRaw(Math.max(0, Math.min(cards.length - 1, idx() + dir)), true); }
  // Lompat senyap ke set tengah setelah gulir berhenti.
  function recenter() {
    if (!loop) return;
    var k = idx();
    if (k < n || k >= 2 * n) {
      var snap = fl.style.scrollSnapType; fl.style.scrollSnapType = 'none';
      goRaw(n + mod(k), false);
      fl.getBoundingClientRect();
      fl.style.scrollSnapType = snap;
      paint();
    }
  }
  var idle = 0;
  function settle() { clearTimeout(idle); idle = setTimeout(recenter, 140); }
  function paint() {
    var mid = fl.scrollLeft + fl.clientWidth / 2, best = 0, bd = 1e9;
    cards.forEach(function (c, k) {
      var w = c.offsetWidth + 16, dx = (c.offsetLeft + c.offsetWidth / 2 - mid) / w, ad = Math.abs(dx);
      if (ad < bd) { bd = ad; best = k; }
      if (!reduce) { var q = Math.max(-1.6, Math.min(1.6, dx)); c.style.transform = 'rotateY(' + (q * 34).toFixed(1) + 'deg) scale(' + (1 - Math.min(Math.abs(q), 1.2) * 0.1).toFixed(3) + ')'; }
    });
    var now = loop ? mod(best) : best;
    if (now !== cur || !paint.done) {
      cur = now; paint.done = 1;
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
      dotEls.forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      var t = tabs[cur]; if (t && t.parentNode && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollTo({ left: t.offsetLeft - t.parentNode.clientWidth / 2 + t.offsetWidth / 2, behavior: 'smooth' });
    }
  }
  var raf = 0;
  fl.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); settle(); }, { passive: true });
  if ('onscrollend' in window) fl.addEventListener('scrollend', function () { clearTimeout(idle); recenter(); });
  fl.addEventListener('touchend', settle, { passive: true });
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
  fl.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
  window.addEventListener('resize', function () { goRaw(loop ? n + cur : cur, false); paint(); });
  goRaw(loop ? n : 0, false); paint();
})();

// Hero slider: geser (scroll-snap), tombol, penghitung, putar otomatis. Tanpa JS, slide tetap bisa digeser dan tautannya berfungsi.
(function () {
  var d = document, hero = d.querySelector('.hero'); if (!hero) return;
  var track = hero.querySelector('.hero-track'); if (!track) return;
  var slides = [].slice.call(track.children), n = slides.length; if (n < 2) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = 6500, cur = 0, playing = !reduce, timer = 0, hover = false, ui = d.createElement('div');
  var ic = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var PAUSE = ic('<path d="M9 5v14M15 5v14"/>'), PLAY = ic('<path d="M7 5l12 7-12 7z"/>');
  var segs = ''; for (var i = 0; i < n; i++) segs += '<i><b></b></i>';
  ui.className = 'hero-ui'; hero.style.setProperty('--dur', DUR + 'ms');
  ui.innerHTML = '<div class="hero-segs" aria-hidden="true">' + segs + '</div><span class="hero-count" aria-live="off"></span><div class="hero-btns"><button type="button" data-a="pp" aria-label="Jeda putar otomatis">' + PAUSE + '</button><button type="button" data-a="prev" aria-label="Slide sebelumnya">' + ic('<path d="M15 5l-7 7 7 7"/>') + '</button><button type="button" data-a="next" aria-label="Slide berikutnya">' + ic('<path d="M9 5l7 7-7 7"/>') + '</button></div>';
  hero.appendChild(ui);
  var segEls = [].slice.call(ui.querySelectorAll('.hero-segs i')), count = ui.querySelector('.hero-count'), pp = ui.querySelector('[data-a=pp]');
  var pad = function (x) { return (x < 9 ? '0' : '') + (x + 1); };
  function width() { return track.clientWidth || 1; }
  function active() { return !d.hidden && !hover && window.scrollY < hero.offsetHeight * 0.6; }
  function schedule() {
    clearTimeout(timer); if (!playing) return;
    timer = setTimeout(function () { if (active()) go(cur + 1); else schedule(); }, DUR);
  }
  function paint() {
    count.innerHTML = pad(cur) + '<small>/' + String(n).padStart(2, '0') + '</small>';
    segEls.forEach(function (e, k) { e.classList.remove('on', 'done'); if (k < cur) e.classList.add('done'); });
    void ui.offsetWidth; segEls[cur].classList.add('on');
    if (slides[cur].classList.contains('hslide-post')) hero.setAttribute('data-dark', ''); else hero.removeAttribute('data-dark');
    hero.classList.toggle('is-paused', !playing);
    pp.innerHTML = playing ? PAUSE : PLAY; pp.setAttribute('aria-label', playing ? 'Jeda putar otomatis' : 'Lanjutkan putar otomatis');
  }
  function go(k) { k = (k + n) % n; track.scrollTo({ left: k * width(), behavior: reduce ? 'auto' : 'smooth' }); }
  var raf = 0;
  track.addEventListener('scroll', function () {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var k = Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / width())));
      if (k !== cur) { cur = k; paint(); schedule(); }
    });
  }, { passive: true });
  ui.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var a = b.getAttribute('data-a');
    if (a === 'pp') { playing = !playing; paint(); schedule(); } else go(cur + (a === 'next' ? 1 : -1));
  });
  hero.addEventListener('mouseenter', function () { hover = true; }); hero.addEventListener('mouseleave', function () { hover = false; });
  window.addEventListener('resize', function () { track.scrollLeft = cur * width(); });
  paint(); schedule();
})();

// Analitik produk agregat tanpa PII: hanya nama peristiwa dari daftar tetap + slug aplikasi/panduan. Tidak ada isi dokumen/prompt.
(function () {
  function send(name, ref) { try { var b = new Blob([JSON.stringify({ name: name, ref: ref || '' })], { type: 'application/json' }); navigator.sendBeacon('/api/public/event', b); } catch (e) { /* abaikan */ } }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) send(a.getAttribute('data-ev'), a.getAttribute('data-ref')); });
  var v = document.querySelector('[data-ev-view]'); if (v) send(v.getAttribute('data-ev-view'), v.getAttribute('data-ref'));
})();

// Efek gulir progresif (tanpa pustaka): bilah progres, header menyusut, pil navigasi menyembunyi selama gulir dan muncul lagi saat berhenti, dan elemen muncul bertahap.
// Semua efek dimatikan bila pengguna memilih "kurangi gerakan"; tanpa JS halaman tetap tampil utuh.
(function () {
  var d = document, root = d.documentElement, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var bar = d.createElement('div'); bar.className = 'sp'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
  var hd = d.querySelector('.hd'), pill = d.querySelector('.pill'), lastY = window.scrollY, ticking = false, pillT = 0;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, max = root.scrollHeight - window.innerHeight, dy = y - lastY;
    bar.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    if (hd) hd.classList.toggle('is-stuck', y > 8);
    if (pill && Math.abs(dy) > 1) { pill.classList.add('is-away'); clearTimeout(pillT); pillT = setTimeout(function () { pill.classList.remove('is-away'); }, 220); } // sembunyi saat digulir, muncul lagi setelah berhenti
    lastY = y;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (!('IntersectionObserver' in window)) return;
  var sel = '.hero-in > *, .tile, .post, .card, .split > *, .sec .h2, .sec-title, .appbox, .ft-top > *, .ft-mark, .cta, .empty';
  var els = [].slice.call(d.querySelectorAll(sel)).filter(function (e) { return !e.closest('.prose') && !e.closest('.rv') && !e.closest('.hero') && !e.closest('.stack'); });
  root.classList.add('rv-on');
  var io = new IntersectionObserver(function (items) {
    items.forEach(function (it) {
      if (!it.isIntersecting) return;
      var e = it.target; io.unobserve(e); e.classList.add('in');
      setTimeout(function () { e.classList.remove('rv', 'in'); e.style.removeProperty('--d'); }, 1200); // kembalikan ke gaya normal (hover, dsb.)
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  var seen = new Map();
  els.forEach(function (e) {
    var p = e.parentElement, n = seen.get(p) || 0; seen.set(p, n + 1);
    e.classList.add('rv'); e.style.setProperty('--d', Math.min(n, 5) * 70 + 'ms'); io.observe(e);
  });
})();

// Prinsip kami: kartu menumpuk (sticky); kartu yang tertutup mengecil dan meredup. Hanya di layar <= 900px.
(function () {
  var d = document, st = d.querySelector('.stack'); if (!st) return;
  var cards = [].slice.call(st.children), mq = window.matchMedia('(max-width: 900px)');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0;
  function clear() { cards.forEach(function (c) { c.style.transform = ''; c.style.filter = ''; }); }
  function update() {
    raf = 0;
    if (!mq.matches || reduce) { clear(); return; }
    var prog = cards.map(function (c, i) {
      var nx = cards[i + 1]; if (!nx) return 0;
      var top = parseFloat(getComputedStyle(c).top) || 0, nTop = parseFloat(getComputedStyle(nx).top) || 0;
      var far = c.offsetHeight + 19, near = nTop - top, dd = nx.getBoundingClientRect().top - top;
      return Math.max(0, Math.min(1, (far - dd) / Math.max(1, far - near)));
    });
    cards.forEach(function (c, i) {
      var s = 0; for (var j = i; j < cards.length; j++) s += prog[j];
      c.style.transform = s ? 'scale(' + (1 - 0.045 * s).toFixed(4) + ')' : '';
      c.style.filter = s ? 'brightness(' + (1 - 0.1 * s).toFixed(3) + ')' : '';
    });
  }
  function req() { if (!raf) raf = requestAnimationFrame(update); }
  window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req);
  if (mq.addEventListener) mq.addEventListener('change', req);
  update();
})();
