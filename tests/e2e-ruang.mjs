import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, ok, selesai, guru, ORIGIN, ROOT } from './lib/browser.mjs';
import { portBebas } from './port-bebas.mjs';

const T = mkdtempSync(join(tmpdir(), 'ruang-')), PORT = await portBebas(), B = `http://127.0.0.1:${PORT}`;
writeFileSync(join(T, 'entry.ts'), readFileSync(join(ROOT, 'tests/ekspedisi-room-entry.ts'), 'utf8').replace('__RUANG__', join(ROOT, 'worker/ekspedisi')));
writeFileSync(join(T, 'wrangler.jsonc'), JSON.stringify({ name: 'ruange2e', main: 'entry.ts', compatibility_date: '2026-11-01', durable_objects: { bindings: [{ name: 'EKSPEDISI_ROOM', class_name: 'EkspedisiRoom' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['EkspedisiRoom'] }], d1_databases: [{ binding: 'DB', database_name: 't', database_id: '00000000-0000-0000-0000-000000000000' }] }));
const dev = spawn(join(ROOT, 'node_modules/.bin/wrangler'), ['dev', '--config', join(T, 'wrangler.jsonc'), '--port', String(PORT), '--inspector-port', String(await portBebas()), '--ip', '127.0.0.1', '--local', '--persist-to', join(T, 'state')], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => dev.kill());
let log = '';
dev.stdout.on('data', d => { log += d; });
dev.stderr.on('data', d => { log += d; });
process.on('exit', () => dev.kill());
for (let i = 0; i < 120 && !/Ready on/.test(log); i++) await new Promise(r => setTimeout(r, 500));
if (!/Ready on/.test(log)) { console.log(log); process.exit(1); }

const GAMBAR = process.env.GAMBAR || '';
const foto = async (p, n) => { if (GAMBAR) await p.screenshot({ path: join(GAMBAR, n + '.png') }); };
const jembatan = c => c.routeWebSocket(/\/api\/ekspedisi\//, ws => {
  const u = new URL(ws.url()), w = new WebSocket(`ws://127.0.0.1:${PORT}${u.pathname}${u.search}`), antre = [];
  w.onopen = () => antre.splice(0).forEach(m => w.send(m));
  w.onmessage = e => ws.send(e.data);
  w.onclose = e => ws.close({ code: e.code === 1006 || e.code === 1005 ? 1000 : e.code }).catch(() => undefined);
  ws.onMessage(m => (w.readyState === 1 ? w.send(m) : antre.push(m)));
  ws.onClose(() => w.close());
});
const muat = async (p, n) => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(d <= 0, `${n}: tidak melebar ke samping (${d}px)`); };

const soal = ['a', 'b', 'c'].map((id, i) => ({ id, title: `Soal ${i + 1}`, kind: 'mcq', prompt: `Pertanyaan ${i + 1}?`, options: ['Satu', 'Dua', 'Tiga', 'Empat'], correctIndex: i, points: 100, explanation: `Alasan ${i + 1}`, x: 1, y: 1 }));
const isiSoal = soal.map(m => ({ id: m.id, x: m.prompt, o: m.options, k: m.correctIndex, e: m.explanation, penjelasan: 'Baca lagi catatanmu.' }));
const kini = new Date().toISOString();
let baris = null, hash = '', isiBuka = null, kuotaDipakai = 0;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const { c, p, galat } = await guru(b, { lebar: 1280, tinggi: 900, init: () => localStorage.setItem('edu.ruang', JSON.stringify({ at: Date.now(), apps: ['game-studio'] })) });
p.on('dialog', d => d.accept().catch(() => undefined));
await jembatan(c);
await c.route(ORIGIN + '/api/game/**', async r => {
  const q = r.request(), jalur = new URL(q.url()).pathname.slice(10), J = (x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(x) });
  const kelas = { limit: 4, used: kuotaDipakai, monthly_left: 4 - kuotaDipakai, credits_left: 0, remaining: 4 - kuotaDipakai, credit_expires_at: null };
  const kunci = async () => { const k = await (await fetch(`${B}/t/perintah?hash=${hash}&p=kunci`)).json(); return { kode: k.code, kunci: k.kunci }; };
  if (jalur === 'me') return J({ tier: 'pro', tier_name: 'Paket PRO', limits: { games: 10, links: 10, solo_sessions: 600, class_sessions: 600, max_players: 40, active_rooms: 1, room_minutes: 90, class_sessions_month: 4, multiplayer: true, genres: ['platform', 'sort-match', 'mystery-escape', 'quiz-racing', 'mystery-island-3d', 'kart-racing'], template_tiers: ['free', 'solo', 'class'] }, usage: {}, active_games: 1, class_quota: kelas, ruang_nusantara: true });
  if (jalur === 'games') return J({ games: [{ id: 'g1', template_id: 'tpl-race-english', title: 'Ulangan Nusantara', subject: 'IPA', class_name: '', instructions: '', theme: 'hutan', duration_min: 20, config_json: JSON.stringify({ genre: 'quiz-racing', nusantara: true, theme: 'hutan', worldWidth: 2200, stars: [], missions: soal }), status: 'published', created_at: kini, updated_at: kini }, { id: 'g2', template_id: 'tpl-hutan', title: 'Game Lompat', subject: 'IPA', class_name: '', instructions: '', theme: 'hutan', duration_min: 20, config_json: JSON.stringify({ genre: 'platform', theme: 'hutan', worldWidth: 2200, stars: [], missions: soal }), status: 'published', created_at: kini, updated_at: kini }] });
  if (jalur === 'results') return J({ results: [] });
  if (jalur === 'rooms' && q.method() === 'GET') return J({ rooms: baris ? [baris] : [] });
  if (jalur === 'rooms') {
    isiBuka = q.postDataJSON();
    const id = crypto.randomUUID(), d = await (await fetch(B + '/t/buka', { method: 'POST', body: JSON.stringify({ id, judul: 'Ulangan Nusantara', soal: isiSoal, misi: isiBuka.misi, daftar: [{ k: '7A', n: [['Ani', 1], ['Budi', 2]] }] }) })).json();
    hash = d.hash;
    baris = { id, game_id: 'g1', title: 'Ulangan Nusantara', status: 'waiting', max_players: 40, duration_min: isiBuka.duration_min, created_at: kini, started_at: null, ended_at: null, expires_at: new Date(Date.now() + 27e5).toISOString(), nusantara: true, misi: isiBuka.misi };
    return J({ id, kode: d.kode, kunci: d.kunci }, 201);
  }
  if (jalur.endsWith('/kunci')) return J(await kunci());
  if (jalur.endsWith('/start')) { const d = await (await fetch(`${B}/t/perintah?hash=${hash}&p=mulai`)).json(); kuotaDipakai = 1; baris.status = 'running'; return J({ ok: d.ok, status: 'running' }); }
  if (jalur.endsWith('/finish')) { await fetch(`${B}/t/perintah?hash=${hash}&p=akhiri`); baris.status = 'closed'; baris.ended_at = new Date().toISOString(); return J({ ok: true, status: 'closed', dikembalikan: false }); }
  if (jalur.endsWith('/report')) {
    const h = JSON.parse((await (await fetch(`${B}/t/baris?id=${baris.id}`)).json()).hasil.summary);
    return J({ room: { id: baris.id, title: baris.title, status: 'closed', created_at: kini, ended_at: baris.ended_at, misi: baris.misi }, soal: soal.map(m => ({ id: m.id, tanya: m.prompt, pilihan: m.options, benar: m.correctIndex })), participants: h.murid.map((m, i) => ({ id: String(i + 1), nickname: m.n, class_name: m.k, status: m.s ? 'finished' : 'active', score: m.x, max_score: 300, missions_done: Object.keys(m.j).length, missions_total: 3, misi: m.m, duration_sec: m.d, jawaban: m.j })) });
  }
  return J({ templates: [], links: [], genres: [] });
});

await p.goto(ORIGIN + '/tools/game-studio/?uji');
await p.getByRole('button', { name: 'Main Bersama' }).first().click();
await p.getByRole('heading', { name: 'Buka ruang baru' }).waitFor({ timeout: 15000 });
ok(await p.locator('select').first().locator('option').allInnerTexts().then(t => t.length === 1 && t[0].includes('Ulangan Nusantara')), 'hanya soal Ekspedisi Nusantara yang bisa dimainkan bersama');
await foto(p, 'guru-buka');
await p.getByText('Balap kart', { exact: false }).first().click();
await p.getByRole('button', { name: 'Buka ruang dan tampilkan kode' }).click();
await p.getByRole('heading', { name: 'Papan murid' }).waitFor({ timeout: 10000 });
const kode = (await p.locator('.font-mono').first().innerText()).trim();
ok(/^N[A-HJ-NP-Z2-9]{5}$/.test(kode) && isiBuka.misi.join() === 'balap', `guru memilih satu misi dan mendapat kode ${kode.length} huruf (${isiBuka.misi})`);
ok(await p.getByRole('button', { name: 'Mulai', exact: true }).isDisabled(), 'Mulai terkunci sebelum ada murid');

async function murid(nama, lebar) {
  const k = await b.newContext({ viewport: { width: lebar, height: 640 }, serviceWorkers: 'block' });
  await jembatan(k);
  await k.route(ORIGIN + '/api/**', async r => {
    const u = new URL(r.request().url());
    if (!u.pathname.startsWith('/api/ekspedisi/')) return r.fulfill({ status: 404, body: '{}' });
    const h = await fetch(B + u.pathname);
    return r.fulfill({ status: h.status, contentType: 'application/json', body: await h.text() });
  });
  const h = await k.newPage(), g = [];
  h.on('pageerror', e => g.push(e.message));
  await h.goto(`${ORIGIN}/ikut/?k=${kode}`);
  await h.locator('#ikMurid').waitFor({ timeout: 10000 });
  await h.locator('#ikMurid').selectOption({ label: await h.locator('#ikMurid option', { hasText: nama }).first().innerText() });
  if (nama === 'Ani') { await foto(h, 'murid-ikut'); await muat(h, 'halaman gabung 320'); }
  await h.getByRole('button', { name: /Gabung|Main/ }).click();
  await h.waitForURL(/greenway-3d/, { timeout: 10000 });
  await h.locator('#ruang-teks', { hasText: 'Halo ' + nama }).waitFor({ timeout: 15000 });
  return { h, g, k };
}
const ani = await murid('Ani', 320), budi = await murid('Budi', 800);
ok((await ani.h.locator('#ruang-teks').innerText()).includes('Balap Kart'), 'murid memilih nama dari daftar, lalu menunggu guru dengan misi yang dipilih');
await muat(ani.h, 'ruang tunggu 320');
await foto(ani.h, 'murid-tunggu');
await p.getByRole('button', { name: 'Mulai (2 murid)' }).click();
await p.getByText('Sedang bermain').waitFor({ timeout: 10000 });
await ani.h.locator('#ruang').waitFor({ state: 'hidden', timeout: 10000 });
ok(true, 'ruang tunggu murid tertutup saat guru menekan Mulai');
const jawab = (x, q, i) => x.h.evaluate(([q, i]) => window.gwRuang.jawab(q, i), [q, i]);
await jawab(ani, 'a', 0); await ani.h.waitForTimeout(300);
await jawab(budi, 'a', 3); await budi.h.waitForTimeout(300);
await jawab(budi, 'a', 0); await budi.h.waitForTimeout(300);
await jawab(ani, 'b', 1); await ani.h.waitForTimeout(500);
const papan = async () => (await p.locator('ol li').allInnerTexts()).map(t => t.replace(/\s+/g, ' '));
let t = await papan();
ok(t[0].includes('Ani') && t[0].includes('200 XP') && t[1].includes('Budi') && t[1].includes('75 XP'), 'papan guru mengurutkan murid langsung: ' + t.map(x => x.slice(0, 60)).join(' | '));
ok(await ani.h.waitForFunction(() => document.getElementById('ruang-kabar').textContent.includes('Peringkat 1 dari 2'), null, { timeout: 90000 }).then(() => true, () => false), 'murid melihat peringkatnya');
await foto(p, 'guru-papan');
await p.setViewportSize({ width: 320, height: 700 });
await muat(p, 'papan guru 320');
if (GAMBAR) await p.screenshot({ path: join(GAMBAR, 'guru-papan-320.png'), fullPage: true });
await p.setViewportSize({ width: 1280, height: 900 });
await p.getByRole('button', { name: 'Jeda' }).click();
await ani.h.locator('#ruang-judul', { hasText: 'Guru menjeda permainan' }).waitFor({ timeout: 90000 });
ok(true, 'jeda guru menutup layar murid');
await p.getByRole('button', { name: 'Lanjutkan' }).click();
await ani.h.locator('#ruang').waitFor({ state: 'hidden', timeout: 90000 });
await p.reload();
await p.getByRole('button', { name: 'Main Bersama' }).first().click();
await p.getByRole('heading', { name: 'Papan murid' }).waitFor({ timeout: 15000 });
t = await papan();
ok(t.length === 2 && t[0].includes('200 XP'), 'guru memuat ulang halaman: ruang dan papan pulih');
if (process.env.TUNGGU_MESIN) {
  await ani.h.locator('#status').waitFor({ state: 'hidden', timeout: 180000 }).catch(() => undefined);
  await budi.h.locator('#gerbang-main').click();
  await ani.k.close();
  for (let i = 0; i < 4; i++) { await budi.h.waitForTimeout(Number(process.env.TUNGGU_MESIN)); await foto(budi.h, 'main-' + i); }
  await selesai(b);
}
await p.getByRole('button', { name: 'Akhiri permainan' }).click();
await ani.h.locator('#ruang-judul', { hasText: 'Permainan selesai' }).waitFor({ timeout: 90000 });
ok((await ani.h.locator('#ruang-teks').innerText()).includes('peringkat 1 dari 2'), 'papan akhir tampil di HP murid');
await foto(ani.h, 'murid-akhir');
await p.getByText('Laporan belajar per soal').waitFor({ timeout: 15000 });
const isi = await p.locator('main').innerText();
ok(isi.includes('Ani') && isi.includes('200 XP') && /Hadir/.test(isi), 'laporan ruang tampil beserta pengiriman nilai ke Hadir');
if (GAMBAR) await p.screenshot({ path: join(GAMBAR, 'guru-laporan.png'), fullPage: true });
await p.setViewportSize({ width: 320, height: 700 });
await muat(p, 'laporan ruang 320');
ok(!galat.length && !ani.g.length && !budi.g.length, 'tanpa galat halaman ' + [...galat, ...ani.g, ...budi.g].join('; '));
await selesai(b);
