// API admin (/api/admin/*). Setiap permintaan: JWT Cloudflare Access diverifikasi di Worker (fail-closed) → otorisasi peran → validasi → D1/R2.
import { verifyAccessRequest } from './access';
import { type Env, type Row, json, uuid, nowIso, clip, originOf, clientIp, isLocal, pageNum, readText } from './util';
import { ENT, ENTITIES, SETTINGS, STATUSES, EDITOR_STATUSES, type Entity, type Field } from '../shared/entities';
import { SLUG_RE, MEDIA_KEY_RE } from '../shared/md';
import { uploadMedia, mediaInUse } from './media';
import { purge } from './cache';
import { adUnitCheck, checkAdSetting } from './ads';
import { trafficReport } from './traffic';
import { handleSadiraAdmin } from './sadira-admin';
import { handleEduAdmin } from './edu';
import { handleNotifAdmin } from './notif';
import { handleGameAdmin } from './game';
import { handleLibAdmin } from './library';

export type Admin = { email: string; role: 'admin' | 'editor' };
const PER = 20;
const HAS_UPDATED = new Set(['articles', 'guides', 'applications', 'learning_resources', 'prompts', 'ad_units']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Otorisasi = JWT valid + (email ada di ADMIN_EMAILS → admin) atau (baris aktif di admin_users → perannya). Selain itu ditolak.
const BACA_SAJA = new Set(['user_search', 'blokir_daftar', 'pending', 'usage', 'user_detail']);
export async function authenticate(req: Request, env: Env): Promise<Admin | null> {
  if (isLocal(env) && env.DEV_ADMIN_EMAIL) return { email: env.DEV_ADMIN_EMAIL.toLowerCase(), role: 'admin' };
  const v = await verifyAccessRequest(req, env);
  if (!v) return null;
  const allow = (env.ADMIN_EMAILS || '').split(',').map(x => x.trim().toLowerCase()).filter(x => x && !/^ganti/i.test(x));
  if (allow.includes(v.email)) return { email: v.email, role: 'admin' };
  const row = await env.DB.prepare('SELECT role FROM admin_users WHERE email = ? AND active = 1').bind(v.email).first<Row>();
  return row ? { email: v.email, role: row.role === 'admin' ? 'admin' : 'editor' } : null;
}

const bad = (detail: string, status = 400) => json({ error: 'invalid', detail }, status);
async function body(req: Request, max = 400_000): Promise<Row | null> {
  if (Number(req.headers.get('Content-Length') || 0) > max) return null;
  const t = await readText(req, max * 3); if (t === null || t.length > max) return null;
  try { const d = JSON.parse(t); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; }
}
async function log(env: Env, email: string, action: string, type: string, id: string | null, meta?: unknown) {
  return env.DB.prepare('INSERT INTO activity_logs (id, actor_email, action, entity_type, entity_id, metadata_json, created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(uuid(), email, action, type, id, meta ? JSON.stringify(meta).slice(0, 1000) : null, nowIso());
}

type V = { vals: Row } | { err: string };
function validate(ent: Entity, b: Row, partial: boolean, user: Admin): V {
  const vals: Row = {};
  for (const f of ent.fields) {
    if (f.k === ent.pk && partial) continue;
    if (!(f.k in b)) { if (!partial && f.req && f.t !== 'enum') return { err: `${f.label} wajib diisi.` }; continue; }
    const r = b[f.k];
    const empty = r === null || r === undefined || r === '';
    if (empty) { if (f.req) return { err: `${f.label} wajib diisi.` }; vals[f.k] = f.t === 'bool' ? 0 : null; continue; }
    switch (f.t) {
      case 'text': case 'textarea': case 'md': { const s = clip(r, f.max || 500); if (typeof r === 'string' && r.trim().length > (f.max || 500)) return { err: `${f.label} terlalu panjang (maks ${f.max}).` }; if (!s && f.req) return { err: `${f.label} wajib diisi.` }; vals[f.k] = s || null; break; }
      case 'slug': if (typeof r !== 'string' || !SLUG_RE.test(r) || r.length > 80) return { err: 'Slug hanya huruf kecil, angka, dan tanda minus (maks 80).' }; vals[f.k] = r; break;
      case 'enum': if (!f.opts?.includes(String(r))) return { err: `${f.label} tidak valid.` }; vals[f.k] = String(r); break;
      case 'int': { const n = Number(r); if (!Number.isInteger(n) || n < -1_000_000 || n > 1_000_000_000) return { err: `${f.label} harus bilangan bulat.` }; vals[f.k] = n; break; }
      case 'bool': vals[f.k] = r === true || r === 1 || r === '1' ? 1 : 0; break;
      case 'date': { const d = new Date(String(r)); if (isNaN(+d)) return { err: `${f.label} bukan tanggal valid.` }; vals[f.k] = d.toISOString(); break; }
      case 'json': { const s = String(r); if (s.length > (f.max || 4000)) return { err: `${f.label} terlalu panjang.` }; try { JSON.parse(s); } catch { return { err: `${f.label} bukan JSON valid.` }; } vals[f.k] = s; break; }
      case 'media': if (typeof r !== 'string' || !MEDIA_KEY_RE.test(r)) return { err: `${f.label}: kunci media tidak valid.` }; vals[f.k] = r; break;
      case 'ref': if (typeof r !== 'string' || r.length > 64) return { err: `${f.label} tidak valid.` }; vals[f.k] = r; break;
    }
  }
  if (ent.table === 'admin_users' && vals.email !== undefined) { vals.email = String(vals.email).toLowerCase(); if (!EMAIL_RE.test(vals.email)) return { err: 'Email tidak valid.' }; }
  return { vals };
}

// Aturan editorial pada entitas berstatus (nilai akhir = data lama + perubahan).
function editorial(ent: Entity, final: Row, old: Row | null, user: Admin): string | null {
  if (!ent.content && ent.table !== 'prompts') return null;
  const status = String(final.status || 'draft');
  if (user.role !== 'admin') {
    if (!EDITOR_STATUSES.includes(status)) return 'Editor hanya dapat menyimpan sebagai draft atau review. Admin yang menjadwalkan, menerbitkan, atau mengarsipkan.';
    if (old && !EDITOR_STATUSES.includes(String(old.status))) return 'Konten yang sudah terbit/terjadwal/diarsipkan hanya dapat diubah admin.';
  }
  if (!ent.content) return null;
  const now = Date.now(), pa = final.published_at ? +new Date(final.published_at) : null;
  if (status === 'scheduled' && (!pa || pa <= now)) return 'Status scheduled membutuhkan tanggal terbit di masa depan.';
  if (status === 'published' && pa && pa > now + 60_000) return 'Tanggal terbit di masa depan: gunakan status scheduled.';
  if (status === 'published' && final.cover_key && !final.cover_alt) return 'Teks alternatif sampul wajib diisi sebelum terbit.';
  if (final.launch_url && !/^(\/[^/]|https:\/\/)/.test(String(final.launch_url))) return 'URL peluncuran harus diawali "/" (path situs) atau "https://".';
  if (ent.table === 'applications' && final.availability === 'available' && !final.launch_url) return 'Aplikasi berstatus available membutuhkan URL peluncuran.';
  return null;
}

const dbErr = (e: unknown): Response => {
  const m = e instanceof Error ? e.message : '';
  if (/NOT NULL|CHECK constraint/i.test(m)) return bad('Ada kolom wajib yang kosong atau isinya tidak sesuai.');
  if (/UNIQUE/i.test(m)) return json({ error: 'conflict', detail: 'Slug/nilai unik sudah dipakai.' }, 409);
  if (/FOREIGN KEY/i.test(m)) return json({ error: 'conflict', detail: 'Referensi tidak valid atau data masih dipakai.' }, 409);
  console.error('admin db error', m); return json({ error: 'server' }, 500);
};

export async function handleAdmin(req: Request, env: Env, ctx: ExecutionContext, user: Admin, path: string): Promise<Response> {
  const method = req.method, seg = path.replace(/^\/api\/admin\/?/, '').split('/').filter(Boolean);
  const isWrite = method !== 'GET' && method !== 'HEAD';
  if (isWrite) { // perlindungan CSRF: Origin harus sama dan header kustom wajib (tidak bisa dikirim form lintas-situs)
    const o = req.headers.get('Origin');
    if ((o ? o !== originOf(env, req) : !isLocal(env)) || !req.headers.get('X-Requested-With')) return json({ error: 'origin' }, 403);
  }
  if (env.RATE_LIMITER_ADMIN && !(await env.RATE_LIMITER_ADMIN.limit({ key: user.email + ':' + clientIp(req) })).success) return json({ error: 'rate' }, 429, { 'Retry-After': '60' });
  const a = seg[0], q = new URL(req.url).searchParams;
  let b = seg[1]; if (b) { try { b = decodeURIComponent(b); } catch { return bad('Path tidak valid.'); } }

  if (a === 'me') return json({ email: user.email, role: user.role });
  if (a === 'meta') return json({ entities: ENTITIES.filter(e => !e.adminOnly || user.role === 'admin'), settings: SETTINGS, statuses: STATUSES, editorStatuses: EDITOR_STATUSES });

  if (a === 'sadira') {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
    const d = isWrite ? await body(req, 20_000) : null;
    const res = await handleSadiraAdmin(env, user.email, method, b, d);
    if (isWrite && res.ok && d) {
      const args: Row = d.args && typeof d.args === 'object' ? d.args : {};
      const target = String(args.order_id || args.registration_id || args.user_id || args.class_id || args.school_id || '').slice(0, 40) || null;
      await (await log(env, user.email, 'sadira:' + clip(d.action, 40), 'sadira_pro', target, { decision: clip(args.decision, 10) || undefined, status: clip(args.status, 12) || undefined, total: Number.isInteger(args.expected_total) ? args.expected_total : undefined, quantity: Number.isInteger(args.quantity) ? args.quantity : undefined })).run();
    }
    return res;
  }
  if (a === 'notif') {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
    return handleNotifAdmin(req, env, user.email, b);
  }
  if (a === 'edu') {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
    const d = isWrite ? await body(req, 20_000) : null;
    const res = await handleEduAdmin(env, user.email, method, b, d, ctx);
    if (isWrite && res.ok && d && !BACA_SAJA.has(String(d.action || b)) && !(b === 'users' && d.action === 'list') && !(b === 'pages' && d.action === 'info')) {
      const args: Row = d.args && typeof d.args === 'object' ? d.args : {};
      await (await log(env, user.email, 'edu:' + clip(d.action || b, 40), 'edu_pro', String(args.order_id || args.user_id || args.school_id || args.email || args.code || args.page || '').slice(0, 80) || null, { total: Number.isInteger(args.expected_total) ? args.expected_total : undefined, plan: clip(args.plan || args.code, 20) || undefined, days: Number.isInteger(args.days) ? args.days : undefined, price: Number.isInteger(args.monthly_price) ? args.monthly_price : undefined, reason: clip(args.reason, 120) || undefined })).run();
    }
    return res;
  }
  if (a === 'lib') {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
    const d = isWrite ? await body(req, 20_000) : null;
    const res = await handleLibAdmin(req, env, user.email, b, d, ctx);
    if (isWrite && res.ok && d) { const args: Row = d.args && typeof d.args === 'object' ? d.args : {}; await (await log(env, user.email, 'lib:' + clip(d.action, 40), 'pustaka', String(args.id || args.report || args.uid || '').slice(0, 80) || null, { reason: clip(args.reason, 200) || undefined })).run(); }
    return res;
  }
  if (a === 'game') {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
    const res = await handleGameAdmin(req, env, path);
    if (isWrite && res.ok) await (await log(env, user.email, 'game:config', 'game_studio', null)).run();
    return res;
  }
  if (a === 'dashboard') {
    const out: Row = {};
    for (const e of ENTITIES.filter(x => x.content)) {
      const r = await env.DB.prepare(`SELECT status, COUNT(*) AS n FROM ${e.table} GROUP BY status`).all<Row>();
      out[e.key] = Object.fromEntries((r.results || []).map(x => [x.status, x.n]));
    }
    const media = await env.DB.prepare('SELECT COUNT(*) AS n FROM media').first<Row>();
    const act = await env.DB.prepare('SELECT actor_email, action, entity_type, entity_id, created_at FROM activity_logs WHERE ?1 = 1 OR actor_email = ?2 ORDER BY created_at DESC LIMIT 8').bind(user.role === 'admin' ? 1 : 0, user.email).all<Row>();
    return json({ counts: out, media: media?.n ?? 0, activity: act.results || [] });
  }
  if (a === 'traffic') return json(await trafficReport(env, [7, 30, 90].includes(Number(q.get('days'))) ? Number(q.get('days')) : 30));
  if (a === 'analytics') {
    const days = Math.min(90, Math.max(1, Number(q.get('days')) || 30)), since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
    const t = await env.DB.prepare('SELECT name, SUM(n) AS n FROM event_counts WHERE day >= ? GROUP BY name ORDER BY n DESC').bind(since).all<Row>();
    const r = await env.DB.prepare("SELECT name, ref, SUM(n) AS n FROM event_counts WHERE day >= ? AND ref <> '' GROUP BY name, ref ORDER BY n DESC LIMIT 40").bind(since).all<Row>();
    return json({ days, totals: t.results || [], byRef: r.results || [] });
  }
  if (a === 'activity') {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
    const page = (pageNum(q.get('page')) ?? 1);
    const [rows, tot] = await Promise.all([
      env.DB.prepare('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(PER, (page - 1) * PER).all<Row>(),
      env.DB.prepare('SELECT COUNT(*) AS n FROM activity_logs').first<Row>()]);
    return json({ rows: rows.results || [], total: tot?.n ?? 0, page, per: PER });
  }

  if (a === 'settings') {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
    if (method === 'GET') {
      const r = await env.DB.prepare('SELECT key, value_json FROM site_settings').all<Row>(), values: Row = {};
      for (const x of r.results || []) { try { values[x.key] = JSON.parse(x.value_json); } catch { /* abaikan */ } }
      return json({ values });
    }
    if (method === 'PUT') {
      const d = await body(req); if (!d) return bad('Payload tidak valid.');
      const stmts: D1PreparedStatement[] = [];
      for (const f of SETTINGS) {
        if (!(f.k in d)) continue; let s = clip(d[f.k], f.max || 300);
        if (f.t === 'enum' && s && !f.opts?.includes(s)) return bad(`${f.label} tidak valid.`);
        if (f.k === 'adsense_client' || f.k === 'ads_script_hosts' || f.k === 'ads_txt_extra') { const c = checkAdSetting(f.k, s); if ('err' in c) return bad(c.err); s = c.v; }
        if (f.k === 'contact_email' && s && !EMAIL_RE.test(s)) return bad('Email kontak tidak valid.');
        if (f.k.startsWith('social_') && s && !/^https:\/\/\S+$/.test(s)) return bad(`${f.label} harus diawali https://`);
        if (f.k === 'contact_whatsapp' && s && !/^\+?[0-9][0-9 ()-]{6,22}[0-9]$/.test(s)) return bad('Nomor WhatsApp tidak valid (contoh: +62 831 8027 0019).');
        if ((f.k === 'contact_telegram' || f.k === 'contact_instagram') && s && !/^@?[A-Za-z0-9_.]{2,40}$/.test(s)) return bad(`${f.label}: hanya nama pengguna (huruf, angka, _ dan .), tanpa URL.`);
        stmts.push(env.DB.prepare('INSERT INTO site_settings (key, value_json, updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at').bind(f.k, JSON.stringify(s), nowIso()));
      }
      stmts.push(await log(env, user.email, 'update', 'settings', null, { keys: Object.keys(d).filter(k => SETTINGS.some(f => f.k === k)) }));
      await env.DB.batch(stmts); purge(env, ctx, req); return json({ ok: true });
    }
  }

  if (a === 'media') {
    if (method === 'GET' && !b) {
      const page = (pageNum(q.get('page')) ?? 1), s = clip(q.get('q'), 80);
      const own = user.role === 'admin' ? '' : "access_level = 'public'";
      const where = s ? `WHERE (instr(lower(object_key), lower(?1)) > 0 OR instr(lower(alt_text), lower(?1)) > 0)${own ? ' AND ' + own : ''}` : own ? `WHERE ${own}` : '';
      const stm = (sql: string) => (s ? env.DB.prepare(sql).bind(s) : env.DB.prepare(sql));
      const [rows, tot] = await Promise.all([
        env.DB.prepare(`SELECT * FROM media ${where} ORDER BY created_at DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`).bind(...(s ? [s] : [])).all<Row>(),
        stm(`SELECT COUNT(*) AS n FROM media ${where}`).first<Row>()]);
      return json({ rows: rows.results || [], total: tot?.n ?? 0, page, per: PER });
    }
    if (method === 'POST' && !b) {
      if (user.role !== 'admin' && q.get('access') === 'private') return json({ error: 'forbidden', detail: 'Hanya admin yang dapat mengunggah berkas privat.' }, 403);
      if (env.RATE_LIMITER_UPLOAD && !(await env.RATE_LIMITER_UPLOAD.limit({ key: user.email })).success) return json({ error: 'rate' }, 429);
      const res = await uploadMedia(req, env, user.email);
      if (res.status === 201) { const d = await res.clone().json<Row>(); await (await log(env, user.email, 'upload', 'media', d.id, { key: d.object_key })).run(); }
      return res;
    }
    if (b && method === 'PATCH') {
      const d = await body(req); if (!d) return bad('Payload tidak valid.');
      const cur = await env.DB.prepare('SELECT object_key, access_level FROM media WHERE id = ?').bind(b).first<Row>();
      if (!cur) return json({ error: 'notfound' }, 404);
      if (user.role !== 'admin' && cur.access_level !== 'public') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
      const access = user.role === 'admin' ? (d.access_level === 'private' ? 'private' : 'public') : 'public';
      await env.DB.prepare('UPDATE media SET alt_text = ?, attribution = ?, license = ?, access_level = ? WHERE id = ?').bind(clip(d.alt_text, 300) || null, clip(d.attribution, 300) || null, clip(d.license, 120) || null, access, b).run();
      await (await log(env, user.email, 'update', 'media', b)).run(); purge(env, ctx, req, ['/' + String(cur.object_key)]); return json({ ok: true });
    }
    if (b && method === 'DELETE') {
      if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
      const m = await env.DB.prepare('SELECT object_key FROM media WHERE id = ?').bind(b).first<Row>(); if (!m) return json({ error: 'notfound' }, 404);
      if (await mediaInUse(env, m.object_key)) return json({ error: 'conflict', detail: 'Media masih dipakai konten. Lepas dulu dari konten tersebut.' }, 409);
      await env.DB.batch([env.DB.prepare('DELETE FROM media WHERE id = ?').bind(b), await log(env, user.email, 'delete', 'media', b, { key: m.object_key })]);
      await env.MEDIA.delete(m.object_key); purge(env, ctx, req, ['/' + String(m.object_key)]); return json({ ok: true });
    }
    return json({ error: 'method' }, 405);
  }

  const ent = a && Object.hasOwn(ENT, a) ? ENT[a] : undefined;
  if (!ent) return json({ error: 'notfound' }, 404);
  if (ent.adminOnly && user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin.' }, 403);
  const pk = ent.pk || 'id', hasUpd = HAS_UPDATED.has(ent.table);
  if (b && pk === 'email') b = b.toLowerCase();

  if (method === 'GET' && !b) {
    if (q.get('all') === '1') { // daftar ringkas untuk dropdown relasi
      const r = await env.DB.prepare(`SELECT ${pk} AS id, ${ent.nameCol} AS label FROM ${ent.table} ORDER BY label LIMIT 500`).all<Row>();
      return json(r.results || []);
    }
    const page = (pageNum(q.get('page')) ?? 1), s = clip(q.get('q'), 80), st = q.get('status') || '';
    const conds: string[] = [], args: unknown[] = [];
    if (s) { conds.push(`instr(lower(${ent.nameCol}), lower(?)) > 0`); args.push(s); }
    if (st && (ent.content || ent.table === 'prompts') && (STATUSES as readonly string[]).includes(st)) { conds.push('status = ?'); args.push(st); }
    const w = conds.length ? 'WHERE ' + conds.join(' AND ') : '', order = ent.inbox ? 'created_at DESC' : hasUpd ? 'updated_at DESC' : ent.nameCol === 'name' ? 'name' : pk;
    const [rows, tot] = await Promise.all([
      env.DB.prepare(`SELECT ${pk} AS id, ${ent.cols.join(', ')} FROM ${ent.table} ${w} ORDER BY ${order} LIMIT ${PER} OFFSET ${(page - 1) * PER}`).bind(...args).all<Row>(),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM ${ent.table} ${w}`).bind(...args).first<Row>()]);
    return json({ rows: rows.results || [], total: tot?.n ?? 0, page, per: PER });
  }
  if (method === 'GET' && b) {
    const row = await env.DB.prepare(`SELECT *, ${pk} AS id FROM ${ent.table} WHERE ${pk} = ?`).bind(b).first<Row>();
    if (!row) return json({ error: 'notfound' }, 404);
    if (ent.tags) row.tag_ids = ((await env.DB.prepare('SELECT tag_id FROM article_tags WHERE article_id = ?').bind(b).all<Row>()).results || []).map(x => x.tag_id);
    return json(row);
  }

  if (method === 'POST' && !b) {
    if (ent.inbox) return json({ error: 'method' }, 405); // pesan hanya masuk dari formulir publik
    const d = await body(req); if (!d) return bad('Payload tidak valid atau terlalu besar.');
    const v = validate(ent, d, false, user); if ('err' in v) return bad(v.err);
    const final: Row = ent.fields.some(f => f.k === 'status') ? { status: 'draft', ...v.vals } : { ...v.vals }; const e = editorial(ent, final, null, user); if (e) return bad(e, 403);
    if (ent.table === 'ad_units') { const ae = await adUnitCheck(env, final); if (ae) return bad(ae); }
    const id = pk === 'email' ? String(v.vals.email) : uuid();
    if (ent.content && final.status === 'published' && !final.published_at) final.published_at = nowIso();
    const cols = Object.keys(final).filter(k => k !== pk), extra = ent.content || ent.table === 'prompts' ? ['created_by'] : [], ts = hasUpd ? ['created_at', 'updated_at'] : [];
    if (ent.table === 'prompts' || ent.content) { /* status sudah di final */ }
    const names = [pk === 'email' ? 'email' : 'id', ...(pk === 'email' ? cols.filter(c => c !== 'email') : cols), ...extra, ...ts];
    const vals = [id, ...(pk === 'email' ? cols.filter(c => c !== 'email') : cols).map(c => final[c]), ...extra.map(() => user.email), ...ts.map(() => nowIso())];
    const stmts = [env.DB.prepare(`INSERT INTO ${ent.table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`).bind(...vals)];
    if (ent.tags && Array.isArray(d.tag_ids)) for (const t of [...new Set<string>(d.tag_ids.filter((x: unknown) => typeof x === 'string'))].slice(0, 20)) stmts.push(env.DB.prepare('INSERT INTO article_tags (article_id, tag_id) VALUES (?,?)').bind(id, t));
    stmts.push(await log(env, user.email, 'create', ent.key, id, { status: final.status }));
    try { await env.DB.batch(stmts); } catch (err) { return dbErr(err); }
    purge(env, ctx, req); return json({ id }, 201);
  }

  if (method === 'PUT' && b) {
    const old = await env.DB.prepare(`SELECT * FROM ${ent.table} WHERE ${pk} = ?`).bind(b).first<Row>(); if (!old) return json({ error: 'notfound' }, 404);
    const d = await body(req); if (!d) return bad('Payload tidak valid atau terlalu besar.');
    if (hasUpd && typeof d.versi_dibuka === 'string' && d.versi_dibuka !== String(old.updated_at || '')) return json({ error: 'changed', detail: 'Konten ini sudah diubah orang lain sejak Anda membukanya. Tulisan Anda masih ada di formulir ini.' }, 409);
    for (const f of ent.fields) if (f.ro) delete d[f.k]; // field hanya-baca (mis. isi pesan) tidak pernah ditimpa dari CMS
    const v = validate(ent, d, true, user); if ('err' in v) return bad(v.err);
    const final = { ...old, ...v.vals }; const e = editorial(ent, final, old, user); if (e) return bad(e, 403);
    if (ent.table === 'ad_units') { const ae = await adUnitCheck(env, final); if (ae) return bad(ae); }
    if (ent.content && final.status === 'published' && !final.published_at) v.vals.published_at = final.published_at = nowIso();
    if (pk === 'email') delete v.vals.email;
    const cols = Object.keys(v.vals); if (hasUpd) cols.push('updated_at'), (v.vals.updated_at = nowIso());
    const stmts: D1PreparedStatement[] = [];
    if (cols.length) stmts.push(env.DB.prepare(`UPDATE ${ent.table} SET ${cols.map(c => c + ' = ?').join(', ')} WHERE ${pk} = ?`).bind(...cols.map(c => v.vals[c]), b));
    if (ent.tags && Array.isArray(d.tag_ids)) {
      stmts.push(env.DB.prepare('DELETE FROM article_tags WHERE article_id = ?').bind(b));
      for (const t of [...new Set<string>(d.tag_ids.filter((x: unknown) => typeof x === 'string'))].slice(0, 20)) stmts.push(env.DB.prepare('INSERT INTO article_tags (article_id, tag_id) VALUES (?,?)').bind(b, t));
    }
    // slug berubah pada konten yang sudah tayang → redirect 301 otomatis (dan hapus redirect yang bentrok dengan path baru)
    const extra: string[] = [];
    if (ent.publicPath && v.vals.slug && v.vals.slug !== old.slug && (!ent.content || old.status === 'published')) {
      const from = ent.publicPath.replace('{slug}', old.slug), to = ent.publicPath.replace('{slug}', v.vals.slug);
      stmts.push(env.DB.prepare('DELETE FROM redirects WHERE from_path = ?').bind(to), env.DB.prepare('INSERT INTO redirects (from_path, to_path) VALUES (?,?) ON CONFLICT(from_path) DO UPDATE SET to_path = excluded.to_path').bind(from, to));
      extra.push(from);
    }
    stmts.push(await log(env, user.email, 'update', ent.key, b, { status: final.status, changed: cols.filter(c => c !== 'updated_at') }));
    try { await env.DB.batch(stmts); } catch (err) { return dbErr(err); }
    if (ent.publicPath) extra.push(ent.publicPath.replace('{slug}', String(final.slug)));
    purge(env, ctx, req, extra); return json({ ok: true, updated_at: v.vals.updated_at });
  }

  if (method === 'DELETE' && b) {
    if (user.role !== 'admin') return json({ error: 'forbidden', detail: 'Hanya admin yang dapat menghapus.' }, 403);
    if (pk === 'email' && b.toLowerCase() === user.email) return bad('Tidak dapat menghapus akun sendiri.');
    const lama = ent.publicPath ? await env.DB.prepare(`SELECT slug FROM ${ent.table} WHERE ${pk} = ?`).bind(b).first<Row>() : null;
    try { await env.DB.batch([env.DB.prepare(`DELETE FROM ${ent.table} WHERE ${pk} = ?`).bind(b), await log(env, user.email, 'delete', ent.key, b)]); } catch (err) { return dbErr(err); }
    purge(env, ctx, req, ent.publicPath && lama?.slug ? [ent.publicPath.replace('{slug}', String(lama.slug))] : []); return json({ ok: true });
  }
  return json({ error: 'method' }, 405);
}
