import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const PUB = fileURLToPath(new URL('../web/public/', import.meta.url));
const srv = http.createServer((q, r) => { const f = path.join(PUB, decodeURIComponent(q.url.split('?')[0])) + (q.url.split('?')[0].endsWith('/') ? 'index.html' : ''); if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(8767);
const BASE = 'http://localhost:8767';
const SID = '11111111-2222-4333-8444-555555555555', TOK = 'a'.repeat(64);
let ok = 0, bad = 0; const check = (c, m) => { if (c) ok++; else { bad++; console.log('GAGAL', m); } };
const b = await chromium.launch();
async function parent() {
    const page = await (await b.newContext()).newPage();
  await page.clock.install();
  const st = { status: 'waiting', session: 'open', waiting: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15], called: [], serving: [] };
  let pulses = 0, statusCalls = 0;
  await page.route('**/edu-ruang.js', r => r.fulfill({ body: '' }));
  await page.route('https://sxmwxjbzgzdbksuhvyxe.supabase.co/**', r => {
    statusCalls++;
    const pos = st.waiting.filter(x => x < 15).length + 1;
    r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, ticket: { queue_number: 15, status: st.status, position: st.status === 'waiting' ? pos : 0, current_number: null, session_status: st.session, session_id: SID, school_name: 'SD Uji', class_name: '1A', updated_at: new Date().toISOString() } }) });
  });
  await page.route('**/api/sadira/pulse**', r => { pulses++; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, status: st.session, v: 1, n: 15, waiting: st.waiting, called: st.called, serving: st.serving }) }); });
  await page.goto(BASE + '/tools/sadira/pro/#t=' + TOK);
  await page.waitForSelector('.ticket-card');
  check(statusCalls === 1, 'satu status awal ' + statusCalls);
  check((await page.textContent('.panel')).includes('Diperbarui otomatis'), 'teks otomatis');
  check(pulses === 0, "belum ada denyut sebelum 15 dtk"); await page.clock.runFor(14000); check(pulses === 0, "tanpa denyut di 14 dtk"); await page.clock.runFor(4100); await page.waitForTimeout(100);
  check(pulses === 1, 'jarak 15 dtk saat posisi >10: ' + pulses);
  st.waiting = [9,10,11,12,13,14,15];
  await page.clock.runFor(18000); await page.waitForTimeout(100);
  check((await page.textContent('.facts')).startsWith('7'), 'posisi dihitung dari denyut');
  const p0 = pulses; await page.clock.runFor(6100); await page.waitForTimeout(100);
  check(pulses - p0 >= 1, 'jarak 5 dtk saat posisi <=10');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const p1 = pulses; await page.clock.runFor(60000); await page.waitForTimeout(100);
  check(pulses === p1, 'tab tersembunyi tanpa permintaan: ' + (pulses - p1));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(100);
  check(pulses === p1 + 1, 'kembali terlihat langsung segar');
  await page.evaluate(() => { window.__vib = 0; navigator.vibrate = () => { window.__vib++; return true; }; });
  st.waiting = []; st.called = [15];
  await page.clock.runFor(6100); await page.waitForTimeout(100);
  check(await page.evaluate(() => window.__vib) === 1, 'getar saat dipanggil');
  check((await page.textContent('.panel')).includes('Giliran Anda'), 'teks dipanggil');
  const p2 = pulses; await page.clock.runFor(3700); await page.waitForTimeout(100);
  check(pulses - p2 >= 1, 'jarak 3 dtk saat dipanggil');
  st.called = []; st.status = 'completed';
  const s0 = statusCalls;
  await page.clock.runFor(4000); await page.waitForTimeout(200);
  check(statusCalls === s0 + 1, 'keluar daftar -> satu status');
  check((await page.textContent('.panel')).includes('Pelayanan selesai'), 'status akhir tampil');
  const p3 = pulses; await page.clock.runFor(120000); await page.waitForTimeout(100);
  check(pulses === p3, 'berhenti setelah status akhir');
  st.status = 'waiting'; st.waiting = [15];
  await page.evaluate(() => { location.hash = ''; });
  await page.waitForTimeout(200);
  const p4 = pulses; await page.clock.runFor(60000);
  check(pulses === p4, 'rute berganti menghentikan polling');
}
async function teacher() {
    const page = await (await b.newContext()).newPage();
  await page.clock.install();
  await page.addInitScript(() => {
    localStorage.setItem('sb-sxmwxjbzgzdbksuhvyxe-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 86400 }));
    window.__locks = 0; window.__released = 0;
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: () => { window.__locks++; const l = new EventTarget(); l.release = () => { window.__released++; return Promise.resolve(); }; return Promise.resolve(l); } } });
  });
  let tickets = [{ ticket_id: 't1', queue_number: 1, label: 'Bu A', status: 'waiting', created_at: '2026-12-18T01:00:00.123456+00:00', updated_at: '2026-12-18T01:00:00.123456+00:00' }];
  let pulseV = Math.floor(Date.parse(tickets[0].updated_at)), pulseN = 1, pulses = 0, details = 0;
  await page.route('**/edu-ruang.js', r => r.fulfill({ body: '' }));
  await page.route('https://sxmwxjbzgzdbksuhvyxe.supabase.co/**', r => {
    const name = r.request().url().split('/rpc/')[1];
    const send = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (name === 'my_profile') return send({ role: 'teacher', account_status: 'active', registered: true });
    if (name === 'teacher_dashboard') return send({ classes: [], sessions: [{ session_id: SID, class_name: '1A', session_date: '2026-12-18', status: 'open', issued: 1, waiting: 1 }] });
    if (name === 'teacher_billing') return send({ schools: [] });
    if (name === 'teacher_session_detail') { details++; return send({ session_id: SID, code: 'abc', class_name: '1A', session_date: '2026-12-18', status: 'open', school_name: 'SD', expires_at: '2026-12-18T10:00:00Z', max_tickets: 300, issued: tickets.length, tickets }); }
    if (name === 'teacher_call_next') return send({ ok: true });
    return send({});
  });
  await page.route('**/api/sadira/pulse**', r => { pulses++; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, status: 'open', v: pulseV, n: pulseN, waiting: [], called: [], serving: [] }) }); });
  await page.goto(BASE + '/tools/sadira/pro/');
  await page.waitForSelector('text=Kelola');
  await page.click('button:text-is("Kelola")');
    await page.waitForSelector('text=Antrean berjalan');
  check(details === 1, 'detail awal');
  await page.clock.runFor(100); await page.waitForTimeout(50);
  check(await page.evaluate(() => window.__locks) === 1, 'wake lock diminta');
  for (let i = 0; i < 10; i++) { await page.clock.runFor(3000); await page.waitForTimeout(50); }
  check(pulses >= 4 && pulses <= 6, 'denyut tiap 5 dtk: ' + pulses);
  check(details === 1, 'tanpa perubahan tidak memuat detail: ' + details);
  tickets = tickets.concat([{ ticket_id: 't2', queue_number: 2, label: 'Pak B', status: 'waiting', created_at: '2026-12-18T02:00:00Z', updated_at: '2026-12-18T02:00:00Z' }]);
  pulseN = 2; pulseV = Date.parse('2026-12-18T02:00:00Z');
  await page.clock.runFor(6100); await page.waitForTimeout(50);
  check(details === 1, 'debounce 1,5 dtk belum memuat');
  await page.clock.runFor(1600); await page.waitForTimeout(200);
  check(details === 2, 'perubahan memuat detail sekali: ' + details);
  check((await page.textContent('body')).includes('Pak B'), 'tiket baru tampil');
  await page.clock.runFor(30000); await page.waitForTimeout(100);
  check(details === 2, 'tidak berulang: ' + details);
  await page.click('text=Panggil berikutnya'); await page.waitForTimeout(200);
  check(details === 3, 'aksi guru memuat seketika');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(50);
  check(await page.evaluate(() => window.__released) >= 1, 'wake lock dilepas saat tersembunyi');
  const p = pulses; await page.clock.runFor(60000); await page.waitForTimeout(50);
  check(pulses === p, 'tersembunyi tanpa denyut');
}
try { await parent(); await teacher(); } finally { await b.close(); srv.close(); }
console.log(bad ? 'DENYUT E2E: ADA GAGAL' : 'DENYUT E2E: SEMUA LULUS (' + ok + ')');
if (bad) process.exit(1);
