import type { GradeRecord } from '../types';

export interface HasilNilai {
  formatif: number[];
  rataFormatif: number | null;
  sts: number;
  sas: number;
  jumlahSumatif: number;
  akhirMentah: number;
  akhir: number;
}

const angka = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const rata = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export const batasiNilai = (v: number) => Math.min(100, Math.max(0, v));

export function bacaNilai(teks: string): number | null | undefined {
  const t = teks.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? batasiNilai(n) : undefined;
}

export function hitungNilai(
  g: Pick<GradeRecord, 'formatif' | 'sts' | 'sas'> | null | undefined,
  kolomFormatif?: number
): HasilNilai | null {
  if (!g) return null;
  const formatif = (g.formatif || []).slice(0, kolomFormatif ?? undefined).filter(angka);
  const sumatif = [g.sts, g.sas].filter(angka);
  if (formatif.length === 0 && sumatif.length === 0) return null;
  const rataFormatif = formatif.length > 0 ? rata(formatif) : null;
  const dasar = rataFormatif ?? rata(sumatif);
  const sts = angka(g.sts) ? g.sts : dasar;
  const sas = angka(g.sas) ? g.sas : dasar;
  const akhirMentah = dasar * 0.5 + sts * 0.25 + sas * 0.25;
  return {
    formatif,
    rataFormatif,
    sts,
    sas,
    jumlahSumatif: Math.round((sts + sas) / 2),
    akhirMentah,
    akhir: Math.round(akhirMentah),
  };
}
