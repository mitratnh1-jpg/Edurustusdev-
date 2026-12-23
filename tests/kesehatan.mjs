import { DatabaseSync } from 'node:sqlite';

const { eduCleanup } = await import(process.env.SMOKE_BUILD + '/worker/edu.js');
const { healthReport } = await import(process.env.SMOKE_BUILD + '/worker/health.js');
const MB = 1024 ** 2, URLDB = 'https://abcdefghijklmnopqrst.supabase.co';
let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };
console.error = () => undefined; console.warn = () => undefined;
globalThis.caches = { default: { match: async () => undefined, put: async () => undefined, delete: async () => false } };

const lingkungan = (d1, tambahan = {}) => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE admin_notif (id TEXT PRIMARY KEY, kind TEXT, title TEXT, body TEXT, ref TEXT, created_at TEXT)');
  const st = (sql, a = []) => ({ bind: (...x) => st(sql, x),
    first: async () => { if (d1 === 'mati') throw new Error('mati'); return /count\(/i.test(sql) && !/admin_notif/.test(sql) ? { n: 1 } : db.prepare(sql).get(...a) ?? null; },
    all: async () => ({ results: db.prepare(sql).all(...a) }),
    run: async () => { if (d1 === 'mati') throw new Error('mati'); return sql === 'SELECT 1' ? { meta: { size_after: d1 } } : { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }; } });
  return { db, env: { DB: { prepare: s => st(s), batch: async l => Promise.all(l.map(s => s.run())) }, SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz', ...tambahan } };
};
const cloud = { db_bytes: 40 * MB, connections: 5, max_connections: 60, longest_query_s: 0, cache_hit: 0.999, signups_24h: 1, users_total: 10, tables: [] };
const layanan = jawab => { globalThis.fetch = async (u, i) => { if (!String(u).startsWith(URLDB)) return new Response('{}', { status: 599 }); return JSON.parse(i.body).p_action === 'health' ? jawab() : Response.json({ ended: 0, events: [], hook: {} }); }; };
const sehat = () => Response.json(cloud);

const kasus = [
  ['semua normal', 20 * MB, sehat, 'ok'],
  ['database cloud mati', 20 * MB, () => { throw new TypeError('putus'); }, 'warn'],
  ['fungsi kesehatan belum ada', 20 * MB, () => Response.json({ code: 'PGRST202', message: 'tidak ada' }, { status: 404 }), 'warn'],
  ['database cloud 360 dari 500 MB', 20 * MB, () => Response.json({ ...cloud, db_bytes: 360 * MB }), 'warn'],
  ['database cloud 499 dari 500 MB', 20 * MB, () => Response.json({ ...cloud, db_bytes: 499 * MB }), 'crit'],
  ['D1 495 dari 500 MB', 495 * MB, sehat, 'crit'],
  ['D1 495 MB dengan batas berbayar 10 GB', 495 * MB, sehat, 'ok', { D1_LIMIT_MB: '10240' }],
  ['D1 8.800 MB dengan batas berbayar 10 GB', 8800 * MB, sehat, 'crit', { D1_LIMIT_MB: '10240' }],
  ['D1 tidak bisa dibaca', 'mati', sehat, 'crit'],
  ['koneksi 58 dari 60', 20 * MB, () => Response.json({ ...cloud, connections: 58 }), 'crit'],
];
for (const [nama, d1, jawab, harap, tambahan] of kasus) {
  const { db, env } = lingkungan(d1, tambahan);
  layanan(jawab);
  const h = await healthReport(env, 'admin@contoh.invalid');
  ok(h.level === harap && (harap === 'ok') === !h.alerts.some(a => a.level !== 'ok'), `${nama}: ${h.level}`);
  if (d1 === 'mati') continue;
  await eduCleanup(env).catch(() => undefined);
  await eduCleanup(env).catch(() => undefined);
  const n = db.prepare("SELECT COUNT(*) AS n FROM admin_notif WHERE kind = 'health'").get().n;
  ok(n === (harap === 'ok' ? 0 : 1), `${nama}: ${n} notifikasi harian`);
}
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
