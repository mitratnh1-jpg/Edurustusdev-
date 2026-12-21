import { ISO_X, ISO_Y } from '../core/isoProjection';

export const SPRITE_DIRECTIONS = 8;
export const SPRITE_FRAME = 192;
export const SPRITE_COLS = 4;
export const SPRITE_BASE = '/assets/kart/';

export function spriteSheetName(karakter: string): string {
  return karakter;
}

// Urutan frame searah jarum jam dari kanan layar: 0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE.
function spritePos(heading: number): number {
  const dx = (Math.cos(heading) - Math.sin(heading)) * ISO_X;
  const dy = (Math.cos(heading) + Math.sin(heading)) * ISO_Y;
  return Math.atan2(dy, dx) / ((Math.PI * 2) / SPRITE_DIRECTIONS);
}

const wrap = (n: number): number => ((n % SPRITE_DIRECTIONS) + SPRITE_DIRECTIONS) % SPRITE_DIRECTIONS;

export function spriteFrame(heading: number): number {
  return wrap(Math.round(spritePos(heading)));
}

/** Frame terdekat plus frame tetangga dengan alfa 0..0.5 agar pergantian arah tidak terlihat melompat. */
export function spriteBlend(heading: number): { base: number; other: number; alpha: number } {
  const pos = spritePos(heading);
  const base = Math.round(pos);
  const d = pos - base;
  return { base: wrap(base), other: wrap(base + (d >= 0 ? 1 : -1)), alpha: Math.abs(d) };
}
