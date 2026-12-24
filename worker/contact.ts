// Formulir kontak publik: POST /api/public/contact.
// Lapisan pertahanan: Origin wajib sama → JSON saja + batas ukuran → rate limit per IP → honeypot → validasi allowlist →
// Turnstile (verifikasi server-side) → batas harian global → INSERT terparameter. Tanpa IP/UA yang disimpan (hitungan harian memakai sidik acak, lihat docs/JATAH-HARIAN.md). Tidak ada email keluar.
import { type Env, json, uuid, nowIso, clientIp, isLocal, readText, jatahHarian } from './util';
import { okOrigin } from './app-host';

export const SERVICES: Record<string, string> = {
  konsultasi: 'Belum tahu, ingin konsultasi', kemitraan: 'Kemitraan', pelatihan: 'Pelatihan untuk sekolah', masukan: 'Masukan produk atau aplikasi', lainnya: 'Lainnya',
};
export const DELETE_SERVICE = 'hapus-akun';
export const REPORT_SERVICE = 'lapor-konten';
export const reportPageId = (v: unknown) => /(?:^|\/s\/)([a-z0-9]{12})\/?(?:[?#].*)?$/.exec(String(v || '').trim())?.[1] || '';
const PER_ALAMAT = 15, BATAS_UMUM = 200, BATAS_PENTING = 400;
const EMAIL_RE = /^[^\s@<>"',;:]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const WA_RE = /^\+?[0-9][0-9 ()-]{6,22}[0-9]$/;
// buang karakter kendali (kecuali \n pada pesan) dan penanda arah teks yang dapat dipakai menipu tampilan
const clean = (v: unknown, max: number, multiline = false): string =>
  (typeof v === 'string' ? v : '').normalize('NFC').replace(multiline ? /[\u0000-\u0009\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g : /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '').trim().slice(0, max);
const err = (code: string, status: number, extra: Record<string, unknown> = {}) => json({ error: code, ...extra }, status);

async function turnstile(env: Env, token: string, ip: string, host: string): Promise<boolean> {
  if (!token || token.length > 2048) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET || '', response: token, remoteip: ip }), signal: AbortSignal.timeout(4000) });
    if (!r.ok) return false;
    const d = await r.json<{ success?: boolean; hostname?: string }>();
    return d.success === true && (!d.hostname || d.hostname === host);
  } catch { return false; }
}

export const contactEnabled = (env: Env) => !!(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET) || isLocal(env);

export async function handleContact(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (req.method !== 'POST') return err('method', 405);
  const origin = req.headers.get('Origin') || '';
  if (!okOrigin(env, req, origin)) return err('origin', 403);
  if (!(req.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return err('type', 415);
  if (!contactEnabled(env)) return err('unavailable', 503); // fail-closed: tanpa Turnstile, tidak menerima pesan di produksi
  if (Number(req.headers.get('Content-Length') || 0) > 8_000) return err('size', 413);
  const ip = clientIp(req);
  if (env.RATE_LIMITER_CONTACT && !(await env.RATE_LIMITER_CONTACT.limit({ key: ip })).success) return json({ error: 'rate' }, 429, { 'Retry-After': '60' });
  const t = await readText(req, 24_000); if (t === null || t.length > 8_000) return err('size', 413);
  let d: Record<string, unknown>; try { const x = JSON.parse(t); if (!x || typeof x !== 'object' || Array.isArray(x)) throw 0; d = x; } catch { return err('json', 400); }

  if (typeof d.website === 'string' && d.website) return json({ ok: true }, 201); // honeypot terisi → pura-pura sukses, tidak disimpan
  const service = String(d.service || 'konsultasi'), del = service === DELETE_SERVICE, rep = service === REPORT_SERVICE, pid = rep ? reportPageId(d.page) : '';
  const name = clean(d.name, 80), email = clean(d.email, 120).toLowerCase(), wa = clean(d.whatsapp, 24), note = clean(d.message, 1900, true), message = del ? '[Hapus akun] ' + (note || 'Tanpa keterangan.') : rep ? `[Laporan konten] /s/${pid} ` + note : clean(d.message, 2000, true);
  const fields: Record<string, string> = {};
  if (rep && !pid) fields.page = 'Tempel alamat halaman yang dilaporkan (edu.rutusdev.com/s/...).';
  if (rep && note.length < 10) fields.message = 'Jelaskan alasan laporan minimal 10 karakter.';
  if (name.length < 2) fields.name = 'Nama minimal 2 huruf.';
  if (!EMAIL_RE.test(email)) fields.email = 'Email tidak valid.';
  if (wa && !WA_RE.test(wa)) fields.whatsapp = 'Nomor WhatsApp tidak valid.';
  if (!del && !rep && !Object.hasOwn(SERVICES, service)) fields.service = 'Pilih layanan dari daftar.';
  if (!fields.message && message.length < 10) fields.message = 'Ringkasan minimal 10 karakter.';
  if (Object.keys(fields).length) return err('invalid', 400, { fields });

  if (!isLocal(env) || env.TURNSTILE_SECRET) {
    if (!(await turnstile(env, String(d.token || ''), ip, new URL(origin).host))) return err('captcha', 400);
  }
  const penting = del || rep;
  if (!(await jatahHarian(env, penting ? 'lapor' : 'kontak', req, PER_ALAMAT))) return json({ error: 'busy' }, 429, { 'Retry-After': '3600' });
  const since = new Date(Date.now() - 864e5).toISOString();
  const day = await env.DB.prepare('SELECT COUNT(*) AS n FROM contact_messages WHERE created_at >= ?').bind(since).first<{ n: number }>();
  if ((day?.n ?? 0) >= (penting ? BATAS_PENTING : BATAS_UMUM)) return json({ error: 'busy' }, 429, { 'Retry-After': '3600' }); // pelindung D1 dari banjir pesan
  const dup = await env.DB.prepare('SELECT 1 AS x FROM contact_messages WHERE email = ? AND message = ? AND created_at >= ?').bind(email, message, new Date(Date.now() - 6e5).toISOString()).first();
  if (!dup) await env.DB.prepare('INSERT INTO contact_messages (id, name, email, whatsapp, service, message, created_at) VALUES (?,?,?,?,?,?,?)').bind(uuid(), name, email, wa || null, del || rep ? 'lainnya' : service, message, nowIso()).run();
  return json({ ok: true }, 201);
}
