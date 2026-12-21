import * as Phaser from 'phaser';
import type { Track } from './trackPath';
import { worldToScreen } from '../core/isoProjection';

/** Deterministic, procedural scenery for Nusantara Greenway. Decorative only. */
function ellipse(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
  g.fillStyle(color, alpha);
  g.fillEllipse(x, y, w, h);
}

function drawPalm(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  g.lineStyle(7 * scale, 0x936039, 1);
  g.lineBetween(x, y, x + 5 * scale, y - 62 * scale);
  const crownX = x + 5 * scale;
  const crownY = y - 62 * scale;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (Math.PI * 2 * i) / 7;
    const ex = crownX + Math.cos(a) * 37 * scale;
    const ey = crownY + Math.sin(a) * 22 * scale - 4 * scale;
    g.lineStyle(5 * scale, i % 2 ? 0x2d8a4c : 0x42a85c, 1);
    g.lineBetween(crownX, crownY, ex, ey);
    g.fillStyle(0x4caf62, 1);
    g.fillTriangle(ex, ey, ex - 8 * scale, ey + 3 * scale, crownX, crownY + 4 * scale);
  }
  g.fillStyle(0xf2a93b, 1);
  g.fillCircle(crownX, crownY + 5 * scale, 5 * scale);
}

function drawRiceTerraces(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  const widths = [148, 128, 108, 88];
  for (let i = 0; i < widths.length; i++) {
    ellipse(g, x, y - i * 15, widths[i], 34 - i * 3, i % 2 ? 0x72b95d : 0x9acb68, 0.98);
    g.lineStyle(2, 0xd8e9a0, 0.95);
    g.strokeEllipse(x, y - i * 15, widths[i], 34 - i * 3);
    g.lineStyle(2, 0x62a9a0, 0.8);
    g.lineBetween(x - widths[i] * 0.34, y - i * 15, x + widths[i] * 0.34, y - i * 15);
  }
}

function drawVillageHouse(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  ellipse(g, x, y + 8, 100, 28, 0x214b3c, 0.18);
  g.fillStyle(0x9a6037, 1);
  g.fillRect(x - 27, y - 48, 54, 48);
  g.fillStyle(0x69432e, 1);
  g.fillTriangle(x - 39, y - 45, x + 39, y - 45, x, y - 88);
  g.fillStyle(0xf4c17a, 1);
  g.fillRect(x - 7, y - 27, 14, 27);
  g.fillStyle(0x8b5a36, 1);
  g.fillRect(x - 35, y - 7, 70, 7);
  g.lineStyle(3, 0x5b3929, 1);
  g.lineBetween(x - 21, y, x - 21, y + 12);
  g.lineBetween(x + 21, y, x + 21, y + 12);
}

function drawWaterfall(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  ellipse(g, x, y + 12, 174, 64, 0x258fc0, 0.88);
  g.fillStyle(0x83dcf4, 0.9);
  g.fillTriangle(x - 30, y - 70, x + 30, y - 70, x + 14, y + 5);
  g.fillTriangle(x - 8, y - 76, x + 42, y - 76, x + 25, y + 6);
  g.lineStyle(4, 0xe0fbff, 0.9);
  g.lineBetween(x - 15, y - 60, x - 4, y - 2);
  g.lineBetween(x + 18, y - 58, x + 25, y - 4);
  for (let i = 0; i < 4; i++) ellipse(g, x - 48 + i * 30, y + 8, 18, 7, 0xdaf8ff, 0.7);
}

/** Paint a shallow river beneath the road; the road is drawn afterwards. */
export function drawNusantaraWaterCrossing(g: Phaser.GameObjects.Graphics, track: Track): number {
  const s = track.length * 0.43;
  const p = track.pointAt(s);
  const q = worldToScreen(p.x, p.y);
  ellipse(g, q.sx, q.sy, 620, 250, 0x168fc0, 0.9);
  ellipse(g, q.sx, q.sy, 560, 190, 0x39b9d7, 0.9);
  g.lineStyle(5, 0xa4efff, 0.75);
  for (let i = -2; i <= 2; i++) g.lineBetween(q.sx - 220, q.sy + i * 28, q.sx + 220, q.sy + i * 28 + 10);
  return s;
}

/** Decorative wooden deck and rails aligned to the track tangent. */
export function drawNusantaraBridge(g: Phaser.GameObjects.Graphics, track: Track, s: number): void {
  const p = track.pointAt(s);
  const a = worldToScreen(p.x - p.tx * 120, p.y - p.ty * 120);
  const b = worldToScreen(p.x + p.tx * 120, p.y + p.ty * 120);
  const nx = p.nx;
  const ny = p.ny;
  const half = track.def.halfWidth + 12;
  // Deck is segmented into planks for a readable wooden bridge.
  for (let i = 0; i < 18; i++) {
    const u = -120 + (240 * i) / 18;
    const v = -120 + (240 * (i + 1)) / 18;
    const p0 = worldToScreen(p.x + p.tx * u + nx * half, p.y + p.ty * u + ny * half);
    const p1 = worldToScreen(p.x + p.tx * v + nx * half, p.y + p.ty * v + ny * half);
    const p2 = worldToScreen(p.x + p.tx * v - nx * half, p.y + p.ty * v - ny * half);
    const p3 = worldToScreen(p.x + p.tx * u - nx * half, p.y + p.ty * u - ny * half);
    g.fillStyle(i % 2 ? 0x9a633b : 0xb87945, 1);
    g.beginPath();
    g.moveTo(p0.sx, p0.sy); g.lineTo(p1.sx, p1.sy); g.lineTo(p2.sx, p2.sy); g.lineTo(p3.sx, p3.sy);
    g.closePath(); g.fillPath();
  }
  for (const side of [-1, 1]) {
    const x1 = a.sx + (worldToScreen(p.x + nx * side * (half + 10), p.y + ny * side * (half + 10)).sx - a.sx);
    const y1 = a.sy + (worldToScreen(p.x + nx * side * (half + 10), p.y + ny * side * (half + 10)).sy - a.sy);
    const x2 = b.sx + (worldToScreen(p.x + nx * side * (half + 10), p.y + ny * side * (half + 10)).sx - b.sx);
    const y2 = b.sy + (worldToScreen(p.x + nx * side * (half + 10), p.y + ny * side * (half + 10)).sy - b.sy);
    g.lineStyle(9, 0x70452e, 1); g.lineBetween(x1, y1 - 18, x2, y2 - 18);
    g.lineStyle(5, 0xd69a5e, 1); g.lineBetween(x1, y1 - 18, x2, y2 - 18);
    for (let i = 0; i <= 4; i++) {
      const f = i / 4; const x = x1 + (x2 - x1) * f; const y = y1 + (y2 - y1) * f;
      g.fillStyle(0x70452e, 1); g.fillRect(x - 4, y - 24, 8, 27);
    }
  }
}

export function drawNusantaraLandmarks(g: Phaser.GameObjects.Graphics, track: Track): void {
  const landmarks = [
    { at: 1, side: -1, kind: 'rice' }, { at: 3, side: 1, kind: 'hut' },
    { at: 5, side: -1, kind: 'pond' }, { at: 7, side: 1, kind: 'palms' },
    { at: 9, side: -1, kind: 'hut' }, { at: 11, side: 1, kind: 'rice' },
    { at: 13, side: -1, kind: 'waterfall' }, { at: 4, side: -1, kind: 'palms' },
  ] as const;
  for (const item of landmarks) {
    const cp = track.def.control[item.at % track.def.control.length];
    const prev = track.def.control[(item.at - 1 + track.def.control.length) % track.def.control.length];
    const next = track.def.control[(item.at + 1) % track.def.control.length];
    let nx = -(next[1] - prev[1]); let ny = next[0] - prev[0];
    const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
    const pos = worldToScreen(cp[0] + nx * item.side * 560, cp[1] + ny * item.side * 560);
    ellipse(g, pos.sx, pos.sy + 12, 150, 50, 0x245b49, 0.16);
    if (item.kind === 'rice') drawRiceTerraces(g, pos.sx, pos.sy);
    else if (item.kind === 'hut') drawVillageHouse(g, pos.sx, pos.sy);
    else if (item.kind === 'waterfall') drawWaterfall(g, pos.sx, pos.sy);
    else if (item.kind === 'pond') {
      ellipse(g, pos.sx, pos.sy, 150, 58, 0x38bdf8, 0.82);
      g.lineStyle(4, 0xbaefff, 0.8); g.strokeEllipse(pos.sx, pos.sy, 150, 58);
      for (let j = 0; j < 3; j++) g.lineBetween(pos.sx - 42, pos.sy - 8 + j * 8, pos.sx + 42, pos.sy - 8 + j * 8);
    } else {
      for (let j = 0; j < 3; j++) drawPalm(g, pos.sx + (j - 1) * 48, pos.sy + (j % 2) * 8, 0.9 + j * 0.08);
    }
  }
}
