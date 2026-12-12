// Formulir kontak: validasi ringan di sisi klien (validasi sebenarnya di server), kirim JSON same-origin, Turnstile dimuat hanya di halaman ini.
(function () {
  var d = document, f = d.getElementById('cf'); if (!f) return;
  var st = d.getElementById('c-status'), btn = f.querySelector('button[type=submit]'), busy = false;
  if (f.querySelector('.cf-turnstile')) { var s = d.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; s.async = true; s.defer = true; d.head.appendChild(s); }
  function say(msg, ok) { st.textContent = msg; st.className = 'c-status ' + (ok ? 'ok' : 'bad'); }
  function reset() { try { if (window.turnstile) window.turnstile.reset(); } catch (e) { /* abaikan */ } }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    if (!f.checkValidity()) { f.reportValidity(); return; }
    var fd = new FormData(f), body = { name: fd.get('name'), whatsapp: fd.get('whatsapp'), email: fd.get('email'), service: fd.get('service'), message: fd.get('message'), website: fd.get('website'), token: fd.get('cf-turnstile-response') || '' };
    if (f.querySelector('.cf-turnstile') && !body.token) { say('Tunggu verifikasi keamanan selesai, lalu kirim lagi.', false); return; }
    busy = true; btn.disabled = true; say('Mengirim…', true);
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
      .then(function () { busy = false; btn.disabled = false; reset(); });
  });
})();
