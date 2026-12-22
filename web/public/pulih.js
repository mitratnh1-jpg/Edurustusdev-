(function () {
  'use strict';
  var KUNCI = 'edu.pulih', sibuk = false;
  function milik(u) { try { u = new URL(u, location.href); return u.origin === location.origin && u.pathname.indexOf('/assets/') === 0; } catch (e) { return false; } }
  function segarkan(u) { return fetch(u, { cache: 'reload' }).then(function (r) { return r.ok; }, function () { return false; }); }
  function muatUlang() {
    if (sibuk) return;
    sibuk = true;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KUNCI) || 0) < 60000) return;
      sessionStorage.setItem(KUNCI, String(Date.now()));
    } catch (e) { return; }
    var u = [].map.call(document.querySelectorAll('script[src],link[href]'), function (x) { return x.src || x.href; }).filter(milik);
    Promise.all(u.map(segarkan)).then(function () { location.reload(); });
  }
  addEventListener('error', function (e) {
    var t = e.target;
    if (!t || !t.tagName) return;
    if (t.tagName === 'SCRIPT' && milik(t.src)) { muatUlang(); return; }
    if (t.tagName !== 'LINK' || t.rel !== 'stylesheet' || !milik(t.href)) return;
    if (t.hasAttribute('data-pulih')) { muatUlang(); return; }
    var asli = t.href;
    segarkan(asli).then(function (ada) {
      if (!ada) { muatUlang(); return; }
      var n = document.createElement('link');
      n.rel = 'stylesheet';
      n.setAttribute('data-pulih', '');
      n.href = asli + '?pulih=1';
      t.parentNode.insertBefore(n, t.nextSibling);
    });
  }, true);
})();
