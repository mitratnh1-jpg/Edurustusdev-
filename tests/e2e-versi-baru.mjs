import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url)), DIST = path.join(ROOT, 'web/dist') + '/';
if (!process.env.APP_NO_BUILD || !fs.existsSync(DIST + 'akun/index.html')) execSync('npx vite build web', { cwd: ROOT, stdio: 'ignore' });

let fail = 0, versi = 'lama', rusak = null;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const muat = {};
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (rusak && versi !== 'pulih' && rusak.test(p)) { r.writeHead(404); return r.end(); }
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let isi = fs.readFileSync(f);
  if (p.endsWith('.html')) {
    if (q.headers['sec-fetch-mode'] === 'navigate') muat[p] = (muat[p] || 0) + 1;
    if (versi === 'simpanan') versi = 'baru';
    else if (versi !== 'lama') {
      if (q.headers['sec-fetch-mode'] === 'navigate') versi = 'pulih';
      isi = isi.toString().replace(/(src="\/assets\/[^"]+\.js)"/, '$1?v=2"');
    }
  }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(isi);
}).listen(0);
const ORIGIN = `http://localhost:${srv.address().port}`;
const b = await chromium.launch();
async function buka(alamat) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 720 }, serviceWorkers: 'block' });
  await ctx.route(u => u.origin !== ORIGIN, r => r.fulfill({ body: '' }));
  await ctx.route(ORIGIN + '/api/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const page = await ctx.newPage(); await page.goto(ORIGIN + alamat); return { ctx, page };
}
const H = 'tools/hadir/index.html', kunci = '/' + H;

{
  versi = 'simpanan'; rusak = /\/assets\/App-[^/]+\.js$/; muat[kunci] = 0;
  const { ctx, page } = await buka('/tools/hadir/');
  await page.getByRole('button', { name: /Data Contoh/i }).first().waitFor({ timeout: 15000 });
  ok(muat[kunci] === 2, `halaman lama tersimpan: Hadir tetap terbuka (${muat[kunci]} kali buka)`);
  await ctx.close();
}
for (const [nama, terbit] of [['versi baru ada: halaman dimuat ulang sekali', true], ['tanpa versi baru: tidak dimuat ulang berulang', false]]) {
  versi = 'lama'; rusak = null; muat[kunci] = 0;
  const { ctx, page } = await buka('/tools/hadir/');
  await page.getByRole('button', { name: /Data Contoh/i }).first().click();
  await page.waitForTimeout(1500);
  rusak = /\/assets\/(AturPeran|JadwalForm|JadwalTempel|PresensiTanggal)-[^/]+\.js$/;
  if (terbit) versi = 'baru';
  await page.getByRole('button', { name: 'Atur peran' }).click({ timeout: 8000 });
  await page.waitForTimeout(3000);
  if (terbit) ok(muat[kunci] === 2 && await page.getByText('Aplikasi mengalami kendala').count() === 0, `${nama} (${muat[kunci]} kali buka)`);
  else ok(muat[kunci] === 1 && await page.getByRole('button', { name: 'Muat Ulang' }).count() === 1, `${nama} (${muat[kunci]} kali buka)`);
  await ctx.close();
}
await b.close(); srv.close();
if (fail) { console.log(`\n${fail} GAGAL`); process.exit(1); }
console.log('\nE2E versi baru: semua lulus');
