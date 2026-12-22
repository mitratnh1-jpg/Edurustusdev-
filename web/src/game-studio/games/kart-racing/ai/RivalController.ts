import { DIFFICULTY_PROFILES } from '../config/difficulty';
import { lajuTikungan } from '../controls/bantuKemudi';
import type { KartClass, KartHandling } from '../config/vehicles';
import type { KartInput, KartPhysicsState } from '../kart/kartPhysics';
import type { ItemKind } from '../items/ItemSystem';
import type { Track } from '../track/trackPath';

export interface RivalPersonality {
  id: 'speedster' | 'drifter' | 'tactician';
  name: string;
  color: number;
  kartClass: KartClass;
  cornerSkill: number;
  driftBias: number;
  turboEagerness: number;
  aggression: number;
  mistakeRate: number;
  takesShortcuts: boolean;
}

export const RIVALS: RivalPersonality[] = [
  { id: 'speedster', name: 'Speedster', color: 0xef4444, kartClass: 'speed', cornerSkill: 0.8, driftBias: 0.25, turboEagerness: 1, aggression: 0.9, mistakeRate: 0.1, takesShortcuts: false },
  { id: 'drifter', name: 'Drifter', color: 0x8b5cf6, kartClass: 'balanced', cornerSkill: 1, driftBias: 1, turboEagerness: 0.7, aggression: 0.5, mistakeRate: 0.08, takesShortcuts: false },
  { id: 'tactician', name: 'Tactician', color: 0x0ea5e9, kartClass: 'heavy', cornerSkill: 0.9, driftBias: 0.4, turboEagerness: 0.5, aggression: 0.7, mistakeRate: 0.06, takesShortcuts: true },
];

export interface Neighbor {
  s: number;
  d: number;
  speed: number;
}

export interface RivalOutput {
  input: KartInput;
  useItem: boolean;
}

function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const wrapAngle = (a: number) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};

export class RivalController {
  private rnd: () => number;
  private offset = 0;
  private noise = 0;
  private slip = 0;
  private slipCool = 4;
  private delay: KartInput[] = [];
  private drifting = false;
  private itemTimer = 1.5;

  constructor(readonly personality: RivalPersonality, private readonly track: Track, private readonly level: keyof typeof DIFFICULTY_PROFILES, seed: number) {
    this.rnd = mulberry(seed);
  }

  update(k: KartPhysicsState, cfg: KartHandling, neighbors: Neighbor[], item: ItemKind | null, dt: number): RivalOutput {
    const prof = DIFFICULTY_PROFILES[this.level];
    const per = this.personality;
    const t = this.track;
    const half = t.def.halfWidth;
    const s = k.s;
    const speed = Math.max(k.speed, 1);

    const look = 140 + speed * 0.28;
    const p0 = t.pointAt(s);
    const pFar = t.pointAt(s + 420);
    const pMid = t.pointAt(s + 200);
    const dhFar = wrapAngle(Math.atan2(pFar.ty, pFar.tx) - Math.atan2(p0.ty, p0.tx));
    const dhMid = wrapAngle(Math.atan2(pMid.ty, pMid.tx) - Math.atan2(p0.ty, p0.tx));
    const curve = Math.max(Math.abs(dhFar), Math.abs(dhMid) * 1.3);

    let want = Math.sign(dhFar) * half * 0.38 * Math.min(1, Math.abs(dhFar) * 1.6);

    const shortcut = per.takesShortcuts ? t.def.shortcuts.find(sc => ((s - sc.s + t.length) % t.length) < sc.length + 120 || ((sc.s - s + t.length) % t.length) < 140) : undefined;
    let wantTurbo = k.turboEnergy > 0.4 && curve < 0.18 && this.rnd() < 0.05 * per.turboEagerness * prof.turboUse;
    if (shortcut) {
      const rel = (s - shortcut.s + t.length) % t.length;
      if (rel > t.length / 2 && k.turboEnergy > 0.3) wantTurbo = rel > t.length - 160;
      if (rel <= shortcut.length && k.boostTimer > 0.3) want = shortcut.side * (half + shortcut.depth * 0.55);
    }

    for (const n of neighbors) {
      let ds = n.s - s;
      if (ds < -t.length / 2) ds += t.length;
      if (ds > t.length / 2) ds -= t.length;
      if (ds > 0 && ds < 230 && Math.abs(n.d - k.d) < 55) {
        const free = n.d > k.d ? -1 : 1;
        const room = free > 0 ? half - 25 - k.d : half - 25 + k.d;
        want = clamp(k.d + (room > 30 ? free : -free) * 75 * per.aggression * prof.overtake, -(half - 28), half - 28);
      }
    }

    this.offset += (want - this.offset) * (1 - Math.exp(-3 * dt));

    this.slipCool -= dt;
    if (this.slipCool <= 0) {
      this.slipCool = 5 + this.rnd() * 6;
      if (this.rnd() < per.mistakeRate * prof.mistakes * 4) this.slip = 0.5;
    }
    if (this.slip > 0) this.slip -= dt;
    this.noise += (((this.rnd() - 0.5) * 2 * prof.noise) - this.noise) * (1 - Math.exp(-2.5 * dt));

    const tp = t.pointAt(s + look);
    const tx = tp.x + tp.nx * this.offset;
    const ty = tp.y + tp.ny * this.offset;
    const ang = wrapAngle(Math.atan2(ty - k.y, tx - k.x) - k.heading);
    let steer = clamp(ang * 2.4 + this.noise + (this.slip > 0 ? Math.sin(this.slip * 18) * 0.7 : 0), -1, 1);

    const targetSpeed = Math.min(cfg.topSpeed * prof.speed, lajuTikungan(t, s, k.speed, cfg.steer) * (0.86 + 0.16 * per.cornerSkill));
    const throttle = k.speed < targetSpeed || k.boostTimer > 0 ? 1 : 0;
    const brake = k.speed > targetSpeed * 1.12 && !k.boostTimer ? 0.6 : 0;

    const driftWanted = per.driftBias * prof.drift > 0.2 && curve > 0.45 && Math.abs(ang) > 0.35 && k.speed > cfg.topSpeed * 0.55 && k.grounded;
    if (driftWanted && this.rnd() < 0.3 * per.driftBias) this.drifting = true;
    if (!driftWanted || Math.abs(steer) < 0.25) this.drifting = driftWanted && this.drifting && Math.abs(steer) >= 0.25;
    if (k.drifting && k.driftTier >= 2 && curve < 0.3) this.drifting = false;

    this.itemTimer -= dt;
    let useItem = false;
    if (item && this.itemTimer <= 0) {
      if (item === 'turbo' && curve < 0.2) useItem = true;
      else if (item === 'shield' && this.rnd() < 0.02) useItem = true;
      else if (item === 'star' && (k.slowTimer > 0 || k.collideTimer > 0 || k.turboEnergy < 0.3)) useItem = true;
      else if (item === 'trap' && per.id === 'tactician' ? neighbors.some(n => { let ds = s - n.s; if (ds < -t.length / 2) ds += t.length; return ds > 20 && ds < 260; }) : item === 'trap' && this.rnd() < 0.015) useItem = true;
      if (useItem) this.itemTimer = 2 + this.rnd() * 3;
    }

    const out: KartInput = { steer, throttle, brake, drift: this.drifting, turbo: wantTurbo };
    this.delay.push(out);
    const lag = Math.max(1, Math.round(prof.reaction / dt));
    const applied = this.delay.length > lag ? this.delay.shift()! : this.delay[0];
    steer = applied.steer;
    return { input: applied, useItem };
  }
}
