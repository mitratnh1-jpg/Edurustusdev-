import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url)), DIST = path.join(ROOT, 'web/dist') + '/';
if (!process.env.APP_NO_BUILD || !fs.existsSync(DIST + 'akun/index.html')) execSync('npx vite build web', { cwd: ROOT, stdio: 'ignore' });

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const ORIGIN = `http://localhost:${srv.address().port}`;
const cfg = fs.readFileSync(DIST + 'tools/sadira/pro/config.js', 'utf8'), API = cfg.match(/apiUrl:\s*'([^']+)'/)[1], REF = new URL(API).hostname.split('.')[0];
const EXT = /challenges\.cloudflare\.com|accounts\.google\.com|static\.cloudflareinsights\.com|fonts\.(googleapis|gstatic)\.com|pagead2|googlesyndication/;
const UID = '11111111-1111-4111-8111-111111111111', exp = Math.floor(Date.now() / 1000) + 3600;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UID, role: 'authenticated', exp }) + '.c2ln';
const session = { access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: { id: UID, email: 'guru@uji.id', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} } };
const future = new Date(Date.now() + 30 * 864e5).toISOString();
const ME = { email: 'guru@uji.id', entitlement: { status: 'active', plan: 'x', plan_name: 'PRO', features: ['hadir', 'learning-media-studio'], docs_limit: 10, storage_mb: 100, submissions_month: 100, valid_until: future, items: [{ plan: 'x', name: 'PRO', kind: 'bundle', features: ['hadir', 'learning-media-studio'], ends_at: future, provisional: false }] }, plans: [], orders: [], schools: [], memberships: [], hadir_students: 0, trial: null };

const b = await chromium.launch();
async function ctxOf(login, w = 360) {
  const ctx = await b.newContext({ viewport: { width: w, height: 720 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([k, v, login]) => { if (login) localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); localStorage.setItem('edu.alur', '["hadir","learning-media-studio"]'); }, [`sb-${REF}-auth-token`, JSON.stringify(session), login]);
  await ctx.route(EXT, r => r.fulfill({ body: '' }));
  await ctx.route(API + '/**', r => {
    const u = r.request().url();
    if (u.includes('/rpc/edu_me')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(ME) });
    if (u.includes('/auth/v1/user')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(session.user) });
    if (u.includes('/rest/v1/') && r.request().method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': '0-0/0' } });
    return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: u.includes('/rpc/') ? '{}' : '[]' });
  });
  await ctx.route(ORIGIN + '/api/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ entitlement: ME.entitlement, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } }) }));
  return ctx;
}
const BOT = '.bot-fab';
const botLoaded = page => page.evaluate(() => [...document.scripts].some(x => /\/bot-fab\.js/.test(x.src)));
const shown = page => page.evaluate(() => { const e = document.querySelector('.bot-fab'); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; });
{
  const ctx = await ctxOf(false), page = await ctx.newPage();
  await page.goto(ORIGIN + '/tools/lesson-planner/');
  ok(await page.waitForSelector(BOT, { state: 'attached', timeout: 4000 }).then(() => true, () => false), 'web Free: chatbot tetap ada di studio');
  await ctx.close();
}
{
  const ctx = await ctxOf(true), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/');
  await page.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('edu.ruang') || 'null')?.apps?.length > 0; } catch { return false; } }, null, { timeout: 8000 });
  ok(await page.waitForFunction(() => { const e = document.querySelector('.bot-fab'); return e && !e.hidden; }, null, { timeout: 4000 }).then(() => true, () => false), 'PRO: chatbot muncul di dasbor /akun/');
  await page.evaluate(() => { location.hash = '#app/hadir'; });
  await page.waitForSelector('iframe', { timeout: 8000 });
  ok(!(await shown(page)), 'PRO: chatbot tersembunyi saat studio dibuka di ruang kerja');
  const fr = page.frames().find(f => f !== page.mainFrame() && f.url().includes('/tools/'));
  await page.waitForTimeout(600);
  ok(!!fr && !(await fr.$(BOT)), 'PRO: tidak ada chatbot di dalam iframe studio');
  await page.evaluate(() => { location.hash = ''; });
  ok(await page.waitForFunction(() => { const e = document.querySelector('.bot-fab'); return e && !e.hidden; }, null, { timeout: 4000 }).then(() => true, () => false), 'PRO: chatbot kembali saat ke dasbor');
  await page.goto(ORIGIN + '/tools/lesson-planner/?mandiri');
  await page.waitForTimeout(1200);
  ok(!(await page.$(BOT)) && !(await botLoaded(page)), 'PRO: studio dibuka langsung tanpa chatbot');
  await page.goto(ORIGIN + '/tools/learning-media-studio/?mandiri');
  await page.waitForTimeout(1200);
  ok(!(await page.$(BOT)) && !(await botLoaded(page)), 'PRO: studio lain juga tanpa chatbot');
  await ctx.close();
}

await b.close(); srv.close();
console.log(fail ? `CHATBOT PRO GAGAL (${fail})` : 'CHATBOT PRO LULUS');
process.exit(fail ? 1 : 0);
