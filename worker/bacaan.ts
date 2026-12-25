import { type Row, esc, fmtDate } from './util';
import { type MdHeading, type MdResult } from '../shared/md';
import { chIcon, SOC_ICON } from './layout';

const garis = (isi: string) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${isi}</svg>`;
const IKON = {
  salin: garis('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1"/>'),
  bagikan: garis('<circle cx="18" cy="5" r="2.500"/><circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="m8.200 10.800 7.600-4.500M8.200 13.200l7.600 4.500"/>'),
  facebook: garis('<path d="M14 21v-8h3l.5-3H14V8c0-1 .5-1.500 1.600-1.500h1.900V4H15c-2.800 0-4 1.500-4 3.800V10H8v3h3v8"/>'),
  x: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">${SOC_ICON.X}</svg>`,
};

export const tombolBagikan = (judul: string, alamat: string, label: string): string => {
  const j = encodeURIComponent(judul), u = encodeURIComponent(alamat);
  const tautan = (href: string, nama: string, ikon: string, teks = false) => `<a class="bg-b${teks ? '' : ' bg-i'}" href="${esc(href)}" target="_blank" rel="noopener noreferrer"${teks ? '' : ` title="${nama}"`} aria-label="Bagikan ke ${nama} (tab baru)">${ikon}${teks ? nama : ''}</a>`;
  return `<div class="bagikan" role="group" aria-label="${label}" data-bagikan data-judul="${esc(judul)}" data-alamat="${esc(alamat)}"><button type="button" class="bg-b bg-u" data-salin hidden>${IKON.salin}<span>Salin tautan</span></button><button type="button" class="bg-b" data-menu hidden>${IKON.bagikan}Bagikan</button>${tautan(`https://wa.me/?text=${j}%0A${u}`, 'WhatsApp', chIcon('whatsapp'), true)}${tautan(`https://www.facebook.com/sharer/sharer.php?u=${u}`, 'Facebook', IKON.facebook)}${tautan(`https://t.me/share/url?url=${u}&text=${j}`, 'Telegram', chIcon('telegram'))}${tautan(`https://twitter.com/intent/tweet?text=${j}&url=${u}`, 'X', IKON.x)}<span class="bg-s" role="status"></span></div>`;
};

export const naikkanJudul = (md: MdResult): MdResult => {
  if (!md.headings.length || md.headings.some(h => h.level === 2)) return md;
  const beda = Math.min(...md.headings.map(h => h.level)) - 2, naik = (h: string) => h.replace(/<(\/?)h([34])(?=[ >])/g, (_m, t: string, n: string) => `<${t}h${Number(n) - beda}`);
  return { ...md, html: naik(md.html), blocks: md.blocks.map(naik), headings: md.headings.map(h => ({ ...h, level: (h.level - beda) as MdHeading['level'] })) };
};

export const daftarIsi = (semua: MdHeading[]): MdHeading[] => {
  const dua = semua.filter(h => h.level === 2);
  if (dua.length > 2) return dua;
  const sampaiTiga = semua.filter(h => h.level < 4);
  return sampaiTiga.length > 2 ? sampaiTiga : [];
};

export const kartuBacaan = (base: string, a: Row): string => `<li class="kb${a.cover_key ? '' : ' kb-polos'}">${a.cover_key ? `<img src="/${esc(a.cover_key)}" alt=""${a.cw && a.ch ? ` width="${a.cw}" height="${a.ch}"` : ''} loading="lazy" decoding="async">` : ''}<div><h3><a href="${base}/${esc(a.slug)}/">${esc(a.title)}</a></h3><small>${fmtDate(a.published_at)}</small></div></li>`;

export const bentukSampul = (it: Row): 'polos' | 'lebar' | 'tegak' => !it.cover_key ? 'polos' : it.cw && it.ch && it.cw > it.ch * 1.1 ? 'lebar' : 'tegak';
