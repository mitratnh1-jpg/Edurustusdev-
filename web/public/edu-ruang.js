(function () {
  'use strict';
  var APPS = { 'lesson-planner': '/tools/lesson-planner/', 'quiz-studio': '/tools/quiz-studio/', 'worksheet-studio': '/tools/worksheet-studio/', 'assessment-studio': '/tools/assessment-studio/', 'learning-media-studio': '/tools/learning-media-studio/', 'hadir': '/tools/hadir/', 'sadira': '/tools/sadira/pro/' };
  var me = document.currentScript, APP = me && me.getAttribute('data-app'), ROOT = APPS[APP];
  if (!ROOT) return;
  var top = null;
  try { if (window.top !== window && window.top.location.origin === location.origin && window.top.location.pathname.indexOf('/akun') === 0) top = window.top; } catch (e) { top = null; }
  function slugOf(path) { for (var k in APPS) if (path === APPS[k] || path === APPS[k] + 'index.html') return k; return ''; }
  var st = document.createElement('style');
  st.textContent = '.edu-ruang .edu-free,.edu-ruang a[href^="/donasi"],.edu-ruang a[href*="/donasi/"],.edu-ruang [data-donasi]{display:none!important}html:not(.edu-ruang) .edu-pro{display:none!important}'
    + '.edu-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 12px;padding:7px 12px;background:#080B14;color:#e5e7eb;font:500 12px/1.4 system-ui,sans-serif;text-align:center}'
    + '.edu-bar b{color:#fff;letter-spacing:.06em;border:1px solid #4b5563;border-radius:4px;padding:1px 6px;font-size:11px}.edu-bar a{color:#7dd3fc;text-decoration:underline;text-underline-offset:2px}.edu-bar a:hover{color:#fff}@media print{.edu-bar{display:none!important}}';
  document.head.appendChild(st);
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
  if (APP !== 'sadira') {
    var bar = function () {
      if (document.querySelector('.edu-bar')) return;
      var d = document.createElement('div'), b = document.createElement('b'), t = document.createElement('span'), a = document.createElement('a');
      d.className = 'edu-bar no-print'; d.setAttribute('role', 'note');
      b.textContent = 'FREE';
      t.textContent = APP === 'hadir' ? 'Versi Free mandiri: maksimal 2 kelas.' : 'Versi Free mandiri: data hanya tersimpan di perangkat ini.';
      a.href = '/akun/?next=' + encodeURIComponent(ROOT); a.textContent = 'Lihat paket PRO terintegrasi';
      d.append(b, t, a); document.body.insertBefore(d, document.body.firstChild);
    };
    if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
  }
  try {
    var h = JSON.parse(localStorage.getItem('edu.ruang') || 'null');
    if (!h || !h.apps || h.apps.indexOf(APP) < 0 || Date.now() - Number(h.at || 0) > 2592e6) return;
    var ok = false;
    for (var i = 0; i < localStorage.length; i++) if (/^sb-[a-z0-9]{20}-auth-token$/.test(localStorage.key(i) || '')) { ok = true; break; }
    if (ok) location.replace('/akun/#app/' + APP);
  } catch (e) { return; }
})();
