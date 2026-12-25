(function () {
  'use strict';
  var KODE = /^[A-HJ-NP-Z2-9]{6}$/;
  var GAME = 'edu.greenway.ruang';
  var $ = function (id) { return document.getElementById(id); };
  var ws = null, kode = '', nama = '', kelas = '', daftar = [], daftarKode = '', daftarJanji = null, pid = '', hidup = false, tunda = 1000, gagal = 0, pernah = false, ping = 0;
  var st = null, milik = {}, pilih = {}, draf = {}, batasWaktu = {}, pesan = {}, timer = 0;
  var dek = '', bingkai = null, dekSiap = false, dekGagal = false, dekMuat = false;
  var jedaPenuh = 0, penuhGagal = false, fokusAwal = null;
  var WARNA_SOAL = { j: 'Pilihan ganda', b: 'Jawab singkat', p: 'Ayo Cocokkan' };
  var NAMA = { p: 'Ayo Cocokkan', j: 'Jajak Pendapat', b: 'Jawaban Terbuka', c: 'Curah Pendapat' };

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function simpan(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } }
  function ambil(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function idPerangkat() {
    var v = '';
    try { v = localStorage.getItem('ik.pid') || ''; } catch (e) { }
    if (!/^[a-z0-9]{16}$/.test(v)) {
      var a = 'abcdefghijklmnopqrstuvwxyz0123456789', b = new Uint8Array(16); crypto.getRandomValues(b); v = '';
      for (var i = 0; i < 16; i++) v += a[b[i] % 36];
      try { localStorage.setItem('ik.pid', v); } catch (e) { }
    }
    return v;
  }
  function kon(t, off) { var c = $('ikCon'); c.textContent = t; c.className = 'ik-con' + (off ? ' off' : ''); }
  function galat(t) { $('ikGalat').textContent = t; }
  function kirim(o) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; }

  function bisaPenuh() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); }
  function sedangPenuh() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  function mintaPenuh() {
    var r = document.documentElement;
    try { return Promise.resolve(r.requestFullscreen ? r.requestFullscreen({ navigationUI: 'hide' }) : r.webkitRequestFullscreen()); } catch (e) { return Promise.reject(e); }
  }

  function lepasPenuh() {
    if (!sedangPenuh()) return;
    try { if (document.exitFullscreen) document.exitFullscreen().catch(function () { }); else document.webkitExitFullscreen(); } catch (e) { }
  }

  function aturTahan(tahan) {
    if ($('ikPenuh').hidden === !tahan) return;
    if (tahan) fokusAwal = document.activeElement;
    $('ikPenuh').hidden = !tahan; document.querySelector('.ik-top').inert = tahan; document.querySelector('.ik-main').inert = tahan;
    if (tahan) $('ikPenuhLanjut').focus();
    else if (hidup && fokusAwal && fokusAwal.isConnected) fokusAwal.focus();
  }

  function cekPenuh() {
    clearTimeout(jedaPenuh);
    if (!hidup) { aturTahan(false); lepasPenuh(); return; }
    if (sedangPenuh()) penuhGagal = false;
    aturTahan(bisaPenuh() && !sedangPenuh() && !penuhGagal);
  }

  function masukPenuh(terakhir) {
    if (!bisaPenuh()) return;
    function gagal() { if (terakhir && !sedangPenuh()) penuhGagal = true; cekPenuh(); }
    clearTimeout(jedaPenuh); jedaPenuh = setTimeout(gagal, 1200);
    mintaPenuh().catch(gagal);
  }

  function tampilMasuk(pesan) {
    hidup = false; cekPenuh(); if (ws) { try { ws.close(); } catch (e) { } } ws = null; clearInterval(ping);
    tutupDek(); $('ikRuang').hidden = true; $('ikMasuk').hidden = false; kon('');
    galat(pesan || ''); simpan('ik.kode', '');
  }

  function sambung() {
    var proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
    try { ws = new WebSocket(proto + location.host + '/api/live/' + kode); } catch (e) { tampilMasuk('Peramban ini tidak mendukung sambungan langsung.'); return; }
    var buka = false;
    ws.onopen = function () {
      buka = true; pernah = true; tunda = 1000; gagal = 0; kon('Tersambung');
      ws.send(JSON.stringify({ t: 'h', p: pid, n: nama, k: kelas }));
      clearInterval(ping); ping = setInterval(function () { if (ws && ws.readyState === 1) ws.send('ping'); }, 40000);
    };
    ws.onmessage = function (e) {
      if (e.data === 'pong') return;
      var d; try { d = JSON.parse(e.data); } catch (x) { return; }
      if (d.t === 'st') { st = d; var w = Date.now(); (d.akt || []).forEach(function (q) { batasWaktu[q.id] = q.sisa ? w + q.sisa : 0; }); siapkanDek(); gambar(); }
      else if (d.t === 'me') { milik = d.v || {}; gambar(); }
      else if (d.t === 'ok') terima(d);
      else if (d.t === 'tolak') { pesan[d.q] = d.s; keDek(); var q = document.querySelector('[data-q="' + d.q + '"] .ik-pesan'); if (q) { q.className = 'ik-pesan ik-tunggu'; q.textContent = d.s; } }
      else if (d.t === 'penuh') { hidup = false; tampilMasuk('Kelas sudah penuh (maksimal ' + d.cap + ' murid). Beri tahu guru.'); }
      else if (d.t === 'kunci') tampilMasuk('Guru sudah mengunci kelas ini. Minta guru membukanya sebentar bila kamu belum masuk.');
      else if (d.t === 'keluar') tampilMasuk('Guru mengeluarkan perangkat ini dari kelas. Bicarakan dengan gurumu bila ini keliru.');
      else if (d.t === 'pilih') { daftarKode = ''; tampilMasuk('Pilih kelas dan namamu dari daftar.'); muatDaftar(kode); }
      else if (d.t === 'dipakai') tampilMasuk('Nama itu sedang dipakai di perangkat lain. Periksa lagi namamu, atau beri tahu guru.');
      else if (d.t === 'end') selesai();
    };
    ws.onclose = function (e) {
      clearInterval(ping);
      if (!hidup) return;
      if (e.code === 4029 || e.code === 4009 || e.code === 4010 || e.code === 4011 || e.code === 4012) return;
      if (!buka && !pernah) { tampilMasuk('Kode tidak ditemukan atau sesi sudah berakhir. Periksa kode di layar guru.'); return; }
      if (++gagal > 10) { kon('Terputus', true); tampilMasuk('Sambungan terputus. Sesi mungkin sudah berakhir. Masukkan kode lagi bila guru masih menampilkannya.'); return; }
      kon('Menyambung ulang…', true);
      setTimeout(function () { if (hidup) sambung(); }, tunda); tunda = Math.min(tunda * 2, 15000);
    };
  }

  function terima(d) {
    var m = milik[d.q] || (milik[d.q] = {});
    if (d.c) m.c = d.c;
    if (d.a) { m.a = (m.a || []).concat([d.a]); if (d.h) m.h = (m.h || 0) + 1; draf[d.q] = ''; }
    delete pesan[d.q];
    gambar();
  }

  function selesai() {
    hidup = false; cekPenuh(); tutupDek(); clearInterval(ping); kon('Selesai'); simpan('ik.kode', '');
    var box = $('ikSoal'); box.innerHTML = '';
    var c = el('div', 'ik-q ik-kosong');
    c.appendChild(el('h2', null, 'Sesi selesai'));
    c.appendChild(el('p', null, 'Terima kasih sudah ikut berpikir dan berpendapat.'));
    var b = el('button', 'ik-btn ik-utama', 'Gabung sesi lain'); b.type = 'button'; b.onclick = function () { tampilMasuk(''); $('ikKode').value = ''; $('ikKode').focus(); };
    c.appendChild(b); box.appendChild(c);
  }

  function kartuJajak(q, box) {
    var m = milik[q.id] || {}, sel = pilih[q.id] || (m.c ? m.c.slice() : []), lihat = !!st.lihat, tutup = lihat || !q.buka || (batasWaktu[q.id] && batasWaktu[q.id] <= Date.now());
    pilih[q.id] = sel;
    var ul = el('ul', 'ik-opsiList'); ul.setAttribute('role', q.m ? 'group' : 'radiogroup'); ul.setAttribute('aria-label', q.x);
    q.o.forEach(function (o, i) {
      var li = el('li'), b = el('button', 'ik-pil'); b.type = 'button';
      b.setAttribute('role', q.m ? 'checkbox' : 'radio'); b.setAttribute('aria-checked', sel.indexOf(i) >= 0 ? 'true' : 'false');
      b.appendChild(el('span', 'h', String.fromCharCode(65 + i))); b.appendChild(el('span', 'x', o));
      b.disabled = tutup;
      b.onclick = function () {
        var s = pilih[q.id] || [];
        if (q.m) { var k = s.indexOf(i); if (k >= 0) s.splice(k, 1); else s.push(i); } else s = [i];
        pilih[q.id] = s; gambar();
      };
      li.appendChild(b); ul.appendChild(li);
    });
    box.appendChild(ul);
    if (lihat) box.appendChild(el('p', 'ik-pesan ik-tunggu', 'Mode hanya lihat: ikuti hasilnya bersama guru.'));
    var aksi = el('div', 'ik-aksi'), kb = el('button', 'ik-btn ik-utama', m.c ? 'Ubah pilihan' : 'Kirim pilihan'); kb.type = 'button';
    var sama = m.c && m.c.join() === sel.slice().sort().join();
    kb.disabled = tutup || !sel.length || sama;
    kb.onclick = function () { if (!kirim({ t: 'v', q: q.id, c: pilih[q.id] })) kon('Belum tersambung', true); };
    if (!lihat) { aksi.appendChild(kb); box.appendChild(aksi); }
    var p = el('p', 'ik-pesan ' + (tutup ? 'ik-tunggu' : 'ik-ok'));
    p.textContent = lihat ? '' : tutup ? 'Jawaban sudah ditutup guru.' + (m.c ? ' Pilihanmu tercatat.' : '') : m.c ? 'Pilihanmu terkirim. Kamu masih bisa mengubahnya selama jawaban dibuka.' : '';
    box.appendChild(p);
    if (q.hasil) {
      var h = q.hasil.h || [], n = q.hasil.n || 0, hs = el('div', 'ik-hasil'); hs.setAttribute('aria-label', 'Hasil kelas');
      hs.appendChild(el('p', 'ik-lbl', 'Hasil kelas (' + n + ' respons)'));
      q.o.forEach(function (o, i) {
        var v = h[i] || 0, pc = n ? Math.round(v / n * 100) : 0, r = el('div', 'ik-hb' + ((q.k || []).indexOf(i) >= 0 ? ' ok' : ''));
        r.appendChild(el('span', null, String.fromCharCode(65 + i) + '. ' + o + ((q.k || []).indexOf(i) >= 0 ? ' ✓' : '')));
        r.appendChild(el('span', null, v + ' · ' + pc + '%'));
        var bar = el('span', 'bar'), ii = el('i'); ii.style.width = pc + '%'; bar.appendChild(ii); r.appendChild(bar); hs.appendChild(r);
      });
      box.appendChild(hs);
    }
  }

  function kartuTeks(q, box) {
    var m = milik[q.id] || {}, sudah = (m.a || []).length, sisa = Math.max(0, (q.batas || 1) - sudah), tutup = !q.buka || (batasWaktu[q.id] && batasWaktu[q.id] <= Date.now());
    if (st.lihat) {
      box.appendChild(el('p', 'ik-pesan ik-tunggu', 'Mode hanya lihat: guru menampilkan jawaban pilihan di layar.'));
      if (q.pin && q.pin.length) { var pl = el('div', 'ik-pin'); pl.appendChild(el('h3', null, 'Sorotan guru')); q.pin.forEach(function (y) { pl.appendChild(el('p', null, y.x + (y.n ? ' (' + y.n + ')' : ''))); }); box.appendChild(pl); }
      return;
    }
    var lb = el('label', null, q.t === 'c' ? 'Tulis satu ide singkat' : 'Tulis jawabanmu'); lb.htmlFor = 'ikT' + q.id;
    var ta = el('textarea'); ta.id = 'ikT' + q.id; ta.maxLength = q.s ? 600 : 280; ta.rows = q.t === 'c' ? 2 : 4; ta.value = draf[q.id] || '';
    ta.placeholder = q.t === 'c' ? 'Contoh: satu kata atau frasa' : 'Maksimal ' + ta.maxLength + ' karakter';
    ta.disabled = tutup || !sisa;
    var hit = el('p', 'ik-hit', ta.value.length + '/' + ta.maxLength);
    var kb = el('button', 'ik-btn ik-utama', 'Kirim'); kb.type = 'button'; kb.disabled = ta.disabled || !ta.value.trim();
    ta.oninput = function () { draf[q.id] = ta.value; hit.textContent = ta.value.length + '/' + ta.maxLength; kb.disabled = !ta.value.trim(); };
    kb.onclick = function () { var x = ta.value.trim(); if (!x) return; if (!kirim({ t: 'a', q: q.id, x: x })) kon('Belum tersambung', true); kb.disabled = true; };
    box.appendChild(lb); box.appendChild(ta); box.appendChild(hit);
    var aksi = el('div', 'ik-aksi'); aksi.appendChild(kb); box.appendChild(aksi);
    var p = el('p', 'ik-pesan ' + (tutup || !sisa ? 'ik-tunggu' : 'ik-ok'));
    p.textContent = tutup ? 'Jawaban sudah ditutup guru.' : !sisa ? 'Kamu sudah mengirim ' + sudah + ' jawaban untuk pertanyaan ini.' : sudah ? 'Terkirim. Kamu masih bisa mengirim ' + sisa + ' jawaban lagi.' : (q.t === 'c' ? 'Boleh mengirim sampai ' + q.batas + ' ide.' : '');
    box.appendChild(p);
    if (m.h) box.appendChild(el('p', 'ik-tunggu', 'Guru memeriksa jawaban dulu sebelum tampil di layar.'));
    if (sudah) { var ul = el('ul', 'ik-milik'); ul.setAttribute('aria-label', 'Jawaban yang sudah kamu kirim'); m.a.forEach(function (x) { ul.appendChild(el('li', null, x)); }); box.appendChild(ul); }
    if (q.pin && q.pin.length) {
      var pn = el('div', 'ik-pin'); pn.appendChild(el('h3', null, 'Sorotan guru'));
      q.pin.forEach(function (y) { pn.appendChild(el('p', null, y.x + (y.n ? ' (' + y.n + ')' : ''))); });
      box.appendChild(pn);
    }
  }

  function kartuPasang(q, box) {
    var m = milik[q.id] || {}, sel = pilih[q.id] || (m.c ? m.c.slice() : q.l.map(function () { return -1; })), tutup = !!st.lihat || !q.buka || (batasWaktu[q.id] && batasWaktu[q.id] <= Date.now());
    pilih[q.id] = sel;
    function nama(x, i) { return x.indexOf('https://') === 0 ? 'Gambar ' + (i + 1) : x; }
    q.l.forEach(function (x, i) {
      var l = el('label', 'ik-psg', nama(x, i)), s = el('select'), o = el('option', null, 'Pilih pasangan'); s.id = 'ikP' + q.id + i; o.value = '-1'; s.appendChild(o); s.disabled = tutup;
      q.o.forEach(function (y, j) { var p = el('option', null, nama(y, j)); p.value = String(j); if (sel[i] !== j && sel.indexOf(j) >= 0) p.disabled = true; s.appendChild(p); });
      s.value = String(sel[i]); s.onchange = function () { sel[i] = +s.value; gambar(); };
      l.appendChild(s); if (q.k) l.appendChild(el('span', 'ik-ok', 'Jawaban: ' + nama(q.o[q.k[i]], q.k[i]))); box.appendChild(l);
    });
    var kb = el('button', 'ik-btn ik-utama', m.c ? 'Ubah jawaban' : 'Kirim jawaban'); kb.type = 'button';
    kb.disabled = tutup || sel.indexOf(-1) >= 0 || !!(m.c && m.c.join() === sel.join());
    kb.onclick = function () { if (!kirim({ t: 'v', q: q.id, c: sel })) kon('Belum tersambung', true); };
    if (!st.lihat) box.appendChild(kb);
    box.appendChild(el('p', 'ik-pesan ' + (tutup ? 'ik-tunggu' : 'ik-ok'), tutup ? 'Jawaban sudah ditutup guru.' : m.c ? 'Jawabanmu terkirim.' : ''));
  }

  function keDek() {
    if (!bingkai || !dekSiap || !st) return;
    bingkai.contentWindow.postMessage({ rutusKelas: { st: st, me: milik, ps: pesan, w: batasWaktu } }, '*');
  }

  function tutupDek() {
    if (bingkai) bingkai.remove();
    bingkai = null; dekSiap = false; $('ikDekWadah').hidden = true; $('ikKeluarDek').hidden = true; document.body.classList.remove('ik-dek');
  }

  function bukaDek() {
    bingkai = el('iframe'); bingkai.title = 'Slide dari guru'; bingkai.setAttribute('sandbox', 'allow-scripts'); bingkai.src = '/tools/pratinjau/';
    var sudah = false;
    bingkai.onload = function () { if (sudah || !bingkai) return; sudah = true; bingkai.contentWindow.postMessage({ html: dek }, '*'); };
    $('ikDekWadah').appendChild(bingkai); $('ikDekWadah').hidden = false; $('ikKeluarDek').hidden = false; document.body.classList.add('ik-dek');
    $('ikLihat').hidden = !st.lihat; $('ikAnon').hidden = !st.anon;
  }

  function siapkanDek() {
    if (bingkai) { $('ikLihat').hidden = !st.lihat; $('ikAnon').hidden = !st.anon; return; }
    if (!st.dk || dekGagal || dekMuat) return;
    if (dek) { bukaDek(); return; }
    dekMuat = true; $('ikSoal').textContent = ''; $('ikSoal').appendChild(el('div', 'ik-q ik-kosong', 'Memuat slide guru…'));
    var k = kode;
    fetch('/api/live/' + k + '/deck').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      dekMuat = false; if (k !== kode || !hidup) return; dek = t; bukaDek();
    }).catch(function () { dekMuat = false; dekGagal = true; if (hidup) gambar(); });
  }

  window.addEventListener('message', function (e) {
    if (!bingkai || e.source !== bingkai.contentWindow || !e.data) return;
    if (e.data.rutusSiapMurid) { dekSiap = true; keDek(); return; }
    var j = e.data.rutusJawab;
    if (!j || typeof j !== 'object' || !/^q[a-z0-9]{1,12}$/.test(j.q)) return;
    var o = j.t === 'v' && Array.isArray(j.c) ? { t: 'v', q: j.q, c: j.c.slice(0, 12).map(Number) } : j.t === 'a' && typeof j.x === 'string' ? { t: 'a', q: j.q, x: j.x.slice(0, 600) } : null;
    if (!o) return;
    delete pesan[j.q];
    if (!kirim(o)) { pesan[j.q] = 'Belum tersambung. Tunggu sebentar lalu kirim lagi.'; keDek(); }
  });

  function gambar() {
    if (!st) return;
    $('ikJudul').textContent = st.judul || 'Interaksi Kelas';
    $('ikAnon').hidden = !st.anon;
    $('ikLihat').hidden = !st.lihat;
    if (bingkai) { keDek(); return; }
    if (dekMuat) return;
    var box = $('ikSoal'), fokus = document.activeElement && document.activeElement.id, posisi = fokus && document.activeElement.selectionStart;
    box.innerHTML = '';
    var now = Date.now();
    if (!st.akt || !st.akt.length) {
      var w = el('div', 'ik-q ik-kosong');
      w.appendChild(el('h2', null, 'Tunggu sebentar'));
      w.appendChild(el('p', null, 'Pertanyaan muncul di sini saat guru menampilkannya di layar.'));
      var t = el('span', 't'); t.setAttribute('aria-hidden', 'true'); t.appendChild(el('i')); t.appendChild(el('i')); t.appendChild(el('i')); w.appendChild(t);
      box.appendChild(w); return;
    }
    st.akt.forEach(function (q) {
      var c = el('section', 'ik-q'); c.setAttribute('data-q', q.id); c.setAttribute('aria-label', NAMA[q.t] || 'Pertanyaan');
      var tag = el('span', 'ik-tag', (q.s ? WARNA_SOAL[q.t] : NAMA[q.t]) || 'Pertanyaan'); c.appendChild(tag);
      if (batasWaktu[q.id] > now) { var wk = el('span', 'ik-waktu', ''); wk.setAttribute('data-w', q.id); tag.after(wk); }
      c.appendChild(el('h2', 'ik-tanya', q.x));
      if (q.t === 'j') kartuJajak(q, c); else if (q.t === 'p') kartuPasang(q, c); else kartuTeks(q, c);
      box.appendChild(c);
    });
    if (fokus) { var f = $(fokus); if (f) { f.focus(); try { if (posisi != null) f.setSelectionRange(posisi, posisi); } catch (e) { } } }
    detik();
  }

  function detik() {
    var now = Date.now(), habis = false;
    [].forEach.call(document.querySelectorAll('[data-w]'), function (e) {
      var b = batasWaktu[e.getAttribute('data-w')] || 0, s = Math.ceil((b - now) / 1000);
      if (s > 0) e.textContent = '⏱ ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); else { e.textContent = 'Waktu habis'; habis = true; e.removeAttribute('data-w'); }
    });
    if (habis) gambar();
  }

  function isiPilihan(s, awal, daftarIsi, pilihan) {
    s.textContent = ''; var o = el('option', null, awal); o.value = '-1'; s.appendChild(o);
    daftarIsi.forEach(function (x, i) { var p = el('option', null, x); p.value = String(i); s.appendChild(p); });
    s.value = String(pilihan);
  }

  function isiNama(pilihan) {
    var i = +$('ikKelas').value, m = i >= 0 ? daftar[i].n : [];
    isiPilihan($('ikMurid'), i >= 0 ? 'Pilih namamu' : 'Pilih kelas dulu', m.map(function (x) { return (x[1] ? x[1] + '. ' : '') + x[0]; }), pilihan);
    $('ikMurid').disabled = i < 0;
  }

  function pakaiDaftar(d) {
    daftar = d; var ada = d.length > 0; $('ikOpsi').hidden = keGame(daftarKode);
    $('ikDaftar').hidden = !ada; $('ikKetik').hidden = ada;
    if (!ada) return;
    var ks = ambil('ik.kelas'), ns = ambil('ik.nama'), i = d.length === 1 ? 0 : -1;
    d.forEach(function (x, j) { if (x.k === ks) i = j; });
    isiPilihan($('ikKelas'), 'Pilih kelas', d.map(function (x) { return x.k; }), i); $('ikKelas').disabled = d.length === 1;
    var n = -1; if (i >= 0) d[i].n.forEach(function (x, j) { if (x[0] === ns) n = j; });
    isiNama(n);
  }

  function muatDaftar(k) {
    if (daftarKode === k && daftarJanji) return daftarJanji;
    daftarKode = k;
    daftarJanji = fetch((keGame(k) ? '/api/ekspedisi/' : '/api/live/') + k + '/daftar').then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(r.status === 404 ? 'Kode tidak ditemukan atau sesi sudah berakhir. Periksa kode di layar guru.' : d.detail || 'Belum bisa terhubung. Coba lagi sebentar.');
        if (daftarKode === k) pakaiDaftar(Array.isArray(d.daftar) ? d.daftar : []);
      });
    }).catch(function (e) { if (daftarKode === k) { daftarKode = ''; daftarJanji = null; } throw e; });
    return daftarJanji;
  }

  function keGame(k) { return k.charAt(0) === 'N'; }

  function masukGame(k, n, kl) {
    simpan('ik.nama', n); simpan('ik.kelas', kl);
    try { sessionStorage.removeItem('edu.greenway.tugas'); sessionStorage.removeItem('edu.greenway.kirim'); sessionStorage.setItem(GAME, JSON.stringify({ kode: k, pid: idPerangkat(), nama: n, kelas: kl })); }
    catch (e) { galat('Peramban menolak menyimpan data sementara. Matikan mode penyamaran lalu coba lagi.'); return; }
    location.assign('/game/greenway-3d/');
  }

  function mulai(k, n, kl) {
    if (keGame(k)) { masukGame(k, n, kl || ''); return; }
    kode = k; nama = n; kelas = kl || ''; pid = idPerangkat(); hidup = true; pernah = false; gagal = 0; tunda = 1000; st = null; milik = {}; pilih = {}; draf = {}; batasWaktu = {}; pesan = {}; dek = ''; dekGagal = false; dekMuat = false; tutupDek();
    simpan('ik.kode', k); simpan('ik.nama', n); simpan('ik.kelas', kelas);
    $('ikMasuk').hidden = true; $('ikRuang').hidden = false; $('ikSoal').innerHTML = '';
    kon('Menyambung…', true);
    penuhGagal = false; masukPenuh(false);
    sambung();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var ik = $('ikKode'), nm = $('ikNama');
    var q = new URLSearchParams(location.search).get('k') || '';
    ik.value = (q || ambil('ik.kode')).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    nm.value = ambil('ik.nama');
    try { sessionStorage.removeItem(GAME); } catch (e) { }
    ik.addEventListener('input', function () { var v = ik.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (v !== ik.value) ik.value = v; galat(''); if (KODE.test(v)) muatDaftar(v).catch(function (x) { if (ik.value === v) galat(x.message); }); });
    $('ikKelas').addEventListener('change', function () { isiNama(-1); galat(''); });
    $('ikForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var k = ik.value.trim().toUpperCase(), n = nm.value.replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!KODE.test(k)) { galat('Kode terdiri dari 6 huruf atau angka, seperti yang tampil di layar guru.'); ik.focus(); return; }
      var tb = e.target.querySelector('button[type=submit]'); tb.disabled = true;
      muatDaftar(k).then(function () {
        if (!daftar.length) { if (keGame(k) && n.length < 2) { galat('Tulis namamu dulu.'); nm.focus(); return; } mulai(k, n, ''); return; }
        var i = +$('ikKelas').value, j = +$('ikMurid').value;
        if (i < 0 || j < 0) { galat(i < 0 ? 'Pilih kelasmu dulu.' : 'Pilih namamu dari daftar.'); $(i < 0 ? 'ikKelas' : 'ikMurid').focus(); return; }
        mulai(k, daftar[i].n[j][0], daftar[i].k);
      }).catch(function (x) { galat(x.message); }).then(function () { tb.disabled = false; });
    });
    $('ikKeluar').addEventListener('click', function () { tampilMasuk(''); });
    $('ikKeluarDek').addEventListener('click', function () { tampilMasuk(''); });
    $('ikPenuhKeluar').addEventListener('click', function () { tampilMasuk(''); });
    $('ikPenuhLanjut').addEventListener('click', function () { masukPenuh(true); });
    document.addEventListener('fullscreenchange', cekPenuh);
    document.addEventListener('webkitfullscreenchange', cekPenuh);
    $('ikInfoPenuh').hidden = !bisaPenuh();
    timer = setInterval(detik, 1000);
    if (KODE.test(ik.value) && ambil('ik.kode') === ik.value) { muatDaftar(ik.value).catch(function () { }); mulai(ik.value, nm.value.trim(), ambil('ik.kelas')); }
    else if (KODE.test(ik.value)) { muatDaftar(ik.value).catch(function (x) { galat(x.message); }); if (!daftar.length) nm.focus(); }
  });
})();
