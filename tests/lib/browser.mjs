import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const require = createRequire((process.env.PLAYWRIGHT_MODULES || process.cwd() + '/node_modules') + '/');
export const { chromium } = require('playwright');
export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const DIST = path.join(ROOT, 'web/dist') + '/';
if (!process.env.APP_NO_BUILD || !fs.existsSync(DIST + 'tools/hadir/index.html')) execSync('npx vite build web', { cwd: ROOT, stdio: 'ignore' });

const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' });
  r.end(fs.readFileSync(f));
}).listen(0);
export const ORIGIN = `http://localhost:${srv.address().port}`;
export const tutup = () => srv.close();
export const API = fs.readFileSync(DIST + 'tools/sadira/pro/config.js', 'utf8').match(/apiUrl:\s*'([^']+)'/)[1];
const REF = new URL(API).hostname.split('.')[0];

let gagal = 0;
export const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };
export const selesai = async b => { await b.close(); tutup(); console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus'); process.exit(gagal ? 1 : 0); };

export const UID = '11111111-1111-4111-8111-111111111111';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 36000;
export const sesi = {
  access_token: b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UID, role: 'authenticated', exp }) + '.c2ln',
  refresh_token: 'r', token_type: 'bearer', expires_in: 36000, expires_at: exp,
  user: { id: UID, email: 'guru@uji.invalid', aud: 'authenticated', role: 'authenticated', created_at: new Date(0).toISOString(), app_metadata: {}, user_metadata: { full_name: 'Guru Uji' } },
};
const SEMUA = ['hadir', 'lesson-planner', 'learning-media-studio', 'assessment-studio', 'quiz-studio', 'worksheet-studio', 'game-studio'];
const kelak = new Date(Date.now() + 40 * 864e5).toISOString();
export const ME = {
  email: 'guru@uji.invalid', plans: [], orders: [], schools: [], memberships: [], hadir_students: 0, trial: null,
  entitlement: { status: 'active', plan: 'guru', plan_name: 'PRO Guru', features: SEMUA, docs_limit: 50, storage_mb: 1000, submissions_month: 2000, valid_until: kelak, items: [{ plan: 'guru', name: 'PRO Guru', kind: 'bundle', features: SEMUA, ends_at: kelak }] },
};

const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };

export async function guru(b, { lebar = 1300, tinggi = 850, db = {}, maks = 1000, jeda = 0, init, gagalHapus, gangguan, konteks = {} } = {}) {
  const c = await b.newContext({ viewport: { width: lebar, height: tinggi }, serviceWorkers: 'block', acceptDownloads: true, ...konteks });
  await c.addInitScript(([k, v, a]) => { localStorage.setItem(k, v); localStorage.setItem('edu.ai-notice', '1'); localStorage.setItem('edu.alur', a); }, [`sb-${REF}-auth-token`, JSON.stringify(sesi), JSON.stringify(SEMUA)]);
  if (init) await c.addInitScript(init);
  const tulis = [];
  db.teaching_schedules ||= [{ id: '44444444-4444-4444-8444-444444444441', class_id: KID, hari: 1, jam_mulai: '07:00:00', jam_selesai: '08:20:00', kelas: 'VII A', mapel: 'Matematika', ruang: '', catatan: '' }];
  db.profiles ||= [{ id: UID, full_name: 'Guru Uji', email: 'guru@uji.invalid', nama_sekolah: 'Sekolah Uji' }];
  await c.route(u => !u.href.startsWith(ORIGIN) && !u.href.startsWith(API), x => x.fulfill({ body: '' }));
  await c.route(API + '/**', async r => {
    const q = r.request(), u = new URL(q.url()), m = q.method(), t = u.pathname.split('/').pop();
    const J = (x, s = 200, h = {}) => r.fulfill({ status: s, contentType: 'application/json', headers: { ...HEAD, ...h }, body: JSON.stringify(x) });
    if (m === 'OPTIONS') return J({});
    if (jeda) await new Promise(z => setTimeout(z, jeda));
    const rusak = gangguan?.(m, t, u);
    if (rusak) {
      tulis.push({ m, t, rusak });
      if (rusak === 'putus') return r.abort('internetdisconnected');
      if (rusak === '500') return J({ message: 'galat uji' }, 500);
      if (rusak === '401') return J({ code: 'PGRST303', message: 'JWT expired' }, 401);
      if (rusak === 'rusak') return r.fulfill({ status: 200, contentType: 'text/html', headers: HEAD, body: '<html>masuk ke wifi</html>' });
      if (rusak === 'diam') return;
      return J({ code: rusak, message: 'Ditolak oleh uji.' }, rusak === '42501' ? 403 : 400);
    }
    if (u.pathname.includes('/rpc/edu_me')) return J(ME);
    if (u.pathname.includes('/auth/v1/user')) return J(sesi.user);
    if (u.pathname.includes('/auth/v1/logout')) return r.fulfill({ status: 204, headers: HEAD });
    if (u.pathname.includes('/rpc/')) return J({});
    const isi = (db[t] ||= []);
    const satu = /vnd\.pgrst\.object/.test(q.headers().accept || '');
    if (m === 'GET' || m === 'HEAD') {
      let baris = isi;
      for (const [k, v] of u.searchParams) if (v.startsWith('eq.')) baris = baris.filter(x => x[k] === undefined || String(x[k]) === v.slice(3)); else if (v.startsWith('in.(')) { const s = new Set(v.slice(4, -1).split(',').map(x => x.replace(/"/g, ''))); baris = baris.filter(x => s.has(String(x[k]))); }
      const n = baris.length, dari = Number(u.searchParams.get('offset') || 0), banyak = Math.min(maks, Number(u.searchParams.get('limit') || maks));
      const h = { 'content-range': (n ? `${dari}-${Math.min(n, dari + banyak) - 1}` : '*') + '/' + n };
      if (m === 'HEAD') return r.fulfill({ status: 200, headers: { ...HEAD, ...h } });
      const hal = baris.slice(dari, dari + banyak);
      return satu ? (hal[0] ? J(hal[0]) : J({ code: 'PGRST116' }, 406)) : J(hal, 200, h);
    }
    if (m === 'DELETE') {
      const syarat = [...u.searchParams].filter(([, v]) => /^(eq\.|in\.\()/.test(v)).map(([k, v]) => [k, new Set(v.startsWith('eq.') ? [v.slice(3)] : v.slice(4, -1).split(',').map(x => x.replace(/"/g, '')))]);
      if (gagalHapus?.(t, u)) { tulis.push({ m, t, gagal: true }); return r.abort(); }
      const buang = isi.filter(x => syarat.length && syarat.every(([k, s]) => s.has(String(x[k]))));
      tulis.push({ m, t, id: buang[0]?.id, ids: buang.map(x => x.id) });
      db[t] = isi.filter(x => !buang.includes(x));
      return J([]);
    }
    const kirim = [].concat(q.postDataJSON());
    tulis.push({ m, t, isi: kirim });
    if (m === 'PATCH') { const id = (u.searchParams.get('id') || '').slice(3); isi.forEach(x => { if (x.id === id) Object.assign(x, kirim[0]); }); return J([]); }
    for (const x of kirim) { const i = isi.findIndex(y => y.id === x.id || (t === 'grades' && y.student_id === x.student_id) || (t === 'attendance_records' && y.student_id === x.student_id && y.session_id === x.session_id)); if (i >= 0) isi[i] = { ...isi[i], ...x }; else isi.push(x); }
    return J(satu ? kirim[0] : kirim, 201);
  });
  await c.route(ORIGIN + '/api/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ entitlement: ME.entitlement, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } }) }));
  const p = await c.newPage(), galat = [];
  p.on('pageerror', e => galat.push(e.message));
  return { c, p, tulis, db, galat };
}

export const KID = '22222222-2222-4222-8222-222222222222';
export const kelasUji = () => [{ id: KID, user_id: UID, nama_kelas: 'VII A', tingkat: 'VII', jurusan: '', tahun_ajaran: '2026/2027', semester: 'Ganjil', mapel: 'Matematika', kkm: 75, formatif_count: 3, tp_titles: {} }];
export const muridUji = n => Array.from({ length: n }, (_, i) => ({ id: `33333333-3333-4333-8333-${String(i + 1).padStart(12, '0')}`, user_id: UID, nisn: String(i + 1).padStart(10, '0'), no_urut: i + 1, nama: 'Murid Uji ' + (i + 1), gender: 'L', class_id: KID, kontak_ortu: '', catatan: '' }));
export async function bukaTab(p, nama) {
  await p.goto(ORIGIN + '/tools/hadir/', { waitUntil: 'load' });
  await p.getByRole('button', { name: 'Buka menu' }).waitFor({ timeout: 20000 });
  await p.getByRole('button', { name: 'Buka menu' }).click();
  await p.getByRole('button', { name: nama }).last().click();
}
