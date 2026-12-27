import { esc } from './util';
import type { Env } from './util';
import { normClient } from './ads';

export type Settings = Record<string, string>;
export type Crumb = { name: string; path: string };
export type Page = {
  title: string; desc: string; path: string; body: string; ld?: object[]; image?: string | null; ogType?: string;
  noindex?: boolean; scripts?: string[]; imageAlt?: string; published?: string; modified?: string; active?: 'home' | 'apps' | 'learn' | 'articles' | 'about'; prev?: string; next?: string; status?: number;
  video?: boolean;
  adsJs?: boolean; adsGated?: boolean; // halaman memuat slot iklan berskrip (butuh ads.js + CSP iklan) / ada slot yang menunggu persetujuan
};
export const SITE = 'Rutusdev Edu';
const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
export const crumbsLd = (origin: string, cs: Crumb[]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: cs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: origin + c.path })) });
export const crumbsHtml = (cs: Crumb[]) => `<nav class="crumbs" aria-label="Jejak halaman"><ol>${cs.map((c, i) => `<li>${i < cs.length - 1 ? `<a href="${esc(c.path)}">${esc(c.name)}</a>` : `<span aria-current="page">${esc(c.name)}</span>`}</li>`).join('')}</ol></nav>`;
const LOGO = (dark = false) => `<img class="logo" src="/logo-rutusdev-edu${dark ? '-dark' : ''}.png" width="641" height="104" alt="Rutusdev Edu" decoding="async"${dark ? ' loading="lazy"' : ' fetchpriority="high"'}>`;

export const SOC_ICON: Record<string, string> = { YouTube: '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.200 0-7.800.4A2.500 2.500 0 0 0 2.400 7.200C2 8.800 2 12 2 12s0 3.200.4 4.800a2.500 2.500 0 0 0 1.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.500 2.500 0 0 0 1.800-1.800c.4-1.600.4-4.800.4-4.800s0-3.200-.4-4.800ZM10 15V9l5.200 3Z"/>', GitHub: '<path d="M12 2a10 10 0 0 0-3.200 19.500c.5.100.7-.2.7-.5v-1.800c-2.800.6-3.400-1.200-3.400-1.200-.5-1.200-1.100-1.500-1.100-1.500-.9-.6.100-.6.100-.6 1 .1 1.500 1 1.500 1 .9 1.500 2.300 1.100 2.900.8.1-.7.4-1.100.6-1.400-2.200-.3-4.600-1.100-4.600-5 0-1.100.4-2 1-2.700-.1-.3-.4-1.300.1-2.700 0 0 .8-.3 2.800 1a9.600 9.600 0 0 1 5 0c1.900-1.300 2.800-1 2.800-1 .5 1.400.2 2.400.1 2.700.6.7 1 1.600 1 2.700 0 3.900-2.400 4.700-4.600 5 .4.300.7.900.7 1.800v2.700c0 .3.200.6.700.5A10 10 0 0 0 12 2Z"/>', X: '<path d="M17.800 3h3l-6.500 7.500L22 21h-6l-4.700-6.100L5.900 21h-3l7-8L2 3h6.100l4.200 5.600ZM16.800 19.200h1.700L7.300 4.700H5.500Z"/>' };

// ---------- Kanal kontak (dipakai footer DAN halaman Kontak agar selalu sama) ----------
export type Channel = { k: 'whatsapp' | 'telegram' | 'instagram' | 'email'; label: string; value: string; href: string; ext: boolean };
const handle = (v: string) => v.trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^@/, '').replace(/[^A-Za-z0-9_.]/g, '').slice(0, 40);
const waDigits = (v: string) => { const d = v.replace(/\D/g, ''); return d.startsWith('0') ? '62' + d.slice(1) : d; };
export function channels(S: Settings): Channel[] {
  const out: Channel[] = [], wa = (S.contact_whatsapp || '').trim(), tg = handle(S.contact_telegram || ''), ig = handle(S.contact_instagram || ''), em = (S.contact_email || '').trim();
  if (waDigits(wa).length >= 8) out.push({ k: 'whatsapp', label: 'WhatsApp', value: wa, href: `https://wa.me/${waDigits(wa)}`, ext: true });
  if (tg) out.push({ k: 'telegram', label: 'Telegram', value: '@' + tg, href: `https://t.me/${tg}`, ext: true });
  if (ig) out.push({ k: 'instagram', label: 'Instagram', value: '@' + ig, href: `https://www.instagram.com/${ig}/`, ext: true });
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) out.push({ k: 'email', label: 'Email', value: em, href: `mailto:${em}`, ext: false });
  return out;
}
const CH_ICON: Record<Channel['k'], string> = {
  whatsapp: '<path d="M3 21l1.65-4.9A9 9 0 1 1 8 19.4L3 21Z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2L9 8.5Z"/>',
  telegram: '<path d="M21 4 3 11l5.5 2L19 6l-8.5 8.5V19l3-3 4.5 3L21 4Z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
};
export const chIcon = (k: Channel['k']) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${CH_ICON[k]}</svg>`;
export const chLink = (c: Channel) => `href="${esc(c.href)}"${c.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}`;
export const orgLd = (origin: string, S: Settings) => {
  const ch = channels(S), email = ch.find(c => c.k === 'email')?.value, wa = ch.find(c => c.k === 'whatsapp')?.value;
  const same = [...ch.filter(c => c.k === 'telegram' || c.k === 'instagram').map(c => c.href), ...['social_youtube', 'social_github', 'social_x'].map(k => S[k]).filter(Boolean)];
  return { '@context': 'https://schema.org', '@type': 'Organization', name: SITE, url: origin, logo: origin + '/icon-512.png', ...(email ? { email } : {}), ...(same.length ? { sameAs: same } : {}),
    ...(email || wa ? { contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', availableLanguage: 'id', ...(email ? { email } : {}), ...(wa ? { telephone: '+' + waDigits(wa) } : {}) }] } : {}) };
};

export const BOT_ICON = '<svg viewBox="0 0 48 48" width="26" height="26" aria-hidden="true" focusable="false"><path d="M18 10V5" stroke="#1D4ED8" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="4" r="3" fill="#FFC400"/><path d="M4 14a4 4 0 0 1 4-4h22a14 14 0 0 1 14 14v14a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6Z" fill="#1D4ED8"/><rect x="11" y="19" width="6" height="9" rx="3" fill="#fff"/><rect x="23" y="19" width="6" height="9" rx="3" fill="#fff"/><path d="M12 35h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="29" y="30" width="11" height="11" rx="2.5" fill="#FFC400"/></svg>';
const APP_LINK = /^\/(akun|privacy|terms|hapus-akun|lapor|contact)\//;
export const appBody = (html: string): string => html
  .replace(/<nav class="crumbs"[\s\S]*?<\/nav>/g, '')
  .replace(/<a href="(\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (m, href: string, text: string) => (APP_LINK.test(href) ? m : text));
export function layoutApp(p: Page): string {
  const link = (href: string, label: string) => `<a href="${href}"${p.path === href ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0369A1"><meta name="robots" content="noindex,nofollow"><meta name="format-detection" content="telephone=no">
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.desc)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/edu.css?v=11"><link rel="stylesheet" href="/footer.css?v=5">
</head><body class="app-doc">
<a class="skip" href="#main">Lewati ke konten</a>
<header class="hd"><div class="wrap hd-in"><a class="brand" href="/akun/" aria-label="${SITE}, ke halaman Akun">${LOGO()}</a><a class="btn btn-line hd-login" href="/akun/" aria-label="Kembali ke halaman Akun">Kembali</a></div></header>
<main id="main">${appBody(p.body)}</main>
<footer class="ft"><div class="wrap"><nav class="ft-app" aria-label="Kebijakan dan bantuan">${link('/privacy/', 'Kebijakan privasi')}${link('/terms/', 'Syarat penggunaan')}${link('/hapus-akun/', 'Hapus akun')}${link('/lapor/', 'Laporkan halaman')}${link('/contact/', 'Kontak')}</nav></div></footer>
${(p.scripts || []).map(x => `<script src="${esc(x)}" defer></script>`).join('')}
</body></html>`;
}
export function layout(env: Env, origin: string, S: Settings, p: Page): string {
  const waCh = channels(S).find(c => c.k === 'whatsapp'), bot = (cls: string, label: string) => `<button type="button" class="${cls}" data-bot data-wa="${esc(waCh ? waCh.href : 'https://wa.me/6283180270019')}" aria-haspopup="dialog" aria-label="Tanya Asisten Rutusdev Edu"><span class="bot-ico">${BOT_ICON}</span>${label}</button>`;
  const url = origin + p.path, nav = (k: string, href: string, label: string) => `<a href="${href}"${p.active === k ? ' aria-current="page"' : ''}>${label}</a>`;
  const social = [['social_youtube', 'YouTube'], ['social_github', 'GitHub'], ['social_x', 'X']].filter(([k]) => S[k]).map(([k, l]) => `<li><a href="${esc(S[k])}" rel="noopener noreferrer me" target="_blank" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">${SOC_ICON[l]}</svg></a></li>`).join('');
  const ch = channels(S);
  const meta = [
    `<title>${esc(p.title)}</title>`, `<meta name="description" content="${esc(p.desc)}">`,
    p.noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">',
    p.noindex ? '' : `<link rel="canonical" href="${esc(url)}">`,
    p.prev ? `<link rel="prev" href="${esc(origin + p.prev)}">` : '', p.next ? `<link rel="next" href="${esc(origin + p.next)}">` : '',
    `<meta property="og:site_name" content="${SITE}"><meta property="og:locale" content="id_ID"><meta property="og:type" content="${p.ogType || 'website'}">`,
    `<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(origin + (p.image || '/og-default.png'))}"><meta property="og:image:alt" content="${esc(p.imageAlt || p.title)}">${p.image ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}`,
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(p.desc)}"><meta name="twitter:image" content="${esc(origin + (p.image || '/og-default.png'))}"><meta name="twitter:image:alt" content="${esc(p.imageAlt || p.title)}">`,
    p.noindex ? '' : `<link rel="alternate" type="application/rss+xml" title="${SITE}" href="${esc(origin + '/feed.xml')}">`,
    p.noindex ? '' : `<link rel="alternate" hreflang="id" href="${esc(url)}"><link rel="alternate" hreflang="x-default" href="${esc(url)}">`,
    p.ogType === 'article' && p.published ? `<meta property="article:published_time" content="${esc(p.published)}">${p.modified ? `<meta property="article:modified_time" content="${esc(p.modified)}">` : ''}` : '',
  ].join('\n');
  const client = normClient(S.adsense_client), nn = p.adsJs ? ' nonce="%%NONCE%%"' : '';
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#5FB8F2"><meta name="author" content="${SITE}"><meta name="format-detection" content="telephone=no">${client ? `<meta name="google-adsense-account" content="${esc(client)}">` : ''}
${meta}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" media="print" data-async><noscript><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"></noscript><link rel="stylesheet" href="/edu.css?v=11"><link rel="stylesheet" href="/footer.css?v=5"><link rel="stylesheet" href="/motion.css?v=2">
${(p.ld || []).map(ld).join('\n')}
</head><body>
<a class="skip" href="#main">Lewati ke konten</a>
<header class="hd"><div class="wrap hd-in">
<a class="brand" href="/" aria-label="${SITE} — beranda">${LOGO()}</a>
<nav class="nav" aria-label="Navigasi utama">${nav('apps', '/apps/', 'Aplikasi')}${nav('learn', '/learn/', 'Pembelajaran')}${nav('articles', '/articles/', 'Wawasan')}${nav('about', '/about/', 'Tentang')}</nav>
<form class="srch" role="search" action="/search/" method="get"><label class="sr" for="q">Cari aplikasi, panduan, dan artikel</label><input id="q" name="q" type="search" placeholder="Cari…" maxlength="80" autocomplete="off"><button type="submit" aria-label="Cari"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></form>
${bot('hd-bot', '<span>Tanya</span>')}<a class="btn btn-sky hd-login" href="/akun/"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/></svg>Masuk</a>
</div></header>
<main id="main">${p.body}</main>
<footer class="ft"><div class="wrap">
<div class="ft-top">
<div class="ft-brand"><a class="brand" href="/" aria-label="${SITE} — beranda">${LOGO(true)}</a><p>${esc(S.footer_tagline || '')}</p></div>
<nav aria-label="Pilar"><b>Pilar</b><a href="/teacher-tools/">Teacher Tools</a><a href="/digital-learning/">Digital Learning</a><a href="/ai-for-educators/">AI for Educators</a><a href="/development/">Teacher Development</a></nav>
<nav aria-label="Jelajahi"><b>Jelajahi</b><a href="/apps/">Aplikasi</a><a href="/guides/">Panduan</a><a href="/articles/">Artikel</a><a href="/learn/">Pusat belajar</a></nav>
<nav aria-label="Lainnya"><b>Lainnya</b><a href="/akun/">Akun dan paket PRO</a><a href="/about/">Tentang</a><a href="/contact/">Kontak</a><a href="/privacy/">Privasi</a><a href="/hapus-akun/">Hapus akun</a><a href="/donasi/">Donasi</a><a href="/terms/">Syarat penggunaan</a><a href="/editorial/">Kebijakan editorial</a>${p.adsGated ? '<button type="button" class="ft-linkbtn" data-ads-prefs>Preferensi iklan</button>' : ''}</nav>
</div>
${ch.length || social ? `<div class="ft-contact">${ch.some(c => c.k !== 'email') || social ? `<ul class="ft-ic" aria-label="Media sosial dan chat">${ch.filter(c => c.k !== 'email').map(c => `<li><a ${chLink(c)} aria-label="${c.label}: ${esc(c.value)}" title="${c.label}">${chIcon(c.k)}</a></li>`).join('')}${social}</ul>` : ''}${ch.some(c => c.k === 'email') && (ch.some(c => c.k !== 'email') || social) ? '<span class="ft-rule" aria-hidden="true"></span>' : ''}${ch.filter(c => c.k === 'email').map(c => `<a class="ft-mail" ${chLink(c)}>${chIcon(c.k)}<span><small>Email</small><b>${esc(c.value)}</b></span></a>`).join('')}</div>` : ''}
<div class="ft-bar"><span>© ${new Date().getUTCFullYear()} Rutusdev Edu</span><span>Aplikasi dan solusi digital untuk guru Indonesia</span></div>
</div><div class="ft-mark" aria-hidden="true">rutusdev</div></footer>
<nav class="pill" aria-label="Navigasi cepat">${nav('home', '/', 'Beranda')}${nav('learn', '/learn/', 'Belajar')}<a class="pill-cta" href="/apps/"${p.active === 'apps' ? ' aria-current="page"' : ''}>Coba gratis <span aria-hidden="true">→</span></a>${nav('articles', '/articles/', 'Artikel')}${bot('pill-bot', '<span class="pill-bot-t">Tanya</span>')}</nav>
<script src="/visit.js" defer${nn}></script><script src="/edu.js?v=4" defer${nn}></script>${(p.scripts || []).map(x => `<script src="${esc(x)}" defer${nn}></script>`).join('')}${p.adsJs ? `<script src="/ads.js?v=1" defer${nn}></script>` : ''}${env.CF_BEACON_TOKEN ? `<script defer${nn} src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(env.CF_BEACON_TOKEN)}"}'></script>` : ''}
</body></html>`;
}
