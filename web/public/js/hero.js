// Hero slider: geser (scroll-snap), tombol, penghitung, putar otomatis. Tanpa JS, slide tetap bisa digeser dan tautannya berfungsi.
(function () {
  var d = document, hero = d.querySelector('.hero'); if (!hero) return;
  var track = hero.querySelector('.hero-track'); if (!track) return;
  var slides = [].slice.call(track.children), n = slides.length; if (n < 2) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = 6500, cur = 0, playing = !reduce, timer = 0, siaga = 0, TUNGGU = 12000, film = null, hover = false, ui = d.createElement('div');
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
    clearTimeout(timer); clearTimeout(siaga);
    if (film) film.atur();
    if (!playing || (film && film.jalan())) return;
    if (film && cur === film.ke - 1) siaga = setTimeout(function () { if (active()) film.siapkan(); }, DUR / 2);
    timer = setTimeout(function () { if (active()) go(cur + 1); else schedule(); }, film && film.pegang() ? TUNGGU : DUR);
  }
  function paint() {
    count.innerHTML = pad(cur) + '<small>/' + String(n).padStart(2, '0') + '</small>';
    segEls.forEach(function (e, k) { e.classList.remove('on', 'done'); if (k < cur) e.classList.add('done'); });
    if (film) film.rupa();
    void ui.offsetWidth; segEls[cur].classList.add('on');
    if (slides[cur].classList.contains('hslide-post')) hero.setAttribute('data-dark', ''); else hero.removeAttribute('data-dark');
    hero.classList.toggle('is-paused', !playing);
    pp.innerHTML = playing ? PAUSE : PLAY; pp.setAttribute('aria-label', playing ? 'Jeda putar otomatis' : 'Lanjutkan putar otomatis');
  }
  function go(k) { k = (k + n) % n; track.scrollTo({ left: k * width(), behavior: reduce ? 'auto' : 'smooth' }); }
  function buatFilm(kotak) {
    if (!kotak) return null;
    var ke = slides.indexOf(kotak.closest('.hslide')), bilah = segEls[ke].firstChild, jam = [].slice.call(slides[ke].querySelectorAll('.hf-j li')), aksi = slides[ke].querySelector('.hf-b');
    var tegak = window.matchMedia('(max-aspect-ratio:1/1)'), hemat = !!(navigator.connection && navigator.connection.saveData);
    var manual = reduce || hemat, solo = false, gagal = false, dekat = true, siap = null, dipakai = '', url = '';
    var v = d.createElement('video'), putar = d.createElement('button'), layar = d.createElement('button'), henti = d.createElement('button'), tutup = d.createElement('button');
    var bisaLayar = d.fullscreenEnabled || d.webkitFullscreenEnabled;
    var isi = function (x) { return ic(x).replace('fill="none"', 'fill="currentColor"'); };
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.tabIndex = -1;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    [putar, layar, henti, tutup].forEach(function (b) { b.type = 'button'; });
    putar.className = 'btn btn-lg hf-g'; layar.className = 'btn btn-lg hf-g'; henti.className = 'pm-k main'; tutup.className = 'pm-k pm-f';
    layar.innerHTML = ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>') + 'Layar penuh';
    tutup.innerHTML = ic('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'); tutup.setAttribute('aria-label', 'Keluar dari layar penuh');
    kotak.appendChild(v); kotak.appendChild(henti); kotak.appendChild(tutup); aksi.appendChild(putar);
    if (bisaLayar || v.webkitEnterFullscreen) aksi.appendChild(layar);
    function penuh() { return (d.fullscreenElement || d.webkitFullscreenElement) === kotak; }
    function berputar() { return !v.paused && !v.ended; }
    function mau() { return cur === ke && !gagal && !d.hidden && (dekat || penuh()) && (manual ? solo : playing); }
    function sumber() { return kotak.getAttribute(tegak.matches ? 'data-film-tegak' : 'data-film'); }
    function lepas() { siap = null; dipakai = ''; kotak.classList.remove('jalan'); v.removeAttribute('src'); v.load(); if (url) URL.revokeObjectURL(url); url = ''; }
    function muat() {
      if (siap) return siap;
      var alamat = dipakai = sumber(), gambar = kotak.querySelector('img');
      if (gambar) gambar.loading = 'eager';
      siap = fetch(alamat).then(function (x) { if (!x.ok) throw new Error('video'); return x.blob(); }).then(function (b) {
        if (dipakai !== alamat) return;
        url = URL.createObjectURL(b.type.indexOf('video/') === 0 ? b : new Blob([b], { type: 'video/mp4' })); v.src = url;
      });
      siap.catch(function () { if (dipakai === alamat) { siap = null; gagal = true; if (cur === ke) { paint(); schedule(); } } });
      return siap;
    }
    function waktu() {
      var t = v.currentTime, k = 0;
      jam.forEach(function (e, i) { if (t >= Number(e.getAttribute('data-t')) - 0.12) k = i; });
      jam.forEach(function (e, i) { e.classList.toggle('on', i === k); });
      if (cur === ke && v.duration) bilah.style.transform = 'scaleX(' + Math.min(1, t / v.duration) + ')';
    }
    function rupa() {
      var pakai = cur === ke && !gagal && (!manual || solo), main = berputar();
      segEls[ke].classList.toggle('film', pakai);
      if (pakai) waktu(); else bilah.style.transform = '';
      putar.hidden = !manual || gagal; layar.hidden = gagal;
      putar.innerHTML = main ? PAUSE + 'Jeda video' : isi('<path d="M8 5v14l11-7z" stroke="none"/>') + 'Putar video';
      henti.innerHTML = main ? PAUSE : PLAY; henti.setAttribute('aria-label', main ? 'Jeda video' : 'Putar video');
      kotak.classList.toggle('penuh', penuh());
    }
    function atur() {
      if (!mau()) {
        if (!v.paused) v.pause();
        if (cur !== ke) { solo = false; kotak.classList.remove('jalan'); if (v.readyState) v.currentTime = 0; }
        return;
      }
      if (siap && dipakai !== sumber() && !penuh()) lepas();
      if (berputar()) return;
      muat().then(function () {
        if (!mau() || berputar()) return;
        var p = v.play();
        if (p) p.catch(function (e) { if (e.name === 'NotAllowedError') { manual = true; solo = false; paint(); schedule(); } });
      }, function () {});
    }
    function ganti() {
      var main = berputar();
      if (manual) solo = !main; else playing = !main;
      paint(); schedule();
    }
    putar.addEventListener('click', ganti); henti.addEventListener('click', ganti);
    layar.addEventListener('click', function () {
      if (manual) solo = true; else playing = true;
      if (bisaLayar) {
        var p = (kotak.requestFullscreen || kotak.webkitRequestFullscreen).call(kotak);
        if (p && p.catch) p.catch(function () {});
      } else if (v.readyState) v.webkitEnterFullscreen();
      paint(); schedule();
    });
    tutup.addEventListener('click', function () { (d.exitFullscreen || d.webkitExitFullscreen).call(d); });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (nama) {
      d.addEventListener(nama, function () {
        var tadi = kotak.classList.contains('penuh'), arah = window.screen && screen.orientation;
        rupa();
        if (penuh() === tadi) return;
        if (penuh()) { if (arah && arah.lock && v.videoWidth > v.videoHeight) arah.lock('landscape').catch(function () {}); return; }
        if (arah && arah.unlock) arah.unlock();
        track.scrollLeft = cur * width();
        if (v.ended && playing) go(cur + 1); else schedule();
      });
    });
    v.addEventListener('playing', function () { clearTimeout(timer); kotak.classList.add('jalan'); rupa(); });
    v.addEventListener('pause', rupa);
    v.addEventListener('timeupdate', waktu);
    v.addEventListener('webkitendfullscreen', function () { schedule(); });
    v.addEventListener('ended', function () {
      solo = false; rupa();
      if (cur !== ke || penuh() || v.webkitDisplayingFullscreen) return;
      if (playing && !slides[ke].querySelector(':focus-visible')) go(cur + 1);
      else if (playing && !manual) { v.currentTime = 0; atur(); } else paint();
    });
    tegak.addEventListener('change', function () { if (!penuh() && siap) { lepas(); schedule(); } });
    window.addEventListener('scroll', function () {
      var x = window.scrollY < hero.offsetHeight * 0.6;
      if (x !== dekat) { dekat = x; if (cur === ke) schedule(); }
    }, { passive: true });
    d.addEventListener('visibilitychange', function () { if (cur === ke) schedule(); });
    return {
      ke: ke, atur: atur, rupa: rupa, penuh: penuh,
      jalan: function () { return cur === ke && berputar(); },
      pegang: function () { return cur === ke && !gagal && !manual; },
      siapkan: function () { if (!manual && !gagal) muat().catch(function () {}); }
    };
  }
  film = buatFilm(track.querySelector('.hf-v'));
  var raf = 0;
  track.addEventListener('scroll', function () {
    if (film && film.penuh()) return;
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
  var lebar = width(), batas = 0, lewat = false;
  function ukur() { batas = hero.offsetHeight + window.innerHeight / 2; }
  function lepaskan() {
    var x = window.scrollY > batas;
    if (x !== lewat) { lewat = x; hero.classList.toggle('lewat', x); }
  }
  window.addEventListener('scroll', lepaskan, { passive: true });
  window.addEventListener('resize', function () {
    ukur(); lepaskan();
    if (width() === lebar) return;
    lebar = width(); track.scrollLeft = cur * lebar;
  });
  ukur(); lepaskan();
  paint(); schedule();
})();
