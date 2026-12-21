export const RODA_FRAME_SISI = [0, 4] as const;
export const RODA_DIAMETER_PER: Record<string, number> = { rutu: 42, kira: 34, arka: 37, dina: 36 };
export const RODA_DIAMETER = 36;
export const RODA_ANCHOR: Record<string, Record<number, Array<[number, number]>>> = {
  rutu: { 0: [[39, 162], [145, 162]], 4: [[47, 162], [153, 162]] },
  kira: { 0: [[54, 167], [133, 167]], 4: [[59, 167], [138, 167]] },
  arka: { 0: [[52, 167], [124, 168]], 4: [[68, 168], [140, 167]] },
  dina: { 0: [[52, 168], [133, 168]], 4: [[59, 168], [140, 168]] },
};
export const RODA_FRAMES = 8;
export const RODA_UKURAN = 32;
export const rodaAnchorId = (sheet: string): string => sheet;
export const rodaDiameter = (sheet: string): number => RODA_DIAMETER_PER[sheet] ?? RODA_DIAMETER;
