import type { RaceResult } from '../core/GameEvents';

export type RaceMedal = 'gold' | 'silver' | 'bronze' | 'finish';
export interface RaceProgressRecord {
  races: number;
  careerPoints: number;
  gold: number;
  silver: number;
  bronze: number;
  bestPlace: number;
  bestLap: number;
  cleanRaces: number;
  shortcuts: number;
  title: string;
}

export interface RaceAward {
  medal: RaceMedal;
  points: number;
  title: string;
  record: RaceProgressRecord;
}

const STORAGE_PREFIX = 'rutusdev:kart-career:v1:';
const EMPTY: RaceProgressRecord = {
  races: 0, careerPoints: 0, gold: 0, silver: 0, bronze: 0,
  bestPlace: 99, bestLap: 0, cleanRaces: 0, shortcuts: 0, title: 'Pembalap Pemula',
};

export function titleForPoints(points: number): string {
  if (points >= 800) return 'Legenda Nusantara';
  if (points >= 400) return 'Ahli Lintasan';
  if (points >= 150) return 'Pembalap Andal';
  return 'Pembalap Pemula';
}

export function awardRace(result: RaceResult, previous: RaceProgressRecord = EMPTY): RaceAward {
  const medal: RaceMedal = result.place === 1 ? 'gold' : result.place === 2 ? 'silver' : result.place === 3 ? 'bronze' : 'finish';
  const placementPoints = result.place === 1 ? 100 : result.place === 2 ? 60 : result.place === 3 ? 35 : 15;
  const cleanBonus = result.collisions === 0 ? 25 : 0;
  const shortcutBonus = result.shortcutsUsed > 0 ? 10 : 0;
  const points = placementPoints + cleanBonus + shortcutBonus;
  const careerPoints = previous.careerPoints + points;
  const record: RaceProgressRecord = {
    races: previous.races + 1,
    careerPoints,
    gold: previous.gold + (medal === 'gold' ? 1 : 0),
    silver: previous.silver + (medal === 'silver' ? 1 : 0),
    bronze: previous.bronze + (medal === 'bronze' ? 1 : 0),
    bestPlace: Math.min(previous.bestPlace, result.place),
    bestLap: result.bestLap > 0 && (previous.bestLap === 0 || result.bestLap < previous.bestLap) ? result.bestLap : previous.bestLap,
    cleanRaces: previous.cleanRaces + (result.collisions === 0 ? 1 : 0),
    shortcuts: previous.shortcuts + result.shortcutsUsed,
    title: titleForPoints(careerPoints),
  };
  return { medal, points, title: record.title, record };
}

export function loadRaceProgress(gameId: string): RaceProgressRecord {
  if (typeof window === 'undefined') return { ...EMPTY };
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${gameId}`);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<RaceProgressRecord>;
    return {
      ...EMPTY,
      ...parsed,
      races: Math.max(0, Number(parsed.races) || 0),
      careerPoints: Math.max(0, Number(parsed.careerPoints) || 0),
      bestPlace: Math.max(1, Number(parsed.bestPlace) || 99),
      title: titleForPoints(Math.max(0, Number(parsed.careerPoints) || 0)),
    };
  } catch {
    return { ...EMPTY };
  }
}

export function saveRaceProgress(gameId: string, record: RaceProgressRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${gameId}`, JSON.stringify(record));
  } catch {
    // Progress remains available for the current session if browser storage is unavailable.
  }
}
