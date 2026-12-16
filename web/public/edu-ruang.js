(function () {
  'use strict';
  var APPS = { 'lesson-planner': '/tools/lesson-planner/', 'quiz-studio': '/tools/quiz-studio/', 'worksheet-studio': '/tools/worksheet-studio/', 'assessment-studio': '/tools/assessment-studio/', 'learning-media-studio': '/tools/learning-media-studio/', 'hadir': '/tools/hadir/', 'sadira': '/tools/sadira/pro/' };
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
  var FREE = APP !== 'hadir' && location.pathname.indexOf('/tools/sadira/pro/') !== 0;
  var PL = { 'lesson-planner': 'lesson', 'quiz-studio': 'quiz', 'worksheet-studio': 'worksheet', 'assessment-studio': 'assess', 'learning-media-studio': 'media' };
  var made = null;
  function host() {
    var fs = document.querySelectorAll('footer'), f = null;
    for (var i = fs.length - 1; i >= 0; i--) if (fs[i] !== made && !fs[i].closest('main,dialog,[role="dialog"],#out,.ws-pv')) { f = fs[i]; break; }
    return f;
  }
  function cta(last) {
    if (window.EDU_RUANG) return;
    var f = host(), old = document.querySelector('.edu-cta');
    if (!f && made && document.body.contains(made)) return;
    if (old && f && old.parentNode === f) return;
    if (!f && !last) return;
    if (old) old.remove();
    if (made && f) { made.remove(); made = null; }
    if (!f) { made = f = document.createElement('footer'); f.className = 'edu-cta-ft'; document.body.appendChild(f); }
    var d = document.createElement('p'), t = document.createElement('span'), a = document.createElement('a');
    d.className = 'edu-cta edu-free no-print';
    t.textContent = 'Ingin lebih mudah dan praktis? Beli paket PRO!';
    a.href = '/akun/?next=' + encodeURIComponent(ROOT) + (PL[APP] ? '&pilih=' + PL[APP] : '');
    a.textContent = 'Akses PRO';
    d.appendChild(t); d.appendChild(a);
    var bg = getComputedStyle(f).backgroundColor, m = bg && bg.match(/[\d.]+/g);
    if (!m || (m.length > 3 && Number(m[3]) === 0) || (Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000 > 140) d.className += ' edu-cta-l';
    f.appendChild(d);
  }
  if (FREE && !top && window.top === window) {
    var run = function () {
      var q = false, ready = false;
      cta(false);
      new MutationObserver(function () {
        if (q) return;
        q = true;
        requestAnimationFrame(function () { q = false; cta(ready); });
      }).observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { ready = true; cta(true); }, 2500);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }
  if (top) {
    window.EDU_RUANG = true;
    document.documentElement.classList.add('edu-ruang');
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
  if (window.top !== window || location.search || location.hash || location.pathname !== ROOT) return;
  try {
    var h = JSON.parse(localStorage.getItem('edu.ruang') || 'null');
    if (!h || !h.apps || h.apps.indexOf(APP) < 0 || Date.now() - Number(h.at || 0) > 2592e6) return;
    var ok = false;
    for (var i = 0; i < localStorage.length; i++) if (/^sb-[a-z0-9]{20}-auth-token$/.test(localStorage.key(i) || '')) { ok = true; break; }
    if (ok) location.replace('/akun/#app/' + APP);
  } catch (e) { return; }
})();
