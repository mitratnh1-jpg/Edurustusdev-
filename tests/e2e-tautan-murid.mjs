import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm';
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const AKAR = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const require = createRequire((process.env.PLAYWRIGHT_MODULES || AKAR + '/node_modules') + '/'); const { chromium } = require('playwright');
execFileSync('node', [AKAR + '/tests/build-smoke.mjs'], { stdio: 'ignore' });
const { default: w } = await import(path.join(os.tmpdir(), 'rutusdev-edu-smoke/worker/index.js'));
let gagal = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' :: ' + String(x).slice(0, 400))); if (!c) gagal++; };

const db = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0025_edu_pro_cloud', '0028_edu_biaya', '0029_edu_biaya_jawaban']) db.exec(fs.readFileSync(`${AKAR}/migrations/${f}.sql`, 'utf8'));
const stmt = (sql, a = []) => ({ sql, a, bind: (...b) => stmt(sql, b), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
const DB = { prepare: s => stmt(s), batch: async l => Promise.all(l.map(s => (/^\s*select/i.test(s.sql) ? s.all() : s.run()))) };
const R2 = new Map(); const MEDIA = { get: async k => R2.has(k) ? { body: new Response(R2.get(k)).body } : null, put: async (k, v) => { R2.set(k, v); }, delete: async () => {}, list: async () => ({ objects: [] }) };
const WEB = 'https://edu.rutusdev.com', URLDB = 'https://abcdefghijklmnopqrst.supabase.co', UID = '11111111-1111-4111-8111-111111111111';
const env = { DB, MEDIA, ASSETS: { fetch: async () => new Response('') }, ALLOWED_ORIGIN: WEB, SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), T = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UID, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1', email: 'a@x.id' }) + '.c2ln';
globalThis.fetch = async (u, i = {}) => String(u) === URLDB + '/auth/v1/user' ? Response.json({ id: UID, email: 'a@x.id' }) : String(u).endsWith('/rpc/server_edu') ? Response.json(JSON.parse(i.body).p_action === 'entitlement' ? { status: 'active', plan: 'studio', features: ['learning-media-studio', 'lesson-planner', 'quiz-studio', 'studio', 'worksheet-studio'], docs_limit: 9, storage_mb: 50, submissions_month: 500 } : { ok: true }) : new Response('', { status: 599 });
const api = (p, init = {}) => w.fetch(new Request(WEB + p, { ...init, headers: { Authorization: 'Bearer ' + T, ...(init.headers || {}) } }), env, { waitUntil: p => p });
let putus = false; const kiriman = [], luar = [];
const jalur = async r => {
  const q = r.request(), u = new URL(q.url());
  if (u.origin !== WEB) { luar.push(q.resourceType() + ' ' + u.hostname); return r.abort(); }
  if (putus && u.pathname.startsWith('/api/')) return r.abort();
  if (q.method() === 'POST' && q.postData()) kiriman.push(JSON.parse(q.postData()));
  const h = { ...q.headers() }; delete h.host;
  const s = await w.fetch(new Request(q.url(), { method: q.method(), headers: h, body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postDataBuffer() }), env, { waitUntil: p => p });
  await r.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
};
const terbit = async (app, judul, html) => { const r = await api('/api/edu/pages', { method: 'POST', headers: { 'Content-Type': 'text/html', 'X-App': app, 'X-Title': encodeURIComponent(judul) }, body: html }); const j = await r.json(); if (!j.url) throw new Error(JSON.stringify(j)); return j.url; };
const perbarui = async (url, app, html) => (await api('/api/edu/pages', { method: 'POST', headers: { 'Content-Type': 'text/html', 'X-App': app, 'X-Title': 'x', 'X-Page': url.slice(-12), 'X-Page-Tetap': '1' }, body: html })).json();
const kol = await (await api('/api/edu/collectors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ auto: true, app: 'quiz-studio' }) })).json(), EP = WEB + '/api/edu/q/' + kol.id;
const hasil = async semua => (await (await api(`/api/edu/collectors/${kol.id}/results${semua ? '?semua=1' : ''}`)).json()).results;
const baca = f => fs.readFileSync(AKAR + '/web/public/tools/' + f, 'utf8');
const b = await chromium.launch(); const galat = [];
const perangkat = async (o = {}) => { const c = await b.newContext({ viewport: { width: 360, height: 740 }, acceptDownloads: true, ...o }); await c.route('**/*', jalur); return c; };
const buka = async (c, url) => { const p = await c.newPage(); p.on('pageerror', e => galat.push(e.message)); p.on('dialog', d => d.accept().catch(() => {})); await p.goto(url); return p; };
const isi = p => p.frameLocator('iframe');
const foto = async (p, nama) => { for (const f of p.frames()) await f.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {}); await p.waitForTimeout(300); await p.setViewportSize({ width: 320, height: 640 }); await p.waitForTimeout(300); const lebar = await isi(p).locator('html').evaluate(e => [e.scrollWidth, e.clientWidth]); ok(lebar[0] <= lebar[1] + 1, `${nama}: tidak melebar di layar 320 px`, lebar); if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/${nama.replace(/\W+/g, '-')}.png` }); await p.setViewportSize({ width: 360, height: 740 }); };

{
  const sb = { console, globalThis: null }; sb.globalThis = sb; vm.createContext(sb); vm.runInContext(baca('quiz-studio/core.js'), sb); const QS = sb.QS;
  const kuis = v => ({ schema_version: 2, quiz: { id: 'kuis-uji', version: v, title: 'Kuis Uji', duration_seconds: 0, attempt_limit: 1, shuffle: false, identity: { ask_class: true }, exam_guard: { enabled: false }, report: { include_answers: true }, collect: { mode: 'connected', endpoint: EP } }, questions: [
    { id: 'q1', type: 'multiple_choice', prompt: 'Dua tambah dua?', options: [{ id: 'A', text: 'Tiga' }, { id: 'B', text: 'Empat' }], answer_key: ['B'], points: 1 },
    { id: 'q2', type: 'essay', prompt: 'Jelaskan alasanmu.', options: [], answer_key: [], points: 1 }] });
  const html = v => { const p = QS.publicPackage(kuis(v), false); return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Kuis Uji</title><style>${baca('quiz-studio/engine.css')}</style></head><body><div id="app"></div><script>${baca('quiz-studio/core.js')}</script><script>${baca('quiz-studio/engine.js')}</script><script>QSEngine.run(document.getElementById("app"), ${JSON.stringify(p).replace(/</g, '\\u003c')});</script></body></html>`; };
  const daftar = async v => (await (await w.fetch(new Request(EP, { method: 'POST', body: JSON.stringify({ action: 'registerQuiz', admin_token: kol.admin_token, config: { quiz_id: 'kuis-uji', quiz_version: v, quiz_title: 'Kuis Uji', settings: { attempt_limit: 1, include_answers: true }, answer_key: kuis(v).questions.map(q => ({ id: q.id, type: q.type, points: 1, key: q.answer_key })) } }) }), env, { waitUntil: p => p })).json()).ok;
  ok(await daftar(1), 'kuis terdaftar');
  const url = await terbit('quiz-studio', 'Kuis Uji', html(1)), c = await perangkat(); let p = await buka(c, url);
  const r0 = await w.fetch(new Request(url), env, { waitUntil: p => p }); const csp = r0.headers.get('Content-Security-Policy') || '';
  ok(r0.status === 200 && /frame-ancestors 'none'/.test(csp) && !/script-src[^;]*unsafe-inline/.test(csp) && r0.headers.get('X-Frame-Options') === 'DENY' && (await r0.text()).includes('<title>Kuis Uji</title>'), 'pembungkus: judul benar, skrip dibatasi, tidak bisa dibingkai situs lain', csp);
  const mulai = async (nama, kelas) => { await isi(p).locator('#qs-name').fill(nama); await isi(p).locator('#qs-class').fill(kelas); await isi(p).getByRole('button', { name: 'Mulai mengerjakan' }).click(); };
  await mulai('Rina Uji', '8A'); await isi(p).locator('.qs-opt').nth(1).click(); await isi(p).getByRole('button', { name: 'Berikutnya' }).click(); await isi(p).locator('textarea').fill('Karena dua pasang.'); await p.waitForTimeout(500);
  await p.reload(); await isi(p).getByText('belum selesai atas nama Rina Uji').waitFor({ timeout: 8000 }).then(() => ok(true, 'kuis: dimuat ulang → tawaran Lanjutkan'), () => ok(false, 'kuis: dimuat ulang → tawaran Lanjutkan'));
  await foto(p, 'kuis lanjutkan');
  ok(await isi(p).getByRole('button', { name: 'Mulai baru' }).count() === 0, 'kuis: tidak ada tombol yang menghapus jawaban');
  await isi(p).getByRole('button', { name: 'Isi nama baru' }).click(); await mulai('rina  uji', '8a'); ok(await isi(p).getByRole('button', { name: 'Lanjutkan pengerjaan itu' }).count() === 1, 'kuis: nama sama diarahkan ke pengerjaan yang tersimpan');
  await isi(p).getByRole('button', { name: 'Lanjutkan pengerjaan itu' }).click(); ok(await isi(p).locator('textarea').inputValue() === 'Karena dua pasang.', 'kuis: uraian utuh setelah dimuat ulang');
  await p.close(); ok(await daftar(2), 'guru menerbitkan versi 2 saat murid mengerjakan'); await perbarui(url, 'quiz-studio', html(2));
  p = await buka(c, url); await isi(p).getByText('Guru sudah memperbarui kuis ini').waitFor({ timeout: 8000 }); putus = true;
  await isi(p).getByRole('button', { name: 'Kirim jawaban itu' }).click(); await isi(p).getByText('Nilai belum terkirim').waitFor({ timeout: 8000 }); await foto(p, 'kuis gagal kirim'); const [d] = await Promise.all([p.waitForEvent('download'), isi(p).getByRole('button', { name: 'Unduh jawaban' }).click()]);
  ok(/Empat[\s\S]*Karena dua pasang/.test(fs.readFileSync(await d.path(), 'utf8')), 'kuis: internet putus → jawaban bisa diunduh');
  await p.reload(); await isi(p).getByText('belum terkirim ke guru').waitFor({ timeout: 8000 }); putus = false; await isi(p).getByRole('button', { name: 'Kirim sekarang' }).click(); await isi(p).getByText('Nilai sementara').waitFor({ timeout: 8000 });
  ok(/1 soal uraian belum dinilai guru/.test(await isi(p).locator('body').innerText()), 'kuis: nilai disebut sementara selama uraian belum dinilai');
  let h = await hasil(); ok(h.length === 1 && h[0].version === 1 && h[0].result.answers.q2[0] === 'Karena dua pasang.', 'kuis: jawaban versi lama diterima dengan kunci versinya', JSON.stringify(h));
  await p.reload(); await mulai('Rina Uji', '8A'); await isi(p).getByText('Batas percobaan untuk nama').waitFor({ timeout: 8000 }); ok(true, 'kuis: batas 1 percobaan tetap berlaku');
  const u = await (await api(`/api/edu/collectors/${kol.id}/ulang`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: h[0].id }) })).json(); ok(u.ok && (await hasil()).length === 0, 'guru: Beri kesempatan lagi');
  await isi(p).getByRole('button', { name: 'Mulai mengerjakan' }).click(); await isi(p).locator('.qs-opt').first().waitFor({ timeout: 8000 }); ok((await hasil(true)).filter(x => x.status === 'issued').length === 1, 'kuis: murid bisa mulai lagi, dan tampak di daftar belum mengumpulkan');
  await p.close(); p = await buka(c, url); await isi(p).getByRole('button', { name: 'Isi nama baru' }).click(); await mulai('Budi Uji', '8A'); await isi(p).locator('.qs-opt').first().click(); await p.waitForTimeout(400); await p.reload();
  await isi(p).getByText('atas nama Budi Uji').waitFor({ timeout: 8000 }); ok(await isi(p).getByText('atas nama Rina Uji').count() === 1, 'kuis: dua murid di satu perangkat, jawaban keduanya tersimpan');
  await c.close();
  { const kirim = async o => (await w.fetch(new Request(EP, { method: 'POST', body: JSON.stringify({ quiz_id: 'kuis-uji', quiz_version: 2, ...o }) }), env, { waitUntil: p => p })).json(); const s1 = await kirim({ action: 'start', student_name: 'Gita Uji', student_class: '8A' }); await kirim({ action: 'submit', attempt_id: s1.attempt_id, token: s1.token, answers: {} });
    const c4 = await perangkat(); p = await buka(c4, url); await mulai('Gita Uji', '8A'); await isi(p).getByText('sudah dipakai di perangkat lain').waitFor({ timeout: 8000 }); await foto(p, 'kuis nama sama'); await isi(p).getByRole('button', { name: 'Saya belum mengerjakan, mulai' }).click(); await isi(p).locator('.qs-opt').first().waitFor({ timeout: 8000 }); ok(true, 'kuis: murid yang namanya sudah dipakai orang lain tetap bisa mulai'); await c4.close(); }
}

{
  const ws = v => ({ id: 'ws-uji', version: v, title: 'LKPD Uji', guard: false, delivery: { endpoint: EP }, blocks: [{ id: 'a', type: 'mc', q: 'Ibu kota?', opts: ['*Jakarta', 'Bandung'] }, { id: 'b', type: 'essay', q: 'Ceritakan' }, { id: 'c', type: 'draw', q: 'Gambar peta' }] });
  const html = v => `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>LKPD Uji</title><style>${baca('worksheet-studio/engine.css')}</style></head><body><div id="app"></div><script type="application/json" id="d">${JSON.stringify(ws(v))}</script><script>${baca('worksheet-studio/engine.js').replace(/<\/script/gi, '<\\/script')}</script><script>WSE.mount(document.getElementById("app"),JSON.parse(document.getElementById("d").textContent))</script></body></html>`;
  const url = await terbit('worksheet-studio', 'LKPD Uji', html(1)), c = await perangkat(); let p = await buka(c, url); const panjang = 'Kalimat panjang. '.repeat(150).trim();
  await isi(p).locator('#we-n').fill('Sari Uji'); await isi(p).locator('#we-c').fill('7B'); await isi(p).getByRole('button', { name: 'Mulai mengerjakan' }).click(); await isi(p).locator('textarea').fill(panjang);
  const k = isi(p).locator('canvas'); await k.scrollIntoViewIfNeeded(); const kb = await k.boundingBox(); await p.mouse.move(kb.x + 20, kb.y + 20); await p.mouse.down(); await p.mouse.move(kb.x + 90, kb.y + 60); await p.mouse.up(); await p.waitForTimeout(900);
  await p.reload(); await isi(p).getByRole('button', { name: 'Lanjutkan' }).waitFor({ timeout: 8000 }).then(() => ok(true, 'LKPD: dimuat ulang → tawaran Lanjutkan'), () => ok(false, 'LKPD: dimuat ulang → tawaran Lanjutkan'));
  await foto(p, 'LKPD lanjutkan');
  ok(await isi(p).locator('#we-n').inputValue() === '', 'LKPD: nama murid sebelumnya tidak terisi sendiri untuk murid lain');
  await isi(p).locator('#we-n').fill('Tono Uji'); await isi(p).locator('#we-c').fill('7B'); await isi(p).getByRole('button', { name: 'Mulai mengerjakan' }).click(); ok(await isi(p).locator('textarea').inputValue() === '', 'LKPD: murid kedua mulai dari lembar kosong'); await isi(p).locator('textarea').fill('Punya Tono'); await p.waitForTimeout(700);
  await p.reload(); await isi(p).locator('#we-n').fill('Sari Uji'); await isi(p).locator('#we-c').fill('7B'); await isi(p).getByRole('button', { name: 'Mulai mengerjakan' }).click(); await isi(p).locator('textarea').waitFor(); ok(await isi(p).locator('textarea').inputValue() === panjang, 'LKPD: jawaban murid pertama kembali setelah nama diisi');
  await isi(p).getByText('Jakarta').click(); await isi(p).getByRole('button', { name: 'Selesai dan lihat laporan' }).click(); await isi(p).getByText('Nilai sudah diterima guru').waitFor({ timeout: 8000 }); const t = await isi(p).locator('body').innerText();
  await foto(p, 'LKPD laporan');
  ok(/Nilai sementara/.test(t) && !/Luar biasa/.test(t), 'LKPD: nilai sementara, bukan pujian nilai akhir'); ok(/1 foto atau gambar belum ikut terkirim/.test(t), 'LKPD: murid diberi tahu gambar belum terkirim');
  const [d] = await Promise.all([p.waitForEvent('download'), isi(p).getByRole('button', { name: 'Unduh gambar' }).click()]); const g = fs.readFileSync(await d.path()); ok(g.length > 500 && g[1] === 80 && /\.png$/.test(d.suggestedFilename()), 'LKPD: gambar bisa diunduh sebagai PNG');
  const h = (await hasil()).filter(x => x.kind === 'worksheet'); ok(h.length === 1 && h[0].result.rows.find(r => r.q === 'Ceritakan').a === panjang, 'LKPD: uraian panjang sampai utuh', h[0] && h[0].result.rows.map(r => r.a.length));
  await c.close(); const c2 = await perangkat(); p = await buka(c2, url); await isi(p).locator('#we-n').fill('Sari Uji'); await isi(p).locator('#we-c').fill('7B'); await isi(p).getByRole('button', { name: 'Mulai mengerjakan' }).click(); await isi(p).getByText('Sudah ada kiriman atas nama').waitFor({ timeout: 8000 }); await foto(p, 'LKPD nama sama');
  ok(!/\/ 100|Benar \d/.test(await isi(p).locator('body').innerText()), 'LKPD: nilai murid lain tidak tampil hanya dengan mengetik namanya');
  await isi(p).getByRole('button', { name: 'Saya belum mengirim, mulai' }).click(); await isi(p).getByText('Bandung').click(); await isi(p).getByRole('button', { name: 'Selesai dan lihat laporan' }).click(); await isi(p).getByText('Nilai sudah diterima guru').waitFor({ timeout: 8000 });
  { const h = (await hasil()).filter(x => x.kind === 'worksheet' && x.name === 'Sari Uji'); ok(h.length === 2 && h.every(x => x.kembar), 'LKPD: kiriman dari perangkat lain diterima dan keduanya ditandai untuk guru', h.length); }
  await isi(p).getByRole('button', { name: 'Murid lain' }).click(); await isi(p).locator('#we-n').fill('Sari Uji'); await isi(p).locator('#we-c').fill('7B'); await isi(p).getByRole('button', { name: 'Mulai mengerjakan' }).click(); await isi(p).getByText('sudah pernah dikirim').waitFor({ timeout: 8000 }); ok(true, 'LKPD: perangkat yang sama tidak bisa mengirim dua kali'); await c2.close();
}

{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tautan-')); await build({ stdin: { contents: `export * from '${AKAR}/web/src/perangkat-ajar/materi/utils/materiHtml'`, resolveDir: AKAR, loader: 'ts' }, bundle: true, format: 'esm', outfile: dir + '/m.mjs', logLevel: 'error' });
  const M = await import(dir + '/m.mjs');
  const slides = [{ id: 's1', bagian: 'materi', kind: 'kartu', judul: 'Isi', isi: 'Materi singkat.' }, { id: 's2', bagian: 'soal', kind: 'soal', judul: 'Latihan', isi: 'Satu tambah satu? | A. Dua | B. Tiga | Kunci: A\nJelaskan jawabanmu. => bebas' }];
  const asli = M.buildMateriHtml({ key: 'lms-uji12345', judul: 'Materi Uji' }, { schoolName: '', mataPelajaran: '', kelas: '', fase: '' }, slides, {}, M.DECK_AWAL, {}); ok(/class="qq|qq"/.test(asli) && /class="ua/.test(asli), 'materi: slide uji memuat soal pilihan dan uraian');
  const html = asli.replace(/<script/i, `<script>window.AX_PRO=1;window.AX_EXEC=${JSON.stringify(EP)};window.AX_REF="lms-uji12345";window.AX_APP="learning-media-studio";</script><script`);
  const url = await terbit('learning-media-studio', 'Materi Uji', html), c = await perangkat(); let p = await buka(c, url); const panjang = ('Baris uraian yang panjang. '.repeat(30) + '\nBaris kedua.').trim();
  const masuk = async () => { await isi(p).locator('#axgn').fill('Dewi Uji'); await isi(p).locator('#axgk').fill('9C'); await isi(p).locator('#axgo').click(); await p.waitForTimeout(500); };
  const keSoal = async s => { for (let i = 0; i < 12 && !(await isi(p).locator(s).first().isVisible()); i++) { await isi(p).locator('#axn').click(); await p.waitForTimeout(250); } };
  await masuk(); await keSoal('.o'); await isi(p).locator('.o').first().click(); await keSoal('textarea.ua:not(.rf)'); await isi(p).locator('textarea.ua:not(.rf)').first().fill(panjang); await p.waitForTimeout(800);
  await p.reload(); await isi(p).locator('#axld').waitFor({ timeout: 8000 }).then(() => ok(true, 'materi: dimuat ulang → tawaran Lanjutkan'), () => ok(false, 'materi: dimuat ulang → tawaran Lanjutkan')); await foto(p, 'materi lanjutkan'); await isi(p).locator('#axld').click(); await p.waitForTimeout(600);
  ok(await isi(p).locator('textarea.ua:not(.rf)').first().inputValue() === panjang && await isi(p).locator('.o.ok').count() === 1, 'materi: pilihan dan uraian utuh setelah dimuat ulang');
  for (const r of await isi(p).locator('textarea.rf').all()) await r.evaluate((e) => { e.value = 'Refleksi saya'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await keSoal('#axh'); await isi(p).locator('#axh').click(); await isi(p).getByText('Nilai sudah diterima guru').waitFor({ timeout: 8000 }); await foto(p, 'materi terkirim'); const h = (await hasil()).filter(x => x.kind === 'materi');
  const u = h[0]?.result.rows.filter(r => r.g === 'Perlu dicek guru') || []; ok(h.length === 1 && u.length === 1 && u[0].a === panjang && /Jelaskan/.test(u[0].q) && h[0].result.pending === 1, 'materi: satu uraian berbaris banyak tetap satu jawaban utuh beserta soalnya', JSON.stringify(u).slice(0, 300));
  await p.reload(); await isi(p).locator('#axgo').waitFor(); ok(await isi(p).locator('#axld').count() === 0, 'materi: draf dihapus dari perangkat setelah terkirim');
  await masuk(); await isi(p).getByText('sudah pernah dikirim').waitFor({ timeout: 8000 }); ok(true, 'materi: perangkat yang sama tidak bisa mengirim dua kali'); await c.close();
  { const c3 = await perangkat(); p = await buka(c3, url); await masuk(); await isi(p).getByText('Sudah ada kiriman atas nama').waitFor({ timeout: 8000 }); await foto(p, 'materi nama sama'); await isi(p).getByRole('button', { name: 'Saya belum mengirim, mulai' }).click(); await p.waitForTimeout(500);
    await keSoal('.o'); await isi(p).locator('.o').first().click(); await keSoal('textarea.ua:not(.rf)'); await isi(p).locator('textarea.ua:not(.rf)').first().fill('Jawaban Dewi yang asli'); for (const r of await isi(p).locator('textarea.rf').all()) await r.evaluate((e) => { e.value = 'Refleksi'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await keSoal('#axh'); await isi(p).locator('#axh').click(); await isi(p).getByText('Nilai sudah diterima guru').waitFor({ timeout: 8000 }); const h = (await hasil()).filter(x => x.kind === 'materi'); ok(h.length === 2 && h.every(x => x.kembar), 'materi: kiriman dari perangkat lain diterima dan ditandai', h.length); await c3.close(); }
  fs.rmSync(dir, { recursive: true, force: true });
  const m = await (await api('/api/edu/pages/' + url.slice(-12), { method: 'DELETE' })).json(); const lagi = await perbarui(url, 'learning-media-studio', html); ok(m.ok && lagi.error === 'gone', 'tautan yang sudah dihapus tidak diam-diam terbit di alamat baru', JSON.stringify(lagi));
}
{ const r = await w.fetch(new Request(EP, { method: 'POST', body: JSON.stringify({ format: 'rutus-worksheet-submit', attempt: 'z', worksheet: { id: 'w9', title: 'x', version: 1 }, student: { name: 'Nilai Aneh' }, result: { score: 99999, correct: -5, wrong: 'abc' }, rows: [] }) }), env, { waitUntil: p => p }); const x = (await hasil()).find(y => y.name === 'Nilai Aneh'); ok((await r.json()).ok && x.result.score === 100 && x.result.correct === 0 && x.result.wrong === 0, 'nilai di luar 0 sampai 100 dirapikan'); }
ok(!galat.length, 'tidak ada galat skrip di halaman murid', galat.join(' | '));
{
  const url = await terbit('worksheet-studio', 'Halaman Nakal', `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>x</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito"><link rel="stylesheet" href="https://jahat.invalid/a.css"><script src="https://jahat.invalid/a.js"></script></head><body><p id="t">belum</p><input type="password" id="s1"><input type="PASSWORD" id="s2" style="display:block"><input type="text" id="s3"><script>document.getElementById('t').textContent='jalan';var s=document.createElement('script');s.src='https://jahat.invalid/b.js';document.head.appendChild(s);var i=document.createElement('input');i.type='password';i.id='s4';document.body.appendChild(i);fetch('https://jahat.invalid/c').catch(function(){})</script></body></html>`);
  luar.length = 0; const c = await perangkat(), p = await buka(c, url); await isi(p).locator('#s3').waitFor({ timeout: 8000 }); await p.waitForTimeout(600);
  ok(await isi(p).locator('#t').innerText() === 'jalan', 'halaman guru: skrip di dalam berkas tetap jalan');
  ok(!luar.some(x => x.includes('jahat')), 'halaman guru: skrip, gaya, dan sambungan ke situs lain diblokir', luar.join(', '));
  ok(luar.some(x => x.includes('fonts.googleapis.com')), 'halaman guru: huruf Google tetap boleh dimuat', luar.join(', '));
  ok((await Promise.all(['s1', 's2', 's4'].map(x => isi(p).locator('#' + x).isVisible()))).every(x => !x) && await isi(p).locator('#s3').isVisible(), 'halaman guru: isian kata sandi tidak tampil, isian biasa tetap tampil');
  await c.close();
}
await b.close(); console.log(gagal ? `GAGAL ${gagal}` : 'SEMUA LULUS'); process.exit(gagal ? 1 : 0);
