import { type Env, type Row, json } from './util';
import { sadiraCall, sadiraConfig } from './sadira-admin';

export const NOTIF = { poll: 5000, life: 170_000, beat: 20_000 };
type Cur = { c: number; d: string };
export type Notif = { id: string; at: string; kind: string; label?: string | null; email?: string | null; ref?: string | null; amount?: number | null; review?: boolean };

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/;
export const parseCur = (s: string | null): Cur | null => {
  const m = /^c(\d{1,15})\|d(.{0,32})$/.exec(s || '');
  if (!m || (m[2] && !ISO.test(m[2]))) return null;
  return { c: Number(m[1]), d: m[2] };
};
export const curStr = (k: Cur) => `c${k.c}|d${k.d}`;

const kindOf = (m: string) => m.startsWith('[Hapus akun]') ? 'delete_request' : m.startsWith('[Laporan konten]') ? 'report' : 'contact';

async function cloud(env: Env, actor: string, after: number | null, limit: number): Promise<{ items: Notif[]; last: number } | null> {
  if (!sadiraConfig(env)) return null;
  const r = await sadiraCall(env, actor, 'feed', after === null ? { limit } : { after, limit }, 'server_admin_notif');
  if (!r.ok || !Array.isArray(r.data.items)) return null;
  const items = (r.data.items as Row[]).map(x => ({ id: 'c' + x.id, at: new Date(String(x.at)).toISOString(), kind: String(x.kind), label: x.label ?? null, email: x.email ?? null, ref: x.ref ?? null, amount: typeof x.amount === 'number' ? x.amount : null, review: x.review === true }));
  const ids = (r.data.items as Row[]).map(x => Number(x.id));
  return { items, last: after === null ? Number(r.data.last_id || 0) : Math.max(after, ...ids) };
}

async function local(env: Env, after: string | null, limit: number): Promise<{ items: Notif[]; last: string }> {
  const q = after === null
    ? env.DB.prepare('SELECT id, name, email, service, substr(message, 1, 90) AS m, created_at FROM contact_messages ORDER BY created_at DESC LIMIT ?').bind(limit)
    : env.DB.prepare('SELECT id, name, email, service, substr(message, 1, 90) AS m, created_at FROM contact_messages WHERE created_at > ? ORDER BY created_at LIMIT ?').bind(after, limit);
  const rows = (await q.all<Row>()).results || [];
  const items = rows.map(x => ({ id: 'd' + x.id, at: String(x.created_at), kind: kindOf(String(x.m || '')), label: String(x.name || ''), email: String(x.email || ''), ref: String(x.m || '').replace(/^\[[^\]]+\]\s*/, '').slice(0, 70) }));
  const last = rows.reduce((a, x) => String(x.created_at) > a ? String(x.created_at) : a, after || '');
  return { items, last: last || new Date().toISOString() };
}

const newest = (a: Notif[]) => a.sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : 0));

export async function notifInit(env: Env, actor: string) {
  const [c, d] = await Promise.all([cloud(env, actor, null, 30).catch(() => null), local(env, null, 10).catch(() => ({ items: [], last: new Date().toISOString() }))]);
  return { configured: !!c, items: newest([...(c?.items || []), ...d.items]).slice(0, 40), cursor: curStr({ c: c?.last || 0, d: d.last }), poll: NOTIF.poll };
}

export async function notifNext(env: Env, actor: string, cur: Cur): Promise<{ items: Notif[]; cur: Cur }> {
  const [c, d] = await Promise.all([
    cloud(env, actor, cur.c, 50).catch(() => null),
    local(env, cur.d || new Date().toISOString(), 20).catch(() => null),
  ]);
  const items = [...(c?.items || []), ...(d?.items || [])].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
  return { items, cur: { c: c ? c.last : cur.c, d: d ? d.last : cur.d } };
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export function notifStream(req: Request, env: Env, ctx: ExecutionContext, actor: string): Response {
  const start = parseCur(req.headers.get('Last-Event-ID')) || parseCur(new URL(req.url).searchParams.get('c'));
  if (!start) return json({ error: 'invalid', detail: 'Kursor notifikasi tidak valid. Muat ulang halaman.' }, 400);
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const w = writable.getWriter(), enc = new TextEncoder();
  const send = (s: string) => w.write(enc.encode(s));
  const run = (async () => {
    let cur = start, beat = Date.now();
    const end = Date.now() + NOTIF.life;
    try {
      await send(`retry: 3000\n: mulai\n\n`);
      while (Date.now() < end && !req.signal?.aborted) {
        const r = await notifNext(env, actor, cur);
        cur = r.cur;
        if (r.items.length) { await send(`id: ${curStr(cur)}\nevent: notif\ndata: ${JSON.stringify({ items: r.items })}\n\n`); beat = Date.now(); }
        else if (Date.now() - beat >= NOTIF.beat) { await send(`id: ${curStr(cur)}\n: ping\n\n`); beat = Date.now(); }
        await sleep(NOTIF.poll);
      }
    } catch { return; } finally { await w.close().catch(() => undefined); }
  })();
  ctx.waitUntil(run);
  return new Response(readable, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' } });
}
