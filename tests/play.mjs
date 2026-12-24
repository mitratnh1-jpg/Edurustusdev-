import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { fileURLToPath } from 'node:url';
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0025_edu_pro_cloud']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`, 'utf8'));
const stmt = (sql, args = []) => ({ sql, args, bind(...a) { return stmt(sql, a); },
  async all() { return { results: db.prepare(sql).all(...args), meta: {} }; },
  async first() { return db.prepare(sql).get(...args) ?? null; },
  async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; } });
const DB = { prepare: (s) => stmt(s), async batch(list) { return Promise.all(list.map(s => /^\s*select/i.test(s.sql) ? s.all() : s.run().then(() => ({ results: [] })))); } };
const URLDB = 'https://abcdefghijklmnopqrst.supabase.co', PKG = 'com.rutusdev.edu.hadir';
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const pem = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await crypto.subtle.exportKey('pkcs8', kp.privateKey)).toString('base64').match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----\n';
const SA = JSON.stringify({ client_email: 'play@proyek.iam.gserviceaccount.com', private_key: pem });
const SUREL = 'dorong@proyek.iam.gserviceaccount.com', TUJU = 'http://localhost:8787/api/edu/play/rtdn', CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
const base = { DB, MEDIA: {}, ASSETS: { fetch: async () => new Response('asset') }, ALLOWED_ORIGIN: 'http://localhost:8787', SADIRA_DB_URL: URLDB, SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz' };
const env = { ...base, PLAY_SA_JSON: SA, PLAY_PUSH_EMAIL: SUREL, PLAY_PACKAGE: PKG };
const ctx = { waitUntil: (p) => p };
const { default: w } = await import(process.env.SMOKE_BUILD + '/worker/index.js');

const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (sub) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1' }) + '.c2lnbmF0dXJl';
const T1 = jwt(U1), T2 = jwt(U2);
const sha = async (s) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).toString('hex');
const future = new Date(Date.now() + 30 * 864e5).toISOString();
const INTENT = '33333333-3333-4333-8333-333333333333';
const play = {}, owners = {}, applies = [], acks = [], rpcBodies = [];
let googleDown = false, tokenCalls = 0, assertion = '';
const subOf = (o) => ({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', startTime: new Date().toISOString(), acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING', latestOrderId: 'GPA.1234', lineItems: [{ productId: 'hadir_pro_guru', expiryTime: future, autoRenewingPlan: { autoRenewEnabled: true }, offerDetails: { basePlanId: 'bulanan' } }], ...o });
globalThis.fetch = async (u, init = {}) => {
  u = String(u);
  if (u === CERTS) { certs++; return kunciMati ? new Response('{}', { status: 500 }) : Response.json({ keys: [{ ...(await crypto.subtle.exportKey('jwk', kg.publicKey)), kid: 'g1', alg: 'RS256', use: 'sig' }] }); }
  if (u === URLDB + '/auth/v1/user') { const t = (init.headers.Authorization || '').slice(7); return t === T1 ? Response.json({ id: U1 }) : t === T2 ? Response.json({ id: U2 }) : new Response('{}', { status: 401 }); }
  if (u === URLDB + '/rest/v1/rpc/server_edu') return Response.json({ status: 'active', plan: 'guru', features: ['hadir'], docs_limit: 1, storage_mb: 1, submissions_month: 1 });
  if (u === URLDB + '/rest/v1/rpc/server_play') {
    rpcBodies.push(init.body); const b = JSON.parse(init.body), a = b.p_args;
    if (b.p_action === 'config') return Response.json({ on: true, products: [{ id: 'hadir_pro_guru', plan: 'guru', name: 'PRO Guru', billing: 'auto' }], mine: [] });
    if (b.p_action === 'ack') return Response.json({ ok: true });
    if (b.p_action === 'intent') return a.product_id === 'hadir_pro_guru' ? Response.json({ ok: true, intent: INTENT, expires_at: future }) : Response.json({ ok: false, error: 'product' });
    applies.push(a);
    if (owners[a.token_hash] && a.user_id && owners[a.token_hash] !== a.user_id) return Response.json({ ok: false, error: 'owner' });
    if (!owners[a.token_hash] && !a.user_id) return Response.json({ ok: false, error: 'unknown' });
    if (!owners[a.token_hash] && a.intent !== INTENT) return Response.json({ ok: false, error: 'intent' });
    owners[a.token_hash] ||= a.user_id;
    const live = ['active', 'grace', 'canceled'].includes(a.state);
    return Response.json({ ok: true, access: live, state: a.state, ends_at: a.ends_at, user_id: owners[a.token_hash], acknowledged: a.acknowledged });
  }
  if (u === 'https://oauth2.googleapis.com/token') { tokenCalls++; assertion = new URLSearchParams(init.body).get('assertion'); return Response.json({ access_token: 'ya29.uji', expires_in: 3600 }); }
  const pre = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PKG + '/purchases/';
  if (u.startsWith(pre)) {
    if (init.headers.Authorization !== 'Bearer ya29.uji') return new Response('{}', { status: 401 });
    if (googleDown) return new Response('{}', { status: 500 });
    const rest = u.slice(pre.length);
    if (rest.endsWith(':acknowledge')) { acks.push(rest); return Response.json({}); }
    const t = decodeURIComponent(rest.replace('subscriptionsv2/tokens/', ''));
    return play[t] ? Response.json(play[t]) : new Response('{}', { status: 404 });
  }
  return new Response('not mocked', { status: 599 });
};

const call = (path, init = {}, e = env) => w.fetch(new Request('http://localhost:8787' + path, init), e, ctx);
const verify = (t, body) => call('/api/edu/play/verify', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const [kg, kgLain] = await Promise.all([1, 2].map(() => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])));
let certs = 0, kunciMati = true;
const cap = async (ubah = {}, k = kg, head = {}) => {
  const t = Math.floor(Date.now() / 1000), h = b64({ alg: 'RS256', kid: 'g1', typ: 'JWT', ...head }) + '.' + b64({ iss: 'https://accounts.google.com', aud: TUJU, email: SUREL, email_verified: true, sub: '1', iat: t, exp: t + 3600, ...ubah });
  return h + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k.privateKey, Buffer.from(h))).toString('base64url');
};
const push = async (n, token, pkg = PKG, e = env, q = '') => call('/api/edu/play/rtdn' + q, { method: 'POST', headers: token === '' ? {} : { Authorization: 'Bearer ' + (token ?? await cap()) }, body: JSON.stringify({ message: { data: Buffer.from(JSON.stringify({ packageName: pkg, ...n })).toString('base64') }, subscription: 'projects/x/subscriptions/y' }) }, e);
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

let r = await call('/api/edu/play/config', { headers: { Authorization: 'Bearer ' + T1 } }, base); let j = await r.json();
ok(r.status === 200 && j.on === false && j.products.length === 0, 'tanpa kunci layanan Google: Play Billing mati');
r = await call('/api/edu/play/verify', { method: 'POST', body: '{}' }, base); ok(r.status === 401, 'verifikasi tanpa sesi ditolak');
r = await call('/api/edu/play/config', { headers: { Authorization: 'Bearer ' + T1 } }); j = await r.json();
ok(j.on === true && j.package === PKG && j.products[0].id === 'hadir_pro_guru' && /^[0-9a-f]{64}$/.test(j.account), 'config: produk dari database, tanpa harga');
ok(!JSON.stringify(j).includes('price'), 'config tidak memuat harga web');

r = await verify(T1, { token: 'pendek' }); ok(r.status === 400, 'token tidak valid ditolak');
const TP = 'tokenpending' + 'x'.repeat(30); play[TP] = subOf({ subscriptionState: 'SUBSCRIPTION_STATE_PENDING' });
r = await verify(T1, { token: TP, product: 'hadir_pro_guru', intent: INTENT }); j = await r.json();
ok(r.status === 200 && j.access === false && acks.length === 0, 'pembayaran pending tidak membuka PRO dan tidak di-acknowledge');
const [, sig] = [assertion.split('.')[0], assertion.split('.')[2]];
const pub = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', kp.publicKey, Buffer.from(sig, 'base64url'), new TextEncoder().encode(assertion.split('.').slice(0, 2).join('.')));
ok(pub && JSON.parse(Buffer.from(assertion.split('.')[1], 'base64url')).scope === 'https://www.googleapis.com/auth/androidpublisher', 'JWT akun layanan ditandatangani RS256 dengan scope androidpublisher');

const TA = 'tokenaktif' + 'y'.repeat(30); play[TA] = subOf();
r = await verify(T1, { token: TA, product: 'hadir_pro_guru' }); j = await r.json();
ok(r.status === 409 && j.error === 'intent' && acks.length === 0, 'token tanpa niat beli tidak dihubungkan otomatis');
r = await verify(T1, { token: TA, product: 'hadir_pro_guru', intent: 'bukan-uuid' }); ok(r.status === 400, 'niat beli tidak valid ditolak');
r = await call('/api/edu/play/intent', { method: 'POST', headers: { Authorization: 'Bearer ' + T1, 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'hadir_pro_guru' }) }); j = await r.json();
ok(r.status === 200 && j.intent === INTENT && JSON.parse(rpcBodies.at(-1)).p_args.user_id === U1, 'niat beli dibuat untuk akun yang masuk');
r = await call('/api/edu/play/intent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'hadir_pro_guru' }) }); ok(r.status === 401, 'niat beli tanpa sesi ditolak');
r = await call('/api/edu/play/intent', { method: 'POST', headers: { Authorization: 'Bearer ' + T1, 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'hadir_sekolah' }) }); ok(r.status === 400, 'niat beli produk yang tidak dijual ditolak');
r = await verify(T1, { token: TA, product: 'hadir_pro_guru', intent: INTENT }); j = await r.json();
ok(r.status === 200 && j.access === true && j.entitlement.plan === 'guru', 'pembelian aktif diverifikasi server lalu PRO terbuka');
ok(acks.length === 1 && acks[0] === 'subscriptions/hadir_pro_guru/tokens/' + TA + ':acknowledge', 'pembelian di-acknowledge oleh server');
const last = applies.at(-1);
ok(last.token_hash === await sha(TA) && last.state === 'active' && last.auto_renew === true && last.base_plan_id === 'bulanan' && last.user_id === U1, 'database menerima hash token, status, dan pemilik');
ok(!rpcBodies.some(x => x.includes(TA)), 'token mentah tidak dikirim ke database');
ok(tokenCalls === 1, 'token akses Google dipakai ulang');

r = await verify(T2, { token: TA, product: 'hadir_pro_guru' }); j = await r.json();
ok(r.status === 409 && j.error === 'owner', 'token milik akun lain ditolak');
r = await verify(T1, { token: TA, product: 'produk_lain' }); ok(r.status === 400, 'produk tidak cocok ditolak');
const TO = 'tokenobf' + 'z'.repeat(30); play[TO] = subOf({ externalAccountIdentifiers: { obfuscatedExternalAccountId: 'bukan-akun-ini' } });
r = await verify(T1, { token: TO }); ok(r.status === 409, 'pengenal akun Play yang berbeda ditolak');
r = await verify(T1, { token: 'tokenhilang' + 'q'.repeat(30) }); ok(r.status === 400, 'token yang tidak dikenal Google ditolak');
googleDown = true; r = await verify(T1, { token: TA }); ok(r.status === 503, 'Google tidak bisa dihubungi: 503, PRO tidak dibuka'); googleDown = false;

const PERPANJANG = { subscriptionNotification: { notificationType: 2, purchaseToken: TA, subscriptionId: 'hadir_pro_guru' } }, awalUji = applies.length, tt = Math.floor(Date.now() / 1000);
r = await push(PERPANJANG); ok(r.status === 503, 'RTDN saat kunci Google tidak terbaca dibalas 503 agar dikirim ulang'); kunciMati = false;
const jamAsli = Date.now; Date.now = () => jamAsli() + 61_000;
const palsu = {
  'tanpa tanda tangan': '', 'rahasia lama di alamat': '', 'kunci lain': await cap({}, kgLain), 'isi diubah': (await cap()).replace(/\.[^.]+\./, '.' + b64({ iss: 'https://accounts.google.com', aud: TUJU, email: SUREL, email_verified: true, iat: tt, exp: tt + 9999 }) + '.'),
  'akun layanan lain': await cap({ email: 'lain@proyek.iam.gserviceaccount.com' }), 'surel belum terverifikasi': await cap({ email_verified: false }), 'tujuan lain': await cap({ aud: 'https://lain.invalid/api/edu/play/rtdn' }), 'tujuan berupa daftar': await cap({ aud: [TUJU] }),
  'penerbit lain': await cap({ iss: 'https://jahat.invalid' }), 'kedaluwarsa': await cap({ exp: tt - 5 }), 'tanpa masa berlaku': await cap({ exp: undefined }), 'terbit di masa depan': await cap({ iat: tt + 9000 }),
  'alg none': b64({ alg: 'none', kid: 'g1' }) + '.' + b64({ iss: 'https://accounts.google.com', aud: TUJU, email: SUREL, email_verified: true, iat: tt, exp: tt + 3600 }) + '.x', 'kid tidak dikenal': await cap({}, kg, { kid: 'g9' }), 'bukan JSON': 'a.b.c',
};
for (const [n, t] of Object.entries(palsu)) { r = await push(PERPANJANG, t, PKG, env, n.startsWith('rahasia') ? '?token=rtdn-rahasia-uji-0123456789abcdef' : ''); ok(r.status === 401, 'RTDN ' + n + ' ditolak (' + r.status + ')'); }
r = await push(PERPANJANG, undefined, PKG, { ...env, PLAY_PUSH_EMAIL: '' }); ok(r.status === 401, 'RTDN ditolak selama akun pengirim belum diatur');
ok(applies.length === awalUji && certs <= 3, 'RTDN palsu tidak menyentuh database dan tidak membanjiri Google (' + certs + ' ambil kunci)');
const n0 = applies.length;
play[TA] = subOf({ acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED', lineItems: [{ productId: 'hadir_pro_guru', expiryTime: new Date(Date.now() + 60 * 864e5).toISOString(), autoRenewingPlan: { autoRenewEnabled: true } }] });
r = await push({ subscriptionNotification: { notificationType: 2, purchaseToken: TA, subscriptionId: 'hadir_pro_guru' } });
ok(r.status === 204 && applies.length === n0 + 1 && applies.at(-1).user_id === null && applies.at(-1).state === 'active', 'RTDN perpanjangan mengambil status lengkap dari Google');
play[TA] = subOf({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD' });
r = await push({ subscriptionNotification: { notificationType: 5, purchaseToken: TA, subscriptionId: 'hadir_pro_guru' } });
ok(applies.at(-1).state === 'on_hold', 'RTDN penahanan akun diteruskan');
play[TA] = subOf({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' });
r = await push({ voidedPurchaseNotification: { purchaseToken: TA, orderId: 'GPA.1234', productType: 1, refundType: 1 } });
ok(r.status === 204 && applies.at(-1).state === 'revoked', 'RTDN pengembalian dana mencabut akses');
const n1 = applies.length;
r = await push({ subscriptionNotification: { purchaseToken: TA } }, undefined, 'com.lain');
ok(r.status === 204 && applies.length === n1, 'RTDN untuk paket aplikasi lain diabaikan');
r = await push({ testNotification: { version: '1.0' } }); ok(r.status === 204, 'notifikasi uji diterima');
googleDown = true; r = await push({ subscriptionNotification: { notificationType: 2, purchaseToken: TA } }); ok(r.status === 503, 'RTDN saat Google gangguan dibalas 503 agar dikirim ulang'); googleDown = false;

console.log(fail ? `PLAY BILLING GAGAL (${fail})` : 'PLAY BILLING LULUS');
process.exit(fail ? 1 : 0);
