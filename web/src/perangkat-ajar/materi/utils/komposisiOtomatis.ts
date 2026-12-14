/**
 * Susun slide instruksional dari slide yang ada (opt-in, lewat tombol di editor).
 * Hanya menambah role, layout, dan visual proses dari butir tulisan guru. `judul` dan `isi` tidak diubah,
 * sehingga audio, editor lama, dan ekspor tetap sama. Slide soal dan slide yang sudah punya role dilewati.
 */
import type { PetaKonsep } from '../types';
import type { Slide } from './materiHtml';
import { pilihLayout, roleDariLegacy, SLIDE_SCHEMA_VERSION, type SlideRole } from './slideModel';
import { normalisasiVisual, type VisualInstruction } from './visualRegistry';

const JUDUL_PROSES = /\b(langkah|prosedur|proses|alur|tahap|tahapan|cara kerja)\b/i;

function roleSlide(s: Slide): SlideRole {
  // Judul pada bagian materi lebih spesifik daripada label bagiannya.
  if (s.bagian !== 'materi') return roleDariLegacy(s);
  const r = roleDariLegacy({ judul: s.judul });
  return r === 'explanation' ? 'concept' : r;
}

/** Diagram proses hanya bila judul menyatakan urutan dan butirnya 3–8 baris pendek (tidak dipotong, tidak dikarang). */
function visualProses(s: Slide): VisualInstruction | undefined {
  const butir = s.isi.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (butir.length < 3 || butir.length > 8 || butir.some((b) => b.length > 80 || b.includes('|'))) return undefined;
  const v = normalisasiVisual({
    type: 'process', purpose: `Menunjukkan urutan: ${s.judul}`, subject: s.judul, keyElements: butir,
    relationships: [], labels: [], visualEmphasis: '', context: '', layout: '',
    altText: `Urutan ${s.judul}: ${butir.map((b, i) => `${i + 1}. ${b}`).join('; ')}`,
  }).instruksi;
  return v.type === 'none' ? undefined : v;
}

export function susunInstruksional(slides: Slide[], peta?: PetaKonsep): { slides: Slide[]; diubah: number; visual: number } {
  let diubah = 0; let visual = 0;
  const hasil = slides.map((s) => {
    if (s.kind === 'soal' || s.role) return s;
    const role = roleSlide(s);
    const v = s.visualIntent ?? (role === 'process' && JUDUL_PROSES.test(s.judul) ? visualProses(s) : undefined);
    // Tujuan diturunkan dari konsep yang sudah dikaitkan guru, tidak ditebak dari teks.
    const idKonsep = [...(s.conceptIds ?? []), ...(s.conceptId ? [s.conceptId] : [])];
    const tujuan = Array.from(new Set((peta?.konsep ?? []).filter((k) => idKonsep.includes(k.id)).flatMap((k) => k.tujuanIds ?? [])));
    diubah++; if (v && !s.visualIntent) visual++;
    return { ...s, schemaVersion: SLIDE_SCHEMA_VERSION, role, layout: pilihLayout(role, v), ...(tujuan.length && !s.objectiveIds?.length ? { objectiveIds: tujuan } : {}), ...(v ? { visualIntent: v } : {}) };
  });
  return { slides: hasil, diubah, visual };
}

/** Baca baris "Label ; angka" (koma desimal diterima). Baris yang tidak terbaca dikembalikan agar guru memperbaikinya. */
export function bacaDataGrafik(teks: string): { data: { label: string; value: number }[]; salah: string[] } {
  const data: { label: string; value: number }[] = []; const salah: string[] = [];
  for (const l of teks.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) {
    const m = /^(.+?)\s*[;|\t]\s*(-?\d+(?:[.,]\d+)?)$/.exec(l);
    if (m) data.push({ label: m[1].trim(), value: Number(m[2].replace(',', '.')) });
    else salah.push(l);
  }
  return { data, salah };
}
