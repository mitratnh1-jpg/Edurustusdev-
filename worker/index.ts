// Rutusdev Edu — satu Worker: routing, SSR publik, API admin, media R2, SEO. Pola mengikuti Rutusmaps (Access JWT di Worker, D1, R2).
import { type Env, json, originOf, clientIp, nowIso, PAGE_RE, readText } from './util';
import { authenticate, handleAdmin } from './admin';
import { renderPublic, bump } from './public';
import { serveMedia } from './media';
import { robots, sitemap, adsTxtRoute } from './seo';
import { feed } from './feed';
import { secure } from './security';
import { handleContact } from './contact';
import { handleBot } from './bot';
import { handleVisit } from './traffic';
import { EVENT_NAMES } from '../shared/entities';
import { handleEdu, serveEduFile, eduCleanup, servePage, LayananSibuk } from './edu';
import { handlePlay } from './play';
import { AKUN_HTML, akunPage, appGuard, isAppHost, okOrigin } from './app-host';
import { handlePulse } from './sadira-pulse';
import { handleNotifyHook, notifSweep } from './notif';
import { handleGame, gameCleanup } from './game';
import { handleLiveWs } from './live';
import { bersihKeamanan, catatTolakan } from './keamanan';
import { handleEkspedisi } from './ekspedisi';

export { NotifHub } from './notif';
export { LiveRoom } from './live';
export { EkspedisiRoom } from './ekspedisi';

// Negara EEA + Inggris + Swiss (cakupan kebijakan persetujuan pengguna UE milik Google).
const EEA = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' '));
async function route(req: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  const p = url.pathname, m = req.method;
  if (isAppHost(url)) { const g = appGuard(env, url); if (g) return g; }

  if (p.startsWith('/api/admin')) { // fail-closed: tanpa JWT valid + otorisasi peran → 401
    const user = await authenticate(req, env);
    if (!user) return json({ error: 'unauthorized' }, 401);
    try { return await handleAdmin(req, env, ctx, user, p); } catch (e) { console.error('admin error', e instanceof Error ? e.message : e); return json({ error: 'server' }, 500); }
  }
  if (p.startsWith('/api/edu/play/')) {
    try { return await handlePlay(req, env, p); } catch (e) { if (e instanceof LayananSibuk) return e.jawab(); console.error('play error', e instanceof Error ? e.message : 'x'); return json({ error: 'server', detail: 'Terjadi kesalahan server. Coba lagi.' }, 500); }
  }
  if (p.startsWith('/api/live/') && m === 'GET') {
    try { return await handleLiveWs(req, env, p.slice(10).replace(/\/$/, '').toUpperCase()); } catch (e) { console.error('live error', e instanceof Error ? e.message : 'x'); return json({ error: 'server' }, 500); }
  }
  if (p.startsWith('/api/ekspedisi/') && m === 'GET') {
    try { return await handleEkspedisi(req, env, p.slice(15).replace(/\/$/, '').toUpperCase()); } catch (e) { console.error('ekspedisi error', e instanceof Error ? e.message : 'x'); return json({ error: 'server' }, 500); }
  }
  if (p === '/api/edu/notify') {
    try { return await handleNotifyHook(req, env, ctx); } catch (e) { console.error('notify error', e instanceof Error ? e.message : 'x'); return json({ error: 'server' }, 500); }
  }
  if (p.startsWith('/api/edu/')) {
    try { return await handleEdu(req, env, ctx, p); } catch (e) { if (e instanceof LayananSibuk) return e.jawab(); console.error('edu error', e instanceof Error ? e.message : e); return json({ error: 'server', detail: 'Terjadi kesalahan server. Coba lagi.' }, 500); }
  }
  if (p.startsWith('/api/game/')) {
    try { return await handleGame(req, env, p); } catch (e) { if (e instanceof LayananSibuk) return e.jawab(); console.error('game error', e instanceof Error ? e.message : 'x'); return json({ error: 'server', detail: 'Terjadi kesalahan server. Coba lagi.' }, 500); }
  }
  if (p === '/api/sadira/pulse') return handlePulse(req, env, ctx, url);
  if (p === '/api/health') return json({ ok: true, time: nowIso() });
  if (isAppHost(url) && (p === '/api/public/visit' || p === '/api/public/event') && m === 'POST') return new Response(null, { status: 204 });
  if (p === '/api/public/event' && m === 'POST') { // analitik agregat tanpa PII; hanya nama peristiwa dari allowlist
    if (!okOrigin(env, req, req.headers.get('Origin'))) return json({ error: 'origin' }, 403);
    if (env.RATE_LIMITER_EVENT && !(await env.RATE_LIMITER_EVENT.limit({ key: clientIp(req) })).success) return json({ error: 'rate' }, 429);
    const t = await readText(req, 900); if (t === null || t.length > 300) return json({ error: 'size' }, 413);
    let d: any; try { d = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
    const name = String(d?.name || ''), ref = String(d?.ref || '');
    if (!(EVENT_NAMES as readonly string[]).includes(name) || !/^[a-z0-9-]{0,80}$/.test(ref)) return json({ error: 'invalid' }, 400);
    ctx.waitUntil(bump(env, name, ref)); return new Response(null, { status: 204 });
  }
  if (p === '/api/public/visit' && m === 'POST') return handleVisit(req, env, ctx);
  if (p === '/api/public/region' && m === 'GET') { // hanya menentukan jalur persetujuan iklan; negara tidak disimpan. Tidak diketahui → false (gerbang situs, lebih ketat)
    const c = String((req as Request & { cf?: { country?: string } }).cf?.country || '').toUpperCase();
    return json({ eea: EEA.has(c) }, 200, { 'Cache-Control': 'private, no-store' });
  }
  if (p === '/api/public/contact') return handleContact(req, env, ctx);
  if (p === '/api/public/bot') { try { return await handleBot(req, env, ctx); } catch (e) { console.error('bot error', e instanceof Error ? e.message : e); return json({ error: 'server', detail: 'Asisten sedang bermasalah. Hubungi admin lewat WhatsApp.' }, 500); } }
  if (p.startsWith('/api/')) return json({ error: 'notfound' }, 404);

  if (p.startsWith('/s/') && (m === 'GET' || m === 'HEAD')) return servePage(req, env, ctx, p.slice(3).replace(/\/$/, ''));
  if (p.startsWith('/media/edu/') && (m === 'GET' || m === 'HEAD')) return serveEduFile(env, p.slice(11), m === 'HEAD', req, ctx);
  if (p.startsWith('/media/') && (m === 'GET' || m === 'HEAD')) return serveMedia(req, env, ctx, async () => (await authenticate(req, env))?.role === 'admin');
  if (p === '/favicon.ico') return Response.redirect(originOf(env, req) + '/icon-192.png', 301); // crawler & peramban lama selalu meminta jalur ini
  if (p === '/robots.txt') return robots(env, req);
  if (p === '/sitemap.xml') {
    try { return await sitemap(env, req); } catch (e) { console.error('sitemap error', e instanceof Error ? e.message : 'x'); return new Response('Peta situs sedang tidak tersedia. Coba lagi sebentar.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '300', 'Cache-Control': 'no-store' } }); }
  }
  if (p === '/feed.xml') return feed(env, req);
  if (p === '/ads.txt') return adsTxtRoute(env, req);
  if (p === '/.well-known/security.txt' || p === '/security.txt') return securityTxt(env, req);

  if (p === '/admin' ) return Response.redirect(originOf(env, req) + '/admin/', 301);
  if (p.startsWith('/admin/')) { // pertahanan berlapis: Access di edge, JWT diverifikasi lagi di sini sebelum aset admin dikirim
    if (!(await authenticate(req, env))) return new Response('Unauthorized', { status: 401, headers: { 'Cache-Control': 'no-store' } });
    return env.ASSETS.fetch(req);
  }
  if (m !== 'GET' && m !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });

  if (/\.(css|js|mjs|json|map|wasm|woff2?|png|jpe?g|webp|svg|mp3|glb)$/i.test(p)) return new Response('Tidak ditemukan', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

  // Halaman publik: cache edge untuk HTML yang bisa diindeks (kecuali pencarian). Kunci = path + ?page=N yang valid;
  // parameter lain (utm_*, fbclid, dll.) tidak memengaruhi isi sehingga tidak boleh menembus cache ke D1.
  const pg = url.searchParams.get('page'), cacheable = !p.startsWith('/search') && (pg === null || PAGE_RE.test(pg));
  const key = new Request(url.origin + p + (pg !== null && cacheable ? '?page=' + pg : '')), cache = caches.default;
  if (cacheable) { const hit = await cache.match(key); if (hit) return hit; }
  const res = await renderPublic(req, env, ctx);
  if (cacheable && (res.status === 200 || res.status === 404)) ctx.waitUntil(cache.put(key, res.clone())); // 404 ikut di-cache singkat: bot yang menembak URL acak tidak membebani D1
  return res;
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    if (AKUN_HTML.test(url.pathname) && (req.method === 'GET' || req.method === 'HEAD')) return akunPage(req, env, url);
    try { const jawab = await route(req, env, ctx, url); catatTolakan(req, env, ctx, url.pathname, jawab.status); const r = await secure(jawab, env.CSP_REPORT_ONLY === '1', url.pathname); if (isAppHost(url) && !r.headers.has('X-Robots-Tag')) { const o = new Response(r.body, r); o.headers.set('X-Robots-Tag', 'noindex, nofollow'); return o; } return r; }
    catch (e) { console.error('fatal', e instanceof Error ? e.stack : e); return await secure(new Response('Terjadi kesalahan server.', { status: 500 }), false, url.pathname); }
  },
  // Cron: terbitkan konten "scheduled" yang waktunya tiba, lalu buang cache.
  async scheduled(_c: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const now = nowIso(); let changed = 0;
    for (const t of ['articles', 'guides', 'applications', 'learning_resources']) {
      const r = await env.DB.prepare(`UPDATE ${t} SET status = 'published', updated_at = ? WHERE status = 'scheduled' AND published_at IS NOT NULL AND published_at <= ?`).bind(now, now).run();
      changed += r.meta.changes || 0;
    }
    if (changed) {
      await env.DB.prepare('INSERT INTO activity_logs (id, actor_email, action, entity_type, entity_id, metadata_json, created_at) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(), 'system', 'publish-scheduled', 'cron', null, JSON.stringify({ changed }), now).run();
      const base = (env.ALLOWED_ORIGIN || '').replace(/\/$/, '');
      if (base) ctx.waitUntil(Promise.all(['/', '/apps/', '/learn/', '/articles/', '/guides/', '/sitemap.xml', '/feed.xml'].map(u => caches.default.delete(new Request(base + u)))));
    }
    // retensi pesan kontak: 365 hari (data pribadi tidak disimpan selamanya)
    await env.DB.prepare('DELETE FROM contact_messages WHERE created_at < ?').bind(new Date(Date.now() - 365 * 864e5).toISOString()).run();
    // retensi analitik: 400 hari
    await env.DB.prepare('DELETE FROM visit_counts WHERE day < ?').bind(new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10)).run().catch(() => undefined);
    ctx.waitUntil(notifSweep(env).catch(e => console.error('notif sweep', e instanceof Error ? e.message : 'x')));
    const t = new Date();
    if (t.getUTCHours() === 19 && t.getUTCMinutes() < 10) {
      ctx.waitUntil(eduCleanup(env).catch(e => console.error('edu cleanup', e instanceof Error ? e.message : e)));
      ctx.waitUntil(bersihKeamanan(env));
      ctx.waitUntil(gameCleanup(env).catch(e => console.error('game cleanup', e instanceof Error ? e.message : 'x')));
    }
    await env.DB.prepare('DELETE FROM event_counts WHERE day < ?').bind(new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10)).run();
  },
};

function securityTxt(env: Env, req: Request): Response {
  const o = originOf(env, req);
  const exp = new Date(Date.now() + 180 * 864e5); exp.setUTCHours(0, 0, 0, 0);
  const body = [
    'Contact: mailto:halo@rutusdev.com',
    `Contact: ${o}/contact/`,
    `Expires: ${exp.toISOString().replace('.000Z', 'Z')}`,
    `Canonical: ${o}/.well-known/security.txt`,
    `Policy: ${o}/privacy/`,
    'Preferred-Languages: id, en',
    '',
  ].join('\n');
  return new Response(req.method === 'HEAD' ? null : body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
}
