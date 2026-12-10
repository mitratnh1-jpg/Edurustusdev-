// Analitik produk agregat tanpa PII: hanya nama peristiwa dari daftar tetap + slug aplikasi/panduan. Tidak ada isi dokumen/prompt.
(function () {
  function send(name, ref) { try { var b = new Blob([JSON.stringify({ name: name, ref: ref || '' })], { type: 'application/json' }); navigator.sendBeacon('/api/public/event', b); } catch (e) { /* abaikan */ } }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) send(a.getAttribute('data-ev'), a.getAttribute('data-ref')); });
  var v = document.querySelector('[data-ev-view]'); if (v) send(v.getAttribute('data-ev-view'), v.getAttribute('data-ref'));
})();

// Efek gulir progresif (tanpa pustaka): bilah progres, header menyusut, pil navigasi menyembunyi saat gulir turun, dan elemen muncul bertahap.
// Semua efek dimatikan bila pengguna memilih "kurangi gerakan"; tanpa JS halaman tetap tampil utuh.
(function () {
  var d = document, root = d.documentElement, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var bar = d.createElement('div'); bar.className = 'sp'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
  var hd = d.querySelector('.hd'), pill = d.querySelector('.pill'), lastY = window.scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, max = root.scrollHeight - window.innerHeight, dy = y - lastY;
    bar.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    if (hd) hd.classList.toggle('is-stuck', y > 8);
    if (pill && Math.abs(dy) > 6) pill.classList.toggle('is-away', dy > 0 && y > 120 && max - y > 160);
    lastY = y;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (!('IntersectionObserver' in window)) return;
  var sel = '.hero-in > *, .tile, .post, .card, .split > *, .sec .h2, .sec-title, .appbox, .ft-top > *, .ft-mark, .cta, .empty';
  var els = [].slice.call(d.querySelectorAll(sel)).filter(function (e) { return !e.closest('.prose') && !e.closest('.rv'); });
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
