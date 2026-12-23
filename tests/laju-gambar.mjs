import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

let n = 0;
const ok = (syarat, nama) => { n++; if (!syarat) { console.error('GAGAL:', nama); process.exitCode = 1; } };
const akar = resolve(import.meta.dirname, '..');
const kode = readFileSync(resolve(akar, 'nusantara-greenway-3d/web-shell/mulai.js'), 'utf8').replace(/__PCK__|__WASM__/g, '1');

function halaman({ hz = 60, sentuh = true, lebar = 914, tinggi = 411, rasio = 3.5 } = {}) {
  const antre = [];
  const el = { href: '/', style: {}, classList: { toggle() {} }, addEventListener() {}, remove() {} };
  const w = { fetch: async () => ({}), innerWidth: lebar, innerHeight: tinggi, devicePixelRatio: rasio, requestAnimationFrame: f => antre.push(f), addEventListener() {}, matchMedia: q => ({ matches: sentuh && q.includes('coarse') }) };
  const simpan = { getItem: () => null, setItem() {} };
  vm.runInNewContext(kode, { window: w, document: { getElementById: () => el, addEventListener() {}, documentElement: {}, body: el }, sessionStorage: simpan, localStorage: simpan, location: {}, navigator: {}, setInterval() {}, setTimeout() {}, console, performance, DecompressionStream: undefined, URL, Blob });
  let t = 0;
  const putar = (laju, kerja = 1) => {
    if (laju !== undefined) w.gw.laju(laju);
    const jarak = 1000 / hz;
    const saat = [];
    let siap = 0;
    let jalan = true;
    const lukis = waktu => { if (!jalan) return; saat.push(waktu); siap = waktu + kerja; w.requestAnimationFrame(lukis); };
    w.requestAnimationFrame(lukis);
    for (let i = 0; i < hz * 4; i++) {
      t += jarak;
      if (t < siap) continue;
      antre.splice(0).forEach(f => f(t + (i % 3 - 1) * 0.15));
    }
    jalan = false;
    const beda = saat.slice(5).map((x, i) => x - saat[i + 4]);
    return { laju: Math.round(1000 / (beda.reduce((a, b) => a + b, 0) / beda.length)), goyah: Math.max(...beda) - Math.min(...beda) };
  };
  const berdua = () => {
    const hitung = [0, 0];
    const pakai = i => function jalan() { hitung[i]++; w.requestAnimationFrame(jalan); };
    w.requestAnimationFrame(pakai(0));
    w.requestAnimationFrame(pakai(1));
    for (let i = 0; i < 100; i++) { t += 1000 / hz; antre.splice(0).forEach(f => f(t)); }
    return hitung;
  };
  return { gw: w.gw, putar, berdua };
}

for (const [hz, main, irit] of [[60, 60, 60], [90, 90, 45], [120, 60, 60], [144, 72, 72]]) {
  const h = halaman({ hz });
  const a = h.putar(2);
  ok(a.laju === main && a.goyah < 1, `layar ${hz} Hz saat bermain: ${a.laju} gambar per detik, jarak rata`);
  const b = h.putar(3);
  ok(b.laju === irit && b.goyah < 1, `layar ${hz} Hz mode Hemat: ${b.laju}`);
  const c = h.putar(1);
  ok(c.laju >= 28 && c.laju <= 36 && c.goyah < 1, `layar ${hz} Hz saat membaca soal: ${c.laju}`);
  ok(h.putar(0).laju <= 11, `layar ${hz} Hz saat dijeda: hampir berhenti`);
}
ok(halaman({ hz: 120 }).putar(2, 10).laju === 60, 'gambar yang butuh 10 md di layar 120 Hz tetap 60 per detik');
ok(halaman({ hz: 60 }).putar(2, 20).laju === 30, 'HP lambat tidak diperlambat lagi oleh pembatas');
ok(halaman({ hz: 120 }).putar(99).laju === 60, 'laju asing kembali ke laju bermain');

const bersama = halaman({ hz: 120 }).berdua();
ok(bersama[0] === bersama[1] && bersama[0] >= 49, `dua pemakai layar mendapat giliran sama: ${bersama}`);

const piksel = o => { const h = halaman(o); const r = h.gw.rasio(); return [r, o.lebar * r * o.tinggi * r]; };
const [rHp, pHp] = piksel({ lebar: 914, tinggi: 411, rasio: 3.5 });
ok(rHp > 2.4 && pHp <= 2.4e6 + 1, `HP layar sangat tajam: rasio ${rHp.toFixed(2)}, ${(pHp / 1e6).toFixed(2)} juta piksel`);
ok(piksel({ lebar: 844, tinggi: 390, rasio: 2 })[0] === 2, 'HP biasa tidak diubah');
ok(piksel({ lebar: 1920, tinggi: 1080, rasio: 2, sentuh: false })[0] === 2, 'komputer tidak diubah');
ok(piksel({ lebar: 2560, tinggi: 1600, rasio: 1 })[0] === 1, 'rasio tidak pernah di bawah 1');

const mesin = readFileSync(resolve(akar, 'web/public/game/greenway-3d/index.js'), 'utf8');
const potong = mesin.slice(mesin.indexOf('updateSize:function(){') + 'updateSize:'.length);
const updateSize = potong.slice(0, potong.indexOf('return 1}return 0}};') + 'return 1}return 0}'.length);
for (const [lebar, tinggi, rasio] of [[873, 393, 2.75], [914, 411, 3.5], [412, 732, 2.625], [844, 390, 3], [1280, 800, 1.5]]) {
  let ganti = 0;
  const gaya = {};
  const px = v => `${parseFloat(parseFloat(v).toPrecision(6))}px`;
  const isi = { width: 0, height: 0 };
  const kanvas = { get width() { return isi.width; }, set width(v) { ganti++; isi.width = Math.trunc(v); }, get height() { return isi.height; }, set height(v) { ganti++; isi.height = Math.trunc(v); }, style: { get width() { return gaya.w; }, set width(v) { gaya.w = px(v); }, get height() { return gaya.h; }, set height(v) { gaya.h = px(v); } } };
  const layar = { isFullscreen: () => true, desired_size: [0, 0], getPixelRatio: () => halaman({ lebar, tinggi, rasio }).gw.rasio(), _updateGL() {} };
  const jalan = vm.runInNewContext(`(${updateSize})`, { GodotDisplayScreen: layar, GodotConfig: { canvas_resize_policy: 2, canvas: kanvas }, window: { innerWidth: lebar, innerHeight: tinggi } });
  const pertama = jalan();
  const lagi = [jalan(), jalan(), jalan()];
  ok(pertama === 1 && ganti === 2 && lagi.every(x => x === 0), `kanvas ${lebar}x${tinggi} rasio ${rasio} dibuat sekali, bukan tiap gambar`);
}
ok(mesin.includes('window.gw.rasio()'), 'mesin memakai batas piksel dari halaman');
if (!process.exitCode) console.log(`laju-gambar: ${n} pemeriksaan lulus`);
