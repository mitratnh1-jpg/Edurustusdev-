(function () {
  var d = document, W = window, pm = d.querySelector('.pm'); if (!pm) return;
  var rel = pm.querySelector('.pm-rel'), slide = [].slice.call(pm.querySelectorAll('.pm-s')), tab = [].slice.call(pm.querySelectorAll('.pm-tab a')), n = slide.length;
  if (!rel || !n) return;
  var panah = pm.querySelectorAll('.pm-n button'), bilah = pm.querySelector('.pm-tab');
  var tenang = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hemat = !!(navigator.connection && navigator.connection.saveData);
  var kini = 0, lebar = rel.clientWidth, terlihat = false, jeda = tenang || hemat, raf = 0, gulir = false, reda = 0;
  var MAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  var HENTI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
  var IKON = function (jalur) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + jalur + '"/></svg>'; };
  var LEBAR = IKON('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'), KECIL = IKON('M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5');
  var layar = d.fullscreenEnabled || d.webkitFullscreenEnabled;
  function penuh() { return d.fullscreenElement || d.webkitFullscreenElement || null; }
  function tampak() { return terlihat || !!penuh(); }

  var putar = slide.map(function (s, i) {
    var kotak = s.querySelector('.pm-v'), alamat = kotak.getAttribute('data-video');
    if (!alamat) return null;
    var v = d.createElement('video'), b = d.createElement('button'), f = d.createElement('button'), siap = null;
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    b.type = 'button';
    f.type = 'button'; f.className = 'pm-k pm-f';
    kotak.appendChild(v); kotak.appendChild(b);
    if (layar || v.webkitEnterFullscreen) kotak.appendChild(f);
    function rupaLayar() {
      var ya = penuh() === kotak;
      kotak.classList.toggle('penuh', ya);
      f.innerHTML = ya ? KECIL : LEBAR;
      f.setAttribute('aria-label', (ya ? 'Keluar dari layar penuh ' : 'Layar penuh video ') + tab[i].textContent);
    }
    function rupa() {
      var jalan = !v.paused && !v.ended;
      b.className = 'pm-k' + (jalan ? ' main' : '');
      b.innerHTML = jalan ? HENTI : MAIN + 'Putar';
      b.setAttribute('aria-label', (jalan ? 'Jeda' : 'Putar') + ' video ' + tab[i].textContent);
    }
    var o = {
      muat: function () {
        if (!siap) {
          siap = fetch(alamat).then(function (r) { if (!r.ok) throw new Error('video'); return r.blob(); }).then(function (isi) {
            v.src = URL.createObjectURL(isi.type.indexOf('video/') === 0 ? isi : new Blob([isi], { type: 'video/mp4' }));
          });
          siap.catch(function () { siap = null; });
        }
        return siap;
      },
      main: function () {
        o.muat().then(function () {
          if (i !== kini || jeda || gulir || !tampak() || d.hidden) return;
          var p = v.play(); if (p) p.catch(rupa);
        }, rupa);
      },
      henti: function () { v.pause(); },
      usai: function () { return v.ended; },
      ulang: function () { if (v.readyState) v.currentTime = 0; kotak.classList.remove('jalan'); }
    };
    b.addEventListener('click', function () {
      if (!v.paused && !v.ended) { jeda = true; v.pause(); return; }
      jeda = false; terlihat = true; o.main();
    });
    f.addEventListener('click', function () {
      if (penuh()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
      jeda = false; terlihat = true;
      if (layar) {
        var minta = (kotak.requestFullscreen || kotak.webkitRequestFullscreen).call(kotak);
        if (minta && minta.catch) minta.catch(function () {});
      } else if (v.readyState) v.webkitEnterFullscreen();
      else o.muat().catch(function () {});
      o.main();
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (nama) {
      d.addEventListener(nama, function () {
        var tadi = kotak.classList.contains('penuh');
        rupaLayar();
        var ya = kotak.classList.contains('penuh'), arah = W.screen && screen.orientation;
        if (ya === tadi || !arah) return;
        if (ya && arah.lock) arah.lock('landscape').catch(function () {});
        else if (!ya && arah.unlock) arah.unlock();
      });
    });
    v.addEventListener('playing', function () { kotak.classList.add('jalan'); rupa(); });
    v.addEventListener('pause', rupa);
    v.addEventListener('timeupdate', function () {
      var lanjut = putar[(i + 1) % n];
      if (lanjut && !hemat && v.currentTime > v.duration / 2) lanjut.muat().catch(function () {});
    });
    v.addEventListener('ended', function () {
      rupa();
      if (jeda || i !== kini || penuh() || v.webkitDisplayingFullscreen) return;
      if (n < 2 || slide[i].querySelector(':focus-visible')) { v.currentTime = 0; o.main(); return; }
      ke((i + 1) % n, i + 1 < n);
    });
    rupa(); rupaLayar();
    return o;
  });

  function ke(i, halus) {
    rel.scrollTo({ left: slide[i].offsetLeft - slide[0].offsetLeft, behavior: halus && !tenang ? 'smooth' : 'auto' });
  }
  function jalankan() {
    putar.forEach(function (o, i) {
      if (!o) return;
      if (i !== kini || !tampak() || jeda || d.hidden) o.henti(); else if (!gulir && !(penuh() && o.usai())) o.main();
    });
  }
  function tandai() {
    tab.forEach(function (t, i) { if (i === kini) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    var t = tab[kini];
    bilah.scrollTo({ left: t.offsetLeft - bilah.offsetLeft - (bilah.clientWidth - t.offsetWidth) / 2, behavior: tenang ? 'auto' : 'smooth' });
  }
  function baca() {
    raf = 0;
    if (penuh()) return;
    var i = Math.max(0, Math.min(n - 1, Math.round(rel.scrollLeft / (rel.clientWidth || 1))));
    if (i === kini) return;
    var lama = putar[kini];
    kini = i; tandai();
    if (lama) { lama.henti(); lama.ulang(); }
    jalankan();
  }

  tab.forEach(function (t, i) { t.addEventListener('click', function (e) { e.preventDefault(); ke(i, Math.abs(i - kini) < 2); }); });
  if (n > 1 && panah.length === 2) {
    panah[0].parentNode.hidden = false;
    panah[0].addEventListener('click', function () { ke((kini + n - 1) % n, kini > 0); });
    panah[1].addEventListener('click', function () { ke((kini + 1) % n, kini < n - 1); });
  }
  rel.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(baca); }, { passive: true });
  rel.addEventListener('keydown', function (e) {
    if (e.target !== rel || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault(); ke(Math.max(0, Math.min(n - 1, kini + (e.key === 'ArrowRight' ? 1 : -1))), true);
  });
  W.addEventListener('resize', function () { if (penuh() || rel.clientWidth === lebar) return; lebar = rel.clientWidth; ke(kini, false); });
  d.addEventListener('visibilitychange', jalankan);
  W.addEventListener('scroll', function () {
    gulir = true; clearTimeout(reda);
    reda = setTimeout(function () { gulir = false; if (terlihat) jalankan(); }, 160);
  }, { passive: true });
  new IntersectionObserver(function (e) { terlihat = e[e.length - 1].intersectionRatio >= 0.4; jalankan(); }, { threshold: [0, 0.4] }).observe(rel);
})();
