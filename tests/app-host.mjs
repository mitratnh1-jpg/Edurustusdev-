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
{ const t = await r.text(); ok(r.status === 200 && t.includes('Disallow: /') && t.indexOf('Allow: /.well-known/assetlinks.json') > -1 && t.indexOf('Allow: /.well-known/assetlinks.json') < t.indexOf('Disallow: /'), 'host app: robots.txt melarang indeks kecuali assetlinks.json'); }
ok(H.appGuard(env, new URL('https://app.edu.rutusdev.com/.well-known/assetlinks.json')) === null, 'host app: assetlinks.json tidak diarahkan');
{
  globalThis.HTMLRewriter = class { constructor() { this.h = []; } on(s, h) { this.h.push([s, h]); return this; } transform(res) { const self = this; return new Response(new ReadableStream({ async start(c) { let t = await res.text(); for (const [sel, h] of self.h) { if (sel === 'head') { let add = ''; h.element({ append: (x) => { add += x; } }); t = t.replace('</head>', add + '</head>'); } else { const m = /^script\[src(\^|\*)="([^"]+)"\]$/.exec(sel); if (!m) throw new Error('selektor tak dikenal ' + sel); t = t.replace(/<script\b[^>]*\bsrc="([^"]*)"[^>]*><\/script>/g, (all, src) => { if (m[1] === '^' ? !src.startsWith(m[2]) : !src.includes(m[2])) return all; let gone = false; h.element({ remove: () => { gone = true; } }); return gone ? '' : all; }); } } c.enqueue(new TextEncoder().encode(t)); c.close(); } }), res); } };
  const HTML = '<!doctype html><html><head><title>x</title><script src="/visit.js" defer></script><script src="/bot-fab.js" defer></script><script src="https://static.cloudflareinsights.com/beacon.min.js" defer></script></head><body></body></html>';
  const CSP = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; manifest-src 'self'", CSP_APP = "default-src 'self'; script-src 'self'; connect-src 'self'; manifest-src 'self'";
  const e2 = { ...env, ASSETS: { fetch: async () => new Response(HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP, 'Cache-Control': 'no-cache', 'Permissions-Policy': 'camera=(), payment=(), usb=()' } }) } };
  const g2 = (host, p) => w.fetch(new Request(`https://${host}${p}`), e2, ctx);
  for (const p of ['/akun/', '/akun', '/akun/index.html']) {
    r = await g2(APP, p); const t = await r.text();
    ok(r.status === 200 && t.includes('<link rel="manifest" href="/manifest.webmanifest">') && t.includes('name="theme-color"') && r.headers.get('Content-Security-Policy') === CSP_APP && r.headers.get('Cache-Control') === 'no-cache' && /noindex/.test(r.headers.get('X-Robots-Tag') || ''), `host app: ${p} memuat manifest statis, header aset utuh`);
    ok(!t.includes('bot-fab.js') && !t.includes('visit.js') && !t.includes('cloudflareinsights') && t.includes('<title>x</title>'), `host app: ${p} tanpa chatbot, hitungan kunjungan, dan Web Analytics`);
    ok(r.headers.get('Permissions-Policy') === 'camera=(), payment=(self), usb=()', `host app: ${p} mengizinkan PaymentRequest dari halaman sendiri (Google Play Billing)`);
    r = await g2(WEB, p);
    ok(r.headers.get('Permissions-Policy') === 'camera=(), payment=(), usb=()', `host web: ${p} tetap memblokir PaymentRequest`);
    ok((await r.text()) === HTML && r.headers.get('Content-Security-Policy') === CSP && !r.headers.get('X-Robots-Tag'), `host web: ${p} tetap tanpa manifest, tidak berubah`);
  }
  delete globalThis.HTMLRewriter;
}
for (const p of ['/api/public/visit', '/api/public/event']) {
  const hit = [], e3 = { ...env, DB: { prepare: () => { hit.push(1); throw new Error('DB tidak boleh dipakai'); } } };
  r = await w.fetch(new Request(`https://${APP}${p}`, { method: 'POST', headers: { Origin: 'https://' + APP, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: '/akun/', name: 'tool_workflow_started', ref: 'x' }) }), e3, ctx);
  ok(r.status === 204 && !hit.length, `host app: ${p} tidak mencatat apa pun`);
}
for (const p of ['/sitemap.xml', '/ads.txt', '/feed.xml']) { r = await go(APP, p); ok(r.status === 404, `host app: ${p} 404`); }
r = await go(APP, '/about/?x=1');
ok(r.status === 301 && r.headers.get('Location') === 'https://edu.rutusdev.com/about/?x=1', 'host app: halaman publik diarahkan ke web');
for (const p of ['/s/abcdef123456', '/s/abcdef123456/?x=1']) { r = await go(APP, p); ok(r.status === 301 && r.headers.get('Location') === 'https://edu.rutusdev.com' + p, `host app: ${p} dibuka di situs web, bukan di dalam app`); }
{
  const HTML = '<!doctype html><html><body><h1>LKPD Pecahan</h1></body></html>', asked = [];
  const DB = { prepare: () => ({ bind: id => ({ first: async () => id === 'abcdef123456' ? { title: 'LKPD <Pecahan>' } : null }) }) };
  const e3 = { ...env, DB, MEDIA: { async get(k) { asked.push(k); return k === 'edu/pages/abcdef123456.html' ? { body: new TextEncoder().encode(HTML) } : null; } } };
  r = await w.fetch(new Request(`https://${WEB}/s/abcdef123456`), e3, ctx); const bk = await r.text();
  ok(r.status === 200 && bk.includes('<title>LKPD &lt;Pecahan&gt;</title>') && !asked.length && r.headers.get('X-Frame-Options') === 'DENY', 'host web: /s/ membuka pembungkus dengan judul yang di-escape');
  r = await w.fetch(new Request(`https://${WEB}/s/abcdef123456/isi`), e3, ctx); const t = await r.text();
  ok(r.status === 200 && /text\/html/.test(r.headers.get('Content-Type') || '') && t.includes('<body><h1>LKPD Pecahan</h1></body></html>') && !t.includes('/lapor/') && bk.includes('href="https://edu.rutusdev.com/lapor/?h=abcdef123456"') && /sandbox allow-scripts/.test(r.headers.get('Content-Security-Policy') || '') && asked[0] === 'edu/pages/abcdef123456.html', 'host web: /s/ID/isi disajikan langsung (200, isi guru utuh, tautan lapor, CSP sandbox)');
  r = await w.fetch(new Request(`https://${WEB}/s/zzzzzzzzzzzz`), e3, ctx);
  ok(r.status === 404, 'host web: /s/ yang tidak ada → 404');
}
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

{
  const PUB = new URL('../web/public/', import.meta.url);
  const man = JSON.parse(fs.readFileSync(new URL('manifest.webmanifest', PUB), 'utf8'));
  ok(man.start_url === '/akun/' && man.display === 'standalone' && man.short_name === 'Hadir Guru' && man.theme_color === '#0369A1', 'PWA: manifest Hadir Guru standalone');
  ok(['192x192', '512x512'].every(z => man.icons.some(i => i.sizes === z && i.purpose === 'maskable' && fs.existsSync(new URL('.' + i.src, PUB)))), 'PWA: ikon maskable 192 dan 512 ada');
  const al = JSON.parse(fs.readFileSync(new URL('.well-known/assetlinks.json', PUB), 'utf8'));
  ok(Array.isArray(al) && al[0].target.namespace === 'android_app' && Array.isArray(al[0].target.sha256_cert_fingerprints), 'PWA: assetlinks.json valid');
  const hd = fs.readFileSync(new URL('_headers', PUB), 'utf8');
  { const alamat = /apiUrl: '(https:[^']+)'/.exec(fs.readFileSync(new URL('tools/sadira/pro/config.js', PUB), 'utf8'))[1], semua = [...hd.matchAll(/https:\/\/[^\s;]*supabase\.co/g)].map(x => x[0]); ok(semua.length >= 10 && semua.every(x => x === alamat), 'izin sambungan halaman hanya ke alamat database proyek yang dipakai config.js'); }
  ok(/\/\.well-known\/assetlinks\.json\n  Content-Type: application\/json/.test(hd), 'PWA: assetlinks.json disajikan application/json');
  const akunCsp = hd.split('\n/akun*\n')[1].split('\n')[1];
  ok(/worker-src 'self'/.test(akunCsp) && hd.split('\n').filter(l => /^  Content-Security-Policy:.*worker-src 'self'/.test(l)).length === 3 && /\n\/game\/greenway-3d\/\*\n  ! Content-Security-Policy\n  Content-Security-Policy:[^\n]*worker-src 'self' blob:/.test(hd), 'PWA: worker-src self hanya untuk /akun*, Worksheet Studio, dan game Godot Greenway 3D');
  const sw = fs.readFileSync(new URL('akun/sw.js', PUB), 'utf8');
  const NEVER = new RegExp(sw.match(/const NEVER = \/(.+)\/;/)[1]), STATIC = new RegExp(sw.match(/const STATIC = \/(.+)\/;/)[1]);
  ok(['/api/edu/me', '/media/edu/x.webp', '/s/abc', '/admin/', '/donasi/'].every(x => NEVER.test(x)), 'PWA: service worker tidak menyimpan /api, /media, /s, admin, donasi');
  ok(STATIC.test('/assets/a-1.js') && STATIC.test('/edu-head.css') && !STATIC.test('/tools/hadir/') && !STATIC.test('/api/x.js'), 'PWA: service worker hanya menyimpan aset statis');
  ok(/r\.method !== 'GET'/.test(sw) && /u\.origin !== location\.origin/.test(sw), 'PWA: hanya GET dari asal sendiri (respons database cloud tidak disimpan)');
  const am = fs.readFileSync(new URL('../web/src/lib/appMode.ts', import.meta.url), 'utf8');
  ok(/export function installApp\(\): void \{\n  if \(!isApp\(\)\) return;/.test(am), 'PWA: manifest dan service worker hanya dipasang di mode app');
}

{
  const src = fs.readFileSync(new URL('../web/src/lib/tanggal.ts', import.meta.url), 'utf8');
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const T = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
  ok(T.tglPanjang('2026-12-17') === '17 Desember 2026', 'Tanggal: format panjang Indonesia');
  ok(T.tglPanjang('2026-12-17', true) === 'Kamis, 17 Desember 2026', 'Tanggal: dengan nama hari');
  ok(T.tglPendek('2026-01-05') === '5 Jan 2026', 'Tanggal: format pendek');
  ok(T.tglAngka('2026-01-05') === '05-01-2026', 'Tanggal: format angka tanggal-bulan-tahun');
  ok(T.tglPanjang('2026-12-16T18:30:00Z') === '17 Desember 2026', 'Tanggal: waktu UTC dibaca sebagai WIB');
  ok(T.tglPanjang('bukan tanggal') === 'bukan tanggal' && T.tglAngka('') === '-', 'Tanggal: isian tak dikenal tidak dirusak');
  ok(/^\d{4}-\d{2}-\d{2}$/.test(T.hariIniIso()), 'Tanggal: hari ini untuk isian disimpan dalam format data');
}

{
  const src = f => fs.readFileSync(new URL('../web/src/' + f, import.meta.url), 'utf8');
  ok(/canOpen = [^\n]*!\(a\.slug === 'game-studio' && isApp\(\)\)/.test(src('akun/lib.ts')), 'Game Studio: ruang kerja app tidak membuka Game Studio');
  ok(/app && t\.app === 'game-studio'/.test(src('akun/Pustaka.tsx')) && /\(app \? \[\] : game\)/.test(src('akun/Pustaka.tsx')), 'Game Studio: Library Template di app tanpa kartu game');
  ok(/if \(isApp\(\)\) \{\s*try \{ window\.top!\.location\.replace\('\/akun\/#ruang'\)/.test(src('game-studio/main.tsx')), 'Game Studio: /tools/game-studio/ di host app dialihkan ke ruang kerja');
}
{
  const ec = fs.readFileSync(new URL('../web/public/edu-cloud.js', import.meta.url), 'utf8'), cc = fs.readFileSync(new URL('../web/public/edu-cloud.css', import.meta.url), 'utf8');
  const n = (ec.match(/^    \['[^']+', '[^']+', SV \+ '<rect/gm) || []).length;
  ok(n === 5 && /h\('summary', \{ text: 'Cara murid mengerjakan \(5 langkah\)' \}\)/.test(ec), 'Tautan murid: panduan lipat 5 langkah bergambar');
  ok(/alurMurid\(\), rbox, make/.test(ec) && /edu\.alur\.murid/.test(ec) && /\.edc-alur\{/.test(cc), 'Tautan murid: panduan di atas kartu, status buka/tutup tersimpan');
}
console.log(fail ? `\n${fail} GAGAL` : '\nAPP: SEMUA LULUS');
process.exit(fail ? 1 : 0);
