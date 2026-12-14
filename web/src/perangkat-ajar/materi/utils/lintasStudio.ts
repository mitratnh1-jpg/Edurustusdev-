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
