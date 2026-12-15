// Pemeriksaan sebelum rilis: gagal (exit 1) bila masih ada placeholder atau konfigurasi wajib belum ada. Dipanggil oleh `npm run deploy`.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname, read = p => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '');
const errors = [], warns = [];
const parseJsonc = s => { let o = '', q = false, e = false; for (let i = 0; i < s.length; i++) { const c = s[i], n = s[i + 1];
  if (q) { o += c; if (e) e = false; else if (c === '\\') e = true; else if (c === '"') q = false; continue; }
  if (c === '"') { q = true; o += c; continue; }
  if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; o += '\n'; continue; }
  if (c === '/' && n === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++; i++; continue; }
  o += c; } return o.replace(/,\s*([}\]])/g, '$1'); };
let w = {}; try { w = JSON.parse(parseJsonc(read('wrangler.jsonc'))); } catch (e) { errors.push('wrangler.jsonc tidak bisa dibaca: ' + e.message); }
const v = w.vars || {}, ph = s => !s || /GANTI/i.test(String(s));
if (w.keep_vars !== true) errors.push('wrangler.jsonc: set "keep_vars": true.');
if (!/^https:\/\/[a-z0-9.-]+$/.test(v.ALLOWED_ORIGIN || '') || /example|localhost/.test(v.ALLOWED_ORIGIN)) errors.push('ALLOWED_ORIGIN harus origin produksi https:// tanpa path.');
for (const k of ['CF_ACCESS_TEAM_DOMAIN', 'CF_ACCESS_AUD']) if (ph(v[k])) errors.push(`${k} masih placeholder (lihat docs/CLOUDFLARE-ACCESS.md). Tanpa ini API admin fail-closed (401).`);
if ('ADMIN_EMAILS' in v) errors.push('ADMIN_EMAILS jangan disimpan di wrangler.jsonc (repo publik). Hapus dari vars lalu atur sebagai Secret: npx wrangler secret put ADMIN_EMAILS.');
else warns.push('Pastikan ADMIN_EMAILS sudah diatur sebagai Secret di Worker; tanpa itu hanya pengguna di tabel admin_users yang bisa masuk.');
if ((v.CF_ACCESS_AUD || '').split(',').filter(Boolean).length < 2) warns.push('CF_ACCESS_AUD sebaiknya berisi dua AUD (aplikasi /admin* dan /api/admin*).');
const d1 = (w.d1_databases || []).find(x => x.binding === 'DB'); if (!d1 || ph(d1.database_id)) errors.push('Binding D1 "DB" belum diisi database_id asli.');
if (!(w.r2_buckets || []).some(x => x.binding === 'MEDIA')) errors.push('Binding R2 "MEDIA" tidak ada.');
const rl = (w.ratelimits || []).map(x => x.name); for (const n of ['RATE_LIMITER_PUBLIC', 'RATE_LIMITER_ADMIN', 'RATE_LIMITER_UPLOAD', 'RATE_LIMITER_EVENT', 'RATE_LIMITER_CONTACT']) if (!rl.includes(n)) errors.push(`ratelimits "${n}" tidak ada.`);
const wf = w.assets?.run_worker_first || []; for (const p of ['/admin/*', '/api/*', '/media/*', '/sitemap.xml', '/robots.txt', '/contact/*', '/favicon.ico', '/ads.txt', '/terms/*', '/editorial/*']) if (!wf.includes(p)) errors.push(`assets.run_worker_first harus memuat ${p}.`);
if (!v.TURNSTILE_SITE_KEY) warns.push('TURNSTILE_SITE_KEY kosong: formulir kontak dimatikan di produksi (fail-closed). Isi site key dan `wrangler secret put TURNSTILE_SECRET`.');
if (v.CSP_REPORT_ONLY === '1') warns.push('CSP_REPORT_ONLY masih "1" (hanya melapor).');
if (existsSync(join(root, 'web/public/admin'))) errors.push('web/public/admin ada: akan menimpa panel admin hasil build.');
// Tidak boleh ada secret/placeholder konten di repositori
for (const f of ['migrations/0002_seed_awal.sql']) if (/lorem ipsum|testimoni/i.test(read(f))) errors.push(`${f}: ada konten contoh.`);
const walk = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(join(d, e.name))) : [join(d, e.name)]));
for (const f of [...walk('worker'), ...walk('web/src')]) if (/(sk-[A-Za-z0-9]{20,}|BEGIN (RSA )?PRIVATE KEY|eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,})/.test(read(f))) errors.push(`${f}: tampak ada secret/token di kode.`);
if (!existsSync(join(root, 'migrations/0001_init.sql'))) errors.push('migrations/0001_init.sql tidak ada.');
for (const m of warns) console.warn('⚠', m); for (const m of errors) console.error('✗', m);
if (errors.length) { console.error(`\n${errors.length} galat — rilis dibatalkan.`); process.exit(1); } console.log('✓ check:release lulus');
