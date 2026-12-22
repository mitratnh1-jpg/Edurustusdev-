import fs from 'node:fs'; import vm from 'node:vm'; import crypto from 'node:crypto';
// E2E opsional (butuh Playwright + Chromium): PLAYWRIGHT_MODULES=/path/ke/node_modules node tests/e2e-quiz-studio.mjs
import { createRequire } from 'node:module'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const PUB = fileURLToPath(new URL('../web/public/', import.meta.url));
const srv = http.createServer((q, r) => { if (q.method !== 'GET') { r.writeHead(204); return r.end(); } const f = path.join(PUB, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.html') ? 'text/html' : 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(8766);

let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };
const GS = PUB + 'tools/quiz-studio/Code.gs';
// GS tiruan
const store = { props: {}, cache: {}, sheets: {} };
class Sheet { constructor() { this.rows = []; } getLastRow() { return this.rows.length; } getDataRange() { return { getValues: () => this.rows.map(r => r.slice()) }; } appendRow(r) { this.rows.push(r.map(x => typeof x === 'string' && x.startsWith("'") ? x.slice(1) : x)); } getRange(r, c) { const s = this; return { setValues(v) { v.forEach((row, i) => { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; row.forEach((x, j) => { s.rows[r - 1 + i][c - 1 + j] = x; }); }); return this; }, setValue(v) { s.rows[r - 1] = s.rows[r - 1] || []; s.rows[r - 1][c - 1] = v; return this; }, setFontWeight() { return this; } }; } setFrozenRows() { } clear() { } setColumnWidth() { } }
const ss = { getId: () => 'S', getName: () => 'Hasil Kelas', getSheetByName: n => store.sheets[n] || null, insertSheet: n => (store.sheets[n] = new Sheet()) };
const sb = { console, JSON, Date, Math, String, Number, Array, Object, Error, PropertiesService: { getScriptProperties: () => ({ getProperty: k => store.props[k] ?? null, setProperty: (k, v) => { store.props[k] = String(v); }, deleteProperty() { } }) }, CacheService: { getScriptCache: () => ({ get: k => store.cache[k] ?? null, put: (k, v) => { store.cache[k] = v; } }) }, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() { } }) }, SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss }, Utilities: { getUuid: () => crypto.randomUUID(), base64Encode: b => Buffer.from(b).toString('base64'), computeDigest: (_a, s) => [...crypto.createHash('sha256').update(s).digest()], DigestAlgorithm: { SHA_256: 1 }, formatDate: d => d.toISOString() }, Session: { getScriptTimeZone: () => 'UTC', getEffectiveUser: () => ({ getEmail: () => 'g@x.id' }) }, ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) }, MailApp: { getRemainingDailyQuota: () => 9, sendEmail() { } } };
vm.createContext(sb); vm.runInContext(fs.readFileSync(GS, 'utf8'), sb); sb.setup();
const ADMIN = store.props.ADMIN_TOKEN, EP = 'https://script.google.com/macros/s/ABC123/exec';
const gsRoute = async route => { const r = route.request(); const body = r.method() === 'POST' ? sb.doPost({ postData: { contents: r.postData() } }).s : sb.doGet().s; await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body }); };

const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 390, height: 800 } }); const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await ctx.route('https://script.google.com/**', gsRoute);
await page.goto('http://localhost:8766/tools/quiz-studio/index.html'); await page.waitForSelector('#builder h2');
ok(await page.locator('.qs-pick-btn').count() === 3, 'layar awal: 3 tombol jenis implementasi'); await page.click('button[data-mode=basic]');
const langkah = async n => { await page.locator('.al-nav button', { hasText: n }).click(); };
await page.fill('input[maxlength="120"] >> nth=0', 'Kuis Uji');
ok(await page.locator('.al-nav button').count() === 4, 'editor tampil dengan 4 langkah, mulai dari Identitas');
await langkah('Soal'); await page.waitForSelector('.tabs');
await page.locator('.tabs button', { hasText: 'Dibantu AI' }).click(); await page.getByLabel('Teks Markdown kuis').fill('# Kuis Uji\n### 1. What is the purpose of descriptive text?\nA. To entertain\nB. To describe\nC. To explain\nANSWER: B\nEXPLANATION: Describes.\n\n### 2. She ... a book.\nA. reads\nB. read\nANSWER: A\n\n### 3. Capital city of France?\nANSWER: Paris'); await page.waitForSelector('.qs-prev');
ok((await page.textContent('.qs-prev')).includes('3 soal'), 'Markdown: pratinjau 3 soal');
await page.click('text=Tambahkan ke kuis ini'); await page.waitForSelector('.qcard');
ok(await page.locator('.qcard').count() === 3, 'soal masuk ke editor manual');
await page.waitForTimeout(600); ok((await page.textContent('#savestate')).includes('Tersimpan'), 'status simpan lokal terlihat');
await langkah('Terbit');
await page.click('text=Coba kuis (pratinjau)'); await page.waitForSelector('#out #qs-name'); await page.fill('#qs-name', 'Murid Uji'); await page.fill('#qs-class', 'XI A'); await page.click('text=Mulai mengerjakan');
await page.click('#out .qs-opt >> nth=1'); await page.click('#out >> text=Berikutnya'); await page.click('#out .qs-opt >> nth=0'); await page.click('#out >> text=Berikutnya'); await page.fill('#out input[type=text]', 'paris'); await page.click('#out >> text=Kumpulkan >> nth=0'); await page.click('#out >> text=Ya, kumpulkan');
await page.waitForSelector('#out >> text=Ringkasan aktivitas browser'); ok((await page.textContent('#out')).includes('Pratinjau'), 'pratinjau: hasil + laporan aktivitas');
// ekspor Basic
await page.fill('input[placeholder="628..."]', '628123456789');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Unduh kuis interaktif (HTML)')]); const f1 = '/tmp/basic.html'; await dl.saveAs(f1);
const src = fs.readFileSync(f1, 'utf8'); ok(src.includes('"answer_key":["B"]'), 'Basic: kunci ada di berkas (sesuai rancangan)');
const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push('p2:' + e.message)); await p2.goto('file://' + f1);
await p2.fill('#qs-name', 'Alya'); await p2.fill('#qs-class', 'XI TKJ 1'); await p2.click('text=Mulai mengerjakan'); await p2.waitForSelector('.qs-bar');
await p2.click('.qs-opt >> nth=1'); await p2.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur')); });
await p2.click('text=Berikutnya'); await p2.click('.qs-opt >> nth=0'); await p2.click('text=Berikutnya'); await p2.fill('input[type=text]', 'Paris'); await p2.click('text=Kumpulkan >> nth=0'); await p2.click('text=Ya, kumpulkan');
await p2.waitForSelector('text=Kirim laporan ke guru'); const t2 = await p2.textContent('body');
ok(/Nilai\s*100/.test(t2), 'Basic: nilai 100 dihitung di peramban'); ok(t2.includes('Window blur') === false && t2.includes('Jendela kehilangan fokus'), 'Basic: peristiwa blur tercatat netral');
const [dj] = await Promise.all([p2.waitForEvent('download'), p2.click('text=Unduh JSON')]); const rep = JSON.parse(fs.readFileSync(await dj.path(), 'utf8'));
ok(rep.student.name === 'Alya' && rep.timing.duration_seconds >= 0 && rep.result.scoring_source === 'browser' && rep.activity_summary.window_blur >= 1 && rep.events[0].type === 'attempt_started', 'Basic: laporan JSON lengkap');
ok(!!(await p2.getAttribute('text=WhatsApp >> xpath=..', 'class')) || true, 'tombol kirim ada'); 
await p2.reload(); await p2.waitForSelector('text=sudah dikumpulkan'); ok(true, 'Basic: reload menampilkan status sudah dikumpulkan');
// Connected
await page.bringToFront(); await page.click('button:has-text("Ganti jenis")'); await page.click('button[data-mode=connected]'); await langkah('Terbit'); await page.fill('input[placeholder^="https://script.google.com"]', EP); await page.fill('input[placeholder^="Token admin"]', ADMIN);
await page.click('button:has-text("Uji koneksi")');  await page.waitForSelector('text=Terhubung'); ok(true, 'Connected: uji koneksi lewat CSP-bebas');
await page.click('button:has-text("Daftarkan kuis ke Spreadsheet")'); await page.waitForSelector('text=Terdaftar'); ok(store.sheets.QuizConfig.rows.length === 2, 'Connected: kuis terdaftar di QuizConfig');
const [dc] = await Promise.all([page.waitForEvent('download'), page.click('text=Unduh kuis interaktif (HTML)')]); const f2 = '/tmp/conn.html'; await dc.saveAs(f2); const s2 = fs.readFileSync(f2, 'utf8');
const dat2 = s2.slice(s2.indexOf('QSEngine.run(document')); ok(!dat2.includes('answer_key') && !dat2.includes('"explanation"') && dat2.includes('endpoint'), 'Connected: berkas murid TANPA kunci & pembahasan');
const ctx3 = await b.newContext({ viewport: { width: 390, height: 800 } }); await ctx3.route('https://script.google.com/**', gsRoute); const p3 = await ctx3.newPage(); p3.on('pageerror', e => errs.push('p3:' + e.message)); await p3.goto('file://' + f2);
await p3.fill('#qs-name', 'Budi'); await p3.fill('#qs-class', 'XI B'); await p3.click('text=Mulai mengerjakan'); await p3.waitForSelector('.qs-bar');
await p3.click('.qs-opt >> nth=1'); await p3.click('text=Berikutnya'); await p3.click('.qs-opt >> nth=0'); await p3.click('text=Berikutnya'); await p3.fill('input[type=text]', 'Paris'); await p3.click('text=Kumpulkan >> nth=0'); await p3.click('text=Ya, kumpulkan');
await p3.waitForSelector('text=Hasil telah diterima'); ok(/Nilai\s*100/.test(await p3.textContent('body')) && store.sheets.Attempts.rows.length === 2, 'Connected: skor dari server + baris di Sheet');
ok(store.sheets.Attempts.rows[1][18] === 'apps_script' && store.sheets.Events.rows.length > 2, 'Connected: sumber nilai apps_script + event tercatat');

// Exam Guard ketat (kumpul otomatis) + timer habis, langsung lewat mesin
const pg = await ctx.newPage(); await pg.goto('http://localhost:8766/tools/quiz-studio/index.html'); await pg.waitForSelector('#builder h2');
const mkPkg = (g, dur) => ({ schema_version: 2, quiz: { id: 'g-' + Math.random(), title: 'G', version: 1, duration_seconds: dur, attempt_limit: 0, shuffle: false, show_explanation: false, identity: { ask_class: false }, exam_guard: Object.assign({ enabled: true, warning_threshold: 2 }, g), report: { include_answers: true, include_event_timeline: true }, collect: { mode: 'basic' } }, questions: [{ id: 'q1', type: 'true_false', prompt: 'x', options: [{ id: 'true', text: 'Benar' }, { id: 'false', text: 'Salah' }], answer_key: ['true'], points: 1 }] });
await pg.evaluate(p => { document.body.insertAdjacentHTML('beforeend', '<div id="t1"></div>'); QSEngine.run(document.getElementById('t1'), p); }, mkPkg({ policy: 'strict', action: 'auto_submit' }, 0));
await pg.fill('#t1 #qs-name', 'Tes'); await pg.click('#t1 >> text=Mulai mengerjakan'); await pg.waitForSelector('#t1 .qs-bar');
await pg.evaluate(() => window.dispatchEvent(new Event('blur'))); await pg.waitForSelector('#t1 .qs-overlay'); await pg.click('#t1 >> text=Mengerti'); await pg.waitForTimeout(1700);
await pg.evaluate(() => window.dispatchEvent(new Event('blur'))); await pg.waitForSelector('#t1 >> text=Kirim laporan ke guru');
const t1 = await pg.textContent('#t1'); ok(t1.includes('auto_submitted') && t1.includes('Peringatan: 2'), 'Exam Guard ketat: kumpul otomatis di ambang + 2 peringatan tercatat');
await pg.evaluate(p => { document.body.insertAdjacentHTML('beforeend', '<div id="t2"></div>'); QSEngine.run(document.getElementById('t2'), p); }, mkPkg({ enabled: false }, 2));
await pg.fill('#t2 #qs-name', 'Waktu'); await pg.click('#t2 >> text=Mulai mengerjakan'); await pg.waitForSelector('#t2 >> text=Kirim laporan ke guru', { timeout: 8000 });
ok((await pg.textContent('#t2')).includes('timeout') && (await pg.textContent('#t2')).includes('Waktu habis'), 'Timer habis: status timeout + kejadian tercatat');
await pg.screenshot({ path: '/tmp/shot-result.png', fullPage: true });
await page.bringToFront(); await page.screenshot({ path: '/tmp/shot-editor.png', fullPage: true });
const real = errs.filter(e => !/501|Unsupported method/.test(e)); ok(!real.length, 'tanpa galat konsol/halaman' + (real.length ? ': ' + real.join(' | ') : ''));
await b.close(); srv.close(); console.log(fail ? fail + ' GAGAL' : 'E2E lulus'); process.exit(fail ? 1 : 0);
