(function () {
  var d = document, W = window;
  var tenang = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var panah = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>'; };

  [].forEach.call(d.querySelectorAll('.geser'), function (rel) {
    var kartu = [].slice.call(rel.children);
    if (kartu.length < 2) return;
    var ui = d.createElement('div');
    ui.className = 'wrap geser-ui';
    ui.innerHTML = '<div class="geser-garis" aria-hidden="true"><b></b></div><div class="hero-btns"><button type="button" aria-label="Aplikasi sebelumnya">' + panah('M15 5l-7 7 7 7') + '</button><button type="button" aria-label="Aplikasi berikutnya">' + panah('M9 5l7 7-7 7') + '</button></div>';
    rel.parentNode.insertBefore(ui, rel.nextSibling);
    var garis = ui.querySelector('b'), tombol = ui.querySelectorAll('button'), lompat = 1, ujung = 0, raf = 0;

    function gambar() {
      raf = 0;
      var x = rel.scrollLeft, lebar = rel.clientWidth / (rel.scrollWidth || 1);
      garis.style.width = Math.min(1, lebar) * 100 + '%';
      garis.style.transform = 'translateX(' + (ujung ? (x / ujung) * (1 / lebar - 1) * 100 : 0) + '%)';
      tombol[0].disabled = x <= 2;
      tombol[1].disabled = x >= ujung - 2;
    }
    function ukur() {
      lompat = kartu[1].offsetLeft - kartu[0].offsetLeft || 1;
      ujung = rel.scrollWidth - rel.clientWidth;
      ui.hidden = ujung < 4;
      gambar();
    }
    function ke(x) { rel.scrollTo({ left: Math.max(0, Math.min(ujung, x)), behavior: tenang ? 'auto' : 'smooth' }); }
    function geser(arah) {
      var n = Math.max(1, Math.floor((Math.min(rel.clientWidth, 1180) - 32) / lompat));
      ke((Math.round(rel.scrollLeft / lompat) + arah * n) * lompat);
    }

    tombol[0].addEventListener('click', function () { geser(-1); });
    tombol[1].addEventListener('click', function () { geser(1); });
    rel.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(gambar); }, { passive: true });
    rel.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      ke((Math.round(rel.scrollLeft / lompat) + (e.key === 'ArrowRight' ? 1 : -1)) * lompat);
    });

    var id = null, mulaiX = 0, mulaiGulir = 0, laju = 0, lalu = 0, waktu = 0, menarik = false, tahanKlik = false, lepas = 0;
    rel.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button) return;
      id = e.pointerId; mulaiX = lalu = e.clientX; mulaiGulir = rel.scrollLeft; waktu = e.timeStamp; laju = 0; menarik = false; tahanKlik = false;
    });
    W.addEventListener('pointermove', function (e) {
      if (id === null || e.pointerId !== id) return;
      if (!(e.buttons & 1)) return selesai();
      var dx = e.clientX - mulaiX;
      if (!menarik && Math.abs(dx) < 6) return;
      if (!menarik) { menarik = true; clearTimeout(lepas); rel.classList.add('tarik'); }
      var dt = e.timeStamp - waktu;
      if (dt > 0) laju = laju * 0.6 + ((lalu - e.clientX) / dt) * 0.4;
      lalu = e.clientX; waktu = e.timeStamp;
      rel.scrollLeft = mulaiGulir - dx;
    });
    function selesai() {
      if (id === null) return;
      id = null;
      if (!menarik) return;
      menarik = false; tahanKlik = true;
      setTimeout(function () { tahanKlik = false; }, 60);
      ke(Math.round((rel.scrollLeft + laju * 220) / lompat) * lompat);
      lepas = setTimeout(function () { rel.classList.remove('tarik'); }, tenang ? 0 : 480);
    }
    W.addEventListener('pointerup', selesai);
    W.addEventListener('pointercancel', selesai);
    rel.addEventListener('click', function (e) { if (tahanKlik) { e.preventDefault(); e.stopPropagation(); tahanKlik = false; } }, true);
    rel.addEventListener('dragstart', function (e) { e.preventDefault(); });

    if ('ResizeObserver' in W) new ResizeObserver(ukur).observe(rel);
    W.addEventListener('resize', ukur);
    ukur();
  });
})();
