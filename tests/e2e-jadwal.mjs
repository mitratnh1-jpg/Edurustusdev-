import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url)), DIST = path.join(ROOT, 'web/dist') + '/';
if (!process.env.APP_NO_BUILD || !fs.existsSync(DIST + 'tools/hadir/index.html')) execSync('npx vite build web', { cwd: ROOT, stdio: 'ignore' });

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const PORT = srv.address().port, ORIGIN = `http://localhost:${PORT}`;
const cfg = fs.readFileSync(DIST + 'tools/sadira/pro/config.js', 'utf8'), API = cfg.match(/apiUrl:\s*'([^']+)'/)[1], REF = new URL(API).hostname.split('.')[0];
const NOW = new Date(2026, 11, 18, 7, 40);
const EXT = /challenges\.cloudflare\.com|accounts\.google\.com|static\.cloudflareinsights\.com|fonts\.(googleapis|gstatic)\.com|pagead2|googlesyndication/;
const b = await chromium.launch();
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

{
  const ctx = await b.newContext({ viewport: { width: 320, height: 720 }, serviceWorkers: 'block' });
  await ctx.route(EXT, r => r.fulfill({ body: '' }));
  await ctx.route(API + '/**', r => r.abort());
  const page = await ctx.newPage();
  await page.clock.setFixedTime(NOW);
  await page.goto(ORIGIN + '/tools/hadir/');
  await page.getByRole('button', { name: /data contoh|mode demo|coba/i }).first().click();
  await page.waitForSelector('text=Mode Simulasi', { timeout: 15000 });
  const skip = page.getByRole('button', { name: /lewati|nanti|selesai/i });
  if (await skip.count()) await skip.first().click().catch(() => undefined);
  const strip = page.getByRole('region', { name: /Jadwal hari ini, Jumat/ });
  ok(await strip.isVisible().catch(() => false), 'presensi: strip jadwal hari ini tampil');
  ok(await strip.getByText('07.30 - 08.50').isVisible(), 'presensi: jadwal Jumat contoh tampil');
  ok(await overflow(page) <= 0, 'presensi 320 px: tanpa geser samping');
  await strip.getByRole('button', { name: 'Mulai presensi' }).click();
  const jam = page.locator('input[placeholder="Contoh: 07.15 - 09.15 WIB"]');
  await jam.waitFor({ timeout: 5000 });
  ok((await jam.inputValue()) === '07.30 - 08.50 WIB', 'mulai presensi: jam terisi dari jadwal');
  ok(await page.getByText('Sesuai jadwal mengajar: Jumat 07.30 - 08.50').isVisible(), 'mulai presensi: keterangan sumber jadwal tampil');
  await page.locator('button:has(svg.lucide-x)').first().click();

  await page.getByRole('button', { name: 'Buka menu' }).click();
  await page.getByRole('button', { name: /Jadwal mengajar/ }).click();
  await page.getByRole('heading', { name: 'Jadwal mengajar', level: 1 }).waitFor();
  ok(await page.getByText('5/100 baris').isVisible(), 'tab jadwal: 5 baris contoh');
  ok(await overflow(page) <= 0, 'tab jadwal 320 px: tanpa geser samping');

  await page.getByRole('button', { name: 'Tempel jadwal' }).click();
  await page.getByLabel('Teks jadwal').fill('Senin 10.00 - 11.20 XII TKJ 1 R.3\nSABTU\n07.00-08.20 XII TJAT 2 Bahasa Inggris\nUpacara');
  await page.getByRole('button', { name: 'Baca jadwal' }).click();
  ok(await page.getByText('2 baris siap disimpan').isVisible(), 'tempel: 2 baris terbaca');
  ok(await page.getByText('1 baris dilewati').isVisible(), 'tempel: baris tanpa jam dilewati');
  ok(await overflow(page) <= 0, 'tempel 320 px: tanpa geser samping');
  await page.getByRole('button', { name: 'Tambahkan 2 baris' }).click();
  await page.getByText('7/100 baris').waitFor({ timeout: 5000 });
  ok(true, 'tempel: tersimpan, jumlah menjadi 7');
  const sabtu = await page.evaluate(() => JSON.parse(localStorage.getItem('hndx_merdeka_app_v2_demo_schedules') || '[]').find(x => x.hari === 6));
  ok(sabtu && sabtu.kelas === 'XII TJAT 2' && sabtu.classId && sabtu.mapel === 'Bahasa Inggris', 'tempel: baris Sabtu tersambung ke kelas Hadir');

  await page.getByRole('button', { name: 'Tambah jadwal' }).click();
  const dlg = page.getByRole('dialog', { name: 'Tambah jadwal' });
  await dlg.waitFor({ timeout: 4000 });
  await dlg.getByLabel('Hari', { exact: true }).selectOption('2');
  await dlg.getByLabel('Mulai', { exact: true }).fill('13:00');
  await dlg.getByLabel('Selesai', { exact: true }).fill('12:00');
  await dlg.getByRole('button', { name: 'Simpan jadwal' }).click();
  ok(await dlg.getByText('Jam selesai harus setelah jam mulai.').isVisible(), 'form: jam terbalik ditolak');
  ok(await overflow(page) <= 0, 'form 320 px: tanpa geser samping');
  await dlg.getByLabel('Selesai', { exact: true }).fill('14:20');
  await dlg.getByRole('button', { name: 'Simpan jadwal' }).click();
  await page.getByText('8/100 baris').waitFor({ timeout: 5000 });
  ok(true, 'form: jadwal manual tersimpan');

  page.once('dialog', d => d.accept());
  await page.getByRole('button', { name: /^Hapus jadwal Selasa 13\.00/ }).click();
  await page.getByText('7/100 baris').waitFor({ timeout: 5000 });
  ok(true, 'hapus satu jadwal dengan konfirmasi');

  await page.getByRole('button', { name: 'Buka menu' }).click();
  await page.getByRole('button', { name: /Jurnal mengajar/ }).click();
  await page.getByRole('button', { name: /catat|tambah|agenda baru/i }).first().click();
  ok(await page.getByText(/Sesuai jadwal mengajar: Jumat 07\.30 - 08\.50/).isVisible().catch(() => false), 'jurnal: formulir baru terisi dari jadwal hari ini');
  await page.evaluate(() => sessionStorage.setItem('edu.jadwal.mulai', 'd3a10000-0000-4000-8000-000000000005'));
  await page.reload();
  await page.getByRole('button', { name: /data contoh|mode demo|coba/i }).first().click();
  const jam2 = page.locator('input[placeholder="Contoh: 07.15 - 09.15 WIB"]');
  ok(await jam2.waitFor({ timeout: 10000 }).then(async () => (await jam2.inputValue()) === '07.30 - 08.50 WIB', () => false), 'dari Beranda: Hadir membuka formulir presensi jadwal yang dipilih');
  ok(await page.evaluate(() => sessionStorage.getItem('edu.jadwal.mulai')) === null, 'dari Beranda: penanda dipakai sekali');
  await ctx.close();
}

const UID = '11111111-1111-4111-8111-111111111111';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UID, role: 'authenticated', exp: Math.floor(NOW.getTime() / 1000) + 3600 }) + '.c2ln';
const session = { access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(NOW.getTime() / 1000) + 3600, user: { id: UID, email: 'guru@uji.id', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} } };
const ROWS = [{ id: 'aaaaaaaa-0000-4000-8000-000000000001', class_id: 'c1', hari: 5, jam_mulai: '07:00:00', jam_selesai: '08:20:00', kelas: 'VIII B', mapel: 'Matematika', ruang: 'R.7', catatan: '' }, { id: 'aaaaaaaa-0000-4000-8000-000000000002', class_id: null, hari: 5, jam_mulai: '10:00:00', jam_selesai: '11:20:00', kelas: 'IX C', mapel: 'Statistika', ruang: '', catatan: '' }];
const ME0 = { email: 'guru@uji.id', entitlement: { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 }, plans: [], orders: [], schools: [], memberships: [], hadir_students: 0, trial: null };
const PRO = { ...ME0, entitlement: { status: 'active', plan: 'hadir', plan_name: 'Hadir', features: ['hadir'], docs_limit: 10, storage_mb: 100, submissions_month: 100, valid_until: '2027-06-01T00:00:00Z', items: [{ plan: 'hadir', name: 'Hadir', kind: 'app', features: ['hadir'], ends_at: '2027-06-01T00:00:00Z', provisional: false }] } };
for (const [app, ME] of [[false, PRO], [true, PRO], [true, ME0]]) {
  const ctx = await b.newContext({ viewport: { width: 320, height: 720 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); localStorage.setItem('edu.alur', '["hadir"]'); }, [`sb-${REF}-auth-token`, JSON.stringify(session)]);
  await ctx.route(EXT, r => r.fulfill({ body: '' }));
  await ctx.route(API + '/**', r => {
    const u = r.request().url();
    if (u.includes('/rest/v1/teaching_schedules')) { return r.fulfill({ contentType: 'application/json', body: JSON.stringify(ROWS) }); }
    if (u.includes('/rpc/edu_me')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(ME) });
    if (u.includes('/auth/v1/user')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(session.user) });
    if (u.includes('/rest/v1/') && r.request().method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': '0-0/0' } });
    return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: u.includes('/rpc/') ? '{}' : '[]' });
  });
  await ctx.route(ORIGIN + '/api/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ entitlement: ME.entitlement, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } }) }));
  const page = await ctx.newPage();
  await page.clock.setFixedTime(NOW);
  await page.goto(ORIGIN + '/akun/?app=' + (app ? 1 : 0) + '#ruang');
  const w = app ? 'app' : 'web';
  const sec = page.getByRole('region', { name: 'Jadwal hari ini, Jumat' });
  if (ME === ME0) {
    await page.waitForSelector('text=Hadir', { timeout: 15000 }); await page.waitForTimeout(1500);
    ok(await sec.count() === 0, 'akun app tanpa Hadir: kartu jadwal tidak tampil (tanpa tombol ke modul terkunci)');
    await ctx.close();
    continue;
  }
  const seen = await sec.waitFor({ timeout: 15000 }).then(() => true, () => false);
  ok(seen, `akun ${w}: kartu jadwal hari ini tampil di Beranda`);
  if (seen) {
    ok(await sec.getByText('IX C').waitFor({ timeout: 8000 }).then(() => true, () => false) && await sec.getByText('07.00 - 08.20').isVisible(), `akun ${w}: dua jadwal Jumat tampil`);
    ok(await sec.getByRole('button', { name: 'Mulai presensi' }).count() === 1 && await sec.getByText('Kelas belum ada di Hadir').isVisible(), `akun ${w}: tombol mulai hanya untuk kelas yang tersambung`);
    ok(await overflow(page) <= 0, `akun ${w} 320 px: tanpa geser samping`);
    await sec.getByRole('button', { name: 'Mulai presensi' }).click();
    const dibuka = await page.waitForSelector('iframe[src="/tools/hadir/"]', { state: 'attached', timeout: 10000 }).then(() => true, () => false);
    ok(dibuka, `akun ${w}: mulai presensi membuka Hadir di ruang kerja`);
  }
  await ctx.close();
  if (!app) {
    const c2 = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
    await c2.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); }, [`sb-${REF}-auth-token`, JSON.stringify(session)]);
    await c2.route(EXT, r => r.fulfill({ body: '' }));
    let n = 0;
    await c2.route(API + '/**', r => { if (r.request().url().includes('/rest/v1/teaching_schedules')) { n++; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(ROWS) }); } return r.fulfill({ contentType: 'application/json', body: '[]' }); });
    await c2.route(ORIGIN + '/api/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
    const p2 = await c2.newPage();
    await p2.clock.setFixedTime(NOW);
    await p2.goto(ORIGIN + '/tools/learning-media-studio/');
    await p2.waitForSelector('#edu-jadwal-mapel', { state: 'attached', timeout: 15000 }).catch(() => undefined);
    const opts = await p2.$$eval('#edu-jadwal-mapel option', o => o.map(x => x.value));
    ok(opts.includes('Matematika') && opts.includes('Statistika'), 'studio: saran mapel dari jadwal tersedia');
    await p2.waitForTimeout(300);
    const linked = await p2.$$eval('input[list="edu-jadwal-mapel"], input[list="edu-jadwal-kelas"]', e => e.length);
    ok(linked >= 1, 'studio: kolom mapel atau kelas memakai saran jadwal');
    await p2.reload();
    await p2.waitForSelector('#edu-jadwal-mapel', { state: 'attached', timeout: 15000 }).catch(() => undefined);
    ok(n === 1, 'studio: jadwal di-cache per sesi, satu permintaan saja');
    await c2.close();
    const c3 = await b.newContext({ serviceWorkers: 'block' });
    let m = 0;
    await c3.route(EXT, r => r.fulfill({ body: '' }));
    await c3.route(API + '/**', r => { m++; return r.abort(); });
    await c3.route(/\/tools\/sadira\/pro\/config\.js/, r => { m++; return r.continue(); });
    const p3 = await c3.newPage();
    await p3.goto(ORIGIN + '/tools/learning-media-studio/');
    await p3.waitForTimeout(1200);
    ok(m === 0, 'studio tanpa login: tidak ada permintaan jadwal');
    await c3.close();
  }
}

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
for (const [nama, app, userAgent, rujuk, tampil] of [['aplikasi Android', 1, UA, true, true], ['host app tanpa TWA', 1, UA, false, false], ['peramban web Android', 0, UA, false, false], ['host app di desktop', 1, undefined, true, false], ['iPhone', 1, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', true, false]]) {
  const ctx = await b.newContext({ viewport: { width: 320, height: 720 }, serviceWorkers: 'block', ...(userAgent ? { userAgent } : {}) });
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); localStorage.setItem('edu.alur', '["hadir"]'); }, [`sb-${REF}-auth-token`, JSON.stringify(session)]);
  if (rujuk) await ctx.addInitScript(() => { if (window === window.top) Object.defineProperty(document, 'referrer', { get: () => 'android-app://com.rutusdev.edu.hadir/' }); });
  await ctx.route(EXT, r => r.fulfill({ body: '' }));
  await ctx.route(API + '/**', r => {
    const u = r.request().url();
    const body = u.includes('/rest/v1/teaching_schedules') ? ROWS : u.includes('/rpc/edu_me') ? PRO : u.includes('/auth/v1/user') ? session.user : u.includes('/rpc/') ? {}
      : u.includes('/rest/v1/classes') ? [{ id: 'c1', nama_kelas: 'VIII B', tingkat: 'VIII', jurusan: '', tahun_ajaran: '2026/2027', semester: 'Ganjil', mapel: 'Matematika', kkm: 75, formatif_count: 5, tp_titles: {} }]
      : u.includes('/rest/v1/students') ? [{ id: 's1', nisn: '1', no_urut: 1, nama: 'Ani', gender: 'P', class_id: 'c1', kontak_ortu: '', catatan: '' }] : [];
    return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/1' }, body: r.request().method() === 'HEAD' ? '' : JSON.stringify(body) });
  });
  await ctx.route(ORIGIN + '/api/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ entitlement: PRO.entitlement, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } }) }));
  const page = await ctx.newPage();
  await page.clock.setFixedTime(NOW);
  await page.goto(ORIGIN + '/akun/?app=' + app + '#app/hadir');
  await page.waitForSelector('iframe[src="/tools/hadir/"]', { state: 'attached', timeout: 15000 });
  const h = page.frameLocator('iframe[src="/tools/hadir/"]');
  await h.getByRole('button', { name: 'Buka menu' }).click();
  await h.getByRole('button', { name: /Jadwal mengajar/ }).click();
  await h.getByText('2/100 baris').waitFor({ timeout: 15000 });
  const pasang = h.getByRole('link', { name: 'Pasang pengingat mengajar' }), mati = h.getByRole('link', { name: 'Matikan pengingat' });
  ok((await pasang.count() === 1) === tampil && (await mati.count() === 1) === tampil, `pengingat, ${nama}: tombol ${tampil ? 'tampil' : 'tidak tampil'}`);
  if (tampil) {
    ok(/^intent:\/\/reminder\?d=/.test(await pasang.getAttribute('href')) && /^intent:\/\/reminder\?a=mati#/.test(await mati.getAttribute('href')) && await pasang.getAttribute('target') === '_top' && await mati.getAttribute('target') === '_top', `pengingat, ${nama}: tautan intent dibuka dari jendela utama`);
    ok((await pasang.boundingBox()).height >= 44 && (await mati.boundingBox()).height >= 44, `pengingat, ${nama}: tombol cukup besar untuk disentuh`);
    ok(await pasang.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 0, `pengingat, ${nama} 320 px: tanpa geser samping`);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  }
  await ctx.close();
}

await b.close(); srv.close();
console.log(fail ? `JADWAL E2E GAGAL (${fail})` : 'JADWAL E2E LULUS');
process.exit(fail ? 1 : 0);
