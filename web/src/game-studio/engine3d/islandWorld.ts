import type { IslandZoneStage } from '../contentAdapter';
import type { Mission } from '../types';

export interface IslandCheckpoint {
  mission: Mission;
  zoneIndex: number;
  zoneTitle: string;
  x: number;
  z: number;
  accent: string;
}

export interface IslandGate {
  id: string;
  zoneIndex: number;
  z: number;
  halfWidth: number;
  label: string;
}

export type JenisTanaman = 'pohon' | 'bambu' | 'pisang' | 'kamboja' | 'mangrove' | 'pakis' | 'rotan' | 'keladi';

export interface Tanaman {
  jenis: JenisTanaman;
  bab: number;
  x: number;
  z: number;
  skala: number;
  rot: number;
}

export interface Letak {
  x: number;
  z: number;
  rot?: number;
}

export interface IslandLayout {
  checkpoints: IslandCheckpoint[];
  gates: IslandGate[];
  trees: { x: number; z: number; scale: number; rot: number }[];
  rocks: { x: number; z: number; scale: number; rot: number }[];
  bushes: { x: number; z: number; scale: number; tint: number }[];
  pillars: { x: number; z: number; scale: number; rot: number }[];
  tanaman: Tanaman[];
  chestPos: { x: number; z: number };
  lighthousePos: { x: number; z: number };
  spawnPos: { x: number; z: number };
}

export interface Kawasan {
  judul: string;
  tempat: string;
  cerita: string;
  awal: number;
  akhir: number;
  mulai: { x: number; z: number };
  warna: string;
}

export const WATER_LEVEL = -0.35;
export const LEBAR_MEDAN = 52;
export const PANJANG_MEDAN = 148;
export const SEGMEN_X = 80;
export const SEGMEN_Z = 228;
export const ISLAND_PLAY_HALF_X = 17.2;
export const ISLAND_PLAY_MIN_Z = -64;
export const ISLAND_PLAY_MAX_Z = 63.5;
export const Z_GERBANG = [39, 13.5, -13, -38];

export const KAWASAN: Kawasan[] = [
  { judul: 'Pulau yang Hilang', tempat: 'Pantai dan Desa Nelayan', cerita: 'Peta pulau robek tertiup badai. Kumpulkan pecahannya di sekitar desa.', awal: 70.5, akhir: 39, mulai: { x: 0, z: 61 }, warna: '#0284c7' },
  { judul: 'Hutan yang Menyimpan Rahasia', tempat: 'Hutan Tropis', cerita: 'Dua batu pijak tua menahan gerbang hutan. Beban yang tepat akan membukanya.', awal: 39, akhir: 13.5, mulai: { x: 0, z: 36 }, warna: '#059669' },
  { judul: 'Sungai dan Gua Tersembunyi', tempat: 'Sungai dan Gua Karst', cerita: 'Jembatan tenggelam di dasar sungai. Tiga tuas mengangkatnya bila urutannya benar.', awal: 13.5, akhir: -13, mulai: { x: 0, z: 10.9 }, warna: '#0f766e' },
  { judul: 'Candi yang Terlupakan', tempat: 'Pelataran Candi', cerita: 'Tiga arca harus menghadap arah yang tertulis di prasasti.', awal: -13, akhir: -38, mulai: { x: 0, z: -15.4 }, warna: '#b45309' },
  { judul: 'Misteri di Balik Pulau', tempat: 'Puncak Mercusuar', cerita: 'Mercusuar padam. Pantulkan cahaya lewat tiga cermin sampai menyala lagi.', awal: -38, akhir: -64, mulai: { x: 0, z: -40.6 }, warna: '#7c3aed' },
];

export const PECAHAN_PETA: Letak[] = [{ x: 0, z: 67.6 }, { x: -14, z: 46.9 }, { x: 11.4, z: 56.6 }];
export const RUMAH: (Letak & { rot: number })[] = [
  { x: -11.4, z: 51.6, rot: 1.35 },
  { x: 11.6, z: 50.2, rot: -1.4 },
  { x: -11, z: 42.9, rot: 1.75 },
];
export const SUMUR: Letak = { x: 9.6, z: 43.8 };
export const BERINGIN: Letak = { x: -12.4, z: 26 };
export const AKAR_BERINGIN = Array.from({ length: 7 }, (_, i) => {
  const a = 0.85 + i * 0.76;
  return { x: BERINGIN.x + Math.cos(a) * 3.1, z: BERINGIN.z + Math.sin(a) * 3.1 };
});
export const PELAT: Letak[] = [{ x: -4, z: 21.4 }, { x: 9.2, z: 21.4 }];
export const TUAS: Letak[] = [{ x: -2.8, z: 10.1 }, { x: -4.9, z: 10.1 }, { x: -7, z: 10.1 }];
export const JEMBATAN = { x: 0, z: 5, hx: 1.35, hz: 4.3, atas: 0.52, turun: 2.1 };
export const TEBING = { x: 16.9, z: 5, hx: 2.6, hz: 4.8, atas: 8.2 };
export const UNDAK_TEBING = { x: 13.6, z: 5, hx: 0.75, hz: 4.6, atas: 0.5 };
export const DINDING_CERUK = [{ x: 12.5, z: 3.7, hx: 0.4, hz: 3.1, atas: 2.7 }, { x: 13.6, z: 1, hx: 1.2, hz: 0.5, atas: 2.9 }];
export const GUA = { zMin: -12.4, zMax: -4.2, dalam: 5.6, luar: 18.4, atap: 8.3, atas: 10.2 };
export const STALAGMIT: (Letak & { r: number; t: number })[] = [
  { x: 4.7, z: -5.4, r: 0.5, t: 2.2 },
  { x: -4.8, z: -10.6, r: 0.55, t: 2.6 },
  { x: 4.9, z: -11.2, r: 0.42, t: 1.7 },
  { x: -4.9, z: -5, r: 0.38, t: 1.4 },
];
export const CANDI = {
  x: 0,
  z: -27,
  teras: [
    { hx: 5.6, hz: 4.8, atas: 0.9 },
    { hx: 4.2, hz: 3.7, atas: 1.8 },
    { hx: 3.1, hz: 2.7, atas: 2.7 },
  ],
  bilik: { z: -28, hx: 1.6, hz: 1.35, atas: 5.6 },
  tangga: { jumlah: 9, tinggi: 0.3, dalam: 0.42, hx: 1.3, awal: -20.52 },
};
export const STUPA: (Letak & { y: number })[] = CANDI.teras.slice(0, 2).flatMap(t =>
  [-1, 1].flatMap(sx => [-1, 1].map(sz => ({ x: CANDI.x + sx * (t.hx - 0.45), z: CANDI.z + sz * (t.hz - 0.45), y: t.atas }))));
export const ARCA: Letak[] = [{ x: -5, z: -17.8 }, { x: 5, z: -17.8 }, { x: 0, z: -34.6 }];
export const LAMPU: Letak = { x: -9, z: -43.5 };
export const CERMIN: Letak[] = [{ x: 8, z: -43.5 }, { x: 8, z: -51 }, { x: 0, z: -51 }];
export const TINGGI_CAHAYA = 4.7;
export const PRASASTI: (Letak & { rot: number })[] = [{ x: 3.1, z: 9.9, rot: 0 }, { x: 3.2, z: -16.6, rot: 0 }];
export const WARGA: (Letak & { nama: string; baju: string; ikat: string; rambut: string })[] = [
  { nama: 'Kakek Wira', x: 2.7, z: 57.6, baju: '#7c4a2d', ikat: '#c2410c', rambut: '#e7e5e4' },
  { nama: 'Bu Laras', x: -2.9, z: 34.9, baju: '#166534', ikat: '#facc15', rambut: '#2b1b12' },
  { nama: 'Pak Tirta', x: 5.6, z: 10.7, baju: '#0e7490', ikat: '#f97316', rambut: '#1f1713' },
  { nama: 'Ni Sekar', x: -2.8, z: -15.7, baju: '#9f1239', ikat: '#fbbf24', rambut: '#201511' },
  { nama: 'Pak Bahari', x: 3.2, z: -41.4, baju: '#1e3a8a', ikat: '#e11d48', rambut: '#78716c' },
];
export const RAHASIA: (Letak & { y: number })[] = [
  { x: -12.6, z: 28.4, y: 0 },
  { x: 13.6, z: 5, y: 0 },
  { x: 0, z: -25.4, y: 0 },
];
export const ULASAN: (Letak | null)[] = [null, { x: 2.8, z: 35.4 }, { x: 9.2, z: 8.9 }, { x: 8.6, z: -15.6 }, { x: -3.4, z: -41 }];
export const SATWA_POS: (Letak & { jari: number; terbang?: number })[] = [
  { x: 7.6, z: 60.2, jari: 1.4 },
  { x: 11.6, z: 27.6, jari: 1.8 },
  { x: 0, z: -8.2, jari: 3, terbang: 5.4 },
  { x: -10.6, z: -25, jari: 1.8 },
  { x: 11.5, z: -56.5, jari: 4.2, terbang: 7 },
];

const SLOT_MISI: [number, number][][] = [
  [[-5, 57], [5, 53.6], [-4.9, 48.4], [5, 47.4], [-5, 42.6], [4.8, 41.9]],
  [[7, 33.4], [-8, 33.4], [2.4, 25.4], [-9.4, 19.8], [4.4, 17], [-4.6, 17]],
  [[-10.4, 11], [9.2, 11.2], [-7, -1], [6.6, -1], [3.2, -8.4], [-3.4, -7]],
  [[-9.6, -18.6], [9.8, -20.6], [-10, -31.4], [10, -31.4], [-5.6, -35.2], [5.6, -35.2]],
  [[-5.4, -40.9], [3.8, -46.6], [-6.8, -47.6], [12.6, -46.8], [-7.6, -55], [6.2, -55.4]],
];

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function acak(n: number): number {
  const s = Math.sin(n * 91.7 + 17.3) * 24634.6345;
  return s - Math.floor(s);
}

export function babPadaZ(z: number): number {
  let i = 0;
  while (i < Z_GERBANG.length && z < Z_GERBANG[i]) i++;
  return i;
}

export function islandHalfWidthAtZ(z: number): number {
  const beachT = smoothstep(64, 48, z);
  const peakT = smoothstep(-64, -50, z);
  const lobe = Math.sin(z * 0.14) * 1.4;
  return 10.5 + 7.2 * Math.min(beachT, peakT) + lobe;
}

export function jarakSungai(x: number, z: number): number {
  return Math.abs(z - (5 + Math.sin(x * 0.25) * 0.9));
}

export function groundHeightAt(x: number, z: number): number {
  const hw = islandHalfWidthAtZ(z) + 3.2;
  const dx = Math.abs(x) / Math.max(1, hw);
  const dz = z > 0 ? Math.max(0, (z - 58) / 10) : Math.max(0, (-58 - z) / 10);
  const edgeFall = Math.max(dx, dz);

  const naik = smoothstep(37.4, 33, z) * 0.9 - smoothstep(17, 12, z) * 0.45
    + smoothstep(-14.4, -18.4, z) * 1.1 + smoothstep(-39.4, -46, z) * 1.3;
  const duneWave = Math.sin(x * 0.22) * Math.cos(z * 0.18) * 0.14;
  const pathFlat = 1 - smoothstep(1.8, 4.2, Math.abs(x));
  let tinggi = naik + duneWave * (1 - pathFlat * 0.75);
  const palung = 1 - smoothstep(2.5, 4.1, jarakSungai(x, z));
  if (palung > 0) tinggi += (-1.5 - tinggi) * palung;

  if (edgeFall >= 0.85) {
    const drop = smoothstep(0.85, 1.32, edgeFall);
    return Math.min(tinggi, tinggi * (1 - drop) - 1.65 * drop);
  }
  return tinggi;
}

export function isOnPathway(x: number, z: number): boolean {
  const sway = Math.sin(z * 0.15) * 0.9;
  return Math.abs(x - sway) < 2.25 && z > -60 && z < 62;
}

export function buildIslandLayout(zones: IslandZoneStage[]): IslandLayout {
  const gates: IslandGate[] = zones.slice(1).map((z, i) => ({
    id: `gate-${i + 1}`,
    zoneIndex: i,
    z: Z_GERBANG[i],
    halfWidth: 2.8,
    label: z.zoneTitle,
  })).filter(g => g.z !== undefined);

  const checkpoints: IslandCheckpoint[] = [];
  zones.forEach((zone, bab) => {
    const slot = SLOT_MISI[Math.min(bab, SLOT_MISI.length - 1)];
    const jumlah = zone.missions.length;
    zone.missions.forEach((mission, i) => {
      const pas = jumlah <= slot.length ? Math.floor((i * slot.length) / jumlah) : i % slot.length;
      const ulang = Math.floor(i / slot.length) * (jumlah > slot.length ? 1 : 0);
      const [x, z] = slot[pas];
      checkpoints.push({
        mission, zoneIndex: bab, zoneTitle: zone.zoneTitle,
        x: x + Math.sign(x) * ulang * 2.4, z: z + (ulang % 2) * 1.2,
        accent: KAWASAN[Math.min(bab, 4)].warna,
      });
    });
  });

  const chestPos = { x: 0, z: -55.8 };
  const lighthousePos = { x: 0, z: -60.2 };
  const larangan: [number, number, number][] = [
    ...checkpoints.map(c => [c.x, c.z, 2.1] as [number, number, number]),
    ...PECAHAN_PETA.map(p => [p.x, p.z, 1.8] as [number, number, number]),
    ...RUMAH.map(p => [p.x, p.z, 4.4] as [number, number, number]),
    ...PELAT.map(p => [p.x, p.z, 2] as [number, number, number]),
    ...TUAS.map(p => [p.x, p.z, 1.7] as [number, number, number]),
    ...ARCA.map(p => [p.x, p.z, 1.9] as [number, number, number]),
    ...CERMIN.map(p => [p.x, p.z, 1.9] as [number, number, number]),
    ...PRASASTI.map(p => [p.x, p.z, 1.9] as [number, number, number]),
    ...WARGA.map(p => [p.x, p.z, 1.9] as [number, number, number]),
    ...RAHASIA.map(p => [p.x, p.z, 1.6] as [number, number, number]),
    ...ULASAN.flatMap(p => (p ? [[p.x, p.z, 1.8] as [number, number, number]] : [])),
    ...SATWA_POS.map(p => [p.x, p.z, p.terbang ? 0 : 2.4] as [number, number, number]),
    ...KAWASAN.map(k => [k.mulai.x, k.mulai.z, 1.8] as [number, number, number]),
    [SUMUR.x, SUMUR.z, 1.9], [BERINGIN.x, BERINGIN.z, 5], [LAMPU.x, LAMPU.z, 1.9],
    [chestPos.x, chestPos.z, 2.6], [lighthousePos.x, lighthousePos.z, 4],
    [-4, 30.4, 1.9], [-4, 27, 1.7], [-4, 24, 1.7], [4.6, 29, 1.9], [6.8, 29, 1.7], [9.2, 29, 1.7], [9.2, 26.4, 1.7], [9.2, 23.8, 1.7], [-2.6, 55.6, 1.7],
  ];
  const kosong = (x: number, z: number, r: number, bebasJalan = false): boolean => {
    if (Math.abs(x) > Math.min(ISLAND_PLAY_HALF_X, islandHalfWidthAtZ(z) - 0.6) - 1.2 || z > 60 || z < -61) return false;
    if (!bebasJalan && Math.abs(x - Math.sin(z * 0.15) * 0.9) < 2.4 + r) return false;
    if (Z_GERBANG.some(g => Math.abs(z - g) < 2.2 + r)) return false;
    if (jarakSungai(x, z) < 4.3 + r) return false;
    if (x > 12.4 - r && z > -0.6 && z < 10.6) return false;
    if (z < GUA.zMax + 0.8 + r && z > GUA.zMin - 1.4) return false;
    if (Math.abs(x) < 6.4 + r && z < -19.8 + r && z > -32.6 - r) return false;
    return !larangan.some(([lx, lz, lr]) => Math.hypot(x - lx, z - lz) < lr + r);
  };
  let benih = 1;
  const tebar = (bab: number, jumlah: number, r: number, minX: number, taruh: (x: number, z: number, n: number) => void) => {
    const { awal, akhir } = KAWASAN[bab];
    let dapat = 0;
    for (let i = 0; i < jumlah * 9 && dapat < jumlah; i++) {
      benih++;
      const z = akhir + acak(benih) * (Math.min(awal, 60) - akhir);
      const x = (acak(benih + 0.37) < 0.5 ? -1 : 1) * (minX + acak(benih + 0.71) * (ISLAND_PLAY_HALF_X - minX));
      if (!kosong(x, z, r)) continue;
      taruh(x, z, dapat++);
    }
  };

  const tanaman: Tanaman[] = [];
  const trees: IslandLayout['trees'] = [];
  const rocks: IslandLayout['rocks'] = [];
  const bushes: IslandLayout['bushes'] = [];
  const tanam = (jenis: JenisTanaman, bab: number, jumlah: number, r: number, minX: number, skala: [number, number]) => {
    tebar(bab, jumlah, r, minX, (x, z, n) => {
      tanaman.push({ jenis, bab, x, z, skala: skala[0] + acak(benih + 0.13) * (skala[1] - skala[0]), rot: acak(benih + 0.57) * 6.28 });
      if (r >= 0.7) larangan.push([x, z, r]);
      void n;
    });
  };

  Z_GERBANG.slice(0, gates.length).forEach((z, g) => {
    for (const sisi of [-1, 1]) {
      [5.5, 9.1, 12.9, 16.6].forEach((x, i) => {
        rocks.push({ x: sisi * x, z, scale: 1.2 + i * 0.14, rot: acak(g * 10 + i + sisi) * 6 });
      });
    }
  });
  for (const sisi of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = 59.4 - i * 2.5;
      const x = sisi * (islandHalfWidthAtZ(z) - 0.9);
      if (Math.hypot(x - 11.4, z - 56.6) < 1.9 || Math.hypot(x - 7.6, z - 60.2) < 2.6) continue;
      tanaman.push({ jenis: 'mangrove', bab: 0, x, z, skala: 0.85 + acak(i + sisi) * 0.35, rot: acak(i * 3 + sisi) * 6 });
      larangan.push([x, z, 0.9]);
    }
  }
  const palem = (bab: number, jumlah: number) => tebar(bab, jumlah, 1, 5.6, (x, z) => {
    trees.push({ x, z, scale: 0.86 + acak(benih + 0.2) * 0.3, rot: acak(benih + 0.9) * 6.28 });
    larangan.push([x, z, 1.2]);
  });
  const batu = (bab: number, jumlah: number) => tebar(bab, jumlah, 1.4, 5, (x, z) => {
    rocks.push({ x, z, scale: 0.8 + acak(benih + 0.4) * 0.4, rot: acak(benih + 0.8) * 6.28 });
    larangan.push([x, z, 1.5]);
  });

  palem(0, 9);
  tanam('pisang', 0, 5, 0.8, 6, [0.85, 1.15]);
  batu(0, 3);
  tanam('pohon', 1, 13, 1.2, 5.4, [0.85, 1.2]);
  tanam('bambu', 1, 8, 1, 6.2, [0.85, 1.15]);
  tanam('rotan', 1, 7, 0.6, 5, [0.8, 1.2]);
  tanam('pakis', 1, 34, 0.3, 3, [0.7, 1.3]);
  tanam('keladi', 1, 14, 0.3, 3, [0.7, 1.2]);
  batu(1, 3);
  palem(2, 3);
  tanam('bambu', 2, 5, 1, 7, [0.85, 1.1]);
  tanam('pohon', 2, 4, 1.2, 7, [0.8, 1.05]);
  tanam('pakis', 2, 18, 0.3, 3, [0.7, 1.2]);
  tanam('keladi', 2, 12, 0.3, 3, [0.7, 1.2]);
  tanam('kamboja', 3, 8, 1, 6.6, [0.9, 1.2]);
  tanam('pohon', 3, 5, 1.2, 11, [0.85, 1.1]);
  tanam('pakis', 3, 14, 0.3, 4, [0.6, 1]);
  batu(3, 4);
  palem(4, 6);
  tanam('pohon', 4, 4, 1.2, 9, [0.75, 0.95]);
  tanam('pakis', 4, 12, 0.3, 4, [0.6, 1]);
  batu(4, 5);
  for (let bab = 0; bab < 5; bab++) {
    tebar(bab, [9, 12, 7, 10, 10][bab], 0.5, 4, (x, z, n) => bushes.push({ x, z, scale: 0.7 + (n % 5) * 0.11, tint: (n % 3) * 0.04 }));
  }

  return {
    checkpoints,
    gates,
    trees,
    rocks,
    bushes,
    tanaman,
    pillars: [
      { x: -7.6, z: -21.4, scale: 1.05, rot: 0.12 },
      { x: 7.4, z: -24.4, scale: 0.9, rot: -0.08 },
      { x: -7.4, z: -30, scale: 1.12, rot: 0.04 },
      { x: 7.4, z: -29.4, scale: 0.95, rot: -0.14 },
    ].filter(p => !checkpoints.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 2.2)),
    chestPos,
    lighthousePos,
    spawnPos: { ...KAWASAN[0].mulai },
  };
}
