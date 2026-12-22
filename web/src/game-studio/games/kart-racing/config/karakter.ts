import type { KartClass } from './vehicles';
import { KARAKTER_BERSAMA, KARAKTER_URUT, type KarakterId } from '../../../karakterBersama';

export type { KarakterId };

export interface Karakter {
  id: KarakterId;
  nama: string;
  label: string;
  kartClass: KartClass;
  ciri: string;
}

const KELAS: Record<KarakterId, { kartClass: KartClass; ciri: string }> = {
  rutu: { kartClass: 'balanced', ciri: 'Seimbang dan mudah dikendalikan. Cocok untuk pemula.' },
  arka: { kartClass: 'heavy', ciri: 'Berat dan stabil, kuat saat bersenggolan.' },
  kira: { kartClass: 'speed', ciri: 'Paling cepat dan lincah, tetapi lebih mudah terpental.' },
  dina: { kartClass: 'balanced', ciri: 'Seimbang dengan belok halus. Cocok untuk lintasan berliku.' },
};

export const KARAKTER: Record<KarakterId, Karakter> = Object.fromEntries(
  KARAKTER_URUT.map(id => [id, { id, nama: KARAKTER_BERSAMA[id].nama, label: KARAKTER_BERSAMA[id].label, ...KELAS[id] }]),
) as Record<KarakterId, Karakter>;

export const KARAKTER_LIST: KarakterId[] = KARAKTER_URUT;

export function sheetRival(pemain: KarakterId): string[] {
  return KARAKTER_LIST.filter(k => k !== pemain);
}
