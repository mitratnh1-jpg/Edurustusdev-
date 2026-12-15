// Markdown aman (dipakai Worker untuk halaman publik DAN panel admin untuk pratinjau).
// Semua teks di-escape lebih dulu; hanya tautan http(s)/relatif dan gambar milik situs (kunci media/…) yang menjadi tag.
// HTML mentah tidak pernah dijalankan. Didukung: # ## ### (→ h2–h4 + id daftar isi), paragraf, **tebal**, *miring*, `kode`,
// tautan, daftar poin/bernomor, > kutipan, tabel, ``` blok kode, --- garis, gambar ![alt](media/…webp "keterangan"), dan video @[video](tautan YouTube/Vimeo "keterangan").
export const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugify = (s: string): string => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const mediaUrl = (key: string): string => '/' + key.replace(/^\//, ''); // key sudah berawalan "media/"
export const MEDIA_KEY_RE = /^media\/(?:articles|apps|guides|resources|general)\/[a-z0-9-]{1,64}\/[0-9a-f-]{36}\.(?:png|jpg|webp|gif|pdf|docx|pptx|xlsx)$/;
const IMG_KEY_RE = /^\/?(media\/(?:articles|apps|guides|resources|general)\/[a-z0-9-]{1,64}\/[0-9a-f-]{36}\.(?:png|jpg|webp|gif))$/;
const IMG_LINE = /^!\[([^\]]*)\]\(\s*(\S+?)(?:\s+"([^"]*)")?\s*\)\s*$/;

export type MdHeading = { level: 2 | 3 | 4; text: string; id: string };
export type MdResult = { html: string; headings: MdHeading[]; words: number; blocks: string[] /* blok tingkat atas, dipakai untuk menyisipkan slot iklan */; videos: number };
export type MdOpts = { embed?: boolean };
export type VideoInfo = { provider: 'youtube' | 'vimeo'; id: string; embed: string; watch: string; label: string };
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
export function parseVideo(raw: string): VideoInfo | null {
  const t = String(raw ?? '').trim();
  if (!t || t.length > 200 || /\s/.test(t)) return null;
  if (YT_ID.test(t)) return { provider: 'youtube', id: t, embed: `https://www.youtube-nocookie.com/embed/${t}`, watch: `https://www.youtube.com/watch?v=${t}`, label: 'YouTube' };
  let u: URL;
  try { u = new URL(t); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const h = u.hostname.replace(/^www\.|^m\./, '');
  let id = '';
  if (h === 'youtu.be') id = u.pathname.split('/')[1] || '';
  else if (h === 'youtube.com' || h === 'youtube-nocookie.com') id = u.pathname === '/watch' ? u.searchParams.get('v') || '' : (/^\/(?:embed|shorts|live)\/([^/?#]+)/.exec(u.pathname) || [])[1] || '';
  if (id && YT_ID.test(id)) return { provider: 'youtube', id, embed: `https://www.youtube-nocookie.com/embed/${id}`, watch: `https://www.youtube.com/watch?v=${id}`, label: 'YouTube' };
  if (h === 'vimeo.com' || h === 'player.vimeo.com') {
    const m = /^\/(?:video\/)?(\d{6,12})(?:\/|$)/.exec(u.pathname);
    if (m) return { provider: 'vimeo', id: m[1], embed: `https://player.vimeo.com/video/${m[1]}?dnt=1`, watch: `https://vimeo.com/${m[1]}`, label: 'Vimeo' };
  }
  return null;
}
export const VIDEO_FRAME_HOSTS = 'https://www.youtube-nocookie.com https://player.vimeo.com';
const VID_LINE = /^@\[video\]\(\s*(\S+?)(?:\s+"([^"]*)")?\s*\)\s*$/;

const stripInline = (t: string) => t.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim();
export const wordCount = (src: string | null | undefined): number =>
  (String(src ?? '').replace(/```[\s\S]*?```/g, ' ').replace(/^@\[video\]\(.*\)\s*$/gm, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#>*`|_-]+/g, ' ').match(/[\p{L}\p{N}]+/gu) || []).length;
const SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const cells = (row: string) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());

export function renderMd(src: string | null | undefined, opts: MdOpts = {}): MdResult {
  const out: string[] = [], headings: MdHeading[] = [], used = new Set<string>();
  let videos = 0;
  if (!src) return { html: '', headings, words: 0, blocks: [], videos: 0 };
  const inline = (t: string) => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/(?![\/\\]))[^\s)]+)\)/g, (_m, a, u) => `<a href="${u.replace(/"/g, '%22')}"${/^https?:/.test(u) ? ' rel="noopener noreferrer" target="_blank"' : ''}>${a}</a>`);
  let para: string[] = [], list: string[] = [], lt: 'ul' | 'ol' | '' = '', ls = 1, quote: string[] = [], code: string[] | null = null;
  const fp = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
  const fl = () => { if (list.length) { out.push(`<${lt}${lt === 'ol' && ls !== 1 ? ` start="${ls}"` : ''}>${list.map(x => `<li>${inline(x)}</li>`).join('')}</${lt}>`); list = []; lt = ''; } };
  const fq = () => { if (quote.length) { out.push(`<blockquote><p>${quote.map(inline).join('<br>')}</p></blockquote>`); quote = []; } };
  const all = () => { fp(); fl(); fq(); };
  // Data lama bisa tersimpan dengan "\n" literal (satu baris): pulihkan menjadi baris baru agar heading/daftar tampil benar.
  const lines = (src.includes('\n') ? src : src.replace(/\\n/g, '\n')).replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (code) { if (/^\s*```/.test(line)) { out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`); code = null; } else code.push(line); continue; }
    if (/^\s*```/.test(line)) { all(); code = []; continue; }
    const q = /^\s*>\s?(.*)$/.exec(line);
    if (q) { fp(); fl(); quote.push(q[1]); continue; }
    if (quote.length) fq();
    const h = /^(#{1,3})\s+(.+)$/.exec(line), ul = /^\s*[-*]\s+(.+)$/.exec(line), ol = /^\s*(\d{1,3})[.)]\s+(.+)$/.exec(line);
    const img = IMG_LINE.exec(line.trim()), key = img && IMG_KEY_RE.exec(img[2]), vid = VID_LINE.exec(line.trim()), vinfo = vid ? parseVideo(vid[1]) : null;
    if (h) {
      all(); const level = (h[1].length + 1) as 2 | 3 | 4, text = stripInline(h[2]);
      let id = slugify(text) || `bagian-${headings.length + 1}`; for (let n = 2; used.has(id); n++) id = `${slugify(text) || 'bagian'}-${n}`; used.add(id);
      headings.push({ level, text, id }); out.push(`<h${level} id="${id}">${inline(h[2])}</h${level}>`);
    } else if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { all(); out.push('<hr>'); }
    else if (vinfo) {
      all(); videos++;
      const cap = vid![2] || '', judul = esc(cap || `Video ${vinfo.label}`);
      out.push(opts.embed === false
        ? `<figure class="vid vid-card"><a href="${vinfo.watch}" rel="noopener noreferrer" target="_blank">Video ${vinfo.label}: ${judul} (dibuka di tab baru)</a></figure>`
        : `<figure class="vid"><div class="vid-box"><iframe src="${vinfo.embed}" title="${judul}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}<p class="vid-alt"><a href="${vinfo.watch}" rel="noopener noreferrer" target="_blank">Tonton di ${vinfo.label}</a></p></figure>`);
    }
    else if (key) { all(); const cap = img![3] || ''; out.push(`<figure><img src="${mediaUrl(key[1])}" alt="${esc(img![1])}" loading="lazy" decoding="async">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`); }
    else if (line.trim().startsWith('|') && i + 1 < lines.length && SEP.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      all(); const head = cells(line), rows: string[][] = []; let j = i + 2;
      while (j < lines.length && lines[j].trim().startsWith('|')) { rows.push(cells(lines[j])); j++; }
      out.push(`<div class="tbl" role="region" aria-label="Tabel" tabindex="0"><table><thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${head.map((_, k) => `<td>${inline(r[k] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      i = j - 1;
    }
    else if (ul || ol) { fp(); const t = ul ? 'ul' : 'ol'; if (lt && lt !== t) fl(); if (!list.length) { lt = t; ls = ol ? Number(ol[1]) : 1; } list.push((ul || ol)![ul ? 1 : 2]); }
    else if (!line.trim()) all();
    else { fl(); para.push(line); }
  }
  if (code) out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
  all();
  return { html: out.join('\n'), headings, words: wordCount(src), blocks: out, videos };
}
export const plain = (s: string | null | undefined, n = 160): string => {
  const t = String(s ?? '').replace(/^@\[video\]\(.*\)\s*$/gm, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*`>_|-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : t;
};
