(function () {
  'use strict';
  var P = null;
  try { if (window.parent !== window && window.parent.location.origin === location.origin && window.parent.EDU_TEMPLATE) P = window.parent.EDU_TEMPLATE; } catch (e) { P = null; }
  function css() { if (document.getElementById('etp-css')) return; var s = document.createElement('link'); s.id = 'etp-css'; s.rel = 'stylesheet'; s.href = '/edu-template.css'; document.head.appendChild(s); }
  function h(t, a, kids) { var e = document.createElement(t); for (var k in a || {}) { if (k === 'text') e.textContent = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else e.setAttribute(k, a[k]); } (kids || []).forEach(function (c) { if (c != null) e.append(c); }); return e; }
  function normal(x) { return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  var KONSEP = { kelas: 'Interaksi Kelas', biasa: 'Slide biasa' };
  var JENJ = { SD: 'SD/MI', SMP: 'SMP/MTs', SMA: 'SMA', MA: 'MA', SMK: 'SMK/MAK' }, URUT = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  function opsi(sel, semua, nama, isi) { var v = sel.value; sel.textContent = ''; sel.append(h('option', { value: '', text: semua })); isi.forEach(function (x) { sel.append(h('option', { value: x, text: nama(x) })); }); sel.value = isi.indexOf(v) > -1 ? v : ''; }
  function panel(app, pakai, lokal, atur) {
    css();
    var id = 'etp-' + Math.random().toString(36).slice(2, 8);
    var q = h('input', { type: 'search', id: id + '-q', placeholder: 'Contoh: pecahan kelas IV, fotosintesis, otomotif', autocomplete: 'off' }), jj = h('select', { id: id + '-j' }), kl = h('select', { id: id + '-k' }), mp = h('select', { id: id + '-m' }), ks = h('select', { id: id + '-s' });
    var lbKs = h('label', { for: id + '-s', hidden: '' }, ['Jenis slide', ks]), pilihKs = KONSEP[(atur || {}).konsep] ? atur.konsep : '';
    var n = h('p', { class: 'etp-n', role: 'status', 'aria-live': 'polite' }), ul = h('ul', { class: 'etp-l' }), more = h('button', { type: 'button', class: 'etp-m', text: 'Tampilkan lebih banyak', hidden: '' }), err = h('p', { class: 'etp-e', role: 'alert' });
    var root = h('div', { class: 'etp' }, [
      h('div', { class: 'etp-f' }, [h('label', { class: 'etp-q', for: id + '-q' }, ['Cari template', q]), lbKs, h('label', { for: id + '-j' }, ['Jenjang', jj]), h('label', { for: id + '-k' }, ['Kelas', kl]), h('label', { for: id + '-m' }, ['Mata pelajaran', mp])]),
      n, err, ul, more]);
    var data = null, tampil = 12;
    var lok = (lokal || []).map(function (t, i) { return { key: 'lokal-' + i, title: t.title, level: t.level || 'Umum', mapel: '', jenj: '', kelas: '', desc: t.desc || '', cari: normal(t.title + ' ' + t.desc + ' ' + t.level), pick: t.pick }; });
    function cocok(t, abai) {
      var tk = normal(q.value).split(' ').filter(Boolean);
      return (abai === 'j' || !jj.value || t.jenj === jj.value) && (abai === 'k' || !kl.value || t.kelas === kl.value) && (abai === 'm' || !mp.value || t.mapel === mp.value) && (abai === 's' || !pilihKs || !t.konsep || t.konsep === pilihKs) &&
        tk.every(function (k) { return k.length <= 3 ? (' ' + t.cari + ' ').indexOf(' ' + k + ' ') > -1 : (' ' + t.cari).indexOf(' ' + k) > -1; });
    }
    function uniq(abai, f) { var o = []; data.forEach(function (t) { var v = t[f]; if (v && cocok(t, abai) && o.indexOf(v) < 0) o.push(v); }); return o; }
    function item(t) {
      var b = h('button', { type: 'button', text: 'Pakai template', 'aria-label': 'Pakai template ' + t.title + (t.konsep ? ', ' + KONSEP[t.konsep] : '') });
      b.addEventListener('click', function () {
        err.textContent = '';
        if (t.pick) { t.pick(); return; }
        b.disabled = true; b.textContent = 'Memuat…';
        P.muat(t.key).then(function (d) { b.disabled = false; b.textContent = 'Pakai template'; if (!d) { err.textContent = 'Template tidak ditemukan. Muat ulang halaman lalu coba lagi.'; return; } pakai(d); }, function () { b.disabled = false; b.textContent = 'Pakai template'; err.textContent = 'Template gagal dimuat. Periksa koneksi lalu coba lagi.'; });
      });
      return h('li', {}, [h('div', { class: 'etp-c' }, [t.konsep ? h('span', { class: 'etp-' + t.konsep, text: KONSEP[t.konsep] }) : null, h('span', { text: t.level }), t.mapel ? h('span', { text: t.mapel }) : null]), h('b', { text: t.title }), t.desc ? h('p', { text: t.desc }) : null, b]);
    }
    function gambar() {
      if (!data) return;
      var adaKs = uniq('s', 'konsep');
      if (data.some(function (t) { return t.konsep; })) { lbKs.removeAttribute('hidden'); ks.value = pilihKs; opsi(ks, 'Semua jenis', function (x) { return KONSEP[x]; }, ['kelas', 'biasa'].filter(function (x) { return x === pilihKs || adaKs.indexOf(x) > -1; })); }
      opsi(jj, 'Semua jenjang', function (x) { return JENJ[x] || x; }, ['SD', 'SMP', 'SMA', 'MA', 'SMK'].filter(function (x) { return uniq('j', 'jenj').indexOf(x) > -1; }));
      opsi(kl, 'Semua kelas', function (x) { return 'Kelas ' + x; }, uniq('k', 'kelas').sort(function (a, b) { return URUT.indexOf(a) - URUT.indexOf(b); }));
      opsi(mp, 'Semua mata pelajaran', function (x) { return x; }, uniq('m', 'mapel').sort(function (a, b) { return a.localeCompare(b, 'id'); }));
      var d = data.filter(function (t) { return cocok(t); });
      n.textContent = d.length ? d.length + ' template ditemukan' : 'Tidak ada template yang cocok. Coba kata kunci lebih singkat atau kosongkan pilihan.';
      ul.textContent = ''; d.slice(0, tampil).forEach(function (t) { ul.append(item(t)); });
      if (d.length > tampil) more.removeAttribute('hidden'); else more.setAttribute('hidden', '');
    }
    function ulang() { tampil = 12; gambar(); }
    var tm; q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(ulang, 200); });
    [jj, kl, mp].forEach(function (s) { s.addEventListener('change', ulang); });
    ks.addEventListener('change', function () { pilihKs = ks.value; ulang(); });
    root.aturKonsep = function (k) { pilihKs = KONSEP[k] ? k : ''; ulang(); ks.value = pilihKs; };
    more.addEventListener('click', function () { tampil += 12; gambar(); });
    if (!P) { data = lok; gambar(); return root; }
    n.textContent = 'Memuat template…';
    for (var i = 0; i < 4; i++) ul.append(h('li', { class: 'etp-s', 'aria-hidden': 'true' }));
    P.daftar(app).then(function (l) { data = lok.concat((l || []).map(function (t) { return { key: String(t.key), title: String(t.title), level: String(t.level || ''), mapel: String(t.mapel || ''), jenj: String(t.jenj || ''), kelas: String(t.kelas || ''), desc: String(t.desc || ''), konsep: KONSEP[t.konsep] ? t.konsep : '', cari: normal(t.cari) }; })); gambar(); },
      function () { data = lok; gambar(); err.textContent = 'Daftar template dari Pustaka gagal dimuat. Muat ulang halaman untuk mencoba lagi.'; });
    return root;
  }
  window.EDU_TPL = { ada: function () { return !!P; }, panel: panel };
})();
