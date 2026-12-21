import { ISO_X, ISO_Y } from '../core/isoProjection';
import type { KartClass } from './vehicles';

export const SPRITE_DIRECTIONS = 16;
export const SPRITE_FRAME = 96;
export const SPRITE_BASE = '/assets/kart/';

export const SPRITE_COLORS: Record<number, string> = {
  0xef4444: 'merah',
  0xf97316: 'oranye',
  0xf59e0b: 'kuning',
  0x22c55e: 'hijau',
  0x0ea5e9: 'biru',
  0x8b5cf6: 'ungu',
};

export function spriteSheetName(kartClass: KartClass, color: number): string {
  return `${kartClass}-${SPRITE_COLORS[color] ?? 'ungu'}`;
}

export function spriteFrame(heading: number): number {
  const dx = (Math.cos(heading) - Math.sin(heading)) * ISO_X;
  const dy = (Math.cos(heading) + Math.sin(heading)) * ISO_Y;
  const step = (Math.PI * 2) / SPRITE_DIRECTIONS;
  const n = Math.round(Math.atan2(dy, dx) / step);
  return ((n % SPRITE_DIRECTIONS) + SPRITE_DIRECTIONS) % SPRITE_DIRECTIONS;
}
