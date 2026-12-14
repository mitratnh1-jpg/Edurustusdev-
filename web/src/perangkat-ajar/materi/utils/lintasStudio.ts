/**
 * Wave 8 (tahap awal): satu sumber tujuan, konsep, dan bukti belajar (peta konsep) dipakai ulang di Worksheet Studio
 * lewat format Markdown yang sudah didukung studio itu. Data inti tidak disalin ke penyimpanan lain.
 */
import type { PromptFormData } from '../types';

/** Satu baris aman: tanpa ganti baris dan tanpa awalan yang dibaca studio sebagai perintah. */
const satu = (v: unknown): string => String(v ?? '').replace(/\s+/g, ' ').replace(/\*\*/g, '').replace(/^[\s@#>]+/, '').trim();

export function lembarKerjaMarkdown(data: PromptFormData, jenis: 'lkpd' | 'jobsheet'): string {
  const tujuan = (data.petaKonsep?.tujuan ?? []).filter((t) => satu(t.pernyataan));
  if (!tujuan.length) return '';
  const konsep = data.petaKonsep?.konsep ?? [];
  const out = [`# ${jenis === 'jobsheet' ? 'Job Sheet' : 'Lembar Kerja'}: ${satu(data.topikMateri) || 'Materi'}`];
  if (satu(data.mataPelajaran)) out.push(`Mata Pelajaran: ${satu(data.mataPelajaran)}`);
  tujuan.forEach((t, i) => {
    const terkait = konsep.filter((k) => (k.tujuanIds ?? []).includes(t.id));
    out.push('', `## Tujuan ${i + 1}`, '@text', satu(t.pernyataan));
    if (jenis === 'lkpd') {
      terkait.forEach((k) => out.push('', `@essay Jelaskan konsep ${satu(k.judul)} dengan contohmu sendiri.`));
    }
    if (satu(t.buktiBelajar)) out.push('', `@essay Tunjukkan bukti belajar: ${satu(t.buktiBelajar)}`);
    const kriteria = (t.kriteria ?? []).map(satu).filter(Boolean);
    if (kriteria.length) out.push('', '@checklist Kriteria keberhasilan', ...kriteria.map((k) => `- ${k}`));
  });
  return out.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Wave 8 lanjutan: Assessment Studio, RPP, dan pembaruan dua arah Worksheet Studio
// ---------------------------------------------------------------------------

/** Bentuk yang dibaca Assessment Studio (impor JSON). Sengaja dideklarasikan lokal: tidak mengimpor modul studio lain. */
export interface ButirKisiKisi {
  no: number; elemen: string; capaianPembelajaran: string; ipk: string; materi: string; indikatorSoal: string;
  bentukTes: string; levelKognitif: 'L1 (LOTS)' | 'L2 (MOTS)' | 'L3 (HOTS)';
  deepLearningDimension: 'Mindful Learning' | 'Meaningful Learning' | 'Joyful Learning';
  tingkatKesukaran: 'Mudah' | 'Sedang' | 'HOTS / Sukar';
}

const KATA_L1 = /\b(menyebut(?:kan)?|mengidentifikasi|mengenali|mendaftar|menunjukkan|menamai|menyatakan|mengingat|mencocokkan)\b/i;
const KATA_L3 = /\b(menganalisis|mengevaluasi|merancang|mencipta(?:kan)?|menyimpulkan|mengkritisi|memecahkan|merumuskan|menilai|menyusun strategi|membuktikan)\b/i;

/** Usulan level dari kata kerja tujuan yang tertulis; hanya usulan, guru memeriksa di Assessment Studio. */
export function usulLevel(tujuan: string): ButirKisiKisi['levelKognitif'] {
  if (KATA_L3.test(tujuan)) return 'L3 (HOTS)';
  if (KATA_L1.test(tujuan)) return 'L1 (LOTS)';
  return 'L2 (MOTS)';
}

export interface HasilKisiKisi { masterList: ButirKisiKisi[]; peringatan: string[] }

/** Satu baris kisi-kisi per tujuan terukur. Tidak ada soal, stimulus, atau angka yang dikarang. */
export function kisiKisiAsesmen(data: PromptFormData): HasilKisiKisi {
  const peta = data.petaKonsep;
  const peringatan: string[] = [];
  const tujuan = (peta?.tujuan ?? []).filter((t) => satu(t.pernyataan));
  if (!tujuan.length) return { masterList: [], peringatan: ['Belum ada tujuan di peta konsep.'] };
  const konsep = peta?.konsep ?? [];
  const masterList = tujuan.map((t, i): ButirKisiKisi => {
    const terkait = konsep.filter((k) => (k.tujuanIds ?? []).includes(t.id));
    const level = usulLevel(`${t.tindakanTeramati} ${t.pernyataan}`);
    if (!satu(t.buktiBelajar)) peringatan.push(`Tujuan ${i + 1}: bukti belajar belum diisi; indikator soal memakai pernyataan tujuan.`);
    if (!terkait.length) peringatan.push(`Tujuan ${i + 1}: belum ada konsep terkait; kolom materi memakai topik.`);
    const aksi = satu(t.tindakanTeramati) || satu(t.pernyataan);
    return {
      no: i + 1,
      elemen: satu(data.topikMateri) || 'Materi',
      capaianPembelajaran: satu(peta?.capaianAkhir),
      ipk: satu(t.pernyataan),
      materi: terkait.map((k) => satu(k.judul)).join('; ') || satu(data.topikMateri),
      indikatorSoal: `Murid dapat ${aksi}${(t.kriteria ?? []).length ? ` (kriteria: ${(t.kriteria ?? []).map(satu).filter(Boolean).join('; ')})` : ''}.`,
      bentukTes: 'Pilihan Ganda',
      levelKognitif: level,
      deepLearningDimension: 'Meaningful Learning',
      tingkatKesukaran: level === 'L1 (LOTS)' ? 'Mudah' : level === 'L3 (HOTS)' ? 'HOTS / Sukar' : 'Sedang',
    };
  });
  peringatan.push('Level kognitif, bentuk tes, dimensi, dan kesukaran adalah usulan dari kata kerja tujuan; periksa dan ubah di Assessment Studio.');
  return { masterList, peringatan };
}

/** JSON yang dapat diimpor lewat tombol Impor di Assessment Studio (hanya data master; soal tidak diubah). */
export function kisiKisiJson(data: PromptFormData): string {
  const h = kisiKisiAsesmen(data);
  return h.masterList.length ? JSON.stringify({ masterList: h.masterList, soalList: [], version: 'lesson-planner-wave8' }, null, 2) : '';
}

// ---- Keterlacakan terhadap RPP (hanya membaca; RPP tidak diubah) ----

const kata = (s: string): Set<string> => new Set(satu(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(' ').filter((w) => w.length > 2));
export function kemiripan(a: string, b: string): number {
  const x = kata(a); const y = kata(b); if (!x.size || !y.size) return 0;
  let irisan = 0; x.forEach((w) => { if (y.has(w)) irisan++; });
  return irisan / (x.size + y.size - irisan);
}

export interface TemuanRpp { jenis: 'tp-rpp-tanpa-tujuan' | 'tujuan-tanpa-tp-rpp'; teks: string; dampak: string; tindakan: string }
const AMBANG_COCOK = 0.4;

/** Bandingkan TP/ATP pada RPP dengan tujuan peta konsep. Tidak mengubah atau menghapus data mana pun. */
export function periksaKeterlacakanRpp(tpRpp: string[], data: Pick<PromptFormData, 'petaKonsep'>): TemuanRpp[] {
  const tujuan = (data.petaKonsep?.tujuan ?? []).map((t) => satu(t.pernyataan)).filter(Boolean);
  const tps = tpRpp.map(satu).filter(Boolean);
  const out: TemuanRpp[] = [];
  if (!tujuan.length || !tps.length) return out;
  tps.forEach((tp) => {
    if (!tujuan.some((t) => kemiripan(tp, t) >= AMBANG_COCOK)) {
      out.push({ jenis: 'tp-rpp-tanpa-tujuan', teks: tp, dampak: 'TP di RPP belum punya tujuan, aktivitas, dan bukti belajar di materi.', tindakan: 'Tambahkan tujuan terukur yang sesuai di Peta Konsep, atau ubah TP RPP bila memang tidak dipelajari.' });
    }
  });
  tujuan.forEach((t) => {
    if (!tps.some((tp) => kemiripan(tp, t) >= AMBANG_COCOK)) {
      out.push({ jenis: 'tujuan-tanpa-tp-rpp', teks: t, dampak: 'Tujuan materi tidak tercantum pada TP RPP sehingga dokumen perencanaan dan materi berbeda arah.', tindakan: 'Sesuaikan rumusan dengan TP RPP, atau catat bahwa ini tujuan tambahan.' });
    }
  });
  return out;
}

// ---- Pembaruan dua arah ke Worksheet Studio lewat localStorage satu asal (bukan salinan data inti) ----

export const KUNCI_HANDOFF = 'edu.handoff.lp';
export interface HandoffUnit { judul: string; stamp: string; lkpd: string; jobsheet: string }
export interface HandoffBerkas { v: 1; units: Record<string, HandoffUnit> }
const MAKS_UNIT = 10; const MAKS_MD = 40000;

export function bacaHandoff(mentah: string | null): HandoffBerkas {
  try {
    const j = mentah ? JSON.parse(mentah) : null;
    if (j && j.v === 1 && j.units && typeof j.units === 'object') return j as HandoffBerkas;
  } catch { /* rusak: mulai baru */ }
  return { v: 1, units: {} };
}

/** Perbarui hanya unit ini. Stamp berubah hanya bila isi berubah, agar Worksheet Studio tahu ada pembaruan nyata. */
export function gabungHandoff(lama: HandoffBerkas, unitKey: string, judul: string, data: PromptFormData, waktu = new Date().toISOString()): HandoffBerkas {
  const lkpd = lembarKerjaMarkdown(data, 'lkpd').slice(0, MAKS_MD);
  const jobsheet = lembarKerjaMarkdown(data, 'jobsheet').slice(0, MAKS_MD);
  const units = { ...lama.units };
  if (!lkpd && !jobsheet) { delete units[unitKey]; return { v: 1, units }; }
  const ada = units[unitKey];
  if (ada && ada.lkpd === lkpd && ada.jobsheet === jobsheet && ada.judul === satu(judul)) return lama;
  units[unitKey] = { judul: satu(judul).slice(0, 120), stamp: waktu, lkpd, jobsheet };
  const kunci = Object.keys(units).sort((a, b) => units[b].stamp.localeCompare(units[a].stamp)).slice(0, MAKS_UNIT);
  return { v: 1, units: Object.fromEntries(kunci.map((k) => [k, units[k]])) };
}
