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
const TRIAL = { status: 'active', plan: 'pro-gratis', plan_name: 'PRO Gratis', features: ['hadir', 'learning-media-studio'], docs_limit: 10, storage_mb: 100, submissions_month: 60, valid_until: future, trial: true, items: [{ plan: 'pro-gratis', name: 'PRO Gratis', kind: 'bundle', features: ['hadir', 'learning-media-studio'], ends_at: future, provisional: false }] };
const ME = { email: 'guru@uji.id', entitlement: TRIAL, plans: [], orders: [], schools: [], memberships: [], hadir_students: 0, trial: { status: 'active' } };
const PRODUCT = { id: 'hadir_pro_guru', plan: 'guru', name: 'PRO Guru', billing: 'prepaid', base_plan: 'monthly-prepaid', students_cap: 200 };
const INTENT = '33333333-3333-4333-8333-333333333333';
const TOKEN = 'tok_' + 'a'.repeat(40);

const b = await chromium.launch();
async function ctxOf({ app = true, on = true, goods = true, owned = false } = {}) {
  const st = { verify: [], mine: [], intents: [] };
  const ctx = await b.newContext({ viewport: { width: 320, height: 720 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([k, v, goods, owned, TOKEN, sku]) => {
    localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); localStorage.setItem('edu.alur', '["hadir","learning-media-studio"]');
    if (!goods) return;
    window.getDigitalGoodsService = async m => {
      if (m !== 'https://play.google.com/billing') throw new Error('metode');
      return {
        getDetails: async ids => ids.map(id => ({ itemId: id, title: 'PRO Guru', price: { currency: 'IDR', value: '49000' }, subscriptionPeriod: 'P1M' })),
        listPurchases: async () => owned ? [{ itemId: sku, purchaseToken: TOKEN }] : []
      };
    };
    window.PaymentRequest = class { constructor(m) { window.__payReq = m; } async show() { return { details: { purchaseToken: TOKEN }, complete: async s => { window.__payDone = s; } }; } };
  }, [`sb-${REF}-auth-token`, JSON.stringify(session), goods, owned, TOKEN, PRODUCT.id]);
  await ctx.route(EXT, r => r.fulfill({ body: '' }));
  await ctx.route(API + '/**', r => {
    const u = r.request().url();
    if (u.includes('/rpc/edu_me')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(ME) });
    if (u.includes('/auth/v1/user')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(session.user) });
    if (u.includes('/rest/v1/') && r.request().method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': '0-0/0' } });
    return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: u.includes('/rpc/') ? '{}' : '[]' });
  });
  await ctx.route(ORIGIN + '/api/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/api/edu/play/config') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ on, package: 'com.rutusdev.edu.hadir', account: 'x', products: on ? [PRODUCT] : [], mine: st.mine }) });
    if (u.pathname === '/api/edu/play/intent') { st.intents.push(r.request().postDataJSON()); return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, intent: INTENT }) }); }
    if (u.pathname === '/api/edu/play/verify') {
      const body = r.request().postDataJSON(); st.verify.push(body);
      st.mine = [{ product: PRODUCT.id, name: 'PRO Guru', state: 'active', auto_renew: false, billing: 'prepaid', ends_at: future, test: true }];
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, access: true, state: 'active', ends_at: future }) });
    }
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ entitlement: TRIAL, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } }) });
  });
  return { ctx, st, url: ORIGIN + (app ? '/akun/?app=1#ruang' : '/akun/?app=0#ruang') };
}
const noWeb = async page => {
  const hrefs = await page.locator('a[href]').evaluateAll(els => els.map(e => e.getAttribute('href')));
  const luar = await page.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('[data-play]').forEach(e => e.remove()); return c.innerText; });
  if (hrefs.some(h => /checkout|keranjang|#paket|rutusdev\.com/.test(h)) || /Rp\s?\d/.test(luar)) { console.log('  tautan/harga:', hrefs.filter(h => /checkout|keranjang|#paket|rutusdev\.com/.test(h)), (luar.match(/.{0,30}Rp\s?\d.{0,20}/) || [''])[0]); return false; }
  return true;
};

{
  const { ctx, st, url } = await ctxOf(), page = await ctx.newPage();
  await page.goto(url);
  const card = page.locator('[data-produk="hadir_pro_guru"]');
  await card.waitFor({ timeout: 15000 });
  const t = await card.innerText();
  ok(/IDR|49\.000/.test(t) && /\/ bulan/.test(t), 'app: harga dan periode dari Google Play');
  ok(/Prabayar/.test(t) && /Tidak diperpanjang otomatis/.test(t) && /tidak ada tagihan berulang/.test(t) && !/diperpanjang otomatis setiap/i.test(t), 'app: teks prabayar tanpa perpanjangan otomatis');
  ok(await page.getByRole('button', { name: 'Pulihkan pembelian' }).count() === 1, 'app: tombol pulihkan pembelian');
  ok(await noWeb(page), 'app: tanpa tautan pembelian web dan tanpa harga web');
  ok(st.verify.length === 0, 'app: tanpa pembelian, tidak ada verifikasi otomatis');
  await card.getByRole('button', { name: 'Beli lewat Google Play' }).click();
  const konf = card.locator('[data-konfirmasi]');
  ok(await konf.isVisible() && (await konf.innerText()).includes('guru@uji.id') && st.intents.length === 0 && !(await page.evaluate(() => window.__payReq)), 'app: akun dikonfirmasi dulu sebelum membuka Google Play');
  await konf.getByRole('button', { name: 'Batal' }).click();
  ok(await card.locator('[data-konfirmasi]').count() === 0 && st.intents.length === 0, 'app: batal tidak membuat niat beli');
  await card.getByRole('button', { name: 'Beli lewat Google Play' }).click();
  await card.getByRole('button', { name: 'Ya, lanjut ke Google Play' }).click();
  await page.getByText('Pembayaran berhasil diverifikasi').waitFor({ timeout: 10000 });
  ok(st.intents.length === 1 && st.intents[0].product === PRODUCT.id, 'app: niat beli dibuat untuk produk sebelum pembayaran');
  ok(st.verify.length === 1 && st.verify[0].token === TOKEN && st.verify[0].product === PRODUCT.id && st.verify[0].intent === INTENT, 'app: token dan niat beli dikirim ke server untuk diverifikasi');
  const req = await page.evaluate(() => window.__payReq);
  ok(req?.[0]?.supportedMethods === 'https://play.google.com/billing' && req?.[0]?.data?.sku === PRODUCT.id, 'app: PaymentRequest memakai Google Play Billing');
  ok(await page.evaluate(() => window.__payDone) === 'success', 'app: pembayaran diselesaikan setelah server memverifikasi');
  const kelola = page.getByRole('link', { name: 'Lihat di Google Play' });
  await kelola.waitFor({ timeout: 5000 });
  ok((await kelola.getAttribute('href')).startsWith('https://play.google.com/store/account/subscriptions?sku=hadir_pro_guru&package=com.rutusdev.edu.hadir'), 'app: tautan ke Google Play untuk paket prabayar');
  ok(/Aktif sampai/.test(await page.locator('[data-play]').innerText()), 'app: tanggal kedaluwarsa paket prabayar ditampilkan');
  ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'app 320 px: kartu langganan tanpa geser samping');
  await ctx.close();
}
{
  const { ctx, st, url } = await ctxOf({ owned: true }), page = await ctx.newPage();
  await page.goto(url);
  await page.getByRole('link', { name: 'Lihat di Google Play' }).waitFor({ timeout: 15000 });
  ok(st.verify.length === 1 && st.verify[0].token === TOKEN, 'app: pembelian lama dipulihkan otomatis sekali');
  await ctx.close();
}
{
  const { ctx, url } = await ctxOf({ goods: false }), page = await ctx.newPage();
  await page.goto(url);
  await page.getByText('Pembelian lewat Google Play sementara tidak tersedia').waitFor({ timeout: 15000 });
  ok(await page.getByRole('button', { name: 'Coba lagi' }).count() === 1, 'app: tanpa Digital Goods tampil status tidak tersedia');
  ok(await noWeb(page), 'app: tanpa jalur pembelian web sebagai cadangan');
  await ctx.close();
}
{
  const { ctx, url } = await ctxOf({ on: false }), page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector('text=Hadir', { timeout: 15000 }); await page.waitForTimeout(1500);
  ok(await page.locator('[data-play]').count() === 0, 'app: saklar mati, kartu Google Play tidak tampil');
  await ctx.close();
}
{
  const { ctx, st, url } = await ctxOf({ app: false }), page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector('text=Hadir', { timeout: 15000 }); await page.waitForTimeout(1500);
  ok(await page.locator('[data-play]').count() === 0 && st.verify.length === 0, 'web: tanpa Google Play Billing');
  await ctx.close();
}

await b.close(); srv.close();
console.log(fail ? `PLAY BILLING E2E GAGAL (${fail})` : 'PLAY BILLING E2E LULUS');
process.exit(fail ? 1 : 0);
