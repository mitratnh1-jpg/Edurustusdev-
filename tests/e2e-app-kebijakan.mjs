import os from 'node:os'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
import { chromium } from 'playwright';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), DIST = path.join(ROOT, 'web/dist') + '/', GBR = process.env.GAMBAR;
if (!process.env.APP_NO_BUILD || !fs.existsSync(DIST + 'akun/index.html')) execSync('npx vite build web', { cwd: ROOT, stdio: 'ignore' });
const { default: w } = await import((process.env.SMOKE_BUILD || path.join(os.tmpdir(), 'rutusdev-edu-smoke')) + '/worker/index.js');
globalThis.caches = { default: { async match() { return undefined; }, async put() {} } };
const st = { bind: () => st, all: async () => ({ results: [], meta: {} }), first: async () => null, run: async () => ({ meta: { changes: 0 } }) };
const env = { DB: { prepare: () => st }, ASSETS: { fetch: async () => new Response('') }, ALLOWED_ORIGIN: 'https://edu.rutusdev.com' }, ctx = { waitUntil: p => p };
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer(async (q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  if (/^\/(privacy|terms|hapus-akun|lapor|contact)\//.test(p)) {
    const x = await w.fetch(new Request('https://app.edu.rutusdev.com' + p), env, ctx);
    r.writeHead(x.status, { 'content-type': 'text/html; charset=utf-8' }); return r.end(await x.text());
  }
  const f = path.join(DIST, p.endsWith('/') ? p + 'index.html' : p);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const BASE = `http://localhost:${srv.address().port}`;
const b = await chromium.launch();
for (const lebar of [320, 412, 1024]) {
  const c = await b.newContext({ viewport: { width: lebar, height: 800 }, serviceWorkers: 'block' });
  await c.route(u => u.hostname !== 'localhost', r => r.fulfill({ body: '' }));
  const p = await c.newPage(), galat = [];
  p.on('pageerror', e => galat.push(e.message));
  for (const d of ['privacy', 'terms', 'hapus-akun', 'lapor', 'contact']) {
    await p.goto(`${BASE}/${d}/`, { waitUntil: 'load' });
    const x = await p.evaluate(() => ({ lebih: document.documentElement.scrollWidth - innerWidth, kecil: [...document.querySelectorAll('header a, footer a')].filter(a => a.getBoundingClientRect().height < 44 && !a.classList.contains('brand')).length, teks: document.body.innerText }));
    ok(x.lebih <= 0 && !x.kecil && !/Donasi|Akun dan paket PRO/.test(x.teks), `${lebar} px /${d}/: muat di layar, tombol cukup besar, tanpa menu web`);
    if (GBR) await p.screenshot({ path: `${GBR}/app-${d}-${lebar}.png` });
  }
  await p.locator('footer').scrollIntoViewIfNeeded();
  if (GBR) await p.screenshot({ path: `${GBR}/app-kaki-${lebar}.png` });
  await p.goto(BASE + '/akun/?app=1');
  await p.getByRole('heading', { name: /Masuk/ }).first().waitFor();
  const izin = p.locator('.au-help', { hasText: 'Dengan melanjutkan memakai Google' });
  await izin.waitFor();
  await izin.scrollIntoViewIfNeeded();
  ok(await izin.locator('a[href="/terms/"]').count() === 1 && await izin.locator('a[href="/privacy/"]').count() === 1, `${lebar} px Masuk: persetujuan ketentuan dan privasi di bawah tombol Google`);
  if (GBR) await p.screenshot({ path: `${GBR}/masuk-${lebar}.png` });
  ok(!galat.length, `${lebar} px: tanpa galat ${galat.join('; ')}`);
  await c.close();
}
await b.close(); srv.close();
console.log(fail ? `\n${fail} gagal` : '\nSemua lulus');
process.exit(fail ? 1 : 0);
