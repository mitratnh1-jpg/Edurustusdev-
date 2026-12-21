import type { KartPhysicsState } from '../kart/kartPhysics';
import type { Track } from '../track/trackPath';

export type ItemKind = 'shield' | 'turbo' | 'trap' | 'star';

export const ITEM_LABEL: Record<ItemKind, string> = {
  shield: 'Energy Shield',
  turbo: 'Turbo Orb',
  trap: 'Sticky Trap',
  star: 'Recovery Star',
};

export const ITEM_COOLDOWN = 0.8;
export const BOX_RESPAWN = 6;
export const BOX_RADIUS = 38;
export const TRAP_RADIUS = 30;
export const TRAP_ARM = 0.5;
export const TRAP_LIFE = 30;
export const TRAP_SLOW = 1.6;

export interface ItemBox {
  x: number;
  y: number;
  cooldown: number;
}

export interface Trap {
  x: number;
  y: number;
  owner: number;
  age: number;
}

const WEIGHTS: Array<{ leader: number; last: number }> = [
  { leader: 35, last: 20 },
  { leader: 15, last: 45 },
  { leader: 30, last: 10 },
  { leader: 20, last: 25 },
];
const KINDS: ItemKind[] = ['shield', 'turbo', 'trap', 'star'];

export function rollItem(rank: number, total: number, rnd: () => number): ItemKind {
  const t = total > 1 ? rank / (total - 1) : 0;
  const w = WEIGHTS.map(x => x.leader + (x.last - x.leader) * t);
  const sum = w.reduce((a, b) => a + b, 0);
  let r = rnd() * sum;
  for (let i = 0; i < w.length; i++) {
    r -= w[i];
    if (r <= 0) return KINDS[i];
  }
  return KINDS[0];
}

export function applyHit(k: KartPhysicsState): 'absorbed' | 'slowed' {
  if (k.shield) {
    k.shield = false;
    return 'absorbed';
  }
  k.slowTimer = TRAP_SLOW;
  k.boostTimer = 0;
  k.angularVelocity += 3;
  return 'slowed';
}

export class ItemSystem {
  boxes: ItemBox[] = [];
  traps: Trap[] = [];
  private cooldowns = new Map<number, number>();

  constructor(track: Track) {
    for (const def of track.def.itemBoxes) {
      const p = track.pointAt(def.s);
      for (const off of def.offsets) this.boxes.push({ x: p.x + p.nx * off, y: p.y + p.ny * off, cooldown: 0 });
    }
  }

  reset(): void {
    for (const b of this.boxes) b.cooldown = 0;
    this.traps.length = 0;
    this.cooldowns.clear();
  }

  update(dt: number): void {
    for (const b of this.boxes) if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - dt);
    for (const t of this.traps) t.age += dt;
    this.traps = this.traps.filter(t => t.age < TRAP_LIFE);
    for (const [id, c] of this.cooldowns) {
      if (c <= dt) this.cooldowns.delete(id);
      else this.cooldowns.set(id, c - dt);
    }
  }

  tryPickup(k: KartPhysicsState): boolean {
    if (!k.grounded) return false;
    for (const b of this.boxes) {
      if (b.cooldown > 0) continue;
      if (Math.hypot(k.x - b.x, k.y - b.y) < BOX_RADIUS) {
        b.cooldown = BOX_RESPAWN;
        return true;
      }
    }
    return false;
  }

  canUse(id: number): boolean {
    return !this.cooldowns.has(id);
  }

  use(kind: ItemKind, k: KartPhysicsState, id: number): void {
    this.cooldowns.set(id, ITEM_COOLDOWN);
    if (kind === 'shield') k.shield = true;
    else if (kind === 'turbo') k.boostTimer = Math.max(k.boostTimer, 1.3);
    else if (kind === 'star') {
      k.turboEnergy = Math.min(1, k.turboEnergy + 0.35);
      k.slowTimer = 0;
      k.collideTimer = 0;
      k.angularVelocity = 0;
    } else {
      this.traps.push({ x: k.x - Math.cos(k.heading) * 42, y: k.y - Math.sin(k.heading) * 42, owner: id, age: 0 });
    }
  }

  hitTrap(k: KartPhysicsState, id: number): 'none' | 'absorbed' | 'slowed' {
    if (!k.grounded) return 'none';
    for (let i = 0; i < this.traps.length; i++) {
      const t = this.traps[i];
      if (t.owner === id && t.age < TRAP_ARM * 4) continue;
      if (t.age < TRAP_ARM) continue;
      if (Math.hypot(k.x - t.x, k.y - t.y) < TRAP_RADIUS) {
        this.traps.splice(i, 1);
        return applyHit(k);
      }
    }
    return 'none';
  }
}
