import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
const DIST = path.resolve('web/dist'), FOTO = process.env.FOTO;
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png' };
let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };
let sekali = null, hilang = null;
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (sekali && sekali.test(p)) { sekali = null; r.writeHead(301, { location: p + '/' }); return r.end(); }
  if (hilang && hilang.test(p)) { r.writeHead(404); return r.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end('x'); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
  fs.createReadStream(f).pipe(r);
});
await new Promise((r) => srv.listen(0, r));
const O = 'http://localhost:' + srv.address().port;
const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * 127.0.0.1:9, EXCLUDE localhost'] });
const buka = async () => { const c = await b.newContext({ viewport: { width: 1000, height: 1300 } }); const p = await c.newPage(); let muat = 0; p.on('framenavigated', (f) => { if (f === p.mainFrame()) muat++; }); return { c, p, muat: () => muat }; };
const jarak = (p) => p.evaluate(() => { const i = document.querySelector('#root input'); return i ? { lebih: document.documentElement.scrollWidth - innerWidth, kiri: Math.round(i.getBoundingClientRect().left) } : null; });
const tunggu = async (p, f) => { for (let i = 0; i < 40; i++) { const v = await jarak(p).catch(() => null); if (v && f(v)) return v; await p.waitForTimeout(250); } return jarak(p).catch(() => null); };
const rapi = (v) => v && v.lebih <= 0 && v.kiri > 16;
const LMS = O + '/tools/learning-media-studio/';

const a = await buka();
await a.p.goto(LMS);
ok(rapi(await tunggu(a.p, rapi)), 'biasa: halaman rapi');
ok(a.muat() === 1, 'biasa: tidak ada muat ulang');
await a.c.close();

const c = await buka();
sekali = /^\/assets\/learningMediaStudio-[^/]+\.css$/;
await c.p.goto(LMS);
const v1 = await tunggu(c.p, rapi);
if (FOTO) await c.p.screenshot({ path: FOTO + '/css-hilang.png' });
ok(rapi(v1), 'CSS dialihkan sekali saat situs diperbarui: gaya pulih sendiri ' + JSON.stringify(v1));
await c.p.goto('about:blank');
await c.p.goto(LMS);
ok(rapi(await tunggu(c.p, rapi)), 'dibuka lagi dengan pengalihan lama tersimpan di peramban: tetap rapi');
await c.c.close();

const d = await buka();
sekali = /^\/assets\/learningMediaStudio-[^/]+\.js$/;
await d.p.goto(LMS);
ok(rapi(await tunggu(d.p, rapi)), 'JavaScript dialihkan sekali: halaman pulih sendiri');
await d.c.close();

const e = await buka();
hilang = /^\/assets\/learningMediaStudio-[^/]+\.(css|js)$/;
await e.p.goto(LMS);
await e.p.waitForTimeout(6000);
ok(e.muat() <= 2, `berkas benar-benar hilang: tidak memuat ulang terus (${e.muat()})`);
await b.close(); srv.close();
console.log(gagal ? `PULIH GAGAL (${gagal})` : 'PULIH LULUS');
process.exit(gagal ? 1 : 0);
