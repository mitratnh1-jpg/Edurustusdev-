import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { chromium } = createRequire(ROOT)('playwright');
const db = new DatabaseSync(':memory:');
for (const f of fs.readdirSync(ROOT + 'migrations').filter((x) => x.endsWith('.sql')).sort()) db.exec(fs.readFileSync(`${ROOT}migrations/${f}`, 'utf8'));
const JUMLAH = db.prepare("SELECT COUNT(*) n FROM applications WHERE status = 'published'").get().n;
for (let i = 1; i <= 3; i++) db.prepare("INSERT INTO articles (id,title,slug,excerpt,status,published_at) VALUES (?,?,?,?,'published',?)").run('u' + i, 'Artikel uji ' + i, 'uji-' + i, 'Ringkasan uji.', new Date(Date.now() - i * 864e5).toISOString());

const st = (sql, a = []) => ({
  bind: (...x) => st(sql, x),
  all: async () => ({ results: db.prepare(sql).all(...a), meta: {} }),
  first: async () => db.prepare(sql).get(...a) ?? null,
  run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }),
});
const env = { DB: { prepare: (s) => st(s), batch: (l) => Promise.all(l.map((s) => s.all())) }, ASSETS: { fetch: async () => new Response('', { status: 404 }) }, MEDIA: { get: async () => null } };
globalThis.caches = { default: { match: async () => undefined, put: async () => {}, delete: async () => true } };
const { default: w } = await import(process.env.SMOKE_BUILD + '/worker/index.js');
const JENIS = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4' };
const srv = http.createServer(async (q, r) => {
  const p = q.url.split('?')[0], f = path.join(ROOT, 'web/public', p);
  if (!p.endsWith('/') && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { 'content-type': JENIS[path.extname(f)] || 'application/octet-stream' }); return r.end(fs.readFileSync(f)); }
  const x = await w.fetch(new Request(ORIGIN + q.url), env, { waitUntil() {} });
  r.writeHead(x.status, Object.fromEntries(x.headers));
  r.end(Buffer.from(await x.arrayBuffer()));
}).listen(0);
const ORIGIN = `http://localhost:${srv.address().port}`;

let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };
const b = await chromium.launch();
const FON = { wajar: 'inter-700-normal.woff2', lebar: 'montserrat-latin-800-normal.woff2' };
const fon = (r, nama) => {
  const u = new URL(r.request().url());
  if (u.hostname === 'fonts.googleapis.com') return r.fulfill({ contentType: 'text/css', body: "@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;src:url(https://fonts.gstatic.com/uji.woff2) format('woff2')}" });
  if (u.hostname === 'fonts.gstatic.com') return r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(`${ROOT}.claude/kit/fonts/${FON[nama]}`) });
  return r.fulfill({ body: '' });
};
const buka = async (lebar, tinggi, opsi = {}, nama = 'wajar') => {
  const c = await b.newContext({ viewport: { width: lebar, height: tinggi }, serviceWorkers: 'block', ...opsi });
  await c.route((u) => u.origin !== ORIGIN, (r) => fon(r, nama));
  const p = await c.newPage(), galat = [];
  p.on('pageerror', (e) => galat.push(e.message));
  await p.goto(ORIGIN + '/');
  await p.locator('.hero-ui').waitFor();
  await p.evaluate(() => document.fonts.load("700 40px 'Plus Jakarta Sans'").then(() => document.fonts.ready));
  return { c, p, galat };
};
const kePamer = async (p) => {
  await p.locator('.pm-rel').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90));
  await p.locator('.pm-n:not([hidden])').waitFor({ state: 'attached' });
};
const posisi = (p, s = '.pm-rel') => p.locator(s).evaluate((e) => Math.round(e.scrollLeft));
const diam = async (p, s) => { let x = -1; for (let i = 0; i < 40; i++) { const n = await posisi(p, s); if (n === x) return n; x = n; await p.waitForTimeout(120); } return x; };
const ketukTab = async (p, t) => { await diam(p, '.pm-tab'); await t.click(); };
const kini = async (p) => { await diam(p); return p.locator('.pm-rel').evaluate((e) => Math.round(e.scrollLeft / e.clientWidth)); };
const pas = (p) => p.locator('.pm-rel').evaluate((e) => Math.abs(e.scrollLeft / e.clientWidth - Math.round(e.scrollLeft / e.clientWidth)) < 0.01);
const video = (p, slug) => p.locator(`#pamer-${slug} video`).evaluate((v) => ({ jalan: !v.paused && !v.ended, bisu: v.muted, isi: !!v.currentSrc, t: v.currentTime }));
const rekam = (p, slug) => p.locator(`#pamer-${slug} video`).evaluate((v) => { const t = performance.now(); v.rekam = []; for (const n of ['play', 'playing', 'pause', 'waiting', 'stalled', 'seeking', 'seeked', 'ended', 'error']) v.addEventListener(n, () => v.rekam.push(`${n}@${v.currentTime.toFixed(2)}/${Math.round(performance.now() - t)}ms`)); });
const jejak = (p, slug) => p.locator(`#pamer-${slug} video`).evaluate((v) => { const f = v.getVideoPlaybackQuality(); return ' ' + JSON.stringify({ t: v.currentTime, lama: v.duration, jeda: v.paused, selesai: v.ended, siap: v.readyState, cari: v.seeking, bingkai: f.totalVideoFrames, jatuh: f.droppedVideoFrames, terlihat: document.visibilityState, rekam: v.rekam.slice(-20) }); });
const tunggu = async (f, ms = 12000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await f()) return true; await new Promise((r) => setTimeout(r, 120)); } return false; };

for (const nama of ['wajar', 'lebar']) for (const [l, t] of [[320, 568], [360, 600], [390, 760], [430, 860], [740, 360], [768, 1024], [820, 1100], [901, 560], [1000, 542], [1024, 600], [1280, 720], [1440, 900], [1920, 1000]]) {
  const { c, p, galat } = await buka(l, t, {}, nama);
  const m = await p.evaluate(() => {
    const k = (s) => document.querySelector(s).getBoundingClientRect(), h = k('.hslide-intro .h0'), a = k('.intro .cta'), g = k('.intro-art'), u = k('.hero-ui');
    return { atas: h.top - k('.hd').bottom, bawah: u.top - Math.max(a.bottom, g.bottom), lebar: document.documentElement.scrollWidth - innerWidth, fon: document.fonts.check("700 40px 'Plus Jakarta Sans'") && [...document.fonts].some((f) => f.status === 'loaded'), baris: Math.round(h.height / parseFloat(getComputedStyle(document.querySelector('.hslide-intro .h0')).lineHeight)) };
  });
  ok(m.atas >= 8 && m.bawah >= 8 && m.lebar <= 0 && m.fon && (nama === 'lebar' || m.baris === 2) && !galat.length, `hero ${l}x${t} fon ${nama}: judul dan tombol tidak tertutup ${JSON.stringify(m)} ${galat.join('; ')}`);
  await c.close();
}

const film = (p) => p.evaluate(() => {
  const t = document.querySelector('.hero-track'), v = document.querySelector('.hf-v video'), s = document.querySelectorAll('.hero-segs i')[1];
  return { ke: Math.round(t.scrollLeft / t.clientWidth), jalan: !!v && !v.paused && !v.ended, bisu: !!v && v.muted, t: v ? v.currentTime : 0, jam: [...document.querySelectorAll('.hf-j li')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.querySelector('b').textContent).join(), isi: Number((s.firstChild.style.transform.match(/[\d.]+/) || [0])[0]) };
});
const keFilm = async (p) => { await p.getByRole('button', { name: 'Slide berikutnya' }).click(); return tunggu(() => p.evaluate(() => { const t = document.querySelector('.hero-track'); return Math.abs(t.scrollLeft - t.clientWidth) < 1; })); };
const maju = (p, t) => p.locator('.hf-v video').evaluate((v, x) => { v.currentTime = x < 0 ? v.duration + x : x; }, t);

{
  const { c, p, galat } = await buka(1280, 800), media = [];
  p.on('request', (r) => { if (r.url().includes('.mp4')) media.push(r.url()); });
  const s = await p.evaluate(() => ({ h1: document.querySelectorAll('h1').length, label: [...document.querySelectorAll('.hero-track > *')].map((e) => e.getAttribute('aria-label')).join(), alt: document.querySelector('.hf-v img').alt.length, h2: document.querySelector('.hslide-film h2').textContent }));
  ok(s.h1 === 1 && s.alt > 40 && s.h2 === 'Dari bel masuk sampai bel pulang' && s.label === '1 dari 5,2 dari 5,3 dari 5,4 dari 5,5 dari 5', 'film: slide kedua, satu h1, dan urutan slide benar ' + JSON.stringify(s));
  ok(!media.length, 'film: video belum diunduh saat halaman dibuka');
  ok(await tunggu(async () => (await film(p)).ke === 1 && (await film(p)).jalan, 15000) && (await film(p)).bisu && media.length === 1 && media[0].includes('/hero/sehari.mp4'), 'film: slide pindah sendiri lalu video berputar tanpa suara');
  await maju(p, 7.5);
  ok(await tunggu(async () => (await film(p)).jam === '08.30') && (await film(p)).isi > 0.3, 'film: jam dan garis kemajuan mengikuti video');
  await p.getByRole('button', { name: 'Jeda putar otomatis' }).click();
  ok(await tunggu(async () => !(await film(p)).jalan), 'film: tombol jeda menghentikan video');
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Lanjutkan putar otomatis' }).click();
  ok(await tunggu(async () => (await film(p)).jalan) && (await film(p)).t > 7, 'film: dilanjutkan dari tempat berhenti');
  await p.evaluate(() => scrollTo(0, innerHeight));
  ok(await tunggu(async () => !(await film(p)).jalan), 'film: berhenti saat halaman digulir');
  await p.evaluate(() => scrollTo(0, 0));
  ok(await tunggu(async () => (await film(p)).jalan), 'film: lanjut saat kembali ke atas');
  const besar = () => p.evaluate(() => { const k = document.querySelector('.hf-v'), r = k.getBoundingClientRect(); return document.fullscreenElement === k && Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2; });
  await p.getByRole('button', { name: 'Layar penuh', exact: true }).click();
  ok(await tunggu(besar) && (await film(p)).jalan, 'film: layar penuh tetap berputar');
  await maju(p, -0.2);
  ok(await tunggu(async () => !(await film(p)).jalan) && await besar(), 'film: selesai di layar penuh tidak memindahkan slide');
  await p.locator('.hf-v .main').click();
  ok(await tunggu(async () => (await film(p)).jalan), 'film: bisa diputar ulang di layar penuh');
  await p.locator('.hf-v').getByRole('button', { name: 'Keluar dari layar penuh' }).click();
  ok(await tunggu(async () => !(await besar()) && (await film(p)).jalan) && (await film(p)).ke === 1, 'film: keluar dari layar penuh kembali ke slide yang sama');
  await p.mouse.move(600, 300);
  await maju(p, -0.4);
  ok(await tunggu(async () => (await film(p)).ke === 2, 4000), 'film: selesai lalu pindah ke slide berikutnya, juga saat tetikus di atas slide');
  await p.getByRole('button', { name: 'Slide sebelumnya' }).click();
  ok(await tunggu(async () => (await film(p)).ke === 1 && (await film(p)).jalan) && (await film(p)).t < 3 && media.length === 1, 'film: kembali ke slide memutar dari awal tanpa mengunduh ulang');
  await p.locator('.hf-b a').click();
  ok(await tunggu(() => p.evaluate(() => { const y = document.querySelector('#pm-judul').getBoundingClientRect().top; return y >= document.querySelector('.hd').getBoundingClientRect().bottom && y < innerHeight / 2; })) && !galat.length, 'film: tombol menuju bagian Lihat cara kerjanya ' + galat.join('; '));
  await c.close();
}

for (const [l, t] of [[320, 568], [360, 600], [390, 760], [430, 860], [740, 360], [820, 1100], [1000, 542], [1280, 800], [1920, 1000]]) for (const nama of ['wajar', 'lebar']) {
  const { c, p, galat } = await buka(l, t, {}, nama), media = [];
  p.on('request', (r) => { if (r.url().includes('.mp4')) media.push(r.url()); });
  await keFilm(p);
  const main = await tunggu(async () => (await film(p)).jalan);
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  const m = await p.evaluate(() => {
    const k = (s) => document.querySelector(s).getBoundingClientRect();
    return { atas: Math.round(k('.hf-h').top - k('.hd').bottom), bawah: Math.round(k('.hero-ui').top - k('.hf-b').bottom), luber: document.documentElement.scrollWidth - innerWidth, keluar: [...document.querySelectorAll('.hf-h,.hf-j li,.hf-b > *')].filter((e) => e.getBoundingClientRect().right > innerWidth || e.scrollWidth > e.clientWidth + 1).length, kecil: [...document.querySelectorAll('.hf-b > :not([hidden])')].filter((e) => e.offsetHeight < 44).length };
  });
  ok(main && media[0].includes(l <= t ? 'sehari-tegak.mp4' : 'sehari.mp4') && m.atas >= 8 && m.bawah >= 8 && m.luber <= 0 && !m.keluar && !m.kecil && !galat.length, `film ${l}x${t} fon ${nama}: muat dan memakai versi layar yang tepat ${JSON.stringify(m)} ${galat.join('; ')}`);
  if (process.env.FOTO && nama === 'wajar') await p.screenshot({ path: `${process.env.FOTO}/film-${l}x${t}.png` });
  await c.close();
}

{
  const { c, p } = await buka(1280, 800, { reducedMotion: 'reduce' }), media = [];
  p.on('request', (r) => { if (r.url().includes('.mp4')) media.push(r.url()); });
  await keFilm(p);
  await p.waitForTimeout(600);
  ok(!media.length && !(await film(p)).jalan, 'film: gerak dikurangi menampilkan gambar diam');
  await p.getByRole('button', { name: 'Putar video', exact: true }).first().click();
  ok(await tunggu(async () => (await film(p)).jalan), 'film: gerak dikurangi tetap bisa diputar dengan tombol');
  await maju(p, -0.3);
  await p.waitForTimeout(1500);
  ok((await film(p)).ke === 1 && !(await film(p)).jalan, 'film: gerak dikurangi tidak berpindah sendiri');
  await c.close();
}

{
  const { c, p, galat } = await buka(1280, 800);
  await p.route('**/hero/*.mp4*', (r) => r.fulfill({ status: 404, body: '' }));
  await keFilm(p);
  await p.mouse.move(5, 5);
  ok(await tunggu(async () => (await film(p)).ke === 2, 20000) && !galat.length, 'film: gagal diunduh, gambar tampil lalu slide tetap berpindah ' + galat.join('; '));
  await c.close();
}

{
  const { c, p } = await buka(1000, 542);
  const tanpaVersi = await p.evaluate(() => [...document.querySelectorAll('script[src="/edu.js"],link[href="/edu.css"]')].length);
  ok(tanpaVersi === 0, 'skrip dan gaya utama bernomor versi, simpanan lama di browser tidak terpakai');
  await c.close();
}

{
  const { c, p, galat } = await buka(1280, 800), media = [];
  p.on('request', (r) => { if (r.url().includes('.mp4')) media.push(r.url()); });
  await p.waitForTimeout(400);
  ok(!media.length, 'pameran: video belum diunduh sebelum bagiannya terlihat');
  const hero = () => p.evaluate(() => { const h = document.querySelector('.hero'), r = h.getBoundingClientRect(), k = document.querySelector('.hd').getBoundingClientRect().bottom; return { gaya: getComputedStyle(h).position, atas: Math.round(r.top - k), bawah: Math.round(r.bottom - k), tinggi: document.documentElement.scrollHeight }; });
  const awal = await hero();
  let sempat = false;
  await p.mouse.move(640, 400);
  for (let i = 0; i < 60; i++) {
    await p.mouse.wheel(0, 90);
    await p.waitForTimeout(25);
    sempat ||= await p.evaluate(() => { const r = document.querySelector('.pm-rel').getBoundingClientRect(); return r.top < innerHeight / 3 && r.bottom > innerHeight / 2; });
  }
  await p.waitForTimeout(500);
  ok(sempat && !media.length, 'gulir: video tidak diunduh bila bagiannya hanya dilewati');
  const jauh = await hero();
  ok(awal.gaya === 'sticky' && jauh.gaya === 'relative' && jauh.bawah < 0 && jauh.tinggi === awal.tinggi, 'gulir: Hero dilepas setelah tertutup tanpa menggeser isi halaman ' + JSON.stringify([awal, jauh]));
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  ok(await tunggu(async () => (await hero()).gaya === 'sticky' && (await hero()).atas === awal.atas), 'gulir: Hero menempel lagi saat kembali ke atas');
  ok(await p.evaluate(() => ['.hd', '.pm-p'].every((x) => { const g = getComputedStyle(document.querySelector(x)); return g.backdropFilter === 'none' && g.transform === 'none'; })), 'gulir: bilah atas tanpa efek buram dan kartu video tidak diputar');
  await kePamer(p);
  const [kiri, kanan] = [p.getByRole('button', { name: 'Aplikasi sebelumnya' }), p.getByRole('button', { name: 'Aplikasi berikutnya' })];
  const tab = p.locator('.pm-tab a');
  ok(await p.locator('.pm-s').count() === JUMLAH && await tab.count() === JUMLAH && JUMLAH >= 8, `pameran: semua ${JUMLAH} aplikasi tampil`);
  const tautan = await p.evaluate(() => [...document.querySelectorAll('.pm-s')].every((s) => s.querySelector('h3 a[href^="/apps/"]') && s.querySelector('.pm-buka[href^="/tools/"]') && s.querySelector('.pm-v img[alt]').alt.length > 10));
  ok(tautan && await p.locator('.pm-at a[href="/apps/"]').count() === 1, 'pameran: tautan rincian, tombol buka, keterangan gambar, dan semua aplikasi ada');
  await kanan.click();
  ok(await kini(p) === 1 && await pas(p), 'pameran: panah kanan pindah satu slide');
  await kiri.click();
  ok(await kini(p) === 0, 'pameran: panah kiri kembali');
  await kiri.click();
  ok(await kini(p) === JUMLAH - 1, 'pameran: dari slide pertama ke slide terakhir');
  await kanan.click();
  ok(await kini(p) === 0, 'pameran: dari slide terakhir ke slide pertama');
  await p.locator('.pm-rel').focus();
  await p.keyboard.press('ArrowRight');
  ok(await kini(p) === 1, 'pameran: papan ketik pindah slide');
  await p.evaluate(() => document.activeElement.blur());
  await ketukTab(p, tab.nth(3));
  ok(await kini(p) === 3 && await tab.nth(3).getAttribute('aria-current') === 'true' && await p.locator('.pm-tab a[aria-current]').count() === 1, 'pameran: nama aplikasi membuka slidenya');

  const semua = await p.locator('.pm-s').evaluateAll((a) => a.map((e) => e.id.slice(6)));
  const macet = [];
  for (const [i, s] of semua.entries()) {
    await tab.nth(i).evaluate((e) => e.click());
    await kini(p);
    if (!await tunggu(async () => await p.locator(`#pamer-${s} video`).count() > 0 && (await video(p, s)).jalan)) macet.push(s);
  }
  ok(semua.length === JUMLAH && !macet.length, 'video: kedelapan aplikasi punya video yang berputar' + (macet.length ? ': macet ' + macet.join(',') : ''));
  await tab.first().evaluate((e) => e.click());
  await kini(p);
  const slug = await p.locator('.pm-v[data-video]').first().evaluate((e) => e.closest('.pm-s').id.slice(6));
  const urut = await p.locator('.pm-s').evaluateAll((a, s) => a.findIndex((e) => e.id === 'pamer-' + s), slug);
  await ketukTab(p, tab.nth(urut));
  ok(await tunggu(async () => (await video(p, slug)).jalan) && (await video(p, slug)).bisu, 'video: berputar sendiri tanpa suara');
  await p.getByRole('button', { name: /^Jeda video/ }).first().click();
  ok(!(await video(p, slug)).jalan, 'video: tombol jeda');
  await p.locator(`#pamer-${slug} .pm-k:not(.pm-f)`).click();
  ok(await tunggu(async () => (await video(p, slug)).jalan), 'video: tombol putar');
  const besar = () => p.locator(`#pamer-${slug} .pm-v`).evaluate((e) => { const r = e.getBoundingClientRect(), v = e.querySelector('video').getBoundingClientRect(); return document.fullscreenElement === e && Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2 && Math.abs(v.width - innerWidth) < 2; });
  await p.locator(`#pamer-${slug} .pm-f`).click();
  ok(await tunggu(besar) && (await video(p, slug)).jalan, 'video: layar penuh memenuhi layar dan tetap berputar');
  await rekam(p, slug);
  await p.locator(`#pamer-${slug} video`).evaluate((v) => { v.currentTime = v.duration - 0.2; });
  const usai = await tunggu(async () => !(await video(p, slug)).jalan) && await besar();
  ok(usai, 'video: selesai di layar penuh tidak memindahkan slide' + (usai ? '' : await jejak(p, slug)));
  await p.evaluate(() => { window.dispatchEvent(new Event('scroll')); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(600);
  ok(await p.locator(`#pamer-${slug} video`).evaluate((v) => v.ended), 'video: sisa gulir di layar penuh tidak memutar ulang video yang selesai');
  await p.locator(`#pamer-${slug} .pm-k:not(.pm-f)`).click();
  ok(await tunggu(async () => (await video(p, slug)).jalan), 'video: bisa diputar ulang di layar penuh');
  await p.getByRole('button', { name: /^Keluar dari layar penuh/ }).click();
  ok(await tunggu(() => p.evaluate(() => !document.fullscreenElement && !document.querySelector('.pm-v.penuh'))) && await kini(p) === urut && await pas(p), 'video: keluar layar penuh kembali ke slide yang sama');
  await p.evaluate(() => scrollTo(0, 0));
  ok(await tunggu(async () => !(await video(p, slug)).jalan), 'video: berhenti saat tidak terlihat');
  await kePamer(p);
  ok(await tunggu(async () => (await video(p, slug)).jalan), 'video: lanjut saat terlihat lagi');
  await p.mouse.click(5, 5);
  await p.locator(`#pamer-${slug} video`).evaluate((v) => { v.currentTime = v.duration - 0.4; });
  ok(await tunggu(async () => await kini(p) === (urut + 1) % JUMLAH) && await pas(p), 'video: selesai lalu pindah ke slide berikutnya');
  await ketukTab(p, tab.nth(0));
  await kini(p);
  await p.locator('.pm-s').first().locator('.pm-buka').click();
  await p.waitForURL('**/tools/**');
  ok(!galat.length, 'pameran: tombol buka menuju aplikasi, tanpa galat ' + galat.join('; '));
  await c.close();
}

for (const [nama, l, t] of [['HP kecil', 320, 640], ['HP', 390, 760], ['tablet tegak', 820, 1100], ['tablet mendatar', 1000, 542]]) {
  const { c, p, galat } = await buka(l, t, { hasTouch: true, isMobile: true });
  await kePamer(p);
  const cdp = await c.newCDPSession(p), k = await p.locator('.pm-rel').boundingBox();
  const usap = async (dx, dy) => {
    const mulai = { x: Math.round(l * (dx < 0 ? 0.8 : 0.5)), y: Math.round(k.y + 220) };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [mulai] });
    for (let i = 1; i <= 12; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: mulai.x + (dx * i) / 12, y: mulai.y + (dy * i) / 12 }] });
      await p.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(300);
  };
  await usap(-l * 0.6, 0);
  ok(await kini(p) === 1 && await pas(p), `${nama}: usap jari pindah satu slide`);
  const y = await p.evaluate(() => scrollY);
  await usap(0, -160);
  ok(await p.evaluate(() => scrollY) > y + 80 && await kini(p) === 1, `${nama}: usap ke atas tetap menggulir halaman`);
  const u = await p.evaluate(() => {
    const kotak = (e) => e.getBoundingClientRect(), s = document.querySelectorAll('.pm-s')[1], di = (e) => { const r = kotak(e); return r.left >= -1 && r.right <= innerWidth + 1; };
    return { luber: document.documentElement.scrollWidth - innerWidth, teks: [...s.querySelectorAll('.pm-t > *'), s.querySelector('.pm-v')].every(di), besar: [...document.querySelectorAll('.pm-tab a,.pm-buka,.pm .pm-k')].every((e) => e.offsetHeight >= 40) };
  });
  ok(u.luber <= 0 && u.teks && u.besar && !galat.length, `${nama}: muat di layar, tombol cukup besar ${JSON.stringify(u)} ${galat.join('; ')}`);
  if (process.env.FOTO) await p.locator('.pm').screenshot({ path: `${process.env.FOTO}/pameran-${l}.png` });
  await c.close();
}

{
  const c = await b.newContext({ viewport: { width: 390, height: 760 }, javaScriptEnabled: false }), p = await c.newPage();
  await c.route((u) => u.origin !== ORIGIN, (r) => r.abort());
  await p.goto(ORIGIN + '/');
  ok(await p.locator('.pm-s h3 a').count() === JUMLAH && await p.locator('.pm-n').isHidden() && !(await p.locator('.pm .pm-k').count()), 'pameran: tanpa skrip semua aplikasi tetap ada');
  await c.close();
}

{
  const kosong = await (await fetch(ORIGIN + '/')).text();
  ok(kosong.includes('Bacaan terbaru untuk guru') && (kosong.match(/<article class="mj-k/g) || []).length === 3, 'bacaan: tiga artikel tampil tiga kartu');
  const hapus = db.prepare("UPDATE articles SET status = 'draft' WHERE id LIKE 'u%'"), kembali = db.prepare("UPDATE articles SET status = 'published' WHERE id LIKE 'u%'");
  hapus.run();
  const nol = await (await fetch(ORIGIN + '/')).text();
  ok(nol.includes('pertama sedang disiapkan') && !nol.includes('class="mj"'), 'bacaan: tanpa artikel tampil keterangan');
  db.prepare("UPDATE articles SET status = 'published' WHERE id = 'u1'").run();
  const satu = await (await fetch(ORIGIN + '/')).text();
  ok(satu.includes('mj-utama') && !satu.includes('mj-daftar'), 'bacaan: satu artikel tampil sebagai sampul saja');
  kembali.run();
  const kata = 'kata '.repeat(1000), hari = (n) => new Date(Date.now() - n * 864e5).toISOString();
  db.prepare("UPDATE articles SET title = ?, body_md = ?, cover_key = 'og-default.png' WHERE id = 'u1'").run('Judul "panjang" <b>uji</b> ' + 'pembelajaranberdiferensiasi'.repeat(3), kata);
  db.prepare("INSERT INTO guides (id,title,slug,summary,body_md,status,published_at) VALUES ('g1','Panduan uji','uji-1','Ringkas',?,'published',?)").run('kata '.repeat(600), hari(1.5));
  for (let i = 4; i <= 6; i++) db.prepare("INSERT INTO articles (id,title,slug,excerpt,status,published_at) VALUES (?,?,?,?,'published',?)").run('u' + i, 'Artikel uji ' + i, 'uji-' + i, 'Ringkasan uji.', hari(i));
  const html = await (await fetch(ORIGIN + '/')).text(), bagian = html.slice(html.indexOf('class="mj-kepala"'), html.indexOf('Prinsip kami'));
  const menit = [...bagian.matchAll(/<span>(\d+) menit baca/g)].map((x) => Number(x[1])), tujuan = [...bagian.matchAll(/<h3><a href="([^"]+)"/g)].map((x) => x[1]);
  ok(menit.join() === '5,3,1,1,1' && tujuan.join() === '/articles/uji-1/,/guides/uji-1/,/articles/uji-2/,/articles/uji-3/,/articles/uji-4/', `bacaan: lima terbaru berurutan, menit dari isi masing-masing ${menit}`);
  const halaman = await (await fetch(ORIGIN + '/articles/uji-1/')).text();
  ok(halaman.includes('5 menit baca') && !bagian.includes('<b>uji</b>'), 'bacaan: menit sama dengan halaman artikel, judul diamankan');
  for (const [l, t] of [[320, 640], [390, 760], [700, 1000], [890, 1280], [1280, 800]]) {
    const { c, p, galat } = await buka(l, t);
    await p.locator('.mj').scrollIntoViewIfNeeded();
    const u = await p.evaluate(() => {
      const kotak = (s) => document.querySelector(s).getBoundingClientRect(), utama = kotak('.mj-utama'), daftar = kotak('.mj-daftar');
      return { luber: document.documentElement.scrollWidth - innerWidth, samping: daftar.left > utama.right, keluar: [...document.querySelectorAll('.mj-k *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length, kecil: [...document.querySelectorAll('.mj-pil a')].filter((e) => e.offsetHeight < 44).length, latar: getComputedStyle(document.querySelector('.mj-utama .mj-img')).backgroundColor };
    });
    ok(u.luber <= 0 && !u.keluar && !u.kecil && u.latar === 'rgb(30, 67, 201)' && u.samping === (l >= 700) && !galat.length, `bacaan ${l}px: muat, tombol cukup besar, ${u.samping ? 'dua kolom' : 'satu kolom'} ${galat.join('; ')}`);
    if (process.env.FOTO) await p.locator('.sec-black').screenshot({ path: `${process.env.FOTO}/bacaan-${l}.png` });
    if (l === 390) {
      await p.locator('.mj-daftar').scrollIntoViewIfNeeded();
      await p.waitForTimeout(500);
      const g = await p.locator('.mj-daftar .mj-img').first().boundingBox();
      await p.mouse.click(g.x + g.width / 2, g.y + g.height / 2);
      await p.waitForURL('**/guides/uji-1/');
      ok(true, 'bacaan: mengetuk gambar membuka tulisan');
    }
    await c.close();
  }
}

{
  const { c, p } = await buka(1280, 800, { reducedMotion: 'reduce' }), media = [];
  p.on('request', (r) => { if (r.url().includes('.mp4')) media.push(r.url()); });
  await kePamer(p);
  await p.getByRole('button', { name: 'Aplikasi berikutnya' }).click();
  await p.waitForTimeout(120);
  ok(await posisi(p) > 1000, 'gerak dikurangi: berpindah langsung tanpa animasi');
  await p.waitForTimeout(800);
  ok(!media.length && await p.locator('.pm .pm-k').first().innerText() === 'Putar', 'gerak dikurangi: video menunggu tombol Putar');
  await c.close();
}

await b.close();
srv.close();
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
