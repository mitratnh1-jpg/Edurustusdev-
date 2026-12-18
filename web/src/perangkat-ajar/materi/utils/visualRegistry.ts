/**
 * Visual Registry (Wave 6C).
 *
 * AI hanya memberi instruksi visual TERSTRUKTUR (VisualInstruction). Modul ini memvalidasi instruksi itu lalu
 * menerjemahkannya ke komponen yang sudah disediakan dan diuji (SVG terkontrol atau HTML sederhana).
 * Tidak ada HTML/CSS/JS/SVG mentah dari AI yang pernah dieksekusi: semua teks di-escape, jumlah elemen,
 * panjang teks, dan ukuran dibatasi, dan hubungan yang digambar HANYA hubungan yang dinyatakan eksplisit.
 */

import { cariIkonDariTeks, htmlIkonDariTeks } from './ikonIlustrasi';

export type VisualType =
  | 'process' | 'anatomy' | 'comparison' | 'cause-effect' | 'timeline' | 'concept-map'
  | 'worked-example' | 'case-study' | 'data-chart' | 'context-scene' | 'icon-motion' | 'none';

export const VISUAL_TYPES: VisualType[] = [
  'process', 'anatomy', 'comparison', 'cause-effect', 'timeline', 'concept-map',
  'worked-example', 'case-study', 'data-chart', 'context-scene', 'icon-motion', 'none',
];

export interface DataPoint { label: string; value: number }

export type MotionScene = 'flow' | 'cycle' | 'wave' | 'dialog' | 'compare' | 'eco' | 'science' | 'growth';

export interface VisualInstruction {
  motionScene?: MotionScene;
  type: VisualType;
  purpose: string;
  subject: string;
  keyElements: string[];
  relationships: string[];
  labels: string[];
  visualEmphasis: string;
  context: string;
  layout: string;
  accuracyNotes?: string[];
  altText: string;
  /** Hanya untuk type 'data-chart'. Wajib disertai unit dan sumber. */
  data?: DataPoint[];
  unit?: string;
  source?: string;
  /**
   * Tanda isi slide asal bila visual ini disusun otomatis dari tulisan guru (lihat `tandaIsi`).
   * Selama isi slide masih sama dengan tanda ini, visual menggantikan daftar teks agar tidak tampil dua kali;
   * begitu guru mengubah isi, tanda tidak cocok dan teks tampil kembali.
   */
  sumberIsi?: string;
}

export const BATAS_VISUAL = {
  elemen: 10,
  hubungan: 12,
  label: 12,
  teksPendek: 80,
  teksPanjang: 240,
  dataChart: 12,
  sumberIsi: 2000,
} as const;

/** Tanda isi slide: baris tak kosong, dirapikan, dibatasi. Dipakai untuk memastikan visual otomatis masih sesuai isi. */
export const tandaIsi = (isi: string): string =>
  String(isi ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join('\n').slice(0, BATAS_VISUAL.sumberIsi);

/** True bila visual (yang sudah menghasilkan HTML) memuat seluruh isi slide sehingga daftar teks tidak perlu ditampilkan lagi. */
export function visualMenggantikanIsi(isi: string, v: VisualInstruction | undefined): boolean {
  if (!v) return false;
  const t = tandaIsi(isi);
  if (v.sumberIsi) return v.sumberIsi === t;
  return v.type === 'process' && t === v.keyElements.join('\n');
}

export const escapeHtml = (v: unknown): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export interface TemuanVisual {
  kode: 'tipe-tidak-dikenal' | 'dipangkas' | 'alt-hilang' | 'catatan-akurasi' | 'data-tidak-lengkap' | 'elemen-kosong' | 'relasi-tidak-dikenal' | 'dipindah-ke-teks';
  pesan: string;
}

export interface HasilVisual {
  html: string;
  temuan: TemuanVisual[];
  /** Instruksi setelah dinormalkan (aman disimpan kembali). */
  instruksi: VisualInstruction;
}

const teks = (v: unknown, maks: number): string => {
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : '';
  return s.length > maks ? `${s.slice(0, maks - 1).trimEnd()}…` : s;
};
const daftar = (v: unknown, maksItem: number, maksTeks: number, temuan: TemuanVisual[], nama: string): string[] => {
  if (!Array.isArray(v)) return [];
  const bersih = v.map((x) => teks(x, maksTeks)).filter(Boolean);
  if (bersih.length > maksItem) temuan.push({ kode: 'dipangkas', pesan: `${nama}: ${bersih.length} butir dipangkas menjadi ${maksItem}.` });
  return bersih.slice(0, maksItem);
};

const TEKNIS = /otomotif|mesin|rem\b|listrik|elektronik|hidraulis|pneumatik|kaliper|instalasi|jaringan|sirkuit|rangkaian|k3|bengkel|manufaktur|las\b|kimia|reaktor|struktur|konstruksi|medis|anatomi/i;
const TIPE_TEKNIS: VisualType[] = ['anatomy', 'process', 'cause-effect', 'concept-map'];
export const CATATAN_AKURASI_BAWAAN = 'Diagram prinsip umum; konfigurasi, angka, dan spesifikasi dapat berbeda. Verifikasi dengan sumber resmi sebelum digunakan.';

/** Validasi dan normalisasi instruksi visual dari sumber tidak tepercaya (AI, impor, editor). Tidak melempar galat. */
export function normalisasiVisual(raw: unknown): { instruksi: VisualInstruction; temuan: TemuanVisual[] } {
  const temuan: TemuanVisual[] = [];
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  let type = (VISUAL_TYPES as string[]).includes(r.type as string) ? (r.type as VisualType) : 'none';
  if (r.type !== undefined && type === 'none' && r.type !== 'none') {
    temuan.push({ kode: 'tipe-tidak-dikenal', pesan: `Jenis visual "${teks(r.type, 30)}" tidak dikenal; slide dirender tanpa visual.` });
  }
  const instruksi: VisualInstruction = {
    type,
    purpose: teks(r.purpose, BATAS_VISUAL.teksPanjang),
    subject: teks(r.subject, BATAS_VISUAL.teksPanjang),
    keyElements: daftar(r.keyElements, BATAS_VISUAL.elemen, BATAS_VISUAL.teksPendek, temuan, 'Elemen kunci'),
    relationships: daftar(r.relationships, BATAS_VISUAL.hubungan, BATAS_VISUAL.teksPanjang, temuan, 'Relasi'),
    labels: daftar(r.labels, BATAS_VISUAL.label, BATAS_VISUAL.teksPendek, temuan, 'Label'),
    visualEmphasis: teks(r.visualEmphasis, BATAS_VISUAL.teksPanjang),
    context: teks(r.context, BATAS_VISUAL.teksPanjang),
    layout: teks(r.layout, 40),
    altText: teks(r.altText, BATAS_VISUAL.teksPanjang),
    ...(typeof r.motionScene === 'string' && ['flow','cycle','wave','dialog','compare','eco','science','growth'].includes(r.motionScene) ? { motionScene: r.motionScene as MotionScene } : {}),
  };
  if (typeof r.sumberIsi === 'string' && r.sumberIsi) instruksi.sumberIsi = r.sumberIsi.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, BATAS_VISUAL.sumberIsi);
  const catatan = daftar(r.accuracyNotes, 5, BATAS_VISUAL.teksPanjang, temuan, 'Catatan akurasi');
  if (catatan.length) instruksi.accuracyNotes = catatan;

  if (type === 'data-chart') {
    const pts = Array.isArray(r.data) ? r.data : [];
    const data: DataPoint[] = pts
      .map((p) => (p && typeof p === 'object' ? { label: teks((p as DataPoint).label, 40), value: Number((p as DataPoint).value) } : null))
      .filter((p): p is DataPoint => !!p && !!p.label && Number.isFinite(p.value))
      .slice(0, BATAS_VISUAL.dataChart);
    instruksi.data = data;
    instruksi.unit = teks(r.unit, 20);
    instruksi.source = teks(r.source, BATAS_VISUAL.teksPanjang);
    if (data.length < 2 || !instruksi.unit || !instruksi.source) {
      temuan.push({ kode: 'data-tidak-lengkap', pesan: 'Grafik data memerlukan minimal 2 titik, satuan, dan sumber; visual tidak ditampilkan sampai data lengkap.' });
      type = 'none'; instruksi.type = 'none';
    }
  }

  if (type !== 'none' && !instruksi.altText) {
    instruksi.altText = instruksi.purpose || instruksi.subject || 'Ilustrasi pendukung materi';
    temuan.push({ kode: 'alt-hilang', pesan: 'Teks alternatif belum ditulis; sementara dipakai tujuan visual. Tulis deskripsi yang menjelaskan isi diagram.' });
  }
  if (type !== 'none' && TIPE_TEKNIS.includes(type) && !instruksi.accuracyNotes?.length && TEKNIS.test(`${instruksi.subject} ${instruksi.context} ${instruksi.purpose}`)) {
    instruksi.accuracyNotes = [CATATAN_AKURASI_BAWAAN];
    temuan.push({ kode: 'catatan-akurasi', pesan: 'Diagram teknis tanpa catatan akurasi; catatan prinsip umum ditambahkan otomatis. Guru perlu memverifikasi.' });
  }
  return { instruksi, temuan };
}

// ---------------------------------------------------------------------------
// Utilitas SVG
// ---------------------------------------------------------------------------

let seq = 0;
const nextId = () => `vz${(seq++).toString(36)}`;

/** Bungkus teks menjadi baris pendek; kata yang lebih panjang dari batas dipotong keras agar tidak keluar kotak. */
export function bungkus(text: string, maxChars: number, maxLines = 4): string[] {
  const words = text.split(' ').flatMap((w) => {
    const out: string[] = [];
    for (let i = 0; i < w.length; i += maxChars) out.push(w.slice(i, i + maxChars));
    return out.length ? out : [''];
  });
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    cut[maxLines - 1] = cut[maxLines - 1].slice(0, Math.max(1, maxChars - 1)) + '…';
    return cut;
  }
  return lines;
}

const LH = 21;
const textLines = (lines: string[], cx: number, cy: number, anchor = 'middle', cls = 'vt'): string => {
  const y0 = cy - ((lines.length - 1) * LH) / 2;
  return lines.map((l, i) => `<text class="${cls}" x="${cx}" y="${(y0 + i * LH + 6).toFixed(1)}" text-anchor="${anchor}">${escapeHtml(l)}</text>`).join('');
};

const svgBuka = (id: string, w: number, h: number, alt: string, desc: string) =>
  `<svg class="vs" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${id}t ${id}d" focusable="false"><title id="${id}t">${escapeHtml(alt)}</title><desc id="${id}d">${escapeHtml(desc)}</desc>` +
  `<defs><marker id="${id}a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="vm"/></marker></defs>`;

const nodeBox = (x: number, y: number, w: number, h: number, lines: string[], nomor?: number, cls = 'vn'): string =>
  `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>` +
  textLines(lines, x + w / 2 + (nomor ? 10 : 0), y + h / 2) +
  (nomor ? `<circle class="vb" cx="${x + 16}" cy="${y + 16}" r="12"/><text class="vt vq" x="${x + 16}" y="${y + 21}" text-anchor="middle">${nomor}</text>` : '');

const kataTerpanjang = (s: string) => s.split(' ').reduce((m, w) => Math.max(m, w.length), 0);

// ---------------------------------------------------------------------------
// Komponen: ProcessDiagram, CauseEffectDiagram
// ---------------------------------------------------------------------------

function renderUrutan(v: VisualInstruction, jenis: 'process' | 'cause-effect'): string {
  const el = v.keyElements;
  const id = nextId();
  const horizontal = el.length <= 3 && el.every((e) => kataTerpanjang(e) <= 11);
  const W = 480;
  const peran = (i: number) => (jenis === 'cause-effect' ? (i === 0 ? 'SEBAB' : i === el.length - 1 ? 'AKIBAT' : 'MEKANISME') : '');
  if (horizontal) {
    const gap = 46; const bw = Math.floor((W - 24 - gap * (el.length - 1)) / el.length); const bh = 110; const top = jenis === 'cause-effect' ? 30 : 12;
    const H = top + bh + 12;
    let s = svgBuka(id, W, H, v.altText, v.purpose);
    el.forEach((e, i) => {
      const x = 12 + i * (bw + gap);
      s += nodeBox(x, top, bw, bh, bungkus(e, Math.max(6, Math.floor(bw / 10.5)), 5), i + 1);
      if (peran(i)) s += `<text class="vt vr" x="${x + bw / 2}" y="${top - 10}" text-anchor="middle">${peran(i)}</text>`;
      if (i < el.length - 1) s += `<line class="vl" x1="${x + bw + 4}" y1="${top + bh / 2}" x2="${x + bw + gap - 4}" y2="${top + bh / 2}" marker-end="url(#${id}a)"/>`;
    });
    return s + '</svg>';
  }
  const bw = 420; const x = (W - bw) / 2; const gap = 34;
  const heights = el.map((e) => 30 + bungkus(e, 36, 3).length * LH);
  const extra = jenis === 'cause-effect' ? 18 : 0;
  const H = 8 + heights.reduce((a, h) => a + h + gap + extra, 0) - gap + 8;
  let s = svgBuka(id, W, H, v.altText, v.purpose);
  let y = 8;
  el.forEach((e, i) => {
    if (peran(i)) { s += `<text class="vt vr" x="${x}" y="${y + 12}">${peran(i)}</text>`; y += extra; }
    s += nodeBox(x, y, bw, heights[i], bungkus(e, 36, 3), i + 1);
    if (i < el.length - 1) s += `<line class="vl" x1="${W / 2}" y1="${y + heights[i] + 3}" x2="${W / 2}" y2="${y + heights[i] + gap - 3}" marker-end="url(#${id}a)"/>`;
    y += heights[i] + gap;
  });
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Komponen: ComponentDiagram dan ConceptMap (graf cincin, hanya relasi eksplisit "A -> B : keterangan")
// ---------------------------------------------------------------------------

export interface TepiRelasi { dari: number; ke: number; ket: string }

/** Ambil relasi berbentuk "A -> B" atau "A -> B : keterangan" yang kedua ujungnya cocok dengan elemen. */
export function parseRelasi(relationships: string[], elements: string[]): { tepi: TepiRelasi[]; tidakDikenal: string[] } {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  const idx = (nama: string) => elements.findIndex((e) => norm(e) === norm(nama));
  const tepi: TepiRelasi[] = []; const tidakDikenal: string[] = [];
  for (const rel of relationships) {
    const m = /^(.+?)\s*(?:->|→)\s*(.+?)(?:\s*:\s*(.+))?$/.exec(rel);
    if (m) {
      const a = idx(m[1]); const b = idx(m[2]);
      if (a >= 0 && b >= 0 && a !== b) { tepi.push({ dari: a, ke: b, ket: (m[3] || '').trim() }); continue; }
    }
    tidakDikenal.push(rel);
  }
  return { tepi, tidakDikenal };
}

function renderGraf(v: VisualInstruction, tepi: TepiRelasi[]): string {
  const el = v.keyElements; const n = el.length; const id = nextId();
  const W = 480; const H = n <= 3 ? 300 : 380; const cx = W / 2; const cy = H / 2;
  const bw = 150; const bh = 56;
  const rx = n <= 3 ? 150 : 165; const ry = n <= 3 ? 90 : 130;
  const pos = el.map((_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  });
  let s = svgBuka(id, W, H, v.altText, v.purpose);
  const garis: string[] = []; const ket: string[] = [];
  tepi.forEach((t) => {
    const p = pos[t.dari]; const q = pos[t.ke];
    const dx = q.x - p.x; const dy = q.y - p.y; const len = Math.hypot(dx, dy) || 1;
    // Titik potong garis dengan tepi kotak agar panah tidak tertutup kotak.
    const k = (bw / 2 * Math.abs(dy) > bh / 2 * Math.abs(dx)) ? (bh / 2) / (Math.abs(dy) || 1) : (bw / 2) / (Math.abs(dx) || 1);
    const x1 = p.x + dx * k; const y1 = p.y + dy * k; const x2 = q.x - dx * k; const y2 = q.y - dy * k;
    garis.push(`<line class="vl" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" marker-end="url(#${id}a)"/>`);
    if (t.ket) {
      const lines = bungkus(t.ket, 16, 2); const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
      const w = Math.min(150, Math.max(...lines.map((l) => l.length)) * 8 + 10);
      ket.push(`<rect class="ve" x="${(mx - w / 2).toFixed(1)}" y="${(my - lines.length * 10 - 2).toFixed(1)}" width="${w}" height="${lines.length * 20 + 4}" rx="6"/>` +
        textLines(lines, Number(mx.toFixed(1)), Number(my.toFixed(1)), 'middle', 'vt vk'));
    }
    void len;
  });
  s += garis.join('');
  el.forEach((e, i) => { s += nodeBox(Math.round(pos[i].x - bw / 2), Math.round(pos[i].y - bh / 2), bw, bh, bungkus(e, 15, 2), i + 1); });
  s += ket.join('');
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Komponen: TimelineDiagram
// ---------------------------------------------------------------------------

function renderLinimasa(v: VisualInstruction): string {
  const el = v.keyElements; const id = nextId(); const W = 480;
  const rowH = el.map((e) => Math.max(52, 24 + bungkus(e, 28, 4).length * LH));
  const H = 16 + rowH.reduce((a, h) => a + h, 0);
  let s = svgBuka(id, W, H, v.altText, v.purpose);
  s += `<line class="vl" x1="70" y1="10" x2="70" y2="${H - 8}"/>`;
  let y = 12;
  el.forEach((e, i) => {
    const cy = y + rowH[i] / 2;
    const tgl = v.labels[i];
    s += `<circle class="vb" cx="70" cy="${cy}" r="12"/><text class="vt vq" x="70" y="${cy + 5}" text-anchor="middle">${i + 1}</text>`;
    if (tgl) s += textLines(bungkus(tgl, 9, 2), 30, cy, 'middle', 'vt vr');
    s += `<rect class="vn" x="96" y="${y + 2}" width="${W - 108}" height="${rowH[i] - 8}" rx="10"/>` + textLines(bungkus(e, 28, 4), 96 + (W - 108) / 2, y + (rowH[i] - 4) / 2);
    y += rowH[i];
  });
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Komponen: DataChart (batang horizontal; wajib satuan dan sumber)
// ---------------------------------------------------------------------------

function renderGrafik(v: VisualInstruction): string {
  const d = v.data || []; const id = nextId(); const W = 480;
  const maks = Math.max(...d.map((p) => Math.abs(p.value)), 0) || 1;
  const rowH = 40; const H = d.length * rowH + 16; const lx = 130; const bwMax = W - lx - 70;
  let s = svgBuka(id, W, H, v.altText, v.purpose);
  d.forEach((p, i) => {
    const y = 8 + i * rowH; const w = Math.max(2, (Math.abs(p.value) / maks) * bwMax);
    s += textLines(bungkus(p.label, 14, 2), 6, y + 17, 'start') +
      `<rect class="vn vd" x="${lx}" y="${y + 3}" width="${w.toFixed(1)}" height="28" rx="6"/>` +
      `<text class="vt" x="${(lx + w + 8).toFixed(1)}" y="${y + 23}">${escapeHtml(`${p.value} ${v.unit || ''}`.trim())}</text>`;
  });
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Komponen HTML: Comparison, WorkedExample, CaseStudy, ContextScene
// ---------------------------------------------------------------------------

function renderPerbandingan(v: VisualInstruction): { html: string; dipindah: boolean } {
  const el = v.keyElements;
  const baris = v.relationships.map((r) => r.split('|').map((x) => x.trim()));
  const sah = baris.filter((b) => b.length === el.length + 1 && b.every(Boolean));
  if (el.length >= 2 && sah.length >= 1) {
    const th = (t: string) => `<th scope="col">${escapeHtml(t)}</th>`;
    const rows = sah.map((b) => `<tr><th scope="row">${escapeHtml(b[0])}</th>${b.slice(1).map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('');
    return {
      html: `<div class="vtab" role="region" aria-label="${escapeHtml(v.altText)}" tabindex="0"><table><caption>${escapeHtml(v.purpose || v.subject)}</caption><thead><tr><th scope="col">Kriteria</th>${el.map(th).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`,
      dipindah: false,
    };
  }
  // Format relasi tidak memenuhi "Kriteria | nilai A | nilai B": tampilkan kartu per opsi tanpa mengarang nilai.
  return {
    html: `<div class="vgrid" role="group" aria-label="${escapeHtml(v.altText)}">${el.map((e) => `<div class="vcard"><b>${escapeHtml(e)}</b></div>`).join('')}</div>`,
    dipindah: true,
  };
}

function renderContohTerselesaikan(v: VisualInstruction): string {
  const li = v.keyElements.map((e, i) => `<li><span class="vlangkah">${escapeHtml(e)}</span>${v.relationships[i] ? `<span class="valasan">Alasan: ${escapeHtml(v.relationships[i])}</span>` : ''}</li>`).join('');
  return `<div class="vcard vwide" role="group" aria-label="${escapeHtml(v.altText)}">${v.subject ? `<p><b>${escapeHtml(v.subject)}</b></p>` : ''}<ol class="vsteps">${li}</ol></div>`;
}

function renderKasus(v: VisualInstruction): string {
  const data = v.keyElements.map((e) => `<li>${escapeHtml(e)}</li>`).join('');
  const tanya = v.labels.map((q) => `<li>${escapeHtml(q)}</li>`).join('');
  return `<div class="vcard vwide" role="group" aria-label="${escapeHtml(v.altText)}"><p><b>Situasi:</b> ${escapeHtml(v.subject)}</p>${data ? `<p><b>Data yang tersedia:</b></p><ul>${data}</ul>` : ''}${tanya ? `<p><b>Pertanyaan analisis:</b></p><ol>${tanya}</ol>` : ''}</div>`;
}

function renderKonteks(v: VisualInstruction): string {
  return `<div class="vcard vwide vscene" role="group" aria-label="${escapeHtml(v.altText)}"><p><b>${escapeHtml(v.subject)}</b></p>${v.visualEmphasis ? `<p>${escapeHtml(v.visualEmphasis)}</p>` : ''}<p class="vcat">Ilustrasi konteks pembelajaran, bukan bukti faktual.</p></div>`;
}


function renderIkonMotion(v: VisualInstruction): string {
  const items = v.keyElements.slice(0, 5);
  const glyph = ['●', '◉', '➜', '◎', '◆'];
  const alur = (v.motionScene || 'flow') === 'flow' || v.motionScene === 'cycle';
  const cards = items.map((item, i) => {
    // Format "ikon: label" memilih ikon sendiri; tanpa itu ikon dicari dari kata pada teks (mis. "Hujan turun" -> hujan).
    const m = /^([^:]{1,30}):\s*(.+)$/.exec(item);
    const label = m ? m[2] : item;
    const ikon = cariIkonDariTeks(m ? m[1] : item);
    const gambar = ikon.jenis === 'teks' ? `<span aria-hidden="true">${glyph[i % glyph.length]}</span>` : htmlIkonDariTeks(m ? m[1] : item, 52);
    return `${alur && i > 0 ? '<span class="vm-ar" aria-hidden="true">&rarr;</span>' : ''}<div class="vm-item" style="--vm-i:${i}">${gambar}<b>${escapeHtml(label)}</b></div>`;
  }).join('');
  return `<div class="vm-scene vm-${escapeHtml(v.motionScene || 'flow')}" role="img" aria-label="${escapeHtml(v.altText)}">${cards}</div>`;
}

// ---------------------------------------------------------------------------
// Entri utama
// ---------------------------------------------------------------------------

/** Render satu instruksi visual menjadi HTML aman. Jenis tak dikenal, data kurang, atau elemen kosong = string kosong + temuan. */
export function renderVisual(raw: unknown): HasilVisual {
  const { instruksi, temuan } = normalisasiVisual(raw);
  const kosong = (): HasilVisual => ({ html: '', temuan, instruksi });
  const v = instruksi;
  if (v.type === 'none') return kosong();
  if (v.type !== 'context-scene' && v.type !== 'case-study' && v.type !== 'data-chart' && v.keyElements.length < 2) {
    temuan.push({ kode: 'elemen-kosong', pesan: `Visual "${v.type}" memerlukan minimal 2 elemen kunci; slide dirender tanpa visual.` });
    return kosong();
  }
  if ((v.type === 'context-scene' || v.type === 'case-study') && !v.subject) {
    temuan.push({ kode: 'elemen-kosong', pesan: `Visual "${v.type}" memerlukan subjek/situasi; slide dirender tanpa visual.` });
    return kosong();
  }

  let isi = '';
  let tambahan = '';
  switch (v.type) {
    case 'process': case 'cause-effect': isi = renderUrutan(v, v.type); break;
    case 'timeline': isi = renderLinimasa(v); break;
    case 'data-chart': isi = renderGrafik(v); break;
    case 'comparison': {
      const r = renderPerbandingan(v); isi = r.html;
      if (r.dipindah) temuan.push({ kode: 'dipindah-ke-teks', pesan: 'Relasi perbandingan tidak berbentuk "Kriteria | nilai A | nilai B"; hanya opsi yang ditampilkan, tanpa mengarang nilai.' });
      break;
    }
    case 'worked-example': isi = renderContohTerselesaikan(v); break;
    case 'case-study': isi = renderKasus(v); break;
    case 'context-scene': isi = renderKonteks(v); break;
    case 'icon-motion': isi = renderIkonMotion(v); break;
    case 'anatomy': case 'concept-map': {
      const { tepi, tidakDikenal } = parseRelasi(v.relationships, v.keyElements);
      if (tidakDikenal.length) temuan.push({ kode: 'relasi-tidak-dikenal', pesan: `${tidakDikenal.length} relasi tidak digambar karena bukan bentuk "A -> B : keterangan" atau nama elemennya tidak cocok; relasi ditampilkan sebagai teks.` });
      if (v.keyElements.length > 6) {
        isi = `<ol class="vsteps">${v.keyElements.map((e) => `<li><span class="vlangkah">${escapeHtml(e)}</span></li>`).join('')}</ol>`;
        temuan.push({ kode: 'dipindah-ke-teks', pesan: 'Lebih dari 6 elemen: ditampilkan sebagai daftar bernomor agar label tetap terbaca.' });
      } else {
        isi = renderGraf(v, tepi);
      }
      tambahan = tidakDikenal.length ? `<ul class="vrel">${tidakDikenal.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>` : '';
      break;
    }
  }

  const relasiTeks = (v.type === 'process' || v.type === 'cause-effect' || v.type === 'timeline') && v.relationships.length
    ? `<ul class="vrel">${v.relationships.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>` : '';
  const legenda = (v.type === 'process' || v.type === 'cause-effect') && v.labels.length
    ? `<p class="vleg">${v.labels.map((l) => `<span class="vchip">${escapeHtml(l)}</span>`).join('')}</p>` : '';
  const grafSumber = v.type === 'data-chart' ? `<p class="vcat">Sumber: ${escapeHtml(v.source)}. Satuan: ${escapeHtml(v.unit)}.</p>` : '';
  const catatan = v.accuracyNotes?.length ? `<p class="vcat"><b>Catatan akurasi:</b> ${v.accuracyNotes.map(escapeHtml).join(' ')}</p>` : '';
  const html = `<figure class="vz" data-visual="${escapeHtml(v.type)}">${isi}${tambahan}${relasiTeks}${legenda}${grafSumber}<figcaption>${escapeHtml(v.purpose)}${catatan}</figcaption></figure>`;
  return { html, temuan, instruksi };
}

/** CSS komponen visual. Memakai variabel warna deck (#ax) dan nilai cadangan; kontras gelap di atas terang. */
export const CSS_VISUAL = String.raw`
#ax .vz{margin:10px auto;max-width:560px;width:100%}
#ax .vm-scene{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;padding:16px;background:rgba(255,255,255,.72);border:2px solid var(--k);border-radius:18px}
#ax .vm-item{min-width:90px;max-width:160px;flex:1 1 100px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:112px;padding:12px;border:2px solid var(--k);border-radius:15px;background:#fff;text-align:center;animation:vm-float 3s ease-in-out infinite;animation-delay:calc(var(--vm-i)*.18s)}
#ax .vm-item span{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--y);font-size:25px;font-weight:900}
#ax .vm-ar{font-size:1.6em;font-weight:900;opacity:.7}
#ax .vm-cycle .vm-item{border-radius:50px;background:#effcfb}#ax .vm-wave .vm-item span{animation:vm-pulse 1s ease-in-out infinite}#ax .vm-eco .vm-item span{background:#d9f99d}#ax .vm-science .vm-item span{background:#ddd6fe}
@keyframes vm-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes vm-pulse{50%{transform:scale(1.18)}}
@media(prefers-reduced-motion:reduce){#ax .vm-item,#ax .vm-wave .vm-item span{animation:none}}
#ax .vz svg.vs{display:block;width:100%;height:auto;max-width:100%}
#ax .vz .vn{fill:#fff;stroke:var(--k,#1d1b2f);stroke-width:3}
#ax .vz .vd{fill:var(--t,#4ecdc4)}
#ax .vz .vb{fill:var(--y,#ffd23f);stroke:var(--k,#1d1b2f);stroke-width:2}
#ax .vz .ve{fill:#fff;stroke:var(--k,#1d1b2f);stroke-width:1.5}
#ax .vz .vl{stroke:var(--k,#1d1b2f);stroke-width:3;fill:none}
#ax .vz .vm{fill:var(--k,#1d1b2f)}
#ax .vz .vt{font:700 17px/1 "Trebuchet MS",Verdana,sans-serif;fill:var(--k,#1d1b2f)}
#ax .vz .vq{font-size:14px}#ax .vz .vk{font-size:13px;font-weight:600}#ax .vz .vr{font-size:13px;letter-spacing:.04em}
#ax .vz figcaption{font-size:.85em;margin-top:6px}
#ax .vz .vcat{font-size:.82em;margin:4px 0 0;border-left:4px solid var(--y,#ffd23f);padding-left:8px}
#ax .vz .vrel{margin:6px 0 0;padding-left:1.2em;font-size:.88em}
#ax .vz .vleg{margin:6px 0 0}
#ax .vz .vchip{display:inline-block;border:2px solid var(--k,#1d1b2f);border-radius:999px;padding:1px 10px;margin:2px 4px 2px 0;font-weight:700;font-size:.85em;background:#fff}
#ax .vz .vtab{overflow-x:auto}
#ax .vz .vtab caption{text-align:left;font-weight:800;padding:4px 0}
#ax .vz .vgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
#ax .vz .vcard{background:#fff;border:3px solid var(--k,#1d1b2f);border-radius:16px;padding:10px 12px}
#ax .vz .vsteps{margin:6px 0 0;padding-left:1.4em}#ax .vz .vsteps li{margin:6px 0}
#ax .vz .vlangkah{display:block;font-weight:800}#ax .vz .valasan{display:block;font-size:.88em}
#ax .vz :focus-visible{outline:3px solid var(--k,#1d1b2f);outline-offset:2px}
@media (max-width:520px){#ax .vz{max-width:100%}}
@media print{#ax .vz{break-inside:avoid}}
`;
