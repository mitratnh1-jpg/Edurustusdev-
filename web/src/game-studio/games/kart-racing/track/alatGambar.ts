import type * as Phaser from 'phaser';
import type { Track } from './trackPath';
import { worldToScreen } from '../core/isoProjection';

export interface Tempat { x: number; y: number }

export function acak(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function lonjong(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, warna: number, alfa = 1): void {
  g.fillStyle(warna, alfa);
  g.fillEllipse(x, y, w, h);
}

export function bidang(g: Phaser.GameObjects.Graphics, titik: Array<[number, number]>, warna: number, alfa = 1): void {
  g.fillStyle(warna, alfa);
  g.beginPath();
  titik.forEach((p, i) => {
    const s = worldToScreen(p[0], p[1]);
    if (i === 0) g.moveTo(s.sx, s.sy);
    else g.lineTo(s.sx, s.sy);
  });
  g.closePath();
  g.fillPath();
}

export function jauhDariJalan(track: Track, x: number, y: number, jarak: number): boolean {
  const q = track.query(x, y);
  return Math.abs(q.d) > track.limit(q.s, q.d > 0 ? 1 : -1) + jarak;
}

export function tidakMenutupJalan(track: Track, x: number, y: number, tinggi: number, jarak: number): boolean {
  for (let k = 0; k <= tinggi; k += 40) if (!jauhDariJalan(track, x - k, y - k, jarak)) return false;
  return jauhDariJalan(track, x - tinggi, y - tinggi, jarak);
}
