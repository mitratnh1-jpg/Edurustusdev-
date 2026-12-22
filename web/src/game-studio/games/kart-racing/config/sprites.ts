import type { Emotion } from '../core/Emotion';
import { ISO_X, ISO_Y } from '../core/isoProjection';

export const SPRITE_DIRECTIONS = 16;
export const SPRITE_FRAME = 192;
export const SPRITE_COLS = 4;
export const SPRITE_POROS_Y = 142;

export const RODA_FASE = 4;
export const RODA_KOTAK = { x: 0, y: 56, w: 192, h: 128, kolom: 8 };
export const RODA_LANGKAH = 22;

export const MUKA_ARAH = 9;
export const MUKA_KOTAK = { x: 48, y: 32, w: 96, h: 64, kolom: 9 };

const MUKA_BARIS: Record<Emotion, number> = { santai: -1, gembira: 0, antusias: 0, semangat: 1, fokus: 2, tegang: 2, terkejut: 3, kecewa: 4 };

export function spriteSheetName(karakter: string): string {
  return karakter;
}

function spritePos(heading: number): number {
  const dx = (Math.cos(heading) - Math.sin(heading)) * ISO_X;
  const dy = (Math.cos(heading) + Math.sin(heading)) * ISO_Y;
  return Math.atan2(dy, dx) / ((Math.PI * 2) / SPRITE_DIRECTIONS);
}

const wrap = (n: number, m: number): number => ((n % m) + m) % m;

export function spriteFrame(heading: number): number {
  return wrap(Math.round(spritePos(heading)), SPRITE_DIRECTIONS);
}

export function rodaFrame(arah: number, fase: number): number {
  const f = wrap(Math.floor(fase), RODA_FASE);
  return f === 0 ? -1 : (f - 1) * SPRITE_DIRECTIONS + arah;
}

export function rodaLaju(laju: number, puncak: number): number {
  const n = Math.max(-1, Math.min(1, laju / Math.max(1, puncak)));
  return Math.abs(n) < 0.01 ? 0 : Math.sign(n) * (5 + Math.abs(n) * (RODA_LANGKAH - 5));
}

export function mukaFrame(arah: number, emosi: Emotion): number {
  const baris = MUKA_BARIS[emosi];
  return baris < 0 || arah >= MUKA_ARAH ? -1 : baris * MUKA_ARAH + arah;
}
