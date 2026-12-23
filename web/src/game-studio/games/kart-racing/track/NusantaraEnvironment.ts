import type * as Phaser from 'phaser';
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

export interface WarnaAir { dalam: number; terang: number; riak: number }
export interface WarnaJembatan { papan: [number, number]; pagar: [number, number] }

export const AIR_NUSANTARA: WarnaAir = { dalam: 0x168fc0, terang: 0x39b9d7, riak: 0xa4efff };
export const JEMBATAN_NUSANTARA: WarnaJembatan = { papan: [0xb87945, 0x9a633b], pagar: [0x70452e, 0xd69a5e] };

/** Paint a shallow river beneath the road; the road is drawn afterwards. */
export function drawNusantaraWaterCrossing(g: Phaser.GameObjects.Graphics, track: Track, warna: WarnaAir = AIR_NUSANTARA): number {
  const s = track.length * 0.43;
  const p = track.pointAt(s);
  const q = worldToScreen(p.x, p.y);
  ellipse(g, q.sx, q.sy, 620, 250, warna.dalam, 0.9);
  ellipse(g, q.sx, q.sy, 560, 190, warna.terang, 0.9);
  g.lineStyle(5, warna.riak, 0.75);
  for (let i = -2; i <= 2; i++) g.lineBetween(q.sx - 220, q.sy + i * 28, q.sx + 220, q.sy + i * 28 + 10);
  return s;
}

/** Decorative wooden deck and rails aligned to the track tangent. */
export function drawNusantaraBridge(g: Phaser.GameObjects.Graphics, track: Track, s: number, warna: WarnaJembatan = JEMBATAN_NUSANTARA): void {
  const p = track.pointAt(s);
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
    g.fillStyle(warna.papan[i % 2], 1);
    g.beginPath();
    g.moveTo(p0.sx, p0.sy); g.lineTo(p1.sx, p1.sy); g.lineTo(p2.sx, p2.sy); g.lineTo(p3.sx, p3.sy);
    g.closePath(); g.fillPath();
  }
  for (const side of [-1, 1]) {
    const off = side * (half + 2);
    const a = worldToScreen(p.x - p.tx * 120 + nx * off, p.y - p.ty * 120 + ny * off);
    const b = worldToScreen(p.x + p.tx * 120 + nx * off, p.y + p.ty * 120 + ny * off);
    const x1 = a.sx;
    const y1 = a.sy;
    const x2 = b.sx;
    const y2 = b.sy;
    g.lineStyle(9, warna.pagar[0], 1); g.lineBetween(x1, y1 - 18, x2, y2 - 18);
    g.lineStyle(5, warna.pagar[1], 1); g.lineBetween(x1, y1 - 18, x2, y2 - 18);
    for (let i = 0; i <= 4; i++) {
      const f = i / 4; const x = x1 + (x2 - x1) * f; const y = y1 + (y2 - y1) * f;
      g.fillStyle(warna.pagar[0], 1); g.fillRect(x - 4, y - 24, 8, 27);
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
    const pos = worldToScreen(cp[0] + nx * item.side * 330, cp[1] + ny * item.side * 330);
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

function lcg(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

function poly(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, color: number, alpha = 1): void {
  g.fillStyle(color, alpha);
  g.beginPath();
  pts.forEach((p, i) => {
    const s = worldToScreen(p[0], p[1]);
    if (i === 0) g.moveTo(s.sx, s.sy);
    else g.lineTo(s.sx, s.sy);
  });
  g.closePath();
  g.fillPath();
}

/** Alas tanah: bercak rumput dan petak sawah bertingkat di kiri-kanan jalan. Digambar sebelum jalan. */
export function drawNusantaraGround(g: Phaser.GameObjects.Graphics, track: Track): Array<{ x: number; y: number }> {
  const rnd = lcg(11);
  const half = track.def.halfWidth;
  const fields: Array<{ x: number; y: number }> = [];
  const far = (x: number, y: number, extra: number): boolean => {
    const q = track.query(x, y);
    return Math.abs(q.d) > track.limit(q.s, q.d > 0 ? 1 : -1) + extra;
  };
  // Bercak rumput agar hamparan tidak polos.
  for (let i = 0; i < 520; i++) {
    const p = track.pointAt(rnd() * track.length);
    const side = rnd() < 0.5 ? -1 : 1;
    const off = half + 60 + rnd() * 900;
    const x = p.x + p.nx * side * off + (rnd() - 0.5) * 300;
    const y = p.y + p.ny * side * off + (rnd() - 0.5) * 300;
    if (!far(x, y, 40)) continue;
    const s = worldToScreen(x, y);
    g.fillStyle(rnd() < 0.5 ? 0x74b85a : 0x93d070, 0.55);
    g.fillEllipse(s.sx, s.sy, 90 + rnd() * 160, 30 + rnd() * 50);
  }
  // Sawah: blok sejajar jalan, tiap blok empat petak dengan pematang tanah.
  for (let s = 150; s < track.length; s += 330) {
    for (const side of [-1, 1]) {
      if (rnd() < 0.25) continue;
      const p = track.pointAt(s);
      const near = half + 150;
      const L = 280;
      const W = 250;
      const cx = p.x + p.nx * side * (near + W / 2);
      const cy = p.y + p.ny * side * (near + W / 2);
      const pt = (u: number, v: number): [number, number] => [cx + p.tx * u + p.nx * side * v, cy + p.ty * u + p.ny * side * v];
      const corners = [pt(-L / 2, -W / 2), pt(L / 2, -W / 2), pt(L / 2, W / 2), pt(-L / 2, W / 2), pt(0, 0)];
      if (!corners.every(c => far(c[0], c[1], 90))) continue;
      if (fields.some(f => Math.hypot(f.x - cx, f.y - cy) < 300)) continue;
      fields.push({ x: cx, y: cy });
      poly(g, [pt(-L / 2 - 8, -W / 2 - 8), pt(L / 2 + 8, -W / 2 - 8), pt(L / 2 + 8, W / 2 + 8), pt(-L / 2 - 8, W / 2 + 8)], 0xb9a36f);
      const strips = 4;
      for (let k = 0; k < strips; k++) {
        const v0 = -W / 2 + (W * k) / strips + 4;
        const v1 = -W / 2 + (W * (k + 1)) / strips - 4;
        const col = (k + Math.floor(s / 330)) % 2 ? 0x8fcf5a : 0xa6dc6c;
        poly(g, [pt(-L / 2, v0), pt(L / 2, v0), pt(L / 2, v1), pt(-L / 2, v1)], col);
        for (let r = 1; r < 8; r++) {
          const u = -L / 2 + (L * r) / 8;
          const a = worldToScreen(...pt(u, v0 + 4));
          const b = worldToScreen(...pt(u, v1 - 4));
          g.lineStyle(2, 0x6fb046, 0.55);
          g.lineBetween(a.sx, a.sy, b.sx, b.sy);
        }
      }
    }
  }
  return fields;
}

type PropKind = 'palm' | 'banana' | 'bush' | 'hut' | 'bamboo' | 'candi' | 'gapura';
export interface NusantaraProp {
  x: number;
  y: number;
  kind: PropKind;
  scale: number;
  sy: number;
}

function drawBanana(g: Phaser.GameObjects.Graphics, x: number, y: number, sc: number): void {
  g.fillStyle(0x6f8f3c, 1);
  g.fillRect(x - 3 * sc, y - 34 * sc, 6 * sc, 34 * sc);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI + (Math.PI * (i + 0.5)) / 5;
    const ex = x + Math.cos(a) * 34 * sc;
    const ey = y - 34 * sc + Math.sin(a) * 18 * sc;
    g.fillStyle(i % 2 ? 0x56b04e : 0x6cc65c, 1);
    g.fillTriangle(x, y - 34 * sc, ex - 6 * sc, ey + 8 * sc, ex + 6 * sc, ey - 4 * sc);
  }
  g.fillStyle(0xf0c93a, 1);
  g.fillEllipse(x + 4 * sc, y - 26 * sc, 8 * sc, 12 * sc);
}

function drawBush(g: Phaser.GameObjects.Graphics, x: number, y: number, sc: number): void {
  ellipse(g, x, y - 6 * sc, 46 * sc, 22 * sc, 0x3f9a4a);
  ellipse(g, x - 10 * sc, y - 12 * sc, 28 * sc, 18 * sc, 0x57b65a);
  ellipse(g, x + 11 * sc, y - 11 * sc, 26 * sc, 17 * sc, 0x4aa850);
  g.fillStyle(0xf26b7a, 1);
  g.fillCircle(x - 6 * sc, y - 14 * sc, 3 * sc);
  g.fillCircle(x + 9 * sc, y - 12 * sc, 3 * sc);
}

function drawBamboo(g: Phaser.GameObjects.Graphics, x: number, y: number, sc: number): void {
  for (let i = 0; i < 5; i++) {
    const bx = x + (i - 2) * 7 * sc;
    const h = (62 + (i % 3) * 14) * sc;
    g.lineStyle(4 * sc, i % 2 ? 0x9bb84a : 0x7ea53c, 1);
    g.lineBetween(bx, y, bx + (i - 2) * 2 * sc, y - h);
    g.fillStyle(0x5f9132, 1);
    g.fillTriangle(bx + (i - 2) * 2 * sc, y - h, bx - 14 * sc, y - h + 12 * sc, bx + 12 * sc, y - h + 6 * sc);
  }
}

function drawCandi(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  ellipse(g, x, y + 8, 190, 50, 0x214b3c, 0.2);
  const tiers = [[150, 38], [118, 36], [86, 34], [54, 32]];
  let yy = y;
  tiers.forEach(([w, h], i) => {
    g.fillStyle(i % 2 ? 0x8f8a80 : 0x9d988d, 1);
    g.fillRect(x - w / 2, yy - h, w, h);
    g.fillStyle(0x6e6a62, 1);
    g.fillRect(x - w / 2, yy - 6, w, 6);
    yy -= h - 4;
  });
  g.fillStyle(0x4a463f, 1);
  g.fillRect(x - 10, y - 30, 20, 30);
  g.fillStyle(0x9d988d, 1);
  g.fillTriangle(x - 18, yy, x + 18, yy, x, yy - 38);
  g.fillStyle(0xd9a441, 1);
  g.fillCircle(x, yy - 40, 4);
}

function drawGapura(g: Phaser.GameObjects.Graphics, track: Track, s: number): void {
  const p = track.pointAt(s);
  const half = track.def.halfWidth + 16;
  const a = worldToScreen(p.x + p.nx * half, p.y + p.ny * half);
  const b = worldToScreen(p.x - p.nx * half, p.y - p.ny * half);
  for (const q of [a, b]) {
    g.fillStyle(0x8a5a35, 1);
    g.fillRect(q.sx - 7, q.sy - 120, 14, 120);
    g.fillStyle(0xdc2626, 1);
    g.fillRect(q.sx - 9, q.sy - 120, 18, 14);
  }
  const n = 10;
  for (let i = 0; i < n; i++) {
    const x0 = a.sx + ((b.sx - a.sx) * i) / n;
    const y0 = a.sy + ((b.sy - a.sy) * i) / n - 118;
    const x1 = a.sx + ((b.sx - a.sx) * (i + 1)) / n;
    const y1 = a.sy + ((b.sy - a.sy) * (i + 1)) / n - 118;
    g.fillStyle(i % 2 ? 0xf8fafc : 0xdc2626, 1);
    g.fillTriangle(x0, y0 - 6, x1, y1 - 6, (x0 + x1) / 2, (y0 + y1) / 2 + 22);
    g.lineStyle(3, 0x7a4a2a, 1);
    g.lineBetween(x0, y0 - 6, x1, y1 - 6);
  }
}

/** Props Nusantara bertumpuk menurut kedalaman layar: palem, pisang, semak, rumah, rumpun bambu, candi. */
export function buildNusantaraProps(track: Track, fields: Array<{ x: number; y: number }>): NusantaraProp[] {
  const rnd = lcg(29);
  const half = track.def.halfWidth;
  const out: NusantaraProp[] = [];
  const add = (x: number, y: number, kind: PropKind, scale: number) => out.push({ x, y, kind, scale, sy: worldToScreen(x, y).sy });
  for (let i = 0; i < 900 && out.length < 340; i++) {
    const p = track.pointAt(rnd() * track.length);
    const side = rnd() < 0.5 ? -1 : 1;
    const off = half + 70 + rnd() * 650;
    const x = p.x + p.nx * side * off + (rnd() - 0.5) * 140;
    const y = p.y + p.ny * side * off + (rnd() - 0.5) * 140;
    const q = track.query(x, y);
    if (Math.abs(q.d) < track.limit(q.s, q.d > 0 ? 1 : -1) + 70) continue;
    if (fields.some(f => Math.hypot(f.x - x, f.y - y) < 200)) continue;
    const r = rnd();
    const kind: PropKind = r < 0.42 ? 'palm' : r < 0.6 ? 'banana' : r < 0.78 ? 'bush' : r < 0.9 ? 'bamboo' : 'hut';
    add(x, y, kind, 0.8 + rnd() * 0.5);
  }
  for (const cp of [8]) {
    const c = track.def.control[cp];
    add(c[0] - 260, c[1] - 160, 'candi', 1);
  }
  return out.sort((a, b) => a.sy - b.sy);
}

export function drawNusantaraProps(g: Phaser.GameObjects.Graphics, track: Track, props: NusantaraProp[]): void {
  for (const pr of props) {
    const s = worldToScreen(pr.x, pr.y);
    ellipse(g, s.sx, s.sy + 2, 54 * pr.scale, 20 * pr.scale, 0x1d4a30, 0.22);
    if (pr.kind === 'palm') drawPalm(g, s.sx, s.sy, pr.scale * 1.15);
    else if (pr.kind === 'banana') drawBanana(g, s.sx, s.sy, pr.scale);
    else if (pr.kind === 'bush') drawBush(g, s.sx, s.sy, pr.scale);
    else if (pr.kind === 'bamboo') drawBamboo(g, s.sx, s.sy, pr.scale);
    else if (pr.kind === 'hut') drawVillageHouse(g, s.sx, s.sy);
    else if (pr.kind === 'candi') drawCandi(g, s.sx, s.sy);
  }
  drawGapura(g, track, track.length - track.def.startOffset + 20);
}
