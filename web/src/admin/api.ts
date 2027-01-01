// Panel admin memakai cookie sesi Cloudflare Access (same-origin). Tidak ada token di JavaScript; Worker memverifikasi JWT pada tiap permintaan.
import type { Entity, Field } from '../../../shared/entities';
export type Row = Record<string, any>;
export type Page<T = Row> = { rows: T[]; total: number; page: number; per: number };
export type Meta = { entities: Entity[]; settings: Field[]; statuses: string[]; editorStatuses: string[] };
export type Me = { email: string; role: 'admin' | 'editor' };
export type SadiraSummary = { configured: boolean; pending?: number; oldest_pending_at?: string | null; payments_waiting?: number; payments_open?: number; signups_waiting?: number; reports_new?: number };
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
let onExpire: () => void = () => {};
export const setOnExpire = (f: () => void) => { onExpire = f; };
export const signOut = () => location.assign(`/cdn-cgi/access/logout?returnTo=${encodeURIComponent(location.origin + '/')}`);

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  const h = new Headers(init.headers); h.set('X-Requested-With', 'XMLHttpRequest');
  const r = await fetch(url, { ...init, headers: h, credentials: 'same-origin', cache: 'no-store' }).catch(() => { throw new Error('Koneksi terputus sebelum jawaban server diterima. Periksa internet, lalu tekan tombol yang sama sekali lagi.'); });
  if (r.status === 401) { onExpire(); throw new Error('Sesi Cloudflare Access berakhir. Muat ulang dan login kembali.'); }
  return r;
}
export async function api<T = any>(path: string, o: { method?: string; json?: unknown } = {}): Promise<T> {
  const r = await call('/api/admin/' + path, { method: o.method || 'GET', body: o.json ? JSON.stringify(o.json) : undefined, headers: o.json ? { 'Content-Type': 'application/json' } : {} });
  if (!(r.headers.get('content-type') || '').includes('application/json')) throw new Error('Respons bukan JSON. Periksa policy Cloudflare Access untuk /api/admin*.');
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.detail || d.error || String(r.status)), { kode: String(d.error || '') });
  return d as T;
}

// ---- Kompresi gambar di peramban (server tidak ikut menanggung beban) ----
// Strategi: decode sekali → skala ke sisi terpanjang ≤ 1600 px → encode WebP dengan kualitas adaptif sampai ≤ target ukuran
// → bila masih besar, perkecil dimensi bertahap. Ambil hasil terkecil; berkas asli dipakai hanya bila lebih kecil
// (kecuali JPEG, selalu di-encode ulang agar EXIF/GPS terbuang). Maksimal 6× encode per gambar.
export const IMG = { maxSide: 1600, minSide: 900, targetBytes: 220 * 1024, qualities: [0.8, 0.7, 0.6, 0.5], maxInput: 40_000_000 };
export type Packed = { file: File; before: number; after: number; resized: boolean };

const encode = (cv: HTMLCanvasElement | OffscreenCanvas, type: string, q: number): Promise<Blob | null> =>
  'convertToBlob' in cv ? cv.convertToBlob({ type, quality: q }).catch(() => null) : new Promise(res => (cv as HTMLCanvasElement).toBlob(res, type, q));

async function pack(file: File): Promise<Packed> {
  const keep: Packed = { file, before: file.size, after: file.size, resized: false };
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return keep; // GIF (bisa beranimasi) & dokumen dikirim apa adanya
  let bmp: ImageBitmap | null = null;
  try {
    bmp = await createImageBitmap(file); // orientasi EXIF diterapkan otomatis oleh peramban modern
    const longest = Math.max(bmp.width, bmp.height);
    let side = Math.min(longest, IMG.maxSide), best: Blob | null = null, bestType = 'image/webp', resized = side < longest;
    for (let enc = 0; enc < 6; ) {
      const s = side / longest, w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
      const cv: HTMLCanvasElement | OffscreenCanvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
      const ctx = cv.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null; if (!ctx) break;
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, w, h);
      let done = false;
      for (const q of IMG.qualities) {
        if (enc++ >= 6) break;
        let b = await encode(cv, 'image/webp', q), t = 'image/webp';
        if (b && b.type !== 'image/webp') { b = file.type === 'image/jpeg' ? await encode(cv, 'image/jpeg', q) : null; t = 'image/jpeg'; } // peramban tanpa encoder WebP
        if (!b) continue;
        if (!best || b.size < best.size) { best = b; bestType = t; resized = side < longest; }
        if (b.size <= IMG.targetBytes) { done = true; break; }
      }
      if (done || side <= IMG.minSide) break;
      side = Math.max(IMG.minSide, Math.round(side * 0.8)); // masih besar → perkecil dimensi
    }
    if (!best) return keep;
    const isJpeg = file.type === 'image/jpeg';
    if (best.size >= file.size && !isJpeg && !resized) return keep; // jangan memperbesar PNG/WebP yang sudah efisien
    const ext = bestType === 'image/webp' ? 'webp' : 'jpg';
    const out = new File([best], file.name.replace(/\.[^.]+$/, '') + '.' + ext, { type: bestType });
    return { file: out, before: file.size, after: out.size, resized };
  } catch { return keep; } finally { bmp?.close(); }
}

export type UploadOpts = { alt?: string; scope?: string; owner?: string; access?: string; license?: string; attribution?: string; onStatus?: (s: string) => void };
export async function upload(file: File, o: UploadOpts): Promise<Row & { _before: number; _after: number }> {
  if (file.size > IMG.maxInput) throw new Error('Berkas terlalu besar (maks 40 MB sebelum dikecilkan).');
  o.onStatus?.('Mengompres gambar…');
  const p = await pack(file), f = p.file, ext = (f.name.split('.').pop() || '').toLowerCase();
  o.onStatus?.('Mengunggah…');
  const q = new URLSearchParams({ alt: o.alt || '', scope: o.scope || 'general', owner: o.owner || '', access: o.access || 'public', license: o.license || '', attribution: o.attribution || '', ext });
  const r = await call('/api/admin/media?' + q, { method: 'POST', body: f });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.detail || d.error || String(r.status));
  return { ...d, _before: p.before, _after: p.after };
}
