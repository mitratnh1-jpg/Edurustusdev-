/**
 * Model slide instruksional (Wave 6A/6B).
 *
 * Aditif: model `Slide` lama (judul, isi, gambar, video, warna, conceptId, conceptIds) tetap berlaku. Properti baru
 * bersifat opsional dan diberi `schemaVersion: 2`. Adapter dua arah menjaga ekspor dan editor lama tetap bekerja;
 * `isi` selalu terisi sebagai cadangan (fallback) untuk renderer yang belum dimigrasikan.
 */
import { aturanPemeriksa } from './aturanSlide';
import type { Slide } from './materiHtml';
import { normalisasiVisual, type TemuanVisual, type VisualInstruction } from './visualRegistry';

export const SLIDE_SCHEMA_VERSION = 2 as const;

export type SlideRole =
  | 'hook' | 'context' | 'concept' | 'explanation'
  | 'process' | 'comparison' | 'case-study'
  | 'worked-example' | 'diagram' | 'practice'
  | 'assessment' | 'reflection' | 'summary';

export type SlideLayout =
  | 'hero' | 'split' | 'reading' | 'process' | 'comparison'
  | 'case-study' | 'diagram' | 'worked-example'
  | 'quiz' | 'reflection' | 'summary'
  | 'procedure' | 'checklist';

export const SLIDE_ROLES: SlideRole[] = [
  'hook', 'context', 'concept', 'explanation', 'process', 'comparison', 'case-study',
  'worked-example', 'diagram', 'practice', 'assessment', 'reflection', 'summary',
];
export const SLIDE_LAYOUTS: SlideLayout[] = [
  'hero', 'split', 'reading', 'process', 'comparison', 'case-study', 'diagram', 'worked-example',
  'quiz', 'reflection', 'summary', 'procedure', 'checklist',
];

export const NAMA_ROLE: Record<SlideRole, string> = {
  hook: 'Pemantik', context: 'Konteks & tujuan', concept: 'Konsep', explanation: 'Penjelasan / mekanisme',
  process: 'Proses', comparison: 'Perbandingan', 'case-study': 'Studi kasus', 'worked-example': 'Contoh terselesaikan',
  diagram: 'Diagram komponen', practice: 'Latihan', assessment: 'Asesmen', reflection: 'Refleksi', summary: 'Rangkuman',
};
export const NAMA_LAYOUT: Record<SlideLayout, string> = {
  hero: 'Pembuka (hero)', split: 'Teks + visual', reading: 'Bacaan (paragraf rapi)', process: 'Proses', comparison: 'Perbandingan', 'case-study': 'Studi kasus',
  diagram: 'Diagram / anatomi', 'worked-example': 'Contoh terselesaikan', quiz: 'Latihan / kuis', reflection: 'Refleksi',
  summary: 'Rangkuman', procedure: 'Prosedur kerja', checklist: 'Daftar periksa',
};

export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'reading'; heading?: string; paragraphs: string[]; source?: string }
  | { type: 'audio'; label: string; text: string; language?: string; kind?: 'vocabulary' | 'listening'; phonetic?: string; meaning?: string; hideTranscript?: boolean }
  | { type: 'bullets'; items: string[] }
  | { type: 'term'; term: string; definition: string }
  | { type: 'steps'; items: string[] }
  | { type: 'question'; prompt: string; options?: string[]; answerNote?: string }
  | { type: 'callout'; tone: 'info' | 'warning' | 'safety'; text: string };

export interface InteractionSpec {
  type: 'poll' | 'think-pair-share' | 'predict' | 'retrieval' | 'discussion' | 'none';
  prompt?: string;
}

export interface InstructionalSlide {
  id: string;
  role: SlideRole;
  layout: SlideLayout;
  title: string;
  keyMessage: string;
  objectiveIds: string[];
  conceptIds: string[];
  content: ContentBlock[];
  visualIntent?: VisualInstruction;
  contextReference?: string;
  interaction?: InteractionSpec;
  speakerNotes?: string;
  sourceNotes?: string[];
}

export const BATAS_SLIDE = {
  slide: 40, blok: 8, item: 8, teks: 600, judul: 120, pesanUtama: 200, catatan: 1200, sumber: 6,
} as const;

// ---------------------------------------------------------------------------
// Pemilihan layout (aturan 6.3, deterministik)
// ---------------------------------------------------------------------------

/** Layout yang sah per role; elemen pertama = bawaan. Dipakai editor untuk menawarkan opsi sesuai tipe konten. */
export const LAYOUT_PER_ROLE: Record<SlideRole, SlideLayout[]> = {
  hook: ['hero', 'split'],
  context: ['hero', 'reading', 'split', 'case-study'],
  concept: ['split', 'reading', 'summary', 'hero'],
  explanation: ['split', 'reading', 'process', 'diagram'],
  process: ['process', 'procedure', 'split'],
  comparison: ['comparison', 'split'],
  'case-study': ['case-study', 'reading', 'split'],
  'worked-example': ['worked-example', 'procedure'],
  diagram: ['diagram', 'split'],
  practice: ['quiz', 'checklist', 'worked-example'],
  assessment: ['quiz', 'case-study'],
  reflection: ['reflection', 'summary'],
  summary: ['summary', 'split'],
};

export const layoutUntukRole = (role: SlideRole): SlideLayout[] => LAYOUT_PER_ROLE[role] ?? ['split'];

export function pilihLayout(role: SlideRole, visual?: VisualInstruction, content: ContentBlock[] = []): SlideLayout {
  if (visual && visual.type !== 'none') {
    const peta: Partial<Record<VisualInstruction['type'], SlideLayout>> = {
      process: 'process', 'cause-effect': 'process', timeline: 'process', comparison: 'comparison',
      anatomy: 'diagram', 'concept-map': 'diagram', 'worked-example': 'worked-example', 'case-study': 'case-study',
      'context-scene': 'split', 'data-chart': 'split', 'icon-motion': 'split',
    };
    const kandidat = peta[visual.type];
    if (kandidat && (LAYOUT_PER_ROLE[role] ?? []).includes(kandidat)) return kandidat;
  }
  if (content.some((b) => b.type === 'reading') && (LAYOUT_PER_ROLE[role] ?? []).includes('reading')) return 'reading';
  if (role === 'practice' && content.some((b) => b.type === 'steps')) return 'worked-example';
  return layoutUntukRole(role)[0];
}

export const layoutSah = (role: SlideRole, layout: SlideLayout): boolean => layoutUntukRole(role).includes(layout);

// ---------------------------------------------------------------------------
// Adapter legacy <-> instruksional
// ---------------------------------------------------------------------------

const baris = (isi: string): string[] => String(isi || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const potong = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const idKonsepDari = (s: Pick<Slide, 'conceptId' | 'conceptIds'>): string[] => Array.from(new Set([...(s.conceptIds || []), ...(s.conceptId ? [s.conceptId] : [])]));

export function roleDariLegacy(s: Pick<Slide, 'bagian' | 'kind' | 'judul'>): SlideRole {
  if (s.kind === 'soal' || s.bagian === 'soal') return 'practice';
  switch (s.bagian) {
    case 'tujuan': return 'context';
    case 'apersepsi': return 'hook';
    case 'materi': return 'concept';
  }
  const j = (s.judul || '').toLowerCase();
  if (/refleksi/.test(j)) return 'reflection';
  if (/rangkuman|kesimpulan|ringkasan/.test(j)) return 'summary';
  if (/bandingkan|perbedaan|perbandingan/.test(j)) return 'comparison';
  if (/langkah|prosedur|proses|alur/.test(j)) return 'process';
  if (/contoh/.test(j)) return 'worked-example';
  if (/kasus/.test(j)) return 'case-study';
  return 'explanation';
}

/** Ubah slide lama menjadi bentuk instruksional tanpa mengubah slide asal. */
export function legacySlideToInstructionalSlide(s: Slide): InstructionalSlide {
  const role = s.role && SLIDE_ROLES.includes(s.role) ? s.role : roleDariLegacy(s);
  const lines = baris(s.isi);
  const content: ContentBlock[] = s.content?.length
    ? s.content
    : s.kind === 'soal'
      ? lines.map((l) => ({ type: 'question' as const, prompt: l.split('|')[0].trim() }))
      : lines.length ? [{ type: 'bullets', items: lines.slice(0, BATAS_SLIDE.item * 4).map((l) => potong(l, BATAS_SLIDE.teks)) }] : [];
  const visual = s.visualIntent;
  const layout = s.layout && SLIDE_LAYOUTS.includes(s.layout) && layoutSah(role, s.layout) ? s.layout : pilihLayout(role, visual, content);
  return {
    id: s.id,
    role,
    layout,
    title: s.judul,
    keyMessage: s.keyMessage || potong((lines[0] || '').replace(/^[^:]{1,30}:\s+/, ''), BATAS_SLIDE.pesanUtama),
    objectiveIds: s.objectiveIds ? [...s.objectiveIds] : [],
    conceptIds: idKonsepDari(s),
    content,
    visualIntent: visual,
    speakerNotes: s.speakerNotes,
    sourceNotes: s.sourceNotes,
  };
}

/** Ratakan blok konten menjadi baris `isi` lama (cadangan untuk renderer/editor lama). */
export function ratakanBlok(content: ContentBlock[]): string {
  const out: string[] = [];
  for (const b of content) {
    switch (b.type) {
      case 'text': out.push(b.text); break;
      case 'reading': if (b.heading) out.push(b.heading); out.push(...b.paragraphs); if (b.source) out.push(`Sumber: ${b.source}`); break;
      case 'audio': out.push(`${b.label}: ${b.text}`); break;
      case 'bullets': case 'steps': out.push(...b.items); break;
      case 'term': out.push(`${b.term}: ${b.definition}`); break;
      case 'question': out.push([b.prompt, ...(b.options || []).map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`)].join(' | ')); break;
      case 'callout': out.push(`${b.tone === 'safety' ? 'K3' : b.tone === 'warning' ? 'Perhatian' : 'Catatan'}: ${b.text}`); break;
    }
  }
  return out.map((l) => l.replace(/\r?\n/g, ' ').trim()).filter(Boolean).join('\n');
}

/**
 * Adapter balik: tulis hasil instruksional ke bentuk Slide (properti lama tetap ada). `dasar` membawa gambar, video,
 * warna, bagian, kind, dan no dari slide asal agar tidak ada penyesuaian lokal guru yang hilang.
 */
export function instructionalSlideToLegacy(is: InstructionalSlide, dasar: Partial<Slide> = {}): Slide {
  const isi = ratakanBlok(is.content) || dasar.isi || '';
  const conceptIds = [...is.conceptIds];
  return {
    ...dasar,
    id: is.id,
    judul: is.title,
    isi,
    conceptId: conceptIds[0] ?? dasar.conceptId,
    conceptIds: conceptIds.length ? conceptIds : dasar.conceptIds,
    schemaVersion: SLIDE_SCHEMA_VERSION,
    role: is.role,
    layout: is.layout,
    keyMessage: is.keyMessage,
    objectiveIds: [...is.objectiveIds],
    content: is.content,
    visualIntent: is.visualIntent,
    speakerNotes: is.speakerNotes,
    sourceNotes: is.sourceNotes,
  };
}

/** Naikkan slide lama ke schemaVersion 2 (idempoten; properti lama dipertahankan). */
export function naikkanSlide(s: Slide): Slide {
  if (s.schemaVersion === SLIDE_SCHEMA_VERSION && s.role && s.layout) return s;
  return instructionalSlideToLegacy(legacySlideToInstructionalSlide(s), s);
}

export const naikkanSemuaSlide = (list: Slide[]): Slide[] => list.map(naikkanSlide);

// ---------------------------------------------------------------------------
// Normalisasi keluaran AI (data tidak tepercaya)
// ---------------------------------------------------------------------------

export interface KonteksNormalisasi {
  objectiveIds: string[];
  conceptIds: string[];
}

export interface TemuanNormalisasi {
  slideId: string;
  kode: 'role-diperbaiki' | 'layout-diperbaiki' | 'id-tidak-dikenal' | 'dipangkas' | 'blok-dibuang' | 'judul-kosong' | 'visual' | 'duplikat-id';
  pesan: string;
}

export interface HasilNormalisasi {
  slides: InstructionalSlide[];
  temuan: TemuanNormalisasi[];
  visual: { slideId: string; temuan: TemuanVisual[] }[];
}

const str = (v: unknown, maks: number): string => (typeof v === 'string' ? potong(v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim(), maks) : '');
const strList = (v: unknown, maksItem: number, maksTeks: number): string[] => (Array.isArray(v) ? v.map((x) => str(x, maksTeks)).filter(Boolean).slice(0, maksItem) : []);

function normalisasiBlok(raw: unknown): ContentBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Record<string, unknown>;
  switch (b.type) {
    case 'text': { const t = str(b.text, BATAS_SLIDE.teks); return t ? { type: 'text', text: t } : null; }
    case 'reading': { const paragraphs = strList(b.paragraphs, 8, 1800); const single = str(b.text, 4000); const ps = paragraphs.length ? paragraphs : single.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean).slice(0, 8); return ps.length ? { type: 'reading', ...(str(b.heading, 120) ? { heading: str(b.heading, 120) } : {}), paragraphs: ps, ...(str(b.source, 160) ? { source: str(b.source, 160) } : {}) } : null; }
    case 'audio': { const text = str(b.text, BATAS_SLIDE.teks); if (!text) return null; const kind = b.kind === 'vocabulary' ? 'vocabulary' : 'listening'; return { type: 'audio', label: str(b.label, 80) || (kind === 'vocabulary' ? 'Vocabulary' : 'Listening'), text, kind, ...(str(b.language, 20) ? { language: str(b.language, 20) } : {}), ...(str(b.phonetic, 80) ? { phonetic: str(b.phonetic, 80) } : {}), ...(str(b.meaning, 160) ? { meaning: str(b.meaning, 160) } : {}), hideTranscript: typeof b.hideTranscript === 'boolean' ? b.hideTranscript : kind === 'listening' }; }
    case 'bullets': { const items = strList(b.items, BATAS_SLIDE.item, BATAS_SLIDE.teks); return items.length ? { type: 'bullets', items } : null; }
    case 'steps': { const items = strList(b.items, BATAS_SLIDE.item, BATAS_SLIDE.teks); return items.length ? { type: 'steps', items } : null; }
    case 'term': { const term = str(b.term, 80); const definition = str(b.definition, BATAS_SLIDE.teks); return term && definition ? { type: 'term', term, definition } : null; }
    case 'question': {
      const prompt = str(b.prompt, BATAS_SLIDE.teks); if (!prompt) return null;
      const options = strList(b.options, 6, 200); const answerNote = str(b.answerNote, BATAS_SLIDE.teks);
      return { type: 'question', prompt, ...(options.length ? { options } : {}), ...(answerNote ? { answerNote } : {}) };
    }
    case 'callout': {
      const text = str(b.text, BATAS_SLIDE.teks); if (!text) return null;
      const tone = b.tone === 'warning' || b.tone === 'safety' ? b.tone : 'info';
      return { type: 'callout', tone, text };
    }
    default: return null;
  }
}

/**
 * Validasi dan normalisasi array slide dari AI. Tidak membuang data secara diam-diam: setiap perbaikan, pemangkasan,
 * dan ID tak dikenal dicatat pada `temuan`. Role/layout tidak sah diperbaiki sekali secara deterministik.
 */
export function normalisasiSlideInstruksional(raw: unknown, ctx: KonteksNormalisasi): HasilNormalisasi {
  const temuan: TemuanNormalisasi[] = []; const visual: HasilNormalisasi['visual'] = []; const slides: InstructionalSlide[] = [];
  const daftar = Array.isArray(raw) ? raw : [];
  if (daftar.length > BATAS_SLIDE.slide) temuan.push({ slideId: '', kode: 'dipangkas', pesan: `${daftar.length} slide dipangkas menjadi ${BATAS_SLIDE.slide}.` });
  const objSet = new Set(ctx.objectiveIds); const konSet = new Set(ctx.conceptIds); const dipakai = new Set<string>();
  daftar.slice(0, BATAS_SLIDE.slide).forEach((item, i) => {
    const r = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    let id = str(r.id, 60).replace(/[^A-Za-z0-9_-]/g, '') || `slide-${i + 1}`;
    if (dipakai.has(id)) { temuan.push({ slideId: id, kode: 'duplikat-id', pesan: `ID slide "${id}" ganda; diganti otomatis.` }); id = `${id}-${i + 1}`; }
    dipakai.add(id);
    let role = r.role as SlideRole;
    if (!SLIDE_ROLES.includes(role)) {
      role = 'explanation';
      temuan.push({ slideId: id, kode: 'role-diperbaiki', pesan: `Role slide tidak dikenal; dipakai "explanation". Periksa dan ubah di editor.` });
    }
    const content = (Array.isArray(r.content) ? r.content : []).slice(0, BATAS_SLIDE.blok).map(normalisasiBlok).filter((b): b is ContentBlock => !!b);
    const jumlahBlokAsli = Array.isArray(r.content) ? r.content.length : 0;
    if (jumlahBlokAsli > BATAS_SLIDE.blok) temuan.push({ slideId: id, kode: 'dipangkas', pesan: `${jumlahBlokAsli} blok konten dipangkas menjadi ${BATAS_SLIDE.blok}.` });
    else if (jumlahBlokAsli > content.length) temuan.push({ slideId: id, kode: 'blok-dibuang', pesan: `${jumlahBlokAsli - content.length} blok konten tidak valid/kosong tidak dimuat.` });

    let vis: VisualInstruction | undefined;
    if (r.visualIntent !== undefined && r.visualIntent !== null) {
      const hasil = normalisasiVisual(r.visualIntent);
      if (hasil.temuan.length) visual.push({ slideId: id, temuan: hasil.temuan });
      if (hasil.instruksi.type !== 'none') vis = hasil.instruksi;
    }
    let layout = r.layout as SlideLayout;
    if (!SLIDE_LAYOUTS.includes(layout) || !layoutSah(role, layout)) {
      if (r.layout !== undefined) temuan.push({ slideId: id, kode: 'layout-diperbaiki', pesan: `Layout "${str(r.layout, 30)}" tidak sesuai role "${role}"; dipilih otomatis.` });
      layout = pilihLayout(role, vis, content);
    }
    const saringId = (v: unknown, sah: Set<string>, nama: string) => {
      const semua = strList(v, 20, 80);
      const dikenal = semua.filter((x) => sah.has(x)); const asing = semua.filter((x) => !sah.has(x));
      if (asing.length) temuan.push({ slideId: id, kode: 'id-tidak-dikenal', pesan: `${nama} tidak dikenal dan tidak dimuat: ${asing.join(', ')}.` });
      return dikenal;
    };
    const title = str(r.title, BATAS_SLIDE.judul);
    if (!title) temuan.push({ slideId: id, kode: 'judul-kosong', pesan: 'Judul slide kosong.' });
    const interaksi = r.interaction && typeof r.interaction === 'object' ? (r.interaction as Record<string, unknown>) : undefined;
    const tipeI = interaksi && ['poll', 'think-pair-share', 'predict', 'retrieval', 'discussion', 'none'].includes(interaksi.type as string) ? (interaksi.type as InteractionSpec['type']) : undefined;
    slides.push({
      id, role, layout, title,
      keyMessage: str(r.keyMessage, BATAS_SLIDE.pesanUtama),
      objectiveIds: saringId(r.objectiveIds, objSet, 'ID tujuan'),
      conceptIds: saringId(r.conceptIds, konSet, 'ID konsep'),
      content,
      ...(vis ? { visualIntent: vis } : {}),
      ...(str(r.contextReference, 300) ? { contextReference: str(r.contextReference, 300) } : {}),
      ...(tipeI && tipeI !== 'none' ? { interaction: { type: tipeI, prompt: str(interaksi?.prompt, 300) || undefined } } : {}),
      ...(str(r.speakerNotes, BATAS_SLIDE.catatan) ? { speakerNotes: str(r.speakerNotes, BATAS_SLIDE.catatan) } : {}),
      ...(strList(r.sourceNotes, BATAS_SLIDE.sumber, 300).length ? { sourceNotes: strList(r.sourceNotes, BATAS_SLIDE.sumber, 300) } : {}),
    });
  });
  return { slides, temuan, visual };
}

/**
 * Ambil potongan JSON dari jawaban AI yang bercampur kalimat pembuka/penutup atau pagar kode ```.
 * Mengembalikan teks dari `{`/`[` pembuka pertama sampai pasangannya (tanda kurung di dalam string diabaikan).
 */
export function ekstrakJsonAI(teks: string): string {
  const t = teks.replace(/^\uFEFF/, '').trim();
  const pagar = /```(?:json|JSON)?\s*\n?([\s\S]*?)```/.exec(t);
  const sumber = pagar && /[{[]/.test(pagar[1]) ? pagar[1] : t;
  const mulai = sumber.search(/[{[]/);
  if (mulai < 0) return sumber.trim();
  const buka = sumber[mulai]; const tutup = buka === '{' ? '}' : ']';
  let dalam = false; let lolos = false; let kedalaman = 0;
  for (let i = mulai; i < sumber.length; i++) {
    const c = sumber[i];
    if (dalam) { if (lolos) lolos = false; else if (c === '\\') lolos = true; else if (c === '"') dalam = false; continue; }
    if (c === '"') { dalam = true; continue; }
    if (c === buka) kedalaman++;
    else if (c === tutup && --kedalaman === 0) return sumber.slice(mulai, i + 1);
  }
  return sumber.slice(mulai).trim(); // tidak seimbang: biarkan JSON.parse melaporkan galatnya
}

/** Perbaikan ringan yang aman, hanya setelah JSON.parse pertama gagal: kutip lengkung dan koma menggantung. */
const perbaikiJsonRingan = (t: string): string =>
  t.replace(/[\u201C\u201D\u201E]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/,\s*([}\]])/g, '$1');

/** Cari array slide: array langsung, {"slides":[...]}, bersarang sampai dua tingkat, atau satu objek slide tunggal. */
function cariArraySlide(j: unknown, kedalaman = 0): unknown[] | null {
  if (Array.isArray(j)) return j;
  if (!j || typeof j !== 'object' || kedalaman > 2) return null;
  const o = j as Record<string, unknown>;
  for (const k of ['slides', 'slide', 'deck', 'daftarSlide']) if (Array.isArray(o[k])) return o[k] as unknown[];
  for (const v of Object.values(o)) { const r = v && typeof v === 'object' && !Array.isArray(v) ? cariArraySlide(v, kedalaman + 1) : null; if (r) return r; }
  if (kedalaman === 0 && Array.isArray(o.content) && typeof o.title === 'string') return [o];
  return null;
}

/** Parse JSON dari AI tanpa melempar galat. Membuang pagar kode ``` bila ada; tidak mencoba memperbaiki struktur lain. */
export function parseKeluaranSlideAI(teksMentah: string, ctx: KonteksNormalisasi): { ok: true; hasil: HasilNormalisasi } | { ok: false; alasan: string } {
  if (typeof teksMentah !== 'string' || !teksMentah.trim()) return { ok: false, alasan: 'Keluaran AI kosong.' };
  if (teksMentah.length > 400_000) return { ok: false, alasan: 'Keluaran AI terlalu besar (maks. 400 KB).' };
  const bersih = ekstrakJsonAI(teksMentah);
  let j: unknown;
  try { j = JSON.parse(bersih); }
  catch (e1) {
    try { j = JSON.parse(perbaikiJsonRingan(bersih)); }
    catch { return { ok: false, alasan: `JSON tidak valid: ${(e1 as Error).message.slice(0, 120)}. Minta AI mengulang jawabannya sebagai JSON saja.` }; }
  }
  const arr = cariArraySlide(j);
  if (!arr) return { ok: false, alasan: 'JSON valid tetapi tidak berisi array slide (diharapkan array atau {"slides": [...]}).' };
  return { ok: true, hasil: normalisasiSlideInstruksional(arr, ctx) };
}

/** Blok prompt: komposisi slide berdasarkan fungsi dan pedagogi visual (tanpa HTML/CSS bebas untuk diagram). */
export function barisSlideVisualPrompt(): string[] {
  return [
    '*KOMPOSISI SLIDE BERDASARKAN FUNGSI BELAJAR*',
    '- Susun slide menurut fungsi instruksional (pemantik, konteks/tujuan, konsep, penjelasan/mekanisme, proses, perbandingan, studi kasus, contoh terselesaikan, diagram komponen, latihan, refleksi, rangkuman), bukan memecah paragraf menjadi kartu seragam.',
    '- Satu slide = satu pesan utama. Jika dua fungsi saling mengganggu, pecah menjadi dua slide. Jangan memakai tata letak yang sama terus-menerus bila fungsi slide berbeda.',
    '*PEDAGOGI VISUAL*',
    '- Untuk setiap slide putuskan apakah ilustrasi benar-benar menambah pemahaman. Jika tidak, tanpa ilustrasi (jangan memaksakan dekorasi).',
    '- Jangan menulis HTML/CSS/SVG bebas untuk diagram. Jangan mengarang komponen, angka, arah aliran, atau struktur teknis yang tidak dapat dipertanggungjawabkan; untuk konteks teknis nyatakan sebagai "diagram prinsip umum" dan minta guru memverifikasi.',
    '*KOMPOSISI SLIDE FLEKSIBEL — TIDAK HARUS POIN-POIN*',
    '- Pilih bentuk konten sesuai konteks: reading untuk cerita/artikel/penjelasan naratif dalam paragraf utuh; audio vocabulary untuk pelafalan kata dan arti; audio listening untuk latihan menyimak; bullets hanya untuk daftar yang memang berupa daftar; steps untuk urutan.',
    '- Jangan mengubah paragraf, dialog, cerita, atau bacaan menjadi bullet. Gunakan {"type":"reading","heading":"...","paragraphs":["Paragraf pertama...","Paragraf kedua..."]} dan layout reading.',
    '- Untuk vocabulary gunakan audio dengan kind vocabulary, label, text, language, phonetic, meaning. Untuk listening gunakan kind listening, text berupa naskah audio, language, hideTranscript true.',
    '- Semua teks pada slide harus langsung dipahami/dikerjakan murid dengan bahasa sederhana dan contoh kontekstual. Jangan menampilkan catatan guru, instruksi mengajar, arahan membuat slide, placeholder, atau ungkapan "guru menjelaskan/meminta" sebagai isi murid.',
    '- Jika memakai pencarian web, gunakan sumber yang benar-benar dibuka dan tepercaya; cantumkan atribusi singkat pada source bacaan. Jangan mengarang fakta atau URL. Jika pencarian tidak tersedia, nyatakan keterbatasan pada catatan verifikasi guru, bukan sebagai klaim kepada murid.',
    '*ATURAN PEMERIKSA OTOMATIS (hasilmu diperiksa aplikasi; semua butir wajib lolos)*',
    ...aturanPemeriksa('json'),
    '*ILUSTRASI IKON & MOTION WEB*',
    '- Bila membantu, gunakan visualIntent type icon-motion, motionScene flow/cycle/wave/dialog/compare/eco/science/growth, keyElements 2–5 elemen dan altText. Jangan menulis HTML, CSS, script, atau SVG mentah.',
    '- Hasil wajib JSON valid berisi slides. Utamakan variasi bentuk slide, keterbacaan murid, dan konten yang siap digunakan; jangan memaksakan semua materi menjadi poin.',
  ];
}
