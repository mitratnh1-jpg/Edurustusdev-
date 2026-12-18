// Formulir kontak: validasi ringan di sisi klien (validasi sebenarnya di server), kirim JSON same-origin, Turnstile dimuat hanya di halaman ini.
// Tombol kirim nonaktif sampai Turnstile terverifikasi; nonaktif lagi bila token kedaluwarsa, gagal, atau setelah pengiriman.
(function () {
  var d = document, f = d.getElementById('cf'); if (!f) return;
  var st = d.getElementById('c-status'), btn = f.querySelector('button[type=submit]'), hint = d.getElementById('c-hint'), ts = f.querySelector('.cf-turnstile'), busy = false, verified = !ts;
  var hintText = hint ? hint.textContent : '';
  var pg = f.elements.namedItem('page'), q = /^[a-z0-9]{12}$/.exec(new URLSearchParams(location.search).get('h') || '');
  if (pg && q && !pg.value) pg.value = location.origin + '/s/' + q[0];
  function say(msg, ok) { st.textContent = msg; st.className = 'c-status ' + (ok ? 'ok' : 'bad'); }
  function sync() { btn.disabled = busy || !verified; if (hint) hint.hidden = verified; }
  function waiting() { verified = false; if (hint) hint.textContent = hintText; sync(); }
  function reset() { try { if (window.turnstile) window.turnstile.reset(); } catch (e) { /* abaikan */ } if (ts) waiting(); }
  // dipanggil Turnstile lewat atribut data-callback; harus ada sebelum skrip Turnstile dimuat
  window.cfTsOk = function () { verified = true; sync(); };
  window.cfTsNo = function () { waiting(); };
  window.cfTsErr = function () { verified = false; if (hint) hint.textContent = 'Verifikasi keamanan gagal. Muat ulang halaman, lalu coba lagi.'; sync(); };
  if (ts) {
    var s = d.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; s.async = true; s.defer = true;
    s.onerror = function () { window.cfTsErr(); };
    d.head.appendChild(s); sync();
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy || btn.disabled) return;
    if (!f.checkValidity()) { f.reportValidity(); return; }
    var fd = new FormData(f), body = { name: fd.get('name'), whatsapp: fd.get('whatsapp'), email: fd.get('email'), service: fd.get('service'), message: fd.get('message'), page: fd.get('page'), website: fd.get('website'), token: fd.get('cf-turnstile-response') || '' };
    if (ts && !body.token) { say('Tunggu verifikasi keamanan selesai, lalu kirim lagi.', false); return; }
    busy = true; sync(); say('Mengirim…', true);
    fetch('/api/public/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (r) {
        if (r.s === 201) { f.reset(); say('Terima kasih! Permintaan Anda sudah kami terima dan akan kami balas lewat email atau WhatsApp.', true); }
        else if (r.s === 400 && r.j.fields) { say(Object.keys(r.j.fields).map(function (k) { return r.j.fields[k]; }).join(' '), false); }
        else if (r.s === 400 && r.j.error === 'captcha') say('Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.', false);
        else if (r.s === 429) say('Terlalu banyak permintaan. Coba lagi beberapa saat lagi.', false);
        else if (r.s === 503) say('Formulir sedang tidak tersedia. Silakan hubungi kami lewat kanal di samping.', false);
        else say('Gagal mengirim. Silakan coba lagi atau hubungi kami lewat kanal di samping.', false);
      })
      .catch(function () { say('Koneksi bermasalah. Silakan coba lagi.', false); })
      .then(function () { busy = false; reset(); sync(); });
  });
})();
