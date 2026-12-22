(function (root) {
  'use strict';
  var BAHASA = [['id-ID', 'Indonesia'], ['en-GB', 'Inggris (British)'], ['en-US', 'Inggris (American)'], ['ar-SA', 'Arab'], ['ja-JP', 'Jepang'], ['zh-CN', 'Mandarin'], ['ko-KR', 'Korea'], ['de-DE', 'Jerman'], ['fr-FR', 'Prancis']];
  var POLA = /female|samantha|aria|jenny|zira|google us english|serena|kate|libby|sonia|hazel|martha/i;
  var jalan = 0, lepas = null, mesin = root.speechSynthesis;

  function kode(v) { var m = /^\s*([a-z]{2})(?:[-_]([a-z]{2}))?\s*$/i.exec(String(v == null ? '' : v)); return m ? m[1].toLowerCase() + (m[2] ? '-' + m[2].toUpperCase() : '') : ''; }
  function bisa() { return !!(mesin && root.SpeechSynthesisUtterance); }
  function suara(l) {
    var v = mesin.getVoices(), sama = v.filter(function (x) { return String(x.lang).replace('_', '-').toLowerCase() === l.toLowerCase(); });
    return sama.filter(function (x) { return POLA.test(x.name); })[0] || sama[0] || v.filter(function (x) { return String(x.lang).slice(0, 2).toLowerCase() === l.slice(0, 2); })[0] || null;
  }
  function henti() { jalan++; if (bisa()) mesin.cancel(); if (lepas) { var f = lepas; lepas = null; f(''); } }
  function putar(teks, bahasa, pelan, selesai) {
    henti();
    var l = kode(bahasa) || 'id-ID', bagian = String(teks).match(/[^.?!;:\n]+[.?!;:]*\s*/g) || [String(teks)], i = 0, gagal = 0, id = jalan, s = suara(l);
    lepas = selesai;
    (function lanjut() {
      if (id !== jalan) return;
      if (i >= bagian.length) { lepas = null; selesai(gagal === bagian.length ? 'gagal' : ''); return; }
      var u = new root.SpeechSynthesisUtterance(bagian[i++].trim());
      u.lang = l; if (s) u.voice = s; u.rate = pelan ? 0.7 : 0.95;
      u.onend = function () { if (id === jalan) root.setTimeout(lanjut, pelan ? 250 : 0); };
      u.onerror = function () { gagal++; if (id === jalan) lanjut(); };
      mesin.speak(u);
    })();
    return !s && mesin.getVoices().length > 0;
  }

  function blok(a, o) {
    o = o || {};
    var d = root.document, w = d.createElement('div'), alat = d.createElement('div'), st = d.createElement('p'), isi = d.createElement('p');
    function tombol(label, f) { var b = d.createElement('button'); b.type = 'button'; b.className = o.btn || ''; b.textContent = label; b.addEventListener('click', f); return b; }
    function buka(ya) { isi.hidden = !ya; teks.setAttribute('aria-expanded', String(ya)); teks.textContent = ya ? 'Sembunyikan teks' : 'Lihat teks audio'; }
    function mulai(pelan) {
      if (o.locked && o.locked()) return;
      if (!bisa()) { st.textContent = 'Peramban ini belum mendukung suara. Baca teksnya di bawah, atau buka dengan Chrome atau Safari terbaru.'; isi.hidden = false; return; }
      var asing = putar(a.text, a.lang, pelan, function (r) {
        stop.disabled = true;
        st.textContent = r === 'gagal' ? 'Suara tidak dapat diputar di perangkat ini. Baca teksnya di bawah.' : '';
        if (r === 'gagal') isi.hidden = false;
      });
      stop.disabled = false; st.textContent = asing ? 'Sedang diputar. Suara bahasa ini belum terpasang di perangkat, jadi pelafalannya bisa berbeda.' : 'Sedang diputar.';
    }
    var stop = tombol('Berhenti', henti), teks = tombol('Lihat teks audio', function () { buka(isi.hidden); });
    w.className = 'es-suara'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', o.label || 'Audio listening');
    alat.className = 'es-alat'; st.className = 'es-status'; st.setAttribute('role', 'status'); isi.className = 'es-teks'; isi.lang = kode(a.lang) || 'id-ID'; isi.dir = 'auto'; isi.textContent = a.text; isi.hidden = true; stop.disabled = true;
    alat.append(tombol('Putar audio', function () { mulai(false); }), tombol('Putar pelan', function () { mulai(true); }), stop);
    if (a.show) { buka(false); alat.append(teks); }
    w.append(alat, st, isi);
    return w;
  }

  if (bisa()) { mesin.getVoices(); root.document.addEventListener('visibilitychange', function () { if (root.document.hidden) henti(); }); root.addEventListener('pagehide', henti); }
  root.EDU_SUARA = { BAHASA: BAHASA, kode: kode, bisa: bisa, henti: henti, blok: blok };
})(window);
