import { JenjangSekolah } from '../types';

export interface PilihanKelas {
  value: string;
  label: string;
  fase: string;
}

export const DAFTAR_JENJANG: { value: Exclude<JenjangSekolah, ''>; label: string }[] = [
  { value: 'SD/MI', label: 'SD / MI' },
  { value: 'SMP/MTs', label: 'SMP / MTs' },
  { value: 'SMA/MA', label: 'SMA / MA' },
  { value: 'SMK/MAK', label: 'SMK / MAK' },
];

const SD: PilihanKelas[] = [
  { value: '1', label: 'Kelas 1', fase: 'Fase A' },
  { value: '2', label: 'Kelas 2', fase: 'Fase A' },
  { value: '3', label: 'Kelas 3', fase: 'Fase B' },
  { value: '4', label: 'Kelas 4', fase: 'Fase B' },
  { value: '5', label: 'Kelas 5', fase: 'Fase C' },
  { value: '6', label: 'Kelas 6', fase: 'Fase C' },
];
const SMP: PilihanKelas[] = [
  { value: 'VII', label: 'Kelas VII', fase: 'Fase D' },
  { value: 'VIII', label: 'Kelas VIII', fase: 'Fase D' },
  { value: 'IX', label: 'Kelas IX', fase: 'Fase D' },
];
const SMA: PilihanKelas[] = [
  { value: 'X', label: 'Kelas X', fase: 'Fase E' },
  { value: 'XI', label: 'Kelas XI', fase: 'Fase F' },
  { value: 'XII', label: 'Kelas XII', fase: 'Fase F' },
];

const KELAS_PER_JENJANG: Record<Exclude<JenjangSekolah, ''>, PilihanKelas[]> = {
  'SD/MI': SD,
  'SMP/MTs': SMP,
  'SMA/MA': SMA,
  'SMK/MAK': SMA,
};

/** Daftar kelas sesuai jenjang. Jika jenjang belum dipilih, semua kelas ditampilkan. */
export const kelasUntukJenjang = (jenjang?: JenjangSekolah): PilihanKelas[] =>
  jenjang ? KELAS_PER_JENJANG[jenjang] : [...SD, ...SMP, ...SMA];

export const faseUntukKelas = (kelas: string): string =>
  [...SD, ...SMP, ...SMA].find((k) => k.value === kelas)?.fase ?? '';

/** Label kolom ketiga di formulir dan dokumen cetak, menyesuaikan jenjang. */
export const labelKompetensi = (jenjang?: JenjangSekolah): string => {
  if (jenjang === 'SMK/MAK') return 'Kompetensi Keahlian';
  if (jenjang === 'SMA/MA') return 'Peminatan / Jurusan';
  if (jenjang === 'SD/MI' || jenjang === 'SMP/MTs') return 'Rombel / Kelas Paralel';
  return 'Kompetensi Keahlian / Rombel';
};

export const placeholderKompetensi = (jenjang?: JenjangSekolah): string => {
  if (jenjang === 'SMK/MAK') return 'mis. Teknik Komputer dan Jaringan';
  if (jenjang === 'SMA/MA') return 'mis. IPA / IPS / Bahasa (kosongkan bila tidak ada)';
  if (jenjang === 'SD/MI' || jenjang === 'SMP/MTs') return 'mis. 4A (kosongkan bila tidak ada)';
  return 'Isi sesuai jenjang (opsional)';
};

export const labelKelasLengkap = (kelas: string) => (kelas ? `Kelas ${kelas}` : '');

/** "Kelas X / Gasal (Fase E)" tanpa tanda kurung atau garis miring kosong. */
export const teksKelasSemester = (i: { kelas?: string; semester?: string; fase?: string }, denganKataKelas = false): string => {
  const kelas = i.kelas ? (denganKataKelas ? `Kelas ${i.kelas}` : i.kelas) : '';
  const utama = [kelas, i.semester].filter(Boolean).join(' / ');
  return [utama, i.fase ? `(${i.fase})` : ''].filter(Boolean).join(' ');
};

export const kurikulumFase = (i: { kurikulum?: string; fase?: string }): string =>
  [i.kurikulum, i.fase ? `(${i.fase})` : ''].filter(Boolean).join(' ');
