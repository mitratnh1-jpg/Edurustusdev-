import { type Env, originOf } from './util';
// Halaman publik di-cache (Cache API per lokasi + s-maxage). Setelah admin menyimpan, URL terkait dibuang dari cache lokal;
// bila CF_ZONE_ID + CF_API_TOKEN (secret) diisi, URL yang sama juga dibuang di seluruh jaringan Cloudflare.
export const PUBLIC_ROOTS = ['/', '/apps/', '/learn/', '/articles/', '/guides/', '/teacher-tools/', '/digital-learning/', '/ai-for-educators/', '/development/', '/sitemap.xml', '/feed.xml'];
export function purge(env: Env, ctx: ExecutionContext, req: Request, extra: string[] = []): void {
  buang(env, ctx, req, [...PUBLIC_ROOTS, ...extra]);
}
export function buang(env: Env, ctx: ExecutionContext, req: Request, jalur: string[]): void {
  const base = originOf(env, req), urls = [...new Set(jalur)].map(p => base + p).slice(0, 30);
  ctx.waitUntil((async () => {
    const c = caches.default;
    await Promise.all(urls.map(u => c.delete(new Request(u)).catch(() => false)));
    if (env.CF_ZONE_ID && env.CF_API_TOKEN) {
      await fetch(`https://api.cloudflare.com/client/v4/zones/${env.CF_ZONE_ID}/purge_cache`, {
        method: 'POST', headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ files: urls }),
      }).catch(() => undefined);
    }
  })());
}
