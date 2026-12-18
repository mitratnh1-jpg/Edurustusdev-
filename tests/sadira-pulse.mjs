const BUILD = process.env.SMOKE_BUILD;
const { default: w } = await import(BUILD + '/worker/index.js');
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co', PUB = 'sb_publishable_abcdefghijklmnopqrstuvwx', SECRET = 'sb_secret_abcdefghijklmnopqrstuvwxyz';
const store = new Map();
globalThis.caches = { default: { async match(r) { const x = store.get(r.url); return x && x.until > Date.now() ? new Response(x.body) : undefined; }, async put(r, res) { const m = /max-age=(\d+)/.exec(res.headers.get('Cache-Control') || ''); store.set(r.url, { body: await res.text(), until: Date.now() + Number(m ? m[1] : 0) * 1000 }); } } };
let rl = 0, limitOn = false;
const env = { ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'https://edu.rutusdev.com', SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: SECRET, SADIRA_PUBLIC_KEY: PUB, RATE_LIMITER_PULSE: { async limit() { rl++; return { success: !limitOn } } } };
const pending = [];
const ctx = { waitUntil: (p) => pending.push(p) };
let calls = [], failNext = false;
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (u === URLDB + '/rest/v1/rpc/public_session_pulse') {
    calls.push(init);
    await new Promise(r => setTimeout(r, 20));
    if (failNext) { failNext = false; return new Response('{}', { status: 500 }); }
    const id = JSON.parse(init.body).p_session_id;
    return new Response(JSON.stringify({ ok: true, status: 'open', v: calls.length, n: 3, waiting: [3], called: [2], serving: [1], id }), { headers: { 'Content-Type': 'application/json' } });
  }
  return new Response('not mocked', { status: 599 });
};
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const go = (q, host = 'edu.rutusdev.com', init) => w.fetch(new Request(`https://${host}/api/sadira/pulse${q}`, init), env, ctx);
const S1 = '11111111-1111-4111-8111-111111111111', S2 = '22222222-2222-4222-8222-222222222222';

let r = await go('?s=bukan-uuid'); ok(r.status === 400 && calls.length === 0, 'UUID tidak valid ditolak tanpa memanggil database');
r = await go('?s=' + S1, 'edu.rutusdev.com', { method: 'POST' }); ok(r.status === 405 && calls.length === 0, 'hanya GET');
r = await go('?s=' + S1); let j = await r.json();
ok(r.status === 200 && j.ok && j.waiting[0] === 3 && calls.length === 1, 'denyut pertama mengambil dari database');
const h = calls[0].headers;
ok(h.apikey === PUB && !h.Authorization && !JSON.stringify(calls[0]).includes(SECRET), 'memakai kunci publik, bukan kunci rahasia');
ok(r.headers.get('Cache-Control') === 'no-store' && /noindex/.test(r.headers.get('X-Robots-Tag') || ''), 'respons ke klien no-store dan noindex');
await Promise.all(pending);
for (let i = 0; i < 20; i++) await go('?s=' + S1);
ok(calls.length === 1, 'cache: 20 permintaan dalam 3 detik tidak memanggil database lagi');
r = await go('?s=' + S1.toUpperCase()); ok(calls.length === 1 && r.status === 200, 'cache: UUID huruf besar memakai kunci yang sama');
calls = [];
const many = await Promise.all(Array.from({ length: 300 }, () => go('?s=' + S2)));
ok(many.every(x => x.status === 200) && calls.length === 1, 'beban: 300 klien serentak pada satu sesi hanya 1 kueri database');
await new Promise(r => setTimeout(r, 3100));
calls = [];
r = await go('?s=' + S1); ok(calls.length === 1, 'cache kedaluwarsa setelah 3 detik lalu diambil ulang');
await Promise.all(pending);
calls = []; failNext = true;
r = await go('?s=33333333-3333-4333-8333-333333333333'); ok(r.status === 502 && r.headers.get('Retry-After') === '5', 'database gagal: 502 dengan Retry-After');
limitOn = true;
r = await go('?s=44444444-4444-4444-8444-444444444444'); ok(r.status === 429, 'pembatas per IP aktif');
limitOn = false;
r = await go('?s=' + S1, 'app.edu.rutusdev.com'); ok(r.status === 200, 'lolos host app');
r = await w.fetch(new Request('https://edu.rutusdev.com/api/sadira/pulse?s=' + S1), { ...env, SADIRA_PUBLIC_KEY: '' }, ctx); ok(r.status === 503, 'tanpa kunci publik: 503, tidak jatuh ke kunci rahasia');
console.log(fail ? `\n${fail} GAGAL` : '\nDENYUT: SEMUA LULUS'); process.exit(fail ? 1 : 0);
