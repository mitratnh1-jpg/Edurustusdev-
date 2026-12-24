(function () {
  var saya = Math.random().toString(36).slice(2), aktif = null, isiAkhir = {}, ditahan = false, bilah = null, ch = null;
  try { ch = new BroadcastChannel('edu-berkas'); } catch (e) { ch = null; }

  function tutup() { if (bilah) { bilah.remove(); bilah = null; } }
  function tombol(teks, gelap, aksi) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = teks; b.onclick = aksi;
    b.style.cssText = 'min-height:44px;padding:8px 14px;border-radius:10px;font:700 14px/1.2 inherit;font-family:inherit;cursor:pointer;border:1px solid #fff;' + (gelap ? 'background:transparent;color:#fff' : 'background:#fff;color:#080B14');
    return b;
  }
  function tampil() {
    tutup();
    bilah = document.createElement('div');
    bilah.id = 'edu-dua-tab'; bilah.setAttribute('role', 'alert');
    bilah.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:2147483000;margin:0 auto;max-width:640px;box-sizing:border-box;padding:12px 14px;border-radius:14px;background:#080B14;color:#fff;font:14px/1.45 system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:10px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.35)';
    var p = document.createElement('p');
    p.style.cssText = 'margin:0;flex:1 1 220px;color:#fff';
    p.textContent = 'Berkas ini diubah di tab lain. Penyimpanan di tab ini ditahan supaya tidak saling menimpa.';
    var lanjut = aktif && aktif.simpan;
    bilah.append(p, tombol('Muat ulang', false, function () { location.reload(); }), tombol('Pakai versi tab ini', true, function () { ditahan = false; if (aktif) delete isiAkhir[aktif.kunci]; tutup(); if (lanjut) lanjut(); }));
    document.body.append(bilah);
  }
  if (ch) ch.onmessage = function (e) {
    var d = e.data || {};
    if (d.dari === saya || !aktif || d.kunci !== aktif.kunci || d.isi === isiAkhir[aktif.kunci]) return;
    ditahan = true; tampil();
  };

  function sidik(s) { var x = 5381, i; for (i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) >>> 0; return x.toString(36) + '.' + s.length; }

  window.EDU_TAB = {
    buka: function (kunci, isi, simpan) {
      if (!aktif || aktif.kunci !== kunci) { ditahan = false; tutup(); }
      aktif = { kunci: kunci, simpan: simpan }; isiAkhir[kunci] = sidik(isi);
    },
    lepas: function () { aktif = null; ditahan = false; tutup(); },
    ditahan: function (kunci) { return ditahan && !!aktif && aktif.kunci === kunci; },
    tersimpan: function (kunci, isi) {
      var s = sidik(isi);
      if (isiAkhir[kunci] === s) return;
      isiAkhir[kunci] = s;
      if (ch) ch.postMessage({ dari: saya, kunci: kunci, isi: s });
    }
  };
})();
