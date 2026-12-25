import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const AKAR = join(import.meta.dirname, '..', 'web/public');
const ASAL = 'http://localhost:8123';
const JENIS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const DEK = '<!doctype html><title>Slide</title><body><h1>Slide uji</h1><textarea id="t"></textarea>';
let gagal = 0;
const ok = (b, n, x = '') => { console.log(b ? 'PASS' : 'FAIL', n, x); if (!b) gagal++; };
const b = await chromium.launch();

async function buka(lebar, tinggi, { hp = false, tanpaDukungan = false, tolak = 0, kode = 'ABC234', dk = 1 } = {}) {
  const c = await b.newContext({ viewport: { width: lebar, height: tinggi }, hasTouch: hp, isMobile: hp });
  const p = await c.newPage(), galat = [], soket = [];
  p.on('pageerror', (e) => galat.push(e.message));
  if (tanpaDukungan) await p.addInitScript(() => Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }));
  if (tolak) await p.addInitScript((n) => {
    const asli = Element.prototype.requestFullscreen;
    let sisa = n;
    Element.prototype.requestFullscreen = function (o) { return sisa-- > 0 ? Promise.reject(new TypeError('ditolak')) : asli.call(this, o); };
  }, tolak);
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== ASAL) return r.abort();
    if (u.pathname.endsWith('/daftar')) return r.fulfill({ json: { daftar: [] } });
    if (u.pathname.endsWith('/deck')) return r.fulfill({ body: DEK, contentType: 'text/html' });
    const f = join(AKAR, u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
    return existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: JENIS[extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
  });
  await p.routeWebSocket(/\/api\/live\//, (ws) => {
    soket.push(ws);
    ws.onMessage((m) => { if (String(m).includes('"t":"h"')) ws.send(JSON.stringify({ t: 'st', judul: 'Kelas uji', dk, akt: [] })); });
  });
  await p.goto(`${ASAL}/ikut/?k=${kode}`);
  await p.fill('#ikNama', 'Murid Uji');
  return { c, p, galat, soket };
}
const penuh = (p) => p.evaluate(() => !!document.fullscreenElement);
const gerbang = (p) => p.locator('#ikPenuh').isVisible();
const tunggu = async (f, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
const gabung = (p) => p.click('#ikForm button[type=submit]');
const lepas = (p) => p.evaluate(() => document.exitFullscreen());

for (const [lebar, tinggi, hp] of [[320, 568, true], [390, 844, true], [844, 390, true], [1000, 650, true], [1280, 720, false]]) {
  const n = `${lebar}x${tinggi}`;
  const { c, p, galat, soket } = await buka(lebar, tinggi, { hp });
  ok(!(await penuh(p)) && !(await gerbang(p)), `${n}: formulir kode tetap biasa`);
  await gabung(p);
  ok(await tunggu(() => penuh(p)), `${n}: menekan Gabung langsung membuat layar penuh`);
  await p.locator('.ik-dekWadah iframe').waitFor();
  await p.waitForTimeout(1400);
  ok(!(await gerbang(p)), `${n}: slide tampil tanpa penghalang`);
  await p.frameLocator('.ik-dekWadah iframe').locator('#t').fill('jawaban belum dikirim');

  await lepas(p);
  ok(await tunggu(() => gerbang(p)), `${n}: keluar layar penuh menahan slide`);
  ok(await p.evaluate(() => document.querySelector('.ik-main').inert && document.querySelector('.ik-top').inert), `${n}: slide di belakang tidak bisa disentuh`);
  ok(await p.evaluate(() => document.activeElement.id === 'ikPenuhLanjut'), `${n}: fokus di tombol lanjut`);
  ok(await p.evaluate(() => {
    const g = document.getElementById('ikPenuh').getBoundingClientRect();
    const dalam = [...document.querySelectorAll('#ikPenuh button,#ikPenuh h2,#ikPenuh p')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
    const tombol = [...document.querySelectorAll('#ikPenuh button')].every((e) => e.offsetHeight >= 44);
    return g.width >= innerWidth && g.height >= innerHeight && dalam && tombol;
  }), `${n}: penahan menutup layar dan isinya muat`);
  if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/penahan-${n}.png` });
  await p.click('#ikPenuhLanjut');
  ok(await tunggu(async () => await penuh(p) && !(await gerbang(p))), `${n}: tombol lanjut kembali ke layar penuh`);
  ok(await p.frameLocator('.ik-dekWadah iframe').locator('#t').inputValue() === 'jawaban belum dikirim', `${n}: tulisan murid tidak hilang`);
  ok(soket.length === 1, `${n}: sambungan kelas tidak terputus`);
  if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/penuh-${n}.png` });

  await lepas(p); await tunggu(() => gerbang(p));
  await p.click('#ikPenuhKeluar');
  ok(await p.locator('#ikMasuk').isVisible() && !(await gerbang(p)) && !(await penuh(p)), `${n}: Keluar dari kelas kembali ke formulir`);
  ok(await p.evaluate(() => !document.querySelector('.ik-main').inert && !document.querySelector('.ik-top').inert), `${n}: formulir bisa dipakai lagi`);
  ok(galat.length === 0, `${n}: tanpa galat`, galat.join());
  await c.close();
}
{
  const { c, p, soket } = await buka(390, 844, { hp: true });
  await gabung(p); await tunggu(() => penuh(p)); await p.locator('.ik-dekWadah iframe').waitFor();
  soket[0].send(JSON.stringify({ t: 'end' }));
  ok(await tunggu(async () => !(await penuh(p))), 'sesi selesai: layar penuh dilepas');
  await p.waitForTimeout(1400);
  ok(!(await gerbang(p)) && await p.getByRole('heading', { name: 'Sesi selesai' }).isVisible(), 'sesi selesai: tidak ada penahan');
  await c.close();
}
{
  const { c, p } = await buka(390, 844, { hp: true });
  await gabung(p); await tunggu(() => penuh(p));
  await p.reload();
  ok(await tunggu(async () => await penuh(p) !== await gerbang(p)), 'halaman dimuat ulang: layar penuh atau ditahan');
  if (await gerbang(p)) await p.click('#ikPenuhLanjut');
  ok(await tunggu(async () => await penuh(p) && !(await gerbang(p))), 'halaman dimuat ulang: kembali penuh');
  await p.click('#ikKeluarDek');
  ok(await tunggu(async () => !(await penuh(p)) && await p.locator('#ikMasuk').isVisible()), 'tombol Keluar melepas layar penuh');
  await c.close();
}
{
  const { c, p, soket } = await buka(390, 844, { hp: true, dk: 0 });
  await gabung(p); await tunggu(() => penuh(p)); await p.locator('#ikSoal h2').waitFor();
  soket[0].send(JSON.stringify({ t: 'penuh', cap: 40 }));
  ok(await tunggu(async () => !(await penuh(p)) && /penuh/.test(await p.locator('#ikGalat').innerText())), 'kelas penuh: kembali ke formulir dengan pesan');
  await c.close();
}
{
  const { c, p, galat } = await buka(390, 844, { hp: true, tanpaDukungan: true });
  await gabung(p); await p.locator('.ik-dekWadah iframe').waitFor(); await p.waitForTimeout(1500);
  ok(!(await gerbang(p)) && galat.length === 0, 'perangkat tanpa layar penuh: murid tetap bisa ikut');
  await c.close();
}
{
  const { c, p } = await buka(390, 844, { hp: true, tolak: 1 });
  await gabung(p);
  ok(await tunggu(() => gerbang(p)), 'browser menolak tanpa ketukan: penahan tampil');
  await p.click('#ikPenuhLanjut');
  ok(await tunggu(async () => await penuh(p) && !(await gerbang(p))), 'satu ketukan membuka layar penuh');
  await c.close();
}
{
  const { c, p } = await buka(390, 844, { hp: true, tolak: 9 });
  await gabung(p);
  ok(await tunggu(() => gerbang(p)), 'browser menolak: penahan tampil');
  await p.click('#ikPenuhLanjut');
  ok(await tunggu(async () => !(await gerbang(p))), 'browser tetap menolak setelah ditekan: murid tidak terkunci');
  await c.close();
}
await b.close();
console.log(gagal ? `${gagal} GAGAL` : 'Semua lulus');
process.exit(gagal ? 1 : 0);
