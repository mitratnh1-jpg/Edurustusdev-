(function () {
  var app = false;
  try { app = location.hostname === 'app.edu.rutusdev.com' || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && sessionStorage.getItem('edu.app') === '1'); } catch (e) { app = false; }
  if (!app) return;
  document.documentElement.classList.add('edu-app');
  function run() { document.querySelectorAll('a[href^="https://rutusdev.com"],a[href^="http://rutusdev.com"],a[href^="https://www.rutusdev.com"]').forEach(function (a) { a.remove(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
