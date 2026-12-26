(function () {
  'use strict';
  var APPS = { 'lesson-planner': '/tools/lesson-planner/', 'quiz-studio': '/tools/quiz-studio/', 'worksheet-studio': '/tools/worksheet-studio/', 'assessment-studio': '/tools/assessment-studio/', 'learning-media-studio': '/tools/learning-media-studio/', 'game-studio': '/tools/game-studio/', 'hadir': '/tools/hadir/', 'sadira': '/tools/sadira/pro/' };
  var me = document.currentScript, APP = me && me.getAttribute('data-app'), ROOT = APPS[APP];
  if (!ROOT) return;
  var top = null;
  try { if (window.top !== window && window.top.location.origin === location.origin && window.top.location.pathname.indexOf('/akun') === 0) top = window.top; } catch (e) { top = null; }
  function slugOf(path) { for (var k in APPS) if (path === APPS[k] || path === APPS[k] + 'index.html') return k; return ''; }
  if (!document.querySelector('link[href="/edu-head.css"]')) {
    var st = document.createElement('link');
    st.rel = 'stylesheet'; st.href = '/edu-head.css';
    document.head.appendChild(st);
  }
  var APPH = false;
  try { APPH = location.hostname === 'app.edu.rutusdev.com' || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && sessionStorage.getItem('edu.app') === '1'); } catch (e) { APPH = false; }
  if (APPH) document.documentElement.classList.add('edu-app');
  var FREE = APP !== 'hadir' && location.pathname.indexOf('/tools/sadira/pro/') !== 0;
  var PL = { 'lesson-planner': 'lesson', 'quiz-studio': 'quiz', 'worksheet-studio': 'worksheet', 'assessment-studio': 'assess', 'learning-media-studio': 'media', 'game-studio': 'guru' };
  var made = null, old = null;
  var HEART = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
  var CODE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></svg>';
  function host() {
    var fs = document.querySelectorAll('footer'), f = null;
    for (var i = fs.length - 1; i >= 0; i--) if (fs[i] !== made && !fs[i].closest('main,dialog,[role="dialog"],#out,.ws-pv,.edu-ft')) { f = fs[i]; break; }
    return f;
  }
  function build() {
    var f = document.createElement('footer');
    f.className = 'edu-ft no-print';
    f.innerHTML = '<div class="edu-ft-in"><img class="edu-ft-logo" src="/logo-rutusdev-edu-dark.png" alt="Rutusdev Edu" width="150" height="32" loading="lazy" decoding="async">' +
      '<p class="edu-ft-txt">Versi Free mandiri. Dibuat untuk membantu kemudahan administrasi guru Indonesia. Aplikasi open source ini gratis digunakan (free to use). <a href="/privacy/">Kebijakan privasi</a></p>' +
      '<a class="edu-ft-don" href="/donasi/" target="_blank" rel="noopener">' + HEART + 'Free to donate <span aria-hidden="true">→</span></a>' +
      '<a class="edu-ft-dev" href="https://rutusdev.com" target="_blank" rel="noopener noreferrer">' + CODE + '<span>developed by @hndx07</span></a></div>' +
      '<p class="edu-cta"><span>Ingin lebih mudah dan praktis? Coba paket PRO gratis!</span><a href="/akun/?next=' + encodeURIComponent(ROOT) + (PL[APP] ? '&amp;pilih=' + PL[APP] : '') + '">Coba PRO gratis</a></p>';
    return f;
  }
  function cta() {
    if (window.EDU_RUANG) return;
    var f = host();
    if (f && f !== old) {
      if (old) old.classList.remove('edu-ft-old');
      old = f;
      f.classList.add('edu-ft-old');
      if (made) made.remove();
      made = build();
      var mb = parseFloat(getComputedStyle(f).marginBottom) || 0;
      if (mb > 24) made.style.marginBottom = mb + 'px';
      f.parentNode.insertBefore(made, f.nextSibling);
      return;
    }
    if (f && !f.classList.contains('edu-ft-old')) f.classList.add('edu-ft-old');
    if (made && document.body.contains(made)) return;
    made = build();
    if (f) f.parentNode.insertBefore(made, f.nextSibling); else document.body.appendChild(made);
  }
  if (FREE && !APPH && !top && window.top === window && !(APP === 'game-studio' && /^#(main=|tugas=|ekspedisi)/.test(location.hash))) {
    var run = function () {
      var q = false;
      document.documentElement.classList.add('edu-free-ft');
      cta();
      new MutationObserver(function () {
        if (q) return;
        q = true;
        requestAnimationFrame(function () { q = false; cta(); });
      }).observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }
  if (top) {
    window.EDU_RUANG = true;
    document.documentElement.classList.add('edu-ruang');
    if (APP !== 'sadira') document.documentElement.classList.add('edu-app-top');
    if (APP !== 'sadira' && !APPH) document.documentElement.classList.add('edu-web-top');
    document.addEventListener('click', function (ev) {
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
      var u;
      try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
      if (!/^https?:$/.test(u.protocol)) return;
      if (u.origin === location.origin && u.pathname.indexOf(ROOT) === 0 && !(APP !== 'sadira' && u.pathname.indexOf('/tools/sadira/pro/') === 0)) return;
      ev.preventDefault();
      var s = u.origin === location.origin ? slugOf(u.pathname) : '';
      if (u.origin !== location.origin) { window.open(u.href, '_blank', 'noopener'); return; }
      top.location.href = s ? '/akun/#app/' + s : u.href;
    }, true);
    return;
  }
  var PRO = false;
  try { var ph = JSON.parse(localStorage.getItem('edu.ruang') || 'null'); PRO = !!(ph && ph.apps && ph.apps.length && Date.now() - Number(ph.at || 0) <= 2592e6); } catch (e) { PRO = false; }
  if (!APPH && !PRO && window.top === window && !document.querySelector('script[src="/bot-fab.js"]') && !location.hash && (!location.search || location.search === '?mandiri')) {
    var bf = document.createElement('script');
    bf.src = '/bot-fab.js'; bf.defer = true;
    document.head.appendChild(bf);
  }
  if (window.top !== window || location.search || location.hash || location.pathname !== ROOT) return;
  try {
    var h = JSON.parse(localStorage.getItem('edu.ruang') || 'null');
    if (!h || !h.apps || h.apps.indexOf(APP) < 0 || Date.now() - Number(h.at || 0) > 2592e6) return;
    var ok = false;
    for (var i = 0; i < localStorage.length; i++) if (/^sb-[a-z0-9]{20}-auth-token$/.test(localStorage.key(i) || '')) { ok = true; break; }
    if (ok) location.replace('/akun/#app/' + APP);
  } catch (e) { return; }
})();
