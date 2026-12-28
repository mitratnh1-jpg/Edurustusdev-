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
const ALL = ['hadir', 'lesson-planner', 'learning-media-studio', 'assessment-studio', 'quiz-studio', 'worksheet-studio'];
const meOf = f => ({ ...ME, entitlement: { ...ME.entitlement, features: f, items: [{ ...ME.entitlement.items[0], features: f }] } });
async function ctxOf(w = 320, login = true, alur = true, me = ME) {
  const ctx = await b.newContext({ viewport: { width: w, height: 720 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([k, v, login, alur]) => { if (login) localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); if (alur) localStorage.setItem('edu.alur', JSON.stringify(alur)); }, [`sb-${REF}-auth-token`, JSON.stringify(session), login, alur && ALL]);
  await ctx.route(EXT, r => r.fulfill({ body: '' }));
  await ctx.route(API + '/**', r => {
    const u = r.request().url();
    if (u.includes('/rpc/edu_me')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(me) });
    if (u.includes('/auth/v1/user')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(session.user) });
    if (u.includes('/rest/v1/') && r.request().method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': '0-0/0' } });
    return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: u.includes('/rpc/') ? '{}' : '[]' });
  });
  await ctx.route(ORIGIN + '/api/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ entitlement: me.entitlement, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } }) }));
  return ctx;
}
const box = (page, sel) => page.locator(sel).boundingBox();
const NAV = { name: 'Navigasi utama' };

{
  const ctx = await ctxOf(), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/?app=0#ruang');
  await page.waitForSelector('text=Hadir', { timeout: 15000 });
  await page.waitForTimeout(500);
  ok(await page.locator('.edu-nav').count() === 0, 'web: tanpa navigasi bawah');
  await page.goto(ORIGIN + '/tools/learning-media-studio/?mandiri');
  await page.waitForTimeout(800);
  ok(await page.locator('.edu-nav').count() === 0, 'web: studio tanpa navigasi bawah');
  ok(new URL(page.url()).pathname === '/tools/learning-media-studio/', 'web: versi Free mandiri tetap terbuka');
  await ctx.close();
}
{
  const ctx = await ctxOf(320, false), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/?app=1');
  await page.getByRole('button', { name: /^Masuk/ }).first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
  ok(await page.locator('.edu-nav').count() === 0, 'app: halaman masuk tanpa navigasi bawah');
  ok(!/versi Free/i.test(await page.locator('body').innerText()), 'app: halaman masuk tanpa versi Free');
  await ctx.close();
}
{
  const ctx = await ctxOf(), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/?app=1#ruang');
  const nav = page.getByRole('navigation', NAV);
  await nav.waitFor({ timeout: 15000 });
  const labels = await nav.locator('a, button').allInnerTexts();
  ok(labels.map(s => s.trim()).join('|') === 'Beranda|Perangkat|Hadir|Asesmen|Lainnya', 'app: Beranda, Perangkat, Hadir di tengah, Asesmen, Lainnya');
  ok(await nav.locator('[data-id="beranda"]').getAttribute('aria-current') === 'page', 'app: Beranda aktif di dasbor');
  const c = await box(page, '.edu-nav-c'), i = await box(page, '.edu-nav [data-id="beranda"] .edu-nav-i'), n = await box(page, '.edu-nav');
  ok(c && i && c.height >= 56 && c.height > i.height * 1.8, 'app: bulatan Hadir lebih besar dari ikon lain');
  ok(c && n && c.y < n.y, 'app: bulatan Hadir menonjol di atas bilah');
  const bg = () => page.evaluate(() => getComputedStyle(document.querySelector('.edu-nav-c')).backgroundColor);
  ok(await bg() === 'rgb(255, 255, 255)', 'app: bulatan Hadir putih bila Hadir belum dibuka');
  ok(n && Math.round(n.y + n.height) === 720, 'app: bilah menempel di bawah layar');
  ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'app 320 px: tanpa geser samping');
  const sizes = await nav.locator('a, button').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }));
  ok(sizes.every(([w, h]) => w >= 44 && h >= 44), 'app: target sentuh minimal 44 px');
  const rects = await nav.locator('a, button').evaluateAll(els => els.map(e => e.getBoundingClientRect()).map(r => [r.left, r.right]));
  ok(rects.every((r, k) => k === 0 || r[0] >= rects[k - 1][1] - 1), 'app: tombol navigasi tidak saling tumpang tindih');
  const hrefs = await nav.locator('a').evaluateAll(els => els.map(e => e.getAttribute('href')));
  ok(hrefs.every(h => h.startsWith('/akun/')) && !hrefs.some(h => h.includes('/tools/')), 'app: semua tombol ke ruang kerja akun, tanpa versi Free');
  ok(await page.locator('[data-terkunci]').count() === 1 && await page.getByRole('button', { name: /Buka Lesson Planner/ }).count() === 0, 'app: modul terkunci diringkas satu kartu');
  await nav.locator('[data-id="perangkat"]').click();
  const toast = page.locator('.edu-nav-toast');
  await toast.waitFor({ timeout: 3000 });
  ok(/belum termasuk paket akun Anda/.test(await toast.innerText()), 'app: modul terkunci memberi pesan, tidak membuka versi Free');
  ok(!page.url().includes('#app/lesson-planner'), 'app: modul terkunci tidak dibuka');
  await nav.locator('[data-id="hadir"]').click();
  await page.locator('iframe[src="/tools/hadir/"]').waitFor({ state: 'attached', timeout: 10000 });
  ok(await nav.locator('[data-id="hadir"]').getAttribute('aria-current') === 'page', 'app: Hadir aktif saat dibuka');
  await page.waitForTimeout(400);
  ok(await bg() === 'rgb(3, 105, 161)', 'app: bulatan Hadir biru saat Hadir dibuka');
  const fr = await box(page, '.edu-frame');
  ok(fr && n && Math.round(fr.y + fr.height) <= Math.round(n.y) + 1, 'app: ruang kerja tidak tertutup navigasi');
  await page.waitForTimeout(1500);
  ok(await page.frameLocator('iframe').locator('.edu-nav').count() === 0, 'app: tanpa navigasi ganda di dalam iframe');
  await nav.locator('[data-id="beranda"]').click();
  await page.waitForTimeout(500);
  ok(new URL(page.url()).hash === '#ruang' && await page.locator('iframe').count() === 0, 'app: Beranda kembali ke dasbor utama');
  await nav.getByRole('button', { name: 'Lainnya' }).click();
  const sheet = page.getByRole('dialog', { name: 'Modul lainnya' });
  ok(await sheet.isVisible(), 'app: Lainnya membuka pilihan');
  ok(await sheet.getByRole('link').count() === 3, 'app: pilihan Media, Kuis, LKPD');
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
  await page.getByRole('navigation', NAV).waitFor({ timeout: 15000 });
  await page.goto(ORIGIN + '/tools/learning-media-studio/?mandiri');
  await page.waitForURL(u => u.pathname === '/akun/', { timeout: 10000 });
  ok(new URL(page.url()).hash === '#app/learning-media-studio', 'app: studio versi Free dialihkan ke ruang kerja akun');
  const nav = page.getByRole('navigation', NAV);
  await nav.waitFor({ timeout: 15000 });
  ok(await nav.locator('[data-id="lainnya"]').getAttribute('aria-current') === 'page', 'app: Lainnya aktif untuk Media');
  await page.locator('iframe').waitFor({ state: 'attached', timeout: 10000 });
  const input = page.frameLocator('iframe').locator('input:visible').first();
  if (await input.count()) {
    await input.focus();
    await page.waitForTimeout(200);
    ok(!(await nav.isVisible()), 'app: navigasi disembunyikan saat mengetik');
    await input.blur();
    await page.waitForTimeout(200);
    ok(await nav.isVisible(), 'app: navigasi kembali setelah selesai mengetik');
  }
  ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'app studio 320 px: tanpa geser samping');
  await page.emulateMedia({ media: 'print' });
  ok(!(await nav.isVisible()), 'app: navigasi tidak ikut tercetak');
  await ctx.close();
}
{
  const ctx = await ctxOf(360, true, true, meOf(ALL)), page = await ctx.newPage();
  for (const [slug, sel] of [['assessment-studio', '.edu-sub-nav'], ['worksheet-studio', '.ws-nav'], ['quiz-studio', '.al-nav']]) {
    await page.goto(ORIGIN + '/akun/?app=1#app/' + slug);
    await page.locator('iframe').waitFor({ state: 'attached', timeout: 15000 });
    const f = page.frameLocator('iframe'), nav = f.locator(sel).first();
    await nav.waitFor({ timeout: 15000 });
    await page.waitForTimeout(600);
    const nb = await nav.boundingBox(), hb = await f.locator('.eh-top .eh-nav').boundingBox(), ab = await f.locator('.eh-top .eh-acts').boundingBox().catch(() => null);
    ok(nb && hb && nb.y >= hb.y && nb.y + nb.height <= hb.y + hb.height + 1, `app ${slug}: bilah langkah pindah ke header atas`);
    ok(nb && (!ab || !ab.width || nb.x + nb.width <= ab.x + 1), `app ${slug}: bilah langkah tidak menimpa tombol header`);
    await page.reload();
  }
  await page.goto(ORIGIN + '/akun/?app=1#app/lesson-planner');
  await page.locator('iframe').waitFor({ state: 'attached', timeout: 15000 });
  const lp = page.frameLocator('iframe');
  await lp.getByRole('button', { name: 'Lewati dulu' }).click({ timeout: 15000 }).catch(() => 0);
  await lp.locator('.edu-top-steps').waitFor({ timeout: 15000 });
  ok(await lp.getByRole('button', { name: /^Lanjut ke|^Kembali ke/ }).count() === 0, 'app Lesson Planner: tanpa tombol Kembali dan Lanjut');
  ok(await lp.locator('.edu-sticky-b').count() === 0, 'app Lesson Planner: tanpa bilah bawah');
  await ctx.close();
}
{
  const ctx = await ctxOf(360, true, false), page = await ctx.newPage();
  await page.goto(ORIGIN + '/akun/?app=1#app/hadir');
  const mulai = page.getByRole('button', { name: 'Mulai Hadir' });
  await mulai.waitFor({ timeout: 15000 });
  ok(await page.getByRole('checkbox').count() === 0, 'app: tutorial tanpa kotak centang');
  await mulai.click();
  await page.locator('iframe[src="/tools/hadir/"]').waitFor({ state: 'attached', timeout: 10000 });
  await page.reload();
  await page.locator('iframe[src="/tools/hadir/"]').waitFor({ state: 'attached', timeout: 15000 });
  ok(await page.getByRole('button', { name: 'Mulai Hadir' }).count() === 0, 'app: tutorial hanya tampil sekali');
  await page.getByRole('button', { name: 'Tutorial Hadir' }).click();
  ok(await page.getByRole('button', { name: 'Mulai Hadir' }).isVisible(), 'app: tutorial bisa dibuka lagi lewat tombol ?');
  await ctx.close();
}

{
  const ctx = await ctxOf(360, true, true, meOf([...ALL, 'sadira'])), page = await ctx.newPage();
  const scan = () => {
    const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
    const foot = [...document.querySelectorAll('footer, .edu-ft, #ftr')].filter(e => vis(e) && e.innerText.trim());
    const don = [...document.querySelectorAll('a, button')].filter(e => vis(e) && /dona/i.test(e.innerText + ' ' + (e.getAttribute('href') || '')));
    return { foot: foot.length, don: don.length };
  };
  for (const slug of [...ALL, 'sadira']) {
    await page.goto(ORIGIN + '/akun/?app=1#app/' + slug);
    const mulai = page.getByRole('button', { name: /^Mulai/ });
    await page.locator('iframe').or(mulai).first().waitFor({ state: 'attached', timeout: 15000 });
    if (await mulai.count()) await mulai.first().click();
    await page.locator('iframe').waitFor({ state: 'attached', timeout: 15000 });
    await page.frameLocator('iframe').locator('body').waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    const fr = page.frames().find(f => f !== page.mainFrame() && f.url().includes('/tools/'));
    const r = fr ? await fr.evaluate(scan) : { foot: -1, don: -1 };
    ok(r.foot === 0 && r.don === 0, `app ${slug}: tanpa footer donasi`);
  }
  for (const pth of ['/tools/sadira/', '/tools/sadira/panduan/']) {
    await page.goto(ORIGIN + pth);
    await page.waitForTimeout(1200);
    const r = await page.evaluate(scan);
    ok(r.don === 0 && r.foot === 0, `app ${pth}: tanpa footer donasi`);
  }
  await page.goto(ORIGIN + '/tools/lesson-planner/#donasi');
  await page.waitForTimeout(1200);
  ok(!/Dukung|Donasi/i.test(await page.locator('body').innerText()), 'app: #donasi tidak membuka halaman donasi');
  await ctx.close();
}

{
  const ctx = await ctxOf(360, true, true, meOf(ALL)), page = await ctx.newPage();
  await ctx.route(API + '/rest/v1/classes**', r => r.request().method() === 'GET' ? r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ id: 'c1', user_id: UID, nama_kelas: 'X TO 5', mapel: 'Informatika', created_at: '2026-01-01' }]) }) : r.fallback());
  await ctx.route(API + '/rest/v1/students**', r => r.request().method() === 'GET' ? r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ id: 's1', nisn: '1', no_urut: 1, nama: 'Ani', gender: 'P', class_id: 'c1', created_at: '2026-01-01' }]) }) : r.fallback());
  await ctx.route(API + '/rest/v1/teaching_schedules**', r => r.request().method() === 'GET' ? r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ id: 'aaaaaaaa-0000-4000-8000-000000000001', class_id: 'c1', hari: 1, jam_mulai: '07:00:00', jam_selesai: '08:20:00', kelas: 'X TO 5', mapel: 'Informatika', ruang: '', catatan: '' }]) }) : r.fallback());
  await page.goto(ORIGIN + '/akun/?app=1#app/hadir');
  await page.locator('iframe').waitFor({ state: 'attached', timeout: 15000 });
  await page.waitForTimeout(1200);
  const mulai = page.getByRole('button', { name: /^Mulai/ });
  if (await mulai.count()) await mulai.first().click();
  const f = page.frameLocator('iframe');
  await f.locator('.eh-menu').waitFor({ timeout: 15000 });
  await page.waitForTimeout(800);
  const mb = await f.locator('.eh-menu').boundingBox(), kb = await f.locator('.eh-acts button[aria-haspopup="menu"]').boundingBox();
  ok(mb && kb && mb.x < 40 && mb.x + mb.width < kb.x, 'app Hadir: tombol menu di kiri, pilihan kelas di kanan');
  await f.locator('.eh-menu').click();
  await f.getByRole('button', { name: /Profil dan kop cetak/ }).click();
  await page.waitForTimeout(800);
  const fr = page.frames().find(x => x.url().includes('/tools/hadir/'));
  const r = await fr.evaluate(() => {
    const t = [...document.querySelectorAll('div')].find(d => d.className.includes('md:absolute') && /RUANG PENDIDIK/.test(d.innerText || ''));
    const h = [...document.querySelectorAll('span')].find(x => x.innerText === 'IDENTITAS RESMI');
    if (!t || !h) return null;
    const a = t.getBoundingClientRect(), c = h.getBoundingClientRect();
    return a.bottom <= c.top || c.bottom <= a.top || a.right <= c.left || c.right <= a.left;
  });
  ok(r === true, 'app Hadir: label Ruang Pendidik tidak menabrak kartu profil');
  await ctx.close();
}

for (const app of [1, 0]) {
  const nama = app ? 'app' : 'web', ctx = await ctxOf(360, false), page = await ctx.newPage();
  await page.route(ORIGIN + '/api/edu/plans', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ plans: [], sadira_price: 0 }) }));
  await page.goto(ORIGIN + '/akun/?app=' + app);
  await page.locator('.au-side').waitFor({ timeout: 15000 });
  await page.waitForTimeout(600);
  const rel = () => page.evaluate(() => document.querySelector('.au-side').getBoundingClientRect().top - document.querySelector('.au-auth').getBoundingClientRect().top);
  const rekam = pilih => page.evaluate(pilih => new Promise(selesai => {
    const h = document.documentElement, r = [], mulai = performance.now();
    document.querySelector(pilih).click();
    const lihat = () => {
      const t = performance.now() - mulai;
      if (h.classList.contains('au-tiba')) r.push({ t, y: parseFloat(getComputedStyle(h, '::view-transition-group(au-panel)').translate.split(' ')[1]) || 0, lama: +getComputedStyle(h, '::view-transition-old(au-lama)').opacity, tinggi: innerHeight });
      else if (r.length) return selesai({ r, t });
      if (t > 6000) return selesai({ r, t });
      requestAnimationFrame(lihat);
    };
    requestAnimationFrame(lihat);
  }), pilih);
  const y0 = await rel();
  for (const [arah, judul] of [['turun', 'Buat akun'], ['naik', 'Masuk']]) {
    const { r, t } = await rekam('.au-ghost'), tanda = arah === 'turun' ? 1 : -1;
    ok((await page.locator('.au-title').innerText()).startsWith(judul), `${nama} HP: tombol membuka ${judul}`);
    ok(r.length > 8 && t >= 1200 && t < 6000, `${nama} HP ${arah}: gerakan pelan sampai selesai (${Math.round(t)} ms, ${r.length} bingkai)`);
    ok(r.slice(1).every((v, i) => (v.y - r[i].y) * tanda >= -.5) && Math.abs(r[0].y) > 100 && Math.abs(r.at(-1).y) < 30, `${nama} HP ${arah}: panel meluncur satu arah dari tempat lama ke tempat baru`);
    ok(r.filter(v => v.t < 600).every(v => v.lama > .99), `${nama} HP ${arah}: isian lama tidak hilang tiba-tiba`);
    ok(await page.evaluate(() => !document.documentElement.className.match(/au-(geser|tiba)/) && !document.getAnimations().some(a => a.effect.pseudoElement?.includes('view-transition'))), `${nama} HP ${arah}: tidak ada sisa animasi`);
    ok(Math.abs((await rel()) - y0) < 2 === (arah === 'naik'), `${nama} HP ${arah}: letak akhir panel benar`);
  }
  await page.locator('.au-ghost').click();
  await page.waitForTimeout(80);
  await page.evaluate(() => document.querySelector('.au-ghost').click());
  await page.waitForTimeout(2200);
  ok((await page.locator('.au-title').innerText()).startsWith('Buat akun'), `${nama} HP: ketukan ganda tidak membatalkan perpindahan`);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.au-ghost').click();
  await page.waitForTimeout(60);
  ok((await page.locator('.au-title').innerText()).startsWith('Masuk') && await page.evaluate(() => document.getAnimations().filter(a => a.effect.pseudoElement?.includes('view-transition') || a.effect.target?.closest?.('.au-auth')).length === 0), `${nama} HP: gerakan dimatikan bila pengguna memilih gerak minimal`);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => { document.startViewTransition = undefined; });
  await page.locator('.au-ghost').click();
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector('.au-side').getAnimations().some(a => a.effect.getTiming().duration >= 800)), `${nama} HP: peramban lama tetap memakai geseran pelan`);
  await page.waitForTimeout(1200);
  ok((await page.locator('.au-title').innerText()).startsWith('Buat akun'), `${nama} HP: peramban lama tetap berpindah`);
  await ctx.close();
}

{
  const ctx = await ctxOf(1024, false), page = await ctx.newPage();
  await page.route(ORIGIN + '/api/edu/plans', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ plans: [], sadira_price: 0 }) }));
  await page.goto(ORIGIN + '/akun/?app=0');
  await page.locator('.au-side').waitFor({ timeout: 15000 });
  await page.locator('.au-ghost').click();
  await page.waitForTimeout(80);
  ok(await page.evaluate(() => document.querySelector('.au-auth').classList.contains('swap') && document.querySelector('.au-side').getAnimations().some(a => a.animationName === 'au-left')), 'web layar lebar: animasi kiri kanan tidak berubah');
  await ctx.close();
}

{
  const ctx = await ctxOf(800, false), page = await ctx.newPage();
  await page.route('**/turnstile/**', r => r.fulfill({ contentType: 'text/javascript', body: "window.turnstile={render:(e,o)=>{window.__ts=o;setTimeout(()=>{const d=document.createElement('div');d.style.height=(o.size==='compact'?140:65)+'px';e.append(d)},300);return 'x'},remove(){},reset(){}}" }));
  await page.goto(ORIGIN + '/akun/?app=1');
  await page.locator('.au-side').waitFor({ timeout: 15000 });
  await page.waitForTimeout(900);
  for (const mode of ['Buat akun', 'Masuk']) {
    await page.evaluate(() => {
      window.__r = [];
      const lama = document.querySelector('.au-auth'), mulai = performance.now();
      const ukur = () => {
        const a = document.querySelector('.au-auth'), s = a.querySelector('.au-side'), f = a.querySelector('.au-form');
        const ra = a.getBoundingClientRect(), rs = s.getBoundingClientRect(), rf = f.getBoundingClientRect();
        if (a !== lama) window.__r.push({ h: ra.height, x: rs.left - ra.left, bawah: rs.bottom - ra.bottom, o: +getComputedStyle(f).opacity, tutup: Math.min(rs.right, rf.right) - Math.max(rs.left, rf.left), lebar: rs.width });
        if (performance.now() - mulai < 1600) requestAnimationFrame(ukur);
      };
      requestAnimationFrame(ukur);
    });
    await page.locator('.au-ghost').click();
    await page.waitForTimeout(1800);
    const r = await page.evaluate(() => window.__r), beda = r.slice(1).map((v, i) => v.h - r[i].h);
    ok((await page.locator('.au-title').innerText()).startsWith(mode) && r.length > 5, `app tablet: pindah ke ${mode}`);
    ok(!(beda.some(d => d > 1) && beda.some(d => d < -1)), `app tablet ${mode}: tinggi kartu berubah satu arah, tidak melompat`);
    ok(r.every(v => Math.abs(v.bawah) <= 3), `app tablet ${mode}: panel tidak terpotong kartu`);
    ok(r.every(v => v.tutup < v.lebar * .5 || v.o < .1), `app tablet ${mode}: isian baru muncul setelah panel lewat`);
  }
  ok(await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.au-side')); return s.zIndex === '1' && s.position === 'relative' && s.userSelect === 'none' && getComputedStyle(document.querySelector('.au-mark')).userSelect === 'none'; }), 'app tablet: panel di atas isian, logo dan judul tidak bisa terpilih');
  ok(await page.evaluate(() => window.__ts?.language === 'id'), 'kotak verifikasi keamanan berbahasa Indonesia');
  await ctx.close();
}

await b.close(); srv.close();
console.log(fail ? `NAVIGASI APP GAGAL (${fail})` : 'NAVIGASI APP LULUS');
process.exit(fail ? 1 : 0);
