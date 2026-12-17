import { type Env, json } from './util';

export const APP_HOST = 'app.edu.rutusdev.com';
export const isAppHost = (url: URL) => url.hostname === APP_HOST;
export const okOrigin = (env: Env, req: Request, origin: string | null) => {
  const u = new URL(req.url), base = (env.ALLOWED_ORIGIN || u.origin).replace(/\/$/, '');
  return origin === base || (isAppHost(u) && origin === 'https://' + APP_HOST);
};

const NOINDEX = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const BLOCK = [/^\/admin(\/|$)/, /^\/api\/admin(\/|$)/, /^\/donasi(\/|$)/, /^\/api\/edu\/plans\/?$/];
const PASS = [/^\/api\//, /^\/s\//, /^\/media\//, /^\/favicon\.ico$/, /^\/\.well-known\//, /^\/security\.txt$/];

export function appGuard(env: Env, url: URL): Response | null {
  const p = url.pathname;
  if (BLOCK.some(r => r.test(p))) return p.startsWith('/api/') ? json({ error: 'app', detail: 'Tidak tersedia di aplikasi.' }, 403, NOINDEX) : new Response('Tidak tersedia di aplikasi.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...NOINDEX } });
  if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  if (p === '/sitemap.xml' || p === '/feed.xml' || p === '/ads.txt') return new Response('Not found', { status: 404, headers: NOINDEX });
  if (p === '/') return new Response(null, { status: 302, headers: { Location: '/akun/', ...NOINDEX } });
  if (PASS.some(r => r.test(p))) return null;
  const web = (env.ALLOWED_ORIGIN || 'https://edu.rutusdev.com').replace(/\/$/, '');
  return new Response(null, { status: 301, headers: { Location: web + p + url.search, 'Cache-Control': 'public, max-age=3600' } });
}
