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
const DIR = process.env.FOTO || '';
const seni = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#1D4ED8"/><rect x="${w * .1}" y="${h * .08}" width="${w * .8}" height="${h * .12}" rx="20" fill="#F9A8D4"/><circle cx="${w / 2}" cy="${h * .55}" r="${Math.min(w, h) * .28}" fill="#FFC400"/></svg>`;
const media = (nama, w, h) => { const k = `media/articles/uji/${nama === 'tegak' ? 'a' : 'b'}0000000-0000-4000-8000-000000000000.webp`; db.prepare("INSERT INTO media (id,object_key,mime_type,size_bytes,alt_text,width,height) VALUES (?,?,'image/webp',1,'Gambar uji',?,?)").run(nama, k, w, h); return k; };
const TEGAK = media('tegak', 864, 1152), LEBAR = media('lebar', 1600, 900);
const UKUR = { tegak: [864, 1152], lebar: [1600, 900] };
const kat = db.prepare("INSERT INTO categories (id,name,slug) VALUES (?,?,?)"); kat.run('k-uji', 'Kategori Uji', 'kategori-uji'); kat.run('k-lain', 'Kategori Lain', 'kategori-lain');
const PARA = 'Guru menyiapkan kegiatan yang melibatkan murid, mencoba alatnya lebih dulu, lalu mencatat bagian yang berjalan baik di kelas. '.repeat(4);
const BODY = `${PARA}\n\n## Siapkan kegiatan\n\n${PARA}\n\n- Tentukan tujuan\n- Pilih satu alat\n\n![Gambar uji](${TEGAK} "Contoh kegiatan")\n\n## Coba bersama murid\n\n${PARA}\n\n## Catat hasilnya\n\n${PARA}\n\n> Mulai dari satu kelas.\n\n${PARA}`;
const tulis = (t, id, judul, col, cover, body, k, hari) => db.prepare(`INSERT INTO ${t} (id,title,slug,${col},body_md,cover_key,cover_alt,category_id,status,published_at,updated_at) VALUES (?,?,?,?,?,?,?,?,'published',?,?)`).run(id, judul, id, 'Teknologi membantu ketika guru siap merancang kegiatan yang melibatkan murid, bukan hanya menampilkan "materi" <b>.', body, cover, cover ? 'Gambar uji' : null, k, new Date(Date.now() - hari * 864e5).toISOString(), new Date(Date.now() - 864e5).toISOString());
db.exec("DELETE FROM article_tags; DELETE FROM articles; DELETE FROM guides;");
tulis('articles', 'tegak', 'Papan Interaktif di Kelas: Kesiapan Guru & Murid Menentukan Manfaatnya', 'excerpt', TEGAK, BODY, 'k-uji', 5);
tulis('articles', 'lebar', 'Artikel dengan sampul mendatar', 'excerpt', LEBAR, '### Satu\n\nIsi.\n\n### Dua\n\nIsi `<h3>`.\n\n### Tiga\n\nIsi.', 'k-uji', 4);
tulis('articles', 'polos', 'Artikel tanpa sampul dan tanpa subjudul', 'excerpt', null, 'Isi singkat.', 'k-lain', 3);
for (let i = 1; i <= 4; i++) tulis('articles', 'lain-' + i, 'Bacaan lain nomor ' + i, 'excerpt', i % 2 ? TEGAK : null, 'Isi.', i < 3 ? 'k-uji' : 'k-lain', 5 + i);
tulis('guides', 'satu-satunya', 'Panduan tunggal', 'summary', TEGAK, 'Isi.', 'k-uji', 1);

db.exec("UPDATE articles SET author_name = 'Penulis Uji'");

const buka = async (alamat, lebar, tinggi, opsi = {}) => {
  const { awal, ...lain } = opsi, c = await b.newContext({ viewport: { width: lebar, height: tinggi }, serviceWorkers: 'block', reducedMotion: 'reduce', ...lain });
  await c.route((u) => u.origin !== ORIGIN, (r) => fon(r, 'wajar'));
  await c.route(/\/media\//, (r) => { const u = UKUR[/uji\/a/.test(r.request().url()) ? 'tegak' : 'lebar']; return r.fulfill({ contentType: 'image/svg+xml', body: seni(...u) }); });
  if (awal) await c.addInitScript(awal);
  const p = await c.newPage(), galat = [];
  p.on('pageerror', (e) => galat.push(e.message));
  p.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) galat.push(m.text()); });
  await p.goto(ORIGIN + alamat); await p.locator('[data-salin]').first().waitFor({ state: opsi.javaScriptEnabled === false ? 'attached' : 'visible' });
  await p.evaluate(() => document.fonts.load("700 40px 'Plus Jakarta Sans'").then(() => document.fonts.ready));
  return { c, p, galat };
};
const kotak = (p, s) => p.locator(s).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, k: r.right, b: r.bottom + scrollY }; });
const foto = async (p, nama) => { if (DIR) { fs.mkdirSync(DIR, { recursive: true }); await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); }); await p.screenshot({ path: `${DIR}/${nama}.png`, fullPage: true }); } };

for (const [l, t] of [[320, 568], [360, 740], [620, 900], [768, 1024], [1000, 700], [1024, 768], [1280, 800], [1920, 1000]]) for (const s of ['tegak', 'lebar', 'polos']) {
  const { c, p, galat } = await buka(`/articles/${s}/`, l, t), T = `[${l}px ${s}] `;
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), T + 'tidak meluber');
  const judul = await kotak(p, '.baca-judul'), kutip = await kotak(p, '.kutip'), prosa = await kotak(p, '.prose');
  if (s === 'polos') ok(await p.locator('.baca-sampul').count() === 0 && kutip.w > Math.min(l - 40, 700), T + 'tanpa sampul: kutipan melebar');
  else {
    const g = await kotak(p, '.baca-sampul img'), r = await p.locator('.baca-sampul img').evaluate((e) => e.clientWidth / e.clientHeight);
    ok(Math.abs(r - UKUR[s][0] / UKUR[s][1]) < .02, T + 'sampul utuh, tidak terpotong');
    ok(g.h <= 470, T + `sampul tidak terlalu besar (${Math.round(g.w)}x${Math.round(g.h)})`);
    if (l > 620) ok(g.k <= judul.x && g.k <= kutip.x, T + 'sampul di kiri, judul dan kutipan di kanan');
    else if (s === 'tegak') ok(g.k <= judul.x && kutip.y >= g.b, T + 'ponsel: sampul di samping judul, kutipan di bawah');
    else ok(judul.y >= g.b && kutip.y >= judul.b - 1, T + 'ponsel: sampul mendatar di atas judul');
  }
  if (s === 'tegak') { const g = await kotak(p, '.prose figure img'); ok(g.h <= Math.min(560, t * .75) + 1 && g.w <= prosa.w + 1 && g.w > 100, T + `gambar di dalam isi tidak memenuhi layar (${Math.round(g.w)}x${Math.round(g.h)})`); }
  ok(prosa.w <= 681 && prosa.y < (l > 1000 ? 900 : 1500), T + `lebar baris nyaman, isi mulai di ${Math.round(prosa.y)}px`);
  const kecil = await p.locator('.bg-b:visible').evaluateAll((e) => e.filter((x) => { const r = x.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).length);
  ok(kecil === 0, T + 'tombol bagikan minimal 44px');
  if (s !== 'polos') { const d = await kotak(p, '.toc'); ok(l > 1000 ? d.x >= prosa.k : d.b <= prosa.y, T + 'daftar isi di samping (lebar) atau sebelum isi'); } else ok(await p.locator('.toc').count() === 0, T + 'tanpa subjudul: tanpa daftar isi');
  const n = await kotak(p, '.baca-baru'); ok(l > 1000 ? n.x >= prosa.k : n.y >= prosa.b, T + 'terbaru di samping (lebar) atau sesudah isi');
  ok(!galat.length, T + 'tanpa galat ' + galat.join()); if ([320, 768, 1280].includes(l)) await foto(p, `${s}-${l}`); await c.close();
}

{
  const { c, p, galat } = await buka('/articles/tegak/', 1280, 800, { permissions: ['clipboard-read', 'clipboard-write'] }), url = ORIGIN + '/articles/tegak/';
  await p.locator('[data-salin]').first().click(); await p.getByText('Tautan sudah disalin.').first().waitFor();
  ok(await p.evaluate(() => navigator.clipboard.readText()) === url && await p.locator('[data-salin]').first().innerText() === 'Tersalin', 'Salin tautan menyalin alamat artikel dan memberi kabar');
  const h = await p.locator('.baca-info .bagikan a').evaluateAll((e) => e.map((a) => ({ u: a.href, t: a.target, r: a.rel, n: a.getAttribute('aria-label') })));
  ok(h.length === 4 && h.every((x) => x.t === '_blank' && /noopener/.test(x.r) && /Bagikan ke/.test(x.n)), 'empat tautan media sosial bernama jelas dan terbuka di tab baru');
  const q = (i, k) => new URL(h[i].u).searchParams.get(k), J = 'Papan Interaktif di Kelas: Kesiapan Guru & Murid Menentukan Manfaatnya';
  ok(q(0, 'text') === `${J}\n${url}` && q(1, 'u') === url && q(2, 'url') === url && q(2, 'text') === J && q(3, 'url') === url && q(3, 'text') === J, 'judul dan alamat terbawa utuh ke WhatsApp, Facebook, Telegram, X');
  ok(await p.locator('[data-menu]:visible').count() === 0, 'PC: tombol menu ponsel tidak tampil');
  ok(await p.locator('.baca-ajak .bagikan').count() === 1, 'tombol bagikan juga ada di akhir bacaan');
  const rel = await p.locator('[aria-labelledby=baca-terkait] h3').allInnerTexts(), baru = await p.locator('.baca-baru h3').allInnerTexts();
  ok(rel.length === 3 && rel[0] === 'Artikel dengan sampul mendatar' && !rel.some((x) => baru.includes(x)) && baru.length >= 2 && ![...rel, ...baru].includes(J), `terkait sekategori, terbaru tanpa pengulangan (${rel.length}, ${baru.length})`);
  await p.locator('[aria-labelledby=baca-terkait] .kb').first().click(); await p.waitForURL('**/articles/lebar/'); ok(true, 'seluruh kartu terkait bisa ditekan');
  ok(await p.locator('.prose h2').count() === 3 && await p.locator('.prose h3,.prose h4').count() === 0 && await p.locator('.toc a').count() === 3 && /<h3>/.test(await p.locator('.prose code').innerText()), 'subjudul naik setingkat bila penulis mulai dari tingkat lebih kecil');
  ok(await p.locator('h1').count() === 1 && !galat.length, 'satu judul utama, tanpa galat ' + galat.join()); await c.close();
}
{
  const { c, p } = await buka('/articles/tegak/', 390, 760, { hasTouch: true, isMobile: true, awal: () => { navigator.share = (d) => { window.kirim = d; return Promise.resolve(); }; } });
  await p.locator('[data-menu]').first().click(); const k = await p.evaluate(() => window.kirim);
  ok(k.url === ORIGIN + '/articles/tegak/' && /Papan Interaktif/.test(k.title), 'ponsel: Bagikan membuka menu perangkat'); await c.close();
}
{
  const { c, p } = await buka('/articles/tegak/', 390, 760, { awal: () => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('x')) } }); } });
  await p.locator('[data-salin]').first().click(); await p.getByText(/Belum bisa menyalin\. Salin alamat ini: http/).first().waitFor(); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'gagal menyalin: alamat ditampilkan, tidak meluber'); await c.close();
}
{
  const { c, p } = await buka('/guides/satu-satunya/', 1280, 800);
  ok(await p.locator('.baca-satu').count() === 1 && await p.locator('.baca-baru,[aria-labelledby=baca-terkait]').count() === 0 && /Bagikan panduan ini/.test(await p.locator('.bagikan').first().getAttribute('aria-label')), 'panduan memakai tata letak yang sama; bagian kosong tidak tampil'); await c.close();
}
{
  const t = await (await fetch(ORIGIN + '/articles/tegak/')).text();
  ok(/data-salin hidden/.test(t) && /wa\.me/.test(t) && t.includes('&quot;materi&quot; &lt;b&gt;'), 'tanpa skrip: tombol salin tersembunyi, tautan tetap ada, teks aman');
}

await b.close();
srv.close();
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
