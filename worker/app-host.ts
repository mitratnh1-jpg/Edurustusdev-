import { type Env, json } from './util';

export const APP_HOST = 'app.edu.rutusdev.com';
export const isAppHost = (url: URL) => url.hostname === APP_HOST;
export const okOrigin = (env: Env, req: Request, origin: string | null) => {
  const u = new URL(req.url), base = (env.ALLOWED_ORIGIN || u.origin).replace(/\/$/, '');
  return origin === base || (isAppHost(u) && origin === 'https://' + APP_HOST);
};

const NOINDEX = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const BLOCK = [/^\/admin(\/|$)/, /^\/api\/admin(\/|$)/, /^\/donasi(\/|$)/, /^\/api\/edu\/plans\/?$/];
const PASS = [/^\/api\//, /^\/media\//, /^\/favicon\.ico$/, /^\/\.well-known\//, /^\/security\.txt$/];

const DOC = /^\/(privacy|terms|hapus-akun|lapor|contact)(\/?)$/;

export function appGuard(env: Env, url: URL): Response | null {
  const p = url.pathname;
  if (BLOCK.some(r => r.test(p))) return p.startsWith('/api/') ? json({ error: 'app', detail: 'Tidak tersedia di aplikasi.' }, 403, NOINDEX) : new Response('Tidak tersedia di aplikasi.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...NOINDEX } });
  if (p === '/robots.txt') return new Response('User-agent: *\nAllow: /.well-known/assetlinks.json\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  if (p === '/sitemap.xml' || p === '/feed.xml' || p === '/ads.txt') return new Response('Not found', { status: 404, headers: NOINDEX });
  if (p === '/') return new Response(null, { status: 302, headers: { Location: '/akun/', ...NOINDEX } });
  if (PASS.some(r => r.test(p))) return null;
  const doc = DOC.exec(p);
  if (doc) return doc[2] ? null : new Response(null, { status: 301, headers: { Location: p + '/' + url.search, ...NOINDEX } });
  const web = (env.ALLOWED_ORIGIN || 'https://edu.rutusdev.com').replace(/\/$/, '');
  return new Response(null, { status: 301, headers: { Location: web + p + url.search, 'Cache-Control': 'public, max-age=3600' } });
}

const DROP = { element(e: Element) { e.remove(); } };
export const AKUN_HTML = /^\/akun(\/|\/index\.html)?$/;
const HEAD_APP = '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#0369A1">';
export async function akunPage(req: Request, env: Env, url: URL): Promise<Response> {
  const r = await env.ASSETS.fetch(req);
  if (!isAppHost(url) || r.status !== 200 || !/text\/html/i.test(r.headers.get('Content-Type') || '')) return r;
  const t = new HTMLRewriter().on('head', { element(e) { e.append(HEAD_APP, { html: true }); } }).on('script[src^="/bot-fab.js"]', DROP).on('script[src^="/visit.js"]', DROP).on('script[src*="cloudflareinsights.com"]', DROP).transform(r);
  const o = new Response(t.body, t);
  o.headers.delete('Content-Length');
  o.headers.set('X-Robots-Tag', 'noindex, nofollow');
  const pp = o.headers.get('Permissions-Policy');
  if (pp) o.headers.set('Permissions-Policy', pp.replace(/payment=\(\)/, 'payment=(self)'));
  const csp = o.headers.get('Content-Security-Policy');
  if (csp) o.headers.set('Content-Security-Policy', csp.replace(/ https:\/\/(static\.)?cloudflareinsights\.com/g, ''));
  return o;
}
