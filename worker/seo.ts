import { type Env, type Row, esc, originOf, nowIso } from './util';
import { adsTxt } from './ads';
import { pustakaSitemap } from './library';

export const robots = (env: Env, req: Request) => new Response(
  `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /search/\n\n# Perayap AdSense harus dapat membaca halaman publik agar iklan relevan dan situs bisa ditinjau.\nUser-agent: Mediapartners-Google\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${originOf(env, req)}/sitemap.xml\n`,
  { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });

// Sitemap dari D1: hanya URL kanonis, berstatus published, tanggalnya sudah berlaku. Tanpa admin/API/pencarian/pratinjau.
const semua = async (db: D1Database, sql: string, ...isi: string[]): Promise<Row[]> => (await db.prepare(sql).bind(...isi).all<Row>()).results || [];

export async function sitemap(env: Env, req: Request): Promise<Response> {
  const o = originOf(env, req), now = nowIso();
  const q = (sql: string) => semua(env.DB, sql, now);
  const W = "status = 'published' AND published_at IS NOT NULL AND published_at <= ?";
  const [apps, guides, articles, pillars, cats] = await Promise.all([
    q(`SELECT slug, updated_at, launch_url, availability FROM applications WHERE ${W}`), q(`SELECT slug, updated_at FROM guides WHERE ${W}`), q(`SELECT slug, updated_at FROM articles WHERE ${W}`),
    semua(env.DB, 'SELECT slug FROM application_categories'),
    // kategori hanya bila punya pengantar atau minimal satu konten terbit (hindari arsip tipis)
    q(`SELECT c.slug FROM categories c WHERE c.intro_md IS NOT NULL AND c.intro_md <> '' OR EXISTS (SELECT 1 FROM articles a WHERE a.category_id = c.id AND a.status = 'published' AND a.published_at <= ?1) OR EXISTS (SELECT 1 FROM guides g WHERE g.category_id = c.id AND g.status = 'published' AND g.published_at <= ?1)`)]);
  const lib = await pustakaSitemap(env);
  const urls: [string, string?][] = [['/'], ['/apps/'], ['/learn/'], ['/articles/'], ['/guides/'], ['/about/'], ['/contact/'], ['/privacy/'], ['/hapus-akun/'], ['/donasi/'], ['/terms/'], ['/editorial/'],
    ...pillars.map(p => [`/${p.slug}/`] as [string]), ...cats.map(c => [`/category/${c.slug}/`] as [string]),
    ...apps.map(r => [`/apps/${r.slug}/`, r.updated_at] as [string, string]),
    // halaman alat (indexable, same-origin) ikut masuk sitemap
    ...apps.filter(r => r.availability === 'available' && /^\/tools\/[a-z0-9-]+\/$/.test(String(r.launch_url || ''))).map(r => [r.launch_url, r.updated_at] as [string, string]), ...guides.map(r => [`/guides/${r.slug}/`, r.updated_at] as [string, string]), ...articles.map(r => [`/articles/${r.slug}/`, r.updated_at] as [string, string])];
  urls.push(...lib);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([p, m]) => `<url><loc>${esc(o + p)}</loc>${m ? `<lastmod>${esc(m.slice(0, 10))}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=600' } });
}

// /ads.txt dari Pengaturan (baris Google otomatis dari ID penerbit AdSense + baris tambahan). 404 bila belum ada penjual resmi.
export async function adsTxtRoute(env: Env, req: Request): Promise<Response> {
  const r = await env.DB.prepare("SELECT key, value_json FROM site_settings WHERE key IN ('adsense_client','ads_txt_extra')").all<Row>(), S: Record<string, string> = {};
  for (const x of r.results || []) { try { S[x.key] = String(JSON.parse(x.value_json) ?? ''); } catch { /* abaikan */ } }
  const t = adsTxt(S, new URL(originOf(env, req)).host);
  return t ? new Response(t, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=900' } }) : new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
