import { type Env, type Row, json, nowIso } from './util';
import { sadiraCall, sadiraConfig } from './sadira-admin';
import { peringatanKeamanan } from './keamanan';

const MB = 1024 ** 2, DAY = 864e5;
const batas = (v: unknown): number => (Number(v) > 0 ? Number(v) : 500) * MB;
const sebut = (b: number): string => b >= 1024 * MB ? `${+(b / 1024 / MB).toFixed(1)} GB` : `${Math.round(b / MB)} MB`;
const CF_TTL_MS = 5 * 60_000;
const CF_GRAPHQL = 'https://api.cloudflare.com/client/v4/graphql';

type Level = 'ok' | 'warn' | 'crit';
type Alert = { level: Level; area: string; text: string };

let cfCache: { at: number; data: Row } | null = null;

const one = async (env: Env, sql: string, ...args: unknown[]): Promise<number> => {
  try { const r = await env.DB.prepare(sql).bind(...args).first<Row>(); return Number(r?.n) || 0; } catch { return -1; }
};

async function d1Health(env: Env) {
  const limit = batas(env.D1_LIMIT_MB);
  let size = 0, gagal = false;
  try { const r = await env.DB.prepare('SELECT 1').run(); size = Number((r.meta as Row | undefined)?.size_after) || 0; } catch { size = 0; gagal = true; }
  const since = new Date(Date.now() - DAY).toISOString();
  const [attempts, attempts24, open, sessions, sessions24, rooms, links24, docs, docsInline, pages] = await Promise.all([
    one(env, 'SELECT COUNT(*) AS n FROM edu_attempts'),
    one(env, 'SELECT COUNT(*) AS n FROM edu_attempts WHERE created_at >= ?', since),
    one(env, "SELECT COUNT(*) AS n FROM edu_attempts WHERE status = 'issued' AND expires_ms > ?", Date.now()),
    one(env, 'SELECT COUNT(*) AS n FROM edu_game_sessions'),
    one(env, 'SELECT COUNT(*) AS n FROM edu_game_sessions WHERE started_at >= ?', since),
    one(env, "SELECT COUNT(*) AS n FROM edu_game_rooms WHERE status IN ('waiting', 'running') AND expires_at > ?", nowIso()),
    one(env, 'SELECT COUNT(*) AS n FROM edu_game_link_sessions WHERE started_at >= ?', since),
    one(env, 'SELECT COUNT(*) AS n FROM edu_docs'),
    one(env, 'SELECT COUNT(*) AS n FROM edu_docs WHERE LENGTH(body) > 0'),
    one(env, 'SELECT COUNT(*) AS n FROM edu_pages'),
  ]);
  return { size_bytes: size, limit_bytes: limit, pct: size ? size / limit : null, failed: gagal, attempts, attempts_24h: attempts24, attempts_open: open, game_sessions: sessions, game_sessions_24h: sessions24, rooms_active: rooms, link_sessions_24h: links24, docs, docs_inline: docsInline, pages };
}

async function cfQuery(env: Env, query: string, variables: Row): Promise<{ data?: Row; error?: string }> {
  try {
    const r = await fetch(CF_GRAPHQL, { method: 'POST', headers: { Authorization: 'Bearer ' + env.CF_ANALYTICS_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(8000) });
    const d = (await r.json().catch(() => null)) as Row | null;
    if (!r.ok || !d) return { error: `HTTP ${r.status}` };
    if (Array.isArray(d.errors) && d.errors.length) return { error: String(d.errors[0]?.message || 'galat').slice(0, 200) };
    return { data: (d.data?.viewer?.accounts || [])[0] || {} };
  } catch (e) {
    return { error: e instanceof Error ? e.message.slice(0, 200) : 'galat' };
  }
}

async function cfHealth(env: Env): Promise<Row> {
  if (!env.CF_ACCOUNT_ID || !env.CF_ANALYTICS_TOKEN) return { configured: false };
  if (cfCache && Date.now() - cfCache.at < CF_TTL_MS) return { ...cfCache.data, cached: true };
  const since = new Date(Date.now() - DAY).toISOString(), sinceDate = since.slice(0, 10), acc = env.CF_ACCOUNT_ID;
  const head = 'query($acc: String!, $since: Time!, $sinceDate: Date!) { viewer { accounts(filter: { accountTag: $acc }) { ';
  const vars = { acc, since, sinceDate };
  const [w, d, ds, r2] = await Promise.all([
    cfQuery(env, head + 'workersInvocationsAdaptive(limit: 20, filter: { datetime_geq: $since }) { sum { requests errors subrequests } quantiles { cpuTimeP50 cpuTimeP99 } dimensions { scriptName } } } } }', vars),
    cfQuery(env, head + 'd1AnalyticsAdaptiveGroups(limit: 20, filter: { date_geq: $sinceDate }) { sum { readQueries writeQueries rowsRead rowsWritten } dimensions { databaseId } } } } }', vars),
    cfQuery(env, head + 'd1StorageAdaptiveGroups(limit: 20, filter: { date_geq: $sinceDate }) { max { databaseSizeBytes } dimensions { databaseId } } } } }', vars),
    cfQuery(env, head + 'r2StorageAdaptiveGroups(limit: 20, filter: { datetime_geq: $since }) { max { objectCount payloadSize metadataSize } dimensions { bucketName } } } } }', vars),
  ]);
  const sumBy = (rows: Row[] | undefined, keep: (x: Row) => boolean, f: (x: Row) => Row) => (rows || []).filter(keep).reduce((a: Row, x: Row) => { const v = f(x); for (const k of Object.keys(v)) a[k] = (Number(a[k]) || 0) + (Number(v[k]) || 0); return a; }, {} as Row);
  const dbId = String(env.D1_DATABASE_ID || ''), bucket = String(env.R2_BUCKET || '');
  const workerRows = (w.data?.workersInvocationsAdaptive || []) as Row[];
  const workers = sumBy(workerRows, () => true, x => ({ requests: x.sum?.requests, errors: x.sum?.errors, subrequests: x.sum?.subrequests }));
  const cpu99 = Math.max(0, ...workerRows.map(x => Number(x.quantiles?.cpuTimeP99) || 0));
  const d1 = sumBy(d.data?.d1AnalyticsAdaptiveGroups as Row[] | undefined, x => !dbId || x.dimensions?.databaseId === dbId, x => ({ read_queries: x.sum?.readQueries, write_queries: x.sum?.writeQueries, rows_read: x.sum?.rowsRead, rows_written: x.sum?.rowsWritten }));
  const d1Size = Math.max(0, ...((ds.data?.d1StorageAdaptiveGroups || []) as Row[]).filter(x => !dbId || x.dimensions?.databaseId === dbId).map(x => Number(x.max?.databaseSizeBytes) || 0));
  const r2Rows = ((r2.data?.r2StorageAdaptiveGroups || []) as Row[]).filter(x => !bucket || x.dimensions?.bucketName === bucket);
  const r2s = { objects: Math.max(0, ...r2Rows.map(x => Number(x.max?.objectCount) || 0)), bytes: Math.max(0, ...r2Rows.map(x => (Number(x.max?.payloadSize) || 0) + (Number(x.max?.metadataSize) || 0))) };
  const errors = [w.error && 'Workers: ' + w.error, d.error && 'D1: ' + d.error, ds.error && 'Ukuran D1: ' + ds.error, r2.error && 'R2: ' + r2.error].filter(Boolean);
  const data: Row = { configured: true, window: '24 jam', workers: { ...workers, cpu_p99_us: cpu99 }, d1, d1_size_bytes: d1Size || null, r2: r2s, errors };
  if (!errors.length) cfCache = { at: Date.now(), data };
  return data;
}

function ukuran(area: string, size: number, limit: number, crit: string, warn: string): Alert[] {
  const p = size / limit, isi = `${area} terisi ${(p * 100).toFixed(1)}% dari batas ${sebut(limit)}. `;
  return p >= 0.85 ? [{ level: 'crit', area, text: isi + crit }] : p >= 0.7 ? [{ level: 'warn', area, text: isi + warn }] : [];
}

function judge(d1: Row, db: Row, cf: Row): Alert[] {
  const out: Alert[] = [];
  if (d1.failed) out.push({ level: 'crit', area: 'D1', text: 'D1 tidak bisa dibaca saat pemeriksaan ini. Periksa status Cloudflare dan log Worker.' });
  out.push(...ukuran('D1', Number(cf.d1_size_bytes) || Number(d1.size_bytes) || 0, Number(d1.limit_bytes), 'Turunkan masa simpan jawaban murid sekarang dan hapus data lama, atau naikkan paket Workers.', 'Rencanakan pengurangan masa simpan jawaban atau kenaikan paket Workers.'));
  if (Number(d1.docs_inline) > 0) out.push({ level: 'ok', area: 'D1', text: `${d1.docs_inline} cadangan lama masih tersimpan di D1. Isinya pindah ke R2 otomatis saat guru menyimpan ulang.` });
  if (Number(d1.attempts_open) > 5000) out.push({ level: 'warn', area: 'Kuis', text: `${d1.attempts_open} pengerjaan kuis dimulai tetapi belum dikirim. Jumlah setinggi ini bisa berarti ada yang membanjiri tombol Mulai.` });
  const cfReq = Number(cf.workers?.requests) || 0, cfErr = Number(cf.workers?.errors) || 0;
  if (cfReq > 1000 && cfErr / cfReq > 0.02) out.push({ level: cfErr / cfReq > 0.05 ? 'crit' : 'warn', area: 'Worker', text: `${(100 * cfErr / cfReq).toFixed(1)}% permintaan Worker gagal dalam 24 jam.` });
  if (db.configured && db.error) out.push({ level: 'warn', area: 'Database cloud', text: 'Kesehatan database cloud tidak bisa diperiksa. Periksa apakah layanannya hidup dan semua migrasi sudah dijalankan.' });
  if (db.configured && !db.error) {
    out.push(...ukuran('Database cloud', Number(db.db_bytes) || 0, Number(db.limit_bytes), 'Naikkan paket atau hapus data lama sekarang: bila penuh, guru tidak bisa menyimpan.', 'Rencanakan kenaikan paket atau pembersihan data lama.'));
    const conn = Number(db.connections) || 0, max = Number(db.max_connections) || 0;
    if (max && conn / max >= 0.8) out.push({ level: conn / max >= 0.9 ? 'crit' : 'warn', area: 'Database cloud', text: `Koneksi database cloud ${conn} dari ${max}. Periksa kueri yang macet atau naikkan ukuran instans.` });
    if (Number(db.longest_query_s) >= 30) out.push({ level: 'warn', area: 'Database cloud', text: `Ada kueri aktif selama ${db.longest_query_s} detik.` });
    if (db.cache_hit != null && Number(db.cache_hit) < 0.95) out.push({ level: 'warn', area: 'Database cloud', text: `Rasio cache ${(Number(db.cache_hit) * 100).toFixed(1)}% (sehat di atas 99%). Memori instans mungkin kurang.` });
    if (Number(db.signups_24h) >= 300) out.push({ level: 'warn', area: 'Database cloud', text: `${db.signups_24h} akun baru dalam 24 jam. Periksa apakah ini pendaftaran wajar.` });
  }
  return out;
}

export async function healthReport(env: Env, actor: string): Promise<Row> {
  const [d1, supa, cf, aman] = await Promise.all([
    d1Health(env),
    sadiraConfig(env) ? sadiraCall(env, actor, 'health', {}, 'server_edu_report') : Promise.resolve(null),
    cfHealth(env),
    peringatanKeamanan(env),
  ]);
  const db: Row = supa === null ? { configured: false } : supa.ok ? { configured: true, limit_bytes: batas(env.CLOUD_DB_LIMIT_MB), ...supa.data } : { configured: true, error: supa.detail };
  const alerts = [...judge(d1, db, cf), ...aman];
  const level: Level = alerts.some(a => a.level === 'crit') ? 'crit' : alerts.some(a => a.level === 'warn') ? 'warn' : 'ok';
  return {
    checked_at: nowIso(), level, alerts, d1, cloudflare: cf,
    database: db,
  };
}

export async function handleHealth(env: Env, actor: string): Promise<Response> {
  return json(await healthReport(env, actor), 200, { 'Cache-Control': 'no-store' });
}
