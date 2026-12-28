// Uji Interaksi Kelas: panel kontrol guru, layar kelas (proyektor), dan ponsel murid di ruang lokal,
// memakai Content-Security-Policy asli dari web/public/_headers. Jalankan: npm run test:kendali (butuh wrangler, Playwright, dan web/dist).
import { spawn } from 'node:child_process';
import { createServer, request } from 'node:http';
import { connect } from 'node:net';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { portBebas } from './port-bebas.mjs';

const R = process.cwd(), T = mkdtempSync(join(tmpdir(), 'kendali-')), PORT = await portBebas(), GP = await portBebas();
const G = `http://127.0.0.1:${GP}`, GW = `ws://127.0.0.1:${GP}`;
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tunggu = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch { } await sleep(100); } return false; };

writeFileSync(join(T, 'entry.ts'), readFileSync(join(R, 'tests/live-room-entry.ts'), 'utf8').replace('__LIVE__', join(R, 'worker/live')));
writeFileSync(join(T, 'wrangler.jsonc'), JSON.stringify({ name: 'kendali', main: 'entry.ts', compatibility_date: '2026-11-01', vars: { ALLOWED_ORIGIN: G }, durable_objects: { bindings: [{ name: 'LIVE_ROOM', class_name: 'LiveRoom' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['LiveRoom'] }], d1_databases: [{ binding: 'DB', database_name: 'x', database_id: '00000000-0000-0000-0000-000000000000' }] }));
const dev = spawn(join(R, 'node_modules/.bin/wrangler'), ['dev', '--config', join(T, 'wrangler.jsonc'), '--port', String(PORT), '--inspector-port', String(await portBebas()), '--ip', '127.0.0.1', '--local', '--persist-to', join(T, 'state')], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, cwd: T });
process.on('exit', () => dev.kill());
let log = ''; dev.stdout.on('data', (d) => log += d); dev.stderr.on('data', (d) => log += d);
if (!await tunggu(() => /Ready on/.test(log), 60000)) { console.log(log); dev.kill(); process.exit(1); }

const ISI_SOAL = ['Apa ibu kota Indonesia? | A. Bandung | B. Nusantara | C. Medan | D. Palu | Kunci: B', 'Bilangan prima? | A. 2 | B. 4 | C. 5 | D. 9 | Kunci: A, C', 'Air mendidih pada 100 derajat Celsius | Kunci: Benar'].join('\n');
const ISI_SOAL2 = ['Pasangkan hewan dan makanannya | Sapi = Rumput | Kucing = Ikan | Ayam = Jagung', 'Planet terdekat dari Matahari | Isian: Merkurius; Mercury', 'Mengapa daun berwarna hijau? => RAHASIAPEDOMAN karena klorofil'].join('\n');
const slides = [
  { id: 's1', judul: 'Pembuka', isi: 'Selamat datang di kelas\nHari ini kita berlatih' },
  { id: 's2', judul: 'Jajak awal', isi: '[Jajak] Siap belajar? | Siap | Belum' },
  { id: 's3', judul: 'Latihan satu', isi: ISI_SOAL, kind: 'soal' },
  { id: 's4', judul: 'Latihan dua', isi: ISI_SOAL2, kind: 'soal' },
];
writeFileSync(join(T, 'uji.tsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { InteraksiKelasPanel } from '${R}/web/src/perangkat-ajar/workflow/InteraksiKelasPanel';
import { buildMateriHtml } from '${R}/web/src/perangkat-ajar/materi/utils/materiHtml';
import { KIRIM_KOSONG } from '${R}/web/src/perangkat-ajar/materi/utils/kirimHasil';
import * as D from '${R}/web/src/perangkat-ajar/materi/utils/deckLangsung';
const w = window as any;
w.EDU_CLOUD = { api: (p: string, i?: RequestInit) => fetch('/t/api/' + p, i) };
const slides = ${JSON.stringify(slides)} as any;
w.html = buildMateriHtml({ key: 'k', judul: 'Uji Kelas' } as any, { schoolName: '', fase: '' } as any, slides, { ...KIRIM_KOSONG, wa: '628123456789', email: 'guru@contoh.id' } as any, { gaya: new URLSearchParams(location.search).get('gaya') || 'saat-ini' } as any, {}, false, true);
w.D = D;
const App = () => { return <main style={{ padding: 12 }}><InteraksiKelasPanel slides={slides} judul="Uji Kelas" htmlGuru={w.html} onTambah={() => {}} onUbah={() => {}} /></main>; };
createRoot(document.getElementById('root')!).render(<App />);
`);
await build({ entryPoints: [join(T, 'uji.tsx')], bundle: true, outfile: join(T, 'uji.js'), format: 'iife', platform: 'browser', jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' }, loader: { '.svg': 'dataurl' }, nodePaths: [join(R, 'node_modules')] });
const ASET = join(R, 'web/dist/assets'), css = existsSync(ASET) ? readdirSync(ASET).filter((f) => /^(app|rutus|lessonPlanner)-.*\.css$/.test(f)) : [];
writeFileSync(join(T, 'uji.html'), `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Uji</title>${css.map((f) => `<link rel="stylesheet" href="/assets/${f}">`).join('')}</head><body class="lesson-planner-app"><div id="root"></div><script src="/tools/lesson-planner/uji.js"></script></body></html>`);

const aturan = []; let kini = null;
for (const l of readFileSync(join(R, 'web/public/_headers'), 'utf8').split('\n')) {
  if (!l.trim() || l.startsWith('#')) continue;
  if (!/^\s/.test(l)) { kini = { p: l.trim(), hapus: [], isi: [] }; aturan.push(kini); } else if (l.trim().startsWith('!')) kini.hapus.push(l.trim().slice(1).trim().toLowerCase()); else { const i = l.indexOf(':'); kini.isi.push([l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]); }
}
const header = (path) => {
  const h = {};
  for (const a of aturan) { const re = new RegExp('^' + a.p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'); if (!re.test(path)) continue; a.hapus.forEach((k) => delete h[k]); a.isi.forEach(([k, v]) => { h[k] = h[k] && k === 'content-security-policy' ? [].concat(h[k], v) : v; }); }
  const lokal = (v) => v.replace(/wss:\/\/edu\.rutusdev\.com/g, GW).replace(/;\s*upgrade-insecure-requests/, '');
  if (h['content-security-policy']) h['content-security-policy'] = [].concat(h['content-security-policy']).map(lokal);
  delete h['strict-transport-security'];
  return h;
};
const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer((q, r) => {
  const u = new URL(q.url, G);
  if (/^\/(api\/live|t\/)/.test(u.pathname)) { const x = request({ host: '127.0.0.1', port: PORT, path: q.url, method: q.method, headers: q.headers }, (y) => { r.writeHead(y.statusCode, y.headers); y.pipe(r); }); x.on('error', () => { r.writeHead(502); r.end(); }); q.pipe(x); return; }
  let f = /\/uji\.(js|html)$/.test(u.pathname) ? join(T, u.pathname.split('/').pop()) : join(R, 'web/public', u.pathname);
  if (!existsSync(f)) f = join(R, 'web/dist', u.pathname);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { ...header(u.pathname), 'content-type': JENIS[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
});
srv.on('upgrade', (q, s, h) => { const x = connect(PORT, '127.0.0.1', () => { x.write(`${q.method} ${q.url} HTTP/1.1\r\n` + q.rawHeaders.reduce((a, v, i) => a + (i % 2 ? v + '\r\n' : v + ': '), '') + '\r\n'); if (h.length) x.write(h); s.pipe(x).pipe(s); }); x.on('error', () => s.destroy()); s.on('error', () => x.destroy()); });
await new Promise((r) => srv.listen(GP, '127.0.0.1', r));

const br = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessChecks'] });
const galat = [];
const pantau = (p, n) => { p.on('pageerror', (e) => galat.push(`${n}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load resource|cloudflareinsights/.test(m.text())) galat.push(`${n}: ${m.text()}`); }); };
const cg = await br.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
const guru = await cg.newPage(); pantau(guru, 'guru');
await guru.goto(`${G}/tools/lesson-planner/uji.html?gaya=${process.env.GAYA || ''}`); await guru.waitForSelector('text=Mulai sesi dan buka panel kontrol');

const bocor = await guru.evaluate(() => { const d = window.D.deckMurid(window.html); const x = new DOMParser().parseFromString(d, 'text/html'); return { kunci: x.querySelectorAll('[data-c],[data-k],[data-a],[data-lk],.qq .rv,.qq .ans').length, pedoman: d.includes('RAHASIAPEDOMAN'), merkurius: d.includes('Merkurius'), wa: d.includes('628123456789') || d.includes('guru@contoh.id'), sq: x.querySelectorAll('[data-sq]').length, ukuran: d.length, asli: window.html.length }; });
ok(!bocor.kunci && !bocor.pedoman && !bocor.merkurius, 'slide untuk ponsel murid tidak memuat kunci atau pedoman');
ok(!bocor.wa, 'slide untuk ponsel murid tidak memuat kontak guru');
ok(bocor.sq >= 7, `soal latihan dan refleksi punya id (${bocor.sq}); ukuran slide ponsel ${Math.round(bocor.ukuran / 1024)} KB`);

await guru.click('text=Mulai sesi dan buka panel kontrol');
await guru.waitForSelector('[data-panel-kendali]', { timeout: 15000 });
const kode = (await guru.textContent('[data-panel-kendali] b')).trim();
ok(/^[A-Z2-9]{6}$/.test(kode), `panel kontrol terbuka dengan kode ${kode}`);
const murid = [];
for (const [i, w, h] of [[0, 320, 640], [1, 390, 844], [2, 1024, 768]]) {
  const c = await br.newContext({ viewport: { width: w, height: h }, hasTouch: i < 2 }); const p = await c.newPage(); pantau(p, 'murid' + i);
  await p.goto(`${G}/ikut/?k=${kode}`); await p.fill('#ikNama', ['Ani', 'Budi', 'Citra'][i]); await p.click('#ikForm button[type=submit]');
  await p.waitForSelector('#ikDekWadah iframe', { timeout: 8000 }).catch(async () => console.log('DBG', await p.textContent('body')));
  murid.push(p);
}
const dek = (p) => p.frames().find((f) => f !== p.mainFrame());
const judul = async (p) => { const f = dek(p); return f ? (await f.evaluate(() => { const e = document.querySelector('.s.on h1,.s.on h2'); return e ? e.textContent.trim() : ''; })) : ''; };
ok(await tunggu(async () => (await Promise.all(murid.map(judul))).every((x) => /Uji Kelas/.test(x))), 'tiga ponsel menampilkan slide sampul guru');
ok(await dek(murid[0]).evaluate(() => getComputedStyle(document.querySelector('#ax .n')).display === 'none'), 'ponsel murid tanpa tombol pindah slide');
const maju = async (n = 1) => { for (let i = 0; i < n; i++) { await guru.click('[aria-label="Slide berikutnya"]'); await sleep(120); } };
const opsiSlide = await guru.$$eval('[aria-label="Pilih slide"] option', (o) => o.map((x) => x.textContent));
const ke = async (t) => { const i = opsiSlide.findIndex((x) => x.includes(t)); await guru.selectOption('[aria-label="Pilih slide"]', String(i)); return i; };
const popupJanji = cg.waitForEvent('page'); await guru.click('text=Buka layar kelas'); const layar = await popupJanji; pantau(layar, 'layar');
ok(await tunggu(() => layar.evaluate(() => !!document.querySelector('#ax.kl .s.on'))), 'layar kelas terbuka di jendela baru dan memuat slide');
const judulLayar = () => layar.evaluate(() => document.querySelector('.s.on h1,.s.on h2')?.textContent.trim() || '');

await maju();
ok(await tunggu(async () => (await Promise.all([...murid.map(judul), judulLayar()])).every((x) => /Pembuka/.test(x)), 3000), 'guru pindah slide: semua ponsel dan layar kelas ikut');
await murid[1].keyboard.press('ArrowRight'); await dek(murid[1]).evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))); await sleep(400);
ok(/Pembuka/.test(await judul(murid[1])), 'murid tidak bisa berpindah slide sendiri');

await maju();
ok(await tunggu(async () => /Jajak awal/.test(await judul(murid[0]))), 'slide jajak tampil di ponsel');
for (const [i, n] of [[0, 0], [1, 0], [2, 1]]) { const f = dek(murid[i]); await f.click(`.s.on .lv-o li >> nth=${n}`); await f.click('.s.on .kb-kirim'); }
ok(await tunggu(async () => /3 dari 3 menjawab/.test(await guru.textContent('[data-soal]'))), 'panel: jumlah jawaban jajak langsung bertambah');
ok(await tunggu(async () => { const t = await guru.textContent('[data-soal]'); return t.includes('Ani, Budi') && t.includes('Citra'); }), 'panel: nama murid terlihat di tiap pilihan');
ok(await tunggu(async () => /Terkirim/.test(await dek(murid[0]).textContent('.s.on .ki'))), 'ponsel: tanda terkirim');

const iSoal = await ke('Latihan satu'); await tunggu(async () => /Latihan satu/.test(await judul(murid[0])));
ok(iSoal > 0 && (await guru.locator('[data-soal]').count()) === 3, 'panel: tiga soal di slide ini tampil bersama kendalinya');
const jawabPg = async (p, k, idx) => { const f = dek(p); const c = `.s.on .qq >> nth=${k}`; for (const i of idx) await f.click(`${c} >> .o,.mo >> nth=${i}`).catch(() => f.locator('.s.on .qq').nth(k).locator('.o,.mo').nth(i).click()); await f.locator('.s.on .qq').nth(k).locator('.kb-kirim').click(); };
const pilih = async (p, k, idx) => { const c = dek(p).locator('.s.on .qq').nth(k); for (const i of idx) await c.locator('.o,.mo').nth(i).click(); await c.locator('.kb-kirim').click(); };
await pilih(murid[0], 0, [1]); await pilih(murid[1], 0, [0]); await pilih(murid[0], 1, [0, 2]); await pilih(murid[1], 1, [0]); await pilih(murid[2], 2, [0]);
const kartu = (n) => guru.locator('[data-soal]').nth(n);
ok(await tunggu(async () => /2 dari 3 menjawab · 1 tepat/.test(await kartu(0).textContent())), 'panel: pilihan ganda dinilai otomatis (1 tepat)');
ok(await tunggu(async () => /1 tepat/.test(await kartu(1).textContent())), 'panel: pilihan ganda kompleks dinilai otomatis');
ok(/Belum menjawab \(1\)/.test(await kartu(0).textContent()), 'panel: daftar murid yang belum menjawab');
ok(await dek(murid[1]).evaluate(() => !document.querySelector('.s.on .o.ok') && !/tepat/i.test(document.querySelector('.s.on').textContent)), 'ponsel: benar/salah belum terlihat sebelum guru menampilkan kunci');
ok(await layar.evaluate(() => { const t = document.querySelector('.s.on').innerText; return !/Ani|Budi|Citra/.test(t) && !document.querySelector('.s.on .o.ok'); }), 'layar kelas: tanpa nama dan tanpa kunci');
await guru.screenshot({ path: join(T, 'panel-1280.png') });
await kartu(0).locator('text=Hasil di layar kelas').click();
ok(await tunggu(() => layar.evaluate(() => /1 · 50%/.test(document.querySelector('.s.on').textContent))), 'layar kelas: hasil tampil setelah guru menyalakannya');
await kartu(0).locator('text=Tampilkan kunci').click();
ok(await tunggu(async () => /Jawabanmu tepat/.test(await dek(murid[0]).textContent('.s.on')) && /Belum tepat/.test(await dek(murid[1]).textContent('.s.on'))), 'ponsel: hasil masing-masing muncul setelah kunci ditampilkan');
ok(await tunggu(() => layar.evaluate(() => document.querySelectorAll('.s.on .o.ok').length === 1)), 'layar kelas: kunci ditandai');
ok(await dek(murid[2]).evaluate(() => document.querySelector('.s.on .qq .o').disabled), 'kunci tampil: jawaban soal itu ditutup');
await layar.screenshot({ path: join(T, 'layar-kelas.png') }); await murid[0].screenshot({ path: join(T, 'murid-320.png') });
for (const p of murid.slice(0, 2)) ok(await dek(p).evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('.s.on *')].every((e) => { const b = e.getBoundingClientRect(); return !b.width || b.right <= innerWidth + 2; })), `[${p.viewportSize().width}px] slide di ponsel tidak meluber`);

await ke('Latihan dua'); await tunggu(async () => /Latihan dua/.test(await judul(murid[0])));
const pasang = async (p, urut) => { const f = dek(p); const c = f.locator('.s.on .qq').first(); for (const [i, nama] of urut.entries()) { const d = c.locator('.dc', { hasText: nama }); await d.click(); await c.locator('.dz').nth(i).click(); } await c.locator('.kb-kirim').click(); };
await pasang(murid[0], ['Rumput', 'Ikan', 'Jagung']).catch((e) => console.log('DBG pasang', e.message.slice(0, 300)));
await pasang(murid[2], ['Ikan', 'Rumput', 'Jagung']).catch((e) => console.log('DBG pasang', e.message.slice(0, 300)));
ok(await tunggu(async () => { const t = await kartu(0).textContent(); return /Ani: 3 dari 3 tepat/.test(t) && /Citra: 1 dari 3 tepat/.test(t); }), 'panel: Ayo Cocokkan dinilai per pasangan dan per murid');
const tulis = async (p, k, x) => { const c = dek(p).locator('.s.on .qq').nth(k); await c.locator('input,textarea').first().fill(x); await c.locator('.kb-kirim').click(); };
await tulis(murid[0], 1, 'merkurius'); await tulis(murid[1], 1, 'Venus'); await tulis(murid[1], 2, 'Karena <b>klorofil</b> menyerap merah');
ok(await tunggu(async () => { const t = await kartu(1).textContent(); return /1 tepat/.test(t) && /Venus/.test(t); }), 'panel: isian singkat dinilai otomatis');
ok(await tunggu(async () => (await kartu(2).textContent()).includes('<b>klorofil</b>')), 'panel: uraian tampil sebagai teks (HTML tidak dijalankan)');
ok(await layar.evaluate(() => !document.querySelector('.s.on').textContent.includes('Venus')), 'layar kelas: jawaban tertulis tidak tampil sebelum dipilih guru');
await kartu(2).locator('button', { hasText: /^Sorot$/ }).click();
ok(await tunggu(() => layar.evaluate(() => document.querySelector('.s.on').textContent.includes('<b>klorofil</b>'))), 'layar kelas: hanya jawaban yang disorot guru yang tampil');
await kartu(1).locator('text=Tampilkan kunci').click();
ok(await tunggu(async () => /Merkurius atau Mercury/.test(await dek(murid[1]).textContent('.s.on'))), 'ponsel: kunci isian tampil saat guru membukanya');
await murid[1].screenshot({ path: join(T, 'murid-390.png') }); await guru.screenshot({ path: join(T, 'panel-uraian.png') });

await guru.click('role=tab[name="Per murid"]');
ok(await tunggu(async () => { const t = await guru.locator('[data-murid]').first().textContent(); return /Ani/.test(t) && /dijawab/.test(t); }), 'panel: tab Per murid');
await guru.locator('[data-murid] summary').first().click();
ok(/B\. Nusantara/.test(await guru.locator('[data-murid]').first().textContent()), 'panel: seluruh jawaban satu murid bisa dibuka');
await guru.screenshot({ path: join(T, 'panel-murid.png') });

await guru.click('text=Jeda layar murid');
ok(await tunggu(() => dek(murid[0]).evaluate(() => document.querySelector('#ax').classList.contains('kjeda'))), 'jeda: layar murid tertutup');
ok(await layar.evaluate(() => getComputedStyle(document.querySelector('.kj') || document.body).display === 'none' || !document.querySelector('.kj')), 'jeda: layar kelas tetap menampilkan slide');
await guru.click('text=Jeda layar murid'); await tunggu(() => dek(murid[0]).evaluate(() => !document.querySelector('#ax').classList.contains('kjeda')));
await guru.click('text=Boleh buka slide sebelumnya');
ok(await tunggu(() => dek(murid[0]).evaluate(() => document.querySelector('#ax').classList.contains('kbebas'))), 'mode bebas: tombol slide muncul di ponsel');
const posAwal = await judul(murid[0]); await dek(murid[0]).click('#axb'); await sleep(300);
ok((await judul(murid[0])) !== posAwal, 'mode bebas: murid membuka slide sebelumnya');
await dek(murid[0]).click('#axn'); await sleep(200); await dek(murid[0]).click('#axn', { timeout: 1500 }).catch(() => { }); await sleep(300);
ok((await judul(murid[0])) === posAwal, 'mode bebas: murid tidak bisa mendahului guru');
await guru.click('text=Boleh buka slide sebelumnya');
await guru.click('text=Tampilkan QR dan kode');
ok(await tunggu(() => layar.evaluate((k) => document.querySelector('.kqr')?.textContent.includes(k) && document.querySelector('.kqr img')?.naturalWidth > 0, kode)), 'layar kelas: QR dan kode');
await layar.screenshot({ path: join(T, 'layar-qr.png') });
await guru.click('text=Tampilkan QR dan kode');

await murid[1].reload(); await murid[1].fill('#ikNama', 'Budi').catch(() => { }); await murid[1].click('#ikForm button[type=submit]').catch(() => { });
ok(await tunggu(async () => /Latihan dua/.test(await judul(murid[1])) && /Terkirim|Jawabanmu|Venus/.test(await dek(murid[1]).textContent('.s.on')), 9000), 'muat ulang ponsel: kembali ke slide guru dan jawaban lama pulih');
const slideLama = await judul(murid[2]); await murid[0].context().setOffline(true); await sleep(800); await guru.click('[aria-label="Slide berikutnya"]'); await murid[0].context().setOffline(false);
ok(await tunggu(async () => { const j = await judul(murid[2]); return j !== slideLama && (await judul(murid[0])) === j; }, 20000), 'sambung ulang: ponsel menyusul slide guru');
await dek(murid[2]).fill('.s.on textarea', 'Saya paham fotosintesis').catch(() => console.log('DBG refleksi', '')); await dek(murid[2]).locator('.s.on .kb-kirim').first().click();
await guru.click('role=tab[name="Slide ini"]');
ok(await tunggu(async () => (await guru.textContent('[data-panel-kendali]')).includes('Saya paham fotosintesis')), 'refleksi murid masuk ke panel guru');

for (const w of [320, 768]) { await guru.setViewportSize({ width: w, height: 800 }); await sleep(300); ok(await guru.evaluate(() => { const e = document.querySelector('[data-panel-kendali]'); return e.scrollWidth <= e.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }), `[${w}px] panel kontrol tidak meluber`); await guru.screenshot({ path: join(T, `panel-${w}.png`) }); }
await guru.setViewportSize({ width: 1280, height: 900 });
await guru.click('text=Tampilkan di sini'); await guru.waitForSelector('text=Kembali ke panel kontrol');
ok(await tunggu(async () => { const f = guru.frames().find((x) => x !== guru.mainFrame()); return f && f.evaluate(() => !!document.querySelector('.s.on .n, #ax .n')); }), 'layar kelas juga bisa ditampilkan di halaman yang sama');
const fr = guru.frames().find((x) => x !== guru.mainFrame()); await sleep(1500); await fr.click('#axb');
ok(await tunggu(async () => /Latihan dua/.test(await judul(murid[2]))), 'tombol di layar kelas juga menggerakkan ponsel');
await guru.click('text=Kembali ke panel kontrol'); await guru.waitForSelector('[data-panel-kendali]');
await guru.click('[data-panel-kendali] >> text=Akhiri sesi'); await guru.click('[data-panel-kendali] >> text=Tekan lagi untuk mengakhiri');
ok(await tunggu(() => murid[0].isVisible('text=Sesi selesai')), 'akhiri: ponsel murid menampilkan sesi selesai');
ok(await tunggu(() => murid[0].evaluate(() => !document.querySelector('#ikDekWadah iframe'))), 'akhiri: slide ditutup di ponsel');
await sleep(600); await guru.click('text=3. Riwayat sesi'); await guru.locator('button', { hasText: /^Lihat$/ }).first().click();
ok(await tunggu(async () => /Rekap per murid/.test(await guru.textContent('body'))), 'ringkasan memuat rekap per murid');
await guru.screenshot({ path: join(T, 'ringkasan.png') });
ok(!galat.length, `tanpa galat peramban atau pelanggaran CSP${galat.length ? ': ' + [...new Set(galat)].slice(0, 6).join(' | ') : ''}`);

console.log('Tangkapan layar: ' + T);
console.log(`\n${pass} lulus, ${fail} gagal`);
await br.close(); srv.close(); dev.kill(); process.exit(fail ? 1 : 0);
