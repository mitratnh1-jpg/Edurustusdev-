(function () {
  var d = document, W = window, busy = false;
  var app = false;
  try { var h = location.hostname, q = new URLSearchParams(location.search).get('app'); app = h === 'app.edu.rutusdev.com' || (/^(localhost|127\.0\.0\.1)$/.test(h) && q !== '0' && (q === '1' || sessionStorage.getItem('edu.app') === '1')); } catch (e) { app = false; }
  if (app || W.top !== W || d.querySelector('[data-bot]')) return;
  var ICON = '<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" focusable="false"><path d="M18 10V5" stroke="#1D4ED8" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="4" r="3" fill="#FFC400"/><path d="M4 14a4 4 0 0 1 4-4h22a14 14 0 0 1 14 14v14a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6Z" fill="#1D4ED8"/><rect x="11" y="19" width="6" height="9" rx="3" fill="#fff"/><rect x="23" y="19" width="6" height="9" rx="3" fill="#fff"/><path d="M12 35h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="29" y="30" width="11" height="11" rx="2.5" fill="#FFC400"/></svg>';
  if (!d.querySelector('link[href^="/bot.css"]')) { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = '/bot.css?v=3'; d.head.appendChild(l); }
  var b = d.createElement('button');
  b.type = 'button'; b.className = 'bot-fab no-print'; b.setAttribute('data-bot', ''); b.setAttribute('data-wa', 'https://wa.me/6283180270019');
  b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-label', 'Tanya Asisten Rutusdev Edu'); b.title = 'Tanya Asisten Rutusdev Edu';
  b.innerHTML = '<span class="bot-ico">' + ICON + '</span>';
  function barTop(x, y, seen) {
    var es = d.elementsFromPoint(x, y);
    for (var i = 0; i < es.length; i++) {
      for (var n = es[i]; n && n !== d.body && n !== d.documentElement; n = n.parentElement) {
        if (n === b || seen.has(n)) break;
        seen.add(n);
        var cs = getComputedStyle(n);
        if (cs.position === 'fixed' || cs.position === 'sticky') {
          var r = n.getBoundingClientRect();
          if (r.top > W.innerHeight * 0.55 && r.bottom > W.innerHeight - 90) return r.top + (parseFloat(cs.paddingTop) || 0);
          break;
        }
      }
    }
    return 0;
  }
  function lift() {
    var h = W.innerHeight, x = W.innerWidth - 36, seen = new Set(), top = h;
    [24, 56].forEach(function (dy) { var t = barTop(x, h - dy, seen); if (t && t < top) top = t; });
    var off = h - top;
    b.style.bottom = off > 0 ? 'calc(' + Math.round(off + 12) + 'px + env(safe-area-inset-bottom))' : '';
  }
  var raf = 0, tm, letak = new WeakMap();
  function gulir(ev) {
    var t = ev.target === d ? d.scrollingElement : ev.target;
    if (!t || t.scrollTop === undefined || t.clientHeight < W.innerHeight * 0.5) return;
    var kini = t.scrollTop, dulu = letak.has(t) ? letak.get(t) : 0;
    if (Math.abs(kini - dulu) < 8) return;
    letak.set(t, kini);
    b.classList.toggle('bot-sembunyi', kini > dulu && kini > 40);
  }
  function soon() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; lift(); }); }
  function later() { clearTimeout(tm); tm = setTimeout(lift, 350); }
  b.addEventListener('click', function (ev) {
    ev.preventDefault();
    if (W.EduBot) { W.EduBot.toggle(b); return; }
    if (busy) return; busy = true;
    var s = d.createElement('script'); s.src = '/bot.js?v=1'; s.defer = true;
    s.onload = function () { if (W.EduBot) W.EduBot.toggle(b); };
    s.onerror = function () { busy = false; W.open(b.getAttribute('data-wa'), '_blank', 'noopener'); };
    d.head.appendChild(s);
  });
  function vis() { var h = location.pathname.indexOf('/akun') === 0 && /^#app\//.test(location.hash); b.hidden = h; if (h && W.EduBot && b.getAttribute('aria-expanded') === 'true') W.EduBot.toggle(b); }
  function run() { d.body.appendChild(b); vis(); W.addEventListener('hashchange', vis); lift(); W.addEventListener('resize', later); W.addEventListener('load', lift); d.addEventListener('scroll', gulir, { passive: true, capture: true }); d.addEventListener('scroll', soon, { passive: true, capture: true }); d.addEventListener('click', later, true); setTimeout(lift, 1200); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', run); else run();
})();
