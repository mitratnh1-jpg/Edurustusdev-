import { esc } from './util';
import type { Env } from './util';

export type Settings = Record<string, string>;
export type Crumb = { name: string; path: string };
export type Page = {
  title: string; desc: string; path: string; body: string; ld?: object[]; image?: string | null; ogType?: string;
  noindex?: boolean; active?: 'home' | 'apps' | 'learn' | 'articles' | 'about'; prev?: string; next?: string; status?: number;
};
export const SITE = 'Rutusdev Edu';
const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
export const crumbsLd = (origin: string, cs: Crumb[]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: cs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: origin + c.path })) });
export const crumbsHtml = (cs: Crumb[]) => `<nav class="crumbs" aria-label="Jejak halaman"><ol>${cs.map((c, i) => `<li>${i < cs.length - 1 ? `<a href="${esc(c.path)}">${esc(c.name)}</a>` : `<span aria-current="page">${esc(c.name)}</span>`}</li>`).join('')}</ol></nav>`;
const LOGO = (dark = false) => `<img class="logo" src="/logo-rutusdev-edu${dark ? '-dark' : ''}.png" width="641" height="104" alt="Rutusdev Edu">`;

export function layout(env: Env, origin: string, S: Settings, p: Page): string {
  const url = origin + p.path, nav = (k: string, href: string, label: string) => `<a href="${href}"${p.active === k ? ' aria-current="page"' : ''}>${label}</a>`;
  const social = [['social_youtube', 'YouTube'], ['social_github', 'GitHub'], ['social_x', 'X']].filter(([k]) => S[k]).map(([k, l]) => `<a href="${esc(S[k])}" rel="noopener noreferrer me" target="_blank">${l}</a>`).join('');
  const meta = [
    `<title>${esc(p.title)}</title>`, `<meta name="description" content="${esc(p.desc)}">`,
    p.noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">',
    p.noindex ? '' : `<link rel="canonical" href="${esc(url)}">`,
    p.prev ? `<link rel="prev" href="${esc(origin + p.prev)}">` : '', p.next ? `<link rel="next" href="${esc(origin + p.next)}">` : '',
    `<meta property="og:site_name" content="${SITE}"><meta property="og:locale" content="id_ID"><meta property="og:type" content="${p.ogType || 'website'}">`,
    `<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(origin + (p.image || '/og-default.png'))}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(origin + (p.image || '/og-default.png'))}">`,
  ].join('\n');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0A1F5C">
${meta}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/edu.css">
${(p.ld || []).map(ld).join('\n')}
</head><body>
<a class="skip" href="#main">Lewati ke konten</a>
<header class="hd"><div class="wrap hd-in">
<a class="brand" href="/" aria-label="${SITE} — beranda">${LOGO()}</a>
<nav class="nav" aria-label="Navigasi utama">${nav('apps', '/apps/', 'Aplikasi')}${nav('learn', '/learn/', 'Pembelajaran')}${nav('articles', '/articles/', 'Wawasan')}${nav('about', '/about/', 'Tentang')}</nav>
<form class="srch" role="search" action="/search/" method="get"><label class="sr" for="q">Cari aplikasi, panduan, dan artikel</label><input id="q" name="q" type="search" placeholder="Cari…" maxlength="80" autocomplete="off"><button type="submit" aria-label="Cari"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></form>
<a class="btn btn-sky" href="/apps/">Jelajahi tools <span aria-hidden="true">→</span></a>
</div></header>
<main id="main">${p.body}</main>
<footer class="ft"><div class="wrap ft-in">
<div><a class="brand" href="/" aria-label="${SITE} — beranda">${LOGO(true)}</a><p class="muted">${esc(S.footer_tagline || '')}</p></div>
<nav aria-label="Pilar"><b>Pilar</b><a href="/teacher-tools/">Teacher Tools</a><a href="/digital-learning/">Digital Learning</a><a href="/ai-for-educators/">AI for Educators</a><a href="/development/">Teacher Development</a></nav>
<nav aria-label="Jelajahi"><b>Jelajahi</b><a href="/apps/">Aplikasi</a><a href="/guides/">Panduan</a><a href="/articles/">Artikel</a><a href="/learn/">Pusat belajar</a></nav>
<nav aria-label="Lainnya"><b>Lainnya</b><a href="/about/">Tentang</a><a href="/contact/">Kontak</a><a href="/privacy/">Privasi</a>${social}</nav>
</div><div class="wrap fine">© ${new Date().getUTCFullYear()} Rutusdev Edu. Semua hak dilindungi.</div></footer>
<nav class="pill" aria-label="Navigasi cepat">${nav('home', '/', 'Beranda')}${nav('learn', '/learn/', 'Belajar')}<a class="pill-cta" href="/apps/"${p.active === 'apps' ? ' aria-current="page"' : ''}>Coba gratis <span aria-hidden="true">→</span></a>${nav('articles', '/articles/', 'Artikel')}${nav('about', '/about/', 'Tentang')}</nav>
<script src="/edu.js" defer></script>${env.CF_BEACON_TOKEN ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(env.CF_BEACON_TOKEN)}"}'></script>` : ''}
</body></html>`;
}
