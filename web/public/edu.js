// Analitik produk agregat tanpa PII: hanya nama peristiwa dari daftar tetap + slug aplikasi/panduan. Tidak ada isi dokumen/prompt.
(function () {
  function send(name, ref) { try { var b = new Blob([JSON.stringify({ name: name, ref: ref || '' })], { type: 'application/json' }); navigator.sendBeacon('/api/public/event', b); } catch (e) { /* abaikan */ } }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) send(a.getAttribute('data-ev'), a.getAttribute('data-ref')); });
  var v = document.querySelector('[data-ev-view]'); if (v) send(v.getAttribute('data-ev-view'), v.getAttribute('data-ref'));
})();
