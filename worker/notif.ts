import { type Env, type Row, json, nowIso, originOf, isLocal } from './util';
import { sadiraCall, sadiraConfig } from './sadira-admin';

export const NOTIF_KINDS = ['signup', 'order_new', 'order_submitted', 'order_paid', 'play_purchase', 'sadira_register', 'sadira_payment', 'sub_ended', 'health'] as const;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SYSTEM = 'system@edu.rutusdev.com';
const MAX_HOOK = 4000;
const LIST = 40;
const KEEP_DAYS = 60;
const MAX_SOCKETS = 20;

export type NotifItem = { id: string; kind: string; title: string; body: string; ref: string; created_at: string };

const eq = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const cut = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export function cleanItem(d: unknown): NotifItem | null {
  if (!d || typeof d !== 'object') return null;
  const r = d as Row, id = String(r.id || '').toLowerCase(), kind = String(r.kind || '');
  if (!UUID_RE.test(id) || !(NOTIF_KINDS as readonly string[]).includes(kind)) return null;
  const title = cut(r.title, 120), ref = cut(r.ref, 80);
  if (!title || !ref) return null;
  const t = new Date(String(r.at || r.created_at || ''));
  return { id, kind, title, body: cut(r.body, 300), ref, created_at: isNaN(+t) ? nowIso() : t.toISOString() };
}

async function store(env: Env, items: NotifItem[]): Promise<NotifItem[]> {
  if (!items.length) return [];
  const res = await env.DB.batch(items.map(i => env.DB.prepare('INSERT OR IGNORE INTO admin_notif (id, kind, title, body, ref, created_at) VALUES (?,?,?,?,?,?)').bind(i.id, i.kind, i.title, i.body, i.ref, i.created_at)));
  return items.filter((_, k) => (res[k]?.meta?.changes || 0) > 0);
}

function hub(env: Env) {
  return env.NOTIF_HUB ? env.NOTIF_HUB.get(env.NOTIF_HUB.idFromName('admin')) : null;
}

async function push(env: Env, items: NotifItem[]): Promise<void> {
  const h = hub(env);
  if (!h || !items.length) return;
  try { await h.fetch('https://hub/push', { method: 'POST', body: JSON.stringify({ t: 'notif', items }) }); } catch (e) { console.error('notif push', e instanceof Error ? e.message : 'x'); }
}

export async function notifyHealth(env: Env, level: string, text: string): Promise<void> {
  if (level === 'ok') return;
  const day = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const seen = await env.DB.prepare("SELECT 1 FROM admin_notif WHERE kind = 'health' AND ref = ?").bind('kesehatan-' + day).first().catch(() => null);
  if (seen) return;
  const item: NotifItem = { id: crypto.randomUUID(), kind: 'health', title: level === 'crit' ? 'Server perlu tindakan segera' : 'Peringatan kesehatan server', body: text.slice(0, 300), ref: 'kesehatan-' + day, created_at: nowIso() };
  const fresh = await store(env, [item]);
  await push(env, fresh);
}

export async function handleNotifyHook(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405, { Allow: 'POST' });
  const secret = String(env.NOTIFY_SECRET || '');
  if (secret.length < 16) return json({ error: 'off' }, 503);
  if (!eq(String(req.headers.get('X-Notify-Key') || ''), secret)) return json({ error: 'unauthorized' }, 401);
  if (env.RATE_LIMITER_PULSE && !(await env.RATE_LIMITER_PULSE.limit({ key: 'notify' })).success) return json({ error: 'rate' }, 429, { 'Retry-After': '60' });
  if (Number(req.headers.get('Content-Length') || 0) > MAX_HOOK) return json({ error: 'size' }, 413);
  const t = await req.text();
  if (t.length > MAX_HOOK) return json({ error: 'size' }, 413);
  let d: unknown; try { d = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
  const item = cleanItem(d);
  if (!item) return json({ error: 'invalid' }, 400);
  const fresh = await store(env, [item]);
  if (fresh.length) ctx.waitUntil(push(env, fresh));
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

export async function handleNotifAdmin(req: Request, env: Env, email: string, sub: string | undefined): Promise<Response> {
  const method = req.method;
  if (method === 'GET' && sub === undefined) {
    const st = await env.DB.prepare('SELECT last_read FROM admin_notif_state WHERE email = ?').bind(email).first<Row>();
    const last = String(st?.last_read || '1970-01-01T00:00:00.000Z');
    const [rows, cnt] = await env.DB.batch([
      env.DB.prepare('SELECT id, kind, title, body, ref, created_at FROM admin_notif ORDER BY created_at DESC LIMIT ?').bind(LIST),
      env.DB.prepare('SELECT COUNT(*) AS n FROM admin_notif WHERE created_at > ?').bind(last),
    ]);
    return json({ items: rows.results || [], unread: Number((cnt.results?.[0] as Row | undefined)?.n) || 0, last_read: last, live: !!env.NOTIF_HUB });
  }
  if (method === 'POST' && sub === 'read') {
    await env.DB.prepare('INSERT INTO admin_notif_state (email, last_read) VALUES (?, COALESCE((SELECT MAX(created_at) FROM admin_notif), ?)) ON CONFLICT(email) DO UPDATE SET last_read = excluded.last_read').bind(email, nowIso()).run();
    return json({ ok: true });
  }
  if (method === 'GET' && sub === 'ws') {
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ error: 'upgrade' }, 426);
    const o = req.headers.get('Origin');
    if (o ? o !== originOf(env, req) : !isLocal(env)) return json({ error: 'origin' }, 403);
    const h = hub(env);
    if (!h) return json({ error: 'off', detail: 'Notifikasi realtime belum diaktifkan.' }, 503);
    return h.fetch(req);
  }
  return json({ error: 'notfound' }, 404);
}

export async function notifSweep(env: Env): Promise<void> {
  if (!sadiraConfig(env)) return;
  const r = await sadiraCall(env, SYSTEM, 'sweep', {}, 'server_edu_notify');
  if (!r.ok) return;
  const raw = Array.isArray(r.data.events) ? (r.data.events as unknown[]) : [];
  const items = raw.map(cleanItem).filter((x): x is NotifItem => !!x);
  const fresh = await store(env, items);
  if (fresh.length) await push(env, fresh);
  await env.DB.prepare('DELETE FROM admin_notif WHERE created_at < ?').bind(new Date(Date.now() - KEEP_DAYS * 864e5).toISOString()).run();
}

export class NotifHub {
  state: DurableObjectState;
  constructor(state: DurableObjectState, _env: Env) {
    this.state = state;
    state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch(req: Request): Promise<Response> {
    const path = new URL(req.url).pathname;
    if (path === '/push' && req.method === 'POST') {
      const msg = await req.text();
      if (msg.length > 60_000) return new Response(null, { status: 413 });
      for (const ws of this.state.getWebSockets()) { try { ws.send(msg); } catch { } }
      return new Response(null, { status: 204 });
    }
    if ((req.headers.get('Upgrade') || '').toLowerCase() === 'websocket') {
      if (this.state.getWebSockets().length >= MAX_SOCKETS) return new Response('Terlalu banyak sambungan.', { status: 429 });
      const pair = new WebSocketPair(), client = pair[0], server = pair[1];
      this.state.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Not found', { status: 404 });
  }
  webSocketMessage(): void { }
  webSocketClose(ws: WebSocket, code: number): void { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { } }
}
