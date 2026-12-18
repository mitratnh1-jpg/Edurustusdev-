import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url)), DIST = path.join(ROOT, 'web/dist') + '/';
if (!process.env.APP_NO_BUILD || !fs.existsSync(DIST + 'akun/index.html')) execSync('npx vite build web', { cwd: ROOT, stdio: 'ignore' });
const BUILD = process.env.SMOKE_BUILD;
const { default: w } = await import(BUILD + '/worker/index.js');

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };

{
  const env = { ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'https://edu.rutusdev.com' }, ctx = { waitUntil: p => p };
  for (const p of ['/api/edu/plans', '/admin', '/admin/', '/donasi', '/donasi/']) {
    const r = await w.fetch(new Request('https://app.edu.rutusdev.com' + p), env, ctx);
    ok(r.status === 403, `host app: ${p} 403`);
  }
}

const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const PORT = srv.address().port, BASE = `http://localhost:${PORT}/akun/`;
const cfg = fs.readFileSync(DIST + 'tools/sadira/pro/config.js', 'utf8'), API = cfg.match(/apiUrl:\s*'([^']+)'/)[1], REF = new URL(API).hostname.split('.')[0];

const UID = '11111111-1111-4111-8111-111111111111', future = new Date(Date.now() + 30 * 864e5).toISOString();
const plan = (code, name, kind, price, features) => ({ code, name, kind, seats: 1, monthly_price: price, quarter_price: price * 3, semester_price: price * 6, year_price: price * 12, features, docs_limit: 10, storage_mb: 100, submissions_month: 100 });
const ME = {
  email: 'guru@uji.id',
  entitlement: { status: 'active', plan: 'hadir', plan_name: 'Hadir', features: ['hadir'], docs_limit: 10, storage_mb: 100, submissions_month: 100, valid_until: future, items: [{ plan: 'hadir', features: ['hadir'], ends_at: future }] },
  plans: [plan('hadir', 'Hadir', 'app', 15000, ['hadir']), plan('lesson', 'Lesson Planner', 'app', 20000, ['lesson-planner']), plan('quiz', 'Quiz Studio', 'app', 20000, ['quiz-studio']), plan('studio', 'PRO Studio', 'bundle', 39000, ['lesson-planner', 'quiz-studio']), { ...plan('sekolah20', 'PRO Sekolah 20', 'bundle', 300000, ['hadir']), seats: 20 }],
  orders: [], schools: [], memberships: [], hadir_students: 0, trial: null,
};
const CLOUD = { entitlement: ME.entitlement, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UID, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, email: ME.email }) + '.c2ln';
const session = { access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: UID, email: ME.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} } };

const b = await chromium.launch();
async function view(app, me = ME) {
  const ctx = await b.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); }, [`sb-${REF}-auth-token`, JSON.stringify(session)]);
  await ctx.route(/challenges\.cloudflare\.com|accounts\.google\.com|static\.cloudflareinsights\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ body: '' }));
  await ctx.route(API + '/**', r => {
    const u = r.request().url();
    if (u.includes('/rpc/edu_me')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(me) });
    if (u.includes('/auth/v1/user')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(session.user) });
    if (u.includes('/rest/v1/') && r.request().method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': '0-0/0' } });
    return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: u.includes('/rpc/') ? '{}' : '[]' });
  });
  await ctx.route(`http://localhost:${PORT}/api/**`, r => {
    const u = r.request().url();
    if (u.includes('/api/edu/me')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...CLOUD, entitlement: me.entitlement }) });
    return r.fulfill({ contentType: 'application/json', body: '{}' });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + (app ? '?app=1' : '?app=0'));
  await page.waitForSelector('text=Hadir', { timeout: 15000 });
  await page.waitForTimeout(400);
  return { ctx, page };
}
const BUY = /\b(beli|perpanjang|upgrade|checkout|bayar|tambah ke keranjang|keranjang)\b/i;
async function scan(page) {
  const text = await page.evaluate(() => document.body.innerText);
  const buttons = await page.$$eval('button, a, [role=button]', els => els.map(e => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean));
  const hrefs = await page.$$eval('a[href]', els => els.map(e => e.getAttribute('href')));
  return { text, buttons, hrefs };
}
const clean = (s, where) => {
  ok(!/Rp\s?\d/.test(s.text), `${where}: tanpa harga Rp`);
  ok(!s.buttons.some(t => BUY.test(t)), `${where}: tanpa tombol beli/perpanjang/upgrade/keranjang` + (s.buttons.filter(t => BUY.test(t)).length ? ' → ' + s.buttons.filter(t => BUY.test(t)).join(' | ') : ''));
  ok(!/paket sekolah|PRO Sekolah/i.test(s.text), `${where}: tanpa paket sekolah`);
  ok(!/SADIRA/i.test(s.text), `${where}: tanpa SADIRA`);
  ok(!/di situs web|kelola langganan|langganan di/i.test(s.text), `${where}: tanpa arahan mengelola atau membeli di luar app`);
  ok(!/donasi/i.test(s.text) && !s.hrefs.some(h => /donasi/i.test(h || '')), `${where}: tanpa donasi`);
  ok(!s.hrefs.some(h => /#(paket|keranjang|checkout)\b|\/(checkout|bayar|payment)/i.test(h || '')), `${where}: tanpa tautan pembayaran`);
};

{
  const { ctx, page } = await view(false);
  const s = await scan(page);
  ok(/Rp\s?\d/.test(s.text) || s.buttons.some(t => BUY.test(t)), 'kontrol web: tampilan web memang punya jalur beli (pemeriksaan bekerja)');
  ok(await page.waitForSelector('.bot-fab', { state: 'attached', timeout: 3000 }).then(() => true, () => false), 'kontrol web: tombol chatbot tetap ada di web');
  await ctx.close();
}
{
  const { ctx, page } = await view(true);
  ok(await page.evaluate(() => document.documentElement.classList.contains('edu-app')), 'mode app aktif');
  clean(await scan(page), 'app beranda');
  ok(!(await page.$('.bot-fab, [data-bot]')) && !(await page.evaluate(() => [...document.scripts].some(x => /\/bot\.js/.test(x.src)))), 'app: tanpa chatbot');
  for (const h of ['paket', 'keranjang', 'checkout']) {
    await page.evaluate(x => { location.hash = x; }, h);
    await page.waitForTimeout(300);
    const hash = await page.evaluate(() => location.hash);
    ok(hash === '#ruang', `app: #${h} dialihkan ke beranda (${hash})`);
    clean(await scan(page), `app #${h}`);
  }
  for (const h of ['pengumpul', 'cadangan', 'berkas', 'sekolah']) {
    await page.evaluate(x => { location.hash = x; }, h);
    await page.waitForTimeout(400);
    clean(await scan(page), `app #${h}`);
  }
  await ctx.close();
}
{
  const none = { ...ME, entitlement: { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0, items: [] } };
  const { ctx, page } = await view(true, none);
  clean(await scan(page), 'app akun tanpa paket');
  await ctx.close();
}
{
  const ts = require('typescript');
  const tr = f => ts.transpileModule(fs.readFileSync(path.join(ROOT, f), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const code = '(() => {' + tr('web/src/lib/appMode.ts') + tr('web/src/lib/aiNotice.ts') + 'window.__ai = aiNotice; window.__aiKey = AI_NOTICE_KEY; })();';
  const ctx = await b.newContext(), page = await ctx.newPage();
  await page.goto(`http://localhost:${PORT}/tools/sadira/pro/config.js?app=1`);
  await page.addScriptTag({ content: code });
  const p1 = page.evaluate(() => window.__ai());
  await page.waitForSelector('[role=dialog]');
  const txt = await page.textContent('[role=dialog]');
  ok(/kata sandi/.test(txt) && /data pribadi murid/.test(txt) && /bisa keliru/.test(txt) && /tidak menyimpan prompt/.test(txt), 'AI: pemberitahuan memuat isi wajib');
  const red = await page.$eval('[role=dialog] button[aria-label=Tutup]', e => getComputedStyle(e).backgroundColor);
  ok(red === 'rgb(220, 38, 38)', 'AI: tombol X merah');
  await page.click('[role=dialog] button[aria-label=Tutup]');
  ok((await p1) === false && !(await page.evaluate(k => localStorage.getItem(k), await page.evaluate(() => window.__aiKey))), 'AI: X membatalkan dan tidak menandai');
  const p2 = page.evaluate(() => window.__ai());
  await page.click('text=Saya mengerti, lanjutkan');
  ok((await p2) === true && (await page.evaluate(() => localStorage.getItem(window.__aiKey))) === '1', 'AI: setuju menandai sekali');
  ok((await page.evaluate(() => window.__ai())) === true && !(await page.$('[role=dialog]')), 'AI: tidak muncul lagi');
  await ctx.close();
  const c2 = await b.newContext(), p3 = await c2.newPage();
  await p3.goto(`http://localhost:${PORT}/tools/sadira/pro/config.js?app=0`);
  await p3.addScriptTag({ content: code });
  ok((await p3.evaluate(() => window.__ai())) === true && !(await p3.$('[role=dialog]')), 'AI: mode web tidak menampilkan jendela');
  await c2.close();
}
{
  const PAGES = ['/akun/', '/tools/hadir/', '/tools/lesson-planner/', '/tools/assessment-studio/', '/tools/learning-media-studio/', '/tools/quiz-studio/', '/tools/worksheet-studio/', '/tools/sadira/', '/tools/sadira/panduan/'];
  const RUT = 'a[href^="https://rutusdev.com"],a[href^="http://rutusdev.com"],a[href^="https://www.rutusdev.com"]';
  const visible = async (app) => {
    const ctx = await b.newContext(), page = await ctx.newPage(), out = {};
    await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    await page.goto(`http://localhost:${PORT}/tools/sadira/pro/config.js`);
    await page.evaluate(a => { if (a) sessionStorage.setItem('edu.app', '1'); else sessionStorage.removeItem('edu.app'); }, app);
    for (const p of PAGES) {
      await page.goto(`http://localhost:${PORT}${p}`, { waitUntil: 'domcontentloaded' }).catch(() => null);
      await page.waitForTimeout(900);
      out[p] = await page.$$eval(RUT, els => els.filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').length).catch(() => -1);
    }
    await ctx.close();
    return out;
  };
  const web = await visible(false), app = await visible(true);
  ok(Object.values(web).reduce((a, n) => a + Math.max(n, 0), 0) > 0, 'kontrol web: tautan rutusdev.com memang tampil di web (pemeriksaan bekerja) ' + JSON.stringify(web));
  for (const p of PAGES) ok(app[p] === 0, `app ${p}: tanpa tautan ke rutusdev.com (${app[p]})`);
}
await b.close(); srv.close();
console.log(fail ? `\n${fail} GAGAL` : '\nAPP TANPA BELI: SEMUA LULUS'); process.exit(fail ? 1 : 0);
