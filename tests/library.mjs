import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import zlib from 'zlib';
import { fileURLToPath } from 'node:url';
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0025_edu_pro_cloud', '0028_edu_biaya', '0029_edu_biaya_jawaban', '0040_community_library']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`, 'utf8'));
const conv = (a) => a.map(x => x instanceof ArrayBuffer ? new Uint8Array(x) : x);
const stmt = (sql, args = []) => ({ sql, args,
  bind(...a) { return stmt(sql, a); },
  async all() { return { results: db.prepare(sql).all(...conv(args)), meta: {} }; },
  async first() { return db.prepare(sql).get(...conv(args)) ?? null; },
  async run() { const r = db.prepare(sql).run(...conv(args)); return { meta: { changes: Number(r.changes) } }; } });
const DB = { prepare: (s) => stmt(s), async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => /^\s*select/i.test(s.sql) ? { results: db.prepare(s.sql).all(...conv(s.args)) } : (db.prepare(s.sql).run(...conv(s.args)), { results: [] })); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const R2 = new Map();
const MEDIA = { async put(k, v) { R2.set(k, v instanceof ArrayBuffer ? v : v.buffer); }, async get(k) { const v = R2.get(k); return v ? { arrayBuffer: async () => v.slice(0) } : null; }, async delete(k) { for (const x of [].concat(k)) R2.delete(x); } };
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co';
const env = { DB, MEDIA, ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'http://localhost:8787', SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const ctx = { waitUntil: (p) => p };
globalThis.caches = { default: { match: async () => undefined, put: async () => undefined, delete: async () => false } };
const BUILD = process.env.SMOKE_BUILD;
const { default: w } = await import(BUILD + '/worker/index.js');
const L = await import(BUILD + '/worker/library.js');

const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222', U3 = '33333333-3333-4333-8333-333333333333';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (sub) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1', email: sub.slice(0, 4) + '@x.id' }) + '.c2lnbmF0dXJl';
const T = { [U1]: jwt(U1), [U2]: jwt(U2), [U3]: jwt(U3) };
const NONE = { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 };
const PRO = { status: 'active', plan: 'guru', features: ['quiz-studio', 'worksheet-studio', 'learning-media-studio', 'lesson-planner', 'assessment-studio', 'studio'], docs_limit: 20, storage_mb: 1024, submissions_month: 1200 };
const ents = { [U1]: PRO, [U2]: { ...PRO, trial: true, plan: 'trial' }, [U3]: NONE };
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (u === URLDB + '/auth/v1/user') { const t = (init.headers.Authorization || '').slice(7); const id = Object.keys(T).find(k => T[k] === t); return id ? Response.json({ id, email: id.slice(0, 4) + '@x.id' }) : new Response('{}', { status: 401 }); }
  if (u === URLDB + '/rest/v1/rpc/server_edu') { const b = JSON.parse(init.body); if (b.p_action === 'entitlement') return Response.json(ents[b.p_args.user_id]); return Response.json({ ok: true }); }
  if (u.startsWith(URLDB + '/auth/v1/admin/users/')) return new Response('{}', { status: 200 });
  return new Response('not mocked', { status: 599 });
};
const call = (path, init = {}) => w.fetch(new Request('http://localhost:8787' + path, init), env, ctx);
const auth = (u, extra = {}) => ({ Authorization: 'Bearer ' + T[u], ...extra });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };
const gz = (o) => zlib.gzipSync(Buffer.from(JSON.stringify(o)));
const quiz = (n = 3) => ({ schema_version: 2, quiz: { id: 'quiz-a', title: 'Jaringan', subject: 'Informatika', registered_hash: 'abc', collect: { mode: 'connected', endpoint: 'https://script.google.com/macros/s/RAHASIA/exec', whatsapp: '081234567890', email: 'guru@x.id' } }, questions: Array.from({ length: n }, (_, i) => ({ id: 'q' + i, type: 'multiple_choice', prompt: 'Soal ' + (i + 1) + ' <b>tebal</b>', options: [{ id: 'A', text: 'Router' }, { id: 'B', text: 'Switch' }], answer_key: ['A'], explanation: 'Kunci rahasia', notes: 'catatan guru' })) });
const pack = (app, fmt, data) => ({ format: 'rutus-karya/1', app, data_format: fmt, judul: 'x', data });
const meta = (o = {}) => ({ app: 'quiz-studio', title: 'Kuis Sistem Jaringan Komputer', summary: 'Latihan 40 soal.', subject: 'Informatika', level: 'SMK', grade: 'XI', phase: 'E', topic: 'Jaringan', tags: 'router, switch', license: 'adaptasi', ...o });
const publish = (u, m = meta(), p = pack('quiz-studio', 'quizstudio/2', quiz())) => { const f = new FormData(); f.set('meta', JSON.stringify(m)); if (p) f.set('package', new Blob([gz(p)], { type: 'application/gzip' }), 'k.json.gz'); return call('/api/edu/lib/items', { method: 'POST', headers: auth(u), body: f }); };
const admin = (action, args) => L.handleLibAdmin(new Request('http://localhost:8787/api/admin/lib', { method: 'POST' }), env, 'admin@x.id', undefined, { action, args });
const adminGet = (sub, qs = '') => L.handleLibAdmin(new Request('http://localhost:8787/api/admin/lib/' + sub + qs), env, 'admin@x.id', sub, null);

let r = await call('/api/edu/lib/items'); let j = await r.json();
ok(r.status === 200 && Array.isArray(j.items) && j.items.length === 0, 'katalog publik tanpa login');
r = await call('/api/edu/lib/me'); ok(r.status === 401, 'profil Pustaka butuh login');
r = await publish(U1); ok(r.status === 409, 'terbit tanpa profil pembuat ditolak');
r = await call('/api/edu/lib/me', { method: 'PUT', headers: auth(U1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ name: 'Bu Rina', school: 'SMKN 1', bio: 'hubungi 081234567890' }) }); ok(r.status === 400, 'nomor telepon di profil ditolak');
r = await call('/api/edu/lib/me', { method: 'PUT', headers: auth(U1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ name: '<b>Bu Rina</b>', school: 'SMKN 1' }) }); j = await r.json(); ok(r.status === 200 && j.author.name === 'Bu Rina', 'profil disimpan tanpa HTML');
r = await call('/api/edu/lib/me', { method: 'PUT', headers: auth(U1, { 'Content-Type': 'application/json', Origin: 'https://jahat.example' }), body: '{}' }); ok(r.status === 403, 'origin asing ditolak');
r = await publish(U1, meta({ title: 'Hubungi guru@x.id' })); ok(r.status === 400, 'email di judul ditolak');
r = await publish(U1, meta({ license: 'bebas' })); ok(r.status === 400, 'lisensi tak dikenal ditolak');
r = await publish(U1, meta(), pack('quiz-studio', 'quizstudio/2', { schema_version: 1, questions: [] })); ok(r.status === 400, 'format kuis salah ditolak');
r = await publish(U1, meta(), pack('worksheet-studio', 'rutus-worksheet/1', { schemaVersion: 1, blocks: [{}] })); ok(r.status === 400, 'aplikasi paket tidak cocok ditolak');
{ const f = new FormData(); f.set('meta', JSON.stringify(meta())); f.set('package', new Blob([Buffer.from('bukan gzip')]), 'x'); r = await call('/api/edu/lib/items', { method: 'POST', headers: auth(U1), body: f }); ok(r.status === 400, 'paket bukan gzip ditolak'); }
{ const big = zlib.gzipSync(Buffer.alloc(9 * 1048576, 32)); const f = new FormData(); f.set('meta', JSON.stringify(meta())); f.set('package', new Blob([big]), 'x'); r = await call('/api/edu/lib/items', { method: 'POST', headers: auth(U1), body: f }); ok(r.status === 400, 'bom gzip (lebih dari 8 MB saat dibuka) ditolak'); }
r = await publish(U1); j = await r.json(); ok(r.status === 201 && j.status === 'pending', 'karya terkirim, menunggu moderasi');
const id1 = j.id;
{ const raw = JSON.parse(zlib.gunzipSync(Buffer.from(R2.get(`lib/${id1}/v1.json.gz`))).toString()); const s = JSON.stringify(raw);
  ok(!s.includes('RAHASIA') && !s.includes('081234567890') && !s.includes('catatan guru') && !raw.data.quiz.collect && raw.asal.pembuat === 'Bu Rina' && raw.asal.item === id1, 'paket disimpan tanpa alamat pengumpul, kontak, dan catatan guru, dengan atribusi'); }
r = await call('/api/edu/lib/items/' + id1); ok(r.status === 404, 'karya menunggu belum tampil di katalog');
r = await call('/api/edu/lib/items/' + id1 + '/package', { headers: auth(U1) }); ok(r.status === 200, 'pemilik bisa mengunduh karyanya sendiri');
r = await adminGet('items', '?status=pending'); j = await r.json(); ok(j.items.length === 1 && j.items[0].preview.length === 3 && !JSON.stringify(j.items[0].preview).includes('Kunci'), 'antrean admin berisi pratinjau tanpa kunci');
r = await admin('reject', { id: id1, reason: 'x' }); ok(r.status === 400, 'tolak tanpa alasan cukup ditolak');
r = await admin('approve', { id: id1 }); ok(r.status === 200, 'admin menyetujui');
r = await call('/api/edu/lib/items/' + id1); j = await r.json();
ok(r.status === 200 && j.item.author === 'Bu Rina' && j.item.preview[0].t === 'Soal 1 tebal' && j.item.preview[0].o.length === 2 && !JSON.stringify(j).includes('answer_key') && !JSON.stringify(j).includes('uid'), 'detail publik: pratinjau tanpa kunci dan tanpa uid');
r = await call('/api/edu/lib/items?app=quiz-studio&level=SMK&q=jaringan'); j = await r.json(); ok(j.items.length === 1, 'filter dan pencarian katalog');
r = await call('/api/edu/lib/items?q=ab'); ok(r.status === 400, 'kata kunci terlalu pendek ditolak');
r = await call('/api/edu/lib/items?level=SD'); j = await r.json(); ok(j.items.length === 0, 'filter jenjang lain kosong');

r = await call('/api/edu/lib/items/' + id1 + '/package', { headers: auth(U3) }); ok(r.status === 402, 'akun tanpa PRO tidak bisa memakai karya');
r = await call('/api/edu/lib/items/' + id1 + '/package', { headers: auth(U2) }); const pk = JSON.parse(zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString());
ok(r.status === 200 && pk.data.questions.length === 3 && pk.data.questions[0].answer_key[0] === 'A', 'PRO Gratis memakai karya: isi lengkap untuk diimpor');
await call('/api/edu/lib/items/' + id1 + '/package', { headers: auth(U2) });
r = await call('/api/edu/lib/items/' + id1); j = await r.json(); ok(j.item.uses === 1, 'pemakaian dihitung sekali per guru');

r = await call('/api/edu/lib/me', { method: 'PUT', headers: auth(U2, { 'Content-Type': 'application/json' }), body: JSON.stringify({ name: 'Pak Budi' }) });
const m2 = meta({ title: 'Turunan kuis jaringan', source_item: id1 });
r = await publish(U2, m2); j = await r.json(); ok(r.status === 201, 'karya turunan dari lisensi adaptasi boleh terbit');
const id2 = j.id;
await call('/api/edu/lib/me', { method: 'PUT', headers: auth(U1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ name: 'Bu Rina' }) });
r = await publish(U1, meta({ title: 'Kuis tertutup', license: 'pakai' })); j = await r.json(); const idPakai = j.id; await admin('approve', { id: idPakai });
r = await publish(U2, meta({ title: 'Salinan terlarang', source_item: idPakai })); ok(r.status === 403, 'salinan dari lisensi Boleh digunakan tidak boleh diterbitkan ulang');
await publish(U2, meta({ title: 'Karya ketiga PRO Gratis' })); await publish(U2, meta({ title: 'Karya keempat PRO Gratis' }));
r = await publish(U2, meta({ title: 'Karya kelima PRO Gratis' })); ok(r.status === 409, 'PRO Gratis maksimal 3 karya');
r = await publish(U1, meta({ title: 'Kuis pribadi', license: 'pribadi' })); j = await r.json(); const idPri = j.id; await admin('approve', { id: idPri });
r = await call('/api/edu/lib/items/' + idPri + '/package', { headers: auth(U2) }); ok(r.status === 403, 'lisensi Khusus pembuat tidak bisa dipakai ulang');

r = await call('/api/edu/lib/favorites/' + id1, { method: 'PUT', headers: auth(U2) }); ok(r.status === 200, 'tambah favorit');
r = await call('/api/edu/lib/favorites', { headers: auth(U2) }); j = await r.json(); ok(j.items.length === 1 && j.items[0].id === id1, 'daftar favorit');
r = await call('/api/edu/lib/me', { headers: auth(U2) }); j = await r.json(); ok(j.access.trial && j.access.uses_month === 1 && j.access.uses_month_max === 20 && j.favorites[0] === id1 && j.items.length === 3, 'ringkasan hak akses dan kuota PRO Gratis');

r = await call('/api/edu/lib/items/' + id1 + '/report', { method: 'POST', headers: auth(U1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ reason: 'spam' }) }); ok(r.status === 400, 'tidak bisa melaporkan karya sendiri');
r = await call('/api/edu/lib/items/' + id1 + '/report', { method: 'POST', headers: auth(U2, { 'Content-Type': 'application/json' }), body: JSON.stringify({ reason: 'hak_cipta', note: 'salinan buku' }) }); ok(r.status === 200, 'laporan karya');
r = await adminGet('reports'); j = await r.json(); ok(j.reports.length === 1 && j.reports[0].reason === 'hak_cipta', 'laporan masuk ke admin');
r = await admin('report_close', { report: j.reports[0].id, status: 'dismissed' }); ok(r.status === 200, 'admin menutup laporan');

r = await call('/api/edu/lib/items/' + id1 + '/withdraw', { method: 'POST', headers: auth(U2) }); ok(r.status === 404, 'guru lain tidak bisa menarik karya');
const dibuang = [], hapusLama = globalThis.caches.default.delete; globalThis.caches.default.delete = async k => { dibuang.push(new URL(k.url).pathname); return true; };
r = await call('/api/edu/lib/items/' + id1 + '/withdraw', { method: 'POST', headers: auth(U1) }); ok(r.status === 200, 'pemilik menarik karya'); await new Promise(x => setTimeout(x, 20));
ok(['/pustaka/', `/pustaka/${id1}/`, '/__lib/item/' + id1, '/__lib/list'].every(x => dibuang.includes(x)), 'karya yang ditarik dibuang dari simpanan sementara'); globalThis.caches.default.delete = hapusLama;
r = await call('/api/edu/lib/items/' + id1); ok(r.status === 404, 'karya ditarik hilang dari katalog');
r = await call('/api/edu/lib/items/' + id1 + '/package', { headers: auth(U2) }); ok(r.status === 404, 'karya ditarik tidak bisa diunduh guru lain');
r = await call('/api/edu/lib/items/' + id1 + '/submit', { method: 'POST', headers: auth(U1) }); ok(r.status === 200, 'ajukan ulang');
{ const f = new FormData(); f.set('meta', JSON.stringify(meta({ title: 'Kuis Jaringan versi 2' }))); f.set('package', new Blob([gz(pack('quiz-studio', 'quizstudio/2', quiz(5)))]), 'k'); r = await call('/api/edu/lib/items/' + id1, { method: 'PUT', headers: auth(U1), body: f }); j = await r.json(); }
ok(r.status === 200 && j.version === 2 && R2.has(`lib/${id1}/v2.json.gz`) && !R2.has(`lib/${id1}/v1.json.gz`), 'versi baru menggantikan berkas lama');
r = await admin('settings', { values: { max_pkg_kb: 1 }, reason: 'uji batas' }); ok(r.status === 400, 'nilai pengaturan di luar rentang ditolak');
r = await admin('settings', { values: { enabled: 0 }, reason: 'perawatan' }); ok(r.status === 200 && (await r.json()).settings.enabled === 0, 'admin menutup publikasi');
r = await publish(U1, meta({ title: 'Saat ditutup' })); ok(r.status === 503, 'publikasi ditutup admin');
await admin('settings', { values: { enabled: 1 }, reason: 'buka lagi' });

const page = await call('/pustaka/' + idPakai + '/'); const html = await page.text();
ok(page.status === 200 && html.includes('<h1 class="h1">Kuis tertutup</h1>') && html.includes('LearningResource') && !html.includes('answer_key') && html.includes('lang="id"'), 'halaman publik karya ramah SEO');
const list = await call('/pustaka/'); ok(list.status === 200 && (await list.text()).includes('/pustaka/' + idPakai + '/'), 'halaman daftar Pustaka');
ok((await call('/pustaka/zzzz/')).status === 404, 'kode karya tidak dikenal 404');
const sm = await (await call('/sitemap.xml')).text(); ok(sm.includes('/pustaka/' + idPakai + '/') && !sm.includes('/pustaka/' + id2 + '/'), 'sitemap memuat karya terbit saja');

{
  const besar = (mb) => { let n = 0, putus = false; const s = new ReadableStream({ pull(c) { if (n >= mb * 16) return c.close(); n++; c.enqueue(new Uint8Array(65536).fill(97)); }, cancel() { putus = true; } }, { highWaterMark: 0 }); return { s, baca: () => n / 16, putus: () => putus }; };
  for (const [m, jalur, h] of [['POST', '/api/public/contact', {}], ['POST', '/api/public/event', {}], ['POST', '/api/public/visit', {}], ['PUT', '/api/edu/lib/me', auth(U2)], ['PUT', '/api/edu/docs/quiz-studio/a', auth(U2)]]) {
    const b = besar(20);
    r = await call(jalur, { method: m, headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8787', ...h }, body: b.s, duplex: 'half' });
    ok(r.status >= 400 && r.status < 500 && b.baca() <= 2, `isi 20 MB tanpa keterangan ukuran ditolak setelah ${b.baca().toFixed(2)} MB terbaca (${jalur}, ${r.status})`);
  }
  r = await call('/api/edu/lib/me', { method: 'PUT', headers: auth(U2, { 'Content-Type': 'application/json' }), body: 'null' }); ok(r.status === 400, 'profil pustaka berisi null ditolak dengan rapi');
}
{
  db.exec(fs.readFileSync(new URL('../migrations/0042_game_studio_jatah_kelas.sql', import.meta.url), 'utf8').match(/CREATE TABLE IF NOT EXISTS edu_game_class_credits[^;]+;/)[0]);
  db.prepare('INSERT INTO edu_game_class_credits (id, uid, sessions_total, sessions_used, note, created_at, expires_at) VALUES (?,?,?,?,?,?,?)').run('kredit-uji', U1, 10, 0, '', new Date().toISOString(), '2099-01-01');
  const asliHapus = MEDIA.delete; MEDIA.delete = async k => { if ([].concat(k).some(x => String(x).startsWith('lib/'))) throw new Error('uji'); return asliHapus(k); };
  r = await call('/api/edu/account', { method: 'DELETE', headers: auth(U1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ confirm: 'HAPUS' }) });
  ok(r.status === 502 && db.prepare('SELECT COUNT(*) AS n FROM lib_items WHERE uid = ?').get(U1).n > 0, 'hapus akun: karya belum terhapus, guru tidak diberi tahu berhasil');
  MEDIA.delete = asliHapus;
}
r = await call('/api/edu/account', { method: 'DELETE', headers: auth(U1, { 'Content-Type': 'application/json' }), body: JSON.stringify({ confirm: 'HAPUS' }) });
const left = db.prepare('SELECT COUNT(*) AS n FROM lib_items WHERE uid = ?').get(U1).n, au = db.prepare('SELECT COUNT(*) AS n FROM lib_authors WHERE uid = ?').get(U1).n;
ok(r.status === 200 && left === 0 && au === 0 && ![...R2.keys()].some(k => k.includes(id1)), 'hapus akun menghapus karya, profil, dan berkas Pustaka');
ok(db.prepare('SELECT COUNT(*) AS n FROM edu_game_class_credits WHERE uid = ?').get(U1).n + db.prepare('SELECT COUNT(*) AS n FROM lib_audit WHERE actor = ?').get(U1).n === 0, 'hapus akun: jatah sesi kelas dan catatan kegiatan pustaka ikut terhapus');

console.log(fail ? `${fail} GAGAL` : 'Semua uji Pustaka lulus');
process.exit(fail ? 1 : 0);
