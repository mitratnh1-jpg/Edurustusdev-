(function () {
  var app = false;
  try { app = location.hostname === 'app.edu.rutusdev.com' || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (/[?&]app=1(&|$)/.test(location.search) || (sessionStorage.getItem('edu.app') === '1' && !/[?&]app=0(&|$)/.test(location.search)))); } catch (e) { app = false; }
  var D = document, H = D.documentElement;
  var inFrame = false;
  try { inFrame = window.top !== window; } catch (e) { inFrame = true; }
  function strip() { D.querySelectorAll('a[href^="https://rutusdev.com"],a[href^="http://rutusdev.com"],a[href^="https://www.rutusdev.com"]').forEach(function (a) { a.remove(); }); }
  function topNav(withStrip) {
    H.classList.add('edu-app-top');
    var NAVS = '.edu-sub-nav,.ws-nav,.al-nav,.edu-top-steps';
    var ukur = function () {
      var a = D.querySelector('.eh-top .eh-acts'), w = a && a.offsetParent ? a.getBoundingClientRect().width : 0;
      H.style.setProperty('--eh-r', Math.ceil(w ? w + 8 : 0) + 'px');
    };
    var aktif = function () {
      D.querySelectorAll(NAVS).forEach(function (n) {
        var c = n.querySelector('[aria-current]');
        if (c && n.scrollWidth > n.clientWidth) n.scrollLeft = Math.max(0, c.offsetLeft - (n.clientWidth - c.offsetWidth) / 2);
      });
    };
    var antre = false;
    var segar = function () { if (antre) return; antre = true; requestAnimationFrame(function () { antre = false; ukur(); aktif(); }); };
    var mulai = function () {
      if (withStrip) strip();
      segar();
      new MutationObserver(segar).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current'] });
      addEventListener('resize', segar);
    };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mulai); else mulai();
  }
  if (!app) {
    if (inFrame && H.classList.contains('edu-ruang') && !/^\/tools\/sadira\//.test(location.pathname)) { H.classList.add('edu-web-top'); topNav(false); }
    return;
  }
  try { sessionStorage.setItem('edu.app', '1'); } catch (e) { }
  H.classList.add('edu-app');
  if (inFrame && !/^\/tools\/sadira\//.test(location.pathname)) {
    topNav(true);
    return;
  }
  if (inFrame || /^\/tools\/sadira\//.test(location.pathname)) { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', strip); else strip(); return; }

  var PATH = { 'lesson-planner': '/tools/lesson-planner/', 'learning-media-studio': '/tools/learning-media-studio/', 'hadir': '/tools/hadir/', 'assessment-studio': '/tools/assessment-studio/', 'quiz-studio': '/tools/quiz-studio/', 'worksheet-studio': '/tools/worksheet-studio/' };
  for (var k0 in PATH) {
    if (location.pathname === PATH[k0] || location.pathname === PATH[k0] + 'index.html') { H.style.visibility = 'hidden'; location.replace('/akun/#app/' + k0); return; }
  }

  var S = 'xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  var IC = {
    beranda: '<svg ' + S + '><path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
    perangkat: '<svg ' + S + '><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h5"/></svg>',
    hadir: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
    asesmen: '<svg ' + S + '><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 12 2 2 4-4M9 17h6"/></svg>',
    lainnya: '<svg ' + S + '><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
    kunci: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };
  var ITEMS = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'perangkat', label: 'Perangkat', slugs: ['lesson-planner'] },
    { id: 'hadir', label: 'Hadir', slugs: ['hadir'] },
    { id: 'asesmen', label: 'Asesmen', slugs: ['assessment-studio'] },
    { id: 'lainnya', label: 'Lainnya', slugs: ['learning-media-studio', 'quiz-studio', 'worksheet-studio'] }
  ];
  var NAMA = { 'lesson-planner': 'Lesson Planner', 'hadir': 'Hadir', 'assessment-studio': 'Assessment Studio', 'learning-media-studio': ['Media', 'Learning Media Studio: slide dan media pembelajaran'], 'quiz-studio': ['Kuis', 'Quiz Studio: kuis interaktif dan nilai otomatis'], 'worksheet-studio': ['LKPD', 'Worksheet Studio: lembar kerja cetak dan daring'] };
  var LAIN = ['learning-media-studio', 'quiz-studio', 'worksheet-studio'];

  function masuk() { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i) || ''; if (/^sb-[a-z0-9]+-auth-token$/.test(k) && localStorage.getItem(k)) return true; } } catch (e) { } return false; }
  function pro() { try { var h = JSON.parse(localStorage.getItem('edu.ruang') || 'null'); return h && Array.isArray(h.apps) ? h.apps : []; } catch (e) { return []; } }
  function buka(slug) { return pro().indexOf(slug) > -1; }
  function nama(slug) { var n = NAMA[slug]; return typeof n === 'string' ? n : n[1].split(':')[0]; }
  function now() {
    if (!/^\/akun\/?/.test(location.pathname)) return '';
    var m = /^#app\/([a-z-]+)/.exec(location.hash || '');
    return m ? m[1] : 'beranda';
  }
  function el(tag, attrs, html) { var e = D.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }

  var nav, sheet, toast, tt;
  function kabar(t) {
    if (!toast) { toast = el('div', { class: 'edu-nav-toast', role: 'status', 'aria-live': 'polite' }); D.body.append(toast); }
    toast.textContent = t; toast.hidden = false;
    clearTimeout(tt); tt = setTimeout(function () { if (toast) toast.hidden = true; }, 3500);
  }
  function kunci(slug, e) {
    if (buka(slug)) return false;
    e.preventDefault();
    kabar(nama(slug) + ' belum termasuk paket akun Anda. Akses mengikuti paket akun Anda.');
    return true;
  }
  function tutup() { if (sheet) { sheet.remove(); sheet = null; var b = nav && nav.querySelector('[data-id="lainnya"]'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } }
  function pilih(btn) {
    if (sheet) { tutup(); return; }
    sheet = el('div', { class: 'edu-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'edu-sheet-t' });
    var box = el('div', { class: 'edu-sheet-box' });
    var hd = el('div', { class: 'edu-sheet-hd' });
    hd.append(el('h2', { id: 'edu-sheet-t' }, 'Modul lainnya'));
    var x = el('button', { type: 'button', class: 'edu-sheet-x', 'aria-label': 'Tutup' }, '<svg ' + S.replace('22', '18').replace('22', '18') + '><path d="M6 6l12 12M18 6 6 18"/></svg>');
    x.addEventListener('click', tutup);
    hd.append(x);
    box.append(hd);
    LAIN.forEach(function (s) {
      var lock = !buka(s);
      var a = el('a', { href: '/akun/#app/' + s, class: 'edu-sheet-a' + (now() === s ? ' on' : '') + (lock ? ' edu-lock' : '') });
      a.append(el('b', {}, NAMA[s][0] + (lock ? ' <span class="edu-lock-i">' + IC.kunci + ' Terkunci</span>' : '')), el('span', {}, NAMA[s][1]));
      a.addEventListener('click', function (e) { if (kunci(s, e)) return; tutup(); });
      box.append(a);
    });
    sheet.append(box);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) tutup(); });
    sheet.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { tutup(); return; }
      if (e.key !== 'Tab') return;
      var fs = sheet.querySelectorAll('button,a[href]'), awal = fs[0], akhir = fs[fs.length - 1], di = D.activeElement;
      if (e.shiftKey ? di === awal || !sheet.contains(di) : di === akhir || !sheet.contains(di)) { e.preventDefault(); (e.shiftKey ? akhir : awal).focus(); }
    });
    D.body.append(sheet);
    btn.setAttribute('aria-expanded', 'true');
    x.focus();
  }
  function build() {
    nav = el('nav', { class: 'edu-nav no-print', 'aria-label': 'Navigasi utama' });
    ITEMS.forEach(function (it) {
      var inner = (it.id === 'hadir' ? '<span class="edu-nav-c">' + IC.hadir + '</span>' : '<span class="edu-nav-i">' + IC[it.id] + '</span>') + '<span class="edu-nav-t">' + it.label + '</span>';
      var n = it.id === 'lainnya' ? el('button', { type: 'button', 'data-id': it.id, 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, inner)
        : el('a', { 'data-id': it.id, href: it.id === 'beranda' ? '/akun/#ruang' : '/akun/#app/' + it.slugs[0] }, inner);
      if (it.id === 'hadir') n.classList.add('edu-nav-hadir');
      if (it.id === 'lainnya') n.addEventListener('click', function () { pilih(n); });
      else if (it.slugs) n.addEventListener('click', function (e) { kunci(it.slugs[0], e); });
      nav.append(n);
    });
    D.body.append(nav);
  }
  function render() {
    var on = masuk();
    H.classList.toggle('edu-nav-on', on);
    if (!on) { if (nav) { nav.remove(); nav = null; } tutup(); return; }
    if (!nav) build();
    var cur = now();
    ITEMS.forEach(function (it) {
      var n = nav.querySelector('[data-id="' + it.id + '"]'), act = it.id === cur || (!!it.slugs && it.slugs.indexOf(cur) > -1);
      if (act) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
      n.classList.toggle('on', act);
      n.classList.toggle('edu-lock', !!it.slugs && it.id !== 'lainnya' && !buka(it.slugs[0]));
    });
  }
  function ketik(e) {
    var t = e.target, on = !!(t && t.closest && t.closest('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]):not([type=range]),textarea,select,[contenteditable=""],[contenteditable="true"]'));
    H.classList.toggle('edu-nav-kb', on && e.type === 'focusin');
  }
  function start() {
    strip(); render();
    addEventListener('hashchange', function () { tutup(); render(); });
    addEventListener('edu-ruang', render);
    addEventListener('storage', function (e) { if (!e.key || e.key === 'edu.ruang' || /auth-token$/.test(e.key)) render(); });
    D.addEventListener('focusin', ketik);
    D.addEventListener('focusout', ketik);
    addEventListener('blur', function () {
      setTimeout(function () {
        var f = D.activeElement, d;
        if (!f || f.tagName !== 'IFRAME') return;
        try { d = f.contentDocument; } catch (e) { return; }
        if (!d || d.eduKetik) return;
        d.eduKetik = 1;
        d.addEventListener('focusin', ketik);
        d.addEventListener('focusout', ketik);
        if (d.activeElement) ketik({ target: d.activeElement, type: 'focusin' });
      }, 0);
    });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
