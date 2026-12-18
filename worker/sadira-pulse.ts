import { type Env, json, clientIp } from './util';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const URL_RE = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/;
const KEY_RE = /^sb_publishable_[A-Za-z0-9_-]{20,80}$|^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
export const PULSE_TTL = 3;
const memo = new Map<string, { at: number; body: string }>();
const flight = new Map<string, Promise<string | null>>();
const OUT = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

function cfg(env: Env): { url: string; key: string } | null {
  const url = String(env.SADIRA_DB_URL || '').trim().replace(/\/+$/, ''), key = String(env.SADIRA_PUBLIC_KEY || '').trim();
  return URL_RE.test(url) && KEY_RE.test(key) ? { url, key } : null;
}

async function upstream(env: Env, id: string): Promise<string | null> {
  const c = cfg(env)!;
  const headers: Record<string, string> = { apikey: c.key, 'Content-Type': 'application/json', Accept: 'application/json' };
  if (c.key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + c.key;
  try {
    const r = await fetch(c.url + '/rest/v1/rpc/public_session_pulse', { method: 'POST', headers, body: JSON.stringify({ p_session_id: id }), signal: AbortSignal.timeout(5000) });
    if (!r.ok) { console.error('sadira pulse', r.status); return null; }
    const t = await r.text();
    return t.length <= 32768 && t.startsWith('{') ? t : null;
  } catch { return null; }
}

export async function handlePulse(req: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  if (req.method !== 'GET') return json({ error: 'method' }, 405, { Allow: 'GET' });
  const id = String(url.searchParams.get('s') || '').toLowerCase();
  if (!UUID_RE.test(id)) return json({ ok: false, error: 'Sesi tidak valid.' }, 400, { 'X-Robots-Tag': 'noindex' });
  if (!cfg(env)) return json({ ok: false, error: 'Antrean belum dihubungkan.' }, 503, { 'X-Robots-Tag': 'noindex' });
  if (env.RATE_LIMITER_PULSE && !(await env.RATE_LIMITER_PULSE.limit({ key: 'pulse:' + clientIp(req) })).success) {
    return json({ ok: false, error: 'Terlalu sering. Tunggu sebentar.' }, 429, { 'Retry-After': '10', 'X-Robots-Tag': 'noindex' });
  }
  const now = Date.now(), m = memo.get(id);
  if (m && now - m.at < PULSE_TTL * 1000) return new Response(m.body, { headers: OUT });
  const key = new Request(url.origin + '/api/sadira/pulse?s=' + id), cache = typeof caches !== 'undefined' ? (caches as unknown as { default: Cache }).default : null;
  const hit = cache ? await cache.match(key).catch(() => undefined) : undefined;
  if (hit) {
    const body = await hit.text();
    memo.set(id, { at: now, body });
    return new Response(body, { headers: OUT });
  }
  let p = flight.get(id);
  if (!p) {
    p = upstream(env, id).finally(() => flight.delete(id));
    flight.set(id, p);
  }
  const body = await p;
  if (body === null) return json({ ok: false, error: 'Antrean sedang tidak dapat dihubungi.' }, 502, { 'Retry-After': '5', 'X-Robots-Tag': 'noindex' });
  if (memo.size > 2000) memo.clear();
  memo.set(id, { at: Date.now(), body });
  if (cache) ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${PULSE_TTL}` } })).catch(() => undefined));
  return new Response(body, { headers: OUT });
}
