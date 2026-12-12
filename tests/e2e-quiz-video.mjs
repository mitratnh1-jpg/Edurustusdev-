// E2E opsional (Playwright + Chromium): video soal terkunci + tata letak responsif.
// Jalankan: PLAYWRIGHT_MODULES=/path/ke/node_modules node tests/e2e-quiz-video.mjs
// Jaringan ke YouTube dicegat dan diganti halaman tiruan, jadi uji ini TIDAK membuktikan perilaku penyedia sungguhan.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const PUB = fileURLToPath(new URL('../web/public/', import.meta.url)), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(PUB, u); if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(8767);
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };
const b = await chromium.launch(), errs = [];
const STUB = '<!doctype html><title>stub</title><a id="out" href="https://www.youtube.com/watch?v=x" target="_blank">Tonton di YouTube</a><button id="pop" onclick="window.open(\'https://example.com\')">pop</button><button id="top" onclick="try{top.location=\'https://example.com\'}catch(e){document.title=\'blocked\'}">top</button><p>PLAYER</p>';
async function newPage(w, h) { const ctx = await b.newContext({ viewport: { width: w, height: h } }); await ctx.route('https://www.youtube-nocookie.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: STUB })); await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); await ctx.route(/^https:\/\/(?!www\.youtube-nocookie)(?!fonts)(?!localhost)[^/]+\/.*/, r => r.fulfill({ status: 204, body: '' })); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); return { ctx, p }; }
const noOverflow = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

// ---- 1. Bangun tautan kuis berisi video ----
let { ctx, p } = await newPage(390, 800);
await p.goto('http://localhost:8767/tools/quiz-studio/index.html'); await p.waitForSelector('#builder h2');
ok(await noOverflow(p), 'ponsel 390px: editor tanpa gulir horizontal');
const link = await p.evaluate(async () => {
  const qz = QS.blankQuiz(); qz.quiz.title = 'Uji Video'; qz.quiz.collect = { mode: 'basic', whatsapp: '628123456789', group: '', email: '' };
  const a = QS.blankQuestion('multiple_choice'); a.prompt = 'Apa isi video?'; a.options.forEach((o, i) => o.text = 'Pilihan ' + o.id); a.answer_key = ['B']; a.video = QS.videoParse('https://youtu.be/dQw4w9WgXcQ?t=7').video; a.video.caption = 'Tonton dulu';
  const c = QS.blankQuestion('short_answer'); c.prompt = 'Soal tanpa video'; c.answer_key = ['x']; qz.questions.push(a, c);
  return location.origin + '/tools/quiz-studio/#/q/' + await QSLocal.encode(qz);
});
await ctx.close();

// ---- 2. Murid di ponsel ----
({ ctx, p } = await newPage(390, 800));
await p.goto(link); await p.waitForSelector('#qs-name'); ok(await noOverflow(p), 'ponsel: layar identitas tanpa gulir horizontal');
ok((await p.textContent('.qs-root')).includes('1 soal berisi video'), 'intro menyebut ada soal berisi video');
await p.fill('#qs-name', 'Budi'); await p.fill('#qs-class', '7A'); await p.click('text=Mulai mengerjakan'); await p.waitForSelector('.qs-vplay');
let yt = 0; p.on('request', r => { if (r.url().includes('youtube')) yt++; }); await p.waitForTimeout(300);
ok(yt === 0 && await p.locator('iframe').count() === 0, 'video tidak memuat jaringan sebelum Putar ditekan (hemat kuota)');
ok(await noOverflow(p), 'ponsel: soal + kartu video tanpa gulir horizontal');
const stepPos = await p.evaluate(() => { const s = document.querySelector('.qs-step').getBoundingClientRect(); return { pos: getComputedStyle(document.querySelector('.qs-step')).position, bottom: Math.round(s.bottom), vh: innerHeight }; });
ok(stepPos.pos === 'sticky' && stepPos.bottom <= stepPos.vh, 'ponsel: tombol Berikutnya menempel di bawah layar');
const sizes = await p.evaluate(() => [...document.querySelectorAll('.qs-btn,.qs-nav button,.qs-opt')].map(e => e.getBoundingClientRect().height).filter(h => h > 0));
ok(sizes.every(h => h >= 43.5), 'ponsel: semua target sentuh >= 44px (min ' + Math.min(...sizes).toFixed(1) + ')');
await p.click('.qs-vplay'); await p.waitForSelector('iframe.qs-vframe');
const fr = await p.evaluate(() => { const f = document.querySelector('iframe.qs-vframe'); return { sb: f.getAttribute('sandbox'), src: f.src, allow: f.getAttribute('allow'), fs: f.hasAttribute('allowfullscreen'), ref: f.getAttribute('referrerpolicy') }; });
ok(fr.sb === 'allow-scripts allow-same-origin' && !/popups|top-navigation|forms|modals/.test(fr.sb), 'iframe: sandbox tanpa popup/navigasi/form/modal');
ok(fr.src.startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ') && fr.src.includes('start=7') && fr.src.includes('fs=0') && !fr.fs && fr.allow === 'encrypted-media', 'iframe: host nocookie, start=7, tanpa layar penuh/PiP');
ok(await p.locator('a[href*="youtu"]').count() === 0, 'tidak ada <a> ke YouTube di halaman murid');
// Coba keluar dari dalam pemutar: popup dan navigasi top harus diblokir sandbox
const fl = p.frameLocator('iframe.qs-vframe'); let popup = false; ctx.on('page', () => { popup = true; });
await fl.locator('#pop').click(); await fl.locator('#out').click(); await fl.locator('#top').click(); await p.waitForTimeout(600);
ok(!popup && p.url().startsWith('http://localhost:8767/'), 'dari pemutar: popup, tautan target=_blank, dan navigasi top diblokir');
// Fokus pindah ke iframe tidak boleh dihitung sebagai pelanggaran Exam Guard
await p.waitForTimeout(1800);
const ev = await p.evaluate(() => { const k = Object.keys(localStorage).find(x => x.startsWith('qs.att.')); return JSON.parse(localStorage[k]).events.map(e => e.type); });
ok(ev.includes('video_opened') && !ev.includes('window_blur') && !ev.includes('warning_shown'), 'Exam Guard: membuka/menekan pemutar tidak dicatat sebagai blur/peringatan (' + [...new Set(ev)].join(',') + ')');
await p.click('.qs-vclose'); ok(await p.locator('iframe').count() === 0 && await p.locator('.qs-vplay').count() === 1, 'Tutup video membuang iframe');
await p.click('.qs-step .qs-btn.pri'); await p.waitForSelector('text=Soal tanpa video'); ok(await p.locator('iframe').count() === 0, 'pindah soal: tidak ada iframe tersisa');
await ctx.close();

// ---- 3. Berkas lokal / tanpa https: pemutaran ditolak dengan pesan ----
({ ctx, p } = await newPage(390, 800));
await p.goto('http://localhost:8767/tools/quiz-studio/index.html'); await p.waitForSelector('#builder h2');
const html = await p.evaluate(async () => { const [c, e, s] = await Promise.all(['core.js', 'engine.js', 'engine.css'].map(f => fetch('/tools/quiz-studio/' + f).then(r => r.text()))); return { c, e, s }; });
const tmp = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'qsv-')), 'kuis.html');
fs.writeFileSync(tmp, '<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>' + html.s + '</style><div id=app></div><script>' + html.c + '<\/script><script>' + html.e + '<\/script>');
await p.goto('file://' + tmp);
await p.evaluate(() => { const q = QS.blankQuestion('short_answer'); q.prompt = 'V'; q.video = QS.videoParse('https://youtu.be/dQw4w9WgXcQ').video; const z = QS.blankQuiz(); z.quiz.title = 'T'; z.quiz.exam_guard.enabled = false; z.questions.push(q); QSEngine.run(document.getElementById('app'), QS.publicPackage(z, true), { preview: true }); });
await p.waitForSelector('#qs-name'); await p.fill('#qs-name', 'A'); await p.fill('#qs-class', 'B'); await p.click('text=Mulai mengerjakan');
await p.waitForSelector('.qs-vplay'); await p.click('.qs-vplay');
ok(await p.locator('iframe').count() === 0 && /tautan \(https\)/.test(await p.textContent('.qs-vid')), 'file://: video tidak dimuat, pesan jelas tampil');
await ctx.close();

// ---- 4. PC dan tablet ----
({ ctx, p } = await newPage(1280, 800)); await p.goto(link); await p.fill('#qs-name', 'Budi'); await p.fill('#qs-class', '7A'); await p.click('text=Mulai mengerjakan'); await p.waitForSelector('.qs-vplay');
const lay = await p.evaluate(() => { const b = document.querySelector('.qs-body').getBoundingClientRect(), n = document.querySelector('.qs-nav').getBoundingClientRect(); return { sideBySide: n.left >= b.right - 1, bodyW: Math.round(b.width), step: getComputedStyle(document.querySelector('.qs-step')).position }; });
ok(lay.sideBySide && lay.step === 'static', 'PC 1280px: navigasi soal di kolom kanan, tombol tidak sticky (body ' + lay.bodyW + 'px)');
await ctx.close();
({ ctx, p } = await newPage(820, 1100)); await p.goto(link); await p.fill('#qs-name', 'Budi'); await p.fill('#qs-class', '7A'); await p.click('text=Mulai mengerjakan'); await p.waitForSelector('.qs-vplay');
ok(await noOverflow(p) && await p.evaluate(() => { const b = document.querySelector('.qs-body').getBoundingClientRect(), n = document.querySelector('.qs-nav').getBoundingClientRect(); return n.top >= b.bottom - 1 || n.left < b.right; }), 'tablet 820px: satu kolom, tanpa gulir horizontal');
await ctx.close();
for (const [w, h] of [[360, 740], [768, 1024], [1280, 800]]) { ({ ctx, p } = await newPage(w, h)); await p.goto('http://localhost:8767/tools/quiz-studio/index.html'); await p.waitForSelector('#builder h2'); await p.click('text=Markdown'); await p.click('text=Isi contoh'); await p.click('text=Tambahkan ke kuis ini'); await p.waitForSelector('.qcard'); await p.locator('summary:has-text("Tambah video")').first().click(); await p.fill('input[aria-label="Tautan video"] >> nth=0', 'https://vm.tiktok.com/x'); await p.click('text=Pasang video >> nth=0'); const msg = await p.textContent('.qs-vided small[aria-live]'); ok(/Tautan pendek TikTok/.test(msg), w + 'px: editor menolak tautan TikTok pendek dengan pesan'); await p.fill('input[aria-label="Tautan video"] >> nth=0', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'); await p.click('text=Pasang video >> nth=0'); ok(await p.locator('.qs-vinfo').count() === 1, w + 'px: video terpasang di editor'); ok(await noOverflow(p), w + 'px: editor tanpa gulir horizontal'); await ctx.close(); }
ok(errs.length === 0, 'tidak ada galat JS' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await b.close(); srv.close(); console.log(fail ? '\n' + fail + ' GAGAL' : '\nSemua uji lulus'); process.exit(fail ? 1 : 0);
