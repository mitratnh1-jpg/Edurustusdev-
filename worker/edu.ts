import { type Env, type Row, json, clip, clientIp, nowIso, missBlocked, noteMiss, esc, readBytes, readText, teks, sebaris } from './util';
import { APP_HOST, okOrigin } from './app-host';
import { bingkai, sisipDraf } from './draf-murid';
import { sadiraConfig, sadiraCall } from './sadira-admin';
import { costsReport, eduDaily, reconcile, setCostCfg } from './edu-cost';
import { handleHealth, healthReport } from './health';
import { laporanKeamanan } from './keamanan';
import { handleKeaktifan, hitungKeaktifan } from './keaktifan';
import { notifyHealth } from './notif';
import { reportPageId } from './contact';
import { handleLib, libPublic, libExport, purgeLibrary } from './library';
import { handleLive, liveCleanup, purgeLive } from './live';
import { purgeRuang } from './game';

export const EDU_APPS = ['lesson-planner', 'assessment-studio', 'learning-media-studio', 'quiz-studio', 'worksheet-studio'] as const;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLOT_RE = /^[a-z0-9-]{1,40}$/;
const docKey = (uid: string, app: string, slot: string) => `edu/docs/${uid}/${app}/${slot}.gz`;
const CID_RE = /^[a-z0-9]{24}$/;
const FILE_RE = /^[a-z0-9]{24}\.(png|jpg|webp|gif|pdf|mp3)$/;
const KEY_RE = /^[A-Za-z0-9-]{16,64}$/;
const ID_RE = /^[A-Za-z0-9._:-]{1,80}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FILE_TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf', 'audio/mpeg': 'mp3' };
const MAX_DOC = 1_500_000, MAX_FILE = 5 * 1024 * 1024, MAX_IMG = 750 * 1024, MAX_PX = 2048, ENT_TTL = 600_000, ENT_LAIN = 3600_000, ENT_LUNAS = 24 * 3600_000, SYSTEM = 'system@edu.rutusdev.com';
export const QUIZ_VERSION = '2.1.0';

export type EduUser = { uid: string; email: string };
export type Ent = { status: 'active' | 'grace' | 'none'; plan?: string | null; plan_name?: string; features: string[]; docs_limit: number; storage_mb: number; submissions_month: number; valid_until?: string; grace_until?: string; provisional?: boolean; trial?: boolean; trial_students?: number; trial_pending?: boolean; trial_rejected?: boolean; students_cap?: number | null; suspended?: boolean; blocked?: boolean; delete_at?: string; items?: { plan: string; name: string; kind: string; features: string[]; ends_at: string; provisional: boolean }[] };
const NONE: Ent = { status: 'none', plan: null, features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 };

const enc = new TextEncoder();
const b64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export function rid(n: number): string {
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789', b = new Uint8Array(n); crypto.getRandomValues(b);
  let o = ''; for (const x of b) o += a[x % 36]; return o;
}
export const month = (ms = Date.now()) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 7);
const eq = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

let jwks: { at: number; keys: Row[] } | null = null;
let jwksTry = 0;
let jwksPending: Promise<void> | null = null;
const seen = new Map<string, { uid: string; email: string; until: number; exp: number }>();

export class LayananSibuk extends Error {
  constructor(readonly status: 429 | 503) { super('akun ' + status); }
  jawab(): Response {
    return json(this.status === 429
      ? { error: 'rate', detail: 'Terlalu banyak permintaan dari jaringan ini. Tunggu satu menit lalu coba lagi.' }
      : { error: 'account_unavailable', detail: 'Layanan akun sedang tidak dapat dihubungi. Anda tetap masuk. Coba lagi sebentar.' }, this.status, { 'Retry-After': this.status === 429 ? '60' : '15' });
  }
}

async function muatJwks(cfg: { url: string; key: string }): Promise<void> {
  jwksPending ??= (async () => {
    jwksTry = Date.now();
    try {
      const r = await fetch(cfg.url + '/auth/v1/.well-known/jwks.json', { headers: { apikey: cfg.key }, signal: AbortSignal.timeout(5000) });
      if (!r.ok) throw new Error('jwks');
      jwks = { at: Date.now(), keys: ((await r.json()) as Row).keys || [] };
    } catch { jwksTry = Date.now() - 55_000; }
  })().finally(() => { jwksPending = null; });
  return jwksPending;
}

export async function verifySig(alg: string, jwk: Row, data: Uint8Array, sig: Uint8Array): Promise<boolean> {
  try {
    if (alg === 'ES256') {
      const k = await crypto.subtle.importKey('jwk', jwk as JsonWebKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, sig, data);
    }
    const k = await crypto.subtle.importKey('jwk', jwk as JsonWebKey, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, sig, data);
  } catch { return false; }
}

export function readClaims(token: string): { head: Row; pay: Row } | null {
  const p = token.split('.'); if (p.length !== 3) return null;
  try {
    const dec = new TextDecoder();
    return { head: JSON.parse(dec.decode(b64u(p[0]))), pay: JSON.parse(dec.decode(b64u(p[1]))) };
  } catch { return null; }
}

const SESI_MS = 120_000, SESI_TUNGGU = 2500;
const sesi = new Map<string, { aktif: boolean; sampai: number }>();
let sesiLewati = 0;
async function sesiAktif(env: Env, uid: string, pay: Row): Promise<boolean> {
  const id = String(pay.session_id || '').toLowerCase(); if (!UUID_RE.test(id)) return true;
  const k = uid + id, kini = Date.now(), ingat = sesi.get(k);
  if (ingat && ingat.sampai > kini) return ingat.aktif;
  if (sesiLewati > kini) return true;
  let jam: ReturnType<typeof setTimeout> | undefined;
  const r = await Promise.race([sadiraCall(env, SYSTEM, 'cek', { user_id: uid, session_id: id }, 'server_sesi'), new Promise<null>(ok => { jam = setTimeout(() => ok(null), SESI_TUNGGU); })]);
  if (jam) clearTimeout(jam);
  if (!r || !r.ok || typeof r.data.aktif !== 'boolean') { sesiLewati = Date.now() + (r && !r.ok && r.status === 400 ? 600_000 : 30_000); return true; }
  if (sesi.size > 2000) sesi.clear();
  sesi.set(k, { aktif: r.data.aktif, sampai: r.data.aktif ? Date.now() + SESI_MS : Number(pay.exp) * 1000 });
  return r.data.aktif;
}

export async function eduUser(req: Request, env: Env): Promise<EduUser | null> {
  const h = req.headers.get('Authorization') || '', t = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!t || t.length > 4096) return null;
  const cfg = sadiraConfig(env), c = readClaims(t); if (!cfg || !c) return null;
  const { head, pay } = c, now = Date.now() / 1000;
  if (typeof pay.exp !== 'number' || pay.exp < now || pay.role !== 'authenticated' || !UUID_RE.test(String(pay.sub || ''))) return null;
  if (pay.iss !== cfg.url + '/auth/v1' || !(Array.isArray(pay.aud) ? pay.aud : [pay.aud]).includes('authenticated')) return null;
  if (pay.nbf !== undefined && !(typeof pay.nbf === 'number' && pay.nbf <= now + 60)) return null;
  const uid = String(pay.sub).toLowerCase(), email = String(pay.email || '').toLowerCase();
  if (head.alg === 'ES256' || head.alg === 'RS256') {
    const basi = !jwks || Date.now() - jwks.at > 3600_000 || !jwks.keys.some(k => k.kid === head.kid);
    if (basi && (jwksPending || Date.now() - jwksTry > 60_000)) await muatJwks(cfg);
    if (!jwks) throw new LayananSibuk(503);
    const k = jwks.keys.find(x => x.kid === head.kid); if (!k) return null;
    const p = t.split('.');
    return (await verifySig(head.alg, k, enc.encode(p[0] + '.' + p[1]), b64u(p[2]))) && (await sesiAktif(env, uid, pay)) ? { uid, email } : null;
  }
  const key = await sha256(t), hit = seen.get(key);
  if (hit && hit.until > Date.now()) return (await sesiAktif(env, uid, pay)) ? { uid: hit.uid, email: hit.email } : null;
  if (missBlocked(req)) throw new LayananSibuk(429);
  const gate = env.RATE_LIMITER_COLLECT || env.RATE_LIMITER_PUBLIC;
  if (gate && !(await gate.limit({ key: 'hs:' + clientIp(req) })).success) throw new LayananSibuk(429);
  const cadangan = () => { if (hit && hit.exp > Date.now()) return { uid: hit.uid, email: hit.email }; throw new LayananSibuk(503); };
  let r: Response, u: Row;
  try {
    r = await fetch(cfg.url + '/auth/v1/user', { headers: { apikey: cfg.key, Authorization: 'Bearer ' + t }, signal: AbortSignal.timeout(5000) });
    if (r.status === 429 || r.status >= 500) return cadangan();
    if (!r.ok) { seen.delete(key); if (r.status === 401 || r.status === 403) await noteMiss(env, req); return null; }
    u = (await r.json()) as Row;
  } catch { return cadangan(); }
  if (String(u.id || '').toLowerCase() !== uid) { await noteMiss(env, req); return null; }
  if (seen.size > 500) seen.clear();
  seen.set(key, { uid, email: String(u.email || email).toLowerCase(), until: Math.min(pay.exp * 1000, Date.now() + 300_000), exp: pay.exp * 1000 });
  return { uid, email: String(u.email || email).toLowerCase() };
}

const entMem = new Map<string, { at: number; e: Ent }>();
const ENT_MEM_MS = 30_000;
export const forgetEnt = () => entMem.clear();
export async function entitlement(env: Env, uid: string, fresh = false): Promise<Ent> {
  const mem = entMem.get(uid);
  if (!fresh && mem && Date.now() - mem.at < ENT_MEM_MS) return mem.e;
  const row = await env.DB.prepare('SELECT data, checked_at FROM edu_ent WHERE uid = ?').bind(uid).first<Row>();
  const age = row ? Date.now() - Number(row.checked_at) : Infinity;
  if (row && !fresh && age < ENT_TTL) { const e = JSON.parse(row.data) as Ent; remember(uid, e); return e; }
  const r = await sadiraCall(env, SYSTEM, 'entitlement', { user_id: uid }, 'server_edu');
  if (!r.ok) {
    if (row) {
      const e = JSON.parse(row.data) as Ent, lunas = e.status === 'active' && !e.trial && !e.provisional && !!e.valid_until && Date.parse(e.valid_until) > Date.now();
      if (age < (lunas ? ENT_LUNAS : ENT_LAIN)) { remember(uid, e); return e; }
    }
    if (r.status >= 500) throw new LayananSibuk(503);
    return NONE;
  }
  const e = { ...NONE, ...(r.data as Ent) };
  await env.DB.prepare('INSERT INTO edu_ent (uid, data, checked_at) VALUES (?,?,?) ON CONFLICT(uid) DO UPDATE SET data = excluded.data, checked_at = excluded.checked_at').bind(uid, JSON.stringify(e), Date.now()).run();
  remember(uid, e);
  return e;
}
function remember(uid: string, e: Ent): void {
  if (entMem.size > 2000) entMem.clear();
  entMem.set(uid, { at: Date.now(), e });
}
const STUDIOS: readonly string[] = EDU_APPS;
const canApp = (e: Ent, app: string) => e.status === 'active' && e.features.includes(app);
const anyStudio = (e: Ent) => e.status === 'active' && STUDIOS.some(a => e.features.includes(a));
const AUTO_LABEL = 'Pengumpul otomatis';
const COLLECT_APPS = ['quiz-studio', 'worksheet-studio', 'lesson-planner', 'learning-media-studio'];
const canCollect = (e: Ent) => canApp(e, 'quiz-studio') || canApp(e, 'worksheet-studio');

const TOTAL = 'all';
const BUY = ' Beli paket berbayar di halaman Akun untuk menambah jatah.';
let pagesReady = false;
async function ensurePages(env: Env): Promise<void> {
  if (pagesReady) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS edu_pages (id TEXT PRIMARY KEY, uid TEXT NOT NULL, app TEXT NOT NULL, title TEXT NOT NULL, bytes INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS edu_pages_uid_idx ON edu_pages (uid, updated_at)'),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS edu_grade_links (uid TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT NOT NULL, collector TEXT NOT NULL, title TEXT NOT NULL, class_id TEXT NOT NULL, class_name TEXT NOT NULL, kolom TEXT NOT NULL, auto INTEGER NOT NULL DEFAULT 0, synced_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL, PRIMARY KEY (uid, kind, ref))"),
  ]);
  pagesReady = true;
}

async function usage(env: Env, uid: string) {
  const [d, f, s, t] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS b FROM edu_docs WHERE uid = ?').bind(uid),
    env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(b), 0) AS b FROM (SELECT bytes AS b FROM edu_files WHERE uid = ?1 UNION ALL SELECT bytes FROM edu_pages WHERE uid = ?1)').bind(uid),
    env.DB.prepare('SELECT submissions FROM edu_usage WHERE uid = ? AND month = ?').bind(uid, month()),
    env.DB.prepare('SELECT submissions FROM edu_usage WHERE uid = ? AND month = ?').bind(uid, TOTAL),
  ]);
  const dr = (d.results?.[0] || {}) as Row, fr = (f.results?.[0] || {}) as Row, sr = (s.results?.[0] || {}) as Row, tr = (t.results?.[0] || {}) as Row;
  return { docs: Number(dr.n) || 0, doc_bytes: Number(dr.b) || 0, files: Number(fr.n) || 0, file_bytes: Number(fr.b) || 0, submissions_month: Number(sr.submissions) || 0, submissions_total: Number(tr.submissions) || 0, month: month() };
}

const bad = (detail: string, s = 400) => json({ error: 'invalid', detail }, s);
const NAMES: Record<string, string> = { 'lesson-planner': 'Lesson Planner', 'quiz-studio': 'Quiz Studio', 'worksheet-studio': 'Worksheet Studio', 'assessment-studio': 'Assessment Studio', 'learning-media-studio': 'Learning Media Studio' };
const need = (e: Ent, app?: string) => json({ error: 'plan', app: app || null, detail: e.blocked ? 'Email ini diblokir admin Rutusdev Edu.' : e.suspended ? 'Akun ini sedang ditangguhkan. Data tetap disimpan sesuai masa retensi. Hubungi admin Rutusdev Edu.' : e.status === 'grace' ? 'Masa aktif paket sudah berakhir. Data masih bisa dibuka dan diunduh selama masa tenggang; perpanjang paket di halaman Akun untuk menyimpan lagi.' : e.status === 'active' && app ? `Hak akses Anda belum mencakup ${NAMES[app] || app}. Tambahkan Lisensi PRO per Aplikasi untuk aplikasi ini atau pilih Paket PRO Terintegrasi di halaman Akun.` : 'Fitur ini bagian dari versi PRO. Aktifkan paket di halaman Akun.' }, 402);
const canRead = (e: Ent) => !e.suspended && (e.status !== 'none' || !!e.delete_at);

function sniff(b: Uint8Array, type: string): { ok: boolean; w?: number; h?: number } {
  const at = (i: number) => b[i] ?? 0, be16 = (i: number) => (at(i) << 8) | at(i + 1), le16 = (i: number) => at(i) | (at(i + 1) << 8), be32 = (i: number) => ((at(i) << 24) >>> 0) + (at(i + 1) << 16) + (at(i + 2) << 8) + at(i + 3);
  if (type === 'image/png') return at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47 ? { ok: true, w: be32(16), h: be32(20) } : { ok: false };
  if (type === 'image/gif') return at(0) === 0x47 && at(1) === 0x49 && at(2) === 0x46 ? { ok: true, w: le16(6), h: le16(8) } : { ok: false };
  if (type === 'image/webp') {
    if (!(at(0) === 0x52 && at(1) === 0x49 && at(8) === 0x57 && at(9) === 0x45)) return { ok: false };
    const c = String.fromCharCode(at(12), at(13), at(14), at(15));
    if (c === 'VP8X') return { ok: true, w: 1 + (at(24) | (at(25) << 8) | (at(26) << 16)), h: 1 + (at(27) | (at(28) << 8) | (at(29) << 16)) };
    if (c === 'VP8L') { const x = at(21) | (at(22) << 8) | (at(23) << 16) | (at(24) << 24); return { ok: true, w: (x & 0x3fff) + 1, h: ((x >>> 14) & 0x3fff) + 1 }; }
    if (c === 'VP8 ') return { ok: true, w: le16(26) & 0x3fff, h: le16(28) & 0x3fff };
    return { ok: false };
  }
  if (type === 'image/jpeg') {
    if (!(at(0) === 0xff && at(1) === 0xd8)) return { ok: false };
    let i = 2;
    while (i + 9 < b.length) {
      if (at(i) !== 0xff) { i++; continue; }
      const mk = at(i + 1);
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { ok: true, h: be16(i + 5), w: be16(i + 7) };
      if (mk === 0xd8 || (mk >= 0xd0 && mk <= 0xd7) || mk === 0x01 || mk === 0xff) { i += mk === 0xff ? 1 : 2; continue; }
      i += 2 + be16(i + 2);
    }
    return { ok: false };
  }
  if (type === 'application/pdf') return { ok: at(0) === 0x25 && at(1) === 0x50 && at(2) === 0x44 && at(3) === 0x46 };
  if (type === 'audio/mpeg') return { ok: (at(0) === 0x49 && at(1) === 0x44 && at(2) === 0x33) || (at(0) === 0xff && (at(1) & 0xe0) === 0xe0) };
  return { ok: false };
}

const PLANS_KEY = 'https://edu-cache.internal/plans/v2';
export async function plans(env: Env, ctx: ExecutionContext): Promise<Response> {
  const key = new Request(PLANS_KEY), cache = typeof caches !== 'undefined' ? (caches as unknown as { default: Cache }).default : null;
  const hit = cache ? await cache.match(key) : null;
  if (hit) return hit;
  if (!sadiraConfig(env)) return json({ plans: [], sadira_price: 20000 });
  const r = await sadiraCall(env, SYSTEM, 'plans', {}, 'server_edu');
  if (!r.ok) return json({ error: 'upstream', detail: 'Daftar paket belum bisa dimuat. Coba lagi.' }, 503);
  const out = json({ plans: Array.isArray(r.data.plans) ? r.data.plans : [], version: Number(r.data.version) || 1, sadira_price: Number(r.data.sadira_price) || 20000 });
  out.headers.set('Cache-Control', 'public, max-age=300');
  if (cache) ctx.waitUntil(cache.put(key, out.clone()));
  return out;
}

export async function handleEdu(req: Request, env: Env, ctx: ExecutionContext, p: string): Promise<Response> {
  const m = req.method, seg = p.split('/').slice(3);
  if (seg[0] === 'q' && seg[1]) return collector(req, env, seg[1]);
  if (seg[0] === 'plans' && !seg[1] && m === 'GET') return plans(env, ctx);
  if (seg[0] === 'lib' && m === 'GET' && seg[1] === 'items' && seg.length <= 3) { const r = await libPublic(req, env, ctx, seg.slice(1)); if (r) return r; }
  if (req.headers.get('Origin') && !okOrigin(env, req, req.headers.get('Origin'))) return json({ error: 'origin' }, 403);
  if (!sadiraConfig(env)) return json({ error: 'unconfigured', detail: 'Layanan akun belum dihubungkan.' }, 503);
  const user = await eduUser(req, env);
  await ensurePages(env);
  if (!user) return json({ error: 'unauthorized', detail: 'Sesi berakhir. Masuk lagi di halaman Akun.' }, 401);
  if (env.RATE_LIMITER_ADMIN && !(await env.RATE_LIMITER_ADMIN.limit({ key: 'edu:' + user.uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak permintaan. Tunggu sebentar.' }, 429);
  const uid = user.uid;

  if (seg[0] === 'me' && m === 'GET') {
    const e = await entitlement(env, uid, new URL(req.url).searchParams.has('fresh'));
    return json({ entitlement: e, usage: await usage(env, uid), apps: EDU_APPS });
  }

  if (seg[0] === 'account' && !seg[1] && m === 'DELETE') return deleteAccount(req, env, user);
  if (seg[0] === 'lib') return handleLib(req, env, ctx, user, seg.slice(1));

  if (seg[0] === 'export' && m === 'GET') {
    const e = await entitlement(env, uid);
    if (!canRead(e)) return need(e);
    const [d, f, c] = await env.DB.batch([
      env.DB.prepare('SELECT app, slot, title, bytes, version, updated_at FROM edu_docs WHERE uid = ? ORDER BY app, slot LIMIT 500').bind(uid),
      env.DB.prepare('SELECT key, name, type, bytes, created_at FROM edu_files WHERE uid = ? ORDER BY created_at LIMIT 2000').bind(uid),
      env.DB.prepare('SELECT c.id, c.label, c.active, c.created_at, (SELECT COUNT(*) FROM edu_attempts a WHERE a.collector = c.id AND a.status <> \'issued\') AS results FROM edu_collectors c WHERE c.uid = ? ORDER BY c.created_at LIMIT 500').bind(uid),
    ]);
    const origin = new URL(req.url).origin;
    const body = {
      exported_at: nowIso(), account: user.email, status: e.status, plan_name: e.plan_name || null, valid_until: e.valid_until || null, delete_at: e.delete_at || null,
      note: 'Cadangan diunduh lewat tombol Pulihkan di studio atau halaman Akun > Cadangan. Berkas dapat diunduh dari tautan di bawah. Hasil pengumpul dapat diekspor dari halaman Akun > Pengumpul.',
      docs: (d.results || []).map(x => ({ ...(x as Row), restore: `/api/edu/docs/${(x as Row).app}/${(x as Row).slot}` })),
      files: (f.results || []).map(x => ({ ...(x as Row), url: origin + '/media/edu/' + (x as Row).key })),
      collectors: c.results || [],
      library: await libExport(env, uid),
    };
    return new Response(JSON.stringify(body, null, 1), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="rutusdev-edu-ekspor-${nowIso().slice(0, 10)}.json"` } });
  }

  if (seg[0] === 'docs') {
    const app = seg[1] || new URL(req.url).searchParams.get('app') || '', slot = seg[2] || '';
    if (app && !(EDU_APPS as readonly string[]).includes(app)) return bad('Aplikasi tidak dikenal.');
    if (!seg[1] && m === 'GET') {
      const r = await env.DB.prepare(`SELECT app, slot, title, bytes, version, updated_at FROM edu_docs WHERE uid = ?${app ? ' AND app = ?' : ''} ORDER BY updated_at DESC LIMIT 200`).bind(...(app ? [uid, app] : [uid])).all<Row>();
      return json({ docs: r.results || [] });
    }
    if (!app || !SLOT_RE.test(slot)) return bad('Nama cadangan tidak valid.');
    if (m === 'GET') {
      const e = await entitlement(env, uid);
      if (!canRead(e)) return need(e);
      const r = await env.DB.prepare('SELECT body, title, version, updated_at FROM edu_docs WHERE uid = ? AND app = ? AND slot = ?').bind(uid, app, slot).first<Row>();
      if (!r) return json({ error: 'notfound', detail: 'Cadangan tidak ditemukan.' }, 404);
      const inline = r.body as ArrayBuffer | Uint8Array | null;
      let payload: BodyInit | null = inline && inline.byteLength ? inline : null;
      if (!payload) {
        const o = await env.MEDIA.get(docKey(uid, app, slot));
        if (!o) return json({ error: 'notfound', detail: 'Isi cadangan tidak ditemukan di penyimpanan. Simpan ulang dari studio.' }, 404);
        payload = o.body;
      }
      return new Response(payload, { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Version': String(r.version), 'X-Title': encodeURIComponent(String(r.title)), 'X-Updated': String(r.updated_at) } });
    }
    if (m === 'DELETE') {
      await env.DB.prepare('DELETE FROM edu_docs WHERE uid = ? AND app = ? AND slot = ?').bind(uid, app, slot).run();
      await env.MEDIA.delete(docKey(uid, app, slot));
      return json({ ok: true });
    }
    if (m === 'PUT') {
      const e = await entitlement(env, uid);
      if (!canApp(e, app)) return need(e, app);
      const len = Number(req.headers.get('Content-Length') || 0);
      if (len > MAX_DOC) return bad('Cadangan terlalu besar (maks. 1,5 MB setelah dipadatkan). Kurangi gambar yang disisipkan langsung.', 413);
      const body = await readBytes(req, MAX_DOC);
      if (!body?.byteLength) return bad('Cadangan kosong atau terlalu besar (maks. 1,5 MB setelah dipadatkan).', 413);
      const b = new Uint8Array(body, 0, 2); if (b[0] !== 0x1f || b[1] !== 0x8b) return bad('Format cadangan tidak dikenal.');
      let title = ''; try { title = clip(decodeURIComponent(req.headers.get('X-Title') || ''), 80); } catch { title = ''; }
      const base = Number(req.headers.get('X-Base-Version') || 0), force = req.headers.get('X-Force') === '1';
      const cur = await env.DB.prepare('SELECT version, bytes FROM edu_docs WHERE uid = ? AND app = ? AND slot = ?').bind(uid, app, slot).first<Row>();
      const u = await usage(env, uid);
      if (!cur && u.docs >= e.docs_limit) return bad(`Batas ${e.docs_limit} cadangan untuk paket Anda tercapai. Hapus cadangan lama di halaman Akun.${e.trial ? BUY : ''}`, 409);
      if (u.doc_bytes + u.file_bytes - (Number(cur?.bytes) || 0) + body.byteLength > e.storage_mb * 1048576) return bad('Kapasitas penyimpanan paket Anda penuh. Hapus berkas atau cadangan lama.' + (e.trial ? BUY : ''), 409);
      if (cur && !force && base !== Number(cur.version)) return json({ error: 'conflict', detail: 'Cadangan di cloud lebih baru dari yang Anda buka (disimpan dari perangkat lain). Pulihkan dulu atau timpa dengan sengaja.', version: cur.version }, 409);
      const v = (Number(cur?.version) || 0) + 1, at = nowIso();
      const lama = await env.DB.prepare('SELECT title, bytes, version, updated_at, length(body) AS isi FROM edu_docs WHERE uid = ? AND app = ? AND slot = ?').bind(uid, app, slot).first<Row>();
      const w = await env.DB.prepare('INSERT INTO edu_docs (uid, app, slot, title, body, bytes, version, updated_at) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM edu_docs WHERE uid = ? AND app = ? AND slot = ?) OR (SELECT COUNT(*) FROM edu_docs WHERE uid = ?) < ? ON CONFLICT(uid, app, slot) DO UPDATE SET title = excluded.title, bytes = excluded.bytes, version = excluded.version, updated_at = excluded.updated_at WHERE edu_docs.version = ?')
        .bind(uid, app, slot, title || slot, new Uint8Array(0), body.byteLength, v, at, uid, app, slot, uid, e.docs_limit, Number(cur?.version) || 0).run();
      if (!w.meta.changes) return json({ error: 'conflict', detail: 'Cadangan lain sedang disimpan dari perangkat lain. Tunggu sebentar, lalu simpan lagi.' }, 409);
      try { await env.MEDIA.put(docKey(uid, app, slot), body, { httpMetadata: { contentType: 'application/octet-stream' } }); }
      catch (err) {
        await (lama ? env.DB.prepare('UPDATE edu_docs SET title = ?, bytes = ?, version = ?, updated_at = ? WHERE uid = ? AND app = ? AND slot = ? AND version = ?').bind(lama.title, lama.bytes, lama.version, lama.updated_at, uid, app, slot, v)
          : env.DB.prepare('DELETE FROM edu_docs WHERE uid = ? AND app = ? AND slot = ? AND version = ?').bind(uid, app, slot, v)).run();
        throw err;
      }
      if (Number(lama?.isi)) await env.DB.prepare('UPDATE edu_docs SET body = ? WHERE uid = ? AND app = ? AND slot = ? AND version = ?').bind(new Uint8Array(0), uid, app, slot, v).run();
      return json({ ok: true, version: v, updated_at: at, bytes: body.byteLength });
    }
  }

  if (seg[0] === 'files') {
    if (m === 'GET' && !seg[1]) {
      const r = await env.DB.prepare('SELECT key, name, type, bytes, created_at FROM edu_files WHERE uid = ? ORDER BY created_at DESC LIMIT 300').bind(uid).all<Row>();
      return json({ files: (r.results || []).map(x => ({ ...x, url: '/media/edu/' + x.key })) });
    }
    if (m === 'POST' && !seg[1]) {
      if (env.RATE_LIMITER_UPLOAD && !(await env.RATE_LIMITER_UPLOAD.limit({ key: 'edu:' + uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak unggahan. Tunggu sebentar.' }, 429);
      const e = await entitlement(env, uid);
      if (!anyStudio(e)) return need(e);
      const type = (req.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase(), ext = FILE_TYPES[type];
      if (!ext) return bad('Jenis berkas tidak didukung. Pakai PNG, JPG, WEBP, GIF, PDF, atau MP3.', 415);
      const img = type.startsWith('image/'), lim = img ? MAX_IMG : MAX_FILE, limTxt = img ? 'gambar maks. 750 KB setelah dikompres' : 'maks. 5 MB';
      if (Number(req.headers.get('Content-Length') || 0) > lim) return bad(`Berkas terlalu besar (${limTxt}).`, 413);
      const body = await readBytes(req, lim);
      if (!body?.byteLength) return bad(`Berkas kosong atau terlalu besar (${limTxt}).`, 413);
      const sn = sniff(new Uint8Array(body, 0, Math.min(body.byteLength, 65536)), type);
      if (!sn.ok) return bad('Isi berkas tidak sesuai jenisnya.', 415);
      if (img && (!sn.w || !sn.h || sn.w > MAX_PX || sn.h > MAX_PX)) return bad(`Ukuran gambar maks. ${MAX_PX} piksel per sisi. Unggah lewat halaman Akun agar dikompres otomatis.`, 413);
      const key = (await sha256(uid + ':' + hex(await crypto.subtle.digest('SHA-256', body)))).slice(0, 24) + '.' + ext;
      const dup = await env.DB.prepare('SELECT key, bytes FROM edu_files WHERE key = ? AND uid = ?').bind(key, uid).first<Row>();
      if (dup) return json({ ok: true, key, url: '/media/edu/' + key, bytes: Number(dup.bytes), duplicate: true });
      const u = await usage(env, uid);
      if (u.doc_bytes + u.file_bytes + body.byteLength > e.storage_mb * 1048576) return bad('Kapasitas penyimpanan paket Anda penuh. Hapus berkas lama.' + (e.trial ? BUY : ''), 409);
      let name = ''; try { name = clip(decodeURIComponent(req.headers.get('X-Name') || ''), 120); } catch { name = ''; }
      await env.MEDIA.put('edu/' + key, body, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
      await env.DB.prepare('INSERT OR IGNORE INTO edu_files (key, uid, name, type, bytes, created_at) VALUES (?,?,?,?,?,?)').bind(key, uid, name || key, type, body.byteLength, nowIso()).run();
      return json({ ok: true, key, url: '/media/edu/' + key, bytes: body.byteLength });
    }
    if (m === 'DELETE' && seg[1] && FILE_RE.test(seg[1])) {
      const r = await env.DB.prepare('DELETE FROM edu_files WHERE key = ? AND uid = ? RETURNING key').bind(seg[1], uid).first<Row>();
      if (r) { const c = edgeCache(); ctx.waitUntil(Promise.all([env.MEDIA.delete('edu/' + seg[1]), ...(c ? hosts(env, new URL(req.url).origin).map(o => c.delete(new Request(o + '/media/edu/' + seg[1])).catch(() => false)) : [])])); }
      return json({ ok: true });
    }
  }

  if (seg[0] === 'pages') return pages(req, env, ctx, uid, seg[1] || '');
  if (seg[0] === 'live') return handleLive(req, env, uid, await entitlement(env, uid), seg.slice(1));
  if (seg[0] === 'links') {
    if (m === 'GET') {
      const r = await env.DB.prepare('SELECT kind, ref, collector, title, class_id, class_name, kolom, auto, synced_at, updated_at FROM edu_grade_links WHERE uid = ? ORDER BY updated_at DESC LIMIT 200').bind(uid).all<Row>();
      return json({ links: r.results || [] });
    }
    const d = await readJson(req, 2000);
    const kind = ['quiz', 'worksheet', 'materi', 'game'].includes(String(d?.kind)) ? String(d?.kind) : '', ref = clip(d?.ref, 100);
    if (!kind || !ref) return bad('Kegiatan tidak valid.');
    if (m === 'DELETE') { await env.DB.prepare('DELETE FROM edu_grade_links WHERE uid = ? AND kind = ? AND ref = ?').bind(uid, kind, ref).run(); return json({ ok: true }); }
    if (m === 'PUT') {
      const col = clip(d?.collector, 36), cls = clip(d?.class_id, 36), kolom = /^(f([0-9]|1[0-4])|sts|sas)$/.test(String(d?.kolom)) ? String(d?.kolom) : '';
      const colOk = kind === 'game'
        ? UUID_RE.test(col) && col === ref && Boolean(await env.DB.prepare('SELECT id FROM edu_game_links WHERE id = ? AND uid = ?').bind(col, uid).first<Row>())
        : CID_RE.test(col);
      if (!colOk || !UUID_RE.test(cls) || !kolom) return bad('Pilihan kelas atau kolom nilai tidak valid.');
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM edu_grade_links WHERE uid = ?').bind(uid).first<Row>();
      if (Number(n?.n) >= 200) return bad('Batas 200 sambungan nilai tercapai. Hapus yang lama.', 409);
      const sync = typeof d?.synced_at === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(d.synced_at) ? d.synced_at : '';
      await env.DB.prepare(`INSERT INTO edu_grade_links (uid, kind, ref, collector, title, class_id, class_name, kolom, auto, synced_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT (uid, kind, ref) DO UPDATE SET collector = excluded.collector, title = excluded.title, class_id = excluded.class_id, class_name = excluded.class_name, kolom = excluded.kolom, auto = excluded.auto, synced_at = CASE WHEN excluded.synced_at <> '' THEN excluded.synced_at ELSE edu_grade_links.synced_at END, updated_at = excluded.updated_at`)
        .bind(uid, kind, ref, col, clip(d?.title, 120) || 'Kegiatan', cls.toLowerCase(), clip(d?.class_name, 80), kolom, d?.auto ? 1 : 0, sync, nowIso()).run();
      return json({ ok: true });
    }
    return json({ error: 'notfound' }, 404);
  }
  if (seg[0] === 'collectors') {
    const id = seg[1] || '';
    if (m === 'GET' && !id) {
      const r = await env.DB.prepare(`SELECT c.id, c.label, c.active, c.created_at,
        (SELECT COUNT(*) FROM edu_attempts a WHERE a.collector = c.id AND a.status NOT IN ('issued', 'void')) AS results,
        (SELECT COUNT(*) FROM edu_quiz_cfg q WHERE q.collector = c.id AND q.active = 1) AS quizzes
        FROM edu_collectors c WHERE c.uid = ? ORDER BY c.created_at DESC LIMIT 50`).bind(uid).all<Row>();
      return json({ collectors: r.results || [] });
    }
    if (m === 'POST' && !id) {
      const d = await readJson(req, 2000);
      const e = await entitlement(env, uid);
      const want = COLLECT_APPS.includes(String(d?.app)) ? String(d?.app) : ''; if (want ? !canApp(e, want) : !canCollect(e)) return need(e, want || 'quiz-studio'); if (d?.auto === true) {
        const own = await env.DB.prepare('SELECT id FROM edu_collectors WHERE uid = ? AND label = ? ORDER BY created_at LIMIT 1').bind(uid, AUTO_LABEL).first<Row>();
        if (own) { const tk = rid(40); await env.DB.prepare('UPDATE edu_collectors SET admin_hash = ? WHERE id = ?').bind(await sha256(tk), own.id).run(); return json({ ok: true, id: own.id, admin_token: tk, auto: true }); }
      }
      const label = d?.auto === true ? AUTO_LABEL : sebaris(d?.label, 80) || 'Pengumpul hasil';
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM edu_collectors WHERE uid = ?').bind(uid).first<Row>();
      if (Number(n?.n) >= 20) return bad('Batas 20 pengumpul tercapai. Hapus yang tidak dipakai.', 409);
      const cid = rid(24), token = rid(40);
      await env.DB.prepare('INSERT INTO edu_collectors (id, uid, label, admin_hash, active, created_at) VALUES (?,?,?,?,1,?)').bind(cid, uid, label, await sha256(token), nowIso()).run();
      return json({ ok: true, id: cid, admin_token: token });
    }
    if (!CID_RE.test(id)) return bad('Pengumpul tidak valid.');
    const own = await env.DB.prepare('SELECT id FROM edu_collectors WHERE id = ? AND uid = ?').bind(id, uid).first<Row>();
    if (!own) return json({ error: 'notfound', detail: 'Pengumpul tidak ditemukan.' }, 404);
    if (m === 'GET' && seg[2] === 'results') {
      return json(await halamanHasil(env, id, new URL(req.url).searchParams));
    }
    if (m === 'POST' && seg[2] === 'ulang') {
      const d = await readJson(req, 500), at = s(d?.id, 100);
      if (!ID_RE.test(at)) return bad('Kiriman tidak valid.');
      const u = await env.DB.prepare("UPDATE edu_attempts SET status = 'void', id = id || '.b' || ? WHERE id = ? AND collector = ? AND status <> 'void'").bind(rid(6), at, id).run();
      return u.meta.changes ? json({ ok: true }) : json({ error: 'notfound', detail: 'Kiriman tidak ditemukan.' }, 404);
    }
    if (m === 'POST' && seg[2] === 'token') {
      const token = rid(40);
      await env.DB.prepare('UPDATE edu_collectors SET admin_hash = ? WHERE id = ?').bind(await sha256(token), id).run();
      return json({ ok: true, admin_token: token });
    }
    if (m === 'POST' && seg[2] === 'active') {
      const d = await readJson(req, 200);
      await env.DB.prepare('UPDATE edu_collectors SET active = ? WHERE id = ?').bind(d?.active ? 1 : 0, id).run();
      return json({ ok: true });
    }
    if (m === 'DELETE' && !seg[2]) {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM edu_attempts WHERE collector = ?').bind(id),
        env.DB.prepare('DELETE FROM edu_quiz_cfg WHERE collector = ?').bind(id),
        env.DB.prepare('DELETE FROM edu_collectors WHERE id = ?').bind(id),
      ]);
      return json({ ok: true });
    }
  }
  return json({ error: 'notfound' }, 404);
}

async function readJson(req: Request, max: number): Promise<Row | null> {
  const t = await readText(req, max * 3); if (!t || t.length > max) return null;
  try { const d = JSON.parse(t); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; }
}

const cors = { 'Access-Control-Allow-Origin': '*', 'Cross-Origin-Resource-Policy': 'cross-origin' };
const qok = (d: Row) => json({ ok: true, ...d }, 200, cors);
const qfail = (code: string, message: string) => json({ ok: false, code, message }, 200, cors);
const s = (v: unknown, n: number) => teks(v).slice(0, n);
export const norm = (v: unknown) => s(v, 4000).replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

type KeyItem = { id: string; type: string; points: number; key: string[]; explanation: string };
const given = (type: string, a: unknown) => {
  if (!Array.isArray(a)) return false;
  if (type === 'multiple_select' || type === 'matching') return a.some(x => s(x, 4000).trim() !== '');
  return a.length > 0 && s(a[0], 4000).trim() !== '';
};
const letters = (arr: unknown[]) => [...new Set((arr || []).map(x => s(x, 10).toUpperCase().trim()).filter(Boolean))].sort();

export function scoreAnswers(keyList: KeyItem[], answers: Record<string, string[]>) {
  let earned = 0, total = 0, ok = 0, wrong = 0, blank = 0, manual = 0; const review: Row = {};
  for (const q of keyList) {
    const a = answers[q.id] || [], pts = Number(q.points) || 0, t = q.type, g = given(t, a), key = q.key || [];
    let ratio = 0, hits = 0;
    if (t === 'essay') { manual++; if (!g) blank++; review[q.id] = { correct: false, manual: true, key, explanation: q.explanation || '' }; continue; }
    total += pts;
    if (g) {
      if (t === 'short_answer') ratio = key.map(norm).filter(Boolean).includes(norm(a[0])) ? 1 : 0;
      else if (t === 'multiple_select') { const A = letters(a), K = letters(key); ratio = K.length && A.length === K.length && A.every((x, i) => x === K[i]) ? 1 : 0; }
      else if (t === 'matching') { key.forEach((k, i) => { if (norm(a[i]) !== '' && norm(a[i]) === norm(k)) hits++; }); ratio = key.length ? hits / key.length : 0; }
      else ratio = s(a[0], 200).toLowerCase() === s(key[0], 200).toLowerCase() ? 1 : 0;
    }
    if (!g) blank++; else { earned += pts * ratio; if (ratio === 1) ok++; else wrong++; }
    review[q.id] = { correct: g && ratio === 1, ratio, hits, of: key.length, key, explanation: q.explanation || '' };
  }
  return { score: total ? Math.round(earned / total * 1000) / 10 : (manual ? null : 0), correct: ok, wrong, unanswered: blank, manual, review };
}

function cleanAnswers(raw: unknown, keyList: KeyItem[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}; if (!raw || typeof raw !== 'object') return out;
  for (const q of keyList) {
    const a = (raw as Row)[q.id]; if (!Array.isArray(a) || !a.length) continue;
    out[q.id] = q.type === 'multiple_select' ? a.slice(0, 8).map(x => s(x, 4)) : q.type === 'matching' ? a.slice(0, 10).map(x => s(x, 200)) : [s(a[0], q.type === 'essay' ? 3000 : 500)];
  }
  return out;
}

const MAKS_SENAMA = 3;
const sidikPerangkat = async (v: unknown): Promise<string> => typeof v === 'string' && /^[a-z0-9]{24,64}$/.test(v) ? sha256('perangkat|' + v) : '';
const HASIL_BARIS = 500, HASIL_BARIS_RINGKAS = 1000, HASIL_UKURAN = 4_000_000;
const KEMBAR = `(a.status NOT IN ('issued', 'void') AND (SELECT CASE WHEN a.kind = 'quiz' THEN COUNT(DISTINCT CASE WHEN instr(COALESCE(b.token_hash, ''), '.') > 0 THEN substr(b.token_hash, instr(b.token_hash, '.') + 1) ELSE '' END) ELSE COUNT(*) END
  FROM edu_attempts b WHERE b.collector = a.collector AND b.quiz_id = a.quiz_id AND b.name_key = a.name_key AND b.kind = a.kind AND b.status NOT IN ('issued', 'void')) > 1)`;

export async function halamanHasil(env: Env, id: string, par: URLSearchParams): Promise<{ results: Row[]; lanjut: string | null }> {
  const ref = clip(par.get('ref'), 100), ringkas = par.get('ringkas') === '1', dariHal = clip(par.get('dari'), 300), pisah = dariHal.indexOf('|'), waktu = dariHal.slice(0, Math.max(0, pisah)), akhir = dariHal.slice(pisah + 1);
  const syarat = ['a.collector = ?', par.get('semua') === '1' ? "a.status <> 'void'" : "a.status NOT IN ('issued', 'void')"], isi: unknown[] = [id];
  if (ref) { syarat.push('a.quiz_id = ?'); isi.push(ref); }
  if (waktu && akhir) { syarat.push('(a.created_at, a.id) < (?, ?)'); isi.push(waktu, akhir); }
  const dari = `FROM edu_attempts a WHERE ${syarat.join(' AND ')} ORDER BY a.created_at DESC, a.id DESC LIMIT ?`;
  let ambil = HASIL_BARIS_RINGKAS;
  if (!ringkas) {
    const ukur = (await env.DB.prepare(`SELECT LENGTH(a.result) AS n ${dari}`).bind(...isi, HASIL_BARIS).all<Row>()).results || [];
    let jumlah = 0; ambil = 0;
    for (const x of ukur) { jumlah += Number(x.n) || 0; if (ambil && jumlah > HASIL_UKURAN) break; ambil++; }
    if (!ambil) return { results: [], lanjut: null };
  }
  const hasil = ringkas ? "CASE WHEN json_valid(a.result) THEN json_object('score', json_extract(a.result, '$.score')) END" : 'a.result';
  const rows = (await env.DB.prepare(`SELECT a.id, a.kind, a.quiz_id, a.version, a.title, a.name, a.cls, a.num, a.status, ${hasil} AS result, a.created_at, ${KEMBAR} AS kembar ${dari}`).bind(...isi, ambil + 1).all<Row>()).results || [];
  const lagi = rows.length > ambil, bagian = lagi ? rows.slice(0, ambil) : rows, ujung = bagian[bagian.length - 1];
  return { results: bagian.map(({ kembar, ...x }) => ({ ...x, result: x.result ? JSON.parse(x.result) : null, ...(kembar ? { kembar: true } : {}) })), lanjut: lagi ? `${ujung.created_at}|${ujung.id}` : null };
}

const nilaiSah = (v: unknown): number | null => { const n = v == null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? Math.round(Math.max(0, Math.min(100, n)) * 100) / 100 : null; };
const pecahan = (v: unknown, maks: number): number => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(maks, n)) : 0; };
const bulat = (v: unknown, maks: number): number => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(maks, n)) : 0; };

const RESULT_MAX = 48_000;
export function fitResult(result: Row): string {
  let out = JSON.stringify(result);
  if (out.length <= RESULT_MAX) return out;
  const r: Row = { ...result, trimmed: true };
  const cut = (v: unknown, n: number) => { const t = String(v ?? ''); return t.length > n ? t.slice(0, n) + '…' : t; };
  for (const lim of [3000, 2000, 1200, 600, 200, 60]) {
    if (Array.isArray(r.rows)) r.rows = (r.rows as Row[]).map(x => ({ ...x, q: cut(x.q, Math.min(lim, 150)), a: cut(x.a, lim) }));
    if (r.answers && typeof r.answers === 'object') { const a: Row = {}; for (const [k, v] of Object.entries(r.answers as Row)) a[k] = (Array.isArray(v) ? v : [v]).map(x => cut(x, lim)); r.answers = a; }
    out = JSON.stringify(r);
    if (out.length <= RESULT_MAX) return out;
  }
  while (Array.isArray(r.rows) && r.rows.length && out.length > RESULT_MAX) { r.rows = (r.rows as Row[]).slice(0, Math.floor((r.rows as Row[]).length * 0.7)); out = JSON.stringify(r); }
  if (out.length > RESULT_MAX) { delete r.answers; delete r.rows; out = JSON.stringify(r); }
  return out;
}
const RESERVE_SHARE = 0.2;
const OPEN_EXTRA = 50;
async function ownerOk(env: Env, uid: string, app: string, slack = 1, reserve = false): Promise<string | null> {
  const e = await entitlement(env, uid);
  if (!canApp(e, app)) return 'Pengumpulan hasil dinonaktifkan: paket PRO guru tidak aktif.';
  const r = await env.DB.prepare('SELECT submissions FROM edu_usage WHERE uid = ? AND month = ?').bind(uid, month()).first<Row>();
  let used = Number(r?.submissions) || 0;
  if (reserve && used < e.submissions_month) {
    const f = await env.DB.prepare("SELECT COUNT(DISTINCT a.collector || '|' || a.quiz_id || '|' || a.name_key) AS n FROM edu_attempts a JOIN edu_collectors c ON c.id = a.collector WHERE c.uid = ? AND a.created_at > ? AND a.status = 'issued' AND a.expires_ms > ?").bind(uid, new Date(Date.now() - 2 * 864e5).toISOString(), Date.now()).first<Row>();
    const open = Number(f?.n) || 0;
    if (open >= e.submissions_month + OPEN_EXTRA) return 'Terlalu banyak pengerjaan yang dimulai tetapi belum dikirim. Coba lagi beberapa menit lagi.';
    used += Math.min(open, Math.ceil(e.submissions_month * RESERVE_SHARE));
  }
  if (used >= Math.ceil(e.submissions_month * slack)) return e.trial ? 'Jatah kiriman PRO Gratis guru bulan ini sudah habis. Hubungi guru.' : 'Kuota pengumpulan bulan ini sudah habis. Hubungi guru.';
  return null;
}
async function limited(env: Env, key: string, busy: boolean): Promise<boolean> {
  const rl = busy ? env.RATE_LIMITER_COLLECT || env.RATE_LIMITER_PUBLIC : env.RATE_LIMITER_PUBLIC;
  return !!rl && !(await rl.limit({ key })).success;
}
const bump = (env: Env, uid: string) => [month(), TOTAL].map(m => env.DB.prepare('INSERT INTO edu_usage (uid, month, submissions) VALUES (?,?,1) ON CONFLICT(uid, month) DO UPDATE SET submissions = submissions + 1').bind(uid, m));

const bukanTautan = () => new Response('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alamat pengumpul hasil</title><body style="font-family:system-ui,sans-serif;max-width:34rem;margin:12vh auto;padding:0 1rem;color:#171717;line-height:1.5"><h1 style="font-size:1.35rem">Ini alamat pengumpul hasil, bukan tautan murid</h1><p>Alamat ini hanya dipakai lembar dan kuis untuk mengirim nilai ke akun guru, jadi tidak bisa dibuka sebagai halaman.</p><p><b>Untuk guru:</b> di studio PRO buka langkah Kirim atau Terbit, tekan <b>Buat tautan murid</b>, lalu bagikan tautan yang berawalan <code>edu.rutusdev.com/s/</code> beserta QR-nya.</p><p><b>Untuk murid:</b> minta tautan terbaru kepada guru Anda.</p></body></html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Rd-Csp': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'", 'X-Robots-Tag': 'noindex, nofollow' } });

export async function collector(req: Request, env: Env, id: string): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
  if (req.method === 'GET' && (req.headers.get('Sec-Fetch-Dest') === 'document' || /text\/html/.test(req.headers.get('Accept') || ''))) return bukanTautan();
  if (missBlocked(req)) return qfail('busy', 'Terlalu banyak alamat yang salah dari jaringan ini. Tunggu satu menit lalu coba lagi.');
  if (!CID_RE.test(id)) return qfail('invalid', 'Alamat pengumpul tidak valid.');
  if (req.method === 'GET' && await limited(env, 'qg:' + id + ':' + clientIp(req), true)) return qfail('busy', 'Server sedang sibuk. Coba lagi sebentar.');
  const c = await env.DB.prepare('SELECT uid, admin_hash, active FROM edu_collectors WHERE id = ?').bind(id).first<Row>();
  if (!c) { await noteMiss(env, req); return qfail('inactive', 'Alamat pengumpul tidak ditemukan.'); }
  if (req.method === 'GET') return qok({ service: 'quiz-studio-connected', version: QUIZ_VERSION, configured: true, enabled: !!c.active });
  if (req.method !== 'POST') return qfail('invalid', 'Metode tidak didukung.');
  const raw = await readText(req, 200_000); if (!raw || raw.length > 150_000) return qfail('invalid', 'Ukuran data tidak valid.');
  let d: Row; try { d = JSON.parse(raw); } catch { return qfail('invalid', 'Data tidak dapat dibaca.'); }
  if (!d || typeof d !== 'object') return qfail('invalid', 'Data tidak valid.');
  const sub = d.action === 'submit' && typeof d.attempt_id === 'string' && ID_RE.test(d.attempt_id);
  const ip = clientIp(req), over = sub ? (await limited(env, 'qa:' + d.attempt_id, false)) || (await limited(env, 'qs:' + id + ':' + ip, true)) : await limited(env, 'qc:' + id + ':' + ip, true);
  if (over) return qfail('busy', 'Server sedang sibuk. Coba lagi sebentar.');
  const uid = String(c.uid);

  const perangkat = await sidikPerangkat(d.kunci);
  const TERCATAT = { score: null, correct: 0, wrong: 0, pending: 0, tercatat: true };
  const senama = async (kind: string, ref: string, nk: string) => {
    const r = (await env.DB.prepare("SELECT token_hash FROM edu_attempts WHERE collector = ? AND kind = ? AND quiz_id = ? AND name_key = ? AND status <> 'void' LIMIT ?").bind(id, kind, ref, nk, MAKS_SENAMA).all<Row>()).results || [];
    return { ada: r.length > 0, penuh: r.length >= MAKS_SENAMA, sendiri: !!perangkat && r.some(x => x.token_hash === perangkat) };
  };
  const simpanKiriman = (kind: 'worksheet' | 'materi', x: { aid: string; ref: string; versi: number; judul: string; nk: string; nama: string; kelas: string; hasil: string }) => {
    const now = Date.now();
    return env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO edu_attempts (id, collector, kind, quiz_id, version, title, token_hash, name_key, name, cls, num, started_ms, expires_ms, status, result, created_at) SELECT ?,?,?,?,?,?,?,?,?,?,'',?,?,'submitted',?,? WHERE (SELECT COUNT(*) FROM edu_attempts WHERE collector = ? AND kind = ? AND quiz_id = ? AND name_key = ? AND status <> 'void') < ?")
        .bind(x.aid, id, kind, x.ref, x.versi, x.judul, perangkat || null, x.nk, x.nama, x.kelas, now, now, x.hasil, nowIso(), id, kind, x.ref, x.nk, MAKS_SENAMA),
      ...bump(env, uid),
    ]);
  };
  if (d.format === 'rutus-worksheet-check') {
    if (!c.active) return qfail('disabled', 'Pengumpulan hasil dinonaktifkan oleh guru.');
    const name = sebaris(d.student?.name, 80), cls = sebaris(d.student?.['class'], 40);
    if (!name) return qfail('invalid', 'Nama belum diisi.');
    const got = await senama('worksheet', s(d.worksheet?.id || 'lembar', 80), norm(name) + '|' + norm(cls));
    if (got.ada && (!perangkat || got.sendiri || got.penuh)) return qok({ already: true, result: TERCATAT });
    const why = await ownerOk(env, uid, 'worksheet-studio'); if (why) return qfail('inactive', why);
    return qok({ already: false, ada: got.ada });
  }
  if (d.format === 'rutus-materi-check') {
    if (!c.active) return qfail('disabled', 'Pengumpulan hasil dinonaktifkan oleh guru.');
    const name = sebaris(d.nama, 80), cls = sebaris(d.kelas, 40);
    if (!name) return qfail('invalid', 'Nama belum diisi.');
    const got = await senama('materi', s(d.ref, 80) || 'materi', norm(name) + '|' + norm(cls));
    if (got.ada && (!perangkat || got.sendiri || got.penuh)) return qok({ already: true, result: TERCATAT });
    const why = await ownerOk(env, uid, d.app === 'learning-media-studio' ? 'learning-media-studio' : 'lesson-planner'); if (why) return qfail('inactive', why);
    return qok({ already: false, ada: got.ada });
  }
  if (d.format === 'rutus-worksheet-submit') {
    if (!c.active) return qfail('disabled', 'Pengumpulan hasil dinonaktifkan oleh guru.');
    if (!d.student || !d.worksheet || !d.result || !Array.isArray(d.rows)) return qfail('invalid', 'Format tidak valid.');
    const aid = 'ws-' + (await sha256(id + '|' + s(d.attempt, 200))).slice(0, 32);
    if (await env.DB.prepare('SELECT 1 FROM edu_attempts WHERE id = ?').bind(aid).first()) return qok({ duplicate: true });
    const why = await ownerOk(env, uid, 'worksheet-studio', 1.1); if (why) return qfail('inactive', why);
    const r = d.result as Row, name = sebaris(d.student.name, 80), cls = sebaris(d.student['class'], 40), ref = s(d.worksheet.id || 'lembar', 80), nk = norm(name) + '|' + norm(cls);
    const prev = await senama('worksheet', ref, nk);
    if (prev.sendiri || prev.penuh) return qok({ duplicate: true, already: true, result: TERCATAT });
    const result = { score: nilaiSah(r.score), correct: bulat(r.correct, 500), wrong: bulat(r.wrong, 500), pending: bulat(r.pending, 500), answered: bulat(r.answered, 500) + '/' + bulat(r.questions, 500), duration_seconds: bulat(d.duration_sec, 30 * 86400), finished_at: s(d.finished_at, 40), warnings: bulat(d.guard?.violations, 9999), rows: (d.rows as Row[]).slice(0, 200).map(x => ({ n: s(x?.n, 10), q: s(x?.q, 300), a: s(x?.a, 5000), g: s(x?.g, 40) })) };
    await simpanKiriman('worksheet', { aid, ref, versi: Math.max(1, bulat(d.worksheet.version, 1e6)), judul: sebaris(d.worksheet.title, 120), nk, nama: name || 'Tanpa nama', kelas: cls, hasil: fitResult(result) });
    return qok({ kembar: prev.ada });
  }

  if (d.format === 'rutus-materi-submit') {
    if (!c.active) return qfail('disabled', 'Pengumpulan hasil dinonaktifkan oleh guru.');
    const name = sebaris(d.nama, 80), cls = sebaris(d.kelas, 40);
    if (!name) return qfail('invalid', 'Nama belum diisi.');
    const app = d.app === 'learning-media-studio' ? 'learning-media-studio' : 'lesson-planner';
    const aid = 'mt-' + (await sha256(id + '|' + raw)).slice(0, 32);
    if (await env.DB.prepare('SELECT 1 FROM edu_attempts WHERE id = ?').bind(aid).first()) return qok({ duplicate: true });
    const ref = s(d.ref, 80) || 'materi', nk = norm(name) + '|' + norm(cls), prev = await senama('materi', ref, nk);
    if (prev.sendiri || prev.penuh) return qok({ duplicate: true, already: true, result: TERCATAT });
    const why = await ownerOk(env, uid, app, 1.1); if (why) return qfail('inactive', why);
    const list = (v: unknown, n: number) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : []).map(x => s(x, 400)).filter(x => x.trim()).slice(0, n);
    const pg = bulat(d.soal, 500), bn = Math.min(pg, bulat(d.benar, 500)), ur = list(d.uraian, 50), rf = list(d.refleksi, 20);
    const JENIS: Record<string, string> = { u: 'Perlu dicek guru', r: 'Refleksi', k: 'Interaksi Kelas' };
    const baris = Array.isArray(d.baris) ? (d.baris as Row[]).slice(0, 150).map(x => ({ j: s(x?.j, 1), n: s(x?.n, 10), q: s(x?.q, 300), a: s(x?.a, 2000) })).filter(x => JENIS[x.j] && x.q.trim()) : null;
    const rows = baris ? baris.map(x => ({ n: x.n, q: x.q, a: x.a, g: JENIS[x.j] })) : [...ur.map(x => ({ n: '', q: 'Uraian', a: x, g: 'Perlu dicek guru' })), ...rf.map(x => ({ n: '', q: 'Refleksi', a: x, g: '' }))];
    const result = { score: nilaiSah(d.nilai), correct: bn, wrong: pg - bn, pending: baris ? baris.filter(x => x.j === 'u').length : ur.length, answered: s(bn + '/' + pg, 20), duration_seconds: 0, rows };
    await simpanKiriman('materi', { aid, ref, versi: 1, judul: sebaris(d.materi, 120) || 'Materi', nk, nama: name, kelas: cls, hasil: fitResult(result) });
    return qok({ kembar: prev.ada });
  }

  const a = d.action;
  if (a === 'ping') return qok({ version: QUIZ_VERSION, configured: true });
  if (a === 'adminPing' || a === 'registerQuiz' || a === 'deactivateQuiz') {
    if (!eq(await sha256(s(d.admin_token, 200)), String(c.admin_hash))) { await noteMiss(env, req); return qfail('unauthorized', 'Token admin salah.'); }
    if (a === 'adminPing') return qok({ version: QUIZ_VERSION, sheet: 'Rutusdev Edu Cloud' });
    const q = d.config as Row;
    if (!q || !ID_RE.test(s(q.quiz_id, 100)) || !(Number(q.quiz_version) >= 1) || !Array.isArray(q.answer_key) || q.answer_key.length > 200) return qfail('invalid', 'Konfigurasi kuis tidak valid.');
    const qid = s(q.quiz_id, 80), ver = Math.min(1e9, Math.floor(Number(q.quiz_version)));
    if (a === 'deactivateQuiz') { await env.DB.prepare('UPDATE edu_quiz_cfg SET active = 0 WHERE collector = ? AND quiz_id = ?').bind(id, qid).run(); return qok({}); }
    const e = await entitlement(env, uid, true); if (!canApp(e, 'quiz-studio')) return qfail('inactive', 'Paket PRO Quiz Studio tidak aktif. Aktifkan di halaman Akun.');
    const key: KeyItem[] = (q.answer_key as Row[]).map(k => ({ id: s(k?.id, 60), type: s(k?.type, 20), points: pecahan(k?.points, 1000), key: (Array.isArray(k?.key) ? k.key : []).slice(0, 20).map((x: unknown) => s(x, s(k?.type, 20) === 'essay' ? 1000 : 200)), explanation: s(k?.explanation, 1000) }));
    const st = (q.settings || {}) as Row, settings = { duration_seconds: bulat(st.duration_seconds, 7 * 86400), attempt_limit: bulat(st.attempt_limit, 1000), question_count: key.length, show_explanation: !!st.show_explanation, include_answers: !!st.include_answers };
    await env.DB.batch([
      env.DB.prepare('UPDATE edu_quiz_cfg SET active = 0 WHERE collector = ? AND quiz_id = ? AND version <> ?').bind(id, qid, ver),
      env.DB.prepare('INSERT INTO edu_quiz_cfg (collector, quiz_id, version, title, settings, answer_key, active, created_at) VALUES (?,?,?,?,?,?,1,?) ON CONFLICT(collector, quiz_id, version) DO UPDATE SET title = excluded.title, settings = excluded.settings, answer_key = excluded.answer_key, active = 1')
        .bind(id, qid, ver, sebaris(q.quiz_title, 120), JSON.stringify(settings), JSON.stringify(key), nowIso()),
    ]);
    return qok({ registered: key.length });
  }
  if (!c.active) return qfail('disabled', 'Pengumpulan hasil dinonaktifkan oleh guru.');
  const qid = s(d.quiz_id, 100), ver = Number(d.quiz_version);
  if (!ID_RE.test(qid) || !(ver >= 1)) return qfail('invalid', 'Data kuis tidak valid.');
  const cfg = await env.DB.prepare('SELECT title, settings, answer_key, active, EXISTS (SELECT 1 FROM edu_quiz_cfg b WHERE b.collector = edu_quiz_cfg.collector AND b.quiz_id = edu_quiz_cfg.quiz_id AND b.active = 1) AS buka FROM edu_quiz_cfg WHERE collector = ? AND quiz_id = ? AND version = ?').bind(id, qid, ver).first<Row>();
  if (!cfg || !(a === 'submit' ? cfg.buka : cfg.active)) return qfail('inactive', a !== 'start' ? 'Kuis sudah ditutup oleh guru.' : cfg?.buka ? 'Guru sudah memperbarui kuis ini. Muat ulang halaman, lalu mulai lagi.' : 'Kuis tidak aktif atau belum didaftarkan guru.');
  const settings = JSON.parse(cfg.settings) as Row, keyList = JSON.parse(cfg.answer_key) as KeyItem[];

  if (a === 'start') {
    const name = sebaris(d.student_name, 80), kls = sebaris(d.student_class, 40);
    if (!name) return qfail('invalid', 'Data awal tidak lengkap.');
    if (env.RATE_LIMITER_COLLECT_ALL && !(await env.RATE_LIMITER_COLLECT_ALL.limit({ key: 'qall:' + id })).success) return qfail('busy', 'Terlalu banyak murid memulai bersamaan. Coba lagi sebentar.');
    const why = await ownerOk(env, uid, 'quiz-studio', 1, true); if (why) return qfail('inactive', why);
    const nameKey = norm(name) + '|' + norm(kls), limit = Number(settings.attempt_limit) || 0, now = Date.now();
    let maks = limit, ulang = false;
    if (limit > 0) {
      const u = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(CASE WHEN substr(token_hash, 66, 64) = ? THEN 1 ELSE 0 END) AS sendiri FROM edu_attempts WHERE collector = ? AND quiz_id = ? AND name_key = ? AND status <> 'void' AND (status <> 'issued' OR version = ?)").bind(perangkat || '-', id, qid, nameKey, ver).first<Row>();
      const n = Number(u?.n) || 0;
      if (n >= limit) {
        if (!perangkat || Number(u?.sendiri) >= limit || n >= limit + MAKS_SENAMA - 1) return qfail('attempt_limit', 'Batas percobaan untuk nama dan kelas ini sudah tercapai.');
        if (!d.lanjut) return qfail('nama_terpakai', 'Nama dan kelas ini sudah dipakai di perangkat lain. Bila kamu sudah pernah mengerjakan, jangan mulai lagi. Bila belum, kamu boleh mulai dan gurumu akan memeriksa kedua pengerjaan.');
        maks = limit + MAKS_SENAMA - 1; ulang = true;
      }
    }
    const dur = Number(settings.duration_seconds) || 0, expires = now + (dur ? dur * 1000 : 6 * 3600_000) + 600_000;
    const aid = 'att-' + now.toString(36) + '-' + rid(8), token = rid(48);
    const catat = await env.DB.prepare("INSERT INTO edu_attempts (id, collector, kind, quiz_id, version, title, token_hash, name_key, name, cls, num, started_ms, expires_ms, status, created_at) SELECT ?,?,'quiz',?,?,?,?,?,?,?,?,?,?,'issued',? WHERE ? = 0 OR (SELECT COUNT(*) FROM edu_attempts WHERE collector = ? AND quiz_id = ? AND name_key = ? AND status <> 'void' AND (status <> 'issued' OR version = ?)) < ?")
      .bind(aid, id, qid, ver, String(cfg.title), await sha256(token) + (perangkat ? '.' + perangkat + (ulang ? '.u' : '') : ''), nameKey, name, kls, sebaris(d.student_number, 8), now, expires, nowIso(), limit, id, qid, nameKey, ver, maks).run();
    if (!catat.meta.changes) return qfail('attempt_limit', 'Batas percobaan untuk nama dan kelas ini sudah tercapai.');
    return qok({ attempt_id: aid, token, started_at_ms: now, now_ms: now, deadline_ms: dur ? now + dur * 1000 : 0, version: QUIZ_VERSION });
  }
  if (a === 'submit') {
    const aid = s(d.attempt_id, 100), token = s(d.token, 200);
    if (!ID_RE.test(aid) || token.length < 32 || token.length > 128) return qfail('invalid', 'Data pengiriman tidak valid.');
    const row = await env.DB.prepare('SELECT * FROM edu_attempts WHERE id = ? AND collector = ?').bind(aid, id).first<Row>();
    if (!row) { await noteMiss(env, req); return qfail('invalid', 'Sesi pengerjaan tidak ditemukan.'); }
    const [sidikToken, alat = '', tanda = ''] = String(row.token_hash).split('.');
    if (!eq(sidikToken, await sha256(token)) || row.quiz_id !== qid || Number(row.version) !== ver) { await noteMiss(env, req); return qfail('invalid', 'Token pengerjaan tidak cocok.'); }
    if (row.status !== 'issued') { const pr = JSON.parse(row.result || '{}'); delete pr.answers; delete pr.events; return qok({ duplicate: true, result: pr }); }
    const batas = Number(settings.attempt_limit) || 0;
    if (batas > 0 && !cfg.active) {
      const u = await env.DB.prepare("SELECT COUNT(*) AS n FROM edu_attempts WHERE collector = ? AND quiz_id = ? AND name_key = ? AND status NOT IN ('void', 'issued') AND (? = '' OR substr(token_hash, 66, 64) = ?)").bind(id, qid, String(row.name_key), alat, alat).first<Row>();
      if (Number(u?.n) >= batas) return qfail('attempt_limit', 'Kuis versi baru sudah dikumpulkan atas nama ini, jadi jawaban versi lama tidak dicatat lagi.');
    }
    const now = Date.now(); if (now > Number(row.expires_ms)) return qfail('expired', 'Waktu pengiriman sudah lewat. Hubungi guru untuk pengumpulan manual.');
    const answers = cleanAnswers(d.answers, keyList), g = scoreAnswers(keyList, answers), answered = keyList.length - g.unanswered;
    const events = Array.isArray(d.events) ? (d.events as Row[]).slice(0, 300) : [], summary: Record<string, number> = {};
    for (const ev of events) { const t = s(ev?.type, 40).replace(/[^a-z_]/g, ''); if (t) summary[t] = (summary[t] || 0) + 1; }
    const started = Number(row.started_ms), dur = Math.round((now - started) / 1000), deadline = Number(settings.duration_seconds) || 0, hidden = Math.max(0, Math.min(dur, Number((d.client as Row)?.hidden_seconds) || 0));
    let status = d.reason === 'timeout' ? 'timeout' : d.reason === 'auto' ? 'auto_submitted' : 'submitted'; if (deadline && now > started + deadline * 1000 + 15000) status += '_late';
    const fmt = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 19) + '+07:00';
    const saved: Row = {}; for (const q of keyList) if (answers[q.id] && (settings.include_answers || q.type === 'essay')) saved[q.id] = answers[q.id];
    const result = { score: g.score, correct: g.correct, wrong: g.wrong, unanswered: g.unanswered, manual_pending: g.manual, answered, status, started_at: fmt(started), finished_at: fmt(now), finished_ms: now, duration_seconds: dur, active_seconds: Math.max(0, dur - hidden), warnings: summary.warning_shown || 0, events: summary, answers: Object.keys(saved).length ? saved : undefined };
    const upd = await env.DB.prepare("UPDATE edu_attempts SET status = ?, result = ? WHERE id = ? AND status = 'issued'").bind(status, fitResult(result), aid).run();
    if (upd.meta.changes) await env.DB.batch(bump(env, uid));
    const out: Row = { ...result }; delete out.answers; delete out.events; delete out.active_seconds; delete out.warnings;
    if (settings.show_explanation && tanda !== 'u') out.review = g.review;
    return qok({ result: out });
  }
  return qfail('invalid', 'Aksi tidak dikenal.');
}

const fileHeaders = (h: Headers) => {
  h.set('Cache-Control', 'private, max-age=86400');
  h.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  h.set('Referrer-Policy', 'no-referrer');
  h.set('X-Content-Type-Options', 'nosniff');
};

export async function serveEduFile(env: Env, name: string, head: boolean, req?: Request, ctx?: ExecutionContext): Promise<Response> {
  if (!FILE_RE.test(name)) return new Response('Not found', { status: 404 });
  const cache = typeof caches !== 'undefined' && req ? (caches as unknown as { default: Cache }).default : null, ck = req ? new Request(new URL(req.url).origin + '/media/edu/' + name) : null;
  if (cache && ck) {
    const hit = await cache.match(ck);
    if (hit) { const r = new Response(head ? null : hit.body, hit); fileHeaders(r.headers); return r; }
  }
  const o = await env.MEDIA.get('edu/' + name);
  if (!o) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } });
  const h = new Headers(); o.writeHttpMetadata(h);
  fileHeaders(h); h.set('ETag', o.httpEtag); h.set('Cross-Origin-Resource-Policy', 'cross-origin');
  if (name.endsWith('.pdf')) h.set('Content-Disposition', 'inline');
  const res = new Response(head ? null : o.body, { headers: h });
  if (cache && ck && !head && ctx) { const c = res.clone(), e = new Response(c.body, c); e.headers.set('Cache-Control', 'public, max-age=3600'); ctx.waitUntil(cache.put(ck, e)); }
  return res;
}

const uuidOf = (v: unknown) => UUID_RE.test(String(v || '')) ? String(v).toLowerCase() : '';
const intIn = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;

function adminCheck(action: string, d: Row): { args: Row } | { err: string } {
  const reason = clip(d.reason ?? d.note, 300);
  if (action === 'payment_confirm') {
    const total = typeof d.expected_total === 'number' ? d.expected_total : NaN;
    if (!UUID_RE.test(String(d.order_id || ''))) return { err: 'Tagihan tidak valid.' };
    if (!Number.isInteger(total) || total < 1 || total > 100_000_000) return { err: 'Nominal tagihan tidak valid.' };
    return { args: { order_id: String(d.order_id).toLowerCase(), expected_total: total, note: clip(d.note, 300) } };
  }
  if (action === 'payment_reject') {
    const note = clip(d.note, 300);
    if (!UUID_RE.test(String(d.order_id || ''))) return { err: 'Tagihan tidak valid.' };
    if (note.length < 3) return { err: 'Isi alasan penolakan agar guru tahu yang perlu diperbaiki.' };
    return { args: { order_id: String(d.order_id).toLowerCase(), note } };
  }
  if (action === 'grant' || action === 'extend') {
    const email = clip(d.email, 200).toLowerCase(), user_id = uuidOf(d.user_id), school_id = uuidOf(d.school_id);
    if (!user_id && !school_id && !EMAIL_RE.test(email)) return { err: 'Email guru tidak valid.' };
    if (!/^[a-z0-9]{3,20}$/.test(String(d.plan || ''))) return { err: 'Pilih paket.' };
    if (!intIn(d.days, 1, 400)) return { err: 'Lama akses harus 1–400 hari.' };
    if (!KEY_RE.test(String(d.grant_key || ''))) return { err: 'Kunci permintaan tidak valid. Muat ulang halaman.' };
    if (reason.length < 5) return { err: 'Isi alasan minimal 5 karakter.' };
    return { args: { email: email || undefined, user_id: user_id || undefined, school_id: school_id || undefined, plan: d.plan, days: d.days, grant_key: d.grant_key, reason, order_id: uuidOf(d.order_id) || undefined } };
  }
  if (action === 'revoke') {
    const user_id = uuidOf(d.user_id), school_id = uuidOf(d.school_id);
    if (!user_id === !school_id) return { err: 'Pilih satu guru atau satu sekolah.' };
    if (d.plan && !/^[a-z0-9]{3,20}$/.test(String(d.plan))) return { err: 'Paket tidak valid.' };
    if (reason.length < 5) return { err: 'Isi alasan minimal 5 karakter.' };
    return { args: { user_id: user_id || undefined, school_id: school_id || undefined, plan: d.plan || undefined, reason } };
  }
  if (action === 'suspend' || action === 'unsuspend') {
    if (!uuidOf(d.user_id)) return { err: 'Akun tidak valid.' };
    if (reason.length < 5) return { err: 'Isi alasan minimal 5 karakter.' };
    return { args: { user_id: uuidOf(d.user_id), reason } };
  }
  if (action === 'user_search') {
    const q = clip(d.q, 100).trim();
    if (q.length < 2) return { err: 'Ketik minimal 2 karakter email atau nama sekolah.' };
    return { args: { q } };
  }
  if (action === 'user_detail') return uuidOf(d.user_id) ? { args: { user_id: uuidOf(d.user_id) } } : { err: 'Akun tidak valid.' };
  if (action === 'customers_export') return { args: {} };
  if (action === 'plan_update') {
    if (!/^[a-z0-9]{3,20}$/.test(String(d.code || ''))) return { err: 'Paket tidak valid.' };
    if (!intIn(d.expected_price, 1, 100_000_000)) return { err: 'Harga lama tidak valid. Muat ulang.' };
    const out: Row = { code: d.code, expected_price: d.expected_price, reason };
    if (d.monthly_price !== undefined) { if (!intIn(d.monthly_price, 1000, 100_000_000)) return { err: 'Harga bulanan minimal Rp1.000.' }; if (Number(d.monthly_price) % 1000) return { err: 'Harga harus kelipatan Rp1.000 agar kode unik transfer tidak bertabrakan.' }; out.monthly_price = d.monthly_price; }
    if (d.active !== undefined) { if (typeof d.active !== 'boolean') return { err: 'Status jual tidak valid.' }; out.active = d.active; }
    if (d.name !== undefined) { const n = clip(d.name, 60).trim(); if (n.length < 3) return { err: 'Nama paket minimal 3 karakter.' }; out.name = n; }
    for (const [k, hi] of [['docs_limit', 1000], ['storage_mb', 20480], ['submissions_month', 100000]] as const) {
      if (d[k] !== undefined) { if (!intIn(d[k], 0, hi)) return { err: `Nilai ${k} di luar batas.` }; out[k] = d[k]; }
    }
    return { args: out };
  }
  return { err: 'Aksi tidak dikenal.' };
}

const USER_STATES = ['all', 'pending', 'trial', 'rejected', 'paid', 'guru', 'sekolah', 'lisensi', 'akses_admin', 'ended', 'free', 'suspended', 'sadira'];

export async function handleEduAdmin(env: Env, actor: string, method: string, sub: string | undefined, payload: Row | null, ctx?: ExecutionContext): Promise<Response> {
  await ensurePages(env);
  if (method === 'GET' && (sub === 'summary' || sub === undefined)) {
    if (!sadiraConfig(env)) return json({ configured: false });
    if (sub === undefined) {
      const r = await sadiraCall(env, actor, 'overview', {}, 'server_edu');
      return r.ok ? json({ configured: true, ...r.data }) : json({ error: 'upstream', detail: r.detail }, r.status);
    }
    const [r, p, l] = await Promise.all([sadiraCall(env, actor, 'summary', {}, 'server_edu'), sadiraCall(env, actor, 'pending', {}, 'server_edu_trial'),
      env.DB.prepare("SELECT COUNT(*) AS n FROM contact_messages WHERE state = 'baru' AND message LIKE '[Laporan konten]%'").first<Row>().catch(() => null)]);
    return r.ok ? json({ configured: true, ...r.data, signups_waiting: p.ok && Array.isArray(p.data.users) ? p.data.users.length : 0, reports_new: Number(l?.n) || 0 }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  if (method === 'GET' && (sub === 'reports' || sub === 'integrity')) {
    if (!sadiraConfig(env)) return json({ configured: false });
    const r = await sadiraCall(env, actor, sub, {}, 'server_edu_report');
    return r.ok ? json({ configured: true, ...r.data }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  if (method === 'GET' && sub === 'trial') {
    if (!sadiraConfig(env)) return json({ configured: false });
    const [r, d] = await Promise.all([sadiraCall(env, actor, 'stats', {}, 'server_edu_trial'),
      env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(submissions), 0) AS s FROM edu_usage WHERE month = ?").bind(TOTAL).first<Row>()]);
    return r.ok ? json({ configured: true, ...r.data, submit_accounts: Number(d?.n) || 0, submit_total: Number(d?.s) || 0 }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  if (method === 'POST' && sub === 'trial') {
    const act = String(payload?.action || ''), g = (payload?.args && typeof payload.args === 'object' ? payload.args : {}) as Row, reason = clip(g.reason, 300).trim();
    if (act === 'cfg_set') {
      if (!/^trial_[a-z_]{2,40}$/.test(String(g.key || '')) || !intIn(g.value, 0, 100000)) return json({ error: 'invalid', detail: 'Pengaturan tidak valid.' }, 400);
      if (reason.length < 5) return json({ error: 'invalid', detail: 'Isi alasan minimal 5 karakter.' }, 400);
      const r = await sadiraCall(env, actor, 'cfg_set', { key: g.key, value: Number(g.value), reason }, 'server_edu_trial');
      if (!r.ok) return json({ error: 'upstream', detail: r.detail }, r.status);
      forgetEnt();
      await env.DB.prepare("DELETE FROM edu_ent WHERE data LIKE '%\"trial\":true%' OR data LIKE '%\"status\":\"none\"%'").run();
      return json(r.data);
    }
    if (act === 'pending') {
      const r = await sadiraCall(env, actor, 'pending', {}, 'server_edu_trial');
      return r.ok ? json(r.data) : json({ error: 'upstream', detail: r.detail }, r.status);
    }
    if (act === 'approve' || act === 'reject') {
      const uid = uuidOf(g.user_id); if (!uid) return json({ error: 'invalid', detail: 'Akun tidak valid.' }, 400);
      if (act === 'reject' && reason.length < 5) return json({ error: 'invalid', detail: 'Isi alasan penolakan minimal 5 karakter.' }, 400);
      const r = await sadiraCall(env, actor, act, { user_id: uid, reason }, 'server_edu_trial');
      if (!r.ok) return json({ error: 'upstream', detail: r.detail }, r.status);
      forgetEnt();
      await env.DB.prepare('DELETE FROM edu_ent WHERE uid = ?').bind(uid).run();
      return json(r.data);
    }
    if (act === 'usage' || act === 'restore') {
      const uid = uuidOf(g.user_id); if (!uid) return json({ error: 'invalid', detail: 'Akun tidak valid.' }, 400);
      if (act === 'usage') {
        const [r, t] = await Promise.all([sadiraCall(env, actor, 'usage', { user_id: uid }, 'server_edu_trial'), env.DB.prepare('SELECT submissions FROM edu_usage WHERE uid = ? AND month = ?').bind(uid, TOTAL).first<Row>()]);
        return r.ok ? json({ ...r.data, submissions_total: Number(t?.submissions) || 0 }) : json({ error: 'upstream', detail: r.detail }, r.status);
      }
      if (!intIn(g.amount, 1, 1000)) return json({ error: 'invalid', detail: 'Jumlah pemulihan 1–1000.' }, 400);
      if (reason.length < 5) return json({ error: 'invalid', detail: 'Isi alasan minimal 5 karakter.' }, 400);
      const r = await sadiraCall(env, actor, 'restore', { user_id: uid, amount: Number(g.amount), reason }, 'server_edu_trial');
      return r.ok ? json(r.data) : json({ error: 'upstream', detail: r.detail }, r.status);
    }
    return json({ error: 'invalid', detail: 'Aksi tidak dikenal.' }, 400);
  }
  if (method === 'POST' && sub === 'users') {
    const act = String(payload?.action || ''), g = (payload?.args && typeof payload.args === 'object' ? payload.args : {}) as Row;
    const state = String(g.state || 'all'), q = clip(g.q, 100).trim(), page = g.page === undefined ? 0 : g.page;
    if (act !== 'list' && act !== 'export') return json({ error: 'invalid', detail: 'Aksi tidak dikenal.' }, 400);
    if (!USER_STATES.includes(state) || !intIn(page, 0, 1000)) return json({ error: 'invalid', detail: 'Filter tidak valid.' }, 400);
    const r = await sadiraCall(env, actor, act, act === 'list' ? { q, state, page: Number(page) } : {}, 'server_edu_users');
    return r.ok ? json({ ok: true, result: r.data }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  if (method === 'POST' && sub === 'aturan') return aturan(env, actor, payload, ctx);
  if (method === 'POST' && sub === 'keaktifan') return handleKeaktifan(env, actor, payload);
  if (method === 'POST' && sub === 'pages') {
    const act = String(payload?.action || ''), g = (payload?.args && typeof payload.args === 'object' ? payload.args : {}) as Row, id = reportPageId(g.page), reason = clip(g.reason, 300).trim();
    if (act !== 'info' && act !== 'takedown') return json({ error: 'invalid', detail: 'Aksi tidak dikenal.' }, 400);
    if (!id) return json({ error: 'invalid', detail: 'Alamat halaman tidak valid. Tempel alamat /s/... atau 12 karakter kodenya.' }, 400);
    const row = await env.DB.prepare('SELECT id, uid, app, title, bytes, created_at, updated_at FROM edu_pages WHERE id = ?').bind(id).first<Row>();
    if (act === 'info') return json({ ok: true, result: row || null });
    if (reason.length < 5) return json({ error: 'invalid', detail: 'Isi alasan minimal 5 karakter.' }, 400);
    if (!row) return json({ error: 'notfound', detail: 'Halaman tidak ditemukan atau sudah dihapus.' }, 404);
    await env.MEDIA.delete(pageKey(id));
    await env.DB.prepare('DELETE FROM edu_pages WHERE id = ?').bind(id).run();
    const c = edgeCache(), web = (env.ALLOWED_ORIGIN || 'https://edu.rutusdev.com').replace(/\/$/, '');
    if (c) { const p = Promise.all(['', '?bingkai'].map(x => c.delete(new Request(web + '/s/' + id + x)).catch(() => false))); if (ctx) ctx.waitUntil(p); else await p; }
    return json({ ok: true, result: { id, uid: row.uid, title: row.title } });
  }
  if (method === 'GET' && sub === 'health') return handleHealth(env, actor);
  if (method === 'GET' && sub === 'keamanan') return laporanKeamanan(env);
  if (method === 'GET' && (sub === 'costs' || sub === 'costs-fresh')) {
    try { return await costsReport(env, sub === 'costs-fresh'); } catch { return json({ ready: false }); }
  }
  if (method === 'POST' && sub === 'cost_config') return payload ? setCostCfg(env, payload) : json({ error: 'invalid', detail: 'Payload tidak valid.' }, 400);
  if (method === 'POST' && sub === 'reconcile') {
    const r = await reconcile(env, { apply: payload?.apply === true, pages: 20, resume: false });
    return json({ ok: true, apply: payload?.apply === true, ...r });
  }
  if (method === 'POST' && sub === undefined) {
    if (!payload) return json({ error: 'invalid', detail: 'Payload tidak valid.' }, 400);
    const action = String(payload.action || ''), c = adminCheck(action, payload.args && typeof payload.args === 'object' ? payload.args : {});
    if ('err' in c) return json({ error: 'invalid', detail: c.err }, 400);
    if (action === 'unsuspend' && !(await kunciMasuk(env, String(c.args.user_id), false))) return json({ error: 'upstream', detail: KUNCI_GAGAL }, 502);
    const r = await sadiraCall(env, actor, action, c.args, 'server_edu');
    if (!r.ok) return json({ error: 'upstream', detail: r.detail }, r.status);
    const users = Array.isArray(r.data.users) ? (r.data.users as unknown[]).map(String).filter(x => UUID_RE.test(x)).slice(0, 100) : [];
    await segarkan(env, users);
    if (action === 'plan_update') await env.DB.prepare('DELETE FROM edu_ent WHERE instr(data, ?) > 0').bind('"' + String(c.args.code) + '"').run();
    if (action === 'plan_update') await lupaHarga(ctx);
    if (action === 'user_detail') {
      const uid = String(c.args.user_id), [col] = await env.DB.batch([env.DB.prepare('SELECT COUNT(*) AS n FROM edu_collectors WHERE uid = ?').bind(uid)]);
      return json({ ok: true, action, result: { ...r.data, usage: await usage(env, uid), collectors: Number((col.results?.[0] as Row)?.n) || 0 } });
    }
    return json({ ok: true, result: r.data, action });
  }
  return json({ error: 'notfound' }, 404);
}

export const TABEL_PEMILIK = ['edu_docs', 'edu_files', 'edu_collectors', 'edu_pages', 'edu_grade_links', 'edu_live', 'edu_games', 'edu_game_rooms', 'edu_game_room_hasil', 'edu_game_links', 'edu_game_class_credits'];
export const TABEL_SELAMA_AKUN = ['lib_authors', 'lib_items', 'lib_uses', 'lib_favorites', 'lib_reports'];

export async function eduCleanup(env: Env): Promise<void> {
  await ensurePages(env).catch(e => console.error('edu pages', e instanceof Error ? e.message : e));
  await liveCleanup(env).catch(e => console.error('live cleanup', e instanceof Error ? e.message : e));
  await eduDaily(env).catch(e => console.error('edu daily', e instanceof Error ? e.message : e));
  await healthReport(env, SYSTEM).then(h => notifyHealth(env, String(h.level), (h.alerts as { text: string }[]).map(a => a.text).join(' '))).catch(e => console.error('edu health', e instanceof Error ? e.message : e));
  const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM edu_attempts WHERE id IN (SELECT id FROM edu_attempts WHERE created_at < ? LIMIT 5000)').bind(ago(Math.min(180, Math.max(30, Number(env.ATTEMPT_RETENTION_DAYS) || 180)))),
    env.DB.prepare("DELETE FROM edu_attempts WHERE id IN (SELECT id FROM edu_attempts WHERE status = 'issued' AND created_at < ? LIMIT 5000)").bind(ago(2)),
    env.DB.prepare('DELETE FROM edu_ent WHERE checked_at < ?').bind(Date.now() - 864e5),
    env.DB.prepare('DELETE FROM edu_usage WHERE month < ?').bind(month(Date.now() - 400 * 864e5)),
    env.DB.prepare("DELETE FROM edu_kv WHERE k LIKE 'bot:%' AND updated_at < ?").bind(ago(35)),
    env.DB.prepare("DELETE FROM edu_kv WHERE k LIKE 'jatah:%' AND updated_at < ?").bind(ago(1)),
    env.DB.prepare('DELETE FROM activity_logs WHERE id IN (SELECT id FROM activity_logs WHERE created_at < ? ORDER BY created_at LIMIT 5000)').bind(ago(730)),
  ]);
  if (!sadiraConfig(env)) return;
  await hitungKeaktifan(env, SYSTEM).catch(e => console.error('keaktifan', e instanceof Error ? e.message : e));
  const cur = await env.DB.prepare("SELECT v FROM edu_kv WHERE k = 'purge_cursor'").first<Row>().catch(() => null);
  const from = UUID_RE.test(String(cur?.v || '').replace(/"/g, '')) ? String(cur!.v).replace(/"/g, '') : '';
  const ada = new Set(((await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<Row>()).results || []).map(x => String(x.name)));
  const c = await env.DB.prepare('SELECT uid FROM (' + TABEL_PEMILIK.filter(t => ada.has(t)).map(t => `SELECT uid FROM ${t} WHERE uid > ?1`).join(' UNION ') + ') ORDER BY uid LIMIT 500').bind(from).all<Row>();
  const ids = (c.results || []).map(x => String(x.uid)).filter(x => UUID_RE.test(x));
  await env.DB.prepare("INSERT INTO edu_kv (k, v, updated_at) VALUES ('purge_cursor', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at")
    .bind(JSON.stringify(ids.length === 500 ? ids[ids.length - 1] : ''), nowIso()).run();
  if (!ids.length) return;
  const r = await sadiraCall(env, SYSTEM, 'purge_check', { user_ids: ids }, 'server_edu');
  if (!r.ok || !Array.isArray(r.data)) return;
  const ok = new Set(ids);
  for (const uid of (r.data as unknown[]).map(String).filter(x => UUID_RE.test(x) && ok.has(x))) {
    try { await purgeUser(env, uid); }
    catch (e) { console.error('edu purge', e instanceof Error ? e.message : e); }
  }
}

const hosts = (env: Env, origin?: string) => [...new Set([origin, env.ALLOWED_ORIGIN || 'https://edu.rutusdev.com', 'https://' + APP_HOST].filter((x): x is string => !!x).map(x => x.replace(/\/$/, '')))];

export async function purgeUser(env: Env, uid: string, origin?: string): Promise<void> {
  forgetEnt();
  await purgeLive(env, uid);
  try { await purgeRuang(env, uid); } catch (e) { if (!/no such table/i.test(e instanceof Error ? e.message : String(e))) throw e; }
  const c = edgeCache(), all = hosts(env, origin);
  for (let round = 0; round < 50; round++) {
    const f = await env.DB.prepare('SELECT rowid AS r, key FROM edu_files WHERE uid = ? ORDER BY rowid LIMIT 1000').bind(uid).all<Row>();
    const pg = await env.DB.prepare('SELECT rowid AS r, id FROM edu_pages WHERE uid = ? ORDER BY rowid LIMIT 1000').bind(uid).all<Row>();
    const top = (x: Row[] | undefined) => Math.max(0, ...(x || []).map(y => Number(y.r)));
    const files = (f.results || []).map(x => String(x.key)), ids = (pg.results || []).map(x => String(x.id));
    if (!files.length && !ids.length) break;
    const keys = files.map(k => 'edu/' + k).concat(ids.map(pageKey));
    for (let i = 0; i < keys.length; i += 1000) await env.MEDIA.delete(keys.slice(i, i + 1000));
    await env.DB.batch([
      env.DB.prepare('DELETE FROM edu_files WHERE uid = ? AND rowid <= ?').bind(uid, top(f.results)),
      env.DB.prepare('DELETE FROM edu_pages WHERE uid = ? AND rowid <= ?').bind(uid, top(pg.results)),
    ]);
    if (c) {
      const urls = all.flatMap(o => ids.flatMap(id => [o + '/s/' + id, o + '/s/' + id + '?bingkai']).concat(files.map(k => o + '/media/edu/' + k)));
      for (let i = 0; i < urls.length; i += 100) await Promise.all(urls.slice(i, i + 100).map(u => c.delete(new Request(u)).catch(() => false)));
    }
  }
  const left = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM edu_files WHERE uid = ?) + (SELECT COUNT(*) FROM edu_pages WHERE uid = ?) AS n').bind(uid, uid).first<Row>();
  if (Number(left?.n || 0) > 0) throw new Error('purge incomplete');
  const dk = await env.DB.prepare('SELECT app, slot FROM edu_docs WHERE uid = ? LIMIT 5000').bind(uid).all<Row>();
  const docKeys = (dk.results || []).map(x => docKey(uid, String(x.app), String(x.slot)));
  for (let i = 0; i < docKeys.length; i += 1000) await env.MEDIA.delete(docKeys.slice(i, i + 1000));
  await env.DB.batch([
    env.DB.prepare('DELETE FROM edu_docs WHERE uid = ?').bind(uid),
    env.DB.prepare('DELETE FROM edu_grade_links WHERE uid = ?').bind(uid),
    env.DB.prepare('DELETE FROM edu_attempts WHERE collector IN (SELECT id FROM edu_collectors WHERE uid = ?)').bind(uid),
    env.DB.prepare('DELETE FROM edu_quiz_cfg WHERE collector IN (SELECT id FROM edu_collectors WHERE uid = ?)').bind(uid),
    env.DB.prepare('DELETE FROM edu_collectors WHERE uid = ?').bind(uid),
    env.DB.prepare('DELETE FROM edu_usage WHERE uid = ?').bind(uid),
    env.DB.prepare('DELETE FROM edu_ent WHERE uid = ?').bind(uid),
  ]);
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM edu_game_link_sessions WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM edu_game_links WHERE uid = ?').bind(uid),
    ]);
  } catch (e) {
    if (!/no such table/i.test(e instanceof Error ? e.message : String(e))) throw e;
  }
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM edu_game_results WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM edu_game_sessions WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM edu_game_participants WHERE room_id IN (SELECT id FROM edu_game_rooms WHERE uid = ?)').bind(uid),
      env.DB.prepare('DELETE FROM edu_game_rooms WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM edu_games WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM edu_game_usage WHERE uid = ?').bind(uid),
    ]);
  } catch (e) {
    if (!/no such table/i.test(e instanceof Error ? e.message : String(e))) throw e;
  }
  try { await env.DB.prepare('DELETE FROM edu_game_class_credits WHERE uid = ?').bind(uid).run(); }
  catch (e) { if (!/no such table/i.test(e instanceof Error ? e.message : String(e))) throw e; }
}

const BAN_LAMA = '876000h', KUNCI_GAGAL = 'Layanan masuk belum bisa dihubungi, jadi belum ada yang diubah. Coba lagi beberapa saat.';
async function kunciMasuk(env: Env, uid: string, kunci: boolean): Promise<boolean> {
  const cfg = sadiraConfig(env);
  if (!cfg) return false;
  const headers: Record<string, string> = { apikey: cfg.key, 'Content-Type': 'application/json' };
  if (cfg.key.split('.').length === 3) headers.Authorization = 'Bearer ' + cfg.key;
  for (const [k, v] of seen) if (v.uid === uid) seen.delete(k);
  try {
    const r = await fetch(cfg.url + '/auth/v1/admin/users/' + uid, { method: 'PUT', headers, body: JSON.stringify({ ban_duration: kunci ? BAN_LAMA : 'none' }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) console.error('edu ban', r.status);
    return r.ok || (r.status === 404 && !kunci);
  } catch { return false; }
}

async function adminEmail(env: Env, email: string): Promise<boolean> {
  const e = email.toLowerCase();
  if ((env.ADMIN_EMAILS || '').split(',').some(x => x.trim().toLowerCase() === e)) return true;
  return !!(await env.DB.prepare('SELECT 1 AS x FROM admin_users WHERE lower(email) = ? AND active = 1').bind(e).first<Row>().catch(() => null));
}

async function segarkan(env: Env, users: string[]): Promise<void> {
  forgetEnt();
  if (users.length) await env.DB.prepare(`DELETE FROM edu_ent WHERE uid IN (${users.map(() => '?').join(',')})`).bind(...users).run();
}

async function lupaHarga(ctx?: ExecutionContext): Promise<void> {
  if (typeof caches === 'undefined') return;
  const p = (caches as unknown as { default: Cache }).default.delete(new Request(PLANS_KEY));
  if (ctx) ctx.waitUntil(p); else await p;
}

async function aturan(env: Env, actor: string, payload: Row | null, ctx?: ExecutionContext): Promise<Response> {
  const act = String(payload?.action || ''), g = (payload?.args && typeof payload.args === 'object' ? payload.args : {}) as Row, reason = clip(g.reason, 300).trim();
  const panggil = (action: string, args: Row) => sadiraCall(env, actor, action, args, 'server_edu_aturan');
  if (act === 'blokir_daftar') {
    const r = await panggil(act, {});
    return r.ok ? json({ ok: true, result: r.data }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  if (reason.length < 5) return bad('Isi alasan minimal 5 karakter.');
  if (act === 'blokir') {
    const target: Row = uuidOf(g.user_id) ? { user_id: uuidOf(g.user_id) } : uuidOf(g.order_id) ? { order_id: uuidOf(g.order_id) } : {};
    if (!target.user_id && !target.order_id) return bad('Akun tidak valid.');
    const siapa = await panggil('pemilik', target);
    if (!siapa.ok) return json({ error: 'upstream', detail: siapa.detail }, siapa.status);
    const uid = uuidOf(siapa.data.user_id), email = String(siapa.data.email || '');
    if (!uid || !email) return json({ error: 'notfound', detail: 'Akun tidak ditemukan.' }, 404);
    if (siapa.data.admin === true || await adminEmail(env, email)) return bad('Email admin tidak bisa diblokir.');
    if (!(await kunciMasuk(env, uid, true))) return json({ error: 'upstream', detail: KUNCI_GAGAL }, 502);
    const r = await panggil('blokir', { user_id: uid, reason });
    if (!r.ok) { await kunciMasuk(env, uid, false); return json({ error: 'upstream', detail: r.detail }, r.status); }
    await segarkan(env, [uid]);
    return json({ ok: true, result: { user_id: uid, email } });
  }
  if (act === 'buka_blokir') {
    if (!/^[0-9a-f]{64}$/.test(String(g.sidik || ''))) return bad('Data blokir tidak valid.');
    const siapa = await panggil('pemilik', { sidik: g.sidik });
    if (!siapa.ok) return json({ error: 'upstream', detail: siapa.detail }, siapa.status);
    const uid = uuidOf(siapa.data.user_id);
    if (uid && !(await kunciMasuk(env, uid, false))) return json({ error: 'upstream', detail: KUNCI_GAGAL }, 502);
    const r = await panggil('buka_blokir', { sidik: g.sidik, reason });
    if (!r.ok) return json({ error: 'upstream', detail: r.detail }, r.status);
    await segarkan(env, uid ? [uid] : []);
    return json({ ok: true, result: { user_id: uid || null } });
  }
  if (act === 'diskon_tahun') {
    if (!intIn(g.bulan, 0, 6) || !intIn(g.sekali, 0, 1)) return bad('Diskon harus 0 sampai 6 bulan.');
    const r = await panggil('diskon_tahun', { bulan: g.bulan, sekali: g.sekali, reason });
    if (!r.ok) return json({ error: 'upstream', detail: r.detail }, r.status);
    await lupaHarga(ctx);
    return json({ ok: true, result: r.data });
  }
  return bad('Aksi tidak dikenal.');
}

async function deleteAccount(req: Request, env: Env, user: EduUser): Promise<Response> {
  const b = await readJson(req, 200);
  if (!b || b.confirm !== 'HAPUS') return json({ error: 'invalid', detail: 'Ketik HAPUS untuk mengonfirmasi.' }, 400);
  try { await purgeUser(env, user.uid, new URL(req.url).origin); await purgeLibrary(env, user.uid); }
  catch (e) {
    console.error('edu account purge', e instanceof Error ? e.message : e);
    return json({ error: 'purge', detail: 'Penghapusan data belum tuntas. Coba lagi.' }, 502);
  }
  const cfg = sadiraConfig(env)!, headers: Record<string, string> = { apikey: cfg.key };
  if (cfg.key.split('.').length === 3) headers.Authorization = 'Bearer ' + cfg.key;
  let r: Response;
  try { r = await fetch(cfg.url + '/auth/v1/admin/users/' + user.uid, { method: 'DELETE', headers, signal: AbortSignal.timeout(10000) }); }
  catch { return json({ error: 'upstream', detail: 'Data cloud sudah terhapus, tetapi akun belum. Layanan akun sedang tidak dapat dihubungi. Coba lagi beberapa saat.' }, 502); }
  if (!r.ok && r.status !== 404) {
    console.error('edu account delete', r.status);
    return json({ error: 'upstream', detail: 'Data cloud sudah terhapus, tetapi akun belum. Coba lagi beberapa saat atau hubungi admin Rutusdev Edu.' }, 502);
  }
  for (const [k, v] of seen) if (v.uid === user.uid) seen.delete(k);
  return json({ ok: true });
}

const PAGE_RE = /^[a-z0-9]{12}$/, MAX_PAGE = 5 * 1048576, MAX_PAGES = 50;
const pageKey = (id: string) => 'edu/pages/' + id + '.html';
const pageUrl = (req: Request, env: Env, id: string) => (env.ALLOWED_ORIGIN || new URL(req.url).origin).replace(/\/$/, '') + '/s/' + id;
const pageCache = (req: Request, id: string) => new Request(new URL(req.url).origin + '/s/' + id);
const bingkaiCache = (req: Request, id: string) => new Request(new URL(req.url).origin + '/s/' + id + '?bingkai');
const edgeCache = () => typeof caches !== 'undefined' ? (caches as unknown as { default: Cache }).default : null;

async function pages(req: Request, env: Env, ctx: ExecutionContext, uid: string, id: string): Promise<Response> {
  const m = req.method;
  if (m === 'GET' && !id) {
    const r = await env.DB.prepare('SELECT id, app, title, bytes, created_at, updated_at FROM edu_pages WHERE uid = ? ORDER BY updated_at DESC LIMIT 100').bind(uid).all<Row>();
    return json({ pages: (r.results || []).map(x => ({ ...x, url: pageUrl(req, env, String(x.id)) })) });
  }
  if (m === 'POST' && !id) {
    if (env.RATE_LIMITER_UPLOAD && !(await env.RATE_LIMITER_UPLOAD.limit({ key: 'edu:' + uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak permintaan. Tunggu sebentar.' }, 429);
    const app = String(req.headers.get('X-App') || '');
    if (!STUDIOS.includes(app)) return bad('Aplikasi tidak dikenal.');
    const e = await entitlement(env, uid);
    if (!canApp(e, app)) return need(e, app);
    if ((req.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase() !== 'text/html') return bad('Isi harus berupa HTML.', 415);
    if (Number(req.headers.get('Content-Length') || 0) > MAX_PAGE) return bad('Lembar terlalu besar (maks. 5 MB). Kecilkan atau kurangi gambar.', 413);
    const body = await readBytes(req, MAX_PAGE);
    if (!body?.byteLength) return bad('Lembar kosong atau terlalu besar (maks. 5 MB).', 413);
    const head = new TextDecoder().decode(new Uint8Array(body, 0, Math.min(body.byteLength, 2048))).trimStart().toLowerCase();
    if (!/<!doctype html|<html[\s>]/.test(head)) return bad('Isi bukan dokumen HTML.', 415);
    let title = ''; try { title = clip(decodeURIComponent(req.headers.get('X-Title') || ''), 120); } catch { title = ''; }
    const want = String(req.headers.get('X-Page') || '');
    const cur = PAGE_RE.test(want) ? await env.DB.prepare('SELECT id, bytes FROM edu_pages WHERE id = ? AND uid = ?').bind(want, uid).first<Row>() : null;
    if (!cur && want && req.headers.get('X-Page-Tetap') === '1') return json({ error: 'gone', detail: 'Tautan lama sudah dihapus, jadi alamat dan QR lama tidak bisa dibuka murid lagi. Tekan "Buat tautan murid" untuk membuat alamat baru, lalu bagikan ulang.' }, 410);
    if (!cur) {
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM edu_pages WHERE uid = ?').bind(uid).first<Row>();
      if (Number(n?.n) >= MAX_PAGES) return bad(`Batas ${MAX_PAGES} tautan murid tercapai. Hapus tautan lama di halaman Akun → Berkas.`, 409);
    }
    const u = await usage(env, uid);
    if (u.doc_bytes + u.file_bytes - (Number(cur?.bytes) || 0) + body.byteLength > e.storage_mb * 1048576) return bad('Kapasitas penyimpanan paket Anda penuh. Hapus berkas atau tautan lama.' + (e.trial ? BUY : ''), 409);
    const pid = cur ? String(cur.id) : rid(12), now = nowIso();
    await env.MEDIA.put(pageKey(pid), body, { httpMetadata: { contentType: 'text/html; charset=utf-8' } });
    if (cur) await env.DB.prepare('UPDATE edu_pages SET title = ?, app = ?, bytes = ?, updated_at = ? WHERE id = ?').bind(title || 'Lembar murid', app, body.byteLength, now, pid).run();
    else await env.DB.prepare('INSERT INTO edu_pages (id, uid, app, title, bytes, created_at, updated_at) VALUES (?,?,?,?,?,?,?)').bind(pid, uid, app, title || 'Lembar murid', body.byteLength, now, now).run();
    const c = edgeCache(); if (c && cur) ctx.waitUntil(Promise.all([c.delete(pageCache(req, pid)), c.delete(bingkaiCache(req, pid))]));
    return json({ ok: true, id: pid, url: pageUrl(req, env, pid), bytes: body.byteLength, updated: !!cur });
  }
  if (m === 'DELETE' && PAGE_RE.test(id)) {
    const r = await env.DB.prepare('DELETE FROM edu_pages WHERE id = ? AND uid = ? RETURNING id').bind(id, uid).first<Row>();
    if (!r) return json({ error: 'notfound', detail: 'Tautan tidak ditemukan.' }, 404);
    const c = edgeCache();
    ctx.waitUntil(Promise.all([env.MEDIA.delete(pageKey(id)), c ? c.delete(pageCache(req, id)) : null, c ? c.delete(bingkaiCache(req, id)) : null]));
    return json({ ok: true });
  }
  return json({ error: 'notfound' }, 404);
}

const PAGE_CSP = [
  'sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads',
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  'font-src data: https://fonts.gstatic.com',
  'img-src data: blob: https:',
  'media-src data: blob: https:',
  'connect-src https://edu.rutusdev.com wss://edu.rutusdev.com https://script.google.com https://script.googleusercontent.com',
  'frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.tiktok.com https://www.instagram.com https://drive.google.com',
  "form-action 'none'", "base-uri 'none'", "frame-ancestors 'none'", "object-src 'none'",
].join('; ');

const gone = (cache = false) => new Response('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tautan tidak tersedia</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1rem;color:#171717"><h1 style="font-size:1.4rem">Tautan tidak tersedia</h1><p>Lembar ini sudah dihapus atau alamatnya salah. Minta tautan terbaru kepada guru Anda.</p></body></html>', { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache ? 'public, max-age=0, s-maxage=60' : 'no-store', 'X-Rd-Csp': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'", 'X-Robots-Tag': 'noindex, nofollow' } });

async function bungkus(req: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const c = edgeCache(), key = bingkaiCache(req, id);
  const hit = c ? await c.match(key) : null;
  let out = hit || null;
  if (!out) {
    if (missBlocked(req)) return gone();
    let r: Row | null | undefined;
    try { r = await env.DB.prepare('SELECT title FROM edu_pages WHERE id = ?').bind(id).first<Row>(); } catch { r = undefined; }
    if (r === null) await noteMiss(env, req);
    out = r === null ? gone(true) : await bingkai(id, esc(String(r?.title || 'Lembar murid')), (env.ALLOWED_ORIGIN || new URL(req.url).origin).replace(/\/$/, ''));
    if (c && r !== undefined) ctx.waitUntil(c.put(key, out.clone()));
  }
  return req.method === 'HEAD' ? new Response(null, out) : out;
}

export async function servePage(req: Request, env: Env, ctx: ExecutionContext, jalur: string): Promise<Response> {
  const [id, isi, lain] = jalur.split('/');
  if (!PAGE_RE.test(id) || lain !== undefined || (isi !== undefined && isi !== 'isi')) return gone();
  if (!isi) return bungkus(req, env, ctx, id);
  if (req.headers.get('Sec-Fetch-Dest') === 'document') { const u = new URL(req.url); return new Response(null, { status: 302, headers: { Location: u.origin + '/s/' + id + u.search, 'Cache-Control': 'no-store' } }); }
  const c = edgeCache(), key = pageCache(req, id);
  const hit = c ? await c.match(key) : null;
  if (hit) return req.method === 'HEAD' ? new Response(null, hit) : hit;
  if (missBlocked(req)) return gone();
  const o = await env.MEDIA.get(pageKey(id));
  if (!o) {
    await noteMiss(env, req);
    const miss = gone(true);
    if (c) ctx.waitUntil(c.put(key, miss.clone()));
    return req.method === 'HEAD' ? new Response(null, miss) : miss;
  }
  const web = (env.ALLOWED_ORIGIN || new URL(req.url).origin).replace(/\/$/, '');
  const body = (new Response(o.body).body as ReadableStream<Uint8Array>).pipeThrough(sisipDraf());
  const out = new Response(body, { headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Rd-Csp': PAGE_CSP.replace("frame-ancestors 'none'", `frame-ancestors ${web} ${new URL(req.url).origin}`), 'X-Rd-Bingkai': '1',
    'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'strict-origin', 'Cross-Origin-Resource-Policy': 'same-origin',
  } });
  if (c) ctx.waitUntil(c.put(key, out.clone()));
  return req.method === 'HEAD' ? new Response(null, out) : out;
}
