(function () {
  var d = document, W = window, KEY = 'edu.bot', card, log, form, inp, send, wa, opener, busy = false, msgs = [];
  var LINK = /(\/(?:akun|apps|learn|articles|donasi|tools\/[a-z-]+)\/)/g;
  var ICON = (d.querySelector('[data-bot] .bot-ico') || {}).innerHTML || '';
  var LOCAL = [
    { q: 'Apa beda paket Free dan PRO?', a: 'Paket Free berisi aplikasi mandiri tanpa akun, datanya tersimpan di perangkat Anda. Paket PRO terintegrasi di Akun Rutusdev Edu (/akun/): satu akun untuk aplikasi yang dibeli, cadangan cloud, ruang kerja, dan pengumpul jawaban murid. Hadir (absensi) hanya ada di paket PRO.' },
    { q: 'Berapa harga paket PRO?', price: true },
    { q: 'Bagaimana cara membayar?', a: 'Pilih paket di /akun/, masukkan ke keranjang, lalu checkout. Transfer Bank Mandiri ke rekening admin Rutusdev Edu sesuai nominal tagihan, kemudian tekan "Saya sudah transfer". Akses sementara 7 hari terbuka sampai admin memverifikasi, sekali saja sampai ada pembayaran yang disetujui.' },
    { q: 'Aplikasi apa saja yang tersedia?', a: 'Lesson Planner, Quiz Studio, Worksheet Studio, Assessment Studio, Learning Media Studio, dan SADIRA untuk rapor. Semuanya bisa dicoba gratis di /apps/. Hadir untuk absensi kelas tersedia di paket PRO.' }
  ];
  function el(t, c, txt) { var e = d.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function rich(p, text) {
    String(text).split('\n').forEach(function (line, i) {
      if (i) p.appendChild(d.createElement('br'));
      line.split(LINK).forEach(function (part, j) {
        if (j % 2) { var a = el('a', '', part); a.href = part; p.appendChild(a); } else if (part) p.appendChild(d.createTextNode(part));
      });
    });
  }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-12))); } catch (e) {} }
  function add(r, t, keep) {
    var m = el('div', 'bot-m bot-' + (r === 'u' ? 'u' : r === 'e' ? 'e' : 'a'));
    rich(m, t); log.appendChild(m); log.scrollTop = log.scrollHeight;
    if (keep !== false && r !== 'e') { msgs.push({ r: r, t: t }); save(); }
    return m;
  }
  function waLink(q) {
    var base = (opener && opener.getAttribute('data-wa')) || 'https://wa.me/6283180270019';
    var txt = 'Halo admin Rutusdev Edu, saya ingin bertanya' + (q ? ': ' + q.slice(0, 300) : '.');
    wa.href = base + (base.indexOf('?') < 0 ? '?' : '&') + 'text=' + encodeURIComponent(txt);
  }
  function lastQ() { for (var i = msgs.length - 1; i >= 0; i--) if (msgs[i].r === 'u') return msgs[i].t; return ''; }
  function rp(n) { return 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function price() {
    var wait = add('a', 'Memuat daftar harga…', false);
    fetch('/api/edu/plans', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) {
      wait.remove();
      var ls = (j.plans || []).filter(function (p) { return p && p.name && p.monthly_price > 0; }).map(function (p) { return '- ' + p.name + ': ' + rp(p.monthly_price) + '/bulan'; });
      ls.push('- SADIRA PRO: ' + rp(j.sadira_price || 20000) + '/sesi');
      add('a', 'Harga paket PRO saat ini:\n' + ls.join('\n') + '\nPaket dibeli untuk 3, 6, atau 12 bulan (12 bulan cukup bayar 10 bulan). Pilih paket di /akun/.');
    }).catch(function () { wait.remove(); add('e', 'Daftar harga belum bisa dimuat. Lihat langsung di /akun/.'); });
  }
  function ask(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (q.length < 2 || busy) return;
    var hist = msgs.filter(function (m) { return m.r === 'u' || m.r === 'a'; }).slice(-4);
    add('u', q); waLink(q);
    var local = LOCAL.filter(function (x) { return x.q.toLowerCase() === q.toLowerCase(); })[0];
    if (local) { if (local.price) price(); else add('a', local.a); return; }
    busy = true; send.disabled = true; card.setAttribute('aria-busy', 'true');
    var wait = add('a', 'Sedang mengetik…', false); wait.classList.add('bot-wait');
    fetch('/api/public/bot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', body: JSON.stringify({ q: q, h: hist }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) { wait.remove(); if (x.ok && x.j.a) add('a', x.j.a); else add('e', x.j.detail || 'Asisten belum bisa menjawab. Silakan hubungi admin lewat WhatsApp.'); })
      .catch(function () { wait.remove(); add('e', 'Koneksi terputus. Coba lagi atau hubungi admin lewat WhatsApp.'); })
      .then(function () { busy = false; send.disabled = false; card.removeAttribute('aria-busy'); inp.focus(); });
  }
  function build() {
    card = el('div', 'bot-card'); card.id = 'bot-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false'); card.setAttribute('aria-labelledby', 'bot-t'); card.hidden = true;
    var hd = el('div', 'bot-hd'), ic = el('span', 'bot-ico'); ic.innerHTML = ICON;
    var tt = el('div', 'bot-tt'), h = el('h2', '', 'Asisten Rutusdev Edu'); h.id = 'bot-t';
    tt.appendChild(h); tt.appendChild(el('p', '', 'Dijawab AI · bisa keliru, cek ulang info penting'));
    var x = el('button', 'bot-x'); x.type = 'button'; x.setAttribute('aria-label', 'Tutup asisten');
    x.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    x.addEventListener('click', close);
    hd.appendChild(ic); hd.appendChild(tt); hd.appendChild(x);
    log = el('div', 'bot-log'); log.setAttribute('aria-live', 'polite'); log.setAttribute('tabindex', '0'); log.setAttribute('aria-label', 'Percakapan');
    var chips = el('div', 'bot-chips');
    LOCAL.forEach(function (c) { var b = el('button', 'bot-chip', c.q); b.type = 'button'; b.addEventListener('click', function () { ask(c.q); }); chips.appendChild(b); });
    form = el('form', 'bot-f'); form.setAttribute('autocomplete', 'off');
    var lb = el('label', 'sr', 'Tulis pertanyaan'); lb.htmlFor = 'bot-q';
    inp = el('input'); inp.id = 'bot-q'; inp.type = 'text'; inp.maxLength = 400; inp.placeholder = 'Tulis pertanyaan…'; inp.required = true;
    send = el('button', 'bot-send'); send.type = 'submit'; send.setAttribute('aria-label', 'Kirim pertanyaan');
    send.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12 20 4l-6 16-3-7-7-1Z" fill="currentColor"/></svg>';
    form.appendChild(lb); form.appendChild(inp); form.appendChild(send);
    form.addEventListener('submit', function (e) { e.preventDefault(); var q = inp.value; inp.value = ''; ask(q); });
    wa = el('a', 'bot-wa'); wa.target = '_blank'; wa.rel = 'noopener noreferrer';
    wa.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-4.9A9 9 0 1 1 8 19.4L3 21Z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2L9 8.5Z"/></svg><span>Tanya admin di WhatsApp</span>';
    card.appendChild(hd); card.appendChild(log); card.appendChild(chips); card.appendChild(form); card.appendChild(wa);
    d.body.appendChild(card);
    var old = []; try { old = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) {}
    add('a', 'Halo! Saya asisten Rutusdev Edu. Tanyakan soal aplikasi, paket PRO, atau cara memakainya. Pilih topik di bawah atau tulis pertanyaan.', false);
    (Array.isArray(old) ? old : []).forEach(function (m) { if (m && (m.r === 'u' || m.r === 'a') && typeof m.t === 'string') add(m.r, m.t.slice(0, 1500)); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) close(); });
  }
  function mark(v) { [].forEach.call(d.querySelectorAll('[data-bot]'), function (b) { b.setAttribute('aria-expanded', v ? 'true' : 'false'); b.setAttribute('aria-controls', 'bot-card'); }); }
  function place() { var f = opener && opener.classList.contains('bot-fab'); card.classList.toggle('bot-at-fab', !!f); card.style.bottom = f ? Math.round(W.innerHeight - opener.getBoundingClientRect().top + 12) + 'px' : ''; }
  function open(b) { if (!card) build(); opener = b; waLink(lastQ()); place(); card.hidden = false; mark(true); inp.focus(); }
  function close() { if (!card || card.hidden) return; card.hidden = true; mark(false); if (opener && opener.offsetParent) opener.focus(); }
  W.EduBot = { toggle: function (b) { if (card && !card.hidden) close(); else open(b); } };
})();
