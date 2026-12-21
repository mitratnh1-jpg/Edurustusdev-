/** Letak roda berputar pada sprite sheet 192 px. Hanya pose samping (frame 0 dan 4) yang punya roda berbentuk lingkaran utuh. */
export const RODA_FRAME_SISI = [0, 4] as const;
export const RODA_DIAMETER = 46;
/** [x, y] pusat roda per frame, kalibrasi manual terhadap sprite RUTU, KIRA, ARKA. */
export const RODA_ANCHOR: Record<string, Record<number, Array<[number, number]>>> = {
  rutu: { 0: [[40, 158], [135, 161]], 4: [[57, 156], [155, 158]] },
  kira: { 0: [[40, 158], [133, 162]], 4: [[57, 156], [153, 158]] },
  arka: { 0: [[35, 164], [133, 166]], 4: [[58, 166], [157, 164]] },
};
export const RODA_FRAMES = 8;
export const RODA_UKURAN = 32;
/** DINA memakai tubuh KIRA, tetapi atlas pelek sendiri. */
export const rodaAnchorId = (sheet: string): string => (sheet === 'dina' ? 'kira' : sheet);
