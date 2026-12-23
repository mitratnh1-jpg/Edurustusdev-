export type WaktuPembahasan = 'benar' | 'remedial' | 'misi';
export type AturanPetunjuk = 'mati' | 'standar' | 'intensif';
export type AturanPenalti = 'ringan' | 'standar' | 'adaptif';
export type AturanRemedial = 'wajib' | 'singkat';
export type AturanUlang = 'bebas' | 'dibatasi';

export interface AturanGuru {
  pembahasan: WaktuPembahasan;
  petunjuk: AturanPetunjuk;
  waktuSoal: number;
  penalti: AturanPenalti;
  remedial: AturanRemedial;
  acakUlang: boolean;
  mainUlang: AturanUlang;
  bonusCepat: boolean;
  teksBesar: boolean;
  bacakan: boolean;
  waktuTambahan: boolean;
  kurangiGerak: boolean;
}

export const WAKTU_SOAL_STANDAR = 60;
export const WAKTU_SOAL_MIN = 15;
export const WAKTU_SOAL_MAKS = 300;

export const ATURAN_BAWAAN: AturanGuru = {
  pembahasan: 'benar',
  petunjuk: 'standar',
  waktuSoal: 0,
  penalti: 'standar',
  remedial: 'wajib',
  acakUlang: true,
  mainUlang: 'bebas',
  bonusCepat: true,
  teksBesar: false,
  bacakan: false,
  waktuTambahan: false,
  kurangiGerak: false,
};

const salahSatu = <T extends string>(v: unknown, daftar: readonly T[], bawaan: T): T => (daftar as readonly unknown[]).includes(v) ? v as T : bawaan;
const yaTidak = (v: unknown, bawaan: boolean) => (typeof v === 'boolean' ? v : bawaan);

export function lengkapiAturan(raw: unknown): AturanGuru {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const detik = Math.round(Number(r.waktuSoal));
  return {
    pembahasan: salahSatu(r.pembahasan, ['benar', 'remedial', 'misi'] as const, ATURAN_BAWAAN.pembahasan),
    petunjuk: salahSatu(r.petunjuk, ['mati', 'standar', 'intensif'] as const, ATURAN_BAWAAN.petunjuk),
    waktuSoal: Number.isFinite(detik) && detik > 0 ? Math.max(WAKTU_SOAL_MIN, Math.min(WAKTU_SOAL_MAKS, detik)) : 0,
    penalti: salahSatu(r.penalti, ['ringan', 'standar', 'adaptif'] as const, ATURAN_BAWAAN.penalti),
    remedial: salahSatu(r.remedial, ['wajib', 'singkat'] as const, ATURAN_BAWAAN.remedial),
    acakUlang: yaTidak(r.acakUlang, ATURAN_BAWAAN.acakUlang),
    mainUlang: salahSatu(r.mainUlang, ['bebas', 'dibatasi'] as const, ATURAN_BAWAAN.mainUlang),
    bonusCepat: yaTidak(r.bonusCepat, ATURAN_BAWAAN.bonusCepat),
    teksBesar: yaTidak(r.teksBesar, ATURAN_BAWAAN.teksBesar),
    bacakan: yaTidak(r.bacakan, ATURAN_BAWAAN.bacakan),
    waktuTambahan: yaTidak(r.waktuTambahan, ATURAN_BAWAAN.waktuTambahan),
    kurangiGerak: yaTidak(r.kurangiGerak, ATURAN_BAWAAN.kurangiGerak),
  };
}

export function ringkasAturan(raw: unknown): Partial<AturanGuru> | undefined {
  const penuh = lengkapiAturan(raw);
  const beda = Object.fromEntries(Object.entries(penuh).filter(([k, v]) => v !== ATURAN_BAWAAN[k as keyof AturanGuru])) as Partial<AturanGuru>;
  return Object.keys(beda).length ? beda : undefined;
}

let aktif: AturanGuru = ATURAN_BAWAAN;
let sumber = '';
let salahBeruntun = 0;
const pembahasan = new Map<string, Map<string, string>>();

export function pasangAturan(raw: unknown): AturanGuru {
  const kunci = JSON.stringify(raw ?? null);
  if (kunci !== sumber) {
    sumber = kunci;
    aktif = lengkapiAturan(raw);
    salahBeruntun = 0;
  }
  return aktif;
}

export const aturanAktif = (): AturanGuru => aktif;

export function catatHasilJawaban(benar: boolean): void {
  salahBeruntun = benar ? 0 : salahBeruntun + 1;
}

export const penaltiRingan = (): boolean => aktif.penalti === 'ringan' || (aktif.penalti === 'adaptif' && salahBeruntun >= 2);

export const batasWaktuSoal = (): number => Math.round(aktif.waktuSoal * (aktif.waktuTambahan ? 1.5 : 1));

export const bolehMainUlang = (): boolean => aktif.mainUlang === 'bebas';

export const naikRuntun = (runtun: number): number => (aktif.bonusCepat ? runtun + 1 : 0);

export function kurangiGerak(): boolean {
  if (aktif.kurangiGerak) return true;
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function pembahasanTampil(gameId: string, soalId: string, teks: string | undefined, asal: 'soal' | 'remedial' = 'soal'): string {
  const isi = (teks || '').trim();
  if (!isi) return '';
  const milik = pembahasan.get(gameId) || new Map<string, string>();
  milik.set(soalId, isi);
  pembahasan.set(gameId, milik);
  if (aktif.pembahasan === 'misi') return '';
  if (aktif.pembahasan === 'remedial' && asal === 'soal') return '';
  return isi;
}

export function pembahasanAkhir(gameId: string): Map<string, string> {
  return aktif.pembahasan === 'misi' ? pembahasan.get(gameId) || new Map() : new Map();
}
