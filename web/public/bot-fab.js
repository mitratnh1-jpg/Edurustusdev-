(function () {
  var d = document, W = window, busy = false;
  if (W.top !== W || d.querySelector('[data-bot]')) return;
  var ICON = '<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" focusable="false"><path d="M18 10V5" stroke="#1D4ED8" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="4" r="3" fill="#FFC400"/><path d="M4 14a4 4 0 0 1 4-4h22a14 14 0 0 1 14 14v14a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6Z" fill="#1D4ED8"/><rect x="11" y="19" width="6" height="9" rx="3" fill="#fff"/><rect x="23" y="19" width="6" height="9" rx="3" fill="#fff"/><path d="M12 35h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="29" y="30" width="11" height="11" rx="2.5" fill="#FFC400"/></svg>';
  if (!d.querySelector('link[href^="/bot.css"]')) { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = '/bot.css?v=1'; d.head.appendChild(l); }
  var b = d.createElement('button');
  b.type = 'button'; b.className = 'bot-fab no-print'; b.setAttribute('data-bot', ''); b.setAttribute('data-wa', 'https://wa.me/6283180270019');
  b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-label', 'Tanya Asisten Rutusdev Edu'); b.title = 'Tanya Asisten Rutusdev Edu';
  b.innerHTML = '<span class="bot-ico">' + ICON + '</span>';
  function lift() {
    var off = 0, x = W.innerWidth - 36, y = W.innerHeight - 6;
    b.style.visibility = 'hidden';
    var e = d.elementFromPoint(x, y);
    b.style.visibility = '';
    for (; e && e !== d.body && e !== d.documentElement; e = e.parentElement) {
      var p = getComputedStyle(e).position;
      if (p === 'fixed' || p === 'sticky') { var tp = e.getBoundingClientRect().top; if (tp > W.innerHeight * 0.6) off = W.innerHeight - tp; break; }
    }
    b.style.bottom = off ? 'calc(' + Math.round(off + 12) + 'px + env(safe-area-inset-bottom))' : '';
  }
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
  function run() { d.body.appendChild(b); vis(); W.addEventListener('hashchange', vis); lift(); var t; W.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(lift, 200); }); W.addEventListener('load', lift); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', run); else run();
})();
