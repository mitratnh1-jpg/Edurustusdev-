import type * as Phaser from 'phaser';
import type { Track, TrackDefinition } from './trackPath';
import { worldToScreen } from '../core/isoProjection';
import { acak, bidang, jauhDariJalan, lonjong, tidakMenutupJalan, type Tempat } from './alatGambar';

type Gfx = Phaser.GameObjects.Graphics;

const SKALA = 0.92;

export const KOTA_NEON: TrackDefinition = {
  id: 'kota-neon',
  name: 'Kota Neon',
  laps: 3,
  halfWidth: 95,
  samplesPerSegment: 22,
  startOffset: 140,
  checkpoints: [0.2, 0.4, 0.6, 0.8],
  ramps: [{ s: 1300, length: 110 }, { s: 8000, length: 110 }],
  shortcuts: [{ s: 8950, length: 1150, side: 1, depth: 170 }],
  itemBoxes: [
    { s: 850, offsets: [-50, 0, 50] },
    { s: 3000, offsets: [-50, 0, 50] },
    { s: 5250, offsets: [-50, 0, 50] },
    { s: 8450, offsets: [-50, 0, 50] },
    { s: 11100, offsets: [-50, 0, 50] },
  ],
  knowledgeGates: [0.28, 0.54, 0.85],
  obstacles: [
    { id: 'pembatas-1', kind: 'log', s: 2100, d: -30, radius: 40 },
    { id: 'kerucut-1', kind: 'rock', s: 4300, d: 44, radius: 30 },
    { id: 'log-village-1', kind: 'log', s: 6750, d: -10, radius: 40 },
    { id: 'kerucut-2', kind: 'rock', s: 10700, d: -42, radius: 30 },
  ],
  control: ([
    [0, 0], [900, -40], [1800, 0], [2650, 60], [3100, 560], [2950, 1200], [2250, 1400], [1650, 1650], [1700, 2300], [2300, 2650],
    [2200, 3300], [1400, 3500], [500, 3400], [-150, 2950], [-200, 2200], [350, 1700], [250, 1050], [-450, 900], [-850, 350], [-600, -150],
  ] as Array<[number, number]>).map(([x, y]) => [x * SKALA, y * SKALA]),
};

const LAMPU = [0x22d3ee, 0xf472b6, 0xa78bfa, 0xfacc15, 0x4ade80];
const JENDELA = [0xfde68a, 0xfef3c7, 0x7dd3fc];
const DINDING: Array<[number, number, number]> = [
  [0x33436e, 0x26345a, 0x43568a],
  [0x3d3a6b, 0x2d2a54, 0x514d88],
  [0x2f4d66, 0x223a50, 0x3f6480],
];

interface Gedung { x: number; y: number; lx: number; ly: number; t: number; ragam: number; seed: number }

function tegak(g: Gfx, a: [number, number], b: [number, number], z0: number, z1: number, warna: number, alfa = 1): void {
  const p = [worldToScreen(a[0], a[1], z0), worldToScreen(b[0], b[1], z0), worldToScreen(b[0], b[1], z1), worldToScreen(a[0], a[1], z1)];
  g.fillStyle(warna, alfa);
  g.beginPath();
  p.forEach((q, i) => (i === 0 ? g.moveTo(q.sx, q.sy) : g.lineTo(q.sx, q.sy)));
  g.closePath();
  g.fillPath();
}

function gambarGedung(g: Gfx, b: Gedung): void {
  const rnd = acak(b.seed);
  const [terang, gelap, atap] = DINDING[b.ragam % DINDING.length];
  const neon = LAMPU[b.seed % LAMPU.length];
  const kx = b.x + b.lx;
  const ky = b.y + b.ly;
  const x0 = b.x - b.lx;
  const y0 = b.y - b.ly;
  bidang(g, [[x0 - 14, y0 - 14], [kx + 14, y0 - 14], [kx + 14, ky + 14], [x0 - 14, ky + 14]], 0x3a4768);
  tegak(g, [x0, ky], [kx, ky], 0, b.t, terang);
  tegak(g, [kx, y0], [kx, ky], 0, b.t, gelap);
  const s = [worldToScreen(x0, y0, b.t), worldToScreen(kx, y0, b.t), worldToScreen(kx, ky, b.t), worldToScreen(x0, ky, b.t)];
  g.fillStyle(atap, 1);
  g.beginPath();
  s.forEach((q, i) => (i === 0 ? g.moveTo(q.sx, q.sy) : g.lineTo(q.sx, q.sy)));
  g.closePath();
  g.fillPath();
  for (let z = 30; z < b.t - 14; z += 24) {
    for (const muka of [0, 1]) {
      const lebar = muka ? b.ly : b.lx;
      const n = Math.max(2, Math.round(lebar / 26));
      for (let i = 0; i < n; i++) {
        if (rnd() < 0.42) continue;
        const u0 = -lebar + (2 * lebar * (i + 0.2)) / n;
        const u1 = -lebar + (2 * lebar * (i + 0.8)) / n;
        const warna = JENDELA[Math.floor(rnd() * JENDELA.length)];
        if (muka) tegak(g, [kx, b.y + u0], [kx, b.y + u1], z, z + 12, warna, 0.72);
        else tegak(g, [b.x + u0, ky], [b.x + u1, ky], z, z + 12, warna, 0.9);
      }
    }
  }
  tegak(g, [x0, ky], [kx, ky], 2, 18, 0x111a33);
  tegak(g, [x0 + 8, ky], [b.x - 4, ky], 4, 16, neon, 0.85);
  g.lineStyle(4, neon, 0.95);
  g.lineBetween(s[3].sx, s[3].sy, s[2].sx, s[2].sy);
  g.lineBetween(s[2].sx, s[2].sy, s[1].sx, s[1].sy);
  if (b.seed % 3 === 0) {
    const u = b.lx * 0.55;
    tegak(g, [b.x + u - 13, ky], [b.x + u + 13, ky], b.t * 0.34, b.t * 0.86, 0x0f172a);
    const m = 4;
    for (let i = 0; i < m; i++) {
      const z = b.t * 0.36 + ((b.t * 0.48) * i) / m;
      tegak(g, [b.x + u - 8, ky], [b.x + u + 8, ky], z + 3, z + (b.t * 0.48) / m - 3, LAMPU[(b.seed + i) % LAMPU.length]);
    }
  }
}

function gambarPohon(g: Gfx, x: number, y: number, u: number): void {
  lonjong(g, x, y + 2, 44 * u, 16 * u, 0x0b1224, 0.4);
  g.fillStyle(0x6b4a35, 1);
  g.fillRect(x - 3 * u, y - 24 * u, 6 * u, 24 * u);
  lonjong(g, x, y - 34 * u, 44 * u, 32 * u, 0x1f6f5c);
  lonjong(g, x - 6 * u, y - 42 * u, 30 * u, 22 * u, 0x2f9278);
  g.fillStyle(0xfde68a, 0.95);
  for (const [dx, dy] of [[-12, -34], [2, -28], [12, -38], [-2, -48]]) g.fillCircle(x + dx * u, y + dy * u, 2);
}

function gambarWarung(g: Gfx, x: number, y: number, warna: number): void {
  lonjong(g, x, y + 4, 96, 28, 0x0b1224, 0.4);
  lonjong(g, x, y, 104, 34, 0xfde68a, 0.16);
  g.fillStyle(0x7c4a2d, 1);
  g.fillRect(x - 30, y - 20, 60, 20);
  g.fillStyle(0xfef3c7, 1);
  g.fillRect(x - 26, y - 16, 52, 9);
  g.fillStyle(0xcbd5e1, 1);
  g.fillRect(x - 34, y - 52, 4, 52);
  g.fillRect(x + 30, y - 52, 4, 52);
  for (let i = 0; i < 6; i++) {
    g.fillStyle(i % 2 ? 0xf8fafc : warna, 1);
    g.fillRect(x - 42 + i * 14, y - 60, 14, 14);
    g.fillTriangle(x - 42 + i * 14, y - 46, x - 28 + i * 14, y - 46, x - 35 + i * 14, y - 39);
  }
}

function gambarLampuJalan(g: Gfx, track: Track): void {
  const h = track.def.halfWidth;
  let i = 0;
  for (let s = 260; s < track.length - 200; s += 420) {
    const sisi = i++ % 2 ? 1 : -1;
    if (track.limit(s, sisi) > h + 1) continue;
    const p = track.pointAt(s);
    const kaki = worldToScreen(p.x + p.nx * sisi * (h + 34), p.y + p.ny * sisi * (h + 34));
    const kena = worldToScreen(p.x + p.nx * sisi * h * 0.45, p.y + p.ny * sisi * h * 0.45);
    lonjong(g, kena.sx, kena.sy, 190, 96, 0xfde68a, 0.1);
    lonjong(g, kena.sx, kena.sy, 110, 56, 0xfde68a, 0.12);
    const ujungX = kaki.sx + Math.sign(kena.sx - kaki.sx) * 22;
    g.lineStyle(5, 0x94a3b8, 1);
    g.lineBetween(kaki.sx, kaki.sy, kaki.sx, kaki.sy - 78);
    g.lineBetween(kaki.sx, kaki.sy - 78, ujungX, kaki.sy - 84);
    lonjong(g, ujungX, kaki.sy - 81, 26, 14, 0xfde68a, 0.4);
    lonjong(g, ujungX, kaki.sy - 82, 14, 7, 0xfffbeb);
  }
}

export function gambarTanahKota(g: Gfx, track: Track): Tempat[] {
  const h = track.def.halfWidth;
  const m = track.points.length;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of track.points) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  const blok = 230;
  const gang = 34;
  for (let x = x0 - 900; x < x1 + 900; x += blok) {
    for (let y = y0 - 900; y < y1 + 900; y += blok) {
      const kotak: Array<[number, number]> = [[x, y], [x + blok - gang, y], [x + blok - gang, y + blok - gang], [x, y + blok - gang]];
      const q = track.query(x + blok / 2, y + blok / 2);
      if (Math.abs(q.d) > 1100) continue;
      const nada = (Math.round((x - x0) / blok) * 7 + Math.round((y - y0) / blok) * 3) % 5;
      bidang(g, kotak, nada === 0 ? 0x24473f : nada % 2 ? 0x2b375c : 0x283354);
      if (nada !== 2) continue;
      for (let i = 1; i < 6; i++) bidang(g, [[x + 14 + i * 28, y + 20], [x + 17 + i * 28, y + 20], [x + 17 + i * 28, y + 84], [x + 14 + i * 28, y + 84]], 0x64748b);
    }
  }
  for (let i = 0; i < m; i++) {
    const a = track.points[i];
    const b = track.points[(i + 1) % m];
    for (const sisi of [-1, 1]) {
      const la = track.limit(a.s, sisi);
      const lb = track.limit(b.s, sisi);
      bidang(g, [
        [a.x + a.nx * sisi * (h - 4), a.y + a.ny * sisi * (h - 4)], [b.x + b.nx * sisi * (h - 4), b.y + b.ny * sisi * (h - 4)],
        [b.x + b.nx * sisi * (lb + 66), b.y + b.ny * sisi * (lb + 66)], [a.x + a.nx * sisi * (la + 66), a.y + a.ny * sisi * (la + 66)],
      ], i % 2 ? 0x3f4d70 : 0x465579);
    }
  }
  return [];
}

export function gambarDekorKota(g: Gfx, track: Track): void {
  const rnd = acak(41);
  const h = track.def.halfWidth;
  const gedung: Gedung[] = [];
  for (let i = 0; i < 2600 && gedung.length < 150; i++) {
    const p = track.pointAt(rnd() * track.length);
    const sisi = rnd() < 0.5 ? -1 : 1;
    const jarak = h + 170 + rnd() * 560;
    const x = p.x + p.nx * sisi * jarak;
    const y = p.y + p.ny * sisi * jarak;
    const lx = 48 + rnd() * 34;
    const ly = 48 + rnd() * 34;
    const t = 90 + rnd() * 170;
    const sudut: Array<[number, number]> = [[x - lx, y - ly], [x + lx, y - ly], [x + lx, y + ly], [x - lx, y + ly], [x, y]];
    if (!sudut.every(c => jauhDariJalan(track, c[0], c[1], 78) && tidakMenutupJalan(track, c[0], c[1], t, 24))) continue;
    if (gedung.some(b => Math.abs(b.x - x) < b.lx + lx + 34 && Math.abs(b.y - y) < b.ly + ly + 34)) continue;
    gedung.push({ x, y, lx, ly, t, ragam: Math.floor(rnd() * 3), seed: 7 + i });
  }
  const gambar: Array<{ sy: number; f: () => void }> = gedung.map(b => ({ sy: worldToScreen(b.x, b.y).sy, f: () => gambarGedung(g, b) }));
  let kecil = 0;
  for (let i = 0; i < 900 && kecil < 170; i++) {
    const p = track.pointAt(rnd() * track.length);
    const sisi = rnd() < 0.5 ? -1 : 1;
    const jarak = h + 62 + rnd() * 420;
    const x = p.x + p.nx * sisi * jarak;
    const y = p.y + p.ny * sisi * jarak;
    const warung = rnd() < 0.2;
    if (!jauhDariJalan(track, x, y, warung ? 60 : 44) || !tidakMenutupJalan(track, x, y, warung ? 60 : 56, 14)) continue;
    if (gedung.some(b => Math.abs(b.x - x) < b.lx + 46 && Math.abs(b.y - y) < b.ly + 46)) continue;
    const s = worldToScreen(x, y);
    const u = 0.85 + rnd() * 0.4;
    const w = LAMPU[Math.floor(rnd() * LAMPU.length)];
    gambar.push({ sy: s.sy, f: () => (warung ? gambarWarung(g, s.sx, s.sy, w) : gambarPohon(g, s.sx, s.sy, u)) });
    kecil++;
  }
  gambar.sort((a, b) => a.sy - b.sy).forEach(o => o.f());
  gambarLampuJalan(g, track);
  gambarGerbang(g, track);
}

function gambarGerbang(g: Gfx, track: Track): void {
  const p = track.pointAt(track.length - track.def.startOffset + 20);
  const h = track.def.halfWidth + 18;
  const a = worldToScreen(p.x + p.nx * h, p.y + p.ny * h);
  const b = worldToScreen(p.x - p.nx * h, p.y - p.ny * h);
  for (const q of [a, b]) {
    g.fillStyle(0x0f172a, 1);
    g.fillRect(q.sx - 8, q.sy - 132, 16, 132);
    g.fillStyle(0x22d3ee, 1);
    g.fillRect(q.sx - 2, q.sy - 126, 4, 120);
  }
  const n = 12;
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const x0 = a.sx + (b.sx - a.sx) * t0;
    const x1 = a.sx + (b.sx - a.sx) * t1;
    const y0 = a.sy + (b.sy - a.sy) * t0 - 132;
    const y1 = a.sy + (b.sy - a.sy) * t1 - 132;
    g.fillStyle(0x0f172a, 1);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.lineTo(x1, y1 + 28);
    g.lineTo(x0, y0 + 28);
    g.closePath();
    g.fillPath();
    g.fillStyle(i % 2 ? 0xf8fafc : 0xef4444, 1);
    g.beginPath();
    g.moveTo(x0 + 2, y0 + 7);
    g.lineTo(x1 - 2, y1 + 7);
    g.lineTo(x1 - 2, y1 + 21);
    g.lineTo(x0 + 2, y0 + 21);
    g.closePath();
    g.fillPath();
  }
}

export function gambarRintanganKota(g: Gfx, kind: 'log' | 'rock', x: number, y: number): void {
  if (kind === 'log') {
    g.fillStyle(0x64748b, 1);
    g.fillRect(x - 24, y - 8, 5, 16);
    g.fillRect(x + 19, y - 8, 5, 16);
    for (let i = 0; i < 6; i++) {
      g.fillStyle(i % 2 ? 0xf8fafc : 0xf97316, 1);
      g.fillRect(x - 30 + i * 10, y - 18, 10, 12);
    }
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(x - 24, y - 22, 4);
    g.fillCircle(x + 24, y - 22, 4);
    return;
  }
  for (const [dx, dy] of [[-14, 0], [12, 4]]) {
    g.fillStyle(0xc2410c, 1);
    g.fillRect(x + dx - 11, y + dy + 1, 22, 5);
    g.fillStyle(0xf97316, 1);
    g.fillTriangle(x + dx - 8, y + dy + 2, x + dx + 8, y + dy + 2, x + dx, y + dy - 26);
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(x + dx - 5, y + dy - 11, 10, 4);
  }
}
