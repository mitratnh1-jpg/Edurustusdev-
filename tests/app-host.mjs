import ts from 'typescript';
import fs from 'fs';
import os from 'os';
import path from 'path';
const BUILD = process.env.SMOKE_BUILD;
const { default: w } = await import(BUILD + '/worker/index.js');
const H = await import(BUILD + '/worker/app-host.js');
const env = { ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'https://edu.rutusdev.com' };
const ctx = { waitUntil: (p) => p };
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const go = (host, p, init) => w.fetch(new Request(`https://${host}${p}`, init), env, ctx);
const APP = 'app.edu.rutusdev.com', WEB = 'edu.rutusdev.com';

let r = await go(APP, '/');
ok(r.status === 302 && r.headers.get('Location') === '/akun/', 'host app: / diarahkan ke /akun/');
for (const p of ['/admin/', '/admin', '/api/admin/x', '/donasi/', '/donasi', '/api/edu/plans']) { r = await go(APP, p); ok(r.status === 403, `host app: ${p} ditolak 403`); }
r = await go(APP, '/robots.txt');
ok(r.status === 200 && (await r.text()).includes('Disallow: /'), 'host app: robots.txt melarang indeks');
for (const p of ['/sitemap.xml', '/ads.txt', '/feed.xml']) { r = await go(APP, p); ok(r.status === 404, `host app: ${p} 404`); }
r = await go(APP, '/about/?x=1');
ok(r.status === 301 && r.headers.get('Location') === 'https://edu.rutusdev.com/about/?x=1', 'host app: halaman publik diarahkan ke web');
r = await go(APP, '/api/health');
ok(r.status === 200, 'host app: API tetap jalan');
r = await go(APP, '/favicon.ico');
ok(r.status === 301 && /noindex/.test(r.headers.get('X-Robots-Tag') || ''), 'host app: respons Worker diberi noindex');
r = await go(WEB, '/favicon.ico');
ok(r.status === 301 && !r.headers.get('X-Robots-Tag'), 'host web: respons tidak berubah');
r = await go(WEB, '/admin/');
ok(r.status === 401, 'host web: admin tetap minta login (tidak berubah)');
r = await go(WEB, '/api/edu/plans');
ok(r.status !== 403, 'host web: katalog paket tidak diblokir');

const req = (host) => new Request(`https://${host}/api/edu/me`);
ok(H.okOrigin(env, req(APP), 'https://app.edu.rutusdev.com'), 'origin app diterima di host app');
ok(H.okOrigin(env, req(APP), 'https://edu.rutusdev.com'), 'origin web diterima di host app');
ok(!H.okOrigin(env, req(WEB), 'https://app.edu.rutusdev.com'), 'origin app ditolak di host web');
ok(!H.okOrigin(env, req(APP), 'https://jahat.example'), 'origin asing ditolak');
r = await go(APP, '/api/edu/me', { headers: { Origin: 'https://jahat.example' } });
ok(r.status === 403, 'host app: API edu menolak origin asing');

const src = fs.readFileSync(new URL('../web/src/lib/appMode.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appmode-'));
const load = async (hostname, search, store = {}) => {
  const f = path.join(dir, `m${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, js);
  const cls = new Set();
  globalThis.location = { hostname, search };
  globalThis.sessionStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
  globalThis.document = { documentElement: { classList: { add: c => cls.add(c) } } };
  const m = await import(f);
  return { v: m.isApp(), again: m.isApp(), cls, store };
};
let m = await load('app.edu.rutusdev.com', '');
ok(m.v && m.again && m.cls.has('edu-app'), 'isApp: host app benar dan di-cache');
m = await load('edu.rutusdev.com', '?app=1');
ok(!m.v && !m.cls.has('edu-app'), 'isApp: host web tetap web walau ?app=1');
m = await load('localhost', '?app=1');
ok(m.v && m.store['edu.app'] === '1', 'isApp: localhost dengan ?app=1');
m = await load('localhost', '', { 'edu.app': '1' });
ok(m.v, 'isApp: localhost mengingat mode app di sesi');
m = await load('localhost', '?app=0', { 'edu.app': '1' });
ok(!m.v, 'isApp: ?app=0 mematikan mode app');
fs.rmSync(dir, { recursive: true, force: true });

console.log(fail ? `\n${fail} GAGAL` : '\nAPP: SEMUA LULUS');
process.exit(fail ? 1 : 0);
