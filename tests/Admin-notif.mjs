import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { fileURLToPath } from 'node:url';
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0006_kontak', '0010_traffic', '0033_admin_notif']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`, 'utf8'));
const stmt = (sql, args = []) => ({ sql, args, bind(...a) { return stmt(sql, a); },
  async all() { return { results: db.prepare(sql).all(...args), meta: {} }; },
  async first() { return db.prepare(sql).get(...args) ?? null; },
  async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; } });
const DB = { prepare: (s) => stmt(s), async batch(list) { const out = []; for (const s of list) out.push(/^\s*select/i.test(s.sql) ? await s.all() : await s.run().then(r => ({ results: [], meta: r.meta }))); return out; } };
const pushed = [], upgrades = [];
const HUB = { idFromName: (n) => n, get: () => ({ fetch: async (u, init) => { if (typeof u !== 'string') { upgrades.push(u); return new Response(null, { status: 204 }); } pushed.push(JSON.parse(init.body)); return new Response(null, { status: 204 }); } }) };
const SECRET = 'rahasia-notif-uji-0123456789';
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co';
const env = { DB, MEDIA: {}, ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'http://localhost:8787', DEV_ADMIN_EMAIL: 'admin@x.id', ADMIN_EMAILS: 'admin@x.id', NOTIF_HUB: HUB, NOTIFY_SECRET: SECRET, SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const ctx = { waitUntil: (p) => { tasks.push(p); } };
const tasks = [];
const settle = async () => { await Promise.all(tasks.splice(0)); };
const { default: w } = await import(process.env.SMOKE_BUILD + '/worker/index.js');
const { NotifHub } = await import(process.env.SMOKE_BUILD + '/worker/notif.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('GAGAL:', m); } };
const call = (path, init = {}, e = env) => w.fetch(new Request('http://localhost:8787' + path, init), e, ctx);
const hook = (body, key = SECRET, extra = {}) => call('/api/edu/notify', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Notify-Key': key, ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const adm = (path, init = {}) => call('/api/admin/' + path, { ...init, headers: { 'X-Requested-With': 'x', Origin: 'http://localhost:8787', ...(init.headers || {}) } });
const E1 = '11111111-1111-4111-8111-111111111111', E2 = '22222222-2222-4222-8222-222222222222', E3 = '33333333-3333-4333-8333-333333333333';
const ev = (id, kind = 'signup', at = '2026-12-19T10:00:00.123456+00:00') => ({ id, kind, title: 'Pendaftar baru', body: 'a@x.id', ref: id, at });

ok((await call('/api/edu/notify')).status === 405, 'GET ke webhook ditolak');
ok((await hook(ev(E1), 'salah-salah-salah-salah')).status === 401, 'kunci salah ditolak');
ok((await hook(ev(E1), '')).status === 401, 'tanpa kunci ditolak');
ok((await call('/api/edu/notify', { method: 'POST', headers: { 'X-Notify-Key': SECRET }, body: ev(E1) }, { ...env, NOTIFY_SECRET: '' })).status === 503, 'rahasia belum diatur: webhook mati');
ok((await hook('bukan json')).status === 400, 'JSON rusak ditolak');
ok((await hook({ ...ev(E1), kind: 'lain' })).status === 400, 'jenis tidak dikenal ditolak');
ok((await hook({ ...ev(E1), id: 'x' })).status === 400, 'id bukan uuid ditolak');
ok((await hook({ ...ev(E1), title: '' })).status === 400, 'judul kosong ditolak');
ok((await hook('x'.repeat(5000))).status === 413, 'badan terlalu besar ditolak');
ok(db.prepare('SELECT COUNT(*) AS n FROM admin_notif').get().n === 0 && pushed.length === 0, 'permintaan ditolak tidak menyimpan atau menyiarkan');

let r = await hook(ev(E1)); await settle();
ok(r.status === 204, 'webhook sah diterima');
ok(db.prepare('SELECT COUNT(*) AS n FROM admin_notif').get().n === 1, 'kabar tersimpan di D1');
ok(db.prepare('SELECT created_at FROM admin_notif').get().created_at === '2026-12-19T10:00:00.123Z', 'waktu dinormalkan ke ISO Z');
ok(pushed.length === 1 && pushed[0].t === 'notif' && pushed[0].items[0].id === E1, 'kabar baru disiarkan ke hub');
r = await hook(ev(E1)); await settle();
ok(r.status === 204 && pushed.length === 1 && db.prepare('SELECT COUNT(*) AS n FROM admin_notif').get().n === 1, 'kabar ganda tidak disimpan dan tidak disiarkan ulang');
await hook({ ...ev(E2, 'order_submitted', '2026-12-19T11:00:00+00:00'), title: 'Pembayaran menunggu verifikasi', body: 'EDU-AAAAAA · guru' }); await settle();
ok(pushed.length === 2, 'kabar kedua disiarkan');

let l = await adm('notif'); let d = await l.json();
ok(l.status === 200 && d.items.length === 2 && d.unread === 2 && d.live === true, 'daftar admin: 2 kabar belum dibaca');
ok(d.items[0].id === E2, 'urutan terbaru lebih dulu');
l = await adm('notif/read', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } });
ok(l.status === 200, 'tandai dibaca berhasil');
d = await (await adm('notif')).json();
ok(d.unread === 0, 'setelah dibaca: 0 belum dibaca');
await hook(ev(E3, 'sub_ended', '2026-12-19T12:00:00Z')); await settle();
d = await (await adm('notif')).json();
ok(d.unread === 1 && d.items[0].id === E3, 'kabar baru setelah dibaca dihitung belum dibaca');
ok((await call('/api/admin/notif/read', { method: 'POST', headers: { 'X-Requested-With': 'x', Origin: 'https://jahat.example' }, body: '{}' })).status === 403, 'tandai dibaca dari Origin asing ditolak (CSRF)');
ok((await call('/api/admin/notif/read', { method: 'POST', headers: { Origin: 'http://localhost:8787' }, body: '{}' })).status === 403, 'tandai dibaca tanpa header kustom ditolak (CSRF)');
ok((await adm('notif/ws')).status === 426, 'ws tanpa Upgrade ditolak');
ok((await adm('notif/ws', { headers: { Upgrade: 'websocket', Origin: 'https://jahat.example' } })).status === 403, 'ws dari Origin asing ditolak');
upgrades.length = 0;
ok((await adm('notif/ws', { headers: { Upgrade: 'websocket' } })).status === 204 && upgrades.length === 1, 'ws dari Origin sendiri diteruskan ke hub');
const off = await call('/api/admin/notif/ws', { headers: { Upgrade: 'websocket', Origin: 'http://localhost:8787' } }, { ...env, NOTIF_HUB: undefined });
ok(off.status === 503, 'hub belum dipasang: ws 503 jelas');

const rpc = [];
const E4 = '44444444-4444-4444-8444-444444444444';
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (u === URLDB + '/rest/v1/rpc/server_edu_notify') { rpc.push(JSON.parse(init.body)); return Response.json({ ended: 1, events: [{ id: E3, kind: 'sub_ended', title: 'Masa langganan habis', body: 'x', ref: 'sub:1', at: '2026-12-19T12:00:00Z' }, { id: E4, kind: 'sub_ended', title: 'Masa langganan habis', body: 'b@x.id · guru', ref: 'sub:2', at: '2026-12-19T12:30:00Z' }, { id: 'rusak', kind: 'x' }] }); }
  return new Response('{}', { status: 404 });
};
pushed.length = 0;
await w.scheduled({}, env, ctx); await settle();
ok(rpc.length === 1 && rpc[0].p_action === 'sweep' && rpc[0].p_actor_email === 'system@edu.rutusdev.com', 'cron memanggil sapuan langganan habis');
ok(db.prepare('SELECT COUNT(*) AS n FROM admin_notif').get().n === 4, 'sapuan menyimpan kabar yang belum ada, mengabaikan yang rusak');
ok(pushed.length === 1 && pushed[0].items.length === 1 && pushed[0].items[0].id === E4, 'sapuan hanya menyiarkan kabar yang benar-benar baru');
db.prepare("UPDATE admin_notif SET created_at = '2020-01-01T00:00:00.000Z' WHERE id = ?").run(E1);
await w.scheduled({}, env, ctx); await settle();
ok(db.prepare('SELECT COUNT(*) AS n FROM admin_notif WHERE id = ?').get(E1).n === 0, 'kabar lebih dari 60 hari dibuang');

const sent = [], sockets = [];
const mk = () => ({ send: (m) => sent.push(m), close() { } });
const st = { setWebSocketAutoResponse() { }, getWebSockets: () => sockets, acceptWebSocket: (s) => sockets.push(s) };
globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { this.a = a; this.b = b; } };
const hubo = new NotifHub(st, env);
sockets.push(mk(), mk());
let pr = await hubo.fetch(new Request('https://hub/push', { method: 'POST', body: '{"t":"notif"}' }));
ok(pr.status === 204 && sent.length === 2, 'hub menyiarkan ke semua sambungan');
pr = await hubo.fetch(new Request('https://hub/push', { method: 'POST', body: 'x'.repeat(61000) }));
ok(pr.status === 413, 'hub menolak siaran terlalu besar');
pr = await hubo.fetch(new Request('https://hub/lain'));
ok(pr.status === 404, 'hub menolak jalur lain');
while (sockets.length < 20) sockets.push(mk());
pr = await hubo.fetch(new Request('https://hub/ws', { headers: { Upgrade: 'websocket' } }));
ok(pr.status === 429, 'hub membatasi jumlah sambungan');

console.log(fail ? `${fail} GAGAL, ${pass} lulus` : `ADMIN NOTIF: ${pass} uji lulus`);
process.exit(fail ? 1 : 0);
