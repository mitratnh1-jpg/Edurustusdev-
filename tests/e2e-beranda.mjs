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
const JENIS = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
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
const keKartu = async (p) => {
  await p.locator('.geser').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90));
  await p.locator('.geser-ui').waitFor();
};
const diam = async (p) => { let x = -1; for (let i = 0; i < 40; i++) { const n = await posisi(p); if (n === x) return n; x = n; await p.waitForTimeout(120); } return x; };
const posisi = (p) => p.locator('.geser').evaluate((e) => Math.round(e.scrollLeft));
const sejajar = (p) => p.locator('.geser').evaluate((e) => { const t = parseFloat(getComputedStyle(e).scrollPaddingLeft) || 0, k = e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft); return e.scrollLeft >= e.scrollWidth - e.clientWidth - 2 || [...e.children].some((x) => Math.abs(x.getBoundingClientRect().left - k) < 3); });

for (const nama of ['wajar', 'lebar']) for (const [l, t] of [[320, 568], [360, 600], [390, 760], [430, 860], [740, 360], [768, 1024], [820, 1100], [901, 560], [1000, 542], [1024, 600], [1280, 720], [1440, 900], [1920, 1000]]) {
  const { c, p, galat } = await buka(l, t, {}, nama);
  const m = await p.evaluate(() => {
    const k = (s) => document.querySelector(s).getBoundingClientRect(), h = k('.hslide-intro .h0'), a = k('.intro .cta'), g = k('.intro-art'), u = k('.hero-ui');
    return { atas: h.top - k('.hd').bottom, bawah: u.top - Math.max(a.bottom, g.bottom), lebar: document.documentElement.scrollWidth - innerWidth, fon: document.fonts.check("700 40px 'Plus Jakarta Sans'") && [...document.fonts].some((f) => f.status === 'loaded'), baris: Math.round(h.height / parseFloat(getComputedStyle(document.querySelector('.hslide-intro .h0')).lineHeight)) };
  });
  ok(m.atas >= 8 && m.bawah >= 8 && m.lebar <= 0 && m.fon && (nama === 'lebar' || m.baris === 2) && !galat.length, `hero ${l}x${t} fon ${nama}: judul dan tombol tidak tertutup ${JSON.stringify(m)} ${galat.join('; ')}`);
  await c.close();
}

{
  const { c, p } = await buka(1000, 542);
  const tanpaVersi = await p.evaluate(() => [...document.querySelectorAll('script[src="/edu.js"],link[href="/edu.css"]')].length);
  ok(tanpaVersi === 0, 'skrip dan gaya utama bernomor versi, simpanan lama di browser tidak terpakai');
  await c.close();
}

{
  const { c, p, galat } = await buka(1280, 720);
  await keKartu(p);
  const [kiri, kanan] = [p.getByRole('button', { name: 'Aplikasi sebelumnya' }), p.getByRole('button', { name: 'Aplikasi berikutnya' })];
  ok(await p.locator('.geser .tile').count() === JUMLAH && JUMLAH >= 8, `semua ${JUMLAH} aplikasi tampil`);
  ok(await kiri.isDisabled() && await kanan.isEnabled(), 'di awal: tombol kiri mati, kanan hidup');
  await kanan.click();
  ok(await diam(p) > 600 && await sejajar(p), 'mouse: tombol kanan menggeser beberapa kartu');
  for (let i = 0; i < 5 && await kanan.isEnabled(); i++) { await kanan.click(); await diam(p); }
  const akhir = await p.locator('.geser .tile').last().evaluate((e) => e.getBoundingClientRect().right <= innerWidth);
  ok(await kanan.isDisabled() && akhir, 'mouse: kartu terakhir terlihat utuh di ujung');
  await kiri.click();
  ok(await diam(p) >= 0 && await kanan.isEnabled(), 'mouse: tombol kiri kembali');

  await p.locator('.geser').evaluate((e) => { e.scrollLeft = 0; });
  await diam(p);
  const k = await p.locator('.geser .tile').nth(2).boundingBox();
  await p.mouse.move(k.x + 100, k.y + 60);
  await p.mouse.down();
  await p.mouse.move(k.x - 150, k.y + 62, { steps: 8 });
  await p.mouse.move(k.x - 350, k.y + 62, { steps: 8 });
  await p.mouse.up();
  const x = await diam(p);
  await p.waitForTimeout(600);
  ok(x > 300 && new URL(p.url()).pathname === '/', 'mouse: tarik menggeser tanpa membuka aplikasi ' + x);
  ok(await sejajar(p) && Math.abs(await posisi(p) - x) < 3 && !(await p.locator('.geser.tarik').count()), 'mouse: berhenti rapi di tepi kartu');

  await p.locator('.geser').focus();
  const x1 = await posisi(p);
  await p.keyboard.press('ArrowLeft');
  ok(await diam(p) < x1, 'keyboard: panah kiri menggeser');
  await p.locator('.geser').evaluate((e) => { e.scrollLeft = 0; });
  await diam(p);
  await p.locator('.geser .tile').first().click();
  await p.waitForURL('**/apps/**');
  ok(true, 'mouse: klik biasa tetap membuka aplikasi');
  await p.goto(ORIGIN + '/apps/');
  await p.locator('.tile .tile-art').first().scrollIntoViewIfNeeded();
  await p.waitForTimeout(700);
  const g = await p.locator('.tile .tile-art').first().boundingBox();
  await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await p.waitForTimeout(400);
  await p.mouse.click(g.x + g.width / 2, g.y + g.height / 2);
  await p.waitForURL('**/apps/*/');
  ok(true, 'halaman Aplikasi: klik pada gambar membuka aplikasi');
  ok(!galat.length, 'mouse: tanpa galat ' + galat.join('; '));
  await c.close();
}

for (const [nama, l, t] of [['HP', 390, 760], ['tablet tegak', 820, 1100], ['tablet mendatar', 1000, 542]]) {
  const { c, p, galat } = await buka(l, t, { hasTouch: true, isMobile: true });
  await keKartu(p);
  const cdp = await c.newCDPSession(p), k = await p.locator('.geser').boundingBox();
  const usap = async (dx, dy) => {
    const mulai = { x: Math.round(l * 0.6), y: Math.round(k.y + 200) };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [mulai] });
    for (let i = 1; i <= 12; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: mulai.x + (dx * i) / 12, y: mulai.y + (dy * i) / 12 }] });
      await p.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(300);
  };
  await usap(-200, 0);
  const x = await diam(p);
  ok(x > 200 && await sejajar(p), `${nama}: usap jari menggeser dan berhenti di tepi kartu ${x}`);
  const y = await p.evaluate(() => scrollY);
  await usap(0, -160);
  ok(await p.evaluate(() => scrollY) > y + 80 && Math.abs(await posisi(p) - x) < 3, `${nama}: usap ke atas tetap menggulir halaman`);
  const besar = await p.locator('.geser-ui button').evaluateAll((a) => a.every((e) => e.offsetWidth >= 44 && e.offsetHeight >= 44));
  const intip = await p.locator('.geser').evaluate((e) => { e.scrollLeft = 0; const r = [...e.children].map((q) => q.getBoundingClientRect()); return r.some((q) => q.left < innerWidth - 12 && q.right > innerWidth); });
  ok(besar && intip && !galat.length, `${nama}: tombol cukup besar, kartu berikutnya mengintip ${galat.join('; ')}`);
  await p.locator('.geser').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90));
  await diam(p);
  await p.locator('.geser .tile h3 a').first().tap();
  await p.waitForURL('**/apps/**');
  ok(true, `${nama}: ketuk kartu membuka aplikasi`);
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
      return { luber: document.documentElement.scrollWidth - innerWidth, samping: daftar.left > utama.right, keluar: [...document.querySelectorAll('.mj-k *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length, kecil: [...document.querySelectorAll('.mj-pil a')].filter((e) => e.offsetHeight < 44).length };
    });
    ok(u.luber <= 0 && !u.keluar && !u.kecil && u.samping === (l >= 700) && !galat.length, `bacaan ${l}px: muat, tombol cukup besar, ${u.samping ? 'dua kolom' : 'satu kolom'} ${galat.join('; ')}`);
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
  const { c, p } = await buka(390, 760, { javaScriptEnabled: true, reducedMotion: 'reduce' });
  await keKartu(p);
  await p.getByRole('button', { name: 'Aplikasi berikutnya' }).click();
  await p.waitForTimeout(80);
  ok(await posisi(p) > 200, 'gerak dikurangi: berpindah langsung tanpa animasi');
  await c.close();
}

await b.close();
srv.close();
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
