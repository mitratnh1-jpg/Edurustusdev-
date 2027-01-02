import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const K = await import(process.env.SMOKE_BUILD + '/worker/keamanan.js');
const U = await import(process.env.SMOKE_BUILD + '/worker/util.js');
const W = (await import(process.env.SMOKE_BUILD + '/worker/index.js')).default;
const H = await import(process.env.SMOKE_BUILD + '/worker/health.js');
let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };
console.error = () => undefined;
const asli = Date.now;
let kini = asli(), tulis = 0, rusak = false;
Date.now = () => kini;
globalThis.caches = { default: { match: async () => undefined, put: async () => undefined, delete: async () => false } };

const baru = () => {
  const db = new DatabaseSync(':memory:');
  const st = (sql, a = []) => ({ bind: (...x) => st(sql, x), first: async () => db.prepare(sql).get(...a) ?? null, all: async () => ({ results: db.prepare(sql).all(...a) }), run: async () => { if (rusak) throw new Error('mati'); if (/^INSERT/.test(sql)) tulis++; return { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }; } });
  K.lupakan(); tulis = 0;
  return { db, env: { DB: { prepare: s => st(s), batch: async l => { const o = []; for (const s of l) o.push(await s.run()); return o; } } } };
};
const tunggu = [], ctx = { waitUntil: p => tunggu.push(p) };
const tuntas = async () => { while (tunggu.length) await tunggu.shift(); };
const minta = (ip, p = '/api/edu/me', negara = 'ID') => Object.assign(new Request('https://contoh.test' + p, { headers: { 'CF-Connecting-IP': ip, Authorization: 'Bearer rahasia-uji' } }), { cf: { country: negara } });
const tembak = async (env, n, ip, status, p, negara) => { for (let i = 0; i < n; i++) { K.catatTolakan(minta(ip, p, negara), env, ctx, (p || '/api/edu/me').split('?')[0], status); await tuntas(); } };
const baca = async env => (await K.laporanKeamanan(env)).json();

{
  const { env } = baru();
  const x = await baca(env);
  ok(x.ip.length === 0 && x.jam.length === 0 && (await K.peringatanKeamanan(env)).length === 0, 'tabel belum ada: panel kosong, tanpa galat');
  await tembak(env, 19, '203.0.113.5', 401);
  ok((await baca(env)).ip.length === 0, '19 penolakan: IP tidak disimpan');
  await tembak(env, 1, '203.0.113.5', 403);
  let y = await baca(env);
  ok(y.ip.length === 1 && y.ip[0].ip === '203.0.113.5' && y.ip[0].jumlah === 20 && y.ip[0].akses === 20 && y.ip[0].negara === 'ID', 'penolakan ke-20: IP disimpan dengan hitungan lengkap');
  ok(!JSON.stringify(y).includes('rahasia-uji'), 'token tidak ikut tersimpan');
  const awal = tulis;
  await tembak(env, 5000, '203.0.113.5', 429);
  ok(tulis === awal, '5.000 penolakan dalam satu menit tidak menambah tulisan');
  kini += 61e3; await tembak(env, 1, '203.0.113.5', 429);
  y = await baca(env);
  ok(y.ip.reduce((a, b) => a + b.jumlah, 0) === 5021 && tulis === awal + 2, 'hitungan menyusul di menit berikutnya');
  ok((await K.peringatanKeamanan(env)).length === 2, 'lonjakan memunculkan peringatan');
  const h = await H.healthReport(env, 'uji');
  ok(h.alerts.some(a => a.area === 'Keamanan'), 'peringatan masuk ke laporan kesehatan dan lonceng');
  kini += 31 * 864e5; await K.bersihKeamanan(env); kini -= 31 * 864e5;
  y = await baca(env);
  ok(!y.ip.length && !y.jam.length, 'catatan terhapus setelah 30 hari');
}
{
  const { env } = baru();
  await tembak(env, 15, '203.0.113.6', 429); kini += 11 * 60e3; await tembak(env, 15, '203.0.113.6', 429);
  ok((await baca(env)).ip.length === 0, '30 penolakan yang tersebar lebih dari 10 menit tidak dicatat');
  await tembak(env, 100, '203.0.113.7', 200); await tembak(env, 100, '203.0.113.7', 404, '/apps/tidak-ada/');
  ok((await baca(env)).ip.length === 0, 'kunjungan biasa dan 404 biasa tidak dicatat');
  await tembak(env, 20, '2001:db8::1', 404, '/wp-login.php');
  const y = await baca(env);
  ok(y.ip[0]?.ip === '2001:db8:0:0::/64' && y.ip[0].pindai === 20 && y.ip[0].jalur === '/wp-login.php', 'pemindai celah dikenali, IPv6 disimpan sebagai jaringan');
}
{
  const { env } = baru();
  for (let i = 0; i < 200; i++) await tembak(env, 20, `198.51.100.${i}`, 401);
  ok((await baca(env)).ip.length === 20 && tulis <= 21, 'serangan dari banyak IP dibatasi 20 baris per menit');
  await tembak(env, 30, 'unknown', 401); await tembak(env, 30, "1' OR 1=1", 401);
  ok((await baca(env)).ip.every(x => x.ip.startsWith('198.51.100.')), 'alamat yang tidak sah tidak disimpan');
}
{
  const { env } = baru(); env.BATAS_CURIGA = '5';
  for (let i = 0; i < 5; i++) { const r = minta('203.0.113.9', '/s/abcdefghijkl'); await U.noteMiss(env, r); K.catatTolakan(r, env, ctx, '/s/abcdefghijkl', 404); await tuntas(); }
  const y = await baca(env);
  ok(y.ip[0]?.tebak === 5 && y.ip[0].jalur === '/s/…', 'tebakan tautan murid dicatat, kodenya disamarkan');
  ok(K.jalurAman('/api/ekspedisi/ABC123') === '/api/ekspedisi/…' && K.jalurAman('/api/edu/me') === '/api/edu/me', 'kode ruang disamarkan, nama layanan tetap terbaca');
}
{
  const { env } = baru(); env.BATAS_CURIGA = '5';
  for (let i = 0; i < 5; i++) { const r = await W.fetch(minta('203.0.113.10', '/api/admin/content?kunci=rahasia-uji'), env, ctx); if (i === 0) ok(r.status === 401, 'admin tanpa izin tetap ditolak'); await tuntas(); }
  const y = await baca(env);
  ok(y.ip[0]?.ip === '203.0.113.10' && y.ip[0].jalur === '/api/admin/content' && !JSON.stringify(y).includes('rahasia-uji'), 'penolakan lewat Worker tercatat tanpa parameter alamat');
  const n = await W.fetch(minta('203.0.113.11', '/api/admin/edu/keamanan'), env, ctx); await tuntas();
  ok(n.status === 401, 'laporan keamanan tertutup tanpa izin admin');
}
{
  const { env } = baru(); rusak = true;
  const r = await W.fetch(minta('203.0.113.12', '/api/admin/x'), env, ctx); await tuntas(); rusak = false;
  ok(r.status === 401, 'D1 mati tidak mengganggu jawaban');
}
{
  const db = new DatabaseSync(':memory:'), { db: lain, env } = baru();
  db.exec(fs.readFileSync(new URL('../migrations/0049_keamanan.sql', import.meta.url), 'utf8'));
  await tembak(env, 1, '203.0.113.5', 401);
  const kolom = d => JSON.stringify(['keamanan_jam', 'keamanan_ip'].map(t => d.prepare(`PRAGMA table_info(${t})`).all()));
  ok(kolom(db) === kolom(lain), 'tabel buatan Worker sama dengan migrasi');
}
Date.now = asli;
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
