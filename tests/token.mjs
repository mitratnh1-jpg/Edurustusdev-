import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0025_edu_pro_cloud', '0028_edu_biaya', '0029_edu_biaya_jawaban', '0040_community_library']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`, 'utf8'));
const st = (sql, a = []) => ({ sql, a, bind: (...x) => st(sql, x), all: async () => ({ results: db.prepare(sql).all(...a), meta: {} }), first: async () => db.prepare(sql).get(...a) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
const DB = { prepare: s => st(s), batch: async l => l.map(s => /^\s*select/i.test(s.sql) ? { results: db.prepare(s.sql).all(...s.a) } : (db.prepare(s.sql).run(...s.a), { results: [], meta: { changes: 1 } })) };
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co', TIM = 'uji.cloudflareaccess.invalid', AUD = 'a'.repeat(64), ADMIN = 'admin@contoh.invalid', UID = '11111111-1111-4111-8111-111111111111';
const env = { DB, ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'https://edu.contoh.invalid', SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz', CF_ACCESS_TEAM_DOMAIN: TIM, CF_ACCESS_AUD: AUD, ADMIN_EMAILS: ADMIN };
globalThis.caches = { default: { match: async () => undefined, put: async () => undefined, delete: async () => false } };
const { default: w } = await import(process.env.SMOKE_BUILD + '/worker/index.js');
let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };

const RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, EC = { name: 'ECDSA', namedCurve: 'P-256' };
const kunci = async a => crypto.subtle.generateKey(a, true, ['sign', 'verify']);
const [rs, rsLain, es, esLain] = await Promise.all([kunci(RSA), kunci(RSA), kunci(EC), kunci(EC)]);
const jwk = async (k, kid, alg) => ({ ...(await crypto.subtle.exportKey('jwk', k.publicKey)), kid, alg, use: 'sig' });
let cekSesi = 0, sesiMode = 'ada';
const sesiHidup = new Set();
const JWKS = { [`https://${TIM}/cdn-cgi/access/certs`]: { keys: [await jwk(rs, 'adm', 'RS256')] }, [`${URLDB}/auth/v1/.well-known/jwks.json`]: { keys: [await jwk(es, 'guru', 'ES256')] } };
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (JWKS[u]) return Response.json(JWKS[u]);
  if (u === URLDB + '/rest/v1/rpc/server_edu' && JSON.parse(init.body).p_action === 'entitlement') return Response.json({ status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 });
  if (u === URLDB + '/rest/v1/rpc/server_sesi') {
    cekSesi++;
    if (sesiMode === 'lama') return Response.json({ code: 'PGRST202' }, { status: 404 });
    if (sesiMode === 'macet') return new Promise(() => {});
    const a = JSON.parse(init.body).p_args; return Response.json({ aktif: a.user_id === UID && sesiHidup.has(a.session_id) });
  }
  if (u === URLDB + '/auth/v1/user') return new Response('{}', { status: 401 });
  return new Response('{}', { status: 599 });
};
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url'), kini = () => Math.floor(Date.now() / 1000);
const tanda = async (k, head, pay) => {
  const h = b64(head) + '.' + b64(pay), alg = k.privateKey.algorithm.name === 'ECDSA' ? { name: 'ECDSA', hash: 'SHA-256' } : 'RSASSA-PKCS1-v1_5';
  return h + '.' + Buffer.from(await crypto.subtle.sign(alg, k.privateKey, Buffer.from(h))).toString('base64url');
};
const hmac = async (head, pay, rahasia) => {
  const k = await crypto.subtle.importKey('raw', Buffer.from(rahasia), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), h = b64(head) + '.' + b64(pay);
  return h + '.' + Buffer.from(await crypto.subtle.sign('HMAC', k, Buffer.from(h))).toString('base64url');
};
const ubahIsi = (t, f) => { const p = t.split('.'), o = JSON.parse(Buffer.from(p[1], 'base64url')); f(o); return [p[0], b64(o), p[2]].join('.'); };
const ctx = { waitUntil: p => { Promise.resolve(p).catch(() => undefined); } };
const minta = (jalan, headers) => w.fetch(new Request('https://edu.contoh.invalid' + jalan, { headers }), env, ctx).then(r => r.status);

const HA = { alg: 'RS256', kid: 'adm', typ: 'JWT' }, PA = (x = {}) => ({ iss: `https://${TIM}`, aud: [AUD], email: ADMIN, sub: 'x', iat: kini() - 5, nbf: kini() - 5, exp: kini() + 600, ...x });
const admin = t => minta('/api/admin/me', t ? { 'Cf-Access-Jwt-Assertion': t } : {});
const sahA = await tanda(rs, HA, PA());
ok(await admin(sahA) === 200, 'admin: token RS256 yang sah diterima');
const palsuA = {
  'tanpa token': '', 'kunci lain': await tanda(rsLain, HA, PA()), 'isi diubah': ubahIsi(sahA, o => { o.iat -= 1; }), 'tanda tangan kosong': sahA.split('.').slice(0, 2).join('.') + '.', 'dua bagian': sahA.split('.').slice(0, 2).join('.'),
  'alg none': b64({ alg: 'none', kid: 'adm' }) + '.' + b64(PA()) + '.', 'HS256 dengan kunci publik': await hmac({ ...HA, alg: 'HS256' }, PA(), JSON.stringify(JWKS[`https://${TIM}/cdn-cgi/access/certs`].keys[0])),
  'kid tidak dikenal': await tanda(rs, { ...HA, kid: 'lain' }, PA()), 'tanpa kid': await tanda(rs, { alg: 'RS256' }, PA()), 'kedaluwarsa': await tanda(rs, HA, PA({ exp: kini() - 1 })), 'tanpa exp': await tanda(rs, HA, PA({ exp: undefined })),
  'nbf masa depan': await tanda(rs, HA, PA({ nbf: kini() + 600 })), 'penerbit lain': await tanda(rs, HA, PA({ iss: 'https://jahat.cloudflareaccess.invalid' })), 'aplikasi lain': await tanda(rs, HA, PA({ aud: ['b'.repeat(64)] })), 'tanpa aud': await tanda(rs, HA, PA({ aud: undefined })),
  'tanpa email': await tanda(rs, HA, PA({ email: '' })), 'bukan JSON': 'abc.def.ghi', 'terlalu panjang': sahA + 'a'.repeat(8200),
};
for (const [n, t] of Object.entries(palsuA)) { const s = await admin(t); ok(s === 401 || s === 403, `admin: ${n} ditolak (${s})`); }
{ const s = await admin(await tanda(rs, HA, PA({ email: 'orang-lain@contoh.invalid' }))); ok(s === 401 || s === 403, `admin: email di luar daftar ditolak (${s})`); }

const HG = { alg: 'ES256', kid: 'guru', typ: 'JWT' }, PG = (x = {}) => ({ iss: URLDB + '/auth/v1', sub: UID, role: 'authenticated', email: 'guru@contoh.invalid', aud: 'authenticated', exp: kini() + 600, ...x });
const guru = t => minta('/api/edu/me', t ? { Authorization: 'Bearer ' + t } : {});
const sahG = await tanda(es, HG, PG());
ok(await guru(sahG) === 200, 'guru: token ES256 yang sah diterima');
const palsuG = {
  'tanpa token': '', 'kunci lain': await tanda(esLain, HG, PG()), 'isi diubah': ubahIsi(sahG, o => { o.sub = '22222222-2222-4222-8222-222222222222'; }), 'tanda tangan kosong': sahG.split('.').slice(0, 2).join('.') + '.',
  'alg none': b64({ alg: 'none', kid: 'guru' }) + '.' + b64(PG()) + '.', 'HS256 dengan kunci publik': await hmac({ ...HG, alg: 'HS256' }, PG(), JSON.stringify(JWKS[`${URLDB}/auth/v1/.well-known/jwks.json`].keys[0])),
  'RS256 memakai kid ES256': await tanda(rs, { ...HG, alg: 'RS256' }, PG()), 'kid tidak dikenal': await tanda(es, { ...HG, kid: 'lain' }, PG()), 'kedaluwarsa': await tanda(es, HG, PG({ exp: kini() - 1 })), 'tanpa exp': await tanda(es, HG, PG({ exp: undefined })),
  'peran anon': await tanda(es, HG, PG({ role: 'anon' })), 'peran service_role': await tanda(es, HG, PG({ role: 'service_role' })), 'sub bukan UUID': await tanda(es, HG, PG({ sub: "1' or '1'='1" })), 'penerbit lain': await tanda(es, HG, PG({ iss: 'https://jahat.invalid/auth/v1' })),
  'tanpa penerbit': await tanda(es, HG, PG({ iss: undefined })), 'tujuan lain': await tanda(es, HG, PG({ aud: 'layanan-lain' })), 'tanpa tujuan': await tanda(es, HG, PG({ aud: undefined })), 'belum berlaku': await tanda(es, HG, PG({ nbf: kini() + 600 })), 'nbf bukan angka': await tanda(es, HG, PG({ nbf: 'besok' })),
};
ok(await guru(await tanda(es, HG, PG({ aud: ['authenticated'], nbf: kini() }))) === 200, 'guru: tujuan berupa daftar dan waktu mulai sekarang diterima');
for (const [n, t] of Object.entries(palsuG)) { const s = await guru(t); ok(s === 401, `guru: ${n} ditolak (${s})`); }
const S1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', S2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', S3 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', S4 = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const bersesi = s => tanda(es, HG, PG({ session_id: s, exp: kini() + 3600 }));
sesiHidup.add(S1).add(S2);
const t1 = await bersesi(S1), t2 = await bersesi(S2), jamAsli = Date.now;
ok(await guru(t1) === 200 && await guru(t1) === 200 && cekSesi === 1, `sesi: yang masih masuk diterima, pemeriksaan diingat (${cekSesi} panggilan untuk 2 permintaan)`);
sesiHidup.delete(S1);
Date.now = () => jamAsli() + 121_000;
ok(await guru(t1) === 401, 'sesi: sesudah keluar, token lama ditolak paling lama dua menit kemudian');
ok(await guru(t2) === 200, 'sesi: perangkat lain yang masih masuk tidak ikut keluar');
{ const n = cekSesi; ok(await guru(t1) === 401 && cekSesi === n, 'sesi: token yang sudah keluar ditolak tanpa bertanya ulang ke database'); }
ok(await guru(await bersesi(S3)) === 401, 'sesi: sesi yang tidak pernah ada ditolak');
sesiMode = 'macet'; sesiHidup.add(S4);
{ const a = jamAsli(); ok(await guru(await bersesi(S4)) === 200 && jamAsli() - a < 4000, 'sesi: database macet tidak mengunci guru lebih dari beberapa detik'); }
Date.now = () => jamAsli() + 121_000 + 31_000; sesiMode = 'lama';
{ const n = cekSesi; ok(await guru(await bersesi(S4)) === 200 && await guru(await bersesi(S3.replace('c', 'e'))) === 200 && cekSesi === n + 1, 'sesi: sebelum migrasi dijalankan, guru tetap bisa masuk dan database tidak ditanya terus'); }
Date.now = jamAsli;
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
