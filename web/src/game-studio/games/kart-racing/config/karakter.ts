import type { KartClass } from './vehicles';

export type KarakterId = 'rutu' | 'kira' | 'arka';

export interface Karakter {
  id: KarakterId;
  nama: string;
  jenjang: string;
  kartClass: KartClass;
  ciri: string;
}

export const KARAKTER: Record<KarakterId, Karakter> = {
  rutu: { id: 'rutu', nama: 'RUTU', jenjang: 'SD', kartClass: 'balanced', ciri: 'Seimbang dan mudah dikendalikan. Cocok untuk pemula.' },
  kira: { id: 'kira', nama: 'KIRA', jenjang: 'SMP', kartClass: 'speed', ciri: 'Paling cepat dan lincah, tetapi lebih mudah terpental.' },
  arka: { id: 'arka', nama: 'ARKA', jenjang: 'SMA/SMK', kartClass: 'heavy', ciri: 'Berat dan stabil, kuat saat bersenggolan.' },
};

export const KARAKTER_LIST: KarakterId[] = ['rutu', 'kira', 'arka'];
export const KARAKTER_TAMBAHAN = 'dina';

/** Sheet untuk tiga rival: dua karakter yang tidak dipilih pemain, lalu satu varian warna. */
export function sheetRival(pemain: KarakterId): string[] {
  return [...KARAKTER_LIST.filter(k => k !== pemain), KARAKTER_TAMBAHAN];
}
