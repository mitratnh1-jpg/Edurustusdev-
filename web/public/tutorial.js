(function () {
  var d = document.getElementById('tut'), o = document.getElementById('tut-open');
  if (!d || !o || !d.showModal) return;
  o.addEventListener('click', function () { d.showModal(); d.querySelector('.tut-body').scrollTop = 0; });
  d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
})();
