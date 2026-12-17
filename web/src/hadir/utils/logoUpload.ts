import { getSupabase } from '../lib/supabase';

const muat = (file: File) => new Promise<HTMLImageElement>((ok, no) => {
  const u = URL.createObjectURL(file), i = new Image();
  i.onload = () => { URL.revokeObjectURL(u); ok(i); };
  i.onerror = () => { URL.revokeObjectURL(u); no(new Error('Gambar tidak dapat dibaca. Pakai JPG, PNG, atau WebP.')); };
  i.src = u;
});

async function kompres(file: File, sisi: number[], batas: number): Promise<Blob> {
  const img = await muat(file);
  const W = img.naturalWidth, H = img.naturalHeight;
  if (!W || !H || W * H > 6e7) throw new Error('Resolusi gambar terlalu besar.');
  const c = document.createElement('canvas');
  const enc = (t: string, q: number) => new Promise<Blob | null>(r => c.toBlob(r, t, q));
  let best: Blob | null = null;
  for (const s of sisi) {
    const k = Math.min(1, s / Math.max(W, H));
    c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.7, 0.58, 0.46]) {
      let b = await enc('image/webp', q);
      if (!b || b.type !== 'image/webp') {
        g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
        b = await enc('image/jpeg', q + 0.1);
      }
      if (b && (!best || b.size < best.size)) best = b;
      if (b && b.size <= batas) return b;
    }
  }
  if (!best || best.size > batas * 2) throw new Error('Gambar masih terlalu besar setelah dikompres. Potong dulu gambarnya.');
  return best;
}

const keDataUrl = (b: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result));
  r.onerror = () => no(new Error('Gambar gagal dibaca.'));
  r.readAsDataURL(b);
});

export const modePro = () => !!(window as Window & { EDU_RUANG?: boolean }).EDU_RUANG;

export async function unggahLogo(file: File): Promise<string> {
  if (!file || !/^image\/(png|jpe?g|webp|gif)$/.test(file.type || '')) throw new Error('Pilih berkas gambar JPG, PNG, atau WebP.');
  if (file.size > 15 * 1048576) throw new Error('Gambar maksimal 15 MB sebelum dikompres.');
  if (!modePro()) return keDataUrl(await kompres(file, [256, 192, 128], 20 * 1024));
  const b = await kompres(file, [512, 384, 256], 40 * 1024);
  const { data } = await getSupabase().auth.getSession();
  const nm = (file.name || 'logo').replace(/\.[a-z0-9]+$/i, '').slice(0, 80) + (b.type === 'image/webp' ? '.webp' : '.jpg');
  const r = await fetch('/api/edu/files', { method: 'POST', headers: { 'Content-Type': b.type, 'X-Name': encodeURIComponent(nm), Authorization: 'Bearer ' + (data.session?.access_token || '') }, body: b });
  const d = await r.json().catch(() => null) as { url?: string; detail?: string } | null;
  if (!r.ok || !d?.url) throw new Error(d?.detail || 'Unggah logo gagal. Coba lagi.');
  return location.origin + d.url;
}
