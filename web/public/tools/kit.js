/* Kit bersama aplikasi guru. Tanpa dependensi, tanpa permintaan jaringan selain peristiwa agregat (nama + slug alat).
   Semua data pengguna hanya di peramban (localStorage). DOM dibangun dengan textContent, bukan innerHTML, agar masukan tidak pernah dijalankan. */
(function () {
  var Kit = {};
  Kit.$ = function (s, r) { return (r || document).querySelector(s); };
  Kit.h = function (tag, attrs) {
    var e = document.createElement(tag), a = attrs || {}, kids = Array.prototype.slice.call(arguments, 2);
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (k === 'class') e.className = v; else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
    });
    (function add(list) { list.forEach(function (c) { if (Array.isArray(c)) return add(c); if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); }); })(kids);
    return e;
  };
  Kit.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  Kit.save = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  Kit.load = function (k, d) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } };
  Kit.clear = function (k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } };
  Kit.download = function (name, mime, text) {
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 3000);
  };
  Kit.copy = function (t) { return navigator.clipboard ? navigator.clipboard.writeText(t).then(function () { return true; }, function () { return false; }) : Promise.resolve(false); };
  Kit.slug = function () { return (location.pathname.split('/').filter(Boolean)[1] || '').replace(/[^a-z0-9-]/g, ''); };
  Kit.ev = function (name) { if (/^app\.edu\.rutusdev\.com$/.test(location.hostname) || document.documentElement.classList.contains('edu-app')) return; try { navigator.sendBeacon('/api/public/event', new Blob([JSON.stringify({ name: name, ref: Kit.slug() })], { type: 'application/json' })); } catch (e) { /* abaikan */ } };
  var started = false; Kit.started = function () { if (!started) { started = true; Kit.ev('tool_workflow_started'); } };
  // Kontrol formulir berlabel (aksesibel): Kit.f(id, label, {type, value, rows, options, ph, help})
  Kit.f = function (id, label, o) {
    o = o || {}; var c;
    if (o.options) { c = Kit.h('select', { id: id }); o.options.forEach(function (x) { var op = Kit.h('option', { value: Array.isArray(x) ? x[0] : x }, Array.isArray(x) ? x[1] : x); c.append(op); }); }
    else if (o.rows) c = Kit.h('textarea', { id: id, rows: o.rows, placeholder: o.ph || '' });
    else c = Kit.h('input', { id: id, type: o.type || 'text', placeholder: o.ph || '', min: o.min, max: o.max });
    if (o.value != null) c.value = o.value;
    c.addEventListener('input', Kit.started);
    var w = Kit.h('div', { class: 'fld' }, Kit.h('label', { for: id }, label), c, o.help ? Kit.h('small', { class: 'muted' }, o.help) : null);
    w.control = c; return w;
  };
  Kit.RISKY = /^(Hapus|Ganti semua|Ganti pasangan|Kosongkan|Reset|Atur ulang|Mulai baru|Arsipkan|✕)/;
  Kit.btn = function (t, fn, cls) { return Kit.h('button', { type: 'button', class: 'btn ' + (cls || (typeof t === 'string' && Kit.RISKY.test(t) ? 'btn-danger' : 'btn-line')), onclick: fn }, t); };
  Kit.note = function () { return Kit.h('p', { class: 'privacy' }, 'Data Anda hanya tersimpan di peramban ini dan tidak dikirim ke server. Gunakan tombol Hapus data untuk menghapusnya.'); };
  // Dokumen mandiri untuk unduhan/cetak (gaya inline karena berkas diunduh dan dibuka terpisah dari situs).
  Kit.docShell = function (title, bodyHtml) {
    return '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + Kit.esc(title) + '</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:820px;margin:2rem auto;padding:0 1rem;color:#0A0F1C}h1{font-size:1.6rem}h2{font-size:1.2rem;margin-top:1.6rem;border-bottom:2px solid #38BDF8;padding-bottom:.2rem}table{border-collapse:collapse;width:100%;margin:.8rem 0}th,td{border:1px solid #999;padding:.4rem .6rem;text-align:left;vertical-align:top}th{background:#E8F5FD}.muted{color:#555;font-size:.9rem}@media print{body{margin:0}}</style></head><body>' + bodyHtml + '</body></html>';
  };
  window.Kit = Kit;
  // Skeleton dibuang setelah app.js (defer) selesai membangun antarmuka.
  function clearSkel() { [].forEach.call(document.querySelectorAll('[data-skel]'), function (e) { e.remove(); }); }
  if (document.readyState === 'complete') clearSkel(); else document.addEventListener('DOMContentLoaded', clearSkel);
})();
