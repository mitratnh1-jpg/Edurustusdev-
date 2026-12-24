import { type Env, type Row, json, clientIp, esc, fmtDate, nowIso, readText, teks } from './util';
import { buang } from './cache';
import { entitlement, rid, type Ent, type EduUser } from './edu';
import type { Page } from './layout';

export const LIB_APPS: Record<string, { name: string; fmt: string; unit: string; slug: string }> = {
  'quiz-studio': { name: 'Quiz Studio', fmt: 'quizstudio/2', unit: 'soal', slug: 'quiz-studio' },
  'worksheet-studio': { name: 'Worksheet Studio', fmt: 'rutus-worksheet/1', unit: 'blok', slug: 'worksheet-studio' },
  'learning-media-studio': { name: 'Learning Media Studio', fmt: 'lms-deck/1', unit: 'slide', slug: 'learning-media-studio' },
};
export const LIB_LEVELS = ['PAUD', 'SD', 'SMP', 'SMA', 'SMK', 'Umum'];
const PHASES = ['', 'Fondasi', 'A', 'B', 'C', 'D', 'E', 'F'];
const LICENSES: Record<string, string> = { pakai: 'Boleh digunakan', adaptasi: 'Boleh diadaptasi', pribadi: 'Khusus pembuat' };
const REASONS = ['hak_cipta', 'tidak_pantas', 'salah_isi', 'data_pribadi', 'spam', 'lain'];
const STATUSES = ['pending', 'published', 'rejected', 'withdrawn', 'removed'];
const ID_RE = /^[a-z0-9]{12}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PER = 24, MAX_RAW = 8 * 1048576, PREVIEW_N = 5;

export const LIB_DEFAULTS: Record<string, number> = {
  enabled: 1, max_items_pro: 50, max_items_trial: 3, max_pkg_kb: 1536, max_publish_day: 5,
  use_day: 50, trial_use_month: 20, report_hide_at: 3, public_cap_mb: 10240,
};
const SETTING_RANGE: Record<string, [number, number]> = {
  enabled: [0, 1], max_items_pro: [0, 1000], max_items_trial: [0, 100], max_pkg_kb: [64, 5120], max_publish_day: [0, 100],
  use_day: [1, 1000], trial_use_month: [0, 1000], report_hide_at: [1, 100], public_cap_mb: [100, 102400],
};

const pkgKey = (id: string, v: number) => `lib/${id}/v${v}.json.gz`;
const bad = (detail: string, s = 400) => json({ error: 'invalid', detail }, s);
const dayStart = () => new Date(new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10) + 'T00:00:00+07:00').toISOString();
const monthStart = () => new Date(new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 7) + '-01T00:00:00+07:00').toISOString();

export const cleanLine = (v: unknown, max: number): string => teks(v).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanText = (v: unknown, max: number): string => teks(v).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
const PII = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(?:\+62|\b0)8\d{8,11}\b/i;

let memo: { at: number; v: Record<string, number> } | null = null;
export async function libSettings(env: Env, fresh = false): Promise<Record<string, number>> {
  if (!fresh && memo && Date.now() - memo.at < 60_000) return memo.v;
  const r = await env.DB.prepare('SELECT key, value FROM lib_settings').all<Row>().catch(() => ({ results: [] as Row[] }));
  const v = { ...LIB_DEFAULTS };
  for (const x of r.results || []) if (x.key in v) v[x.key] = Number(x.value);
  memo = { at: Date.now(), v };
  return v;
}

async function gunzip(buf: ArrayBuffer, max: number): Promise<Uint8Array | null> {
  try {
    const rd = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), parts: Uint8Array[] = [];
    let n = 0;
    for (;;) {
      const x = await rd.read(); if (x.done) break;
      n += x.value.byteLength; if (n > max) { await rd.cancel(); return null; }
      parts.push(x.value);
    }
    const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.byteLength; }
    return out;
  } catch { return null; }
}
const gzip = async (s: string): Promise<ArrayBuffer> => new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();

type Prev = { t: string; o?: string[] };
type Built = { data: Row; preview: Prev[]; n: number };

const maskBlanks = (s: string) => s.replace(/\[[^\]]*\]/g, '____');

export function sanitizePackage(app: string, data: unknown): Built | string {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'Isi karya tidak valid.';
  const d = JSON.parse(JSON.stringify(data)) as Row;
  if (app === 'quiz-studio') {
    if (d.schema_version !== 2 || !d.quiz || typeof d.quiz !== 'object' || !Array.isArray(d.questions)) return 'Format kuis harus Quiz Studio schema 2.';
    if (!d.questions.length) return 'Kuis belum berisi soal.';
    if (d.questions.length > 200) return 'Kuis maksimal 200 soal.';
    delete d.quiz.collect; delete d.quiz.registered_hash; delete d.quiz.school;
    for (const q of d.questions) if (q && typeof q === 'object') { delete q.notes; delete q.review; }
    const preview = d.questions.slice(0, PREVIEW_N).map((q: Row): Prev => {
      const p: Prev = { t: cleanLine(q?.prompt, 300) || 'Soal' };
      if ((q?.type === 'multiple_choice' || q?.type === 'multiple_answer') && Array.isArray(q.options)) p.o = q.options.slice(0, 6).map((o: Row) => cleanLine(o?.text, 120)).filter(Boolean);
      return p;
    });
    return { data: d, preview, n: d.questions.length };
  }
  if (app === 'worksheet-studio') {
    if (d.schemaVersion !== 1 || !Array.isArray(d.blocks)) return 'Format lembar kerja harus Worksheet Studio versi 1.';
    if (!d.blocks.length) return 'Lembar kerja belum berisi blok.';
    if (d.blocks.length > 300) return 'Lembar kerja maksimal 300 blok.';
    d.delivery = { group: '', wa: '', email: '', endpoint: '' };
    delete d.link; delete d.page; delete d.pub; delete d.school;
    const preview = d.blocks.filter((b: Row) => b && typeof b === 'object' && (b.q || b.text)).slice(0, PREVIEW_N).map((b: Row): Prev => ({ t: cleanLine(maskBlanks(String(b.q || b.text || '')), 300) }));
    return { data: d, preview, n: d.blocks.length };
  }
  if (app === 'learning-media-studio') {
    if (d.v !== 1 || !Array.isArray(d.slides)) return 'Format media harus Learning Media Studio versi 1.';
    if (!d.slides.length) return 'Dek belum berisi slide.';
    if (d.slides.length > 300) return 'Dek maksimal 300 slide.';
    d.kirim = { namaGuru: '', waGuru: '', waGrup: '', emailGuru: '', appScriptUrl: '' };
    d.jalur = 'tulis';
    const preview = d.slides.slice(0, PREVIEW_N).map((s: Row, i: number): Prev => ({ t: cleanLine(s?.judul, 200) || `Slide ${i + 1}` }));
    return { data: d, preview, n: d.slides.length };
  }
  return 'Aplikasi belum didukung Pustaka.';
}

type Meta = { app: string; title: string; summary: string; subject: string; level: string; grade: string; phase: string; topic: string; tags: string; license: string; source_item: string | null };
export function cleanMeta(m: unknown): Meta | string {
  if (!m || typeof m !== 'object') return 'Data karya tidak lengkap.';
  const x = m as Row;
  const app = String(x.app || '');
  if (!LIB_APPS[app]) return 'Aplikasi belum didukung Pustaka.';
  const title = cleanLine(x.title, 120), subject = cleanLine(x.subject, 60), level = String(x.level || ''), license = String(x.license || '');
  if (title.length < 4) return 'Judul minimal 4 huruf.';
  if (subject.length < 2) return 'Isi mata pelajaran.';
  if (!LIB_LEVELS.includes(level)) return 'Pilih jenjang.';
  if (!LICENSES[license]) return 'Pilih lisensi.';
  const phase = PHASES.includes(String(x.phase || '')) ? String(x.phase || '') : '';
  const tags = String(x.tags || '').split(',').map(t => cleanLine(t, 30).toLowerCase()).filter(Boolean).slice(0, 8).join(', ');
  const out: Meta = { app, title, summary: cleanText(x.summary, 600), subject, level, grade: cleanLine(x.grade, 30), phase, topic: cleanLine(x.topic, 120), tags, license, source_item: ID_RE.test(String(x.source_item || '')) ? String(x.source_item) : null };
  if (PII.test([out.title, out.summary, out.topic, out.tags].join(' '))) return 'Jangan cantumkan email atau nomor telepon di judul, ringkasan, topik, atau kata kunci.';
  return out;
}

const pub = (r: Row) => ({
  id: r.id, app: r.app, app_name: LIB_APPS[r.app]?.name || r.app, unit: LIB_APPS[r.app]?.unit || 'butir', title: r.title, summary: r.summary, subject: r.subject, level: r.level, grade: r.grade, phase: r.phase, topic: r.topic,
  tags: r.tags, license: r.license, license_name: LICENSES[r.license] || r.license, n: r.n, uses: r.uses, favs: r.favs, version: r.version, published_at: r.published_at,
  author: r.author || '', author_school: r.author_school || '', source_item: r.source_item || null,
});
const own = (r: Row) => ({ ...pub(r), status: r.status, reason: r.reason, pkg_bytes: r.pkg_bytes, reports: r.reports, created_at: r.created_at, updated_at: r.updated_at });
const parsePrev = (s: unknown): Prev[] => { try { const v = JSON.parse(String(s || '[]')); return Array.isArray(v) ? v : []; } catch { return []; } };
const edge = () => typeof caches !== 'undefined' ? (caches as unknown as { default: Cache }).default : null;
const SELECT_PUB = `SELECT i.*, a.name AS author, a.school AS author_school FROM lib_items i JOIN lib_authors a ON a.uid = i.uid`;

const lupaKarya = (env: Env, ctx: ExecutionContext, req: Request, id: string) => buang(env, ctx, req, ['/pustaka/', `/pustaka/${id}/`, `/__lib/item/${id}`, ...['baru', 'populer'].map(x => `/__lib/list?app=&level=&subject=&q=&sort=${x}&page=1`)]);

async function cached(req: Request, ctx: ExecutionContext, key: string, ttl: number, make: () => Promise<Response>): Promise<Response> {
  const c = edge(), k = new Request(new URL(req.url).origin + key);
  if (c) { const hit = await c.match(k); if (hit) return hit; }
  const res = await make();
  if (c && res.status === 200) { const e = new Response(res.clone().body, res); e.headers.set('Cache-Control', `public, max-age=${ttl}`); ctx.waitUntil(c.put(k, e)); }
  return res;
}

export async function libPublic(req: Request, env: Env, ctx: ExecutionContext, seg: string[]): Promise<Response | null> {
  if (req.method !== 'GET' || seg[0] !== 'items' || seg.length > 2) return null;
  if (env.RATE_LIMITER_PUBLIC && !(await env.RATE_LIMITER_PUBLIC.limit({ key: 'lib:' + clientIp(req) })).success) return json({ error: 'rate', detail: 'Terlalu banyak permintaan. Tunggu sebentar.' }, 429);
  const H = { 'Cache-Control': 'public, max-age=60' };
  if (seg.length === 2) {
    const id = seg[1]; if (!ID_RE.test(id)) return bad('Kode karya tidak valid.', 404);
    return cached(req, ctx, `/__lib/item/${id}`, 120, async () => {
      const r = await env.DB.prepare(`${SELECT_PUB} WHERE i.id = ? AND i.status = 'published' AND a.status = 'ok'`).bind(id).first<Row>();
      if (!r) return json({ error: 'notfound', detail: 'Karya tidak ditemukan atau sudah ditarik.' }, 404);
      return json({ item: { ...pub(r), preview: parsePrev(r.preview) } }, 200, H);
    });
  }
  const q = new URL(req.url).searchParams;
  const app = LIB_APPS[q.get('app') || ''] ? String(q.get('app')) : '';
  const level = LIB_LEVELS.includes(q.get('level') || '') ? String(q.get('level')) : '';
  const subject = cleanLine(q.get('subject'), 60);
  const text = cleanLine(q.get('q'), 60);
  const sort = q.get('sort') === 'populer' ? 'populer' : 'baru';
  const page = Math.min(50, Math.max(1, parseInt(q.get('page') || '1', 10) || 1));
  if (text && text.length < 3) return bad('Kata kunci minimal 3 huruf.');
  const key = `/__lib/list?app=${app}&level=${level}&subject=${encodeURIComponent(subject.toLowerCase())}&q=${encodeURIComponent(text.toLowerCase())}&sort=${sort}&page=${page}`;
  return cached(req, ctx, key, 120, async () => {
    const where = ["i.status = 'published'", "a.status = 'ok'"], args: (string | number)[] = [];
    if (app) { where.push('i.app = ?'); args.push(app); }
    if (level) { where.push('i.level = ?'); args.push(level); }
    if (subject) { where.push('i.subject = ? COLLATE NOCASE'); args.push(subject); }
    if (text) { where.push('(instr(lower(i.title), lower(?)) > 0 OR instr(lower(i.topic), lower(?)) > 0 OR instr(lower(i.tags), lower(?)) > 0)'); args.push(text, text, text); }
    const r = await env.DB.prepare(`${SELECT_PUB} WHERE ${where.join(' AND ')} ORDER BY ${sort === 'populer' ? 'i.uses DESC, i.published_at DESC' : 'i.published_at DESC'} LIMIT ? OFFSET ?`).bind(...args, PER + 1, (page - 1) * PER).all<Row>();
    const rows = r.results || [];
    return json({ items: rows.slice(0, PER).map(pub), page, more: rows.length > PER }, 200, H);
  });
}

const canUseApp = (e: Ent, app: string) => e.status === 'active' && !e.suspended && e.features.includes(app);
const planMsg = (e: Ent, app?: string) => json({ error: 'plan', detail: e.suspended ? 'Akun ini sedang ditangguhkan. Hubungi admin Rutusdev Edu.' : e.status === 'active' && app ? `Hak akses Anda belum mencakup ${LIB_APPS[app]?.name || app}. Tambahkan lisensi aplikasi itu di halaman Akun.` : 'Pustaka Guru bagian dari paket PRO. Aktifkan paket di halaman Akun.' }, 402);

async function audit(env: Env, actor: string, action: string, item: string | null, detail = '') {
  await env.DB.prepare('INSERT INTO lib_audit (actor, action, item, detail, at) VALUES (?,?,?,?,?)').bind(actor, action, item, detail.slice(0, 500), nowIso()).run();
}
async function author(env: Env, uid: string): Promise<Row | null> {
  return env.DB.prepare('SELECT uid, name, school, bio, slug, status FROM lib_authors WHERE uid = ?').bind(uid).first<Row>();
}
const slugOf = (s: string) => (s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'guru') + '-' + rid(4);

async function readForm(req: Request, max: number): Promise<{ meta: unknown; pkg: ArrayBuffer | null } | string> {
  const len = Number(req.headers.get('Content-Length') || '0');
  if (len > max + 65536) return 'Ukuran karya melebihi batas.';
  if (!(req.headers.get('Content-Type') || '').startsWith('multipart/form-data')) return 'Format kiriman tidak valid.';
  let f: FormData; try { f = await req.formData(); } catch { return 'Kiriman tidak dapat dibaca.'; }
  const m = f.get('meta'); let meta: unknown = null;
  if (typeof m !== 'string' || m.length > 8000) return 'Data karya tidak valid.';
  try { meta = JSON.parse(m); } catch { return 'Data karya tidak valid.'; }
  const p = f.get('package') as unknown;
  if (p && typeof p === 'object' && 'arrayBuffer' in (p as Blob)) {
    const b = p as Blob; if (b.size > max) return `Paket karya maksimal ${Math.round(max / 1024)} KB setelah dikompres.`;
    return { meta, pkg: await b.arrayBuffer() };
  }
  return { meta, pkg: null };
}

async function buildPackage(buf: ArrayBuffer, meta: Meta, maxBytes: number, asal: Row): Promise<{ gz: ArrayBuffer; built: Built; fmt: string } | string> {
  const raw = await gunzip(buf, MAX_RAW); if (!raw) return 'Paket karya rusak atau terlalu besar.';
  let pkg: Row; try { pkg = JSON.parse(new TextDecoder().decode(raw)); } catch { return 'Paket karya bukan JSON yang valid.'; }
  if (!pkg || pkg.format !== 'rutus-karya/1' || pkg.app !== meta.app) return 'Format paket karya tidak cocok.';
  const fmt = LIB_APPS[meta.app].fmt;
  if (pkg.data_format !== fmt) return 'Versi format karya tidak didukung.';
  const built = sanitizePackage(meta.app, pkg.data); if (typeof built === 'string') return built;
  const out = { format: 'rutus-karya/1', app: meta.app, data_format: fmt, judul: meta.title, asal, data: built.data };
  const gz = await gzip(JSON.stringify(out));
  if (gz.byteLength > maxBytes) return `Paket karya maksimal ${Math.round(maxBytes / 1024)} KB setelah dikompres.`;
  return { gz, built, fmt };
}

async function checkSource(env: Env, uid: string, src: string | null): Promise<string | null> {
  if (!src) return null;
  const s = await env.DB.prepare('SELECT uid, license, status FROM lib_items WHERE id = ?').bind(src).first<Row>();
  if (!s) return null;
  if (s.uid !== uid && s.license !== 'adaptasi') return 'Karya sumber berlisensi "Boleh digunakan" atau "Khusus pembuat", jadi salinannya tidak boleh diterbitkan ulang.';
  return null;
}

export async function handleLib(req: Request, env: Env, ctx: ExecutionContext, user: EduUser, seg: string[]): Promise<Response> {
  const m = req.method, uid = user.uid;
  const S = await libSettings(env);

  if (seg[0] === 'me' && !seg[1]) {
    if (m === 'GET') {
      const e = await entitlement(env, uid);
      const [a, items, favs, used, total] = await env.DB.batch([
        env.DB.prepare('SELECT name, school, bio, slug, status FROM lib_authors WHERE uid = ?').bind(uid),
        env.DB.prepare(`SELECT i.*, '' AS author FROM lib_items i WHERE i.uid = ? AND i.status <> 'removed' ORDER BY i.updated_at DESC LIMIT 200`).bind(uid),
        env.DB.prepare('SELECT item FROM lib_favorites WHERE uid = ? ORDER BY at DESC LIMIT 500').bind(uid),
        env.DB.prepare('SELECT COUNT(*) AS n FROM lib_uses WHERE uid = ? AND at >= ?').bind(uid, monthStart()),
        env.DB.prepare("SELECT COUNT(*) AS n FROM lib_items WHERE uid = ? AND status <> 'removed'").bind(uid),
      ]);
      const trial = !!e.trial;
      return json({
        author: (a.results?.[0] as Row) || null,
        items: (items.results || []).map(r => ({ ...own(r as Row), preview: parsePrev((r as Row).preview) })),
        favorites: (favs.results || []).map(r => (r as Row).item),
        access: {
          active: e.status === 'active' && !e.suspended, trial, apps: Object.keys(LIB_APPS).filter(x => canUseApp(e, x)),
          enabled: S.enabled === 1, items: Number((total.results?.[0] as Row)?.n) || 0, items_max: trial ? S.max_items_trial : S.max_items_pro,
          uses_month: Number((used.results?.[0] as Row)?.n) || 0, uses_month_max: trial ? S.trial_use_month : null, pkg_kb: S.max_pkg_kb, publish_day: S.max_publish_day,
        },
      });
    }
    if (m === 'PUT') {
      const d = await bacaObjek(req, 8_000); if (!d) return bad('Data profil tidak valid.');
      const name = cleanLine(d.name, 60), school = cleanLine(d.school, 120), bio = cleanText(d.bio, 300);
      if (name.length < 3) return bad('Nama tampil minimal 3 huruf.');
      if (PII.test(name + ' ' + school + ' ' + bio)) return bad('Jangan cantumkan email atau nomor telepon di profil.');
      const now = nowIso();
      await env.DB.prepare('INSERT INTO lib_authors (uid, name, school, bio, slug, created_at, updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET name = excluded.name, school = excluded.school, bio = excluded.bio, updated_at = excluded.updated_at')
        .bind(uid, name, school, bio, slugOf(name), now, now).run();
      return json({ ok: true, author: await author(env, uid) });
    }
  }

  if (seg[0] === 'favorites') {
    if (!seg[1] && m === 'GET') {
      const r = await env.DB.prepare(`${SELECT_PUB} JOIN lib_favorites f ON f.item = i.id AND f.uid = ? WHERE i.status = 'published' AND a.status = 'ok' ORDER BY f.at DESC LIMIT 200`).bind(uid).all<Row>();
      return json({ items: (r.results || []).map(pub) });
    }
    const id = seg[1] || ''; if (!ID_RE.test(id)) return bad('Kode karya tidak valid.');
    const e = await entitlement(env, uid);
    if (e.status !== 'active' || e.suspended) return planMsg(e);
    if (m === 'PUT') {
      const it = await env.DB.prepare("SELECT id FROM lib_items WHERE id = ? AND status = 'published'").bind(id).first<Row>();
      if (!it) return bad('Karya tidak ditemukan.', 404);
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM lib_favorites WHERE uid = ?').bind(uid).first<Row>();
      if ((Number(n?.n) || 0) >= (e.trial ? 20 : 500)) return bad(e.trial ? 'PRO Gratis menyimpan maksimal 20 favorit.' : 'Favorit maksimal 500 karya.', 409);
      const r = await env.DB.prepare('INSERT OR IGNORE INTO lib_favorites (uid, item, at) VALUES (?,?,?)').bind(uid, id, nowIso()).run();
      if (r.meta.changes) await env.DB.prepare('UPDATE lib_items SET favs = favs + 1 WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
    if (m === 'DELETE') {
      const r = await env.DB.prepare('DELETE FROM lib_favorites WHERE uid = ? AND item = ?').bind(uid, id).run();
      if (r.meta.changes) await env.DB.prepare('UPDATE lib_items SET favs = MAX(0, favs - 1) WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
  }

  if (seg[0] !== 'items') return json({ error: 'notfound' }, 404);
  const id = seg[1] || '', act = seg[2] || '';

  if (!id && m === 'POST') {
    if (S.enabled !== 1) return json({ error: 'closed', detail: 'Publikasi Pustaka sedang ditutup sementara oleh admin.' }, 503);
    if (env.RATE_LIMITER_UPLOAD && !(await env.RATE_LIMITER_UPLOAD.limit({ key: 'lib:' + uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak unggahan. Tunggu sebentar.' }, 429);
    const e = await entitlement(env, uid);
    if (e.status !== 'active' || e.suspended) return planMsg(e);
    const au = await author(env, uid);
    if (!au) return bad('Lengkapi profil pembuat (nama tampil) di halaman Akun > Pustaka sebelum menerbitkan.', 409);
    if (au.status !== 'ok') return json({ error: 'forbidden', detail: 'Publikasi untuk akun ini dibatasi admin.' }, 403);
    const maxB = S.max_pkg_kb * 1024, f = await readForm(req, maxB); if (typeof f === 'string') return bad(f, 413);
    const meta = cleanMeta(f.meta); if (typeof meta === 'string') return bad(meta);
    if (!canUseApp(e, meta.app)) return planMsg(e, meta.app);
    if (!f.pkg) return bad('Paket karya belum dilampirkan.');
    const srcErr = await checkSource(env, uid, meta.source_item); if (srcErr) return bad(srcErr, 403);
    const [cnt, today, total] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM lib_items WHERE uid = ? AND status <> 'removed'").bind(uid),
      env.DB.prepare("SELECT COUNT(*) AS n FROM lib_audit WHERE actor = ? AND action IN ('create', 'version') AND at >= ?").bind(uid, dayStart()),
      env.DB.prepare('SELECT COALESCE(SUM(pkg_bytes), 0) AS b FROM lib_items').bind(),
    ]);
    const cap = e.trial ? S.max_items_trial : S.max_items_pro;
    if ((Number((cnt.results?.[0] as Row)?.n) || 0) >= cap) return bad(e.trial ? `PRO Gratis bisa menerbitkan maksimal ${cap} karya. Hapus karya lama atau pilih paket berbayar.` : `Batas ${cap} karya per akun tercapai. Hapus atau tarik karya lama dulu.`, 409);
    if ((Number((today.results?.[0] as Row)?.n) || 0) >= S.max_publish_day) return bad(`Batas ${S.max_publish_day} unggahan karya per hari tercapai. Coba lagi besok.`, 429);
    if ((Number((total.results?.[0] as Row)?.b) || 0) > S.public_cap_mb * 1048576) return json({ error: 'full', detail: 'Kapasitas Pustaka sedang penuh. Admin sudah diberi tahu lewat dasbor; coba lagi nanti.' }, 507);
    const newId = rid(12);
    const b = await buildPackage(f.pkg, meta, maxB, { item: newId, versi: 1, pembuat: au.name, lisensi: meta.license, sumber: meta.source_item });
    if (typeof b === 'string') return bad(b);
    const now = nowIso();
    await env.MEDIA.put(pkgKey(newId, 1), b.gz, { httpMetadata: { contentType: 'application/gzip' } });
    await env.DB.prepare('INSERT INTO lib_items (id, uid, app, data_format, title, summary, subject, level, grade, phase, topic, tags, license, status, version, pkg_bytes, n, preview, source_item, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(newId, uid, meta.app, b.fmt, meta.title, meta.summary, meta.subject, meta.level, meta.grade, meta.phase, meta.topic, meta.tags, meta.license, 'pending', 1, b.gz.byteLength, b.built.n, JSON.stringify(b.built.preview), meta.source_item, now, now).run();
    await audit(env, uid, 'create', newId);
    return json({ ok: true, id: newId, status: 'pending' }, 201);
  }

  if (!ID_RE.test(id)) return bad('Kode karya tidak valid.', 404);

  if (act === 'package' && m === 'GET') {
    const it = await env.DB.prepare('SELECT i.id, i.uid, i.app, i.title, i.license, i.status, i.version, a.status AS ast FROM lib_items i JOIN lib_authors a ON a.uid = i.uid WHERE i.id = ?').bind(id).first<Row>();
    const mine = it?.uid === uid;
    if (!it || (!mine && (it.status !== 'published' || it.ast !== 'ok'))) return bad('Karya tidak ditemukan atau sudah ditarik.', 404);
    if (!mine && it.license === 'pribadi') return json({ error: 'license', detail: 'Karya ini berlisensi Khusus pembuat dan tidak bisa digunakan ulang.' }, 403);
    const e = await entitlement(env, uid);
    if (!canUseApp(e, it.app)) return planMsg(e, it.app);
    if (!mine) {
      if (env.RATE_LIMITER_EVENT && !(await env.RATE_LIMITER_EVENT.limit({ key: 'libuse:' + uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak permintaan. Tunggu sebentar.' }, 429);
      const [prev, day, mon] = await env.DB.batch([
        env.DB.prepare('SELECT at FROM lib_uses WHERE item = ? AND uid = ?').bind(id, uid),
        env.DB.prepare('SELECT COUNT(*) AS n FROM lib_uses WHERE uid = ? AND at >= ?').bind(uid, dayStart()),
        env.DB.prepare('SELECT COUNT(*) AS n FROM lib_uses WHERE uid = ? AND at >= ?').bind(uid, monthStart()),
      ]);
      const had = !!prev.results?.length;
      if (!had && (Number((day.results?.[0] as Row)?.n) || 0) >= S.use_day) return json({ error: 'quota', detail: `Batas ${S.use_day} karya per hari tercapai. Coba lagi besok.` }, 429);
      if (!had && e.trial && (Number((mon.results?.[0] as Row)?.n) || 0) >= S.trial_use_month) return json({ error: 'quota', detail: `PRO Gratis bisa memakai ${S.trial_use_month} karya per bulan. Kuota terisi lagi awal bulan, atau pilih paket berbayar.` }, 402);
      await env.DB.prepare('INSERT INTO lib_uses (item, uid, version, at) VALUES (?,?,?,?) ON CONFLICT(item, uid) DO UPDATE SET version = excluded.version, at = excluded.at').bind(id, uid, it.version, nowIso()).run();
      if (!had) await env.DB.prepare('UPDATE lib_items SET uses = uses + 1 WHERE id = ?').bind(id).run();
    }
    const c = edge(), ck = new Request(new URL(req.url).origin + `/__lib/pkg/${id}/v${it.version}`);
    let body: ArrayBuffer | null = null;
    if (c) { const hit = await c.match(ck); if (hit) body = await hit.arrayBuffer(); }
    if (!body) {
      const o = await env.MEDIA.get(pkgKey(id, Number(it.version)));
      if (!o) return bad('Berkas karya tidak ditemukan. Laporkan ke admin.', 404);
      body = await o.arrayBuffer();
      if (c) ctx.waitUntil(c.put(ck, new Response(body.slice(0), { headers: { 'Content-Type': 'application/gzip', 'Cache-Control': 'public, max-age=86400' } })));
    }
    return new Response(body, { headers: { 'Content-Type': 'application/gzip', 'Cache-Control': 'private, no-store', 'X-Version': String(it.version), 'X-Robots-Tag': 'noindex' } });
  }

  if (act === 'report' && m === 'POST') {
    if (env.RATE_LIMITER_CONTACT && !(await env.RATE_LIMITER_CONTACT.limit({ key: 'librep:' + uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak laporan. Tunggu sebentar.' }, 429);
    const d = await bacaObjek(req, 8_000); if (!d) return bad('Laporan tidak valid.');
    const reason = String(d.reason || ''); if (!REASONS.includes(reason)) return bad('Pilih alasan laporan.');
    const it = await env.DB.prepare("SELECT id, uid, status FROM lib_items WHERE id = ? AND status = 'published'").bind(id).first<Row>();
    if (!it) return bad('Karya tidak ditemukan.', 404);
    if (it.uid === uid) return bad('Tidak bisa melaporkan karya sendiri.');
    const r = await env.DB.prepare('INSERT OR IGNORE INTO lib_reports (id, item, uid, reason, note, created_at) VALUES (?,?,?,?,?,?)').bind(rid(12), id, uid, reason, cleanText(d.note, 500), nowIso()).run();
    if (r.meta.changes) {
      await env.DB.prepare('UPDATE lib_items SET reports = reports + 1 WHERE id = ?').bind(id).run();
      const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM lib_reports WHERE item = ? AND status = 'open'").bind(id).first<Row>();
      if ((Number(open?.n) || 0) >= S.report_hide_at) {
        await env.DB.prepare("UPDATE lib_items SET status = 'pending', reason = 'Disembunyikan sementara karena beberapa laporan, menunggu tinjauan admin.', updated_at = ? WHERE id = ? AND status = 'published'").bind(nowIso(), id).run();
        await audit(env, 'system', 'auto_hide', id, 'laporan terbuka ' + open?.n);
      }
    }
    return json({ ok: true, detail: 'Terima kasih. Laporan diteruskan ke admin.' });
  }

  const it = await env.DB.prepare('SELECT * FROM lib_items WHERE id = ? AND uid = ?').bind(id, uid).first<Row>();
  if (!it || it.status === 'removed') return bad('Karya tidak ditemukan.', 404);

  if (!act && m === 'PUT') {
    if (env.RATE_LIMITER_UPLOAD && !(await env.RATE_LIMITER_UPLOAD.limit({ key: 'lib:' + uid })).success) return json({ error: 'rate', detail: 'Terlalu banyak unggahan. Tunggu sebentar.' }, 429);
    const e = await entitlement(env, uid);
    if (e.status !== 'active' || e.suspended) return planMsg(e);
    const au = await author(env, uid);
    if (!au || au.status !== 'ok') return json({ error: 'forbidden', detail: 'Publikasi untuk akun ini dibatasi admin.' }, 403);
    const maxB = S.max_pkg_kb * 1024, f = await readForm(req, maxB); if (typeof f === 'string') return bad(f, 413);
    const meta = cleanMeta({ ...(f.meta as Row), app: it.app, source_item: it.source_item }); if (typeof meta === 'string') return bad(meta);
    const now = nowIso();
    if (f.pkg) {
      const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM lib_audit WHERE actor = ? AND action IN ('create', 'version') AND at >= ?").bind(uid, dayStart()).first<Row>();
      if ((Number(today?.n) || 0) >= S.max_publish_day) return bad(`Batas ${S.max_publish_day} unggahan karya per hari tercapai. Coba lagi besok.`, 429);
      const v = Number(it.version) + 1;
      const b = await buildPackage(f.pkg, meta, maxB, { item: id, versi: v, pembuat: au.name, lisensi: meta.license, sumber: it.source_item });
      if (typeof b === 'string') return bad(b);
      await env.MEDIA.put(pkgKey(id, v), b.gz, { httpMetadata: { contentType: 'application/gzip' } });
      await env.DB.prepare("UPDATE lib_items SET title = ?, summary = ?, subject = ?, level = ?, grade = ?, phase = ?, topic = ?, tags = ?, license = ?, version = ?, pkg_bytes = ?, n = ?, preview = ?, status = 'pending', reason = '', updated_at = ? WHERE id = ?")
        .bind(meta.title, meta.summary, meta.subject, meta.level, meta.grade, meta.phase, meta.topic, meta.tags, meta.license, v, b.gz.byteLength, b.built.n, JSON.stringify(b.built.preview), now, id).run();
      ctx.waitUntil(env.MEDIA.delete(pkgKey(id, Number(it.version))).catch(() => undefined));
      await audit(env, uid, 'version', id, 'v' + v);
      return json({ ok: true, id, status: 'pending', version: v });
    }
    await env.DB.prepare("UPDATE lib_items SET title = ?, summary = ?, subject = ?, level = ?, grade = ?, phase = ?, topic = ?, tags = ?, license = ?, status = CASE WHEN status IN ('published', 'rejected') THEN 'pending' ELSE status END, reason = '', updated_at = ? WHERE id = ?")
      .bind(meta.title, meta.summary, meta.subject, meta.level, meta.grade, meta.phase, meta.topic, meta.tags, meta.license, now, id).run();
    await audit(env, uid, 'edit', id);
    lupaKarya(env, ctx, req, id);
    return json({ ok: true, id });
  }
  if (act === 'withdraw' && m === 'POST') {
    if (!['pending', 'published'].includes(it.status)) return bad('Karya ini tidak sedang terbit.', 409);
    await env.DB.prepare("UPDATE lib_items SET status = 'withdrawn', updated_at = ? WHERE id = ?").bind(nowIso(), id).run();
    await audit(env, uid, 'withdraw', id);
    lupaKarya(env, ctx, req, id);
    return json({ ok: true, status: 'withdrawn' });
  }
  if (act === 'submit' && m === 'POST') {
    if (!['withdrawn', 'rejected'].includes(it.status)) return bad('Karya ini sudah diajukan.', 409);
    const e = await entitlement(env, uid);
    if (e.status !== 'active' || e.suspended) return planMsg(e);
    await env.DB.prepare("UPDATE lib_items SET status = 'pending', reason = '', updated_at = ? WHERE id = ?").bind(nowIso(), id).run();
    await audit(env, uid, 'submit', id);
    return json({ ok: true, status: 'pending' });
  }
  if (!act && m === 'DELETE') {
    await deleteItem(env, id, Number(it.version));
    await audit(env, uid, 'delete', id);
    lupaKarya(env, ctx, req, id);
    return json({ ok: true });
  }
  return json({ error: 'notfound' }, 404);
}

async function bacaObjek(req: Request, max: number): Promise<Row | null> {
  try { const d = JSON.parse((await readText(req, max)) || ''); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; }
}

async function deleteItem(env: Env, id: string, version: number) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM lib_items WHERE id = ?').bind(id),
    env.DB.prepare('DELETE FROM lib_favorites WHERE item = ?').bind(id),
    env.DB.prepare('DELETE FROM lib_reports WHERE item = ?').bind(id),
    env.DB.prepare('DELETE FROM lib_uses WHERE item = ?').bind(id),
  ]);
  await env.MEDIA.delete(pkgKey(id, version)).catch(() => undefined);
}

export async function purgeLibrary(env: Env, uid: string): Promise<void> {
  try {
    for (let round = 0; round < 50; round++) {
      const r = await env.DB.prepare('SELECT id, version FROM lib_items WHERE uid = ? LIMIT 200').bind(uid).all<Row>();
      const rows = r.results || [];
      if (!rows.length) break;
      await env.MEDIA.delete(rows.map(x => pkgKey(String(x.id), Number(x.version))));
      for (const x of rows) await deleteItem(env, String(x.id), Number(x.version));
    }
    const left = await env.DB.prepare('SELECT COUNT(*) AS n FROM lib_items WHERE uid = ?').bind(uid).first<Row>();
    if (Number(left?.n || 0) > 0) throw new Error('library purge incomplete');
    await env.DB.batch([
      env.DB.prepare('UPDATE lib_items SET favs = MAX(0, favs - 1) WHERE id IN (SELECT item FROM lib_favorites WHERE uid = ?)').bind(uid),
      env.DB.prepare('DELETE FROM lib_favorites WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM lib_uses WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM lib_reports WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM lib_authors WHERE uid = ?').bind(uid),
      env.DB.prepare('DELETE FROM lib_audit WHERE actor = ?').bind(uid),
    ]);
  } catch (e) {
    if (!/no such table/i.test(e instanceof Error ? e.message : String(e))) throw e;
  }
}

export async function libExport(env: Env, uid: string): Promise<Row[]> {
  const r = await env.DB.prepare('SELECT id, app, title, summary, subject, level, grade, phase, topic, tags, license, status, version, uses, favs, published_at, created_at, updated_at FROM lib_items WHERE uid = ? ORDER BY created_at LIMIT 2000').bind(uid).all<Row>().catch(() => ({ results: [] as Row[] }));
  return r.results || [];
}

export async function handleLibAdmin(req: Request, env: Env, actor: string, sub: string | undefined, payload: Row | null, ctx?: ExecutionContext): Promise<Response> {
  const m = req.method, q = new URL(req.url).searchParams;
  if (m === 'GET') {
    if (sub === 'summary') {
      const [st, rep, bytes, au] = await env.DB.batch([
        env.DB.prepare('SELECT status, COUNT(*) AS n FROM lib_items GROUP BY status').bind(),
        env.DB.prepare("SELECT COUNT(*) AS n FROM lib_reports WHERE status = 'open'").bind(),
        env.DB.prepare('SELECT COALESCE(SUM(pkg_bytes), 0) AS b, COALESCE(SUM(uses), 0) AS u FROM lib_items').bind(),
        env.DB.prepare('SELECT COUNT(DISTINCT uid) AS n FROM lib_items').bind(),
      ]);
      const by: Record<string, number> = {}; for (const r of st.results || []) by[(r as Row).status] = Number((r as Row).n);
      const b = (bytes.results?.[0] || {}) as Row;
      return json({ by_status: by, reports_open: Number((rep.results?.[0] as Row)?.n) || 0, bytes: Number(b.b) || 0, uses: Number(b.u) || 0, authors: Number((au.results?.[0] as Row)?.n) || 0, settings: await libSettings(env, true), defaults: LIB_DEFAULTS });
    }
    if (sub === 'items') {
      const status = STATUSES.includes(q.get('status') || '') ? String(q.get('status')) : 'pending';
      const page = Math.min(200, Math.max(1, parseInt(q.get('page') || '1', 10) || 1));
      const r = await env.DB.prepare(`SELECT i.*, a.name AS author, a.school AS author_school, a.status AS author_status FROM lib_items i LEFT JOIN lib_authors a ON a.uid = i.uid WHERE i.status = ? ORDER BY i.updated_at ${status === 'pending' ? 'ASC' : 'DESC'} LIMIT 31 OFFSET ?`).bind(status, (page - 1) * 30).all<Row>();
      const rows = r.results || [];
      return json({ items: rows.slice(0, 30).map(x => ({ ...own(x), uid: x.uid, author_status: x.author_status, preview: parsePrev(x.preview) })), page, more: rows.length > 30 });
    }
    if (sub === 'reports') {
      const r = await env.DB.prepare("SELECT r.*, i.title, i.status AS item_status, i.uid AS owner FROM lib_reports r LEFT JOIN lib_items i ON i.id = r.item WHERE r.status = 'open' ORDER BY r.created_at LIMIT 100").all<Row>();
      return json({ reports: r.results || [] });
    }
    if (sub === 'package') {
      const id = q.get('id') || ''; if (!ID_RE.test(id)) return bad('Kode karya tidak valid.');
      const it = await env.DB.prepare('SELECT version FROM lib_items WHERE id = ?').bind(id).first<Row>();
      const o = it ? await env.MEDIA.get(pkgKey(id, Number(it.version))) : null;
      if (!o) return bad('Paket tidak ditemukan.', 404);
      const raw = await gunzip(await o.arrayBuffer(), MAX_RAW); if (!raw) return bad('Paket rusak.', 500);
      return new Response(raw, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="pustaka-${id}.json"`, 'Cache-Control': 'no-store' } });
    }
    return json({ error: 'notfound' }, 404);
  }
  if (m !== 'POST' || !payload) return bad('Permintaan tidak valid.');
  const action = String(payload.action || ''), a: Row = payload.args && typeof payload.args === 'object' ? payload.args : {};
  const id = String(a.id || ''), reason = cleanLine(a.reason, 300), now = nowIso();
  const needReason = () => reason.length < 5 ? bad('Isi alasan minimal 5 karakter.') : null;
  if (['approve', 'reject', 'remove', 'restore'].includes(action)) {
    if (!ID_RE.test(id)) return bad('Kode karya tidak valid.');
    const it = await env.DB.prepare('SELECT status FROM lib_items WHERE id = ?').bind(id).first<Row>();
    if (!it) return bad('Karya tidak ditemukan.', 404);
    if (action === 'approve') {
      if (it.status !== 'pending') return bad('Hanya karya berstatus menunggu yang bisa disetujui.', 409);
      await env.DB.prepare("UPDATE lib_items SET status = 'published', reason = '', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?").bind(now, now, id).run();
      await env.DB.prepare("UPDATE lib_reports SET status = 'done' WHERE item = ? AND status = 'open'").bind(id).run();
    } else if (action === 'reject') {
      const e = needReason(); if (e) return e;
      if (!['pending', 'published'].includes(it.status)) return bad('Karya ini tidak bisa ditolak.', 409);
      await env.DB.prepare("UPDATE lib_items SET status = 'rejected', reason = ?, updated_at = ? WHERE id = ?").bind(reason, now, id).run();
    } else if (action === 'remove') {
      const e = needReason(); if (e) return e;
      await env.DB.prepare("UPDATE lib_items SET status = 'removed', reason = ?, updated_at = ? WHERE id = ?").bind(reason, now, id).run();
      await env.DB.prepare("UPDATE lib_reports SET status = 'done' WHERE item = ? AND status = 'open'").bind(id).run();
    } else {
      if (it.status !== 'removed') return bad('Hanya karya yang diturunkan admin yang bisa dipulihkan.', 409);
      await env.DB.prepare("UPDATE lib_items SET status = 'pending', reason = '', updated_at = ? WHERE id = ?").bind(now, id).run();
    }
    await audit(env, actor, action, id, reason);
    if (ctx) lupaKarya(env, ctx, req, id);
    return json({ ok: true });
  }
  if (action === 'report_close') {
    const rid2 = String(a.report || ''), st = a.status === 'done' ? 'done' : 'dismissed';
    if (!ID_RE.test(rid2)) return bad('Kode laporan tidak valid.');
    const r = await env.DB.prepare("UPDATE lib_reports SET status = ? WHERE id = ? AND status = 'open'").bind(st, rid2).run();
    if (!r.meta.changes) return bad('Laporan tidak ditemukan atau sudah ditutup.', 404);
    await audit(env, actor, 'report_' + st, null, rid2);
    return json({ ok: true });
  }
  if (action === 'author') {
    const uid = String(a.uid || '').toLowerCase(), st = String(a.status || '');
    if (!UUID_RE.test(uid) || !['ok', 'muted', 'banned'].includes(st)) return bad('Data pembuat tidak valid.');
    const e = needReason(); if (e) return e;
    const r = await env.DB.prepare('UPDATE lib_authors SET status = ?, updated_at = ? WHERE uid = ?').bind(st, now, uid).run();
    if (!r.meta.changes) return bad('Profil pembuat tidak ditemukan.', 404);
    await audit(env, actor, 'author_' + st, null, uid + ': ' + reason);
    return json({ ok: true });
  }
  if (action === 'settings') {
    const e = needReason(); if (e) return e;
    const vals: Row = a.values && typeof a.values === 'object' ? a.values : {};
    const stmts: D1PreparedStatement[] = [], changed: string[] = [];
    for (const [k, v] of Object.entries(vals)) {
      const rg = SETTING_RANGE[k]; if (!rg) return bad('Pengaturan tidak dikenal: ' + k);
      if (typeof v !== 'number' || !Number.isInteger(v) || v < rg[0] || v > rg[1]) return bad(`Nilai ${k} harus bilangan bulat ${rg[0]}–${rg[1]}.`);
      stmts.push(env.DB.prepare('INSERT INTO lib_settings (key, value, updated_by, updated_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at').bind(k, v, actor, now));
      changed.push(`${k}=${v}`);
    }
    if (!stmts.length) return bad('Tidak ada perubahan.');
    await env.DB.batch(stmts);
    memo = null;
    await audit(env, actor, 'settings', null, changed.join(', ') + ' · ' + reason);
    return json({ ok: true, settings: await libSettings(env, true) });
  }
  return bad('Aksi tidak dikenal.');
}

const levelName = (l: string) => l === 'Umum' ? 'Umum' : l;
const card = (r: Row) => `<article class="post post-lib"><div><span class="chip">${esc(LIB_APPS[r.app]?.name || r.app)}</span><h3><a href="/pustaka/${esc(r.id)}/">${esc(r.title)}</a></h3><p>${esc(r.summary ? String(r.summary).slice(0, 180) : `${r.subject} · ${levelName(r.level)}`)}</p><small class="muted">${esc(r.subject)} · ${esc(levelName(r.level))}${r.grade ? ' · Kelas ' + esc(r.grade) : ''} · ${Number(r.n) || 0} ${esc(LIB_APPS[r.app]?.unit || 'butir')} · oleh ${esc(r.author)}</small></div></article>`;

export async function pustakaPage(env: Env, origin: string, id: string | undefined, page: number, ctx: { crumbs: (cs: { name: string; path: string }[]) => string; crumbsLd: (o: string, cs: { name: string; path: string }[]) => object }): Promise<Page | null> {
  const PERP = 24;
  if (!id) {
    const r = await env.DB.prepare(`${SELECT_PUB} WHERE i.status = 'published' AND a.status = 'ok' ORDER BY i.published_at DESC LIMIT ? OFFSET ?`).bind(PERP + 1, (page - 1) * PERP).all<Row>().catch(() => ({ results: [] as Row[] }));
    const rows = r.results || [], more = rows.length > PERP, list = rows.slice(0, PERP);
    if (page > 1 && !list.length) return null;
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Pustaka Guru', path: '/pustaka/' }];
    const pager = page > 1 || more ? `<nav class="pager" aria-label="Halaman">${page > 1 ? `<a href="/pustaka/${page > 2 ? '?page=' + (page - 1) : ''}" rel="prev">← Sebelumnya</a>` : '<span></span>'}<span>Halaman ${page}</span>${more ? `<a href="/pustaka/?page=${page + 1}" rel="next">Berikutnya →</a>` : '<span></span>'}</nav>` : '';
    return {
      title: page > 1 ? `Pustaka Guru, halaman ${page} | Rutusdev Edu` : 'Pustaka Guru: kuis, lembar kerja, dan media ajar karya guru | Rutusdev Edu',
      desc: 'Kumpulan kuis, lembar kerja (LKPD), dan media ajar buatan guru Indonesia yang bisa langsung dipakai ulang di Quiz Studio, Worksheet Studio, dan Learning Media Studio.',
      path: '/pustaka/' + (page > 1 ? `?page=${page}` : ''), prev: page > 1 ? (page > 2 ? `/pustaka/?page=${page - 1}` : '/pustaka/') : undefined, next: more ? `/pustaka/?page=${page + 1}` : undefined,
      body: `<section class="sec sec-ice"><div class="wrap">${ctx.crumbs(cs)}<h1 class="h1">Pustaka Guru</h1><p class="lead">Karya guru yang sudah ditinjau admin: kuis, lembar kerja, dan media ajar. Guru dengan akun PRO bisa langsung memakai ulang karya di aplikasi Rutusdev Edu.</p><p><a class="btn btn-sky" href="/akun/#pustaka">Buka Pustaka di Akun</a></p></div></section>
<section class="sec"><div class="wrap"><div class="posts">${list.length ? list.map(card).join('') : '<p class="empty">Karya pertama sedang ditinjau. Kembali lagi nanti.</p>'}</div>${pager}</div></section>`,
      ld: [ctx.crumbsLd(origin, cs), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Pustaka Guru', url: origin + '/pustaka/', inLanguage: 'id', mainEntity: { '@type': 'ItemList', itemListElement: list.map((x, i) => ({ '@type': 'ListItem', position: (page - 1) * PERP + i + 1, url: `${origin}/pustaka/${x.id}/`, name: x.title })) } }],
    };
  }
  if (!ID_RE.test(id)) return null;
  const r = await env.DB.prepare(`${SELECT_PUB} WHERE i.id = ? AND i.status = 'published' AND a.status = 'ok'`).bind(id).first<Row>().catch(() => null);
  if (!r) return null;
  const app = LIB_APPS[r.app], prev = parsePrev(r.preview), cs = [{ name: 'Beranda', path: '/' }, { name: 'Pustaka Guru', path: '/pustaka/' }, { name: r.title, path: `/pustaka/${id}/` }];
  const facts: [string, string][] = [['Aplikasi', app?.name || r.app], ['Mata pelajaran', r.subject], ['Jenjang', levelName(r.level)], ...(r.grade ? [['Kelas', r.grade] as [string, string]] : []), ...(r.phase ? [['Fase', r.phase] as [string, string]] : []), ...(r.topic ? [['Topik', r.topic] as [string, string]] : []), ['Isi', `${Number(r.n) || 0} ${app?.unit || 'butir'}`], ['Lisensi', LICENSES[r.license] || r.license], ['Pembuat', r.author + (r.author_school ? `, ${r.author_school}` : '')], ['Terbit', fmtDate(r.published_at)], ['Dipakai', `${Number(r.uses) || 0} kali`]];
  const desc = (r.summary ? String(r.summary) : `${app?.name || ''} ${r.subject} ${levelName(r.level)} oleh ${r.author}.`).replace(/\s+/g, ' ').slice(0, 155);
  const use = r.license === 'pribadi' ? '<p class="muted">Karya ini berlisensi Khusus pembuat: hanya ditampilkan sebagai portofolio dan tidak bisa digunakan ulang.</p>' : `<p><a class="btn btn-sky" href="/akun/#pustaka/${esc(id)}">Gunakan karya ini</a></p><p class="muted">Membutuhkan akun PRO dengan akses ${esc(app?.name || r.app)}. Salinan Anda terpisah dari karya asli.</p>`;
  return {
    title: `${r.title} · ${app?.name || 'Pustaka'} ${r.subject} | Pustaka Guru Rutusdev Edu`, desc, path: `/pustaka/${id}/`, ogType: 'article', published: r.published_at, modified: r.updated_at,
    body: `<section class="sec sec-ice"><div class="wrap narrow">${ctx.crumbs(cs)}<span class="chip">${esc(app?.name || r.app)}</span><h1 class="h1">${esc(r.title)}</h1>${r.summary ? `<p class="lead">${esc(r.summary)}</p>` : ''}${use}</div></section>
<section class="sec"><div class="wrap narrow"><h2 class="h2">Keterangan</h2><dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${r.tags ? `<p class="muted">Kata kunci: ${esc(r.tags)}</p>` : ''}
${prev.length ? `<h2 class="h2">Pratinjau</h2><ol class="lib-prev">${prev.map(p => `<li>${esc(p.t)}${p.o && p.o.length ? `<ul>${p.o.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol><p class="muted">Menampilkan ${prev.length} dari ${Number(r.n) || 0} ${esc(app?.unit || 'butir')}. Kunci jawaban dan pembahasan tidak ditampilkan.</p>` : ''}
<p class="muted">Menemukan masalah pada karya ini? Laporkan dari halaman <a href="/akun/#pustaka/${esc(id)}">Pustaka di Akun</a>.</p></div></section>`,
    ld: [ctx.crumbsLd(origin, cs), { '@context': 'https://schema.org', '@type': 'LearningResource', name: r.title, description: desc, url: `${origin}/pustaka/${id}/`, inLanguage: 'id', educationalLevel: levelName(r.level), about: r.subject, learningResourceType: app?.unit === 'soal' ? 'Quiz' : app?.unit === 'slide' ? 'Presentation' : 'Worksheet', author: { '@type': 'Person', name: r.author }, datePublished: r.published_at, isAccessibleForFree: false }],
  };
}

export async function pustakaSitemap(env: Env): Promise<[string, string][]> {
  const r = await env.DB.prepare("SELECT i.id, i.updated_at FROM lib_items i JOIN lib_authors a ON a.uid = i.uid WHERE i.status = 'published' AND a.status = 'ok' ORDER BY i.published_at DESC LIMIT 5000").all<Row>().catch(() => ({ results: [] as Row[] }));
  const rows = r.results || [];
  return rows.length ? [['/pustaka/', String(rows[0].updated_at || '')], ...rows.map(x => [`/pustaka/${x.id}/`, String(x.updated_at || '')] as [string, string])] : [];
}
