export type RaceMedal = 'gold' | 'silver' | 'bronze' | 'none';

export interface TimeTargets {
  parSec: number;
  goldSec: number;
  silverSec: number;
  bronzeSec: number;
}

export const GOLD_FACTOR = 0.93;
export const SILVER_FACTOR = 1.05;
export const BRONZE_FACTOR = 1.25;

export function timeTargets(trackLength: number, cruiseSpeed: number, paceMult: number): TimeTargets {
  const par = Math.max(1, trackLength) / (Math.max(1, cruiseSpeed) * Math.max(0.5, paceMult));
  return {
    parSec: par,
    goldSec: par * GOLD_FACTOR,
    silverSec: par * SILVER_FACTOR,
    bronzeSec: par * BRONZE_FACTOR,
  };
}

export function medalFor(elapsedSec: number, targets: TimeTargets): RaceMedal {
  if (!(elapsedSec > 0)) return 'none';
  if (elapsedSec <= targets.goldSec) return 'gold';
  if (elapsedSec <= targets.silverSec) return 'silver';
  if (elapsedSec <= targets.bronzeSec) return 'bronze';
  return 'none';
}

export const MEDAL_LABEL: Record<RaceMedal, string> = {
  gold: 'Medali Emas',
  silver: 'Medali Perak',
  bronze: 'Medali Perunggu',
  none: 'Belum dapat medali',
};

export function medalXpFraction(m: RaceMedal): number {
  return m === 'gold' ? 1 : m === 'silver' ? 0.5 : 0;
}

export interface RaceStats {
  drifts: number;
  perfectDrifts: number;
  nearMisses: number;
  bestNearMissCombo: number;
  bonusRoute: number;
  bossBeaten: boolean;
}

export function createRaceStats(): RaceStats {
  return { drifts: 0, perfectDrifts: 0, nearMisses: 0, bestNearMissCombo: 0, bonusRoute: 0, bossBeaten: false };
}

export function resetRaceStats(s: RaceStats): void {
  s.drifts = 0;
  s.perfectDrifts = 0;
  s.nearMisses = 0;
  s.bestNearMissCombo = 0;
  s.bonusRoute = 0;
  s.bossBeaten = false;
}

export function recordDrift(s: RaceStats, perfect: boolean): void {
  s.drifts++;
  if (perfect) s.perfectDrifts++;
}

export function recordNearMiss(s: RaceStats, combo: number): void {
  s.nearMisses++;
  s.bestNearMissCombo = Math.max(s.bestNearMissCombo, combo);
}

export function formatRaceClock(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function driftXpKey(gameId: string, zoneIndex: number): string {
  return `s:race-drift:${gameId}:${Math.max(0, Math.min(4, Math.floor(zoneIndex)))}`;
}
