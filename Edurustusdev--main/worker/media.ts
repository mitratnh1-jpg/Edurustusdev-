import { type Env, type Row, json, uuid, clip, likeEsc, nowIso } from './util';
import { MEDIA_KEY_RE } from '../shared/md';

const MAX_BYTES = 5 * 1024 * 1024;
// Pengaman hemat storage: klien sudah mengompres (WebP ≤1600px, target ~220 KB). Gambar non-GIF yang lolos dari kompresi klien dibatasi di sini.
const IMG_MAX_BYTES = 2 * 1024 * 1024, IMG_MAX_SIDE = 4096;
const OFFICE: Record<string, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
export const SCOPES = ['articles', 'apps', 'guides', 'resources', 'general'];

// Jenis berkas ditentukan dari ISI (magic bytes), bukan dari Content-Type/ekstensi kiriman pengguna. SVG sengaja tidak diterima (risiko XSS).
function sniff(b: Uint8Array, ext: string): { mime: string; ext: string; image: boolean } | null {
  const is = (...x: number[]) => x.every((v, i) => b[i] === v);
  if (is(0x89, 0x50, 0x4e, 0x47)) return { mime: 'image/png', ext: 'png', image: true };
  if (is(0xff, 0xd8, 0xff)) return { mime: 'image/jpeg', ext: 'jpg', image: true };
  if (is(0x47, 0x49, 0x46, 0x38)) return { mime: 'image/gif', ext: 'gif', image: true };
  if (is(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { mime: 'image/webp', ext: 'webp', image: true };
  if (is(0x25, 0x50, 0x44, 0x46, 0x2d)) return { mime: 'application/pdf', ext: 'pdf', image: false };
  if (is(0x50, 0x4b, 0x03, 0x04) && OFFICE[ext]) return { mime: OFFICE[ext], ext, image: false };
  return null;
}
// Ukuran gambar dari header berkas agar <img> bisa diberi width/height (mencegah layout shift).
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  const u16 = (i: number) => (b[i] << 8) | b[i + 1], le16 = (i: number) => b[i] | (b[i + 1] << 8), u32 = (i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  if (b[0] === 0x89 && b[1] === 0x50 && b.length > 24) return { width: u32(16), height: u32(20) };
  if (b[0] === 0x47 && b[1] === 0x49 && b.length > 10) return { width: le16(6), height: le16(8) };
  if (b[0] === 0x52 && b[8] === 0x57 && b.length > 30) {
    const t = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (t === 'VP8X') return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    if (t === 'VP8L') { const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return { width: 1 + (v & 0x3fff), height: 1 + ((v >> 14) & 0x3fff) }; }
    if (t === 'VP8 ') return { width: le16(26) & 0x3fff, height: le16(28) & 0x3fff };
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: u16(i + 5), width: u16(i + 7) };
      i += 2 + u16(i + 2);
    }
  }
  return null;
}

export async function uploadMedia(req: Request, env: Env, email: string): Promise<Response> {
  const q = new URL(req.url).searchParams;
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > MAX_BYTES) return json({ error: 'size', detail: 'Maksimal 5 MB.' }, 413);
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length || buf.length > MAX_BYTES) return json({ error: 'size', detail: 'Ukuran berkas harus 1 byte–5 MB.' }, 413);
  const kind = sniff(buf, (q.get('ext') || '').toLowerCase());
  if (!kind) return json({ error: 'type', detail: 'Hanya PNG, JPG, WebP, GIF, PDF, DOCX, PPTX, atau XLSX.' }, 415);
  if (kind.image && kind.mime !== 'image/gif') {
    if (buf.length > IMG_MAX_BYTES) return json({ error: 'size', detail: 'Gambar terlalu besar (maks 2 MB setelah kompresi). Kecilkan dulu resolusinya.' }, 413);
    const sz = imageSize(buf);
    if (sz && Math.max(sz.width, sz.height) > IMG_MAX_SIDE) return json({ error: 'size', detail: `Dimensi gambar maks ${IMG_MAX_SIDE}px pada sisi terpanjang.` }, 413);
  }
  const scope = SCOPES.includes(q.get('scope') || '') ? q.get('scope')! : 'general';
  const owner = /^[a-z0-9-]{1,64}$/.test(q.get('owner') || '') ? q.get('owner')! : 'umum';
  const access = q.get('access') === 'private' ? 'private' : 'public';
  const alt = clip(q.get('alt'), 300);
  if (kind.image && access === 'public' && !alt) return json({ error: 'alt', detail: 'Teks alternatif wajib untuk gambar publik.' }, 400);
  const id = uuid(), key = `media/${scope}/${owner}/${id}.${kind.ext}`;
  if (!MEDIA_KEY_RE.test(key)) return json({ error: 'key' }, 400);
  const dim = kind.image ? imageSize(buf) : null;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: kind.mime, cacheControl: access === 'public' ? 'public, max-age=31536000, immutable' : 'private, no-store' }, customMetadata: { by: email } });
  try {
    await env.DB.prepare('INSERT INTO media (id, object_key, mime_type, size_bytes, alt_text, width, height, access_level, attribution, license, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, key, kind.mime, buf.length, alt || null, dim?.width ?? null, dim?.height ?? null, access, clip(q.get('attribution'), 300) || null, clip(q.get('license'), 120) || null, email, nowIso()).run();
  } catch (e) { await env.MEDIA.delete(key); throw e; }
  return json({ id, object_key: key, mime_type: kind.mime, size_bytes: buf.length, width: dim?.width ?? null, height: dim?.height ?? null, access_level: access }, 201);
}

export async function mediaInUse(env: Env, key: string): Promise<boolean> {
  const like = '%' + likeEsc(key) + '%';
  const qs = [
    ['articles', 'cover_key = ?1 OR body_md LIKE ?2 ESCAPE \'\\\''], ['guides', 'cover_key = ?1 OR body_md LIKE ?2 ESCAPE \'\\\''],
    ['applications', 'cover_key = ?1 OR icon_key = ?1 OR description_md LIKE ?2 ESCAPE \'\\\''], ['learning_resources', 'file_key = ?1'],
  ];
  for (const [t, w] of qs) { const r = await env.DB.prepare(`SELECT 1 AS x FROM ${t} WHERE ${w} LIMIT 1`).bind(key, like).first(); if (r) return true; }
  return false;
}

// Penyajian publik: hanya kunci yang tercatat di D1 dan berstatus public. Berkas private hanya untuk admin terverifikasi (isAdmin).
export async function serveMedia(req: Request, env: Env, ctx: ExecutionContext, isAdmin: () => Promise<boolean>): Promise<Response> {
  const key = decodeURIComponent(new URL(req.url).pathname.replace(/^\//, ''));
  if (!MEDIA_KEY_RE.test(key)) return new Response('Not found', { status: 404 });
  const cache = caches.default, ck = new Request(new URL(req.url).origin + '/' + key);
  const hit = req.method === 'GET' ? await cache.match(ck) : undefined;
  if (hit) return hit;
  const row = await env.DB.prepare('SELECT mime_type, access_level FROM media WHERE object_key = ?').bind(key).first<Row>();
  if (!row) return new Response('Not found', { status: 404 });
  if (row.access_level !== 'public' && !(await isAdmin())) return new Response('Not found', { status: 404 });
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const isImg = /^image\//.test(row.mime_type), pub = row.access_level === 'public';
  const h = new Headers({
    'Content-Type': row.mime_type, 'X-Content-Type-Options': 'nosniff', ETag: obj.httpEtag,
    'Cache-Control': pub ? 'public, max-age=31536000, immutable' : 'private, no-store',
    ...(isImg ? {} : { 'Content-Disposition': `attachment; filename="${key.split('/').pop()}"` }),
  });
  const res = new Response(req.method === 'HEAD' ? null : obj.body, { headers: h });
  if (pub && req.method === 'GET') ctx.waitUntil(cache.put(ck, res.clone()));
  return res;
}
