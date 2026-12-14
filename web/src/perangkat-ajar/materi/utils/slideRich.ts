/**
 * Teks kaya slide (huruf tebal/miring/garis bawah, poin, rata teks) dan media bertautan dengan bingkai.
 *
 * Aditif: `Slide.rich` (HTML yang sudah disaring) dan `Slide.media` bersifat opsional. Slide lama tidak berubah.
 * Penyaring bekerja berbasis string (tanpa DOM) sehingga aman dipakai di editor, pratinjau, dan ekspor HTML.
 */
import { gambarUrl, videoEmbed } from './mediaLink';

export type RataTeks = 'kiri' | 'tengah' | 'kanan';
export type BingkaiKode = 'polos' | 'membulat' | 'garis' | 'polaroid' | 'lingkaran' | 'layar';
export type RasioKode = 'auto' | '16:9' | '4:3' | '1:1' | '9:16';

export interface SlideMedia {
  id: string;
  jenis: 'gambar' | 'video';
  /** Tautan (Google Drive, YouTube, Vimeo, atau alamat https). */
  url: string;
  alt?: string;
  rata: RataTeks;
  bingkai: BingkaiKode;
  rasio: RasioKode;
  /** Tampil di atas atau di bawah teks. */
  posisi?: 'atas' | 'bawah';
}

export const BATAS_RICH = { html: 12000, media: 6 } as const;

export const BINGKAI: { kode: BingkaiKode; nama: string; ket: string }[] = [
  { kode: 'polos', nama: 'Polos', ket: 'Tanpa bingkai' },
  { kode: 'membulat', nama: 'Membulat', ket: 'Sudut melengkung lembut' },
  { kode: 'garis', nama: 'Garis tebal', ket: 'Garis dan bayangan tegas' },
  { kode: 'polaroid', nama: 'Polaroid', ket: 'Bingkai putih seperti foto cetak' },
  { kode: 'lingkaran', nama: 'Lingkaran', ket: 'Terpotong bulat (1:1)' },
  { kode: 'layar', nama: 'Layar', ket: 'Bezel gelap seperti layar perangkat' },
];
export const RASIO: { kode: RasioKode; nama: string }[] = [
  { kode: 'auto', nama: 'Otomatis' },
  { kode: '16:9', nama: '16:9 (lebar)' },
  { kode: '4:3', nama: '4:3' },
  { kode: '1:1', nama: '1:1 (kotak)' },
  { kode: '9:16', nama: '9:16 (tegak)' },
];

const KODE_BINGKAI = new Set<string>(BINGKAI.map((b) => b.kode));
const KODE_RASIO = new Set<string>(RASIO.map((r) => r.kode));
const KODE_RATA = new Set<string>(['kiri', 'tengah', 'kanan']);

// ---------------------------------------------------------------------------
// Penyaring HTML (daftar putih)
// ---------------------------------------------------------------------------

const ENTITAS: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const dekode = (t: string): string =>
  t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, k: string) => {
    if (k[0] === '#') {
      const n = k[1].toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return Number.isFinite(n) && n > 31 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    }
    return ENTITAS[k.toLowerCase()] ?? m;
  });
const esc = (v: unknown): string =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PETA_TAG: Record<string, string> = { b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u', ul: 'ul', ol: 'ol', li: 'li', p: 'p', div: 'p', br: 'br', h1: 'p', h2: 'p', h3: 'p' };
const BLOK = new Set(['p', 'ul', 'ol', 'li']);
const BUANG_ISI = /<(script|style|iframe|object|embed|template|noscript)\b[\s\S]*?<\/\1\s*>/gi;

const rataDari = (atribut: string): RataTeks | undefined => {
  const gaya = /text-align\s*:\s*(left|start|center|right|end|justify)/i.exec(atribut)?.[1]?.toLowerCase();
  const al = /\balign\s*=\s*["']?(left|center|right)/i.exec(atribut)?.[1]?.toLowerCase();
  const kelas = /\bclass\s*=\s*["'][^"']*\bra-(l|c|r)\b/i.exec(atribut)?.[1]?.toLowerCase();
  const v = gaya || al || (kelas === 'l' ? 'left' : kelas === 'c' ? 'center' : kelas === 'r' ? 'right' : '');
  if (v === 'center') return 'tengah';
  if (v === 'right' || v === 'end') return 'kanan';
  if (v === 'left' || v === 'start') return 'kiri';
  return undefined;
};
const KELAS_RATA: Record<RataTeks, string> = { kiri: 'ra-l', tengah: 'ra-c', kanan: 'ra-r' };

/** Menyaring HTML hasil editor menjadi himpunan tag aman: b, i, u, p, ul, ol, li, br (dan kelas rata teks). Atribut lain dibuang. */
export function saringRich(html: string | undefined): string {
  const sumber = String(html || '').replace(/<!--[\s\S]*?-->/g, '').replace(BUANG_ISI, '').slice(0, BATAS_RICH.html * 2);
  const out: string[] = [];
  const tumpuk: string[] = [];
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)|</g;
  let m: RegExpExecArray | null;
  const tutup = (tag: string) => {
    const i = tumpuk.lastIndexOf(tag);
    if (i < 0) return;
    while (tumpuk.length > i) out.push(`</${tumpuk.pop()}>`);
  };
  while ((m = re.exec(sumber))) {
    if (m[4] !== undefined) {
      const t = esc(dekode(m[4]));
      if (t) out.push(t);
      continue;
    }
    if (!m[2]) continue;
    const tag = PETA_TAG[m[2].toLowerCase()];
    if (!tag) continue;
    if (m[1]) {
      if (tag !== 'br') tutup(tag);
      continue;
    }
    if (tag === 'br') { out.push('<br>'); continue; }
    if (BLOK.has(tag)) {
      // Blok tidak boleh bersarang di dalam p; li hanya di dalam ul/ol.
      if (tag === 'li' && !(tumpuk.includes('ul') || tumpuk.includes('ol'))) { out.push('<ul>'); tumpuk.push('ul'); }
      if (tag === 'p' || tag === 'ul' || tag === 'ol') { while (tumpuk.includes('p')) tutup('p'); }
      if (tag === 'li') { while (tumpuk.includes('li')) tutup('li'); }
      const rata = rataDari(m[3] || '');
      out.push(`<${tag}${rata ? ` class="${KELAS_RATA[rata]}"` : ''}>`);
      tumpuk.push(tag);
      continue;
    }
    out.push(`<${tag}>`);
    tumpuk.push(tag);
  }
  while (tumpuk.length) out.push(`</${tumpuk.pop()}>`);
  let hasil = out.join('')
    .replace(/<(b|i|u)><\/\1>/g, '')
    .replace(/<p(?: class="ra-[lcr]")?><\/p>/g, '')
    .replace(/(?:<br>){3,}/g, '<br><br>')
    .replace(/^(?:<br>)+|(?:<br>)+$/g, '')
    .trim();
  if (hasil.length > BATAS_RICH.html) hasil = seimbangkan(hasil.slice(0, BATAS_RICH.html).replace(/<[^>]*$/, ''));
  return hasil;
}

/** Menutup tag yang masih terbuka (dipakai setelah pemotongan panjang). */
function seimbangkan(h: string): string {
  const tumpuk: string[] = [];
  const re = /<(\/?)(b|i|u|p|ul|ol|li)\b[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(h))) {
    if (!m[1]) tumpuk.push(m[2]);
    else { const i = tumpuk.lastIndexOf(m[2]); if (i >= 0) tumpuk.length = i; }
  }
  return h + tumpuk.reverse().map((t) => `</${t}>`).join('');
}

/** Teks polos dari HTML kaya (cadangan `isi`): poin diberi awalan "- ", paragraf dipisah baris. */
export function rataKanRich(html: string | undefined): string {
  const h = saringRich(html);
  if (!h) return '';
  return dekode(
    h
      .replace(/<li[^>]*>/g, '- ')
      .replace(/<\/(li|p)>/g, '\n')
      .replace(/<br>/g, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const adaRich = (s: { rich?: string }): boolean => !!s.rich && saringRich(s.rich).replace(/<[^>]+>/g, '').trim().length > 0;

/** Menyusun HTML kaya awal dari teks `isi` lama: daftar bergaris/bernomor menjadi poin; baris pendek berurutan menjadi poin. */
export function richDariIsi(isi: string): string {
  const teks = String(isi || '').trim();
  if (!teks) return '<p><br></p>';
  const barisan = teks.split(/\r?\n/).map((l) => l.trim());
  const blokTeks = teks.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const penanda = /^\s*(?:[-*•]|\d+[.)])\s+/;
  const butir = barisan.filter(Boolean);
  const semuaDaftar = butir.length > 0 && butir.every((l) => penanda.test(l));
  const urut = semuaDaftar && butir.every((l) => /^\d+[.)]\s+/.test(l));
  if (semuaDaftar) {
    const tag = urut ? 'ol' : 'ul';
    return `<${tag}>${butir.map((l) => `<li>${esc(l.replace(penanda, ''))}</li>`).join('')}</${tag}>`;
  }
  if (blokTeks.length === 1 && butir.length > 1 && butir.every((l) => l.length < 140)) {
    return `<ul>${butir.map((l) => `<li>${esc(l.replace(penanda, ''))}</li>`).join('')}</ul>`;
  }
  return blokTeks.map((b) => `<p>${esc(b).replace(/\n/g, '<br>')}</p>`).join('');
}

// ---------------------------------------------------------------------------
// Media bertautan
// ---------------------------------------------------------------------------

export function rapikanMedia(daftar: unknown): SlideMedia[] {
  if (!Array.isArray(daftar)) return [];
  return daftar
    .filter((m): m is Record<string, unknown> => !!m && typeof m === 'object')
    .slice(0, BATAS_RICH.media)
    .map((m, i) => {
      const jenis = m.jenis === 'video' ? 'video' : 'gambar';
      return {
        id: String(m.id || `m${i}`).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24) || `m${i}`,
        jenis,
        url: String(m.url || '').trim().slice(0, 600),
        alt: m.alt ? String(m.alt).slice(0, 200) : undefined,
        rata: KODE_RATA.has(String(m.rata)) ? (m.rata as RataTeks) : 'tengah',
        bingkai: KODE_BINGKAI.has(String(m.bingkai)) ? (m.bingkai as BingkaiKode) : 'membulat',
        rasio: KODE_RASIO.has(String(m.rasio)) ? (m.rasio as RasioKode) : 'auto',
        posisi: m.posisi === 'atas' ? 'atas' : 'bawah',
      } satisfies SlideMedia;
    });
}

const AR = (r: RasioKode, jenis: 'gambar' | 'video', bingkai: BingkaiKode): string => {
  if (bingkai === 'lingkaran') return '1 / 1';
  if (r === 'auto') return jenis === 'video' ? '16 / 9' : '';
  return r.replace(':', ' / ');
};

/** Satu media menjadi HTML aman (hanya https; video disematkan bila didukung, selain itu tombol tautan). */
export function renderMedia(m: SlideMedia): string {
  const rata = KODE_RATA.has(m.rata) ? m.rata : 'tengah';
  const bingkai = KODE_BINGKAI.has(m.bingkai) ? m.bingkai : 'membulat';
  const rasio = KODE_RASIO.has(m.rasio) ? m.rasio : 'auto';
  const ar = AR(rasio, m.jenis, bingkai);
  const kelas = `mx mx-${rata} mx-${bingkai}${ar ? ' mx-ar' : ''}`;
  const gaya = ar ? ` style="--mxr:${ar}"` : '';
  if (m.jenis === 'gambar') {
    const g = gambarUrl(m.url).url;
    if (!g) return '';
    return `<figure class="${kelas}"${gaya}><div class="mx-f"><img src="${esc(g)}" alt="${esc(m.alt || '')}" loading="lazy" referrerpolicy="no-referrer"></div></figure>`;
  }
  const v = videoEmbed(m.url);
  if (v.embed) {
    return `<figure class="${kelas}"${gaya}><div class="mx-f"><iframe src="${esc(v.embed)}" title="${esc(m.alt || 'Video')}" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div></figure>`;
  }
  if (v.link) return `<p class="mx mx-${rata}"><a class="bt" href="${esc(v.link)}" target="_blank" rel="noopener">&#9654; Buka video</a></p>`;
  return '';
}

export const renderMediaPosisi = (daftar: SlideMedia[] | undefined, posisi: 'atas' | 'bawah'): string =>
  rapikanMedia(daftar).filter((m) => (m.posisi || 'bawah') === posisi).map(renderMedia).join('');

export const renderRich = (html: string | undefined, kelasWarna = ''): string => {
  const h = saringRich(html);
  const k = /^[a-z0-9 ]{0,12}$/i.test(kelasWarna) ? kelasWarna.trim() : '';
  return h ? `<article class="c${k ? ` ${k}` : ''} rich">${h}</article>` : '';
};

/** CSS teks kaya dan bingkai media. Aman untuk semua gaya deck (memakai variabel --k bila ada). */
export const CSS_RICH = String.raw`
#ax .rich{text-align:left;font-size:1.05em;line-height:1.6}
#ax .rich p{margin:.35em 0}
#ax .rich ul,#ax .rich ol{margin:.4em 0;padding-left:1.4em;text-align:left}
#ax .rich ul{list-style:disc}#ax .rich ol{list-style:decimal}
#ax .rich li{margin:.2em 0}
#ax .rich .ra-l{text-align:left}#ax .rich .ra-c{text-align:center}#ax .rich .ra-r{text-align:right}
#ax .rich li.ra-c,#ax .rich li.ra-r{list-style-position:inside;padding-left:0}
#ax .rich u{text-decoration:underline;text-underline-offset:2px}
#ax .mx{display:block;margin:12px 0;max-width:100%;border:0;padding:0}
#ax .mx-kiri{margin-right:auto;margin-left:0;text-align:left}
#ax .mx-tengah{margin-left:auto;margin-right:auto;text-align:center}
#ax .mx-kanan{margin-left:auto;margin-right:0;text-align:right}
#ax .mx .mx-f{position:relative;overflow:hidden;display:inline-block;max-width:100%;vertical-align:top;background:#fff}
#ax .mx img{display:block;max-width:100%;max-height:52vh;width:auto;height:auto;margin:0 auto;object-fit:contain;border:0;border-radius:0;box-shadow:none}
#ax .mx iframe{display:block;width:100%;height:100%;border:0}
#ax .mx figure,#ax figure.mx{width:100%}
#ax figure.mx-ar .mx-f{display:block;width:min(100%,640px);aspect-ratio:var(--mxr)}
#ax figure.mx-ar .mx-f:has(iframe){background:#000}
#ax figure.mx-ar .mx-f img{width:100%;height:100%;max-height:none;object-fit:cover}
#ax figure.mx-ar.mx-kiri .mx-f{margin-right:auto}#ax figure.mx-ar.mx-tengah .mx-f{margin:0 auto}#ax figure.mx-ar.mx-kanan .mx-f{margin-left:auto}
#ax figure.mx-ar .mx-f{max-height:70vh}
#ax figure.mx-ar[style*="9 / 16"] .mx-f{width:min(100%,320px)}
#ax figure.mx-ar[style*="1 / 1"] .mx-f{width:min(100%,420px)}
#ax .mx-membulat .mx-f{border-radius:20px}
#ax .mx-garis .mx-f{border:3px solid var(--k,#111);border-radius:14px;box-shadow:5px 5px 0 var(--k,#111)}
#ax .mx-polaroid .mx-f{background:#fff;padding:10px 10px 34px;border:1px solid #d6d3d1;border-radius:4px;box-shadow:0 10px 24px -12px rgba(0,0,0,.45)}
#ax .mx-polaroid.mx-ar .mx-f{box-sizing:border-box}
#ax .mx-lingkaran .mx-f{border-radius:50%;width:min(100%,320px);aspect-ratio:1/1;border:4px solid #fff;box-shadow:0 8px 22px -10px rgba(0,0,0,.5)}
#ax .mx-lingkaran img{width:100%;height:100%;max-height:none;object-fit:cover}
#ax .mx-layar .mx-f{background:#0b1220;padding:12px;border-radius:22px;box-shadow:0 14px 30px -14px rgba(0,0,0,.6)}
#ax .mx-layar img,#ax .mx-layar iframe{border-radius:10px}
#ax .mx-layar.mx-ar .mx-f{box-sizing:border-box}
#ax .mx-layar iframe{height:100%}
@media (max-width:520px){#ax .mx img{max-height:40vh}}
`;
