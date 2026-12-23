import type * as Phaser from 'phaser';
import type { Track, TrackDefinition } from './trackPath';
import { worldToScreen } from '../core/isoProjection';
import { acak, jauhDariJalan, lonjong, tidakMenutupJalan, type Tempat } from './alatGambar';

type Gfx = Phaser.GameObjects.Graphics;

const SKALA = 0.88;

export const RIMBA_CANDI: TrackDefinition = {
  id: 'rimba-candi',
  name: 'Rimba Candi',
  laps: 3,
  halfWidth: 95,
  samplesPerSegment: 22,
  startOffset: 140,
  checkpoints: [0.2, 0.4, 0.6, 0.8],
  ramps: [{ s: 1350, length: 110 }, { s: 9820, length: 110 }],
  shortcuts: [{ s: 7180, length: 1150, side: 1, depth: 180 }],
  itemBoxes: [
    { s: 850, offsets: [-50, 0, 50] },
    { s: 2500, offsets: [-50, 0, 50] },
    { s: 5300, offsets: [-50, 0, 50] },
    { s: 8600, offsets: [-50, 0, 50] },
    { s: 11150, offsets: [-50, 0, 50] },
  ],
  knowledgeGates: [0.28, 0.56, 0.84],
  obstacles: [
    { id: 'batang-1', kind: 'log', s: 1900, d: 30, radius: 42 },
    { id: 'batu-1', kind: 'rock', s: 4200, d: -44, radius: 34 },
    { id: 'log-village-1', kind: 'log', s: 6900, d: 14, radius: 40 },
    { id: 'batu-2', kind: 'rock', s: 10420, d: 42, radius: 34 },
  ],
  control: ([
    [0, 0], [750, 180], [1500, -80], [2300, -150], [2900, 350], [2750, 1050], [2050, 1150], [1450, 1500], [1900, 2100], [2600, 2250], [2900, 2850],
    [2400, 3350], [1600, 3200], [1000, 2700], [350, 2950], [-350, 2700], [-500, 2000], [100, 1550], [-100, 950], [-800, 700], [-1000, 50], [-500, -300],
  ] as Array<[number, number]>).map(([x, y]) => [x * SKALA, y * SKALA]),
};

type Jenis = 'pohon' | 'pakis' | 'pisang' | 'arca' | 'stupa' | 'tiang' | 'candi';

function gambarPohonRimba(g: Gfx, x: number, y: number, u: number, ragam: number): void {
  lonjong(g, x, y + 4, 92 * u, 30 * u, 0x12351f, 0.45);
  g.fillStyle(0x5b4030, 1);
  g.fillTriangle(x - 22 * u, y + 3 * u, x - 4 * u, y - 26 * u, x + 2 * u, y + 2 * u);
  g.fillTriangle(x + 22 * u, y + 3 * u, x + 4 * u, y - 26 * u, x - 2 * u, y + 2 * u);
  g.fillRect(x - 8 * u, y - 78 * u, 16 * u, 80 * u);
  g.fillStyle(0x7a5740, 1);
  g.fillRect(x - 6 * u, y - 78 * u, 5 * u, 78 * u);
  const daun = ragam % 2 ? [0x1f6b3a, 0x2f8a48, 0x4faa58] : [0x1b5f45, 0x2a7d58, 0x47a070];
  lonjong(g, x, y - 86 * u, 112 * u, 52 * u, daun[0]);
  lonjong(g, x - 26 * u, y - 98 * u, 68 * u, 40 * u, daun[1]);
  lonjong(g, x + 28 * u, y - 100 * u, 62 * u, 38 * u, daun[1]);
  lonjong(g, x - 4 * u, y - 114 * u, 70 * u, 38 * u, daun[2]);
  g.lineStyle(2, 0x4f8f45, 0.9);
  for (const dx of [-36, -14, 30]) g.lineBetween(x + dx * u, y - 74 * u, x + (dx + 3) * u, y - (44 - (dx % 7)) * u);
}

function gambarPakis(g: Gfx, x: number, y: number, u: number): void {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (Math.PI * i) / 6;
    const ex = x + Math.cos(a) * 26 * u;
    const ey = y - 6 * u + Math.sin(a) * 20 * u;
    g.fillStyle(i % 2 ? 0x3f9a4a : 0x5cb85f, 1);
    g.fillTriangle(x - 3 * u, y, x + 3 * u, y, ex, ey);
  }
}

function gambarPisang(g: Gfx, x: number, y: number, u: number): void {
  g.fillStyle(0x7f9a48, 1);
  g.fillRect(x - 4 * u, y - 36 * u, 8 * u, 36 * u);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI + (Math.PI * (i + 0.5)) / 6;
    const ex = x + Math.cos(a) * 40 * u;
    const ey = y - 38 * u + Math.sin(a) * 22 * u;
    g.fillStyle(i % 2 ? 0x4aa54e : 0x67c25f, 1);
    g.fillTriangle(x, y - 38 * u, ex - 7 * u, ey + 9 * u, ex + 7 * u, ey - 5 * u);
  }
}

function gambarStupa(g: Gfx, x: number, y: number, u: number): void {
  lonjong(g, x, y + 3, 64 * u, 22 * u, 0x12351f, 0.4);
  lonjong(g, x, y - 4 * u, 56 * u, 20 * u, 0x7c7a70);
  lonjong(g, x, y - 10 * u, 48 * u, 17 * u, 0x959288);
  g.fillStyle(0x8a877c, 1);
  g.fillRoundedRect(x - 18 * u, y - 40 * u, 36 * u, 30 * u, 14 * u);
  g.fillStyle(0xa5a297, 1);
  g.fillRoundedRect(x - 14 * u, y - 40 * u, 14 * u, 28 * u, 7 * u);
  g.fillStyle(0x4d4b44, 1);
  for (const dx of [-9, 0, 9]) g.fillRect(x + dx * u - 2 * u, y - 28 * u, 4 * u, 6 * u);
  g.fillStyle(0x8a877c, 1);
  g.fillTriangle(x - 6 * u, y - 38 * u, x + 6 * u, y - 38 * u, x, y - 62 * u);
  lonjong(g, x - 12 * u, y - 13 * u, 18 * u, 7 * u, 0x5a8f4a, 0.9);
}

function gambarArca(g: Gfx, x: number, y: number, u: number): void {
  lonjong(g, x, y + 3, 50 * u, 18 * u, 0x12351f, 0.4);
  g.fillStyle(0x7c7a70, 1);
  g.fillRect(x - 17 * u, y - 14 * u, 34 * u, 15 * u);
  g.fillStyle(0x9b988d, 1);
  g.fillRoundedRect(x - 13 * u, y - 44 * u, 26 * u, 32 * u, 6 * u);
  g.fillCircle(x, y - 50 * u, 10 * u);
  g.fillTriangle(x - 9 * u, y - 55 * u, x + 9 * u, y - 55 * u, x, y - 72 * u);
  g.fillStyle(0x55534b, 1);
  g.fillRect(x - 5 * u, y - 51 * u, 3 * u, 3 * u);
  g.fillRect(x + 2 * u, y - 51 * u, 3 * u, 3 * u);
  lonjong(g, x + 8 * u, y - 14 * u, 18 * u, 7 * u, 0x5a8f4a, 0.9);
}

function gambarTiang(g: Gfx, x: number, y: number, u: number): void {
  lonjong(g, x, y + 2, 34 * u, 13 * u, 0x12351f, 0.4);
  g.fillStyle(0x8a877c, 1);
  g.fillRect(x - 9 * u, y - 54 * u, 18 * u, 54 * u);
  g.fillStyle(0xa5a297, 1);
  g.fillRect(x - 9 * u, y - 54 * u, 6 * u, 54 * u);
  g.fillStyle(0x6f6d63, 1);
  g.fillRect(x - 13 * u, y - 60 * u, 26 * u, 8 * u);
  g.fillRect(x - 13 * u, y - 6 * u, 26 * u, 8 * u);
  g.lineStyle(3, 0x4f8f45, 1);
  g.lineBetween(x + 6 * u, y - 56 * u, x + 2 * u, y - 26 * u);
}

function gambarCandiBesar(g: Gfx, x: number, y: number): void {
  lonjong(g, x, y + 10, 300, 78, 0x12351f, 0.4);
  const susun: Array<[number, number]> = [[236, 34], [196, 30], [156, 44], [112, 30], [74, 26]];
  let yy = y;
  susun.forEach(([w, h], i) => {
    g.fillStyle(i % 2 ? 0x918d80 : 0x827e72, 1);
    g.fillRect(x - w / 2, yy - h, w, h);
    g.fillStyle(0xa9a598, 1);
    g.fillRect(x - w / 2, yy - h, w, 6);
    g.fillStyle(0x5f5c52, 1);
    g.fillRect(x + w / 2 - 12, yy - h + 6, 12, h - 6);
    if (i !== 2) for (let j = 0; j < 4; j++) {
      g.fillStyle(0x6b685d, 1);
      g.fillRect(x - w / 2 + 14 + j * ((w - 40) / 4), yy - h + 12, (w - 40) / 8, h - 18);
    }
    yy -= h;
  });
  g.fillStyle(0x2d2a24, 1);
  g.fillRoundedRect(x - 18, y - 106, 36, 42, 12);
  for (let i = 0; i < 6; i++) {
    g.fillStyle(i % 2 ? 0xa9a598 : 0x918d80, 1);
    g.fillRect(x - 22, y - 10 * (i + 1) - 2, 44, 10);
  }
  g.fillStyle(0x918d80, 1);
  g.fillTriangle(x - 26, yy, x + 26, yy, x, yy - 46);
  g.fillStyle(0xd9a441, 1);
  g.fillCircle(x, yy - 47, 5);
  for (const [dx, dy, w] of [[-94, -32, 40], [70, -62, 34], [-40, -106, 30]]) lonjong(g, x + dx, y + dy, w, 10, 0x4f8f45, 0.95);
}

export function gambarTanahRimba(g: Gfx, track: Track): Tempat[] {
  const rnd = acak(17);
  const h = track.def.halfWidth;
  const m = track.points.length;
  for (let i = 0; i < 620; i++) {
    const p = track.pointAt(rnd() * track.length);
    const sisi = rnd() < 0.5 ? -1 : 1;
    const jarak = h + 50 + rnd() * 900;
    const x = p.x + p.nx * sisi * jarak + (rnd() - 0.5) * 260;
    const y = p.y + p.ny * sisi * jarak + (rnd() - 0.5) * 260;
    if (!jauhDariJalan(track, x, y, 30)) continue;
    const s = worldToScreen(x, y);
    lonjong(g, s.sx, s.sy, 90 + rnd() * 190, 30 + rnd() * 60, rnd() < 0.5 ? 0x2c6338 : 0x438a4e, 0.6);
  }
  for (let i = 0; i < m; i++) {
    const a = track.points[i];
    if (i % 2) continue;
    for (const sisi of [-1, 1]) {
      const l = track.limit(a.s, sisi) + 26;
      const s = worldToScreen(a.x + a.nx * sisi * l, a.y + a.ny * sisi * l);
      lonjong(g, s.sx, s.sy, 74 + (i % 5) * 8, 34, i % 4 ? 0x6d5a3c : 0x7a6744, 0.75);
    }
  }
  return [];
}

export function gambarDekorRimba(g: Gfx, track: Track): void {
  const rnd = acak(23);
  const h = track.def.halfWidth;
  const isi: Array<{ x: number; y: number; jenis: Jenis; u: number; r: number; sy: number }> = [];
  const tambah = (x: number, y: number, jenis: Jenis, u: number, r = 0) => isi.push({ x, y, jenis, u, r, sy: worldToScreen(x, y).sy });
  for (const f of [0.17, 0.5, 0.88]) {
    for (const geser of [0, 200, -200, 420, -420, 640]) {
      const p = track.pointAt(track.length * f + geser);
      const sisi = [-1, 1].find(c => {
        const x = p.x + p.nx * c * (h + 300);
        const y = p.y + p.ny * c * (h + 300);
        return [-150, 0, 150].every(d => tidakMenutupJalan(track, x + d * 0.58, y - d * 0.58, 220, 40));
      });
      if (!sisi) continue;
      tambah(p.x + p.nx * sisi * (h + 300), p.y + p.ny * sisi * (h + 300), 'candi', 1);
      break;
    }
  }
  const candi = isi.slice();
  for (let i = 0; i < 2200 && isi.length < 330; i++) {
    const p = track.pointAt(rnd() * track.length);
    const sisi = rnd() < 0.5 ? -1 : 1;
    const jarak = h + 58 + rnd() * 640;
    const x = p.x + p.nx * sisi * jarak + (rnd() - 0.5) * 120;
    const y = p.y + p.ny * sisi * jarak + (rnd() - 0.5) * 120;
    const r = rnd();
    const jenis: Jenis = r < 0.46 ? 'pohon' : r < 0.68 ? 'pakis' : r < 0.8 ? 'pisang' : r < 0.87 ? 'tiang' : r < 0.94 ? 'stupa' : 'arca';
    const u = 0.85 + rnd() * 0.5;
    const tinggi = jenis === 'pohon' ? 134 * u : jenis === 'pakis' ? 24 * u : 66 * u;
    if (!jauhDariJalan(track, x, y, jenis === 'pohon' ? 56 : 34) || !tidakMenutupJalan(track, x, y, tinggi, jenis === 'pohon' ? 48 : 16)) continue;
    if (candi.some(c => Math.hypot(c.x - x, c.y - y) < 240)) continue;
    if (isi.some(c => Math.hypot(c.x - x, c.y - y) < 46)) continue;
    tambah(x, y, jenis, u, i);
  }
  isi.sort((a, b) => a.sy - b.sy);
  for (const o of isi) {
    const s = worldToScreen(o.x, o.y);
    if (o.jenis === 'pohon') gambarPohonRimba(g, s.sx, s.sy, o.u, o.r);
    else if (o.jenis === 'pakis') gambarPakis(g, s.sx, s.sy, o.u);
    else if (o.jenis === 'pisang') gambarPisang(g, s.sx, s.sy, o.u);
    else if (o.jenis === 'stupa') gambarStupa(g, s.sx, s.sy, o.u * 1.1);
    else if (o.jenis === 'arca') gambarArca(g, s.sx, s.sy, o.u);
    else if (o.jenis === 'tiang') gambarTiang(g, s.sx, s.sy, o.u);
    else gambarCandiBesar(g, s.sx, s.sy);
  }
  gambarGapuraBatu(g, track);
}

function gambarGapuraBatu(g: Gfx, track: Track): void {
  const p = track.pointAt(track.length - track.def.startOffset + 20);
  const h = track.def.halfWidth + 34;
  const kaki = [worldToScreen(p.x + p.nx * h, p.y + p.ny * h), worldToScreen(p.x - p.nx * h, p.y - p.ny * h)].sort((a, b) => a.sx - b.sx);
  kaki.forEach((q, i) => {
    const arah = i === 0 ? -1 : 1;
    const dalam = q.sx - arah * 16;
    lonjong(g, q.sx + arah * 12, q.sy + 4, 78, 26, 0x12351f, 0.4);
    for (let t = 0; t < 6; t++) {
      const w = 54 - t * 8;
      const x0 = arah < 0 ? dalam - w : dalam;
      g.fillStyle(t % 2 ? 0xa85a3c : 0x94492f, 1);
      g.fillRect(x0, q.sy - 22 * (t + 1), w, 22);
      g.fillStyle(0xc98a5e, 1);
      g.fillRect(x0, q.sy - 22 * (t + 1), w, 4);
    }
    g.fillStyle(0xd9a441, 1);
    g.fillTriangle(dalam, q.sy - 132, dalam + arah * 14, q.sy - 132, dalam, q.sy - 156);
  });
}

export function gambarRintanganRimba(g: Gfx, kind: 'log' | 'rock', x: number, y: number): void {
  if (kind === 'log') {
    g.fillStyle(0x5b4030, 1);
    g.fillRoundedRect(x - 30, y - 9, 60, 18, 8);
    g.fillStyle(0x7a5740, 1);
    g.fillRoundedRect(x - 28, y - 9, 54, 7, 4);
    lonjong(g, x + 27, y, 9, 16, 0xd6a66b);
    lonjong(g, x - 8, y - 9, 26, 8, 0x5a8f4a);
    return;
  }
  g.fillStyle(0x7c7a70, 1);
  g.fillRoundedRect(x - 20, y - 18, 40, 24, 6);
  g.fillStyle(0xa5a297, 1);
  g.fillRoundedRect(x - 17, y - 26, 30, 14, 5);
  lonjong(g, x - 4, y - 25, 20, 7, 0x5a8f4a);
}
