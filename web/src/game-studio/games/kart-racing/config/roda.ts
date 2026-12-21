export const RODA_FRAME_SISI = [0, 4] as const;
export const RODA_ANCHOR: Record<string, Record<number, Array<[number, number, number, number]>>> = {
  rutu: { 0: [[34, 168.5, 13, 13.5], [145, 171, 13, 13]], 4: [[47, 170.5, 13, 12.5], [158, 168.5, 13, 13.5]] },
  arka: { 0: [[41.5, 155, 6.5, 13], [112, 164.5, 10, 14.5]], 4: [[81, 164.5, 10, 14.5], [151.5, 155, 6.5, 13]] },
  kira: { 0: [[50.5, 166, 9.5, 13], [132.5, 168, 9.5, 14]], 4: [[60.5, 168, 9.5, 14], [142.5, 166, 9.5, 13]] },
  dina: { 0: [[44.5, 162, 9.5, 13], [131, 165.5, 10, 13.5]], 4: [[62, 165.5, 10, 13.5], [148.5, 162.5, 9.5, 12.5]] },
};
export const RODA_SEL = 64;
export const RODA_SKALA = 2;
export const RODA_PUTAR = 0.07;
export const rodaIndeks = (frame: number, i: number): number => (frame === 0 ? 0 : 2) + i;
