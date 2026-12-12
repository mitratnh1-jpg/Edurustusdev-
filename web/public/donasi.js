(function () {
  var b = document.getElementById('dn-copy'), n = document.getElementById('dn-rek'), s = document.getElementById('dn-status');
  if (!b || !n) return;
  function manual() { var r = document.createRange(); r.selectNodeContents(n); var x = getSelection(); x.removeAllRanges(); x.addRange(r); s.textContent = 'Nomor sudah dipilih. Salin secara manual.'; }
  b.addEventListener('click', function () {
    if (!navigator.clipboard) return manual();
    navigator.clipboard.writeText(n.textContent).then(function () { s.textContent = 'Nomor rekening tersalin. Terima kasih.'; }, manual);
  });
})();
