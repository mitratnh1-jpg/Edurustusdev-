(function () {
  var K = window.Kit, h = K.h, KEY = 'edu.assessmentstudio.v1', root = K.$('#app'), tab = 'kisi';
  var S = K.load(KEY, null) || { judul: '', kisi: [], rubrik: { judul: '', levels: ['Sangat baik (4)', 'Baik (3)', 'Cukup (2)', 'Perlu bimbingan (1)'], rows: [] }, rekap: { kkm: 75, rows: [] } };
  var LV = ['C1 Mengingat', 'C2 Memahami', 'C3 Menerapkan', 'C4 Menganalisis', 'C5 Mengevaluasi', 'C6 Mencipta'], BENTUK = ['Pilihan ganda', 'Benar/Salah', 'Isian singkat', 'Uraian', 'Praktik/unjuk kerja', 'Produk/proyek'];
  function persist() { K.save(KEY, S); K.started(); }
  function inp(obj, key, o) { o = o || {}; var e = o.options ? h('select', {}, o.options.map(function (x) { return h('option', { value: x }, x); })) : h('input', { type: o.type || 'text' }); e.value = obj[key] == null ? '' : obj[key]; e.setAttribute('aria-label', o.label || key); e.addEventListener('input', function () { obj[key] = o.type === 'number' ? (e.value === '' ? '' : Number(e.value)) : e.value; persist(); if (o.after) o.after(); }); return e; }
  function tbl(head, rows) { return h('div', { class: 'tblw', style: null }, h('table', {}, h('thead', {}, h('tr', {}, head.map(function (x) { return h('th', { scope: 'col' }, x); }))), h('tbody', {}, rows))); }
  function del(arr, i) { return K.btn('Hapus', function () { arr.splice(i, 1); persist(); draw(); }); }

  function kisi() {
    var rows = S.kisi.map(function (r, i) { return h('tr', {}, h('td', {}, inp(r, 'cp', { label: 'Materi' })), h('td', {}, inp(r, 'ind', { label: 'Indikator' })), h('td', {}, inp(r, 'lvl', { options: LV, label: 'Level' })), h('td', {}, inp(r, 'bentuk', { options: BENTUK, label: 'Bentuk' })), h('td', {}, inp(r, 'no', { label: 'No. soal' })), h('td', {}, inp(r, 'bobot', { type: 'number', label: 'Bobot' })), h('td', {}, del(S.kisi, i))); });
    return [h('p', { class: 'muted' }, 'Petakan materi, indikator, level kognitif, bentuk soal, nomor, dan bobot.'), S.kisi.length ? tbl(['Materi / CP', 'Indikator', 'Level', 'Bentuk soal', 'No.', 'Bobot', ''], rows) : h('p', { class: 'muted' }, 'Belum ada baris.'),
      h('div', { class: 'acts' }, K.btn('+ Tambah baris', function () { S.kisi.push({ cp: '', ind: '', lvl: LV[0], bentuk: BENTUK[0], no: '', bobot: '' }); persist(); draw(); }), K.btn('Cetak / unduh HTML', function () { exportDoc('kisi'); })),
      (function () { var t = S.kisi.reduce(function (a, r) { return a + (Number(r.bobot) || 0); }, 0); return h('p', { class: t && t !== 100 ? 'bad' : 'muted' }, 'Total bobot: ' + t + (t && t !== 100 ? ' (disarankan 100)' : '')); })()];
  }
  function rubrik() {
    var R = S.rubrik, head = ['Kriteria'].concat(R.levels).concat(['']);
    var rows = R.rows.map(function (r, i) { return h('tr', {}, h('td', {}, inp(r, 'k', { label: 'Kriteria' })), [0, 1, 2, 3].map(function (k) { var e = h('textarea', { rows: 3, 'aria-label': 'Deskripsi ' + R.levels[k] }); e.value = r.d[k] || ''; e.addEventListener('input', function () { r.d[k] = e.value; persist(); }); return h('td', {}, e); }), h('td', {}, del(R.rows, i))); });
    var lv = h('div', { class: 'rowx' }, h('b', {}, 'Nama tingkat capaian'), R.levels.map(function (_, k) { return inp(R.levels, k, { label: 'Tingkat ' + (k + 1), after: draw }); }));
    return [h('div', { class: 'fld' }, h('label', {}, 'Judul rubrik'), inp(R, 'judul', { label: 'Judul rubrik' })), h('details', {}, h('summary', {}, 'Ubah nama tingkat'), lv), R.rows.length ? tbl(head, rows) : h('p', { class: 'muted' }, 'Belum ada kriteria.'),
      h('div', { class: 'acts' }, K.btn('+ Tambah kriteria', function () { R.rows.push({ k: '', d: ['', '', '', ''] }); persist(); draw(); }), K.btn('Cetak / unduh HTML', function () { exportDoc('rubrik'); }))];
  }
  function stats() {
    var v = S.rekap.rows.map(function (r) { return r.s; }).filter(function (x) { return x !== '' && x != null && !isNaN(x) && x >= 0 && x <= 100; }).map(Number), n = v.length, kkm = Number(S.rekap.kkm) || 0;
    if (!n) return null; var sum = v.reduce(function (a, b) { return a + b; }, 0), t = v.filter(function (x) { return x >= kkm; }).length;
    var bins = [['< 60', 0, 59.999], ['60–69', 60, 69.999], ['70–79', 70, 79.999], ['80–89', 80, 89.999], ['90–100', 90, 100]].map(function (b) { return [b[0], v.filter(function (x) { return x >= b[1] && x <= b[2]; }).length]; });
    return { n: n, mean: sum / n, max: Math.max.apply(null, v), min: Math.min.apply(null, v), tuntas: t, pct: t / n * 100, bins: bins };
  }
  function rekap() {
    var R = S.rekap, st = stats(), box = h('div', {});
    function renderStats() { box.textContent = ''; var s = stats(); if (!s) return box.append(h('p', { class: 'muted' }, 'Masukkan nilai 0–100 untuk melihat statistik.')); box.append(h('div', { class: 'stat' }, [['Jumlah', s.n], ['Rata-rata', s.mean.toFixed(1)], ['Tertinggi', s.max], ['Terendah', s.min], ['Tuntas', s.tuntas + ' (' + s.pct.toFixed(0) + '%)']].map(function (x) { return h('div', {}, h('b', {}, x[1]), x[0]); })), h('p', {}, 'Sebaran: ' + s.bins.map(function (b) { return b[0] + ' → ' + b[1]; }).join(' · '))); }
    var rows = R.rows.map(function (r, i) { return h('tr', {}, h('td', {}, inp(r, 'n', { label: 'Inisial / no. absen' })), h('td', {}, inp(r, 's', { type: 'number', label: 'Nilai', after: renderStats })), h('td', {}, del(R.rows, i))); });
    var paste = h('textarea', { rows: 4, placeholder: 'Tempel dari spreadsheet: inisial/nomor absen, lalu nilai (dipisah tab, ; atau koma)', 'aria-label': 'Tempel data' });
    renderStats();
    return [h('p', { class: 'privacy' }, 'Gunakan inisial atau nomor absen, bukan nama lengkap. Data hanya di peramban ini dan bukan arsip resmi.'), h('div', { class: 'fld' }, h('label', {}, 'KKM / batas ketuntasan'), inp(R, 'kkm', { type: 'number', label: 'KKM', after: renderStats })), R.rows.length ? tbl(['Inisial / No. absen', 'Nilai (0–100)', ''], rows) : h('p', { class: 'muted' }, 'Belum ada data.'), box,
      h('div', { class: 'acts' }, K.btn('+ Tambah baris', function () { R.rows.push({ n: '', s: '' }); persist(); draw(); }), K.btn('Unduh CSV', function () { var c = 'identitas,nilai,status\n' + R.rows.map(function (r) { var id = String(r.n).replace(/"/g, '""'), ok = r.s !== '' && Number(r.s) >= (Number(R.kkm) || 0); return '"' + (/^[=+\-@]/.test(id) ? "'" + id : id) + '",' + r.s + ',' + (r.s === '' ? '' : ok ? 'tuntas' : 'belum tuntas'); }).join('\n'); K.download('rekap-nilai.csv', 'text/csv', c); K.ev('document_exported'); })),
      h('div', { class: 'fld' }, h('label', {}, 'Impor cepat'), paste, K.btn('Tambahkan dari teks', function () { paste.value.split('\n').forEach(function (l) { var p = l.split(/\t|;|,/); if (p.length >= 2 && p[0].trim()) R.rows.push({ n: p[0].trim().slice(0, 40), s: Number(String(p[1]).replace(',', '.')) }); }); paste.value = ''; persist(); draw(); }))];
  }
  function exportDoc(kind) {
    var b;
    if (kind === 'kisi') b = '<h1>Kisi-kisi ' + K.esc(S.judul || '') + '</h1><table><thead><tr><th>Materi / CP</th><th>Indikator</th><th>Level</th><th>Bentuk</th><th>No.</th><th>Bobot</th></tr></thead><tbody>' + S.kisi.map(function (r) { return '<tr>' + [r.cp, r.ind, r.lvl, r.bentuk, r.no, r.bobot].map(function (x) { return '<td>' + K.esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    else b = '<h1>' + K.esc(S.rubrik.judul || 'Rubrik penilaian') + '</h1><table><thead><tr><th>Kriteria</th>' + S.rubrik.levels.map(function (l) { return '<th>' + K.esc(l) + '</th>'; }).join('') + '</tr></thead><tbody>' + S.rubrik.rows.map(function (r) { return '<tr><td>' + K.esc(r.k) + '</td>' + r.d.map(function (x) { return '<td>' + K.esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    K.download(kind + '.html', 'text/html', K.docShell(kind === 'kisi' ? 'Kisi-kisi' : 'Rubrik', b)); K.ev('document_exported');
  }
  function draw() {
    root.textContent = '';
    var tabs = h('div', { class: 'tabs', role: 'tablist' }, [['kisi', 'Kisi-kisi'], ['rubrik', 'Rubrik'], ['rekap', 'Rekap nilai']].map(function (t) { return h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === t[0]), onclick: function () { tab = t[0]; draw(); } }, t[1]); }));
    var j = h('div', { class: 'fld' }, h('label', {}, 'Judul asesmen (mis. mata pelajaran dan kelas)'), inp(S, 'judul', { label: 'Judul' }));
    root.append(h('h2', {}, 'Assessment Studio'), j, tabs, tab === 'kisi' ? kisi() : tab === 'rubrik' ? rubrik() : rekap(),
      h('div', { class: 'acts' }, K.btn('Hapus data', function () { if (confirm('Hapus semua data asesmen di peramban ini?')) { K.clear(KEY); location.reload(); } })), K.note());
  }
  draw();
})();
