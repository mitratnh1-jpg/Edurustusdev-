import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { fileURLToPath } from 'node:url';
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0006_kontak']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`, 'utf8'));
const stmt = (sql, args = []) => ({ sql, args, bind(...a) { return stmt(sql, a); },
  async all() { return { results: db.prepare(sql).all(...args), meta: {} }; },
  async first() { return db.prepare(sql).get(...args) ?? null; },
  async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; } });
const DB = { prepare: (s) => stmt(s), async batch(list) { return Promise.all(list.map(s => s.run())); } };
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co';
const env = { DB, ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'http://localhost:8787', DEV_ADMIN_EMAIL: 'admin@rutusdev.com', SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const ctx = { waitUntil: (p) => p };
const { default: w } = await import(process.env.SMOKE_BUILD + '/worker/index.js');
const N = await import(process.env.SMOKE_BUILD + '/worker/admin-notif.js');
N.NOTIF.poll = 40; N.NOTIF.life = 700; N.NOTIF.beat = 150;

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const ev = [];
let down = false;
const calls = [];
const push = (kind, extra = {}) => ev.push({ id: ev.length + 1, at: new Date(Date.now() + ev.length).toISOString(), kind, ref: null, amount: null, label: null, email: 'guru@x.id', review: false, ...extra });
push('signup', { review: true });
push('order_new', { ref: 'EDU-ABC123', amount: 150321, label: 'PRO Guru' });
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (u === URLDB + '/rest/v1/rpc/server_admin_notif') {
    const b = JSON.parse(init.body); calls.push(b);
    if (down) return new Response('{}', { status: 503 });
    const a = b.p_args.after, lim = b.p_args.limit;
    const items = a === undefined ? ev.slice(-lim) : ev.filter(x => x.id > a).slice(0, lim);
    return Response.json({ ok: true, items, last_id: ev.length });
  }
  return new Response('{}', { status: 404 });
};
const msg = (id, name, message, at) => db.prepare('INSERT INTO contact_messages (id, name, email, service, message, created_at) VALUES (?,?,?,?,?,?)').run(id, name, name + '@x.id', 'lainnya', message, at);
msg('m1', 'Wali', '[Hapus akun] Mohon hapus akun saya.', new Date(Date.now() - 5000).toISOString());

const call = (p, h = {}) => w.fetch(new Request('http://localhost:8787' + p, { headers: h }), env, ctx);
let r = await call('/api/admin/notif'); let j = await r.json();
ok(r.status === 200 && j.configured === true && j.items.length === 3, 'awal: notifikasi database cloud dan pesan D1 digabung');
ok(j.items[0].kind === 'order_new' && j.items.at(-1).kind === 'delete_request' && j.items.at(-1).ref === 'Mohon hapus akun saya.', 'awal: terbaru di atas, permintaan hapus akun dikenali');
ok(/^c2\|d\d{4}-/.test(j.cursor) && calls[0].p_actor_email === 'admin@rutusdev.com' && calls[0].p_action === 'feed', 'awal: kursor gabungan, RPC dipanggil sebagai admin');
ok(r.headers.get('cache-control') === 'no-store', 'awal: tidak di-cache');

r = await call('/api/admin/notif/stream?c=rusak'); ok(r.status === 400, 'stream: kursor rusak ditolak');
const cur = j.cursor;
r = await call('/api/admin/notif/stream?c=' + encodeURIComponent(cur));
ok(r.status === 200 && /text\/event-stream/.test(r.headers.get('content-type') || '') && /no-store/.test(r.headers.get('cache-control') || ''), 'stream: text/event-stream tanpa cache');
setTimeout(() => { push('order_submitted', { ref: 'EDU-ABC123', amount: 150321, label: 'Budi' }); msg('m2', 'Sari', 'Halo, saya ingin bertanya paket sekolah.', new Date().toISOString()); }, 120);
setTimeout(() => { push('play_new', { ref: 'hadir_pro_guru' }); }, 300);
const t0 = Date.now();
const txt = await r.text();
const took = Date.now() - t0;
const evs = txt.split('\n\n').filter(b => /^event: notif/m.test(b)).map(b => ({ id: (/^id: (.*)$/m.exec(b) || [])[1], data: JSON.parse((/^data: (.*)$/m.exec(b) || [])[1]) }));
const kinds = evs.flatMap(e => e.data.items.map(i => i.kind));
ok(/^retry: 3000/.test(txt), 'stream: klien diminta menyambung ulang otomatis');
ok(kinds.includes('order_submitted') && kinds.includes('contact') && kinds.includes('play_new'), 'stream: pesanan, konfirmasi, Google Play, dan pesan kontak baru terkirim langsung');
ok(kinds.filter(k => k === 'order_submitted').length === 1 && !kinds.includes('signup') && !kinds.includes('delete_request'), 'stream: tiap notifikasi sekali, yang lama tidak diulang');
ok(evs.length >= 2 && evs.at(-1).id.startsWith('c4|d'), 'stream: id event membawa kursor terbaru');
ok(/: ping/.test(txt), 'stream: denyut agar koneksi tetap hidup');
ok(took >= 600 && took < 3000, 'stream: berakhir sendiri (batas umur) agar klien menyambung ulang');

r = await call('/api/admin/notif/stream?c=rusak', { 'Last-Event-ID': evs.at(-1).id });
push('sadira_signup', { label: 'SD Uji' });
const t2 = await r.text();
ok(r.status === 200 && /sadira_signup/.test(t2) && !/play_new/.test(t2), 'stream: sambung ulang memakai Last-Event-ID, tanpa duplikat');

down = true;
r = await call('/api/admin/notif/stream?c=' + encodeURIComponent('c5|d' + new Date().toISOString()));
setTimeout(() => msg('m3', 'Rudi', '[Laporan konten] /s/abc halaman tidak pantas', new Date().toISOString()), 100);
const t3 = await r.text();
ok(/"report"/.test(t3) && /id: c5\|d/.test(t3), 'stream: database cloud gagal, pesan D1 tetap terkirim dan kursor cloud tidak maju');
down = false;

const env2 = { ...env, ALLOWED_ORIGIN: 'https://edu.rutusdev.com', DEV_ADMIN_EMAIL: undefined };
r = await w.fetch(new Request('https://edu.rutusdev.com/api/admin/notif/stream?c=c0%7Cd'), env2, ctx);
ok(r.status === 401, 'stream: tanpa Cloudflare Access ditolak');

console.log(fail ? `\nNOTIF ADMIN GAGAL (${fail})` : '\nNOTIF ADMIN LULUS');
process.exit(fail ? 1 : 0);
