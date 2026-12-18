(function () {
  var app = false;
  try { app = location.hostname === 'app.edu.rutusdev.com' || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (/[?&]app=1(&|$)/.test(location.search) || (sessionStorage.getItem('edu.app') === '1' && !/[?&]app=0(&|$)/.test(location.search)))); } catch (e) { app = false; }
  if (!app) return;
  try { sessionStorage.setItem('edu.app', '1'); } catch (e) { }
  var D = document, H = D.documentElement;
  H.classList.add('edu-app');
  function strip() { D.querySelectorAll('a[href^="https://rutusdev.com"],a[href^="http://rutusdev.com"],a[href^="https://www.rutusdev.com"]').forEach(function (a) { a.remove(); }); }
  var inFrame = false;
  try { inFrame = window.top !== window; } catch (e) { inFrame = true; }
  if (inFrame || /^\/tools\/sadira\//.test(location.pathname)) { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', strip); else strip(); return; }

  var S = 'xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  var IC = {
    perangkat: '<svg ' + S + '><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h5"/></svg>',
    media: '<svg ' + S + '><rect x="3" y="5" width="18" height="12" rx="2"/><path d="m10 8.5 4 2.5-4 2.5z"/><path d="M8 21h8"/></svg>',
    hadir: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
    asesmen: '<svg ' + S + '><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 12 2 2 4-4M9 17h6"/></svg>',
    kuis: '<svg ' + S + '><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.4"/><path d="M12 17h.01"/></svg>'
  };
  var PATH = { 'lesson-planner': '/tools/lesson-planner/', 'learning-media-studio': '/tools/learning-media-studio/', 'hadir': '/tools/hadir/', 'assessment-studio': '/tools/assessment-studio/', 'quiz-studio': '/tools/quiz-studio/', 'worksheet-studio': '/tools/worksheet-studio/' };
  var ITEMS = [
    { id: 'perangkat', label: 'Perangkat', slugs: ['lesson-planner'] },
    { id: 'media', label: 'Media', slugs: ['learning-media-studio'] },
    { id: 'hadir', label: 'Hadir', slugs: ['hadir'] },
    { id: 'asesmen', label: 'Asesmen', slugs: ['assessment-studio'] },
    { id: 'kuis', label: 'Kuis & LKPD', slugs: ['quiz-studio', 'worksheet-studio'] }
  ];
  var NAMA = { 'quiz-studio': ['Kuis', 'Quiz Studio: kuis interaktif dan nilai otomatis'], 'worksheet-studio': ['LKPD', 'Worksheet Studio: lembar kerja cetak dan daring'] };

  function pro() { try { var h = JSON.parse(localStorage.getItem('edu.ruang') || 'null'); return h && Array.isArray(h.apps) ? h.apps : []; } catch (e) { return []; } }
  function href(slug) { return pro().indexOf(slug) > -1 ? '/akun/#app/' + slug : PATH[slug]; }
  function now() {
    var m = /^#app\/([a-z-]+)/.exec(location.hash || '');
    if (/^\/akun\/?/.test(location.pathname) && m) return m[1];
    for (var k in PATH) if (location.pathname.indexOf(PATH[k]) === 0) return k;
    return '';
  }
  function el(tag, attrs, html) { var e = D.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }

  var nav, sheet;
  function tutup() { if (sheet) { sheet.remove(); sheet = null; var b = nav && nav.querySelector('[data-id="kuis"]'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } }
  function pilih(btn) {
    if (sheet) { tutup(); return; }
    sheet = el('div', { class: 'edu-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'edu-sheet-t' });
    var box = el('div', { class: 'edu-sheet-box' });
    var hd = el('div', { class: 'edu-sheet-hd' });
    hd.append(el('h2', { id: 'edu-sheet-t' }, 'Kuis & LKPD'));
    var x = el('button', { type: 'button', class: 'edu-sheet-x', 'aria-label': 'Tutup' }, '<svg ' + S.replace('22', '18').replace('22', '18') + '><path d="M6 6l12 12M18 6 6 18"/></svg>');
    x.addEventListener('click', tutup);
    hd.append(x);
    box.append(hd);
    ['quiz-studio', 'worksheet-studio'].forEach(function (s) {
      var a = el('a', { href: href(s), class: 'edu-sheet-a' + (now() === s ? ' on' : '') });
      a.append(el('b', {}, NAMA[s][0]), el('span', {}, NAMA[s][1]));
      a.addEventListener('click', function () { tutup(); });
      box.append(a);
    });
    sheet.append(box);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) tutup(); });
    sheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutup(); });
    D.body.append(sheet);
    btn.setAttribute('aria-expanded', 'true');
    x.focus();
  }
  function render() {
    var cur = now();
    if (!nav) {
      nav = el('nav', { class: 'edu-nav no-print', 'aria-label': 'Modul guru' });
      ITEMS.forEach(function (it) {
        var inner = (it.id === 'hadir' ? '<span class="edu-nav-c">' + IC.hadir + '</span>' : '<span class="edu-nav-i">' + IC[it.id] + '</span>') + '<span class="edu-nav-t">' + it.label + '</span>';
        var n = it.id === 'kuis' ? el('button', { type: 'button', 'data-id': it.id, 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, inner) : el('a', { 'data-id': it.id, href: href(it.slugs[0]) }, inner);
        if (it.id === 'hadir') n.classList.add('edu-nav-hadir');
        if (it.id === 'kuis') n.addEventListener('click', function () { pilih(n); }); else n.addEventListener('click', function () { n.setAttribute('href', href(it.slugs[0])); });
        nav.append(n);
      });
      D.body.append(nav);
      H.classList.add('edu-nav-on');
    }
    ITEMS.forEach(function (it) {
      var n = nav.querySelector('[data-id="' + it.id + '"]'), on = it.slugs.indexOf(cur) > -1;
      if (on) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
      n.classList.toggle('on', on);
      if (n.tagName === 'A') n.setAttribute('href', href(it.slugs[0]));
    });
  }
  function ketik(e) {
    var t = e.target, on = !!(t && t.closest && t.closest('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]):not([type=range]),textarea,select,[contenteditable=""],[contenteditable="true"]'));
    H.classList.toggle('edu-nav-kb', on && e.type === 'focusin');
  }
  function start() {
    strip(); render();
    addEventListener('hashchange', render);
    addEventListener('edu-ruang', render);
    addEventListener('storage', function (e) { if (e.key === 'edu.ruang') render(); });
    D.addEventListener('focusin', ketik);
    D.addEventListener('focusout', ketik);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
