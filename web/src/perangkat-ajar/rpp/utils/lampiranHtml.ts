/**
 * HTML Lampiran (Lampiran 1 Materi, 2 LKPD, 3 Rubrik).
 *
 * Kode HTML dari kolom Excel "Kode Embed ..." atau dari editor manual dicetak langsung di lampiran.
 * Karena dicetak (bukan dijalankan), HTML dibersihkan dengan daftar putih: hanya tag teks, tabel, daftar, tautan,
 * dan gambar yang lolos. Skrip, gaya inline, dan pemutar tersemat (iframe) dibuang; iframe diganti tautan agar
 * tetap bisa dibuka dari PDF. Situs ini memakai CSP tanpa style inline, jadi tampilan diatur lewat class di CSS aplikasi.
 *
 * Gambar: tautan Google Drive (yang dibagikan "Siapa saja yang memiliki link") otomatis diubah ke alamat gambar
 * langsung (drive.google.com/thumbnail), baik yang ditulis di tag <img> maupun lewat tombol sisipkan gambar.
 */

const ID_DRIVE = '[A-Za-z0-9_-]{15,}';

/** Ambil ID berkas dari berbagai bentuk tautan Google Drive / Docs / googleusercontent. */
export function ambilIdDrive(tautan: string): string | null {
  const t = String(tautan || '').trim();
  if (!t) return null;
  let m = new RegExp(`drive\\.google\\.com/(?:file/d|drive/folders)/(${ID_DRIVE})`).exec(t);
  if (m) return m[1];
  m = new RegExp(`(?:drive|docs)\\.google\\.com/[^?#]*\\b(?:open|uc|thumbnail|download)\\b[^#]*[?&]id=(${ID_DRIVE})`).exec(t);
  if (m) return m[1];
  m = new RegExp(`drive\\.usercontent\\.google\\.com/[^?#]*[?&]id=(${ID_DRIVE})`).exec(t);
  if (m) return m[1];
  m = new RegExp(`googleusercontent\\.com/d/(${ID_DRIVE})`).exec(t);
  if (m) return m[1];
  // Tautan Drive lain yang memuat ID di jalur (mis. /d/ID/view)
  m = new RegExp(`google\\.com/[^?#]*/d/(${ID_DRIVE})`).exec(t);
  if (m) return m[1];
  return null;
}

/** Alamat gambar langsung untuk berkas Drive. Lebar dalam piksel (cukup 1200 untuk cetak F4). */
export function urlGambarDrive(idAtauTautan: string, lebar = 1200): string {
  const id = new RegExp(`^${ID_DRIVE}$`).test(idAtauTautan) ? idAtauTautan : ambilIdDrive(idAtauTautan);
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${lebar}` : '';
}

/**
 * Normalisasi alamat gambar: tautan Drive → alamat langsung; https:// dan data:image dibiarkan;
 * http:// dinaikkan ke https://; selain itu ditolak (string kosong).
 */
export function normalisasiSrcGambar(src: string): string {
  const s = String(src || '').trim();
  if (!s) return '';
  const drive = ambilIdDrive(s);
  if (drive && /google\.com|googleusercontent\.com/.test(s)) return urlGambarDrive(drive);
  if (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
  if (/^https:\/\//i.test(s)) return s;
  if (/^http:\/\//i.test(s)) return `https://${s.slice(7)}`;
  return '';
}

const esc = (v: string): string =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Gambar dari tautan, siap ditempel ke kolom HTML. Keterangan menjadi teks di bawah gambar. */
export function buatTagGambar(tautan: string, keterangan = ''): string {
  const src = normalisasiSrcGambar(tautan);
  if (!src) return '';
  const ket = keterangan.trim();
  const img = `<img src="${esc(src)}" alt="${esc(ket || 'Gambar lampiran')}">`;
  return ket ? `<figure>${img}<figcaption>${esc(ket)}</figcaption></figure>` : `<figure>${img}</figure>`;
}

const TAG_BOLEH = new Set([
  'p', 'br', 'hr', 'div', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'em', 'i', 'u', 'small', 'mark',
  'sub', 'sup', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'figure',
  'figcaption', 'img', 'a', 'blockquote', 'pre', 'code',
]);
const TAG_KOSONG = new Set(['br', 'hr', 'img']);
/** Tag yang dibuang beserta seluruh isinya. */
const TAG_BUANG = 'script|style|iframe|object|embed|noscript|template|svg|math|video|audio|canvas|form|head|title|meta|link|base|textarea|select|button';

const decodeAttr = (v: string): string =>
  v.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escTeks = (v: string): string => v.replace(/&(?!#?[A-Za-z0-9]+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const POLA_TAG =
  /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>=`]+))?)*)\s*(\/?)>/g;
const POLA_ATTR = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+)))?/g;

function bacaAttr(teks: string): Record<string, string> {
  const out: Record<string, string> = {};
  let m: RegExpExecArray | null;
  POLA_ATTR.lastIndex = 0;
  while ((m = POLA_ATTR.exec(teks))) {
    out[m[1].toLowerCase()] = decodeAttr(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

const angka = (v: string | undefined): string => (v && /^\d{1,4}$/.test(v.trim()) ? v.trim() : '');
const tautanAman = (v: string | undefined): string => {
  const s = String(v || '').trim();
  return /^(https?:\/\/|mailto:)/i.test(s) ? s : '';
};

/** Teks polos (tanpa tag HTML) diubah menjadi paragraf; baris tunggal menjadi <br>. */
function teksPolosKeHtml(t: string): string {
  return t
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escTeks(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

const BATAS = 300_000;

/** Bersihkan HTML lampiran untuk dicetak. Hasilnya aman dipasang lewat dangerouslySetInnerHTML. */
export function sanitasiHtmlLampiran(input: string | undefined | null): string {
  let html = String(input ?? '').replace(/\r/g, '').trim();
  if (!html) return '';
  if (html.length > BATAS) html = html.slice(0, BATAS);
  if (!/<[a-zA-Z/!]/.test(html)) return teksPolosKeHtml(html);

  // Komentar dan blok berbahaya dibuang beserta isinya; iframe diganti tautan ke sumbernya
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<iframe\b([^>]*)>[\s\S]*?<\/iframe\s*>|<iframe\b([^>]*)\/?>/gi, (_m, a1: string, a2: string) => {
    const src = tautanAman(bacaAttr(a1 || a2 || '').src?.replace(/^\/\//, 'https://'));
    return src ? `<p><a href="${esc(src)}">${esc(src)}</a></p>` : '';
  });
  html = html.replace(new RegExp(`<(${TAG_BUANG})\\b[\\s\\S]*?<\\/\\1\\s*>`, 'gi'), '');
  html = html.replace(new RegExp(`<\\/?(${TAG_BUANG})\\b[^>]*>`, 'gi'), '');

  const keluar: string[] = [];
  const tumpuk: string[] = [];
  let akhir = 0;
  let m: RegExpExecArray | null;
  POLA_TAG.lastIndex = 0;
  while ((m = POLA_TAG.exec(html))) {
    keluar.push(escTeks(html.slice(akhir, m.index)));
    akhir = m.index + m[0].length;
    const tutup = m[1] === '/';
    const nama = m[2].toLowerCase();
    if (!TAG_BOLEH.has(nama)) continue;

    if (tutup) {
      const i = tumpuk.lastIndexOf(nama);
      if (i < 0) continue;
      while (tumpuk.length > i) keluar.push(`</${tumpuk.pop()}>`);
      continue;
    }

    const a = bacaAttr(m[3] || '');
    let attr = '';
    if (nama === 'img') {
      const src = normalisasiSrcGambar(a.src || a['data-src'] || '');
      if (!src) continue;
      attr = ` src="${esc(src)}" alt="${esc(a.alt || 'Gambar lampiran')}" referrerpolicy="no-referrer"`;
      const w = angka(a.width);
      if (w) attr += ` width="${w}"`;
    } else if (nama === 'a') {
      const href = tautanAman(a.href);
      attr = href ? ` href="${esc(href)}" target="_blank" rel="noopener noreferrer"` : '';
    } else if (nama === 'td' || nama === 'th') {
      const cs = angka(a.colspan);
      const rs = angka(a.rowspan);
      attr = `${cs ? ` colspan="${cs}"` : ''}${rs ? ` rowspan="${rs}"` : ''}`;
    }
    keluar.push(`<${nama}${attr}>`);
    if (!TAG_KOSONG.has(nama)) tumpuk.push(nama);
  }
  keluar.push(escTeks(html.slice(akhir)));
  while (tumpuk.length) keluar.push(`</${tumpuk.pop()}>`);
  return keluar.join('').trim();
}

/** Ada isi tercetak (teks atau gambar) setelah dibersihkan? Dipakai untuk menyembunyikan kotak kosong. */
export function adaIsiHtml(html: string | undefined | null): boolean {
  const bersih = sanitasiHtmlLampiran(html);
  if (!bersih) return false;
  return /<img\b/.test(bersih) || bersih.replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '') !== '';
}
