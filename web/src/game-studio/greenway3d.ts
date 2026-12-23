import type { LinkResult } from './api';
import { ringkasAturan, type AturanGuru } from './aturanGuru';
import { rapikanRemedial } from './remedial';
import type { GameGenre, Mission, SoalBantu } from './types';

export const KUNCI_GREENWAY = 'edu.greenway.kuis';
export const KUNCI_TUGAS_GREENWAY = 'edu.greenway.tugas';
export const MAKS_SOAL_GREENWAY = 40;
export const POLA_TUGAS = /^#tugas=([a-z0-9]{32})(&versi=3d)?$/;

export const genreGreenway = (genre: GameGenre | string) => genre === 'kart-racing' || genre === 'quiz-racing';

export interface SoalGreenway {
  tanya: string;
  pilihan: string[];
  benar: number;
  penjelasan: string;
  konsep?: string;
  prasyarat?: SoalBantuGreenway;
  penguatan?: SoalBantuGreenway;
}

export interface SoalBantuGreenway {
  tanya: string;
  pilihan: string[];
  benar: number;
}

const bantuGreenway = (s: SoalBantu): SoalBantuGreenway => ({ tanya: s.prompt, pilihan: s.options, benar: s.correctIndex });

export function bantuanGreenway(mentah: unknown): Pick<SoalGreenway, 'konsep' | 'prasyarat' | 'penguatan'> {
  const r = rapikanRemedial(mentah);
  return {
    ...(r.penjelasan ? { konsep: r.penjelasan } : {}),
    ...(r.prasyarat ? { prasyarat: bantuGreenway(r.prasyarat) } : {}),
    ...(r.penguatan ? { penguatan: bantuGreenway(r.penguatan) } : {}),
  };
}

export function soalGreenway(missions: Mission[]): SoalGreenway[] {
  return missions
    .filter(m => Array.isArray(m.options) && m.options.length >= 2 && typeof m.correctIndex === 'number' && m.correctIndex >= 0 && m.correctIndex < Math.min(4, m.options.length))
    .slice(0, MAKS_SOAL_GREENWAY)
    .map(m => ({
      tanya: (m.prompt || m.title || '').slice(0, 300),
      pilihan: m.options.slice(0, 4).map(o => String(o).slice(0, 120)),
      benar: m.correctIndex as number,
      penjelasan: (m.explanation || '').slice(0, 300),
      ...bantuanGreenway(m),
    }));
}

export function bukaGreenway(judul: string, missions: Mission[], aturan?: Partial<AturanGuru>): boolean {
  const soal = soalGreenway(missions);
  if (soal.length === 0) return false;
  try {
    localStorage.setItem(KUNCI_GREENWAY, JSON.stringify({ judul: judul.slice(0, 80), soal, aturan: ringkasAturan(aturan) || {}, at: Date.now() }));
  } catch {
    return false;
  }
  window.open('/game/greenway-3d/', '_blank', 'noopener');
  return true;
}

interface TugasGreenway {
  judul: string;
  nama: string;
  kelas: string;
  token: string;
  kembali: string;
  soal: { id: string; tanya: string; pilihan: string[] }[];
  aturan: Partial<AturanGuru>;
  dijawab: Record<string, { benar?: number; penjelasan?: string }>;
  hasil: LinkResult | null;
}

export interface MulaiTugasGreenway {
  linkToken: string;
  sessionToken: string;
  title: string;
  nama: string;
  kelas: string;
  missions: { id: string; prompt: string; title: string; options: string[] }[];
  answeredIds: string[];
  aturan?: Partial<AturanGuru>;
}

const alamatTugas = (linkToken: string) => `/tools/game-studio/#tugas=${linkToken}&versi=3d`;

function catatanTugas(linkToken: string): TugasGreenway | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(KUNCI_TUGAS_GREENWAY) || 'null') as TugasGreenway | null;
    return d && d.kembali === alamatTugas(linkToken) ? d : null;
  } catch {
    return null;
  }
}

export function mulaiTugasGreenway(t: MulaiTugasGreenway): boolean {
  const lama = catatanTugas(t.linkToken)?.dijawab || {};
  const isi: TugasGreenway = {
    judul: t.title.slice(0, 80),
    nama: t.nama,
    kelas: t.kelas,
    token: t.sessionToken,
    kembali: alamatTugas(t.linkToken),
    soal: t.missions.slice(0, MAKS_SOAL_GREENWAY).map(m => ({
      id: m.id,
      tanya: (m.prompt || m.title || '').slice(0, 320),
      pilihan: m.options.slice(0, 4).map(o => String(o).slice(0, 120)),
    })),
    aturan: ringkasAturan(t.aturan) || {},
    dijawab: Object.fromEntries(t.answeredIds.map(id => [id, lama[id] || {}])),
    hasil: null,
  };
  try {
    sessionStorage.setItem(KUNCI_TUGAS_GREENWAY, JSON.stringify(isi));
  } catch {
    return false;
  }
  window.location.assign('/game/greenway-3d/');
  return true;
}

export function riwayatTugasGreenway(linkToken: string): { nama: string; kelas: string; hasil: LinkResult | null } {
  const d = catatanTugas(linkToken);
  return { nama: String(d?.nama || ''), kelas: String(d?.kelas || ''), hasil: d?.hasil || null };
}
