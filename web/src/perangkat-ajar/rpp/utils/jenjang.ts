/**
 * Jenjang pendidikan (SD/MI sampai SMA/MA/SMK/MAK), kelas, dan fase Kurikulum Merdeka.
 * Satu sumber kebenaran untuk pilihan di Identitas, deteksi Excel, dan pembeda istilah
 * (mis. "mitra industri" hanya untuk SMK).
 */
import type { SchoolIdentity } from '../types';

export type Jenjang = 'SD' | 'SMP' | 'SMA' | 'SMK';

export interface JenjangInfo {
  id: Jenjang;
  label: string;
  kelas: string[];
}

export const JENJANG_LIST: JenjangInfo[] = [
  { id: 'SD', label: 'SD / MI', kelas: ['I', 'II', 'III', 'IV', 'V', 'VI'] },
  { id: 'SMP', label: 'SMP / MTs', kelas: ['VII', 'VIII', 'IX'] },
  { id: 'SMA', label: 'SMA / MA', kelas: ['X', 'XI', 'XII'] },
  { id: 'SMK', label: 'SMK / MAK', kelas: ['X', 'XI', 'XII'] },
];

/** Fase Kurikulum Merdeka menurut kelas. */
export const FASE_BY_KELAS: Record<string, string> = {
  I: 'A', II: 'A', III: 'B', IV: 'B', V: 'C', VI: 'C',
  VII: 'D', VIII: 'D', IX: 'D', X: 'E', XI: 'F', XII: 'F',
};

export const FASE_LABEL: Record<string, string> = {
  A: 'Fase A (Kelas I-II)',
  B: 'Fase B (Kelas III-IV)',
  C: 'Fase C (Kelas V-VI)',
  D: 'Fase D (Kelas VII-IX)',
  E: 'Fase E (Kelas X)',
  F: 'Fase F (Kelas XI-XII)',
};

const KELAS_ANGKA: Record<string, string> = {
  '1': 'I', '2': 'II', '3': 'III', '4': 'IV', '5': 'V', '6': 'VI',
  '7': 'VII', '8': 'VIII', '9': 'IX', '10': 'X', '11': 'XI', '12': 'XII',
};

/** Ubah "4", "Kelas IV", "kelas 10" menjadi angka romawi ("IV", "X"). Kosong bila tidak dikenali. */
export function normalisasiKelas(raw?: string | number | null): string {
  const s = String(raw ?? '').trim().toUpperCase().replace(/^KELAS\s*/, '');
  if (!s) return '';
  if (FASE_BY_KELAS[s]) return s;
  const angka = s.match(/\d{1,2}/)?.[0];
  return (angka && KELAS_ANGKA[String(parseInt(angka, 10))]) || '';
}

/** Ambil huruf fase A-F dari teks seperti "Fase B", "B", atau "Fase B (Kelas III-IV)". */
export function normalisasiFase(raw?: string | null): string {
  const m = String(raw ?? '').toUpperCase().match(/^\s*(?:FASE\s*)?([A-F])\b/);
  return m ? m[1] : '';
}

export const faseDariKelas = (kelas?: string): string => FASE_BY_KELAS[normalisasiKelas(kelas)] || '';

export const kelasUntuk = (j: Jenjang): string[] => JENJANG_LIST.find((x) => x.id === j)?.kelas ?? [];

export const labelJenjang = (j: Jenjang): string => JENJANG_LIST.find((x) => x.id === j)?.label ?? j;

/**
 * Jenjang dari identitas. Data lama (sebelum ada pilihan jenjang) ditebak dari program keahlian dan kelas
 * supaya tidak ada guru yang kehilangan isian.
 */
export function getJenjang(i?: Partial<SchoolIdentity> | null): Jenjang {
  const j = i?.jenjang;
  if (j === 'SD' || j === 'SMP' || j === 'SMA' || j === 'SMK') return j;
  if ((i?.programKeahlian || '').trim() || (i?.konsentrasiKeahlian || '').trim()) return 'SMK';
  const k = normalisasiKelas(i?.kelas);
  if (['I', 'II', 'III', 'IV', 'V', 'VI'].includes(k)) return 'SD';
  if (['VII', 'VIII', 'IX'].includes(k)) return 'SMP';
  return 'SMA';
}

export const isSmk = (i?: Partial<SchoolIdentity> | null): boolean => getJenjang(i) === 'SMK';

/** Sebutan guru/sekolah untuk prompt AI. */
export const sebutanJenjang = (i?: Partial<SchoolIdentity> | null): string => {
  switch (getJenjang(i)) {
    case 'SD': return 'SD/MI';
    case 'SMP': return 'SMP/MTs';
    case 'SMA': return 'SMA/MA';
    default: return 'SMK/MAK';
  }
};

/** Konteks "dunia nyata" yang pantas untuk jenjang tersebut (dipakai di kalimat bawaan RPP). */
export const konteksNyata = (i?: Partial<SchoolIdentity> | null): string => {
  switch (getJenjang(i)) {
    case 'SD': return 'kehidupan sehari-hari dan lingkungan sekitar murid';
    case 'SMP': return 'kehidupan sehari-hari, lingkungan, dan masyarakat sekitar';
    case 'SMA': return 'kehidupan sehari-hari, masyarakat, dan dunia kerja';
    default: return 'dunia kerja dan industri';
  }
};

export const labelMitra = (i?: Partial<SchoolIdentity> | null): string =>
  isSmk(i) ? 'Mitra Dunia Kerja / Industri' : 'Mitra Pembelajaran (komunitas / narasumber)';

export const mitraBawaan = (i?: Partial<SchoolIdentity> | null): string => {
  const daerah = (i?.kabupaten || '').trim();
  if (isSmk(i)) return `Dunia Usaha & Dunia Industri (DUDI) Rekanan${daerah ? ` ${daerah}` : ''}`;
  return `Narasumber dan komunitas di sekitar sekolah${daerah ? ` (${daerah})` : ''}`;
};
