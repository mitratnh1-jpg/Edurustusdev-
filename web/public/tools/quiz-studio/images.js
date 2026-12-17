(function (root) {
  var QS = root.QS, M = {}, failed = {};
  function magic(b) { return (b[0] === 255 && b[1] === 216 && b[2] === 255) || (b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71) || (String.fromCharCode.apply(null, b.slice(0, 4)) === 'RIFF' && String.fromCharCode.apply(null, b.slice(8, 12)) === 'WEBP'); }
  function load(file) {
    return new Promise(function (ok, no) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { URL.revokeObjectURL(u); ok(i); }; i.onerror = function () { URL.revokeObjectURL(u); no(new Error('Gambar tidak dapat dibaca.')); }; i.src = u; });
  }
  M.compress = function (file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10e6) return Promise.reject(new Error('Pilih JPG, PNG, atau WebP maksimal 10 MB.'));
    return file.slice(0, 12).arrayBuffer().then(function (a) { if (!magic(new Uint8Array(a))) throw new Error('Isi berkas bukan gambar JPG, PNG, atau WebP.'); return load(file); }).then(function (img) {
      if (img.width * img.height > 4e7) throw new Error('Resolusi gambar terlalu besar.');
      var w = Math.min(1280, img.width), c = document.createElement('canvas');
      for (; w >= 64; w = Math.floor(w * 0.8)) {
        c.width = w; c.height = Math.max(1, Math.round(img.height * w / img.width));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        for (var q = 0.85; q >= 0.55; q -= 0.15) { var d = c.toDataURL('image/webp', q); if (d.indexOf('data:image/webp') !== 0) d = c.toDataURL('image/jpeg', q); if (QS.imageBytes(d) <= QS.IMAGE_MAX) return d; }
      }
      throw new Error('Gambar tidak bisa dikecilkan sampai 200 KB.');
    });
  };
  M.pro = function () { return !!(root.EDU_RUANG && root.EDU_CLOUD && typeof root.EDU_CLOUD.image === 'function'); };
  M.broken = function (qz) { var n = 0; QS.images(qz).forEach(function (i) { if (failed[i.src]) n++; }); return n; };

  M.editor = function (owner, K, qz, changed) {
    var h = K.h, box = h('div', { class: 'qs-imged' }), note = h('small', { class: 'muted', 'aria-live': 'polite' });
    function set(src) {
      var old = owner.image ? QS.imageBytes(owner.image.src) : 0;
      if (QS.imageTotal(qz) - old + QS.imageBytes(src) > QS.IMAGE_TOTAL) { note.textContent = 'Total gambar lokal melebihi 10 MB.'; return; }
      owner.image = { src: src, caption: owner.image ? owner.image.caption : '', pos: owner.image ? owner.image.pos : 'after', size: owner.image ? owner.image.size : 'm' }; changed(); paint();
    }
    function pick(key, label, opts) {
      var s = h('select', { 'aria-label': label }, opts.map(function (o) { return h('option', { value: o[0] }, o[1]); })); s.value = owner.image[key];
      s.addEventListener('change', function () { owner.image[key] = s.value; changed(); }); return s;
    }
    function paint() {
      box.textContent = ''; var im = owner.image, file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'sr', 'aria-label': 'Unggah gambar' });
      var link = h('input', { type: 'url', placeholder: 'Tautan Google Drive atau https://...', 'aria-label': 'Tautan gambar' });
      var cloud = M.pro();
      file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; file.value = ''; note.textContent = cloud ? 'Mengompres dan mengunggah...' : 'Mengompres...'; (cloud ? root.EDU_CLOUD.image(f) : M.compress(f)).then(function (d) { note.textContent = ''; set(d); }, function (e) { note.textContent = e.message; }); });
      if (im) {
        var info = h('small', { class: 'muted' }, /^data:/.test(im.src) ? 'Gambar lokal, ' + Math.ceil(QS.imageBytes(im.src) / 1024) + ' KB' : /\/media\/edu\//.test(im.src) ? 'Tersimpan di cloud akun Anda' : 'Tautan eksternal, murid perlu internet');
        var prev = h('img', { src: im.src, alt: 'Pratinjau gambar', class: 'qs-thumb', referrerpolicy: 'no-referrer' });
        prev.addEventListener('error', function () { failed[im.src] = 1; info.textContent = 'Gagal dimuat. Periksa tautan dan izin berbagi.'; });
        prev.addEventListener('load', function () { delete failed[im.src]; });
        var cap = h('input', { type: 'text', maxlength: 200, placeholder: 'Keterangan gambar (opsional)', 'aria-label': 'Keterangan gambar' }); cap.value = im.caption; cap.addEventListener('input', function () { im.caption = cap.value; changed(); });
        box.append(prev, info, cap, h('div', { class: 'acts' }, pick('size', 'Ukuran', [['s', 'Kecil'], ['m', 'Sedang'], ['l', 'Lebar penuh']]), owner.prompt == null ? null : pick('pos', 'Posisi', [['before', 'Sebelum pertanyaan'], ['after', 'Sesudah pertanyaan']]), K.btn('Hapus gambar', function () { delete owner.image; changed(); paint(); })));
      }
      if (cloud) { box.append(h('div', { class: 'acts' }, K.btn(im ? 'Ganti dari perangkat' : 'Unggah gambar', function () { file.click(); }), file), h('small', { class: 'muted' }, 'Gambar dikompres maksimal lalu disimpan di cloud akun Anda.'), note); return; }
      box.append(h('div', { class: 'acts' }, K.btn(im ? 'Ganti dari perangkat' : 'Unggah gambar', function () { file.click(); }), file, link, K.btn('Pakai tautan', function () { var u = QS.imageUrl(link.value); if (!u) { note.textContent = 'Gunakan tautan https publik, atau tautan berkas Google Drive.'; return; } note.textContent = ''; set(u); })), note);
    }
    paint();
    var d = h('details', {}, h('summary', {}, owner.image ? 'Gambar (terpasang)' : 'Tambah gambar'), box); d.open = !!owner.image; return d;
  };
  root.QSImages = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
