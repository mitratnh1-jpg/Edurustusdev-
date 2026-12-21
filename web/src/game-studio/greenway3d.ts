import type { Mission } from './types';

export const KUNCI_GREENWAY = 'edu.greenway.kuis';
export const MAKS_SOAL_GREENWAY = 40;

export interface SoalGreenway {
  tanya: string;
  pilihan: string[];
  benar: number;
  penjelasan: string;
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
    }));
}

export function bukaGreenway(judul: string, missions: Mission[]): boolean {
  const soal = soalGreenway(missions);
  if (soal.length === 0) return false;
  try {
    localStorage.setItem(KUNCI_GREENWAY, JSON.stringify({ judul: judul.slice(0, 80), soal, at: Date.now() }));
  } catch {
    return false;
  }
  window.open('/game/greenway-3d/', '_blank', 'noopener');
  return true;
}
