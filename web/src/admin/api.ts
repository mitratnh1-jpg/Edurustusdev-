// Panel admin memakai cookie sesi Cloudflare Access (same-origin). Tidak ada token di JavaScript; Worker memverifikasi JWT pada tiap permintaan.
import type { Entity, Field } from '../../../shared/entities';
export type Row = Record<string, any>;
export type Page<T = Row> = { rows: T[]; total: number; page: number; per: number };
export type Meta = { entities: Entity[]; settings: Field[]; statuses: string[]; editorStatuses: string[] };
export type Me = { email: string; role: 'admin' | 'editor' };
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
let onExpire: () => void = () => {};
export const setOnExpire = (f: () => void) => { onExpire = f; };
export const signOut = () => location.assign(`/cdn-cgi/access/logout?returnTo=${encodeURIComponent(location.origin + '/')}`);

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  const h = new Headers(init.headers); h.set('X-Requested-With', 'XMLHttpRequest');
  const r = await fetch(url, { ...init, headers: h, credentials: 'same-origin', cache: 'no-store' });
  if (r.status === 401) { onExpire(); throw new Error('Sesi Cloudflare Access berakhir. Muat ulang dan login kembali.'); }
  return r;
}
export async function api<T = any>(path: string, o: { method?: string; json?: unknown } = {}): Promise<T> {
  const r = await call('/api/admin/' + path, { method: o.method || 'GET', body: o.json ? JSON.stringify(o.json) : undefined, headers: o.json ? { 'Content-Type': 'application/json' } : {} });
  if (!(r.headers.get('content-type') || '').includes('application/json')) throw new Error('Respons bukan JSON. Periksa policy Cloudflare Access untuk /api/admin*.');
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.detail || d.error || String(r.status));
  return d as T;
}
// Kecilkan gambar di peramban (WebP ≤1920px; canvas juga membuang EXIF/GPS) sebelum diunggah.
async function optimize(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file), s = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
    if (file.type === 'image/webp' && s === 1) { bmp.close(); return file; }
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
    cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close();
    const blob = await new Promise<Blob | null>(res => cv.toBlob(res, 'image/webp', 0.85));
    return blob && blob.type === 'image/webp' && (blob.size < file.size || s < 1) ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }) : file;
  } catch { return file; }
}
export async function upload(file: File, o: { alt?: string; scope?: string; owner?: string; access?: string; license?: string; attribution?: string }): Promise<Row> {
  if (file.size > 40_000_000) throw new Error('Berkas terlalu besar (maks 40 MB sebelum dikecilkan).');
  const f = await optimize(file), ext = (f.name.split('.').pop() || '').toLowerCase();
  const q = new URLSearchParams({ alt: o.alt || '', scope: o.scope || 'general', owner: o.owner || '', access: o.access || 'public', license: o.license || '', attribution: o.attribution || '', ext });
  const r = await call('/api/admin/media?' + q, { method: 'POST', body: f });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.detail || d.error || String(r.status));
  return d;
}
