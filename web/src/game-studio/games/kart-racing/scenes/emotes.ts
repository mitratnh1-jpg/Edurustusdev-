import type * as Phaser from 'phaser';
import type { Emotion } from '../core/Emotion';

function star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, color: number): void {
  g.fillStyle(color, 1);
  g.fillTriangle(x, y - r, x - r * 0.28, y, x + r * 0.28, y);
  g.fillTriangle(x, y + r, x - r * 0.28, y, x + r * 0.28, y);
  g.fillTriangle(x - r, y, x, y - r * 0.28, x, y + r * 0.28);
  g.fillTriangle(x + r, y, x, y - r * 0.28, x, y + r * 0.28);
}

function drop(g: Phaser.GameObjects.Graphics, x: number, y: number, s: number): void {
  g.fillStyle(0x7dd3fc, 1);
  g.fillTriangle(x, y - 9 * s, x - 5 * s, y, x + 5 * s, y);
  g.fillCircle(x, y + 1 * s, 5 * s);
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(x - 1.5 * s, y, 1.4 * s);
}

/** Ikon reaksi di atas kepala pengemudi. Murni gambar prosedural, tanpa berkas. */
export function drawEmote(g: Phaser.GameObjects.Graphics, emotion: Emotion, cx: number, cy: number, t: number, sc = 1): void {
  if (emotion === 'santai') return;
  const bob = Math.sin(t * 7) * 2 * sc;
  if (emotion === 'terkejut') {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx, cy - 6 * sc + bob, 13 * sc);
    g.fillStyle(0xdc2626, 1);
    g.fillRect(cx - 2.5 * sc, cy - 17 * sc + bob, 5 * sc, 11 * sc);
    g.fillCircle(cx, cy - 1 * sc + bob, 2.8 * sc);
    drop(g, cx + 17 * sc, cy + 2 * sc + bob, sc);
  } else if (emotion === 'antusias') {
    star(g, cx - 12 * sc, cy + bob, 8 * sc, 0xfde047);
    star(g, cx + 10 * sc, cy - 8 * sc - bob, 6 * sc, 0xfb923c);
    star(g, cx + 2 * sc, cy - 18 * sc + bob, 5 * sc, 0xffffff);
  } else if (emotion === 'semangat') {
    g.lineStyle(3 * sc, 0xc4b5fd, 0.95);
    for (let i = 0; i < 3; i++) g.lineBetween(cx - 14 * sc, cy - i * 6 * sc + bob, cx - 4 * sc, cy - i * 6 * sc + bob);
    star(g, cx + 10 * sc, cy - 6 * sc, 6 * sc, 0xa78bfa);
  } else if (emotion === 'fokus') {
    g.lineStyle(3 * sc, 0x7dd3fc, 0.95);
    g.lineBetween(cx - 12 * sc, cy - 4 * sc, cx - 2 * sc, cy - 1 * sc);
    g.lineBetween(cx + 12 * sc, cy - 4 * sc, cx + 2 * sc, cy - 1 * sc);
  } else if (emotion === 'tegang') {
    drop(g, cx + 6 * sc, cy - 4 * sc + bob, sc);
    drop(g, cx - 10 * sc, cy + 2 * sc - bob, 0.75 * sc);
  } else if (emotion === 'gembira') {
    for (let i = 0; i < 5; i++) {
      const a = t * 3 + i * 1.256;
      star(g, cx + Math.cos(a) * 20 * sc, cy - 8 * sc + Math.sin(a) * 11 * sc, 5 * sc, [0xfde047, 0xf472b6, 0x38bdf8, 0x86efac, 0xfb923c][i]);
    }
  } else if (emotion === 'kecewa') {
    g.fillStyle(0x94a3b8, 1);
    g.fillCircle(cx - 8 * sc, cy - 8 * sc, 9 * sc);
    g.fillCircle(cx + 4 * sc, cy - 11 * sc, 11 * sc);
    g.fillCircle(cx + 15 * sc, cy - 7 * sc, 8 * sc);
    g.fillStyle(0x7dd3fc, 1);
    for (let i = 0; i < 3; i++) g.fillRect(cx - 8 * sc + i * 10 * sc, cy + 1 * sc + ((t * 20 + i * 5) % 10), 2 * sc, 5 * sc);
  }
}
