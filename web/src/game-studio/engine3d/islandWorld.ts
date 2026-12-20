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

export interface CircleObstacle {
  x: number;
  z: number;
  r: number;
}

export interface IslandLayout {
  checkpoints: IslandCheckpoint[];
  gates: IslandGate[];
  trees: { x: number; z: number; scale: number; rot: number }[];
  rocks: { x: number; z: number; scale: number; rot: number }[];
  bushes: { x: number; z: number; scale: number; tint: number }[];
  pillars: { x: number; z: number; scale: number; rot: number }[];
  obstacles: CircleObstacle[];
  chestPos: { x: number; z: number };
  lighthousePos: { x: number; z: number };
  spawnPos: { x: number; z: number };
}

export const WATER_LEVEL = -0.35;
export const ISLAND_PLAY_HALF_X = 16.5;
export const ISLAND_PLAY_MIN_Z = -26;
export const ISLAND_PLAY_MAX_Z = 27.5;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function islandHalfWidthAtZ(z: number): number {
  const beachT = smoothstep(28, 12, z);
  const peakT = smoothstep(-28, -14, z);
  const lobe = Math.sin(z * 0.14) * 1.4;
  return 10.5 + 7.2 * Math.min(beachT, peakT) + lobe;
}

export function groundHeightAt(x: number, z: number): number {
  const hw = islandHalfWidthAtZ(z) + 3.2;
  const dx = Math.abs(x) / Math.max(1, hw);
  const dz = z > 0 ? Math.max(0, (z - 22) / 10) : Math.max(0, (-22 - z) / 10);
  const edgeFall = Math.max(dx, dz);

  const zone2Lift = smoothstep(13.5, 9.5, z) * 0.9;
  const zone3Lift = smoothstep(-6.5, -12.5, z) * 1.65;
  const duneWave = Math.sin(x * 0.22) * Math.cos(z * 0.18) * 0.14;
  const pathFlat = 1 - smoothstep(1.8, 4.2, Math.abs(x));
  const coreHeight = zone2Lift + zone3Lift + duneWave * (1 - pathFlat * 0.75);

  if (edgeFall >= 0.85) {
    const drop = smoothstep(0.85, 1.32, edgeFall);
    return coreHeight * (1 - drop) - 1.65 * drop;
  }
  return coreHeight;
}

export function isOnPathway(x: number, z: number): boolean {
  const sway = Math.sin(z * 0.15) * 0.9;
  return Math.abs(x - sway) < 2.25 && z > -24 && z < 26;
}

export function buildIslandLayout(zones: IslandZoneStage[]): IslandLayout {
  const gates: IslandGate[] = [];
  if (zones.length >= 2) {
    gates.push({
      id: 'gate-1',
      zoneIndex: 0,
      z: 10.8,
      halfWidth: 2.8,
      label: zones[1]?.zoneTitle || 'Hutan Reruntuhan',
    });
  }
  if (zones.length >= 3) {
    gates.push({
      id: 'gate-2',
      zoneIndex: 1,
      z: -9.8,
      halfWidth: 2.8,
      label: zones[2]?.zoneTitle || 'Puncak Mercusuar',
    });
  }

  const zoneColors = ['#0284c7', '#059669', '#d97706'];
  const zoneZBands: [number, number][] = [
    [15.2, 22.8],
    [-4.8, 6.2],
    [-19.5, -14.0],
  ];
  const checkpoints: IslandCheckpoint[] = [];
  zones.forEach((zone, zIdx) => {
    const [zMin, zMax] = zoneZBands[Math.min(zIdx, 2)];
    const n = zone.missions.length;
    zone.missions.forEach((mission, mIdx) => {
      const spreadX = n === 1 ? 0 : (mIdx % 2 === 0 ? -4.8 : 4.8);
      const frac = n === 1 ? 0.5 : mIdx / Math.max(1, n - 1);
      const cz = zMax - frac * (zMax - zMin);
      checkpoints.push({
        mission,
        zoneIndex: zIdx,
        zoneTitle: zone.zoneTitle,
        x: spreadX,
        z: cz,
        accent: zoneColors[zIdx % zoneColors.length],
      });
    });
  });

  const trees = [
    { x: -10.5, z: 22.5, scale: 1.05, rot: 0.4 },
    { x: 10.2, z: 21.8, scale: 0.96, rot: 1.9 },
    { x: -12.4, z: 15.2, scale: 1.12, rot: 2.6 },
    { x: 11.8, z: 14.4, scale: 0.9, rot: 0.8 },
    { x: -12.2, z: 5.5, scale: 1.15, rot: 1.1 },
    { x: 12.6, z: 4.8, scale: 1.08, rot: 3.1 },
    { x: -11.4, z: -2.6, scale: 0.95, rot: 2.2 },
    { x: 11.2, z: -3.2, scale: 1.14, rot: 0.2 },
    { x: -10.2, z: -15.5, scale: 0.88, rot: 1.4 },
    { x: 10.4, z: -16.8, scale: 0.92, rot: 2.9 },
    { x: -8.6, z: -23.0, scale: 0.85, rot: 0.7 },
    { x: 8.8, z: -22.6, scale: 0.84, rot: 2.0 },
    { x: -7.4, z: 2.2, scale: 1.02, rot: 1.7 },
    { x: 7.6, z: -0.6, scale: 0.94, rot: 0.5 },
  ];

  const rocks = [
    { x: -9.2, z: 18.5, scale: 1.1, rot: 0.4 },
    { x: 9.0, z: 17.5, scale: 0.95, rot: 1.2 },
    { x: -13.2, z: 10.8, scale: 1.45, rot: 0.9 },
    { x: -9.2, z: 10.8, scale: 1.35, rot: 2.1 },
    { x: -5.4, z: 10.8, scale: 1.2, rot: 0.3 },
    { x: 5.4, z: 10.8, scale: 1.2, rot: 1.8 },
    { x: 9.2, z: 10.8, scale: 1.35, rot: 2.6 },
    { x: 13.2, z: 10.8, scale: 1.45, rot: 0.6 },
    { x: -13.0, z: -9.8, scale: 1.5, rot: 1.3 },
    { x: -9.0, z: -9.8, scale: 1.35, rot: 0.1 },
    { x: -5.2, z: -9.8, scale: 1.22, rot: 2.4 },
    { x: 5.2, z: -9.8, scale: 1.22, rot: 1.5 },
    { x: 9.0, z: -9.8, scale: 1.35, rot: 0.8 },
    { x: 13.0, z: -9.8, scale: 1.5, rot: 2.9 },
    { x: -6.8, z: -20.8, scale: 1.15, rot: 1.1 },
    { x: 7.2, z: -19.8, scale: 1.05, rot: 2.2 },
  ];

  const pillars = [
    { x: -8.2, z: 5.2, scale: 1.0, rot: 0.12 },
    { x: 8.4, z: 3.4, scale: 0.86, rot: -0.08 },
    { x: -6.8, z: -5.8, scale: 1.12, rot: 0.04 },
    { x: 7.1, z: -5.5, scale: 0.92, rot: -0.14 },
  ];

  const bushes: IslandLayout['bushes'] = [];
  for (let i = 0; i < 28; i++) {
    const angle = i * 2.39996;
    const z = -22 + ((i * 1.78) % 44);
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.6 + ((Math.sin(angle) * 0.5 + 0.5) * 6.8));
    if (Math.abs(z - 10.8) < 2.2 || Math.abs(z + 9.8) < 2.2) continue;
    bushes.push({ x, z, scale: 0.72 + (i % 5) * 0.12, tint: (i % 3) * 0.04 });
  }

  const obstacles: CircleObstacle[] = [
    ...trees.map(t => ({ x: t.x, z: t.z, r: 0.55 * t.scale })),
    ...rocks.map(rk => ({ x: rk.x, z: rk.z, r: 1.15 * rk.scale })),
    ...pillars.map(p => ({ x: p.x, z: p.z, r: 0.72 * p.scale })),
    { x: 0, z: -24.2, r: 2.6 },
  ];

  return {
    checkpoints,
    gates,
    trees,
    rocks,
    bushes,
    pillars,
    obstacles,
    chestPos: { x: 0, z: -19.8 },
    lighthousePos: { x: 0, z: -24.2 },
    spawnPos: { x: 0, z: 25.0 },
  };
}

export function resolvePlayerMove(
  curX: number,
  curZ: number,
  nextX: number,
  nextZ: number,
  playerRadius: number,
  layout: IslandLayout,
  unlockedZoneCount: number,
): { x: number; z: number } {
  let x = nextX;
  let z = nextZ;

  for (const gate of layout.gates) {
    const locked = gate.zoneIndex >= unlockedZoneCount;
    if (locked) {
      const barrierZ = gate.z + 0.85;
      if (z < barrierZ && curZ >= barrierZ - 0.5) {
        z = barrierZ;
      }
      continue;
    }
    const pillarLeftX = -gate.halfWidth - 0.55;
    const pillarRightX = gate.halfWidth + 0.55;
    for (const px of [pillarLeftX, pillarRightX]) {
      const dx = x - px;
      const dz = z - gate.z;
      const minD = playerRadius + 0.65;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        x = px + (dx / d) * minD;
        z = gate.z + (dz / d) * minD;
      }
    }
  }

  for (const gate of layout.gates) {
    if (Math.abs(z - gate.z) < 1.35 && Math.abs(x) > gate.halfWidth - 0.25) {
      if (curZ >= gate.z) z = gate.z + 1.35;
      else z = gate.z - 1.35;
    }
  }

  for (const obs of layout.obstacles) {
    const dx = x - obs.x;
    const dz = z - obs.z;
    const minD = playerRadius + obs.r;
    const dSq = dx * dx + dz * dz;
    if (dSq < minD * minD && dSq > 0.00001) {
      const d = Math.sqrt(dSq);
      x = obs.x + (dx / d) * minD;
      z = obs.z + (dz / d) * minD;
    }
  }

  z = Math.max(ISLAND_PLAY_MIN_Z, Math.min(ISLAND_PLAY_MAX_Z, z));
  const hw = Math.min(ISLAND_PLAY_HALF_X, islandHalfWidthAtZ(z) - 0.6);
  x = Math.max(-hw, Math.min(hw, x));

  return { x, z };
}
