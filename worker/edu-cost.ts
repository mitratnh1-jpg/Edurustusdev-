import { type Env, type Row, json, nowIso } from './util';
import { liveCosts } from './live';
import { ruangCosts } from './ekspedisi';

const FILE_RE = /^[a-z0-9]{24}\.(png|jpg|webp|gif|pdf|mp3)$/;
const GB = 1024 ** 3, DAY = 864e5;
export const COST_DEFAULT = { usd_idr: 16500, workers_usd: 5, db_usd: 25, r2_free_gb: 10, r2_gb_usd: 0.0185, d1_free_gb: 5, d1_gb_usd: 0.75 };
export type CostCfg = typeof COST_DEFAULT;

const jkMonth = (ms = Date.now()) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 7);
const jkDay = (ms = Date.now()) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

async function kvGet(env: Env, k: string): Promise<Row | null> {
  const r = await env.DB.prepare('SELECT v FROM edu_kv WHERE k = ?').bind(k).first<Row>().catch(() => null);
  if (!r) return null;
  try { return JSON.parse(String(r.v)); } catch { return null; }
}
const kvSet = (env: Env, k: string, v: unknown) =>
  env.DB.prepare('INSERT INTO edu_kv (k, v, updated_at) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at').bind(k, JSON.stringify(v), nowIso()).run();

export async function costCfg(env: Env): Promise<CostCfg> {
  const c = await kvGet(env, 'cost_cfg');
  const out = { ...COST_DEFAULT };
  if (c) for (const k of Object.keys(out) as (keyof CostCfg)[]) if (typeof c[k] === 'number' && Number.isFinite(c[k]) && c[k] >= 0) out[k] = c[k];
  return out;
}

export async function snapshotNow(env: Env) {
  const [f, d, u, c, a, s, t, r] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS b FROM edu_files'),
    env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN LENGTH(body) > 0 THEN bytes ELSE 0 END), 0) AS b FROM edu_docs'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM (SELECT uid FROM edu_files UNION SELECT uid FROM edu_docs UNION SELECT uid FROM edu_collectors)'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM edu_collectors'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM edu_attempts WHERE created_at >= ?').bind(new Date(Date.now() - 30 * DAY).toISOString()),
    env.DB.prepare('SELECT COALESCE(SUM(submissions), 0) AS n FROM edu_usage WHERE month = ?').bind(jkMonth()),
    env.DB.prepare('SELECT COALESCE(SUM(LENGTH(result)), 0) + COUNT(*) * 300 AS b FROM edu_attempts'),
    env.DB.prepare('SELECT COALESCE(SUM(bytes), 0) AS b FROM edu_docs WHERE LENGTH(body) = 0'),
  ]);
  const one = (r: D1Result) => (r.results?.[0] || {}) as Row;
  return {
    day: jkDay(), r2_bytes: (Number(one(f).b) || 0) + (Number(one(r).b) || 0), files: Number(one(f).n) || 0, doc_bytes: Number(one(d).b) || 0, docs: Number(one(d).n) || 0,
    users: Number(one(u).n) || 0, collectors: Number(one(c).n) || 0, attempts_30d: Number(one(a).n) || 0, submissions_month: Number(one(s).n) || 0,
    attempt_bytes: Number(one(t).b) || 0,
  };
}

export function estimate(s: { r2_bytes: number; doc_bytes: number; attempt_bytes?: number }, cfg: CostCfg) {
  const r2 = Math.max(0, s.r2_bytes / GB - cfg.r2_free_gb) * cfg.r2_gb_usd;
  const d1 = Math.max(0, (s.doc_bytes + (Number(s.attempt_bytes) || 0)) / GB - cfg.d1_free_gb) * cfg.d1_gb_usd;
  const fixed = cfg.workers_usd + cfg.db_usd, usd = r2 + d1 + fixed;
  const d1_pct = (s.doc_bytes + (Number(s.attempt_bytes) || 0)) / (10 * GB);
  return { d1_pct, r2_usd: r2, d1_usd: d1, fixed_usd: fixed, total_usd: usd, total_idr: Math.round(usd * cfg.usd_idr), per_gb_idr: Math.round(cfg.r2_gb_usd * cfg.usd_idr) };
}

export type Recon = { scanned: number; orphans: string[]; deleted: number; missing: string[]; done: boolean };

export async function reconcile(env: Env, o: { apply: boolean; pages: number; resume: boolean; minAgeMs?: number }): Promise<Recon> {
  const st = o.resume ? await kvGet(env, 'r2_cursor') : null;
  let cursor: string | undefined = st?.cursor || undefined, last = String(st?.last || '');
  const out: Recon = { scanned: 0, orphans: [], deleted: 0, missing: [], done: false };
  const old = Date.now() - (o.minAgeMs ?? DAY);
  for (let i = 0; i < o.pages; i++) {
    const l = await env.MEDIA.list({ prefix: 'edu/', cursor, limit: 1000 });
    const objs = l.objects.map(x => ({ name: x.key.slice(4), at: x.uploaded.getTime() }));
    const top = objs.length ? objs[objs.length - 1].name : last, end = !l.truncated;
    const rows = await env.DB.prepare(`SELECT key FROM edu_files WHERE key > ?${end ? '' : ' AND key <= ?'} ORDER BY key LIMIT 5000`).bind(...(end ? [last] : [last, top])).all<Row>();
    const have = new Set((rows.results || []).map(r => String(r.key))), seen = new Set(objs.map(x => x.name));
    const orphan = objs.filter(x => !x.name.includes('/') && (!have.has(x.name) || !FILE_RE.test(x.name)));
    out.scanned += objs.length;
    for (const k of have) if (!seen.has(k) && out.missing.length < 500) out.missing.push(k);
    for (const x of orphan) if (out.orphans.length < 500) out.orphans.push(x.name);
    const del = orphan.filter(x => x.at < old).map(x => 'edu/' + x.name);
    if (o.apply && del.length) { await env.MEDIA.delete(del); out.deleted += del.length; }
    last = top;
    cursor = l.truncated ? l.cursor : undefined;
    if (end) { out.done = true; break; }
  }
  if (o.resume) await kvSet(env, 'r2_cursor', out.done ? { cursor: null, last: '' } : { cursor, last });
  return out;
}

export async function eduDaily(env: Env): Promise<void> {
  const r = await reconcile(env, { apply: true, pages: 5, resume: true });
  const s = await snapshotNow(env);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO edu_metrics (day, r2_bytes, files, doc_bytes, docs, users, collectors, attempts_30d, submissions_month, orphans, missing, created_at, attempt_bytes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(day) DO UPDATE SET r2_bytes = excluded.r2_bytes, files = excluded.files, doc_bytes = excluded.doc_bytes, docs = excluded.docs,
      users = excluded.users, collectors = excluded.collectors, attempts_30d = excluded.attempts_30d, submissions_month = excluded.submissions_month,
      orphans = edu_metrics.orphans + excluded.orphans, missing = excluded.missing, created_at = excluded.created_at, attempt_bytes = excluded.attempt_bytes`)
      .bind(s.day, s.r2_bytes, s.files, s.doc_bytes, s.docs, s.users, s.collectors, s.attempts_30d, s.submissions_month, r.deleted, r.missing.length, nowIso(), s.attempt_bytes),
    env.DB.prepare('DELETE FROM edu_metrics WHERE day < ?').bind(jkDay(Date.now() - 400 * DAY)),
  ]);
  await kvSet(env, 'cost_top', { rows: (await env.DB.prepare(TOP_SQL).all<Row>()).results || [] });
}

const TOP_SQL = 'SELECT uid, SUM(b) AS bytes, SUM(n) AS items FROM (SELECT uid, bytes AS b, 1 AS n FROM edu_files UNION ALL SELECT uid, bytes, 1 FROM edu_docs) GROUP BY uid ORDER BY bytes DESC LIMIT 10';

export async function costsReport(env: Env, fresh = false): Promise<Response> {
  const cfg = await costCfg(env);
  const h = await env.DB.prepare('SELECT * FROM edu_metrics ORDER BY day DESC LIMIT 90').all<Row>();
  const hist = ((h.results || []) as Row[]).reverse(), last = hist[hist.length - 1];
  const recent = !!last && Date.now() - Date.parse(String(last.created_at)) < 26 * 3600_000;
  const now = !fresh && recent ? { ...last, day: String(last.day), attempt_bytes: Number(last.attempt_bytes) || 0 } as unknown as Awaited<ReturnType<typeof snapshotNow>> : await snapshotNow(env);
  let top = !fresh && recent ? await kvGet(env, 'cost_top') : null;
  if (!top) { top = { rows: (await env.DB.prepare(TOP_SQL).all<Row>()).results || [] }; await kvSet(env, 'cost_top', top); }
  const used = now.r2_bytes + now.doc_bytes + (Number(now.attempt_bytes) || 0);
  const live = env.LIVE_ROOM ? await liveCosts(env, Date.now() - 30 * DAY).catch(() => null) : null;
  const ruang = env.EKSPEDISI_ROOM ? await ruangCosts(env, Date.now() - 30 * DAY).catch(() => null) : null;
  return json({ ready: true, cached: !fresh && recent, cfg, now, estimate: estimate(now, cfg), history: hist, top: top.rows || [], live, ruang, per_user_bytes: now.users ? Math.round(used / now.users) : 0 });
}

export async function setCostCfg(env: Env, d: Row): Promise<Response> {
  const cur = await costCfg(env), next: Row = { ...cur };
  for (const k of Object.keys(COST_DEFAULT) as (keyof CostCfg)[]) {
    if (d[k] === undefined) continue;
    const v = d[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1_000_000) return json({ error: 'invalid', detail: `Nilai ${k} tidak valid.` }, 400);
    next[k] = v;
  }
  await kvSet(env, 'cost_cfg', next);
  return json({ ok: true, cfg: next });
}
