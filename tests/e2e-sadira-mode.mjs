import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/'); const { chromium } = require('playwright');
const PUB = fileURLToPath(new URL('../web/public/', import.meta.url));
const srv = http.createServer((q, r) => { const f = path.join(PUB, decodeURIComponent(q.url.split('?')[0])) + (q.url.split('?')[0].endsWith('/') ? 'index.html' : ''); if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(8768);
const BASE = 'http://localhost:8768/tools/sadira/pro/';
const SID = '11111111-2222-4333-8444-555555555555', CODE = 'KODEUJI12345';
let ok = 0, bad = 0; const check = (c, m) => { if (c) ok++; else { bad++; console.log('GAGAL', m); } };
const b = await chromium.launch();
const wait = ms => new Promise(r => setTimeout(r, ms));

async function world(opts) {
  const ctx = await b.newContext();
  if (!opts.webdriver) await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { configurable: true, get: () => false }); });
  const st = { mode: opts.mode, creates: 0, labels: [], tokens: [], failFirst: !!opts.failFirst, number: 0, label: '' };
  await ctx.route('**/edu-ruang.js', r => r.fulfill({ body: '' }));
  await ctx.route('**/api/sadira/pulse**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, status: 'open', v: 1, n: 1, waiting: [7], called: [], serving: [] }) }));
  await ctx.route('https://sxmwxjbzgzdbksuhvyxe.supabase.co/**', async r => {
    const name = r.request().url().split('/rpc/')[1];
    const body = JSON.parse(r.request().postData() || '{}');
    const send = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (name === 'public_session_info') return send({ ok: true, session: { school_name: 'SD Uji', class_name: '1A', academic_year: '2026/2027', session_date: '2026-12-18', status: 'open', waiting: 0, registration_open: true, ticket_mode: st.mode } });
    if (name === 'public_ticket_create') {
      st.creates++;
      if (st.failFirst) { st.failFirst = false; return r.abort('failed'); }
      await wait(150);
      if (st.mode === 'nama' && !body.p_parent_label) return send({ ok: false, error: 'Isi nama orang tua / wali murid.' });
      const existing = st.number > 0; if (!existing) st.number = 7;
      const token = (st.tokens.length + 1).toString(16).padStart(64, 'a');
      st.tokens.push(token);
      return send({ ok: true, token, queue_number: st.number, existing: existing || undefined });
    }
    if (name === 'public_ticket_status') {
      const valid = body.p_token === st.tokens[st.tokens.length - 1];
      if (!valid) return send({ ok: false, error: 'Tiket tidak ditemukan atau sudah tidak berlaku.' });
      return send({ ok: true, ticket: { queue_number: 7, status: 'waiting', position: 1, current_number: null, session_status: 'open', session_id: SID, ticket_mode: st.mode, label: st.label, school_name: 'SD Uji', class_name: '1A', updated_at: new Date().toISOString() } });
    }
    if (name === 'public_ticket_set_label') { st.labels.push(body.p_label); st.label = body.p_label; return send({ ok: true, label: body.p_label, changed: true }); }
    return send({});
  });
  return { ctx, st };
}

{
  const { ctx, st } = await world({ mode: 'langsung' });
  const page = await ctx.newPage();
  await page.goto(BASE + '#s=' + SID + '&k=' + CODE);
  check((await page.textContent('#view')).includes('Menyiapkan nomor'), 'langsung: status menyiapkan tampil');
  await page.waitForSelector('.ticket-card', { timeout: 8000 });
  check(st.creates === 1, 'langsung: satu scan satu permintaan (' + st.creates + ')');
  check((await page.textContent('.ticket-card')).includes('7'), 'langsung: nomor tampil tanpa isian');
  await page.reload(); await page.waitForSelector('.ticket-card');
  await page.goto(BASE + '#s=' + SID + '&k=' + CODE); await page.waitForTimeout(300); await page.reload(); await page.waitForSelector('.ticket-card'); await page.waitForTimeout(1500);
  check(st.creates === 1, 'langsung: muat ulang dan scan ulang tidak membuat permintaan baru (' + st.creates + ')');
  check(await page.isVisible('#waliLabel'), 'langsung: kolom nama wali tampil');
  await page.fill('#waliLabel', 'Bu Sari'); await page.click('button:text-is("Simpan")'); await page.waitForTimeout(300);
  check(st.labels.join() === 'Bu Sari', 'langsung: nama wali tersimpan lewat set_label');
  await ctx.close();
}
{
  const { ctx, st } = await world({ mode: 'langsung', failFirst: true });
  const page = await ctx.newPage();
  await page.goto(BASE + '#s=' + SID + '&k=' + CODE);
  await page.waitForSelector('.ticket-card', { timeout: 10000 });
  check(st.creates === 2 && st.number === 7, 'langsung: galat jaringan diulang, nomor tetap satu (' + st.creates + ')');
  await ctx.close();
}
{
  const { ctx, st } = await world({ mode: 'langsung' });
  const [p1, p2] = [await ctx.newPage(), await ctx.newPage()];
  await Promise.all([p1.goto(BASE + '#s=' + SID + '&k=' + CODE), p2.goto(BASE + '#s=' + SID + '&k=' + CODE)]);
  await Promise.all([p1.waitForSelector('.ticket-card', { timeout: 10000 }), p2.waitForSelector('.ticket-card', { timeout: 10000 })]);
  await p1.waitForTimeout(800);
  const t1 = await p1.textContent('#view'), t2 = await p2.textContent('#view');
  check(!/tidak ditemukan/.test(t1) && !/tidak ditemukan/.test(t2), 'dua tab: keduanya menampilkan tiket yang berlaku (' + st.creates + ' permintaan)');
  check(st.number === 7, 'dua tab: tetap satu nomor');
  await ctx.close();
}
{
  const { ctx, st } = await world({ mode: 'langsung', webdriver: true });
  const page = await ctx.newPage();
  await page.goto(BASE + '#s=' + SID + '&k=' + CODE); await page.waitForTimeout(1800);
  check(st.creates === 0, 'webdriver: tidak ada ambil otomatis');
  await page.click('button:text-is("Ambil nomor")'); await page.waitForSelector('.ticket-card');
  check(st.creates === 1, 'webdriver: tombol Ambil nomor bekerja');
  await ctx.close();
}
{
  const { ctx, st } = await world({ mode: 'nama' });
  const page = await ctx.newPage();
  await page.goto(BASE + '#s=' + SID + '&k=' + CODE); await page.waitForTimeout(1800);
  check(st.creates === 0 && await page.isVisible('#parentLabel'), 'nama: formulir nama tampil, tanpa ambil otomatis');
  await page.fill('#parentLabel', 'Pak Budi'); await page.check('#consent');
  await page.click('button:text-is("Ambil nomor antrean")'); await page.click('button:text-is("Ambil nomor antrean")').catch(() => {});
  await page.waitForSelector('.ticket-card');
  check(st.creates === 1, 'nama: klik ganda tetap satu permintaan (' + st.creates + ')');
  check(!(await page.isVisible('#waliLabel')), 'nama: kolom nama wali tidak tampil');
  await ctx.close();
}
{
  const ctx = await b.newContext();
  await ctx.addInitScript(() => { localStorage.setItem('sb-sxmwxjbzgzdbksuhvyxe-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 86400 })); });
  const calls = {}; let mode = 'nama';
  await ctx.route('**/edu-ruang.js', r => r.fulfill({ body: '' }));
  await ctx.route('**/api/sadira/pulse**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, status: 'open', v: 1, n: 1, waiting: [1], called: [], serving: [] }) }));
  await ctx.route('https://sxmwxjbzgzdbksuhvyxe.supabase.co/**', async r => {
    const name = r.request().url().split('/rpc/')[1]; const body = JSON.parse(r.request().postData() || '{}');
    calls[name] = (calls[name] || 0) + 1;
    const send = o => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    if (name === 'my_profile') return send({ role: 'teacher', account_status: 'active', registered: true });
    if (name === 'teacher_dashboard') return send({ classes: [{ class_id: 'c1', school_id: 's1', school_name: 'SD', class_name: '1A', academic_year: '2026/2027' }], sessions: [] });
    if (name === 'teacher_billing') return send({ schools: [{ school_id: 's1', balance: 5 }], free_left: 1 });
    if (name === 'teacher_session_create') return send({ ok: true, session_id: SID });
    if (name === 'teacher_session_set_mode') { mode = body.p_mode; return send({ ok: true, ticket_mode: mode }); }
    if (name === 'teacher_session_detail') return send({ session_id: SID, code: 'abc', class_name: '1A', session_date: '2026-12-18', status: 'open', school_name: 'SD', expires_at: '2026-12-18T10:00:00Z', max_tickets: 300, issued: 1, ticket_mode: mode, tickets: [{ ticket_id: 't1', queue_number: 1, label: '', status: 'waiting', created_at: '2026-12-18T01:00:00Z', updated_at: '2026-12-18T01:00:00Z' }] });
    if (name === 'teacher_call_next') { await wait(400); return send({ ok: true }); }
    return send({});
  });
  const page = await ctx.newPage();
  page.on('dialog', d => d.accept());
  await page.goto(BASE);
  await page.waitForSelector('text=Cara ambil nomor');
  await page.check('input[name=ticketMode][value=langsung]');
  await page.click('button:text-is("Buat sesi dan QR")');
  await page.waitForSelector('text=Antrean berjalan');
  check(calls.teacher_session_set_mode === 1 && mode === 'langsung', 'guru: mode Langsung dipilih saat membuat sesi');
  check((await page.textContent('#view')).includes('Langsung (sekali scan)'), 'guru: mode tampil di Kelola sesi');
  check((await page.textContent('#view')).includes('(tanpa nama)'), 'guru: tiket tanpa nama ditandai');
  await page.click('button:text-is("Ganti ke Dengan nama")'); await page.waitForTimeout(400);
  check(mode === 'nama' && (await page.textContent('#view')).includes('Ganti ke Langsung'), 'guru: ganti mode');
  await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find(e => e.textContent === 'Panggil berikutnya'); x.click(); x.click(); x.click(); });
  await page.waitForTimeout(900);
  check(calls.teacher_call_next === 1, 'guru: ketukan ganda Panggil hanya satu permintaan (' + calls.teacher_call_next + ')');
  await ctx.close();
}
await b.close(); srv.close();
console.log(bad ? 'MODE TIKET E2E: ADA GAGAL' : 'MODE TIKET E2E: SEMUA LULUS (' + ok + ')');
if (bad) process.exit(1);
