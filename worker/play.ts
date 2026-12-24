import { type Env, type Row, json, readText } from './util';
import { okOrigin } from './app-host';
import { sadiraCall, sadiraConfig } from './sadira-admin';
import { eduUser, entitlement, readClaims, sha256, verifySig } from './edu';

const SYSTEM = 'system@edu.rutusdev.com';
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/';
const TOKEN_RE = /^[A-Za-z0-9._-]{20,2000}$/;
const PRODUCT_RE = /^[a-z0-9][a-z0-9._]{0,98}[a-z0-9]$/;
const INTENT_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PKG_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const STATES: Record<string, string> = {
  SUBSCRIPTION_STATE_ACTIVE: 'active', SUBSCRIPTION_STATE_IN_GRACE_PERIOD: 'grace', SUBSCRIPTION_STATE_CANCELED: 'canceled',
  SUBSCRIPTION_STATE_ON_HOLD: 'on_hold', SUBSCRIPTION_STATE_PAUSED: 'paused', SUBSCRIPTION_STATE_EXPIRED: 'expired',
  SUBSCRIPTION_STATE_PENDING: 'pending', SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED: 'expired',
};

type Sa = { client_email: string; private_key: string };
type Sub = { product: string; base: string | null; state: string; auto: boolean; start: string | null; end: string | null; acked: boolean; linked: string | null; order: string | null; test: boolean; account: string | null };
let access: { token: string; until: number; who: string } | null = null;

const enc = new TextEncoder();
const b64url = (b: Uint8Array | string) => btoa(typeof b === 'string' ? b : String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function playPackage(env: Env): string {
  const p = String(env.PLAY_PACKAGE || 'com.rutusdev.edu.hadir').trim();
  return PKG_RE.test(p) ? p : '';
}

function serviceAccount(env: Env): Sa | null {
  try {
    const s = JSON.parse(String(env.PLAY_SA_JSON || '')) as Row;
    return typeof s.client_email === 'string' && typeof s.private_key === 'string' && s.private_key.includes('PRIVATE KEY') ? { client_email: s.client_email, private_key: s.private_key } : null;
  } catch { return null; }
}

export const playReady = (env: Env) => !!serviceAccount(env) && !!playPackage(env) && !!sadiraConfig(env);

async function googleToken(sa: Sa): Promise<string> {
  if (access && access.who === sa.client_email && access.until > Date.now() + 60_000) return access.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + body)));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + body + '.' + b64url(sig),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('google auth ' + r.status);
  const j = (await r.json()) as Row;
  access = { token: String(j.access_token), until: Date.now() + Number(j.expires_in || 3600) * 1000, who: sa.client_email };
  return access.token;
}

async function google(env: Env, method: 'GET' | 'POST', path: string): Promise<Response> {
  const sa = serviceAccount(env); if (!sa) throw new Error('google off');
  return fetch(API + encodeURIComponent(playPackage(env)) + '/' + path, {
    method, headers: { Authorization: 'Bearer ' + (await googleToken(sa)), 'Content-Type': 'application/json' }, body: method === 'POST' ? '{}' : undefined, signal: AbortSignal.timeout(8000),
  });
}

function readSub(d: Row): Sub | null {
  const li = Array.isArray(d.lineItems) ? (d.lineItems as Row[]) : [];
  const it = li.find(x => typeof x.productId === 'string') || null;
  if (!it || !PRODUCT_RE.test(String(it.productId))) return null;
  const end = li.map(x => Date.parse(String(x.expiryTime || ''))).filter(Number.isFinite).sort((a, b) => b - a)[0];
  return {
    product: String(it.productId), base: typeof it.offerDetails?.basePlanId === 'string' ? it.offerDetails.basePlanId.slice(0, 100) : null,
    state: STATES[String(d.subscriptionState)] || 'pending', auto: !!it.autoRenewingPlan?.autoRenewEnabled,
    start: typeof d.startTime === 'string' ? d.startTime : null, end: Number.isFinite(end) ? new Date(end).toISOString() : null,
    acked: d.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
    linked: typeof d.linkedPurchaseToken === 'string' && TOKEN_RE.test(d.linkedPurchaseToken) ? d.linkedPurchaseToken : null,
    order: typeof d.latestOrderId === 'string' ? d.latestOrderId.slice(0, 80) : typeof it.latestSuccessfulOrderId === 'string' ? it.latestSuccessfulOrderId.slice(0, 80) : null,
    test: !!d.testPurchase, account: typeof d.externalAccountIdentifiers?.obfuscatedExternalAccountId === 'string' ? d.externalAccountIdentifiers.obfuscatedExternalAccountId : null,
  };
}

async function fetchSub(env: Env, token: string): Promise<{ ok: true; sub: Sub } | { ok: false; status: number }> {
  let r: Response;
  try { r = await google(env, 'GET', 'purchases/subscriptionsv2/tokens/' + encodeURIComponent(token)); } catch { return { ok: false, status: 503 }; }
  if (r.status === 400 || r.status === 404 || r.status === 410) return { ok: false, status: 404 };
  if (!r.ok) return { ok: false, status: 503 };
  const s = readSub((await r.json()) as Row);
  return s ? { ok: true, sub: s } : { ok: false, status: 404 };
}

async function sync(env: Env, token: string, sub: Sub, uid: string | null, state?: string, intent?: string): Promise<Row> {
  const hash = await sha256(token);
  const r = await sadiraCall(env, SYSTEM, 'apply', {
    user_id: uid, intent: intent || null, token_hash: hash, product_id: sub.product, base_plan_id: sub.base, state: state || sub.state, auto_renew: sub.auto,
    starts_at: sub.start, ends_at: sub.end, acknowledged: sub.acked, linked_hash: sub.linked ? await sha256(sub.linked) : null, order_ref: sub.order, test: sub.test,
  }, 'server_play');
  if (!r.ok) throw new Error('db ' + r.status);
  const d = r.data;
  if (d.ok && d.access && !d.acknowledged) {
    const a = await google(env, 'POST', 'purchases/subscriptions/' + encodeURIComponent(sub.product) + '/tokens/' + encodeURIComponent(token) + ':acknowledge').catch(() => null);
    if (a && a.ok) { await sadiraCall(env, SYSTEM, 'ack', { token_hash: hash }, 'server_play'); d.acknowledged = true; }
  }
  if (d.ok && typeof d.user_id === 'string') await entitlement(env, d.user_id, true).catch(() => null);
  return d;
}

const off = () => json({ error: 'off', detail: 'Pembelian lewat Google Play belum tersedia.' }, 503);

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
const KUNCI_MS = 3600_000;
let kunci: { at: number; keys: Row[] } | null = null;
let kunciCoba = 0;
let kunciJalan: Promise<void> | null = null;
async function muatKunci(): Promise<void> {
  kunciJalan ??= (async () => {
    kunciCoba = Date.now();
    try {
      const r = await fetch(CERTS, { signal: AbortSignal.timeout(5000) });
      const keys = r.ok ? ((await r.json()) as Row).keys : null;
      if (Array.isArray(keys) && keys.length) kunci = { at: Date.now(), keys };
      else kunciCoba -= 55_000;
    } catch { kunciCoba -= 55_000; }
  })().finally(() => { kunciJalan = null; });
  return kunciJalan;
}

async function pengirimSah(req: Request, env: Env): Promise<200 | 401 | 503> {
  const surel = String(env.PLAY_PUSH_EMAIL || '').trim().toLowerCase(), h = req.headers.get('Authorization') || '';
  if (!/^[^\s@]+@[^\s@]+\.gserviceaccount\.com$/.test(surel) || !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(h) || h.length > 4096) return 401;
  const t = h.slice(7), c = readClaims(t); if (!c || !c.head || !c.pay) return 401;
  const { head, pay } = c, kini = Date.now() / 1000, u = new URL(req.url);
  if (head.alg !== 'RS256' || typeof head.kid !== 'string' || (pay.iss !== 'https://accounts.google.com' && pay.iss !== 'accounts.google.com')) return 401;
  if (typeof pay.exp !== 'number' || pay.exp <= kini || typeof pay.iat !== 'number' || pay.iat > kini + 60) return 401;
  if (pay.aud !== u.origin + u.pathname || pay.email_verified !== true || String(pay.email || '').toLowerCase() !== surel) return 401;
  const basi = !kunci || Date.now() - kunci.at > KUNCI_MS || !kunci.keys.some(k => k.kid === head.kid);
  if (basi && (kunciJalan || Date.now() - kunciCoba > 60_000)) await muatKunci();
  if (!kunci) return 503;
  const k = kunci.keys.find(x => x.kid === head.kid && x.kty === 'RSA'); if (!k) return 401;
  const p = t.split('.');
  return (await verifySig('RS256', k, enc.encode(p[0] + '.' + p[1]), Uint8Array.from(atob(p[2].replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(p[2].length / 4) * 4, '=')), x => x.charCodeAt(0)))) ? 200 : 401;
}

async function rtdn(req: Request, env: Env): Promise<Response> {
  const sah = await pengirimSah(req, env).catch(() => 401 as const);
  if (sah === 503) return new Response(null, { status: 503 });
  if (sah !== 200) return json({ error: 'unauthorized' }, 401);
  if (!playReady(env)) return off();
  const t = await readText(req, 60_000); if (t === null || t.length > 20_000) return json({ error: 'size' }, 413);
  let n: Row;
  try { const m = JSON.parse(t) as Row; n = JSON.parse(atob(String(m?.message?.data || ''))) as Row; } catch { return new Response(null, { status: 204 }); }
  if (n.packageName !== playPackage(env)) return new Response(null, { status: 204 });
  const s = n.subscriptionNotification as Row | undefined, v = n.voidedPurchaseNotification as Row | undefined;
  const token = String(s?.purchaseToken || v?.purchaseToken || '');
  if (!TOKEN_RE.test(token) || (v && Number(v.productType) !== 1)) return new Response(null, { status: 204 });
  const f = await fetchSub(env, token);
  if (!f.ok) return new Response(null, { status: f.status === 404 ? 204 : 503 });
  try { await sync(env, token, f.sub, null, v || Number(s?.notificationType) === 12 ? 'revoked' : undefined); } catch { return new Response(null, { status: 503 }); }
  return new Response(null, { status: 204 });
}

export async function handlePlay(req: Request, env: Env, p: string): Promise<Response> {
  const m = req.method, sub = p.slice('/api/edu/play/'.length);
  if (sub === 'rtdn' && m === 'POST') return rtdn(req, env);
  if (req.headers.get('Origin') && !okOrigin(env, req, req.headers.get('Origin'))) return json({ error: 'origin' }, 403);
  if (!sadiraConfig(env)) return json({ error: 'unconfigured', detail: 'Layanan akun belum dihubungkan.' }, 503);
  const user = await eduUser(req, env);
  if (!user) return json({ error: 'unauthorized', detail: 'Sesi berakhir. Masuk lagi di halaman Akun.' }, 401);
  if (env.RATE_LIMITER_ADMIN && !(await env.RATE_LIMITER_ADMIN.limit({ key: 'play:' + user.uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak permintaan. Tunggu sebentar.' }, 429);

  if (sub === 'config' && m === 'GET') {
    if (!playReady(env)) return json({ on: false, products: [], mine: [] });
    const r = await sadiraCall(env, SYSTEM, 'config', { user_id: user.uid }, 'server_play');
    if (!r.ok) return json({ on: false, products: [], mine: [] });
    return json({ on: !!r.data.on, package: playPackage(env), account: await sha256('edu:' + user.uid), products: r.data.on ? r.data.products || [] : [], mine: r.data.mine || [] });
  }

  if (sub === 'intent' && m === 'POST') {
    if (!playReady(env)) return off();
    const t = await readText(req, 3_000); if (t === null || t.length > 1000) return json({ error: 'size' }, 413);
    let b: Row; try { b = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
    const product = String(b?.product || '');
    if (!PRODUCT_RE.test(product)) return json({ error: 'invalid', detail: 'Produk tidak valid.' }, 400);
    const r = await sadiraCall(env, SYSTEM, 'intent', { user_id: user.uid, product_id: product }, 'server_play');
    if (!r.ok) return json({ error: 'server', detail: 'Pembelian belum bisa dimulai. Coba lagi.' }, 503);
    if (!r.data.ok) return r.data.error === 'limit' ? json({ error: 'rate', detail: 'Terlalu banyak percobaan pembelian hari ini. Coba lagi besok.' }, 429) : r.data.error === 'off' ? off() : json({ error: 'invalid', detail: 'Produk ini tidak tersedia.' }, 400);
    return json({ ok: true, intent: r.data.intent, expires_at: r.data.expires_at });
  }

  if (sub === 'verify' && m === 'POST') {
    if (!playReady(env)) return off();
    const t = await readText(req, 12_000); if (t === null || t.length > 4000) return json({ error: 'size' }, 413);
    let b: Row; try { b = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
    const token = String(b?.token || ''), product = String(b?.product || ''), intent = String(b?.intent || '');
    if (!TOKEN_RE.test(token) || (product && !PRODUCT_RE.test(product)) || (intent && !INTENT_RE.test(intent))) return json({ error: 'invalid', detail: 'Data pembelian tidak valid.' }, 400);
    const f = await fetchSub(env, token);
    if (!f.ok) return f.status === 404 ? json({ error: 'invalid', detail: 'Pembelian tidak ditemukan di Google Play.' }, 400) : json({ error: 'google', detail: 'Google Play sedang tidak dapat dihubungi. Coba lagi beberapa saat; pembelian Anda tetap tercatat di Google Play.' }, 503);
    if (product && f.sub.product !== product) return json({ error: 'invalid', detail: 'Produk pembelian tidak cocok.' }, 400);
    if (f.sub.account && f.sub.account !== await sha256('edu:' + user.uid)) return json({ error: 'owner', detail: 'Pembelian ini terhubung ke akun lain.' }, 409);
    let d: Row;
    try { d = await sync(env, token, f.sub, user.uid, undefined, intent); } catch { return json({ error: 'server', detail: 'Status paket belum bisa diperbarui. Coba lagi; pembelian Anda tetap tercatat di Google Play.' }, 503); }
    if (!d.ok) return d.error === 'owner' ? json({ error: 'owner', detail: 'Pembelian ini terhubung ke akun lain.' }, 409)
      : d.error === 'intent' ? json({ error: 'intent', detail: 'Pembelian ini tidak dimulai dari akun ini, jadi tidak dihubungkan otomatis. Masuk dengan akun yang dipakai saat membeli.' }, 409)
      : json({ error: 'invalid', detail: 'Produk ini tidak tersedia.' }, 400);
    return json({ ok: true, access: !!d.access, state: d.state, ends_at: d.ends_at || null, entitlement: await entitlement(env, user.uid) });
  }
  return json({ error: 'not_found' }, 404);
}
