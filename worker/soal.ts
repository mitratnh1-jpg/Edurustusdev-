import type { Row } from './util';

export type SoalBantu = { prompt: string; options: string[]; correctIndex: number };
export type Bantuan = { prasyarat?: SoalBantu; penjelasan?: string; penguatan?: SoalBantu };

export function remedialDari(b: Bantuan): Bantuan | null {
  const r: Bantuan = {
    ...(b.prasyarat ? { prasyarat: b.prasyarat } : {}),
    ...(b.penjelasan ? { penjelasan: b.penjelasan } : {}),
    ...(b.penguatan ? { penguatan: b.penguatan } : {}),
  };
  return Object.keys(r).length ? r : null;
}

export function umpanBalik(id: string, ok: boolean, kunci: number, explanation: string, poin: number, bantuan: Bantuan = {}): Row {
  if (ok) return { missionId: id, correct: true, correctIndex: kunci, explanation, pointsEarned: poin };
  const remedial = remedialDari(bantuan);
  return { missionId: id, correct: false, correctIndex: -1, explanation: '', pointsEarned: 0, ...(remedial ? { remedial } : {}) };
}
