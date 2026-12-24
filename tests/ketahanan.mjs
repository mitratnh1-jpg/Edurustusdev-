import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { generateKeyPairSync, sign } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of fs.readdirSync(MIG).filter(x => x.endsWith('.sql')).sort()) db.exec(fs.readFileSync(`${MIG}/${f}`, 'utf8'));
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

const conv = a => a.map(x => x instanceof ArrayBuffer ? new Uint8Array(x) : x === undefined ? null : x);
const nomorkan = (sql, args) => /\?\d/.test(sql) ? Object.fromEntries(conv(args).map((v, i) => ['?' + (i + 1), v])) : null;
const pakai = (st, sql, cara, args) => { const o = nomorkan(sql, args); if (!o) return st[cara](...conv(args)); for (const k of Object.keys(o)) if (!new RegExp('\\' + k + '(?!\\d)').test(sql)) delete o[k]; return st[cara](o); };
const stmt = (sql, args = []) => ({ sql, args,
  bind(...a) { return stmt(sql, a); },
  async all() { return { results: pakai(db.prepare(sql), sql, 'all', args), meta: {} }; },
  async first() { return pakai(db.prepare(sql), sql, 'get', args) ?? null; },
  async run() { const r = pakai(db.prepare(sql), sql, 'run', args); return { meta: { changes: Number(r.changes) } }; } });
const DB = { prepare: s => stmt(s), async batch(l) { const out = []; for (const s of l) out.push(/^\s*select/i.test(s.sql) ? await s.all() : await s.run()); return out; } };
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co';
const R2 = new Map();
const env = { DB, ASSETS: { fetch: async () => new Response('aset') }, MEDIA: { async get(k) { return R2.get(k) || null; }, async put(k, v) { R2.set(k, v); }, async head() { return null; }, async list() { return { objects: [], truncated: false }; }, async delete() {} }, ALLOWED_ORIGIN: 'https://edu.example', SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const simpanan = new Map();
globalThis.caches = { default: { async match(r) { const x = simpanan.get(r.url || String(r)); return x ? x.clone() : undefined; }, async put(r, x) { simpanan.set(r.url || String(r), x); }, async delete(r) { return simpanan.delete(r.url || String(r)); } } };

const U1 = '11111111-1111-4111-8111-111111111111';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (sub, tambah = {}) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1', email: 'a@x.id', ...tambah }) + '.c2lnbmF0dXJl';
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const publik = { ...publicKey.export({ format: 'jwk' }), kid: 'uji', alg: 'ES256', use: 'sig' };
const jwtEs = sub => { const d = b64({ alg: 'ES256', typ: 'JWT', kid: 'uji' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1', email: 'b@x.id' }); return d + '.' + sign('sha256', Buffer.from(d), { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url'); };
let akun = 'sehat', hak = true, kunciHidup = false, ambilKunci = 0;
const paket = { status: 'active', plan: 'studio', features: ['lesson-planner', 'studio', 'quiz-studio', 'worksheet-studio'], docs_limit: 50, storage_mb: 100, submissions_month: 100, valid_until: new Date(Date.now() + 20 * 864e5).toISOString() };
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (u === URLDB + '/auth/v1/user') {
    if (akun === 'putus') throw new TypeError('network');
    if (akun === '500') return new Response('x', { status: 500 });
    if (akun === '429') return new Response('x', { status: 429 });
    return akun === 'tolak' ? new Response('{}', { status: 401 }) : Response.json({ id: U1, email: 'a@x.id' });
  }
  if (u.endsWith('/.well-known/jwks.json')) { ambilKunci++; await new Promise(z => setTimeout(z, 30)); return kunciHidup ? Response.json({ keys: [publik] }) : new Response('x', { status: 503 }); }
  if (u === URLDB + '/rest/v1/rpc/server_edu') {
    const b = JSON.parse(init.body);
    if (b.p_action === 'entitlement') return hak ? Response.json(paket) : new Response('x', { status: 503 });
    return Response.json({ ok: true });
  }
  return new Response('x', { status: 599 });
};
const { default: w } = await import(process.env.SMOKE_BUILD + '/worker/index.js');
const call = (p, init = {}) => w.fetch(new Request('https://edu.example' + p, init), env, ctx);

const tk = jwt(U1), H = { Authorization: 'Bearer ' + tk };
const saya = async (h = H) => { const r = await call('/api/edu/me', { headers: h }); return { s: r.status, j: await r.json(), r }; };
{
  let x = await saya();
  ok(x.s === 200 && x.j.entitlement?.status === 'active', 'sesi guru diperiksa lewat layanan akun');
  const asli = Date.now;
  Date.now = () => asli() + 6 * 60_000;
  for (const mati of ['putus', '500', '429']) { akun = mati; x = await saya(); ok(x.s === 200, `layanan akun ${mati}: guru yang sudah diperiksa tetap masuk`); }
  hak = false; Date.now = () => asli() + 40 * 60_000; akun = 'putus';
  x = await saya(); ok(x.s === 200 && x.j.entitlement?.status === 'active', 'paket berbayar tetap berlaku saat database cloud terputus');
  Date.now = () => asli() + 61 * 60_000;
  x = await saya(); ok(x.s === 401, 'token yang sudah kedaluwarsa tidak pernah diterima');
  Date.now = asli;
  x = await saya({ Authorization: 'Bearer ' + jwt(U1, { nonce: 'baru' }) });
  ok(x.s === 503 && x.j.error === 'account_unavailable' && x.r.headers.get('Retry-After'), 'token yang belum pernah diperiksa dijawab 503, bukan 401');
  akun = 'tolak'; Date.now = () => asli() + 6 * 60_000;
  x = await saya(); ok(x.s === 401, 'token yang dicabut ditolak');
  Date.now = asli; akun = 'sehat'; hak = true;
}

{
  const U2 = '22222222-2222-4222-8222-222222222222', es = { Authorization: 'Bearer ' + jwtEs(U2) }, asli = Date.now;
  let x = await saya(es);
  ok(x.s === 503 && x.j.error === 'account_unavailable', 'kunci pemeriksa sesi belum terambil: dijawab 503, bukan disuruh masuk ulang');
  kunciHidup = true; ambilKunci = 0; Date.now = () => asli() + 6_000;
  const banyak = await Promise.all(Array.from({ length: 20 }, () => saya(es)));
  ok(banyak.every(y => y.s === 200) && ambilKunci === 1, `20 permintaan bersamaan di server yang baru menyala semuanya masuk dengan ${ambilKunci} pengambilan kunci`);
  kunciHidup = false; Date.now = () => asli() + 59 * 60_000; x = await saya(es); ok(x.s === 200, 'kunci lama tetap dipakai saat layanan kunci terputus');
  Date.now = () => asli() + 25 * 3600_000; hak = false;
  const besok = { Authorization: 'Bearer ' + jwt(U1, { nonce: 'besok' }) };
  x = await saya(besok); ok(x.s === 503, 'paket yang lebih lama dari 24 jam tidak dianggap berlaku saat database cloud terputus');
  Date.now = asli; hak = true;
}

console.log(fail ? `\n${fail} GAGAL` : '\nKETAHANAN: SEMUA LULUS'); process.exit(fail ? 1 : 0);
