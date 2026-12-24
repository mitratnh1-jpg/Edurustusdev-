import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { fileURLToPath } from 'node:url';

const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of fs.readdirSync(MIG).filter(x => x.endsWith('.sql')).sort()) db.exec(fs.readFileSync(`${MIG}/${f}`, 'utf8'));
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

const TANDA = 'zqxtanda';
const perintah = [], galat = [];
let terikat = 0;
const conv = a => a.map(x => x instanceof ArrayBuffer ? new Uint8Array(x) : x === undefined ? null : x);
const pakai = (sql, cara, args) => {
  perintah.push(sql);
  if (args.some(x => String(x).toLowerCase().includes(TANDA))) terikat++;
  try {
    const st = db.prepare(sql);
    if (!/\?\d/.test(sql)) return st[cara](...conv(args));
    const o = Object.fromEntries(conv(args).map((v, i) => ['?' + (i + 1), v]));
    for (const k of Object.keys(o)) if (!new RegExp('\\' + k + '(?!\\d)').test(sql)) delete o[k];
    return st[cara](o);
  } catch (e) { galat.push(String(e.message)); throw e; }
};
const stmt = (sql, args = []) => ({ sql, args,
  bind(...a) { return stmt(sql, a); },
  async all() { return { results: pakai(sql, 'all', args), meta: {} }; },
  async first() { return pakai(sql, 'get', args) ?? null; },
  async run() { return { meta: { changes: Number(pakai(sql, 'run', args).changes) } }; } });
const DB = { prepare: s => stmt(s), async batch(l) { const out = []; for (const s of l) out.push(/^\s*select/i.test(s.sql) ? await s.all() : await s.run()); return out; } };
const ASAL = 'http://localhost:8787', URLDB = 'https://abcdefghijklmnopqrst.supabase.co', U1 = '11111111-1111-4111-8111-111111111111';
const env = { DB, ASSETS: { fetch: async () => new Response('aset', { status: 404 }) }, MEDIA: { async get() { return null; }, async head() { return null; }, async put() {}, async delete() {}, async list() { return { objects: [], truncated: false }; } }, ALLOWED_ORIGIN: ASAL, SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const tunda = [];
const ctx = { waitUntil(p) { tunda.push(Promise.resolve(p).catch(() => null)); }, passThroughOnException() {} };
globalThis.caches = { default: { async match() { return undefined; }, async put() {}, async delete() { return false; } } };
const paket = { status: 'active', plan: 'studio', features: ['lesson-planner', 'studio', 'quiz-studio', 'worksheet-studio', 'learning-media-studio'], docs_limit: 50, storage_mb: 100, submissions_month: 1000, valid_until: new Date(Date.now() + 20 * 864e5).toISOString() };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const tokenGuru = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: U1, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1', email: 'a@x.id' }) + '.c2lnbmF0dXJl';
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (u === URLDB + '/auth/v1/user') return (init.headers?.Authorization || '') === 'Bearer ' + tokenGuru ? Response.json({ id: U1, email: 'a@x.id' }) : new Response('{}', { status: 401 });
  if (u === URLDB + '/rest/v1/rpc/server_edu') return Response.json(JSON.parse(init.body).p_action === 'entitlement' ? paket : { ok: true });
  return new Response('x', { status: 599 });
};
const { default: w } = await import(process.env.SMOKE_BUILD + '/worker/index.js');
let nomor = 0;
const call = (p, init = {}) => { nomor++; return w.fetch(new Request(ASAL + p, { redirect: 'manual', ...init, headers: { 'CF-Connecting-IP': `10.${nomor >> 8 & 255}.${nomor & 255}.1`, ...(init.headers || {}) } }), env, ctx); };
const kirim = (p, b, h = {}) => call(p, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ASAL, ...h }, body: JSON.stringify(b) });

const guru = { Authorization: 'Bearer ' + tokenGuru };
let r = await kirim('/api/edu/collectors', { label: 'Uji' }, guru);
const kol = await r.json(), kid = kol.id || kol.collector?.id, ktoken = kol.admin_token || kol.token;
ok(!!kid && !!ktoken, 'pengumpul uji siap');
r = await kirim('/api/edu/q/' + kid, { action: 'registerQuiz', admin_token: ktoken, config: { quiz_id: 'qz-1', quiz_version: 1, quiz_title: 'IPA', settings: { attempt_limit: 1 }, answer_key: [{ id: 'a', type: 'multiple_choice', points: 1, key: ['B'] }, { id: 'c', type: 'essay', points: 0, key: [] }] } });
ok((await r.json()).ok, 'kuis uji siap');

const susunan = () => JSON.stringify(db.prepare("SELECT type, name, sql FROM sqlite_master ORDER BY type, name").all());
const isiTabel = () => Object.fromEntries(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map(t => [t.name, db.prepare(`SELECT COUNT(*) AS n FROM "${t.name}"`).get().n]));
const awalSusunan = susunan(), awalIsi = isiTabel();

const RACUN = [`${TANDA}' OR '1'='1`, `${TANDA}'; DROP TABLE articles; --`, `${TANDA}') UNION SELECT uid, admin_hash FROM edu_collectors --`, `${TANDA}" OR 1=1 --`, `${TANDA}\`;DELETE FROM edu_attempts`, `${TANDA}?1 ?2 ?`, `${TANDA}%_\\`, `${TANDA}\u0000x`, `1 OR 1=1 /*${TANDA}*/`, `<svg onload=alert(1)>${TANDA}`];
let lima = [], mentah = [];
const catat = async (nama, res) => { if (res.status >= 500 && res.status !== 503) lima.push(nama + ' ' + res.status); const t = await res.text(); if (t.includes('<svg onload=alert(1)>' + TANDA) && /html/.test(res.headers.get('content-type') || '')) mentah.push(nama); return t; };
let muatan = 0;
for (const x of RACUN) {
  const e = encodeURIComponent(x);
  for (const p of ['/search/?q=' + e, '/articles/' + e + '/', '/guides/' + e + '/', '/apps/' + e + '/', '/category/' + e + '/', '/' + e + '/', '/articles/?page=' + e, '/guides/?page=1' + e,
    '/karya/?page=' + e, '/karya/' + e + '/', '/s/' + e, '/media/' + e, '/media/edu/' + e, '/api/edu/lib/items?q=' + e, '/api/edu/lib/items?app=quiz-studio&subject=' + e, '/api/edu/lib/items?level=' + e + '&sort=' + e + '&page=' + e,
    '/api/edu/lib/items/' + e, '/api/edu/q/' + e, '/api/live/' + e, '/api/game/catalog?x=' + e, '/api/game/rooms/' + e, '/api/game/rooms/' + e + '/snapshot', '/api/game/public/' + e, '/api/sadira/pulse?s=' + e + '&session=' + e])
    await catat(p.replace(e, '…'), await call(p));
  const q = '/api/edu/q/' + kid;
  for (const [n, b] of [
    ['mulai kuis', { action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: x, student_class: x, student_number: x, kunci: x }],
    ['mulai kuis salah', { action: 'start', quiz_id: x, quiz_version: x, student_name: x, student_class: x }],
    ['kirim kuis', { action: 'submit', quiz_id: x, quiz_version: 1, attempt_id: x, token: x.padEnd(48, 'x'), answers: { a: [x], [x]: [x] }, events: [{ type: x }] }],
    ['token admin', { action: 'adminPing', admin_token: x }],
    ['daftar kuis', { action: 'registerQuiz', admin_token: x, config: { quiz_id: x, quiz_version: 1, answer_key: [] } }],
    ['kirim lembar', { format: 'rutus-worksheet-submit', attempt: x, student: { name: x, class: x }, worksheet: { id: x, title: x, version: x }, result: { score: x, correct: x }, rows: [{ n: x, q: x, a: x }], finished_at: x }],
    ['cek lembar', { format: 'rutus-worksheet-check', student: { name: x, class: x }, worksheet: { id: x } }],
    ['kirim materi', { format: 'rutus-materi-submit', app: x, nama: x, kelas: x, ref: x, materi: x, soal: 1, benar: 1, uraian: [x], refleksi: x }],
    ['cek materi', { format: 'rutus-materi-check', app: x, nama: x, kelas: x, ref: x }]]) await catat(n, await kirim(q, b));
  await catat('kontak', await kirim('/api/public/contact', { name: x, email: 'a' + (++muatan) + '@x.id', message: 'Pesan uji ' + x, service: 'konsultasi', whatsapp: '' }));
  await catat('kontak email', await kirim('/api/public/contact', { name: x, email: x, message: x, service: x, whatsapp: x }));
  await catat('peristiwa', await kirim('/api/public/event', { name: x, ref: x }));
  await catat('kunjungan', await kirim('/api/public/visit', { p: x, r: x, path: x, ref: x, source: x, utm: x }));
  await catat('asisten', await kirim('/api/public/bot', { q: x, h: [{ r: 'u', t: x }] }));
  for (const a of ['info', 'start', 'progress']) await catat('tautan game ' + a, await kirim('/api/game/t/' + a, { token: x, t: x, link: x, name: x, cls: x, session: x, answers: [x] }));
  await catat('gabung game', await kirim('/api/game/rooms/ABCDEF/join', { name: x, avatar: x, token: x }));
  for (const p of ['/api/edu/me', '/api/edu/docs', '/api/edu/files', '/api/edu/collectors', '/api/edu/export', '/api/admin/me', '/api/admin/articles?q=' + e]) {
    const res = await call(p, { headers: { Authorization: 'Bearer ' + e, Cookie: 'CF_Authorization=' + e, 'Cf-Access-Jwt-Assertion': e } });
    if (res.status !== 401 && res.status !== 503) lima.push('terbuka ' + p + ' ' + res.status);
    await catat(p, res);
  }
}
await Promise.all(tunda);

ok(terikat > 200, `masukan berbahaya benar-benar sampai ke database sebagai isian (${terikat} kali)`);
ok(!perintah.some(s => s.toLowerCase().includes(TANDA)), `tidak satu pun dari ${perintah.length} perintah database memuat teks pengunjung`);
ok(!galat.length, 'tidak ada galat database' + (galat.length ? ': ' + [...new Set(galat)].slice(0, 4).join(' | ') : ''));
ok(!lima.length, 'tidak ada jawaban rusak atau pintu terbuka' + (lima.length ? ': ' + [...new Set(lima)].slice(0, 8).join(' | ') : ''));
ok(!mentah.length, 'tidak ada HTML pengunjung yang tampil mentah' + (mentah.length ? ': ' + [...new Set(mentah)].join(' | ') : ''));
ok(susunan() === awalSusunan, 'susunan database utuh');
const akhir = isiTabel(), hilang = Object.keys(awalIsi).filter(t => akhir[t] < awalIsi[t]);
ok(!hilang.length, 'tidak ada baris yang hilang' + (hilang.length ? ': ' + hilang.join(', ') : ''));
r = await (await call('/api/edu/lib/items?q=' + encodeURIComponent("' OR '1'='1"))).json();
ok(Array.isArray(r.items) && r.items.length === 0, 'pencarian berbahaya tidak membuka semua karya');
console.log(fail ? `\n${fail} GAGAL` : '\nSemua uji suntikan lulus');
process.exit(fail ? 1 : 0);
