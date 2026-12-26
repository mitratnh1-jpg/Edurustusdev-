import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { getPlatformProxy } from 'wrangler';

const BUILD = process.env.SMOKE_BUILD;
const { default: w } = await import(BUILD + '/worker/index.js');
const { ENTITIES } = await import(BUILD + '/shared/entities.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd1-'));
const configPath = path.join(dir, 'wrangler.json');
fs.writeFileSync(configPath, JSON.stringify({ name: 'uji-d1', compatibility_date: '2025-01-01', d1_databases: [{ binding: 'DB', database_name: 'uji', database_id: 'uji' }], r2_buckets: [{ binding: 'MEDIA', bucket_name: 'uji' }] }));
const lokal = await getPlatformProxy({ configPath, persist: false, remoteBindings: false });
const { DB, MEDIA } = lokal.env;
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const pecah = sql => {
  const out = [];
  let kini = '', kutip = false, dalam = 0;
  for (const baris of sql.split('\n')) {
    let b = '';
    for (let i = 0; i < baris.length; i++) {
      const c = baris[i];
      if (c === "'") kutip = !kutip;
      if (!kutip && c === '-' && baris[i + 1] === '-') break;
      if (c === ';' && !kutip) {
        if (/^\s*create\s+(temp\s+)?trigger/i.test(kini + b) && !/\bend\s*$/i.test(kini + b)) { b += c; continue; }
        out.push(kini + b); kini = ''; b = ''; continue;
      }
      b += c;
    }
    kini += b + '\n';
  }
  out.push(kini);
  return out.map(s => s.trim()).filter(Boolean);
};
for (const f of fs.readdirSync(MIG).filter(x => x.endsWith('.sql')).sort()) {
  for (const s of pecah(fs.readFileSync(`${MIG}/${f}`, 'utf8'))) {
    try { await DB.prepare(s).run(); } catch (e) { console.log('GAGAL', f, e.message, s.slice(0, 120)); process.exitCode = 1; }
  }
}
globalThis.caches = { default: { match: async () => undefined, put: async () => undefined, delete: async () => true } };
const env = { DB, MEDIA, ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'http://localhost:8787', DEV_ADMIN_EMAIL: 'dev@uji.invalid' };
const ctx = { waitUntil: p => { Promise.resolve(p).catch(() => undefined); } };
const call = (path, init = {}) => w.fetch(new Request('http://localhost:8787' + path, init), env, ctx);
const H = { Origin: 'http://localhost:8787', 'X-Requested-With': 'x' };
let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };

const now = new Date(Date.now() - 6e4).toISOString();
const judul = 'Cara membuat soal pilihan ganda matematika kelas tujuh semester ganjil 100% lengkap';
let r = await call('/api/admin/articles', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: judul, slug: 'cara-membuat-soal', excerpt: 'Ringkasan uji.', body_md: '## Isi\n\nTeks.', status: 'published', category_id: 'cat-asesmen', published_at: now }) });
ok(r.status < 300, 'artikel uji tersimpan ' + r.status + (r.status < 300 ? '' : ' ' + await r.text()));
for (const [n, q] of [['20 huruf', judul.slice(0, 20)], ['48 huruf', judul.slice(0, 48)], ['60 huruf', judul.slice(0, 60)], ['80 huruf', judul.slice(0, 80)], ['huruf besar', judul.slice(0, 60).toUpperCase()], ['tanda %', '100% lengkap']]) {
  r = await call('/search/?q=' + encodeURIComponent(q));
  const t = await r.text();
  ok(r.status === 200 && t.includes('/articles/cara-membuat-soal/'), `pencarian situs ${n}: ${r.status} dan menemukan artikel`);
}
r = await call('/search/?q=' + encodeURIComponent('é'.repeat(40)));
ok(r.status === 200, 'pencarian 80 byte beraksen: ' + r.status);
r = await call('/search/?q=' + encodeURIComponent('%%'));
ok(r.status === 200 && !(await r.text()).includes('/articles/cara-membuat-soal/'), 'tanda % dibaca sebagai huruf, bukan pencocok semua');
r = await call('/');
const beranda = await r.text();
ok(r.status === 200 && /mj-utama[\s\S]*?href="\/(articles|guides)\/[\s\S]*?<span>\d+ menit baca/.test(beranda), 'beranda: bacaan terbaru tampil dengan menit baca');
r = await call('/api/edu/lib/items?q=' + encodeURIComponent(judul.slice(0, 60)));
ok(r.status === 200, 'pencarian Pustaka 60 huruf: ' + r.status);
r = await call('/feed.xml');
const rss = await r.text();
ok(r.status === 200 && /xml/.test(r.headers.get('content-type') || '') && rss.includes('<title>' + judul + '</title>') && !rss.includes('undefined'), 'RSS memuat artikel terbit: ' + r.status);

for (const e of ENTITIES) {
  for (const q of ['?q=a', '?q=' + encodeURIComponent(judul.slice(0, 80)), '?all=1', '']) {
    r = await call('/api/admin/' + e.key + q);
    if (r.status !== 200) ok(false, `daftar admin ${e.key}${q.slice(0, 8)}: ${r.status}`);
  }
}
ok(true, ENTITIES.length + ' jenis data admin diperiksa');
await call('/api/admin/admin_users', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'rekan@uji.invalid', role: 'editor', active: 1 }) });
r = await (await call('/api/admin/admin_users?q=REKAN')).json();
ok(r.total === 1 && r.rows[0].email === 'rekan@uji.invalid', 'pengguna admin dicari menurut email');
r = await (await call('/api/admin/admin_users?q=tidakada')).json();
ok(r.total === 0, 'pengguna admin: kata kunci lain tidak cocok');

const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
const unggah = async alt => (await call('/api/admin/media?alt=' + encodeURIComponent(alt) + '&name=a.png', { method: 'POST', headers: { ...H, 'Content-Type': 'image/png' }, body: png })).json();
const m1 = await unggah('Gambar bebas'), m2 = await unggah('Gambar dipakai');
ok(m1.object_key && m2.object_key, 'media uji terunggah ' + (m1.error || ''));
r = await (await call('/api/admin/media?q=' + encodeURIComponent(m1.object_key || '').slice(0, 80))).json();
ok(r.total === 1, 'media dicari menurut kunci berkas penuh');
await DB.prepare("UPDATE articles SET body_md = body_md || ? WHERE slug = 'cara-membuat-soal'").bind(`\n\n![x](/${m2.object_key})`).run();
r = await call('/api/admin/media/' + m2.id, { method: 'DELETE', headers: H });
ok(r.status === 409, 'media yang masih dipakai artikel ditolak dihapus: ' + r.status);
r = await call('/' + m1.object_key);
ok(r.status === 200, 'alamat media terbuka sebelum dihapus');
await r.arrayBuffer();
r = await call('/api/admin/media/' + m1.id, { method: 'DELETE', headers: H });
ok(r.status === 200, 'media bebas terhapus: ' + r.status);
r = await call('/' + m1.object_key);
ok(r.status === 404 && !(await MEDIA.head(m1.object_key)), 'alamat dan berkas media hilang setelah dihapus');
await lokal.dispose();
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal || process.exitCode ? 1 : 0);
