// RSS 2.0: /feed.xml berisi artikel dan panduan terbaru (hanya published, tanggal terbit sudah berlaku). Tanpa data pribadi.
import { type Env, type Row, esc, originOf, nowIso } from './util';
import { SITE } from './layout';

const LIMIT = 30;
const W = "status = 'published' AND published_at IS NOT NULL AND published_at <= ?";
// karakter kendali tertentu tidak sah di XML 1.0
const xml = (v: unknown): string => esc(String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').trim());
const rfc822 = (iso: unknown): string => { const d = new Date(String(iso || '')); return isNaN(d.getTime()) ? '' : d.toUTCString(); };

export async function feed(env: Env, req: Request): Promise<Response> {
  const o = originOf(env, req), now = nowIso();
  const [a, g] = await Promise.all([
    env.DB.prepare(`SELECT title, slug, excerpt AS d, author_name, published_at, updated_at FROM articles WHERE ${W} ORDER BY published_at DESC LIMIT ${LIMIT}`).bind(now).all<Row>(),
    env.DB.prepare(`SELECT title, slug, summary AS d, NULL AS author_name, published_at, updated_at FROM guides WHERE ${W} ORDER BY published_at DESC LIMIT ${LIMIT}`).bind(now).all<Row>(),
  ]);
  const items: Row[] = [
    ...(a.results || []).map((r: Row) => ({ ...r, path: `/articles/${r.slug}/`, cat: 'Artikel' })),
    ...(g.results || []).map((r: Row) => ({ ...r, path: `/guides/${r.slug}/`, cat: 'Panduan' })),
  ].sort((x: Row, y: Row) => String(y.published_at).localeCompare(String(x.published_at))).slice(0, LIMIT);
  const built = rfc822(items.reduce((m, r) => (String(r.updated_at || r.published_at) > m ? String(r.updated_at || r.published_at) : m), '') || now);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${xml(SITE)}</title>
<link>${xml(o + '/')}</link>
<description>Artikel dan panduan untuk guru Indonesia dari ${xml(SITE)}.</description>
<language>id</language>
<lastBuildDate>${built}</lastBuildDate>
<atom:link href="${xml(o + '/feed.xml')}" rel="self" type="application/rss+xml"/>
${items.map(r => `<item>
<title>${xml(r.title)}</title>
<link>${xml(o + r.path)}</link>
<guid isPermaLink="true">${xml(o + r.path)}</guid>
<pubDate>${rfc822(r.published_at)}</pubDate>
<category>${r.cat}</category>${r.author_name ? `\n<dc:creator>${xml(r.author_name)}</dc:creator>` : ''}${r.d ? `\n<description>${xml(r.d)}</description>` : ''}
</item>`).join('\n')}
</channel>
</rss>`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=600', 'X-Content-Type-Options': 'nosniff' } });
}
