import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import zlib from 'zlib';
import { fileURLToPath } from 'node:url';
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0025_edu_pro_cloud', '0028_edu_biaya', '0029_edu_biaya_jawaban']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`, 'utf8'));
const conv = (a) => a.map(x => x instanceof ArrayBuffer ? new Uint8Array(x) : x);
const stmt = (sql, args = []) => ({ sql, args,
  bind(...a) { return stmt(sql, a); },
  async all() { return { results: db.prepare(sql).all(...conv(args)), meta: {} }; },
  async first() { const r = db.prepare(sql).get(...conv(args)); if (r && r.body instanceof Uint8Array) r.body = r.body.buffer.slice(r.body.byteOffset, r.body.byteOffset + r.body.byteLength); return r ?? null; },
  async run() { const r = db.prepare(sql).run(...conv(args)); return { meta: { changes: Number(r.changes) } }; } });
const DB = { prepare: (s) => stmt(s), async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => /^\s*select/i.test(s.sql) ? { results: db.prepare(s.sql).all(...conv(s.args)) } : (db.prepare(s.sql).run(...conv(s.args)), { results: [] })); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const R2 = new Map();
const MEDIA = { async put(k, v, o) { R2.set(k, { v, o, at: Date.now() }); }, async list({ prefix, cursor, limit }) { const ks = [...R2.keys()].filter(k => k.startsWith(prefix)).sort(); const st = cursor ? Number(cursor) : 0, page = ks.slice(st, st + limit); return { objects: page.map(k => ({ key: k, uploaded: new Date(R2.get(k).at) })), truncated: st + limit < ks.length, cursor: String(st + limit) }; }, async get(k) { const x = R2.get(k); return x ? { body: x.v, httpEtag: '"e"', writeHttpMetadata(h) { h.set('Content-Type', x.o.httpMetadata.contentType); } } : null; }, async delete(k) { for (const x of [].concat(k)) R2.delete(x); } };
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co';
const env = { DB, MEDIA, ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'http://localhost:8787', SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const ctx = { waitUntil: (p) => p };
const BUILD = process.env.SMOKE_BUILD;
const { default: w } = await import(BUILD + '/worker/index.js');
const E = await import(BUILD + '/worker/edu.js');

const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (sub) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1', email: sub.slice(0, 4) + '@x.id' }) + '.c2lnbmF0dXJl';
const T1 = jwt(U1), T2 = jwt(U2);
const ents = { [U1]: { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 }, [U2]: { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 } };
const studio = (o = {}) => ({ status: 'active', plan: 'studio', features: ['assessment-studio', 'learning-media-studio', 'lesson-planner', 'quiz-studio', 'studio', 'worksheet-studio'], docs_limit: 2, storage_mb: 1, submissions_month: 3, ...o });
let ended = [], calls = 0, fetchUsers = null;
globalThis.fetch = async (u, init = {}) => {
  u = String(u); calls++;
  if (u === URLDB + '/auth/v1/user') {
    const t = (init.headers.Authorization || '').slice(7);
    return t === T1 ? Response.json({ id: U1, email: 'a@x.id' }) : t === T2 ? Response.json({ id: U2, email: 'b@x.id' }) : new Response('{}', { status: 401 });
  }
  if (u === URLDB + '/rest/v1/rpc/server_edu') {
    const b = JSON.parse(init.body);
    if (b.p_action === 'entitlement') return Response.json(ents[b.p_args.user_id]);
    if (b.p_action === 'purge_check') return Response.json(ended.filter(x => b.p_args.user_ids.includes(x)));
    if (b.p_action === 'plans') return Response.json({ plans: [{ code: 'studio', name: 'PRO Studio', monthly_price: 39000 }], version: 7, sadira_price: 50000 });
    if (b.p_action === 'user_detail') return Response.json({ email: 'a@x.id', subscriptions: [] });
    if (b.p_action === 'payment_confirm') return Response.json({ ok: true, users: [U1] });
    if (fetchUsers) return Response.json({ ok: true, users: fetchUsers });
    return Response.json({ ok: true });
  }
  return new Response('not mocked', { status: 599 });
};

const call = (path, init = {}) => w.fetch(new Request('http://localhost:8787' + path, init), env, ctx);
const auth = (t, extra = {}) => ({ Authorization: 'Bearer ' + t, ...extra });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

let r = await call('/api/edu/me'); ok(r.status === 401, 'tanpa token ditolak');
r = await call('/api/edu/me', { headers: auth('a.b.c') }); ok(r.status === 401, 'token rusak ditolak');
r = await call('/api/edu/me', { headers: auth(T1) }); let j = await r.json(); ok(r.status === 200 && j.entitlement.status === 'none', 'akun tanpa paket');
const gz = (o) => zlib.gzipSync(Buffer.from(JSON.stringify(o)));
const put = (slot, body, base, t = T1, extra = {}) => call('/api/edu/docs/lesson-planner/' + slot, { method: 'PUT', headers: auth(t, { 'Content-Type': 'application/octet-stream', 'X-Title': encodeURIComponent('RPP Kelas 7'), 'X-Base-Version': String(base), ...extra }), body });
r = await put('utama', gz({ a: 1 }), 0); ok(r.status === 402, 'simpan cloud tanpa paket ditolak (402)');
ents[U1] = studio();
r = await put('utama', gz({ a: 1 }), 0); ok(r.status === 402, 'cache hak akses 10 menit tetap dipakai');
r = await call('/api/edu/me?fresh=1', { headers: auth(T1) }); j = await r.json(); ok(j.entitlement.plan === 'studio', 'segarkan hak akses');
{ const r = await call('/api/edu/plans'); const j = await r.json(); ok(r.status === 200 && j.plans[0].code === 'studio' && j.version === 7 && /max-age=300/.test(r.headers.get('Cache-Control') || ''), 'katalog paket publik tanpa login, cache 5 menit + versi'); }
const n0 = calls; await call('/api/edu/me', { headers: auth(T1) }); ok(calls === n0, 'token dan hak akses dari cache, tanpa panggilan database cloud');
r = await put('utama', Buffer.from('bukan gzip'), 0); ok(r.status === 400, 'format non-gzip ditolak');
r = await put('utama', gz({ a: 1 }), 0); j = await r.json(); ok(r.status === 200 && j.version === 1, 'simpan versi 1');
r = await put('utama', gz({ a: 2 }), 0); ok(r.status === 409, 'konflik versi terdeteksi');
r = await put('utama', gz({ a: 2 }), 1); j = await r.json(); ok(j.version === 2, 'simpan versi 2');
r = await put('utama', gz({ a: 3 }), 0, T1, { 'X-Force': '1' }); j = await r.json(); ok(j.version === 3, 'timpa dengan sengaja');
r = await call('/api/edu/docs/lesson-planner/utama', { headers: auth(T1) }); const back = JSON.parse(zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString());
ok(back.a === 3 && r.headers.get('x-version') === '3' && decodeURIComponent(r.headers.get('x-title')) === 'RPP Kelas 7', 'pulihkan isi dan versi');
r = await call('/api/edu/docs/lesson-planner/utama', { headers: auth(T2) }); ok(r.status === 402 || r.status === 404, 'guru lain tidak bisa membaca');
{ const row = db.prepare("SELECT length(body) AS n, bytes FROM edu_docs WHERE app = 'lesson-planner' AND slot = 'utama'").get();
  ok(row.n === 0 && row.bytes > 0 && [...R2.keys()].some(k => k.startsWith('edu/docs/') && k.endsWith('/lesson-planner/utama.gz')), 'isi cadangan disimpan di R2, bukan di D1');
  db.prepare("UPDATE edu_docs SET body = ? WHERE app = 'lesson-planner' AND slot = 'utama'").run(gz({ a: 9 }));
  r = await call('/api/edu/docs/lesson-planner/utama', { headers: auth(T1) }); const old = JSON.parse(zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString());
  ok(old.a === 9, 'cadangan lama yang isinya masih di D1 tetap bisa dipulihkan');
  db.prepare("UPDATE edu_docs SET body = X'' WHERE app = 'lesson-planner' AND slot = 'utama'").run(); }
await put('kedua', gz({ b: 1 }), 0);
r = await put('ketiga', gz({ c: 1 }), 0); ok(r.status === 409, 'batas jumlah cadangan paket');
r = await call('/api/edu/docs/zzz', { headers: auth(T1) }); ok(r.status === 400, 'aplikasi tak dikenal ditolak');
r = await call('/api/edu/docs', { headers: auth(T1) }); j = await r.json(); ok(j.docs.length === 2 && !('body' in j.docs[0]), 'daftar cadangan tanpa isi');
r = await call('/api/edu/me', { headers: auth(T1), method: 'GET' }); j = await r.json(); ok(j.usage.docs === 2 && j.usage.doc_bytes > 0, 'pemakaian dihitung');
r = await call('/api/edu/docs', { headers: auth(T1, { Origin: 'https://jahat.example' }) }); ok(r.status === 403, 'origin asing ditolak');
ents[U2] = { status: 'active', plan: 'lesson', features: ['lesson-planner'], docs_limit: 5, storage_mb: 5, submissions_month: 0 };
await call('/api/edu/me?fresh=1', { headers: auth(T2) });
r = await put('ketengan', gz({ k: 1 }), 0, T2); ok(r.status === 200, 'ketengan Lesson Planner bisa simpan di Lesson Planner');
r = await call('/api/edu/docs/quiz-studio/ketengan', { method: 'PUT', headers: auth(T2, { 'Content-Type': 'application/octet-stream', 'X-Title': 'x', 'X-Base-Version': '0' }), body: gz({ k: 1 }) }); j = await r.json();
ok(r.status === 402 && j.app === 'quiz-studio' && j.detail.includes('Quiz Studio'), 'ketengan tidak membuka aplikasi lain (402)');
r = await call('/api/edu/collectors', { method: 'POST', headers: auth(T2, { 'Content-Type': 'application/json' }), body: JSON.stringify({ label: 'x' }) }); ok(r.status === 402, 'ketengan Lesson Planner tidak bisa membuat pengumpul hasil');
r = await call('/api/edu/collectors', { method: 'POST', headers: auth(T2, { 'Content-Type': 'application/json' }), body: JSON.stringify({ label: 'x', app: 'worksheet-studio' }) }); j = await r.json(); ok(r.status === 402 && j.detail.includes('Worksheet Studio'), 'pesan PRO pengumpul menyebut Worksheet Studio');
await call('/api/edu/docs/lesson-planner/ketengan', { method: 'DELETE', headers: auth(T2) });
ents[U2] = { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 };
await call('/api/edu/me?fresh=1', { headers: auth(T2) });

const pngOf = (w, h, n = 40) => { const b = new Uint8Array(n); b.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]); new DataView(b.buffer).setUint32(16, w); new DataView(b.buffer).setUint32(20, h); return b; };
const png = pngOf(1600, 900);
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'image/png', 'X-Name': 'logo.png' }), body: png }); j = await r.json();
ok(r.status === 200 && /^\/media\/edu\/[a-z0-9]{24}\.png$/.test(j.url), 'unggah gambar');
r = await call(j.url); ok(r.status === 200 && r.headers.get('cache-control') === 'private, max-age=86400' && /noindex/.test(r.headers.get('x-robots-tag') || '') && r.headers.get('referrer-policy') === 'no-referrer' && r.headers.get('content-type') === 'image/png', 'berkas tersaji lewat tautan acak: cache peramban 1 hari, tanpa indeks, tanpa referrer');
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'text/html' }), body: '<script>' }); ok(r.status === 415, 'HTML ditolak');
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'image/png', 'X-Name': 'salin.png' }), body: png }); let j2 = await r.json(); ok(j2.duplicate && j2.key === j.key && db.prepare('SELECT COUNT(*) AS n FROM edu_files WHERE uid = ?').get(U1).n === 1, 'berkas sama tidak disimpan dua kali (kunci hash)');
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'image/png' }), body: pngOf(800, 600, 800 * 1024) }); ok(r.status === 413, 'gambar di atas 750 KB ditolak');
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'image/png' }), body: pngOf(4000, 3000) }); ok(r.status === 413, 'dimensi gambar terlalu besar ditolak');
{ const big = new Uint8Array(5 * 1048576 + 10); big.set([0x25, 0x50, 0x44, 0x46, 0x2d]); r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'application/pdf', 'X-Name': 'besar.pdf' }), body: big }); j2 = await r.json(); ok(r.status === 413 && /5 MB/.test(j2.detail), 'PDF di atas 5 MB ditolak'); }
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'image/jpeg' }), body: png }); ok(r.status === 415, 'isi berkas tidak sesuai jenisnya ditolak');
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xc0, 0, 17, 8, 4, 176, 6, 64, 3, 1, 34, 0, 2, 17, 1, 3, 17, 1, 0xff, 0xd9]);
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'image/jpeg', 'X-Name': 'f.jpg' }), body: jpg }); j2 = await r.json(); ok(r.status === 200 && /\.jpg$/.test(j2.key), 'JPEG 1600x1200 diterima');
await call('/api/edu/files/' + j2.key, { method: 'DELETE', headers: auth(T1) });
const pdf = new Uint8Array(1100 * 1024); pdf.set([37, 80, 68, 70]);
r = await call('/api/edu/files', { method: 'POST', headers: auth(T1, { 'Content-Type': 'application/pdf' }), body: pdf }); ok(r.status === 409, 'kapasitas penyimpanan dibatasi');
r = await call('/api/edu/export', { headers: auth(T1) }); j2 = await r.json(); ok(r.status === 200 && j2.files.length === 1 && Array.isArray(j2.docs) && /attachment/.test(r.headers.get('content-disposition') || ''), 'ekspor data akun (manifest JSON)');
r = await call('/api/edu/files/' + j.key, { method: 'DELETE', headers: auth(T2) }); ok(R2.has('edu/' + j.key), 'guru lain tidak bisa menghapus');
r = await call('/api/edu/files/' + j.key, { method: 'DELETE', headers: auth(T1) }); ok(!R2.has('edu/' + j.key), 'hapus berkas');
{
  const page = '<!doctype html><html><body><h1>LKPD</h1><script>1</script></body></html>';
  const hp = (tk, extra = {}) => auth(tk, { 'Content-Type': 'text/html;charset=utf-8', 'X-App': 'worksheet-studio', 'X-Title': encodeURIComponent('LKPD Pecahan'), ...extra });
  r = await call('/api/edu/pages', { method: 'POST', headers: { 'Content-Type': 'text/html' }, body: page }); ok(r.status === 401, 'tautan murid butuh login');
  r = await call('/api/edu/pages', { method: 'POST', headers: hp(T2), body: page }); ok(r.status === 402, 'tautan murid butuh paket PRO aplikasinya');
  r = await call('/api/edu/pages', { method: 'POST', headers: hp(T1, { 'X-App': 'sadira' }), body: page }); ok(r.status >= 400, 'aplikasi tidak dikenal ditolak');
  r = await call('/api/edu/pages', { method: 'POST', headers: hp(T1), body: 'bukan html' }); ok(r.status === 415, 'isi bukan HTML ditolak');
  r = await call('/api/edu/pages', { method: 'POST', headers: hp(T1), body: page }); let pj = await r.json();
  ok(r.status === 200 && /^[a-z0-9]{12}$/.test(pj.id) && pj.url === 'http://localhost:8787/s/' + pj.id && R2.has('edu/pages/' + pj.id + '.html'), 'buat tautan murid');
  r = await call('/s/' + pj.id); let bk = await r.text(); const bc = r.headers.get('content-security-policy') || '';
  ok(r.status === 200 && bk.includes('<title>LKPD Pecahan</title>') && !bk.includes('<h1>LKPD') && /script-src 'sha256-/.test(bc) && /frame-ancestors 'none'/.test(bc) && r.headers.get('x-frame-options') === 'DENY' && !r.headers.get('x-rd-csp'), 'alamat murid membuka pembungkus penyimpan draf tanpa isi guru');
  r = await call('/s/' + pj.id + '/isi'); let tx = await r.text(); const csp = r.headers.get('content-security-policy') || '';
  ok(r.status === 200 && tx.includes('LKPD') && /sandbox allow-scripts/.test(csp) && !/allow-same-origin/.test(csp) && /frame-ancestors http:\/\/localhost:8787/.test(csp) && r.headers.get('x-frame-options') === 'SAMEORIGIN' && /noindex/.test(r.headers.get('x-robots-tag') || ''), 'halaman murid tersaji dalam sandbox tanpa akses sesi situs');
  ok(!r.headers.get('x-rd-csp') && !r.headers.get('x-rd-bingkai'), 'header internal tidak bocor');
  ok(/^<!doctype html><html><style>[^<]*<\/style><script>/.test(tx) && tx.trimEnd().endsWith('<body><h1>LKPD</h1><script>1</script></body></html>') && !tx.includes('/lapor/'), 'halaman murid: isi guru utuh');
  ok(bk.includes('Halaman buatan guru') && bk.includes(`href="http://localhost:8787/lapor/?h=${pj.id}"`) && /target="_blank" rel="noopener noreferrer"[^>]*>Laporkan halaman ini</.test(bk), 'bilah Halaman buatan guru dan tautan lapor ada di luar isi guru');
  r = await call('/s/' + pj.id + '/isi?a=1', { headers: { 'Sec-Fetch-Dest': 'document' } }); ok(r.status === 302 && r.headers.get('location') === 'http://localhost:8787/s/' + pj.id + '?a=1', 'isi guru tidak bisa dibuka sendiri tanpa bilah');
  r = await call('/api/edu/pages', { method: 'POST', headers: hp(T1, { 'X-Page': pj.id }), body: page.replace('LKPD', 'LKPD v2') }); let pj2 = await r.json();
  ok(pj2.id === pj.id && pj2.updated === true, 'perbarui tautan tetap memakai alamat sama');
  r = await call('/s/' + pj.id + '/isi'); ok((await r.text()).includes('LKPD v2'), 'isi tautan diperbarui');
  r = await call('/api/edu/pages', { headers: auth(T1) }); let pl = await r.json(); ok(pl.pages.length === 1 && pl.pages[0].title === 'LKPD Pecahan', 'daftar tautan murid');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'pages', { action: 'info', args: { page: 'http://localhost:8787/s/' + pj.id } }); j = await r.json();
  ok(r.status === 200 && j.result.id === pj.id && j.result.uid === U1 && j.result.title === 'LKPD Pecahan', 'admin: periksa halaman dari alamat lengkap');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'pages', { action: 'info', args: { page: 'zzzzzzzzzzzz' } }); j = await r.json(); ok(r.status === 200 && j.result === null, 'admin: halaman tidak ada → null');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'pages', { action: 'info', args: { page: 'bukan alamat' } }); ok(r.status === 400, 'admin: alamat tidak valid ditolak');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'pages', { action: 'takedown', args: { page: pj.id, reason: '' } }); ok(r.status === 400 && R2.has('edu/pages/' + pj.id + '.html'), 'admin: turunkan halaman wajib alasan');
  r = await call('/api/edu/pages/' + pj.id, { method: 'DELETE', headers: auth(T2) }); ok(R2.has('edu/pages/' + pj.id + '.html'), 'guru lain tidak bisa menghapus tautan');
  r = await call('/api/edu/pages/' + pj.id, { method: 'DELETE', headers: auth(T1) }); ok(r.status === 200 && !R2.has('edu/pages/' + pj.id + '.html'), 'hapus tautan murid');
  r = await call('/s/' + pj.id + '/isi'); ok(r.status === 404, 'isi tautan terhapus tidak tersaji');
  r = await call('/api/edu/pages', { method: 'POST', headers: hp(T1, { 'X-Page': pj.id, 'X-Page-Tetap': '1' }), body: page }); ok(r.status === 410 && (await r.json()).error === 'gone', 'tautan terhapus tidak diam-diam diganti alamat baru');
  r = await call('/s/' + pj.id); ok(r.status === 404, 'tautan terhapus menampilkan halaman tidak tersedia');
  r = await call('/api/edu/pages', { method: 'POST', headers: hp(T1), body: page }); const pk = (await r.json()).id;
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'pages', { action: 'takedown', args: { page: pk, reason: 'memuat data pribadi murid' } }); j = await r.json();
  ok(r.status === 200 && j.result.id === pk && j.result.uid === U1 && !R2.has('edu/pages/' + pk + '.html'), 'admin: turunkan halaman yang dilaporkan');
  r = await call('/s/' + pk); ok(r.status === 404, 'halaman yang diturunkan tidak bisa dibuka');
  r = await call('/api/edu/pages', { headers: auth(T1) }); pl = await r.json(); ok(!pl.pages.some(x => x.id === pk), 'halaman yang diturunkan hilang dari daftar guru');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'pages', { action: 'takedown', args: { page: pk, reason: 'ulang' } }); ok(r.status === 404, 'admin: turunkan ulang → 404');
  r = await call('/s/abc'); ok(r.status === 404, 'id tautan tidak valid 404');
}

r = await call('/api/edu/collectors', { method: 'POST', headers: auth(T1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ label: 'Kelas 7A' }) }); j = await r.json();
const cid = j.id, tok = j.admin_token; ok(/^[a-z0-9]{24}$/.test(cid) && tok.length === 40, 'buat pengumpul');
{ const ap = (b) => call('/api/edu/collectors', { method: 'POST', headers: auth(T1, { 'Content-Type': 'application/json' }), body: JSON.stringify(b) });
  r = await ap({ auto: true, app: 'worksheet-studio' }); const a1 = await r.json();
  r = await ap({ auto: true, app: 'quiz-studio' }); const a2 = await r.json();
  ok(r.status === 200 && a1.id === a2.id && a1.id !== cid && a1.admin_token !== a2.admin_token, 'pengumpul otomatis hanya satu per guru, token diperbarui');
  r = await call('/api/edu/collectors', { headers: auth(T1) }); const cl = await r.json(); ok(cl.collectors.filter(x => x.label === 'Pengumpul otomatis').length === 1, 'daftar pengumpul berisi satu pengumpul otomatis');
  await call('/api/edu/collectors/' + a1.id, { method: 'DELETE', headers: auth(T1) }); }
{ const lk = (m, b) => call('/api/edu/links', { method: m, headers: auth(T1, { 'Content-Type': 'application/json' }), body: b ? JSON.stringify(b) : undefined });
  const L = { kind: 'worksheet', ref: 'ws-1', collector: cid, title: 'Ekosistem', class_id: '11111111-1111-4111-8111-111111111111', class_name: '7A', kolom: 'f2', auto: true };
  r = await lk('PUT', L); ok(r.status === 200, 'sambungan nilai Hadir tersimpan');
  r = await lk('PUT', { ...L, kolom: 'f99' }); ok(r.status === 400, 'kolom nilai Hadir divalidasi');
  r = await lk('PUT', { ...L, class_id: 'bukan' }); ok(r.status === 400, 'kelas Hadir divalidasi');
  r = await lk('PUT', { ...L, auto: false, synced_at: '2026-12-17T07:00:00.000Z' }); r = await lk('GET'); j = await r.json(); ok(j.links.length === 1 && j.links[0].auto === 0 && j.links[0].kolom === 'f2' && j.links[0].synced_at === '2026-12-17T07:00:00.000Z', 'sambungan nilai diperbarui, bukan digandakan');
  r = await call('/api/edu/links', { headers: auth(T2) }); j = await r.json(); ok(j.links.length === 0, 'sambungan nilai milik guru lain tidak terlihat');
  r = await lk('DELETE', { kind: 'worksheet', ref: 'ws-1' }); r = await lk('GET'); j = await r.json(); ok(j.links.length === 0, 'sambungan nilai bisa dihapus'); }
const qpost = (b) => call('/api/edu/q/' + cid, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Origin: 'https://blog.example' }, body: JSON.stringify(b) });
r = await call('/api/edu/q/' + cid, { headers: { Accept: 'text/html,application/xhtml+xml', 'Sec-Fetch-Dest': 'document' } }); { const t = await r.text(); ok(r.status === 200 && t.includes('bukan tautan murid') && /text\/html/.test(r.headers.get('content-type')), 'alamat pengumpul yang dibuka di peramban menampilkan penjelasan'); }
r = await call('/api/edu/q/' + cid); j = await r.json(); ok(j.ok && j.service === 'quiz-studio-connected', 'ping GET pengumpul tetap JSON');
r = await call('/api/edu/q/' + cid); j = await r.json(); ok(j.ok && j.configured && r.headers.get('access-control-allow-origin') === '*', 'GET pengumpul + CORS');
r = await qpost({ action: 'adminPing', admin_token: 'salah' }); j = await r.json(); ok(!j.ok && j.code === 'unauthorized', 'token admin salah');
const cfg = { quiz_id: 'qz-1', quiz_version: 1, quiz_title: 'IPA', settings: { attempt_limit: 1, show_explanation: true }, answer_key: [{ id: 'a', type: 'multiple_choice', points: 1, key: ['B'] }, { id: 'b', type: 'short_answer', points: 1, key: ['Fotosintesis'] }, { id: 'c', type: 'essay', points: 0, key: [] }] };
r = await qpost({ action: 'registerQuiz', admin_token: tok, config: cfg }); j = await r.json(); ok(j.ok && j.registered === 3, 'daftarkan kuis');
r = await qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'Budi', student_class: '7A' }); const st = await r.json(); ok(st.ok && st.token.length === 48, 'mulai pengerjaan');
{ const q = await Promise.all(Array.from({ length: 6 }, () => qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'Serentak', student_class: '7A' }).then(x => x.json()))); ok(q.filter(x => x.ok).length === 1 && q.filter(x => x.code === 'attempt_limit').length === 5, 'mulai kuis enam kali bersamaan tetap dihitung satu percobaan'); db.prepare("DELETE FROM edu_attempts WHERE name = 'Serentak'").run(); }
r = await qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'budi ', student_class: '7a' }); j = await r.json(); ok(!j.ok && j.code === 'attempt_limit', 'batas percobaan');
r = await qpost({ action: 'submit', quiz_id: 'qz-1', quiz_version: 1, attempt_id: st.attempt_id, token: 'x'.repeat(48), answers: {} }); j = await r.json(); ok(!j.ok, 'token pengerjaan salah ditolak');
const sub = { action: 'submit', quiz_id: 'qz-1', quiz_version: 1, attempt_id: st.attempt_id, token: st.token, answers: { a: ['B'], b: ['fotosíntesis'], c: ['Jawaban uraian'] }, events: [{ type: 'warning_shown' }] };
r = await qpost(sub); j = await r.json(); ok(j.ok && j.result.score === 100 && j.result.manual_pending === 1 && j.result.review && !j.result.answers, 'nilai dihitung di server');
r = await qpost(sub); j = await r.json(); ok(j.ok && j.duplicate && j.result.score === 100, 'kirim ulang idempoten');
let use = db.prepare('SELECT submissions FROM edu_usage WHERE uid = ?').get(U1); ok(use.submissions === 1, 'kuota terhitung sekali');
const ws = { format: 'rutus-worksheet-submit', attempt: 'ws-1|Sari|2026', worksheet: { id: 'ws-1', title: 'Lembar Kerja', version: 1 }, student: { name: 'Sari', class: '7A' }, result: { score: 80, correct: 4, wrong: 1, answered: 5, questions: 5 }, guard: { violations: 2, hidden: 1, fullscreen_exit: 1 }, rows: [{ n: '1', q: 'Soal', a: 'Jawab', g: 'benar' }] };
r = await qpost(ws); j = await r.json(); ok(j.ok, 'kiriman lembar kerja diterima');
r = await qpost(ws); j = await r.json(); ok(j.ok && j.duplicate, 'lembar kerja ganda diabaikan');
{ const big = { ...ws, attempt: 'ws-big|Tono', worksheet: { ...ws.worksheet, id: 'ws-big' }, student: { name: 'Tono', class: '7A' }, rows: Array.from({ length: 100 }, (_, i) => ({ n: String(i + 1), q: 'S'.repeat(300), a: 'J'.repeat(1000), g: 'Benar' })) };
  r = await qpost(big); j = await r.json();
  const row = db.prepare("SELECT result FROM edu_attempts WHERE name = 'Tono'").get(), x = JSON.parse(row.result);
  ok(j.ok && row.result.length <= 48000 && x.trimmed === true && x.rows.length > 0 && x.score === 80, 'hasil lembar sangat besar dipangkas agar D1 tidak cepat penuh');
  db.prepare("DELETE FROM edu_attempts WHERE name = 'Tono'").run(); db.prepare('UPDATE edu_usage SET submissions = submissions - 1 WHERE uid = ?').run(U1); }
r = await call(`/api/edu/collectors/${cid}/results`, { headers: auth(T1) }); j = await r.json();
ok(j.results.length === 2 && j.results.some(x => x.kind === 'quiz' && x.result.answers.c[0] === 'Jawaban uraian' && x.result.warnings === 1), 'hasil terbaca guru, uraian tersimpan');
r = await call(`/api/edu/collectors/${cid}/results`, { headers: auth(T2) }); ok(r.status !== 200, 'hasil tidak terbaca guru lain');
r = await call(`/api/edu/collectors/${cid}/results?ref=ws-1`, { headers: auth(T1) }); j = await r.json(); ok(j.results.length === 1 && j.results[0].kind === 'worksheet', 'rekap studio memfilter per lembar');
ok(j.results[0].result.warnings === 2, 'jumlah keluar halaman mode fokus tersimpan');
r = await qpost({ format: 'rutus-worksheet-check', worksheet: { id: 'ws-1' }, student: { name: 'sari', class: '7a' } }); j = await r.json(); ok(j.ok && j.already && j.result.score === null && j.result.tercatat === true, 'cek awal: murid yang sudah mengirim dikenali tanpa membuka nilainya');
r = await qpost({ format: 'rutus-worksheet-check', worksheet: { id: 'ws-1' }, student: { name: 'Budi', class: '7A' } }); j = await r.json(); ok(j.ok && j.already === false, 'cek awal: murid baru boleh mulai');
{ const K = (x) => (x + 'k0'.repeat(16)).slice(0, 32), ambil = async ref => (await (await call(`/api/edu/collectors/${cid}/results?ref=${ref}`, { headers: auth(T1) })).json()).results, pakai = () => db.prepare('SELECT submissions FROM edu_usage WHERE uid = ?').get(U1).submissions, longgar = n => db.prepare('UPDATE edu_usage SET submissions = submissions + ? WHERE uid = ?').run(n, U1), awal = (longgar(-50), pakai()), kirim = async o => (await qpost(o)).json();
  const cek = k => kirim({ format: 'rutus-worksheet-check', worksheet: { id: 'ws-1' }, student: { name: 'Sari', class: '7A' }, ...(k ? { kunci: k } : {}) });
  j = await cek(K('asli')); ok(j.ok && j.already === false && j.ada === true && !j.result, 'cek awal: nama yang sudah dipakai perangkat lain tetap boleh mengerjakan, tanpa membuka nilai');
  j = await kirim({ ...ws, attempt: 'ws-1|Sari|2027', kunci: K('asli'), result: { ...ws.result, score: 95 } }); ok(j.ok && !j.duplicate && j.kembar === true, 'kiriman asli tidak ditolak walau namanya sudah dipakai orang lain');
  j = await cek(K('asli')); ok(j.already && j.result.score === null, 'perangkat yang sama dikenali sudah mengirim');
  j = await kirim({ ...ws, attempt: 'ws-1|Sari|2028', kunci: K('asli'), result: { ...ws.result, score: 100 } }); ok(j.already && j.result.score === null, 'perangkat yang sama tidak bisa mengirim dua kali');
  let h = await ambil('ws-1'); ok(h.length === 2 && h.every(x => x.kembar === true) && h.map(x => x.result.score).sort().join() === '80,95', 'guru melihat kedua kiriman bertanda perlu dicek'); ok(h.every(x => !('token_hash' in x) && !('name_key' in x)), 'sidik perangkat tidak ikut terkirim ke layar guru');
  j = await kirim({ ...ws, attempt: 'ws-1|Sari|2029' }); ok(j.ok && j.kembar, 'lembar lama tanpa kunci perangkat tetap diterima dan ditandai');
  j = await kirim({ ...ws, attempt: 'ws-1|Sari|2030', kunci: K('banjir') }); ok(j.already && (await ambil('ws-1')).length === 3, 'satu nama paling banyak tiga kiriman'); ok(pakai() === awal + 2, 'kiriman yang ditolak tidak memakan kuota guru');
  for (const x of (await ambil('ws-1')).filter(x => x.result.score !== 95)) await call(`/api/edu/collectors/${cid}/ulang`, { method: 'POST', headers: auth(T1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ id: x.id }) });
  h = await ambil('ws-1'); ok(h.length === 1 && !h[0].kembar && h[0].result.score === 95, 'tanda hilang setelah guru menghapus kiriman yang salah');
  { const aneh = { ...ws, attempt: 'aneh', worksheet: { id: 'ws-aneh', title: 'Lembar\u202eKerja', version: 1e308 }, student: { name: 'Si\u202eti\u200b\n Aminah\u0007', class: { a: 1 } }, rows: [{ n: { x: 1 }, q: 'So\u0000al', a: 'Baris 1\nBaris 2\u2066', g: 'benar' }] };
    ok((await kirim(aneh)).ok, 'kiriman dengan karakter tersembunyi tetap diterima'); const x = db.prepare("SELECT * FROM edu_attempts WHERE quiz_id = 'ws-aneh'").get(), b = JSON.parse(x.result).rows[0];
    ok(x.name === 'Siti Aminah' && x.cls === '' && x.title === 'LembarKerja' && x.version === 1e6, 'nama, kelas, dan judul bersih dari penanda arah dan karakter pengendali', JSON.stringify([x.name, x.cls, x.title, x.version])); ok(b.a === 'Baris 1\nBaris 2' && b.q === 'Soal' && !JSON.stringify(b).includes('[object'), 'jawaban tetap berbaris, isi bukan teks tidak ikut', JSON.stringify(b)); }
  db.prepare("DELETE FROM edu_attempts WHERE kind = 'worksheet' AND quiz_id = 'ws-1'").run(); await qpost(ws);
  const mulai = (n, k, x = {}) => kirim({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: n, student_class: '7A', ...(k ? { kunci: k } : {}), ...x }), kumpul = (s, a) => kirim({ action: 'submit', quiz_id: 'qz-1', quiz_version: 1, attempt_id: s.attempt_id, token: s.token, answers: { a: [a] } });
  const iseng = await mulai('Dewi', K('iseng')); await kumpul(iseng, 'A');
  j = await mulai('Dewi', K('dewi')); ok(!j.ok && j.code === 'nama_terpakai' && !j.token, 'kuis: nama yang sudah dipakai perangkat lain memberi peringatan dulu');
  const asli = await mulai('Dewi', K('dewi'), { lanjut: 1 }); ok(asli.ok, 'kuis: jatah tidak bisa dihabiskan orang lain');
  j = await kumpul(asli, 'B'); ok(j.ok && j.result.score > 0 && !j.result.review, 'kuis: pengerjaan bertanda dinilai tanpa membuka kunci jawaban');
  j = await mulai('Dewi', K('dewi'), { lanjut: 1 }); ok(j.code === 'attempt_limit', 'kuis: batas percobaan tetap berlaku untuk perangkat yang sama'); j = await mulai('Dewi', K('iseng'), { lanjut: 1 }); ok(j.code === 'attempt_limit', 'kuis: batas percobaan tetap berlaku untuk perangkat pertama'); j = await mulai('Dewi', ''); ok(j.code === 'attempt_limit', 'kuis: berkas lama tanpa kunci perangkat memakai batas lama');
  ok((await mulai('Dewi', K('tiga'), { lanjut: 1 })).ok && (await mulai('Dewi', K('empat'), { lanjut: 1 })).code === 'attempt_limit', 'kuis: satu nama paling banyak dua pengerjaan tambahan');
  h = (await ambil('qz-1')).filter(x => x.name === 'Dewi'); ok(h.length === 2 && h.every(x => x.kembar), 'kuis: guru melihat kedua pengerjaan bertanda'); ok((await ambil('qz-1')).filter(x => x.name === 'Budi').every(x => !x.kembar), 'kuis: nama yang tidak bentrok tidak ditandai');
  const adu = await Promise.all(Array.from({ length: 6 }, (_, i) => mulai('Adu', K('adu' + i), { lanjut: 1 }))); ok(adu.filter(x => x.ok).length <= 3, 'kuis: mulai bersamaan dari banyak perangkat tetap dibatasi');
  db.prepare("DELETE FROM edu_attempts WHERE name IN ('Dewi', 'Adu')").run(); longgar(50 - (pakai() - awal)); }
{ const mt = { format: 'rutus-materi-submit', ref: 'unit-1', app: 'lesson-planner', materi: 'Ekosistem', nama: 'Rina', kelas: '7B', nilai: 75, benar: 3, soal: 4, uraian: ['1. Air penting'], refleksi: ['1. Suka - senang'] };
  r = await qpost(mt); j = await r.json(); ok(j.ok, 'kiriman materi diterima pengumpul cloud');
  r = await qpost(mt); j = await r.json(); ok(j.ok && j.duplicate, 'kiriman materi ganda diabaikan');
  r = await qpost({ ...mt, nama: '' }); j = await r.json(); ok(!j.ok, 'kiriman materi tanpa nama ditolak');
  { const mt2 = { ...mt, nama: 'Wulan', uraian: '1. Rantai makanan dimulai dari produsen\n2. (belum dijawab)', refleksi: '1. Apa yang kamu pelajari? - Ekosistem' };
    r = await qpost(mt2); j = await r.json(); ok(j.ok, 'materi: uraian dan refleksi berupa teks diterima');
    const row = db.prepare("SELECT result FROM edu_attempts WHERE kind = 'materi' AND name = 'Wulan'").get(); const x = JSON.parse(row.result);
    ok(x.pending === 2 && x.rows.length === 3 && x.rows[0].a.includes('produsen'), 'materi: jawaban uraian dan refleksi tersimpan untuk guru');
    db.prepare("DELETE FROM edu_attempts WHERE kind = 'materi' AND name = 'Wulan'").run(); db.prepare('UPDATE edu_usage SET submissions = submissions - 1 WHERE uid = ?').run(U1); }
  { db.prepare('UPDATE edu_usage SET submissions = submissions - 50 WHERE uid = ?').run(U1); const kc = 'm'.repeat(32), cekM = async x => (await qpost({ format: 'rutus-materi-check', ref: 'unit-1', app: 'lesson-planner', nama: 'Rina', kelas: '7B', ...x })).json();
    j = await cekM({}); ok(j.already && j.result.score === null, 'materi: halaman lama tetap diberi tahu bahwa nama sudah dipakai'); j = await cekM({ kunci: kc }); ok(!j.already && j.ada, 'materi: perangkat lain boleh melanjutkan setelah peringatan');
    r = await qpost({ ...mt, nilai: 100, uraian: ['1. Ubah jawaban'], kunci: kc }); j = await r.json(); ok(j.ok && j.kembar && !j.already, 'materi: kiriman kedua dari perangkat lain disimpan bertanda'); r = await qpost({ ...mt, nilai: 90, kunci: kc }); j = await r.json(); ok(j.already && j.result.score === null, 'materi: perangkat yang sama tidak bisa mengirim dua kali');
    r = await call(`/api/edu/collectors/${cid}/results?ref=unit-1`, { headers: auth(T1) }); j = await r.json(); ok(j.results.length === 2 && j.results.every(x => x.kembar), 'materi: rekap memberi tanda pada kedua kiriman');
    db.prepare("DELETE FROM edu_attempts WHERE kind = 'materi' AND name = 'Rina' AND token_hash IS NOT NULL").run(); db.prepare('UPDATE edu_usage SET submissions = submissions + 49 WHERE uid = ?').run(U1); }
  r = await call(`/api/edu/collectors/${cid}/results?ref=unit-1`, { headers: auth(T1) }); j = await r.json();
  ok(j.results.length === 1 && j.results[0].kind === 'materi' && j.results[0].result.score === 75 && j.results[0].result.pending === 1 && j.results[0].result.rows.length === 2, 'rekap materi terbaca dengan uraian dan refleksi');
  db.prepare('UPDATE edu_usage SET submissions = submissions - 1').run(); }
{ const isi = db.prepare("INSERT INTO edu_attempts (id, collector, kind, quiz_id, version, title, token_hash, name_key, name, cls, num, started_ms, expires_ms, status, result, created_at) VALUES (?, ?, 'worksheet', 'banyak', 1, 'Banyak', NULL, ?, ?, '7A', '', 0, 0, ?, ?, ?)");
  const besar = JSON.stringify({ score: 70, rows: [{ n: '1', q: 'q', a: 'J'.repeat(47000) }] }), N = 1203;
  db.exec('BEGIN'); for (let i = 0; i < N; i++) isi.run('bnyk-' + String(i).padStart(4, '0'), cid, 'murid ' + (i === 1 ? 1100 : i), 'Murid ' + i, i === 5 ? 'issued' : 'submitted', i < 200 ? besar : '{"score":' + (i % 100) + ',"rows":[]}', new Date(Date.UTC(2026, 0, 1) + Math.floor(i / 7) * 1000).toISOString()); db.exec('COMMIT');
  const jalan = async q => { const semua = [], ukuran = []; let dari = ''; for (let k = 0; k < 60; k++) { const t = await (await call(`/api/edu/collectors/${cid}/results?ref=banyak${q}${dari ? '&dari=' + encodeURIComponent(dari) : ''}`, { headers: auth(T1) })).text(), d = JSON.parse(t); semua.push(...d.results); ukuran.push(t.length); if (!d.lanjut) break; dari = d.lanjut; } return { semua, ukuran }; };
  let h = await jalan('');
  ok(h.semua.length === N - 1 && new Set(h.semua.map(x => x.id)).size === N - 1, 'hasil ribuan murid terkirim utuh tanpa dobel lewat beberapa bagian', JSON.stringify([h.semua.length, h.ukuran.length]));
  ok(h.ukuran.length > 3 && Math.max(...h.ukuran) < 4_500_000, 'setiap bagian hasil dibatasi ukurannya', Math.max(...h.ukuran));
  ok(h.semua.every((x, i, a) => !i || a[i - 1].created_at >= x.created_at), 'urutan tetap terbaru dahulu antarbagian');
  ok(h.semua.filter(x => x.kembar).map(x => x.id).sort().join() === 'bnyk-0001,bnyk-1100', 'nama kembar tetap ditandai walau berada di bagian yang berbeda');
  h = await jalan('&ringkas=1'); ok(h.semua.length === N - 1 && h.ukuran.length === 2 && h.semua.every(x => x.result.score != null && !x.result.rows) && h.semua.filter(x => x.kembar).length === 2, 'sinkron nilai hanya mengambil skor');
  h = await jalan('&semua=1'); ok(h.semua.length === N && h.semua.filter(x => x.status === 'issued').length === 1, 'pengerjaan yang belum dikumpulkan ikut bila diminta');
  r = await call(`/api/edu/collectors/${cid}/results?dari=${encodeURIComponent("x'|1")}`, { headers: auth(T1) }); ok(r.status === 200, 'penanda bagian yang aneh tidak menimbulkan galat');
  db.prepare("DELETE FROM edu_attempts WHERE quiz_id = 'banyak'").run(); }
r = await qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'Ani', student_class: '7A' }); const st2 = await r.json();
db.prepare("UPDATE edu_usage SET submissions = 3").run();
r = await qpost({ action: 'submit', quiz_id: 'qz-1', quiz_version: 1, attempt_id: st2.attempt_id, token: st2.token, answers: {} }); j = await r.json(); ok(j.ok && j.result, 'jawaban dari sesi sah tetap diterima walau kuota habis di tengah ujian');
r = await qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'Budi', student_class: '7A' }); j = await r.json(); ok(!j.ok && j.code === 'inactive' && /Kuota/.test(j.message), 'kuota bulanan habis menolak sesi baru');
{ const m = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 7), before = db.prepare('SELECT submissions FROM edu_usage WHERE uid = ? AND month = ?').get(U1, m).submissions;
  db.prepare('UPDATE edu_usage SET submissions = 0 WHERE uid = ? AND month = ?').run(U1, m);
  let spamOk = 0; for (let i = 0; i < 6; i++) { r = await qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'Spam' + i, student_class: 'X' }); j = await r.json(); if (j.ok) spamOk++; }
  r = await qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'Asli', student_class: '7C' }); j = await r.json();
  ok(spamOk === 6 && j.ok, 'banjir sesi mulai bernama acak tidak menghabiskan jatah murid asli');
  db.prepare("DELETE FROM edu_attempts WHERE name LIKE 'Spam%' OR name = 'Asli'").run();
  db.prepare('UPDATE edu_usage SET submissions = ? WHERE uid = ? AND month = ?').run(before, U1, m); }
r = await call(`/api/edu/collectors/${cid}/active`, { method: 'POST', headers: auth(T1, { 'Content-Type': 'application/json' }), body: '{"active":false}' });
r = await qpost({ action: 'start', quiz_id: 'qz-1', quiz_version: 1, student_name: 'Cici', student_class: '7A' }); j = await r.json(); ok(!j.ok && j.code === 'disabled', 'pengumpul dinonaktifkan guru');

const sc = E.scoreAnswers([{ id: 'm', type: 'matching', points: 2, key: ['x', 'y'] }, { id: 's', type: 'multiple_select', points: 1, key: ['A', 'C'] }], { m: ['x', 'z'], s: ['c', 'a'] });
ok(sc.score === 66.7 && sc.correct === 1 && sc.wrong === 1, 'penilaian menjodohkan dan PG kompleks sama dengan Apps Script');

db.prepare("INSERT OR REPLACE INTO edu_ent (uid, data, checked_at) VALUES (?, '{}', ?)").run(U1, Date.now());
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', undefined, { action: 'payment_confirm', args: { order_id: '33333333-3333-4333-8333-333333333333', expected_total: 690777 } });
ok(r.status === 200 && !db.prepare('SELECT 1 FROM edu_ent WHERE uid = ?').get(U1), 'konfirmasi admin langsung menyegarkan hak akses');
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', undefined, { action: 'grant', args: { email: 'a@x.id', plan: 'studio', days: 30, grant_key: 'grant-key-0000000001', note: 'x' } });
ok(r.status === 400, 'grant tanpa alasan ditolak validasi');
for (const [a, args] of [['revoke', { user_id: U1 }], ['suspend', { user_id: U1, reason: 'abc' }], ['revoke', { user_id: U1, school_id: U2, reason: 'alasan jelas' }], ['plan_update', { code: 'quiz', expected_price: 20000, monthly_price: 500, reason: 'alasan jelas' }], ['user_search', { q: 'a' }]]) {
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', undefined, { action: a, args }); ok(r.status === 400, 'validasi admin ' + a);
}
db.prepare("INSERT OR REPLACE INTO edu_ent (uid, data, checked_at) VALUES (?, '{}', ?)").run(U1, Date.now());
fetchUsers = [U1];
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', undefined, { action: 'suspend', args: { user_id: U1, reason: 'uji tangguh' } });
ok(r.status === 200 && !db.prepare('SELECT 1 FROM edu_ent WHERE uid = ?').get(U1), 'tangguhkan menyegarkan hak akses');
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', undefined, { action: 'user_detail', args: { user_id: U1 } }); j = await r.json();
ok(r.status === 200 && j.result.usage && typeof j.result.collectors === 'number', 'detail guru memuat pemakaian penyimpanan');
{
  const lama = globalThis.fetch, urut = []; let masuk = 200, basis = 200, admin = false; const S = 'a'.repeat(64);
  env.ADMIN_EMAILS = 'bos@x.id'; let email = 'curang@x.id';
  globalThis.fetch = async (u, init = {}) => {
    if (String(u) === URLDB + '/auth/v1/admin/users/' + U1) { const d = JSON.parse(init.body).ban_duration; urut.push('masuk:' + d); return new Response('{}', { status: masuk }); }
    if (String(u) === URLDB + '/rest/v1/rpc/server_edu_aturan') {
      const b = JSON.parse(init.body); urut.push(b.p_action);
      if (b.p_action === 'pemilik') return Response.json({ user_id: U1, email, admin });
      if (b.p_action === 'blokir_daftar') return Response.json({ rows: [{ sidik: S }] });
      return basis === 200 ? Response.json({ ok: true, users: [U1] }) : new Response('{"message":"gagal"}', { status: basis });
    }
    return lama(u, init);
  };
  const at = (action, args = {}) => E.handleEduAdmin(env, 'admin@x.id', 'POST', 'aturan', { action, args });
  const simpan = () => db.prepare("INSERT OR REPLACE INTO edu_ent (uid, data, checked_at) VALUES (?, '{}', ?)").run(U1, Date.now()), ada = () => !!db.prepare('SELECT 1 FROM edu_ent WHERE uid = ?').get(U1);
  ok((await at('blokir', { user_id: U1 })).status === 400 && !urut.length, 'blokir tanpa alasan ditolak');
  ok((await at('blokir', { reason: 'akun ganda' })).status === 400, 'blokir tanpa akun ditolak');
  simpan(); r = await at('blokir', { order_id: '33333333-3333-4333-8333-333333333333', reason: 'akun ganda' });
  ok(r.status === 200 && urut.join() === 'pemilik,masuk:876000h,blokir' && !ada(), 'blokir mengunci halaman masuk, mencatat, dan menyegarkan hak akses');
  urut.length = 0; masuk = 500; r = await at('blokir', { user_id: U1, reason: 'akun ganda' });
  ok(r.status === 502 && !urut.includes('blokir'), 'blokir: layanan masuk gagal, tidak ada yang dicatat setengah');
  urut.length = 0; masuk = 200; basis = 400; r = await at('blokir', { user_id: U1, reason: 'akun ganda' });
  ok(r.status === 400 && urut.at(-1) === 'masuk:none', 'blokir: pencatatan gagal, kunci masuk dilepas lagi');
  basis = 200; urut.length = 0; email = 'Bos@x.id';
  ok((await at('blokir', { user_id: U1, reason: 'akun ganda' })).status === 400 && urut.join() === 'pemilik', 'email admin tidak bisa diblokir');
  email = 'curang@x.id'; admin = true;
  ok((await at('blokir', { user_id: U1, reason: 'akun ganda' })).status === 400, 'admin SADIRA tidak bisa diblokir');
  admin = false; urut.length = 0; r = await at('buka_blokir', { sidik: S, reason: 'sudah dicek' });
  ok(r.status === 200 && urut.join() === 'pemilik,masuk:none,buka_blokir', 'buka blokir membuka halaman masuk');
  ok((await at('buka_blokir', { sidik: 'x', reason: 'sudah dicek' })).status === 400, 'buka blokir memvalidasi data');
  urut.length = 0; r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', undefined, { action: 'unsuspend', args: { user_id: U1, reason: 'uji buka' } });
  ok(r.status === 200 && urut.join() === 'masuk:none', 'buka tangguhan juga membuka halaman masuk');
  ok((await at('diskon_tahun', { bulan: 9, sekali: 1, reason: 'uji diskon' })).status === 400 && (await at('diskon_tahun', { bulan: 1, sekali: 1, reason: 'uji diskon' })).status === 200, 'potongan tahunan divalidasi');
  ok((await (await at('blokir_daftar')).json()).result.rows.length === 1, 'daftar email diblokir');
  delete env.ADMIN_EMAILS; globalThis.fetch = lama;
}
{ const lama = globalThis.fetch; let antre = 200;
  globalThis.fetch = async (u, init) => { const b = JSON.parse(init.body);
    if (b.p_action === 'pending') return antre === 200 ? Response.json({ users: [{ user_id: U1 }, { user_id: U2 }] }) : Response.json({ message: 'gagal' }, { status: 500 });
    return Response.json({ payments_waiting: 1, payments_open: 3 }); };
  db.exec(fs.readFileSync(MIG + '/0006_kontak.sql', 'utf8').match(/CREATE TABLE[^;]+;/)[0]);
  const isi = db.prepare("INSERT INTO contact_messages (id, name, email, service, message, state) VALUES (?, 'Uji', 'uji@uji.invalid', 'lainnya', ?, ?)");
  isi.run('lap-1', '[Laporan konten] /s/abc', 'baru'); isi.run('lap-2', '[Laporan konten] /s/def', 'dibaca'); isi.run('lap-3', 'Pertanyaan biasa', 'baru');
  const ring = async () => (await E.handleEduAdmin(env, 'admin@x.id', 'GET', 'summary', null)).json();
  let x = await ring(); ok(x.payments_waiting === 1 && x.signups_waiting === 2 && x.reports_new === 1, 'ringkasan admin: pembayaran, pendaftar, dan laporan yang belum dibaca');
  antre = 500; x = await ring(); ok(x.payments_waiting === 1 && x.signups_waiting === 0, 'ringkasan admin: tetap tampil bila antrean pendaftar gagal dimuat');
  db.prepare("DELETE FROM contact_messages WHERE id LIKE 'lap-%'").run(); globalThis.fetch = lama; }
fetchUsers = null;
ents[U2] = { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0, suspended: true };
await call('/api/edu/me?fresh=1', { headers: auth(T2) });
r = await call('/api/edu/export', { headers: auth(T2) }); j = await r.json(); ok(r.status === 402 && /ditangguhkan/.test(j.detail), 'akun tertangguh tidak bisa ekspor');
ents[U2] = { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0, delete_at: new Date(Date.now() + 20 * 864e5).toISOString() };
await call('/api/edu/me?fresh=1', { headers: auth(T2) });
r = await call('/api/edu/export', { headers: auth(T2) }); ok(r.status === 200, 'ekspor tetap bisa sebelum penghapusan');

R2.set('edu/' + 'a'.repeat(24) + '.png', { v: png, o: { httpMetadata: { contentType: 'image/png' } }, at: Date.now() - 3 * 864e5 });
R2.set('edu/' + 'b'.repeat(24) + '.png', { v: png, o: { httpMetadata: { contentType: 'image/png' } }, at: Date.now() });
db.prepare("INSERT INTO edu_files (key, uid, name, type, bytes, created_at) VALUES (?, ?, 'hilang.png', 'image/png', 10, '2026-01-01T00:00:00Z')").run('c'.repeat(24) + '.png', U2);
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'reconcile', { apply: false }); j = await r.json();
ok(j.orphans.length === 2 && j.missing.includes('c'.repeat(24) + '.png') && j.deleted === 0 && R2.has('edu/' + 'a'.repeat(24) + '.png'), 'rekonsiliasi R2: periksa tanpa hapus');
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'reconcile', { apply: true }); j = await r.json();
ok(j.deleted === 1 && !R2.has('edu/' + 'a'.repeat(24) + '.png') && R2.has('edu/' + 'b'.repeat(24) + '.png'), 'hapus objek yatim hanya yang berumur > 24 jam');
{ const flat = [...R2.keys()].filter(k => !k.slice(4).includes('/')); ok(flat.filter(k => db.prepare('SELECT 1 FROM edu_files WHERE key = ?').get(k.slice(4))).length === flat.length - 1 && [...R2.keys()].some(k => k.startsWith('edu/docs/')), 'objek bercatatan dan isi cadangan tidak tersentuh'); }
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'cost_config', { usd_idr: -1 }); ok(r.status === 400, 'asumsi tarif divalidasi');
r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'cost_config', { usd_idr: 16000, db_usd: 0 }); ok(r.status === 200, 'asumsi tarif disimpan');
r = await E.handleEduAdmin(env, 'admin@x.id', 'GET', 'costs', null); j = await r.json();
ok(j.ready && j.cfg.usd_idr === 16000 && j.estimate.fixed_usd === 5 && j.estimate.total_idr === 80000 && j.now.files >= 1 && Array.isArray(j.top), 'laporan biaya memakai pemakaian nyata dan asumsi');
ended = [U1];
await E.eduCleanup(env);
ok(db.prepare('SELECT COUNT(*) AS n FROM edu_metrics').get().n === 1, 'cron menyimpan metrik harian');
ok(!db.prepare('SELECT 1 FROM edu_docs WHERE uid = ?').get(U1) && !db.prepare('SELECT 1 FROM edu_collectors WHERE uid = ?').get(U1), 'pembersihan data akun berakhir 120 hari');
db.prepare("INSERT INTO edu_attempts (id, collector, kind, quiz_id, version, name_key, name, started_ms, expires_ms, status, created_at) VALUES ('old', 'c', 'quiz', 'q', 1, 'k', 'n', 0, 0, 'submitted', '2020-01-01T00:00:00Z')").run();
await E.eduCleanup(env);
ok(!db.prepare("SELECT 1 FROM edu_attempts WHERE id = 'old'").get(), 'retensi jawaban 180 hari');

{
  const cache = new Map();
  const prevCaches = globalThis.caches;
  globalThis.caches = { default: { async match(k) { const r = cache.get(k.url); return r ? r.clone() : undefined; }, async put(k, r) { cache.set(k.url, r.clone()); }, async delete(k) { return cache.delete(k.url); } } };
  const bot = (body, h = {}) => call('/api/public/bot', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8787', ...h }, body: JSON.stringify(body) });
  let r = await bot({ q: 'halo' });
  ok(r.status === 503 && (await r.json()).error === 'off', 'bot: tanpa binding AI → 503 off');
  let runs = 0, lastIn = null;
  env.AI = { async run(m, i) { runs++; lastIn = i; return { response: '**Halo**, buka /akun/ untuk paket.' }; } };
  r = await bot({ q: 'halo' }, { Origin: 'https://jahat.example' });
  ok(r.status === 403, 'bot: origin lain ditolak');
  r = await bot({ q: 'x' });
  ok(r.status === 400, 'bot: pertanyaan terlalu pendek ditolak');
  r = await bot({ q: 'Apa itu Quiz Studio?' }); let j = await r.json();
  ok(r.status === 200 && j.a === 'Halo, buka /akun/ untuk paket.' && runs === 1, 'bot: jawaban AI dirapikan tanpa markdown');
  ok(lastIn.max_tokens <= 320 && lastIn.messages[0].content.includes('PRO Studio: Rp39.000/bulan') && lastIn.messages[0].content.includes('Rp50.000/sesi'), 'bot: harga diambil dari katalog cache');
  ok(!lastIn.messages[0].content.toLowerCase().includes('supabase'), 'bot: prompt tanpa nama vendor database');
  await new Promise(res => setTimeout(res, 0));
  r = await bot({ q: '  apa itu quiz studio  ' }); j = await r.json();
  ok(r.status === 200 && j.c === 1 && runs === 1, 'bot: pertanyaan sama dari cache, AI tidak dipanggil');
  r = await bot({ q: 'Lalu bagaimana?', h: [{ r: 'u', t: 'Apa itu Quiz Studio?' }, { r: 'a', t: 'Kuis.' }, { r: 'x', t: '' }] });
  ok(r.status === 200 && runs === 2 && lastIn.messages.length === 3 && lastIn.messages.slice(1).every(x => x.role === 'user'), 'bot: riwayat dipotong, jawaban asisten kiriman peramban diabaikan');
  env.BOT_DAILY = '2';
  r = await bot({ q: 'Pertanyaan ketiga hari ini' }); j = await r.json();
  ok(r.status === 429 && j.error === 'quota' && runs === 2, 'bot: batas harian menghentikan panggilan AI');
  db.prepare("INSERT INTO edu_kv (k, v, updated_at) VALUES ('bot:2020-01-01', '5', '2020-01-01T00:00:00Z')").run();
  await E.eduCleanup(env);
  ok(!db.prepare("SELECT 1 FROM edu_kv WHERE k = 'bot:2020-01-01'").get(), 'bot: penghitung harian lama dibersihkan');
  env.BOT_DAILY = '400'; const ip = x => ({ 'CF-Connecting-IP': x }); let jawab = 0;
  for (let i = 0; i < 61; i++) jawab += (await bot({ q: 'Soal nomor ' + i }, ip('10.1.1.1'))).status === 200 ? 1 : 0;
  ok(jawab === 60, 'bot: satu alamat paling banyak 60 pertanyaan per hari', jawab); ok((await bot({ q: 'Pertanyaan guru lain' }, ip('10.1.1.2'))).status === 200, 'bot: alamat lain tetap dijawab');
  { let n = 0; for (let i = 0; i < 61; i++) n += (await bot({ q: 'Soal enam ' + i }, ip('2001:db8:1:2:' + i + '::1'))).status === 200 ? 1 : 0; ok(n === 60, 'bot: satu jaringan IPv6 dihitung satu alamat'); }
  ok(!db.prepare("SELECT k FROM edu_kv WHERE k LIKE 'jatah:%'").all().some(x => /10\.1\.1|2001/.test(x.k)), 'jatah harian tidak menyimpan alamat jaringan');
  db.prepare("UPDATE edu_kv SET updated_at = '2020-01-01T00:00:00Z' WHERE k LIKE 'jatah:%'").run(); await E.eduCleanup(env); ok(!db.prepare("SELECT 1 FROM edu_kv WHERE k LIKE 'jatah:%'").get(), 'jatah harian lama dibersihkan');
  delete env.AI; delete env.BOT_DAILY; globalThis.caches = prevCaches;
}

{
  const U3 = '00000000-0000-0000-0000-0000000000c3', T3 = jwt(U3);
  ents[U3] = { status: 'active', plan: 'trial', plan_name: 'PRO Gratis', trial: true, trial_students: 60, features: ['assessment-studio', 'hadir', 'learning-media-studio', 'lesson-planner', 'quiz-studio', 'studio', 'worksheet-studio'], docs_limit: 2, storage_mb: 20, submissions_month: 2 };
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async (u, init = {}) => String(u) === URLDB + '/auth/v1/user' && (init.headers.Authorization || '').slice(7) === T3 ? Response.json({ id: U3, email: 'c@x.id' }) : prevFetch(u, init);
  r = await call('/api/edu/me?fresh=1', { headers: auth(T3) }); j = await r.json();
  ok(j.entitlement.trial && j.usage.submissions_total === 0, 'PRO Gratis: hak akses dan pemakaian akun');
  r = await call('/api/edu/collectors', { method: 'POST', headers: auth(T3, { 'Content-Type': 'application/json' }), body: JSON.stringify({ label: 'Gratis' }) }); j = await r.json();
  ok(r.status === 200 && j.id, 'PRO Gratis: boleh membuat pengumpul');
  const gid = j.id, gpost = (b) => call('/api/edu/q/' + gid, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Origin: 'https://blog.example' }, body: JSON.stringify(b) });
  const wsg = (n) => ({ ...ws, attempt: 'g-' + n, student: { name: 'Murid ' + n, class: '7B' } });
  r = await gpost(wsg(1)); j = await r.json(); ok(j.ok, 'PRO Gratis: kiriman 1 diterima');
  r = await gpost(wsg(2)); j = await r.json(); ok(j.ok, 'PRO Gratis: kiriman 2 diterima');
  r = await gpost(wsg(3)); j = await r.json(); ok(j.ok, 'PRO Gratis: toleransi 10% lembar kerja');
  r = await gpost(wsg(4)); j = await r.json(); ok(!j.ok && /PRO Gratis guru bulan ini/.test(j.message), 'PRO Gratis: jatah kiriman bulanan habis');
  await call('/api/edu/collectors/' + gid, { method: 'DELETE', headers: auth(T3) });
  r = await call('/api/edu/me', { headers: auth(T3) }); j = await r.json();
  ok(j.usage.submissions_month === 3 && j.usage.submissions_total === 3, 'PRO Gratis: hapus pengumpul tidak mengembalikan jatah bulan ini');
  db.prepare("DELETE FROM edu_usage WHERE uid = ? AND month <> 'all'").run(U3);
  r = await call('/api/edu/collectors', { method: 'POST', headers: auth(T3, { 'Content-Type': 'application/json' }), body: JSON.stringify({ label: 'Bulan baru' }) }); j = await r.json();
  const gid2 = j.id;
  r = await call('/api/edu/q/' + gid2, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Origin: 'https://blog.example' }, body: JSON.stringify(wsg(5)) }); j = await r.json();
  ok(j.ok, 'PRO Gratis: jatah kiriman diisi ulang bulan berikutnya');
  { const tk2 = db.prepare('SELECT id FROM edu_collectors WHERE id = ?').get(gid2) && (await (await call('/api/edu/collectors/' + gid2 + '/token', { method: 'POST', headers: auth(T3) })).json()).admin_token;
    const qp = (b) => call('/api/edu/q/' + gid2, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) });
    r = await qp({ action: 'registerQuiz', admin_token: tk2, config: { ...cfg, quiz_id: 'qz-g' } }); j = await r.json(); ok(j.ok, 'PRO Gratis: kuis terdaftar');
    r = await qp({ action: 'start', quiz_id: 'qz-g', quiz_version: 1, student_name: 'Andi', student_class: '7B' }); const s1 = await r.json(); ok(s1.ok, 'PRO Gratis: murid pertama boleh mulai kuis');
    r = await qp({ action: 'start', quiz_id: 'qz-g', quiz_version: 1, student_name: 'Beni', student_class: '7B' }); j = await r.json(); ok(!j.ok && j.code === 'inactive', 'PRO Gratis: murid yang sedang mengerjakan ikut dihitung, mulai serentak tidak melewati kuota');
    r = await qp({ action: 'submit', quiz_id: 'qz-g', quiz_version: 1, attempt_id: s1.attempt_id, token: s1.token, answers: { a: ['B'] } }); j = await r.json(); ok(j.ok, 'PRO Gratis: murid yang sudah mulai tetap bisa mengirim');
    r = await qp({ format: 'rutus-worksheet-check', worksheet: { id: 'ws-x' }, student: { name: 'Cici', class: '7B' } }); j = await r.json(); ok(!j.ok && j.code === 'inactive', 'PRO Gratis: lembar kerja menolak di awal bila kuota habis');
    r = await qp({ format: 'rutus-materi-check', ref: 'm-x', nama: 'Cici', kelas: '7B' }); j = await r.json(); ok(!j.ok && j.code === 'inactive', 'PRO Gratis: materi menolak di awal bila kuota habis'); }
  for (let i = 0; i < 2; i++) await call('/api/edu/docs/lesson-planner/s' + i, { method: 'PUT', headers: auth(T3, { 'Content-Type': 'application/octet-stream', 'X-Title': 'x', 'X-Base-Version': '0' }), body: gz({ i }) });
  {
    const kirim = (slot, i, base = '0') => call('/api/edu/docs/lesson-planner/' + slot, { method: 'PUT', headers: auth(T3, { 'Content-Type': 'application/octet-stream', 'X-Title': 'x', 'X-Base-Version': base }), body: gz({ i }) });
    db.prepare("DELETE FROM edu_docs WHERE uid = ? AND slot = 's1'").run(U3);
    let st = (await Promise.all(Array.from({ length: 8 }, (_, i) => kirim('p' + i, i)))).map(x => x.status);
    ok(st.filter(x => x === 200).length === 1 && db.prepare('SELECT COUNT(*) AS n FROM edu_docs WHERE uid = ?').get(U3).n === 2, 'simpan bersamaan tidak melewati batas jumlah cadangan');
    st = (await Promise.all([kirim('s0', 'A', '1'), kirim('s0', 'B', '1'), kirim('s0', 'C', '1')])).map(x => x.status).sort();
    ok(st.join() === '200,409,409' && db.prepare("SELECT version FROM edu_docs WHERE uid = ? AND slot = 's0'").get(U3).version === 2, 'dua perangkat menyimpan bersamaan: satu berhasil, yang lain diberi tahu');
    const put = env.MEDIA.put, err = console.error; env.MEDIA.put = async () => { throw new Error('R2 mati'); }; console.error = () => {};
    r = await kirim('s0', 'D', '2'); env.MEDIA.put = put; console.error = err;
    ok(r.status === 500 && db.prepare("SELECT version FROM edu_docs WHERE uid = ? AND slot = 's0'").get(U3).version === 2 && (await kirim('s0', 'E', '2')).status === 200, 'penyimpanan berkas gagal: versi tidak naik dan simpan ulang berhasil');
  }
  r = await call('/api/edu/docs/lesson-planner/s9', { method: 'PUT', headers: auth(T3, { 'Content-Type': 'application/octet-stream', 'X-Title': 'x', 'X-Base-Version': '0' }), body: gz({ i: 9 }) }); j = await r.json();
  ok(r.status === 409 && /Batas 2 cadangan/.test(j.detail) && /Beli paket berbayar/.test(j.detail), 'PRO Gratis: batas 2 cadangan menawarkan paket berbayar');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'trial', { action: 'restore', args: { user_id: U3, amount: 2 } }); ok(r.status === 400, 'PRO Gratis admin: pemulihan wajib alasan');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'trial', { action: 'restore_submissions', args: { user_id: U3, amount: 2, reason: 'kiriman uji coba guru' } }); ok(r.status === 400, 'PRO Gratis admin: kiriman bulanan tidak dipulihkan manual');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'trial', { action: 'reject', args: { user_id: U3 } }); ok(r.status === 400, 'PRO Gratis admin: penolakan wajib alasan');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'users', { action: 'list', args: { state: 'semua' } }); ok(r.status === 400, 'Daftar pengguna admin: filter status divalidasi');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'users', { action: 'list', args: { page: -1 } }); ok(r.status === 400, 'Daftar pengguna admin: halaman divalidasi');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'users', { action: 'hapus', args: {} }); ok(r.status === 400, 'Daftar pengguna admin: aksi tidak dikenal ditolak');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'trial', { action: 'approve', args: { user_id: 'bukan-uuid' } }); ok(r.status === 400, 'PRO Gratis admin: persetujuan memvalidasi akun');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'trial', { action: 'cfg_set', args: { key: 'catalog', value: 1, reason: 'kunci liar uji' } }); ok(r.status === 400, 'PRO Gratis admin: kunci pengaturan divalidasi');
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'trial', { action: 'cfg_set', args: { key: 'trial_students', value: -5, reason: 'nilai negatif uji' } }); ok(r.status === 400, 'PRO Gratis admin: nilai negatif ditolak');
  globalThis.fetch = prevFetch;
}

{
  const U4 = '44444444-4444-4444-8444-444444444444', T4 = jwt(U4), prevFetch = globalThis.fetch, now = new Date().toISOString();
  let gone = false, del = [], fail500 = false;
  globalThis.fetch = async (u, init = {}) => {
    u = String(u);
    if (u === URLDB + '/auth/v1/user' && (init.headers.Authorization || '').slice(7) === T4) return gone ? new Response('{}', { status: 401 }) : Response.json({ id: U4, email: 'd@x.id' });
    if (u === URLDB + '/auth/v1/admin/users/' + U4) { del.push(init); if (fail500) return new Response('{}', { status: 500 }); gone = true; return Response.json({}); }
    return prevFetch(u, init);
  };
  db.prepare('INSERT INTO edu_docs (uid, app, slot, title, body, bytes, version, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').run(U4, 'lesson-planner', 'a', 'x', new Uint8Array([1]), 1, now);
  db.prepare('INSERT INTO edu_files (key, uid, name, type, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(U4 + '/f1.webp', U4, 'f', 'image/webp', 1, now);
  db.prepare('INSERT INTO edu_collectors (id, uid, label, admin_hash, active, created_at) VALUES (?, ?, ?, ?, 1, ?)').run('c4c4c4c4c4c4', U4, 'x', 'h', now);
  R2.set('edu/' + U4 + '/f1.webp', { v: 'x', o: {}, at: Date.now() });
  R2.set('edu/docs/' + U4 + '/lesson-planner/a.gz', { v: 'x', o: {}, at: Date.now() });
  const delReq = (body) => call('/api/edu/account', { method: 'DELETE', headers: auth(T4, { 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
  r = await delReq({}); ok(r.status === 400 && !del.length, 'Hapus akun: tanpa konfirmasi HAPUS ditolak');
  r = await call('/api/edu/account', { method: 'DELETE', headers: auth(T4, { 'Content-Type': 'application/json', Origin: 'https://jahat.example' }), body: JSON.stringify({ confirm: 'HAPUS' }) }); ok(r.status === 403 && !del.length, 'Hapus akun: origin asing ditolak');
  r = await call('/api/edu/account', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: 'HAPUS' }) }); ok(r.status === 401, 'Hapus akun: tanpa token ditolak');
  for (let i = 0; i < 1203; i++) { const k = U4 + '/b' + i + '.webp'; db.prepare('INSERT INTO edu_files (key, uid, name, type, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(k, U4, 'b', 'image/webp', 1, now); R2.set('edu/' + k, { v: 'x', o: {}, at: Date.now() }); }
  const r2del = MEDIA.delete; MEDIA.delete = async () => { throw new Error('r2 down'); };
  r = await delReq({ confirm: 'HAPUS' }); j = await r.json();
  ok(r.status === 502 && !j.ok && /belum tuntas/.test(j.detail) && !del.length && db.prepare('SELECT COUNT(*) n FROM edu_docs WHERE uid = ?').get(U4).n === 1, 'Hapus akun: pembersihan data gagal, tidak ok dan akun tidak dihapus');
  MEDIA.delete = r2del;
  const purged = new Set(), prevC = globalThis.caches;
  globalThis.caches = { default: { async match() { return undefined; }, async put() {}, async delete(k) { purged.add(k.url); return true; } } };
  fail500 = true; r = await delReq({ confirm: 'HAPUS' }); j = await r.json();
  globalThis.caches = prevC;
  ok(['http://localhost:8787', 'https://app.edu.rutusdev.com'].every(o => purged.has(o + '/media/edu/' + U4 + '/f1.webp') && purged.has(o + '/media/edu/' + U4 + '/b1202.webp')) && [...purged].filter(u => u.includes('/media/edu/')).length === 2 * 1204, 'Hapus akun: cache semua berkas dibuang di host web dan app (lebih dari 200 berkas)');
  ok(r.status === 502 && !j.ok && del.length === 1 && db.prepare('SELECT COUNT(*) n FROM edu_files WHERE uid = ?').get(U4).n === 0 && ![...R2.keys()].some(k => k.startsWith('edu/' + U4)), 'Hapus akun: data terhapus lebih dulu, layanan akun gagal tetap 502');
  fail500 = false; r = await delReq({ confirm: 'HAPUS' }); j = await r.json();
  const h = del[del.length - 1];
  ok(r.status === 200 && j.ok && h.method === 'DELETE' && h.headers.apikey && !h.headers.Authorization, 'Hapus akun: akun dihapus lewat layanan akun dengan kunci server');
  const left = ['edu_docs', 'edu_files', 'edu_collectors'].reduce((a, t) => a + db.prepare(`SELECT COUNT(*) n FROM ${t} WHERE uid = ?`).get(U4).n, 0);
  ok(left === 0 && ![...R2.keys()].some(k => k.startsWith('edu/' + U4) || k.startsWith('edu/docs/' + U4)), 'Hapus akun: pemanggilan ulang berhasil, tidak ada sisa D1/R2 (lebih dari 1000 berkas)');
  r = await call('/api/edu/me', { headers: auth(T4) }); ok(r.status === 401, 'Hapus akun: sesi lama tidak lagi diterima');
  globalThis.fetch = prevFetch;
}

{
  const pid = 'p'.repeat(12);
  R2.set('edu/pages/' + pid + '.html', { v: '<!doctype html><p>lama</p>', o: { httpMetadata: { contentType: 'text/html' } }, at: Date.now() - 5 * 864e5 });
  r = await E.handleEduAdmin(env, 'admin@x.id', 'POST', 'reconcile', { apply: true }); j = await r.json();
  ok(R2.has('edu/pages/' + pid + '.html') && !j.orphans.some(x => x.includes('pages/')), 'rekonsiliasi tidak menghapus halaman murid /s/');
  R2.delete('edu/pages/' + pid + '.html');
  const missHits = new Map();
  env.RATE_LIMITER_MISS = { async limit({ key }) { const n = (missHits.get(key) || 0) + 1; missHits.set(key, n); return { success: n <= 5 }; } };
  const bad = (ip) => call('/api/edu/q/' + 'z'.repeat(18) + Math.random().toString(36).slice(2, 8).padEnd(6, '0'), { method: 'POST', headers: { 'Content-Type': 'text/plain', 'CF-Connecting-IP': ip }, body: JSON.stringify({ action: 'ping' }) });
  for (let i = 0; i < 6; i++) await bad('203.0.113.7');
  r = await call('/api/edu/q/' + cid, { headers: { 'CF-Connecting-IP': '203.0.113.7' } }); j = await r.json();
  ok(!j.ok && j.code === 'busy', 'IP yang menebak banyak alamat pengumpul diblokir sementara');
  r = await call('/api/edu/q/' + cid, { headers: { 'CF-Connecting-IP': '203.0.113.8' } }); j = await r.json();
  ok(j.code !== 'busy', 'IP lain tidak ikut terblokir');
  r = await call('/s/' + 'q'.repeat(12), { headers: { 'CF-Connecting-IP': '203.0.113.7' } });
  ok(r.status === 404, 'halaman murid tidak dibuka untuk IP yang diblokir');
  delete env.RATE_LIMITER_MISS;
}
{
  r = await E.handleEduAdmin(env, 'admin@x.id', 'GET', 'health', null); j = await r.json();
  ok(r.status === 200 && ['ok', 'warn', 'crit'].includes(j.level) && j.d1.attempts >= 0 && j.d1.limit_bytes === 500 * 1024 ** 2 && j.cloudflare.configured === false && Array.isArray(j.alerts), 'panel kesehatan server membaca D1 dan menandai analitik Cloudflare belum aktif');
}
{
  const prevFetch = globalThis.fetch;
  Object.assign(env, { CF_ACCOUNT_ID: 'acc1', CF_ANALYTICS_TOKEN: 'tok-uji', D1_DATABASE_ID: 'db-1', R2_BUCKET: 'ember' });
  let cfAuth = '';
  globalThis.fetch = async (u, init = {}) => {
    const url = String(u);
    if (url.includes('/rpc/server_edu_report')) return new Response(JSON.stringify({ db_bytes: 2e9, connections: 92, max_connections: 100, longest_query_s: 2, cache_hit: 0.999, users_total: 1000, signups_24h: 5, tables: [{ name: 'public.grades', bytes: 1e8, rows: 5000 }] }), { status: 200 });
    if (url.startsWith('https://api.cloudflare.com/')) {
      cfAuth = new Headers(init.headers).get('Authorization') || '';
      const q = JSON.parse(init.body).query, acc = {};
      if (q.includes('workersInvocationsAdaptive')) acc.workersInvocationsAdaptive = [{ sum: { requests: 20000, errors: 1200, subrequests: 50 }, quantiles: { cpuTimeP50: 900, cpuTimeP99: 7000 }, dimensions: { scriptName: 'rutusdev' } }];
      if (q.includes('d1AnalyticsAdaptiveGroups')) acc.d1AnalyticsAdaptiveGroups = [{ sum: { readQueries: 500, writeQueries: 100, rowsRead: 9000, rowsWritten: 300 }, dimensions: { databaseId: 'db-1' } }, { sum: { readQueries: 7, writeQueries: 7, rowsRead: 7, rowsWritten: 7 }, dimensions: { databaseId: 'lain' } }];
      if (q.includes('d1StorageAdaptiveGroups')) acc.d1StorageAdaptiveGroups = [{ max: { databaseSizeBytes: 9.3 * 1024 ** 3 }, dimensions: { databaseId: 'db-1' } }];
      if (q.includes('r2StorageAdaptiveGroups')) return new Response(JSON.stringify({ errors: [{ message: 'unknown field' }] }), { status: 200 });
      return new Response(JSON.stringify({ data: { viewer: { accounts: [acc] } } }), { status: 200 });
    }
    return prevFetch(u, init);
  };
  r = await E.handleEduAdmin(env, 'admin@x.id', 'GET', 'health', null); j = await r.json();
  ok(j.level === 'crit' && j.cloudflare.d1.read_queries === 500 && j.cloudflare.workers.requests === 20000 && cfAuth === 'Bearer tok-uji'
    && j.alerts.some(a => a.area === 'D1' && a.level === 'crit') && j.alerts.some(a => a.area === 'Worker') && j.alerts.some(a => a.area === 'Database cloud' && /92 dari 100/.test(a.text))
    && j.cloudflare.errors.some(x => x.startsWith('R2')) && j.database.tables.length === 1, 'panel kesehatan memadukan Cloudflare dan database cloud, kegagalan satu sumber tidak menjatuhkan yang lain');
  db.exec(fs.readFileSync(`${MIG}/0033_admin_notif.sql`, 'utf8'));
  const N = await import(BUILD + '/worker/notif.js');
  await N.notifyHealth(env, j.level, 'uji peringatan'); await N.notifyHealth(env, j.level, 'uji peringatan');
  await N.notifyHealth(env, 'ok', 'tidak dikirim');
  ok(db.prepare("SELECT COUNT(*) AS n FROM admin_notif WHERE kind = 'health'").get().n === 1, 'peringatan kesehatan masuk lonceng admin sekali per hari');
  globalThis.fetch = prevFetch;
  for (const k of ['CF_ACCOUNT_ID', 'CF_ANALYTICS_TOKEN', 'D1_DATABASE_ID', 'R2_BUCKET']) delete env[k];
}
console.log(fail ? `\n${fail} GAGAL` : '\nEDU: SEMUA LULUS'); process.exit(fail ? 1 : 0);
