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
async function ctxOf(w = 320) {
  const ctx = await b.newContext({ viewport: { width: w, height: 720 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); localStorage.setItem('edu.alur', '["hadir","learning-media-studio"]'); }, [`sb-${REF}-auth-token`, JSON.stringify(session)]);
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
const box = (page, sel) => page.locator(sel).boundingBox();

{
  const ctx = await ctxOf(), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/?app=0#ruang');
  await page.waitForSelector('text=Hadir', { timeout: 15000 });
  await page.waitForTimeout(500);
  ok(await page.locator('.edu-nav').count() === 0, 'web: tanpa navigasi bawah');
  await page.goto(ORIGIN + '/tools/learning-media-studio/');
  await page.waitForTimeout(800);
  ok(await page.locator('.edu-nav').count() === 0, 'web: studio tanpa navigasi bawah');
  await ctx.close();
}
{
  const ctx = await ctxOf(), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/?app=1#ruang');
  const nav = page.getByRole('navigation', { name: 'Modul guru' });
  await nav.waitFor({ timeout: 15000 });
  const labels = await nav.locator('a, button').allInnerTexts();
  ok(labels.map(s => s.trim()).join('|') === 'Perangkat|Media|Hadir|Asesmen|Kuis & LKPD', 'app: lima tombol modul, Hadir di tengah');
  const c = await box(page, '.edu-nav-c'), i = await box(page, '.edu-nav [data-id="media"] .edu-nav-i'), n = await box(page, '.edu-nav');
  ok(c && i && c.height >= 56 && c.height > i.height * 1.8, 'app: bulatan Hadir lebih besar dari ikon lain');
  ok(c && n && c.y < n.y, 'app: bulatan Hadir menonjol di atas bilah');
  ok(n && Math.round(n.y + n.height) === 720, 'app: bilah menempel di bawah layar');
  ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'app 320 px: tanpa geser samping');
  const sizes = await nav.locator('a, button').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }));
  ok(sizes.every(([w, h]) => w >= 44 && h >= 44), 'app: target sentuh minimal 44 px');
  ok(await nav.locator('[data-id="hadir"]').getAttribute('href') === '/akun/#app/hadir' && await nav.locator('[data-id="perangkat"]').getAttribute('href') === '/tools/lesson-planner/', 'app: modul PRO dibuka di ruang kerja, lainnya versi Free');
  await nav.locator('[data-id="hadir"]').click();
  await page.locator('iframe[src="/tools/hadir/"]').waitFor({ state: 'attached', timeout: 10000 });
  ok(await nav.locator('[data-id="hadir"]').getAttribute('aria-current') === 'page', 'app: Hadir aktif saat dibuka');
  const fr = await box(page, '.edu-frame');
  ok(fr && n && Math.round(fr.y + fr.height) <= Math.round(n.y) + 1, 'app: ruang kerja tidak tertutup navigasi');
  await page.waitForTimeout(1500);
  ok(await page.frameLocator('iframe').locator('.edu-nav').count() === 0, 'app: tanpa navigasi ganda di dalam iframe');
  await nav.getByRole('button', { name: 'Kuis & LKPD' }).click();
  const sheet = page.getByRole('dialog', { name: 'Kuis & LKPD' });
  ok(await sheet.isVisible(), 'app: Kuis & LKPD membuka pilihan');
  ok(await sheet.getByRole('link').count() === 2, 'app: dua pilihan Kuis dan LKPD');
  const x = sheet.getByRole('button', { name: 'Tutup' });
  ok(await x.evaluate(e => getComputedStyle(e).backgroundColor) === 'rgb(220, 38, 38)', 'app: tombol tutup merah');
  await page.keyboard.press('Escape');
  ok(await sheet.count() === 0, 'app: Escape menutup pilihan');
  ok(!/Rp\s?\d/.test(await nav.innerText()), 'app: navigasi tanpa harga');
  await ctx.close();
}
{
  const ctx = await ctxOf(), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/?app=1#ruang');
  await page.getByRole('navigation', { name: 'Modul guru' }).waitFor({ timeout: 15000 });
  await page.goto(ORIGIN + '/tools/learning-media-studio/');
  const nav = page.getByRole('navigation', { name: 'Modul guru' });
  await nav.waitFor({ timeout: 15000 });
  ok(await nav.locator('[data-id="media"]').getAttribute('aria-current') === 'page', 'app: studio Free menandai modulnya aktif');
  const input = page.locator('input:visible').first();
  if (await input.count()) {
    await input.focus();
    ok(!(await nav.isVisible()), 'app: navigasi disembunyikan saat mengetik');
    await input.blur();
    ok(await nav.isVisible(), 'app: navigasi kembali setelah selesai mengetik');
  }
  ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'app studio 320 px: tanpa geser samping');
  await page.emulateMedia({ media: 'print' });
  ok(!(await nav.isVisible()), 'app: navigasi tidak ikut tercetak');
  await ctx.close();
}

await b.close(); srv.close();
console.log(fail ? `NAVIGASI APP GAGAL (${fail})` : 'NAVIGASI APP LULUS');
process.exit(fail ? 1 : 0);
