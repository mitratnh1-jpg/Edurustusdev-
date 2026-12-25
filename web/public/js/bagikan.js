(function () {
  var d = document;
  function salin(teks) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(teks);
    return new Promise(function (ya, tidak) {
      var t = d.createElement('textarea'); t.value = teks; t.setAttribute('readonly', ''); t.className = 'sr'; d.body.appendChild(t); t.select();
      var bisa = false; try { bisa = d.execCommand('copy'); } catch (e) { bisa = false; }
      t.remove(); if (bisa) ya(); else tidak(new Error('salin'));
    });
  }
  [].forEach.call(d.querySelectorAll('[data-bagikan]'), function (k) {
    var alamat = k.getAttribute('data-alamat'), judul = k.getAttribute('data-judul'), status = k.querySelector('[role=status]'), b = k.querySelector('[data-salin]'), m = k.querySelector('[data-menu]'), teks = b.querySelector('span'), jeda = 0;
    b.hidden = false;
    b.addEventListener('click', function () {
      salin(alamat).then(function () { teks.textContent = 'Tersalin'; status.textContent = 'Tautan sudah disalin.'; }, function () { status.textContent = 'Belum bisa menyalin. Salin alamat ini: ' + alamat; })
        .then(function () { clearTimeout(jeda); jeda = setTimeout(function () { teks.textContent = 'Salin tautan'; if (/sudah/.test(status.textContent)) status.textContent = ''; }, 4000); b.focus(); });
    });
    if (navigator.share && window.matchMedia && matchMedia('(pointer: coarse)').matches) {
      m.hidden = false;
      m.addEventListener('click', function () { navigator.share({ title: judul, url: alamat }).catch(function () { return null; }); });
    }
  });
})();
