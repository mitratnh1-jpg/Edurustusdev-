// Prinsip kami: kartu menumpuk (sticky); kartu yang tertutup mengecil dan meredup. Hanya di layar <= 900px. Dimuat malas.
// Optimasi: nilai CSS (top, tinggi) di-cache, tidak ada getComputedStyle per frame, peredupan memakai overlay (opacity) bukan filter, dan berhenti saat di luar layar.
(function () {
  var d = document, st = d.querySelector('.stack'); if (!st) return;
  var cards = [].slice.call(st.children), mq = window.matchMedia('(max-width: 900px)');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, visible = true, tops = [], fars = [], nears = [], lastT = [], lastS = [];
  function clear() { cards.forEach(function (c, i) { c.style.transform = ''; c.style.removeProperty('--s'); lastT[i] = lastS[i] = null; }); }
  function measure() {
    tops = cards.map(function (c) { return parseFloat(getComputedStyle(c).top) || 0; });
    fars = cards.map(function (c) { return c.offsetHeight + 19; });
    nears = cards.map(function (c, i) { return i < cards.length - 1 ? tops[i + 1] - tops[i] : 0; });
  }
  function update() {
    raf = 0;
    if (!mq.matches || reduce) { clear(); return; }
    var rects = cards.map(function (c) { return c.getBoundingClientRect().top; }); // semua pembacaan dulu, baru penulisan
    var prog = cards.map(function (c, i) {
      if (i === cards.length - 1) return 0;
      return Math.max(0, Math.min(1, (fars[i] - (rects[i + 1] - tops[i])) / Math.max(1, fars[i] - nears[i])));
    });
    for (var i = 0; i < cards.length; i++) {
      var s = 0; for (var j = i; j < cards.length; j++) s += prog[j];
      var t = s ? 'scale(' + (1 - 0.045 * s).toFixed(4) + ')' : '', o = s ? s.toFixed(3) : '0';
      if (lastT[i] !== t) { lastT[i] = t; cards[i].style.transform = t; }
      if (lastS[i] !== o) { lastS[i] = o; cards[i].style.setProperty('--s', o); }
    }
  }
  function req() { if (visible && !raf) raf = requestAnimationFrame(update); }
  function remeasure() { measure(); req(); }
  window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', remeasure); window.addEventListener('load', remeasure);
  if (mq.addEventListener) mq.addEventListener('change', remeasure);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) req(); }, { rootMargin: '200px 0px' }).observe(st);
  measure(); update();
})();
