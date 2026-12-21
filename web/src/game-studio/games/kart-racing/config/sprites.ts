import { ISO_X, ISO_Y } from '../core/isoProjection';

export const SPRITE_DIRECTIONS = 8;
export const SPRITE_FRAME = 192;
export const SPRITE_COLS = 4;
export const SPRITE_BASE = '/assets/kart/';

export function spriteSheetName(karakter: string): string {
  return karakter;
}

// Urutan frame searah jarum jam dari kanan layar: 0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE.
export function spriteFrame(heading: number): number {
  const dx = (Math.cos(heading) - Math.sin(heading)) * ISO_X;
  const dy = (Math.cos(heading) + Math.sin(heading)) * ISO_Y;
  const step = (Math.PI * 2) / SPRITE_DIRECTIONS;
  const n = Math.round(Math.atan2(dy, dx) / step);
  return ((n % SPRITE_DIRECTIONS) + SPRITE_DIRECTIONS) % SPRITE_DIRECTIONS;
}
