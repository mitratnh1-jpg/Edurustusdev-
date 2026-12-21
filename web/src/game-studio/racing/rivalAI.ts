export type RivalPersonality = 'aggressive' | 'defensive' | 'adaptive';
export type RivalStance = 'attack' | 'defend' | 'cruise';

export interface RivalAIView {
  z: number;
  lane: number;
  targetLane: number;
  chase: boolean;
}

export interface PlayerAIView {
  z: number;
  lane: number;
}

export interface PeerAIView {
  z: number;
  targetLane: number;
}

export const CLOSE_GAP = 190;
export const PEER_GAP = 220;
export const NEAR_MISS_MIN = 0.44;
export const NEAR_MISS_MAX = 0.82;
export const SPEED_ADJUST_MIN = -0.06;
export const SPEED_ADJUST_MAX = 0.08;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function rivalStance(personality: RivalPersonality, gap: number): RivalStance {
  if (personality === 'aggressive') return gap > 620 ? 'cruise' : 'attack';
  if (personality === 'defensive') return gap > 0 && gap < 340 ? 'defend' : 'cruise';
  if (gap <= 0) return 'attack';
  if (gap < 420) return 'defend';
  return 'cruise';
}

export function decisionInterval(personality: RivalPersonality, chase: boolean, rng: () => number): number {
  const base = personality === 'aggressive' ? 1 + rng() * 1 : personality === 'defensive' ? 2.2 + rng() * 1.6 : 1.4 + rng() * 1.4;
  return chase ? base * 0.7 : base;
}

export function pickTargetLane(
  personality: RivalPersonality,
  rival: RivalAIView,
  player: PlayerAIView,
  peers: PeerAIView[],
  rng: () => number,
): number {
  const gap = rival.z - player.z;
  const stance = rivalStance(personality, gap);
  const playerLane = Math.round(player.lane);
  const near = Math.abs(gap) < CLOSE_GAP;
  const weights: number[] = [];
  for (let cand = 0; cand < 3; cand++) {
    const peerTaken = peers.some(p => Math.abs(p.z - rival.z) < PEER_GAP && Math.round(p.targetLane) === cand);
    if ((near && cand === playerLane) || peerTaken) {
      weights.push(0);
      continue;
    }
    const d = Math.abs(cand - playerLane);
    let w = 1;
    if (stance === 'attack') w = d === 1 ? 3 : d === 2 ? 1.5 : 1;
    else if (stance === 'defend') w = cand === playerLane ? 3 : 1;
    else if (cand === Math.round(rival.targetLane)) w = 2;
    weights.push(w);
  }
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return Math.round(rival.targetLane);
  let roll = rng() * total;
  for (let i = 0; i < 3; i++) {
    roll -= weights[i];
    if (roll < 0) return i;
  }
  return Math.round(rival.targetLane);
}

export function speedAdjust(personality: RivalPersonality, stance: RivalStance, gap: number): number {
  let adj = 0;
  if (personality === 'aggressive') adj = stance === 'attack' ? 0.03 + (gap < 0 ? 0.025 : 0) : 0.01;
  else if (personality === 'defensive') adj = stance === 'defend' ? -0.012 : -0.02;
  else adj = clamp(-gap / 4200, -0.035, 0.05);
  return clamp(adj, SPEED_ADJUST_MIN, SPEED_ADJUST_MAX);
}

export function wantsBoost(personality: RivalPersonality, stance: RivalStance, gap: number, surge: number): boolean {
  if (personality === 'aggressive') return stance === 'attack' && gap < 160 && surge > 0.3;
  if (personality === 'defensive') return gap > 0 && gap < 130 && surge > 0.75;
  return gap < -300 ? surge > 0.2 : surge > 0.7;
}

export function isNearMiss(lateralGap: number): boolean {
  const g = Math.abs(lateralGap);
  return g >= NEAR_MISS_MIN && g < NEAR_MISS_MAX;
}
