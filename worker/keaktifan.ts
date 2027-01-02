import { type Env, type Row, json, nowIso } from './util';
import { sadiraCall } from './sadira-admin';

const RPC = 'server_edu_keaktifan', KELOMPOK = ['sering', 'sesekali', 'pasif', 'belum', 'baru'], AWAL = '2020-01-01', BAGIAN = 1000, MAKS = 40000;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const STUDIO = ['lesson-planner', 'assessment-studio', 'learning-media-studio', 'quiz-studio', 'worksheet-studio', 'game-studio'];
const SUMBER: [string, string, string, boolean?][] = [
  ['edu_docs', 'app', 'updated_at'], ['edu_pages', 'app', 'updated_at'], ['edu_files', "'studio'", 'created_at'], ['edu_collectors', "'quiz-studio'", 'created_at'],
  ['edu_games', "'game-studio'", 'updated_at'], ['edu_game_links', "'game-studio'", 'created_at'], ['edu_game_rooms', "'game-studio'", 'created_at'],
  ['edu_live', "'kelas-langsung'", 'created_at', true], ['lib_items', "'pustaka'", 'created_at'],
];
const hariWib = (ms: number) => new Date(ms + 7 * 36e5).toISOString().slice(0, 10);

export async function hitungKeaktifan(env: Env, actor: string): Promise<{ ok: true; guru: number } | { ok: false; status: number; detail: string }> {
  const kv = await env.DB.prepare("SELECT v FROM edu_kv WHERE k = 'keaktifan'").first<Row>().catch(() => null), lalu = Date.parse(String(kv?.v || ''));
  const mulai = Date.now(), sejak = lalu > 0 ? hariWib(lalu - 2 * 864e5) : AWAL, utc = new Date(Date.parse(sejak + 'T00:00:00Z') - 7 * 36e5);
  const ada = new Set(((await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<Row>()).results || []).map(x => String(x.name)));
  const bagian = SUMBER.filter(s => ada.has(s[0])).map(([t, app, kol, angka]) => angka
    ? `SELECT uid, ${app} AS a, date(${kol} / 1000, 'unixepoch', '+7 hours') AS h FROM ${t} WHERE ${kol} >= ?2`
    : `SELECT uid, ${app} AS a, date(${kol}, '+7 hours') AS h FROM ${t} WHERE ${kol} >= ?1`);
  const hasil = bagian.length ? (await env.DB.prepare(`SELECT uid, a, h FROM (${bagian.join(' UNION ')}) WHERE h IS NOT NULL ORDER BY h DESC LIMIT ${MAKS}`).bind(...(bagian.some(x => x.includes('?2')) ? [utc.toISOString(), utc.getTime()] : [utc.toISOString()])).all<Row>()).results || [] : [];
  const rows = hasil.filter(x => UUID.test(String(x.uid))).map(x => ({ u: x.uid, h: x.h, a: STUDIO.includes(x.a) || x.a === 'kelas-langsung' || x.a === 'pustaka' ? x.a : 'studio' }));
  for (let i = 0; i < rows.length; i += BAGIAN) {
    const r = await sadiraCall(env, actor, 'catat', { rows: rows.slice(i, i + BAGIAN) }, RPC);
    if (!r.ok) return r;
  }
  const r = await sadiraCall(env, actor, 'catat', { cloud: true, selesai: true, sejak }, RPC);
  if (!r.ok) return r;
  await env.DB.prepare("INSERT INTO edu_kv (k, v, updated_at) VALUES ('keaktifan', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at").bind(new Date(mulai).toISOString(), nowIso()).run();
  return { ok: true, guru: Number(r.data.guru) || 0 };
}

export async function handleKeaktifan(env: Env, actor: string, payload: Row | null): Promise<Response> {
  const act = String(payload?.action || ''), g = (payload?.args && typeof payload.args === 'object' ? payload.args : {}) as Row;
  const salah = (detail: string) => json({ error: 'invalid', detail }, 400);
  if (act === 'hitung') {
    const r = await hitungKeaktifan(env, actor);
    return r.ok ? json({ ok: true, result: r }) : json({ error: 'upstream', detail: r.detail }, r.status);
  }
  let args: Row;
  if (act === 'daftar' || act === 'alamat') {
    const kelompok = String(g.kelompok || 'belum'), page = Number(g.page ?? 0);
    if (!KELOMPOK.includes(kelompok) || !Number.isInteger(page) || page < 0 || page > 1000) return salah('Filter tidak valid.');
    args = act === 'daftar' ? { kelompok, page, q: String(g.q || '').trim().slice(0, 100) } : { kelompok };
  } else if (['tandai', 'batal', 'tolak', 'terima'].includes(act)) {
    const ids = Array.isArray(g.user_ids) ? g.user_ids.map(String) : [];
    if (!ids.length || ids.length > 50 || ids.some(x => !UUID.test(x))) return salah('Daftar akun tidak valid.');
    args = { user_ids: ids };
  } else return salah('Aksi tidak dikenal.');
  const r = await sadiraCall(env, actor, act, args, RPC);
  return r.ok ? json({ ok: true, result: r.data }, 200, { 'Cache-Control': 'no-store' }) : json({ error: 'upstream', detail: r.detail }, r.status);
}
