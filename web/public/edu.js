
// Empat pilar: kartu geser bergaya coverflow (kartu tetangga miring 3D), tab dan titik penanda tersinkron.
(function () {
  var d = document, fl = d.querySelector('.pflow'); if (!fl) return;
  var cards = [].slice.call(fl.querySelectorAll('.pcard')), tabs = [].slice.call(d.querySelectorAll('.ptab')), dots = d.querySelector('.pdots'), n = cards.length, cur = 0;
  if (!n) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dotEls = cards.map(function (c, i) {
    var b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Kartu ' + (i + 1));
    b.addEventListener('click', function () { go(i); }); if (dots) dots.appendChild(b); return b;
  });
  function pos(i) { var c = cards[i]; return c.offsetLeft + c.offsetWidth / 2 - fl.clientWidth / 2; }
  function go(i) { fl.scrollTo({ left: pos(Math.max(0, Math.min(n - 1, i))), behavior: reduce ? 'auto' : 'smooth' }); }
  function paint() {
    var mid = fl.scrollLeft + fl.clientWidth / 2, best = 0, bd = 1e9;
    cards.forEach(function (c, i) {
      var w = c.offsetWidth + 16, dx = (c.offsetLeft + c.offsetWidth / 2 - mid) / w, ad = Math.abs(dx);
      if (ad < bd) { bd = ad; best = i; }
      if (!reduce) { var k = Math.max(-1.6, Math.min(1.6, dx)); c.style.transform = 'rotateY(' + (k * 34).toFixed(1) + 'deg) scale(' + (1 - Math.min(Math.abs(k), 1.2) * 0.1).toFixed(3) + ')'; }
    });
    if (best !== cur || !paint.done) {
      cur = best; paint.done = 1;
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
      dotEls.forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      var t = tabs[cur]; if (t && t.parentNode && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollTo({ left: t.offsetLeft - t.parentNode.clientWidth / 2 + t.offsetWidth / 2, behavior: 'smooth' });
    }
  }
  var raf = 0;
  fl.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
  fl.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
  window.addEventListener('resize', function () { fl.scrollLeft = pos(cur); paint(); });
  fl.scrollLeft = pos(0); paint();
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
  var els = [].slice.call(d.querySelectorAll(sel)).filter(function (e) { return !e.closest('.prose') && !e.closest('.rv') && !e.closest('.hero'); });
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
