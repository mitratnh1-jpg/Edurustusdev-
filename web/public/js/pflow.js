// Empat pilar: kartu geser bergaya coverflow (3D), loop tanpa ujung. Dimuat malas (hanya saat bagian ini mendekati layar).
// Optimasi: ukuran kartu di-cache (tanpa membaca layout tiap frame), transform hanya ditulis bila berubah, dan paint berhenti saat di luar layar.
(function () {
  var d = document, fl = d.querySelector('.pflow'); if (!fl) return;
  var track = fl.querySelector('.ptrack'), orig = [].slice.call(fl.querySelectorAll('.pcard')), tabs = [].slice.call(d.querySelectorAll('.ptab')), dots = d.querySelector('.pdots'), n = orig.length, cur = 0;
  if (!n || !track) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var loop = n > 1;
  if (loop) {
    var before = d.createDocumentFragment(), after = d.createDocumentFragment();
    var clone = function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.setAttribute('inert', ''); k.removeAttribute('id'); return k; };
    orig.forEach(function (c) { before.appendChild(clone(c)); after.appendChild(clone(c)); });
    var firstReal = orig[0], lastReal = orig[n - 1];
    track.insertBefore(before, firstReal);
    lastReal.parentNode.insertBefore(after, lastReal.nextSibling);
  }
  var cards = [].slice.call(track.querySelectorAll('.pcard')), centers = [], fw = 0, cw = 1, last = [], visible = true;
  var dotEls = orig.map(function (c, i) {
    var b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Kartu ' + (i + 1));
    b.addEventListener('click', function () { go(i); }); if (dots) dots.appendChild(b); return b;
  });
  function mod(i) { return ((i % n) + n) % n; }
  function measure() { fw = fl.clientWidth; centers = cards.map(function (c) { return c.offsetLeft + c.offsetWidth / 2; }); cw = (cards[0].offsetWidth || 1) + 16; }
  function pos(k) { return centers[k] - fw / 2; }
  function idx() { var mid = fl.scrollLeft + fw / 2, best = 0, bd = 1e9; for (var k = 0; k < centers.length; k++) { var dd = Math.abs(centers[k] - mid); if (dd < bd) { bd = dd; best = k; } } return best; }
  function goRaw(k, smooth) { fl.scrollTo({ left: pos(k), behavior: smooth && !reduce ? 'smooth' : 'auto' }); }
  function go(i) {
    if (!loop) { goRaw(Math.max(0, Math.min(n - 1, i)), true); return; }
    var here = idx(), target = mod(i), bestK = n + target, bd = 1e9;
    for (var s = 0; s < 3; s++) { var k = s * n + target, dd = Math.abs(k - here); if (dd < bd) { bd = dd; bestK = k; } }
    goRaw(bestK, true);
  }
  function step(dir) { goRaw(Math.max(0, Math.min(cards.length - 1, idx() + dir)), true); }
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
    var mid = fl.scrollLeft + fw / 2, best = 0, bd = 1e9;
    for (var k = 0; k < cards.length; k++) {
      var dx = (centers[k] - mid) / cw, ad = Math.abs(dx);
      if (ad < bd) { bd = ad; best = k; }
      if (reduce) continue;
      var t = '';
      if (ad < 2.2) { var q = Math.max(-1.6, Math.min(1.6, dx)); t = 'rotateY(' + (q * 34).toFixed(1) + 'deg) scale(' + (1 - Math.min(Math.abs(q), 1.2) * 0.1).toFixed(3) + ')'; }
      if (last[k] !== t) { last[k] = t; cards[k].style.transform = t; } // tulis hanya bila berubah; kartu jauh tidak disentuh
    }
    var now = loop ? mod(best) : best;
    if (now !== cur || !paint.done) {
      cur = now; paint.done = 1;
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
      dotEls.forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      var tb = tabs[cur]; if (tb && tb.parentNode && tb.parentNode.scrollWidth > tb.parentNode.clientWidth) tb.parentNode.scrollTo({ left: tb.offsetLeft - tb.parentNode.clientWidth / 2 + tb.offsetWidth / 2, behavior: 'smooth' });
    }
  }
  var raf = 0;
  fl.addEventListener('scroll', function () { if (!visible) return; if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); }); settle(); }, { passive: true });
  if ('onscrollend' in window) fl.addEventListener('scrollend', function () { clearTimeout(idle); recenter(); });
  fl.addEventListener('touchend', settle, { passive: true });
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
  fl.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
  function relayout() { measure(); goRaw(loop ? n + cur : cur, false); paint(); }
  window.addEventListener('resize', relayout);
  if ('ResizeObserver' in window) { var first = true; new ResizeObserver(function () { if (first) { first = false; return; } measure(); paint(); }).observe(fl); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) paint(); }, { rootMargin: '120px 0px' }).observe(fl);
  window.addEventListener('load', function () { measure(); paint(); });
  measure(); goRaw(loop ? n : 0, false); paint();
})();
