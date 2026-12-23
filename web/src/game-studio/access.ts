import type { GameGenre, GameTier } from './types';

export const ALL_GENRES: GameGenre[] = ['platform', 'sort-match', 'mystery-escape', 'quiz-racing', 'mystery-island-3d', 'kart-racing'];
export const GENRES_2D: GameGenre[] = ['platform', 'sort-match', 'mystery-escape', 'quiz-racing'];
export const GENRES_3D: GameGenre[] = ['mystery-island-3d', 'kart-racing'];
export const FREE_GENRES: GameGenre[] = GENRES_2D;

export const TIER_GENRES: Record<GameTier, GameGenre[]> = {
  free: FREE_GENRES,
  terbatas: GENRES_2D,
  pro: ALL_GENRES,
  solo: ALL_GENRES,
  class: ALL_GENRES,
};

export const TIER_LABEL: Record<GameTier, string> = {
  free: 'Paket Free',
  terbatas: 'PRO Terbatas',
  pro: 'Paket PRO',
  solo: 'Paket Game Solo',
  class: 'Paket Game Class',
};

export const bisaNusantara = (genres: GameGenre[]) => genres.includes('kart-racing');

export function genresForTier(tier: GameTier, fromServer?: string[]): GameGenre[] {
  if (Array.isArray(fromServer) && fromServer.length) {
    const ok = fromServer.filter((g): g is GameGenre => (ALL_GENRES as string[]).includes(g));
    if (ok.length) return ok;
  }
  return TIER_GENRES[tier] || FREE_GENRES;
}

export function minTierLabel(genre: GameGenre): string {
  if (FREE_GENRES.includes(genre)) return 'Free';
  return 'PRO';
}
