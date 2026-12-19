// Hitungan kunjungan agregat. Hanya mengirim path halaman dan domain asal; tanpa cookie, tanpa pengenal.
(function () {
  try { if (location.hostname === 'app.edu.rutusdev.com' || sessionStorage.getItem('edu.app') === '1' || /[?&]app=1(&|$)/.test(location.search)) return; } catch (e) { return; }
  try {
    var ref = '', internal = false;
    if (document.referrer) { var u = new URL(document.referrer); if (u.hostname === location.hostname) internal = true; else ref = u.hostname; }
    var utm = new URLSearchParams(location.search).get('utm_source') || '';
    navigator.sendBeacon('/api/public/visit', new Blob([JSON.stringify({ p: location.pathname, r: ref, u: utm, i: internal })], { type: 'application/json' }));
  } catch (e) { /* abaikan */ }
})();
