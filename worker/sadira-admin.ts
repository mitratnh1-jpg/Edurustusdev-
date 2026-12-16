import { type Env, type Row, json, clip } from './util';

const URL_RE = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const YEAR_RE = /^\d{4}\/\d{4}$/;
const CODE_RE = /^[A-Za-z0-9-]{3,20}$/;
const KEY_RE = /^[A-Za-z0-9-]{16,64}$/;

type Cfg = { url: string; key: string };
type Check = { args: Row } | { err: string };

export function sadiraConfig(env: Env): Cfg | null {
  const url = String(env.SADIRA_DB_URL || '').trim().replace(/\/+$/, '');
  const key = String(env.SADIRA_DB_SECRET || '').trim();
  if (!URL_RE.test(url) || key.length < 20) return null;
  return { url, key };
}

const uuidOrNull = (v: unknown): string | null | false => {
  if (v === null || v === undefined || v === '') return null;
  return typeof v === 'string' && UUID_RE.test(v) ? v.toLowerCase() : false;
};
const need = (v: unknown): string | false => { const u = uuidOrNull(v); return u ? u : false; };

function check(action: string, d: Row): Check {
  switch (action) {
    case 'school_save': {
      const id = uuidOrNull(d.school_id), name = clip(d.name, 120), code = clip(d.school_code, 20).toUpperCase();
      if (id === false) return { err: 'ID sekolah tidak valid.' };
      if (name.length < 2) return { err: 'Nama sekolah minimal 2 karakter.' };
      if (!CODE_RE.test(code)) return { err: 'Kode sekolah 3–20 karakter: huruf, angka, atau tanda -.' };
      if (!['active', 'inactive'].includes(d.status)) return { err: 'Status sekolah tidak valid.' };
      return { args: { school_id: id, name, school_code: code, status: d.status } };
    }
    case 'class_save': {
      const id = uuidOrNull(d.class_id), school = need(d.school_id), name = clip(d.class_name, 60), year = clip(d.academic_year, 9);
      if (id === false || !school) return { err: 'Sekolah atau kelas tidak valid.' };
      if (!name) return { err: 'Isi nama kelas.' };
      if (!YEAR_RE.test(year)) return { err: 'Tahun ajaran harus berformat 2026/2027.' };
      if (!['active', 'archived'].includes(d.status)) return { err: 'Status kelas tidak valid.' };
      return { args: { class_id: id, school_id: school, class_name: name, academic_year: year, status: d.status } };
    }
    case 'review_registration': {
      const reg = need(d.registration_id), school = uuidOrNull(d.school_id);
      if (!reg || school === false) return { err: 'Data pendaftaran tidak valid.' };
      if (!['approve', 'reject'].includes(d.decision)) return { err: 'Keputusan tidak valid.' };
      const raw = Array.isArray(d.class_ids) ? d.class_ids : [];
      if (raw.length > 50) return { err: 'Terlalu banyak kelas dipilih.' };
      const ids = raw.map(need);
      if (ids.some(x => !x)) return { err: 'Daftar kelas tidak valid.' };
      if (d.decision === 'approve' && (!school || !ids.length)) return { err: 'Pilih sekolah dan minimal satu kelas.' };
      return { args: { registration_id: reg, decision: d.decision, school_id: school, class_ids: ids, note: clip(d.note, 300) } };
    }
    case 'set_account_status': {
      const user = need(d.user_id);
      if (!user || !['active', 'suspended', 'rejected'].includes(d.status)) return { err: 'Data akun tidak valid.' };
      return { args: { user_id: user, status: d.status } };
    }
    case 'assign_class': {
      const user = need(d.user_id), cls = need(d.class_id);
      if (!user || !cls || typeof d.assign !== 'boolean') return { err: 'Data penugasan tidak valid.' };
      return { args: { user_id: user, class_id: cls, assign: d.assign } };
    }
    case 'purge_old_data': {
      const days = Number(d.days);
      if (!Number.isInteger(days) || days < 7 || days > 3650) return { err: 'Masa retensi harus 7–3650 hari.' };
      return { args: { days } };
    }
    case 'payment_confirm': {
      const order = need(d.order_id), total = typeof d.expected_total === 'number' ? d.expected_total : NaN;
      if (!order) return { err: 'Tagihan tidak valid.' };
      if (!Number.isInteger(total) || total < 1 || total > 100_000_000) return { err: 'Nominal tagihan tidak valid.' };
      return { args: { order_id: order, expected_total: total, note: clip(d.note, 300) } };
    }
    case 'payment_reject': {
      const order = need(d.order_id), note = clip(d.note, 300);
      if (!order) return { err: 'Tagihan tidak valid.' };
      if (note.length < 3) return { err: 'Isi alasan penolakan agar guru tahu yang perlu diperbaiki.' };
      return { args: { order_id: order, note } };
    }
    case 'grant_credit': {
      const school = need(d.school_id), qty = typeof d.quantity === 'number' ? d.quantity : NaN, key = String(d.grant_key || ''), note = clip(d.note, 300);
      if (!school) return { err: 'Sekolah tidak valid.' };
      if (!Number.isInteger(qty) || qty < 1 || qty > 100) return { err: 'Jumlah kuota harus 1–100.' };
      if (!KEY_RE.test(key)) return { err: 'Kunci permintaan tidak valid. Muat ulang halaman.' };
      if (note.length < 3) return { err: 'Isi alasan pemberian kuota.' };
      return { args: { school_id: school, quantity: qty, grant_key: key, note } };
    }
  }
  return { err: 'Aksi tidak dikenal.' };
}

function friendly(status: number, d: Row | null): string {
  const code = String(d?.code || ''), msg = String(d?.message || '');
  if (code === '23505') return 'Data sudah ada. Periksa kode sekolah atau nama kelas yang sama.';
  if (code === '23514' || code === '22P02' || code === '22023') return 'Isian tidak memenuhi format yang diminta.';
  if (code === '42501' || status === 401 || status === 403) return 'Server tidak diizinkan mengakses database SADIRA PRO. Periksa kunci rahasia database.';
  if (code === 'P0001' && msg && msg.length <= 160) return msg;
  if (status === 404) return 'Fungsi server database belum ada. Jalankan migrasi database cloud terbaru.';
  return 'SADIRA PRO sedang tidak dapat dihubungi. Coba lagi beberapa saat.';
}

export async function sadiraCall(env: Env, actor: string, action: string, args: Row = {}, rpc = 'server_admin'): Promise<{ ok: true; data: Row } | { ok: false; status: number; detail: string }> {
  const cfg = sadiraConfig(env);
  if (!cfg) return { ok: false, status: 503, detail: 'SADIRA PRO belum dihubungkan ke panel admin.' };
  const headers: Record<string, string> = { apikey: cfg.key, 'Content-Type': 'application/json', Accept: 'application/json' };
  if (cfg.key.split('.').length === 3) headers.Authorization = 'Bearer ' + cfg.key;
  let res: Response;
  try {
    res = await fetch(cfg.url + '/rest/v1/rpc/' + rpc, {
      method: 'POST', headers, body: JSON.stringify({ p_actor_email: actor, p_action: action, p_args: args }), signal: AbortSignal.timeout(8000),
    });
  } catch {
    return { ok: false, status: 502, detail: 'SADIRA PRO sedang tidak dapat dihubungi. Coba lagi beberapa saat.' };
  }
  const text = await res.text();
  let data: Row | null = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    console.error('sadira admin', res.status, String(data?.code || ''));
    return { ok: false, status: res.status >= 500 ? 502 : 400, detail: friendly(res.status, data) };
  }
  return { ok: true, data: data && typeof data === 'object' ? data : {} };
}

export async function handleSadiraAdmin(env: Env, actor: string, method: string, sub: string | undefined, payload: Row | null): Promise<Response> {
  if (method === 'GET' && (sub === 'summary' || sub === undefined)) {
    if (!sadiraConfig(env)) return json({ configured: false });
    const r = await sadiraCall(env, actor, sub === 'summary' ? 'summary' : 'overview');
    return r.ok ? json({ configured: true, ...r.data }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  if (method === 'POST' && sub === undefined) {
    if (!payload) return json({ error: 'invalid', detail: 'Payload tidak valid.' }, 400);
    const action = String(payload.action || ''), c = check(action, payload.args && typeof payload.args === 'object' ? payload.args : {});
    if ('err' in c) return json({ error: 'invalid', detail: c.err }, 400);
    const r = await sadiraCall(env, actor, action, c.args);
    return r.ok ? json({ ok: true, result: r.data, action }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  return json({ error: 'notfound' }, 404);
}
