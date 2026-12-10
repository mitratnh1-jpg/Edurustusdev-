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
