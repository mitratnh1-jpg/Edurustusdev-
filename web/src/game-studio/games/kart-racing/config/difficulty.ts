export interface DifficultyProfile {
  speed: number;
  reaction: number;
  noise: number;
  mistakes: number;
  drift: number;
  turboUse: number;
  overtake: number;
}

export const DIFFICULTY_PROFILES = {
  easy: { speed: 0.89, reaction: 0.22, noise: 0.22, mistakes: 2.2, drift: 0.4, turboUse: 0.5, overtake: 0.6 },
  medium: { speed: 0.97, reaction: 0.14, noise: 0.14, mistakes: 1.4, drift: 0.8, turboUse: 0.9, overtake: 0.9 },
  hard: { speed: 1.04, reaction: 0.08, noise: 0.08, mistakes: 0.8, drift: 1, turboUse: 1, overtake: 1.1 },
} satisfies Record<string, DifficultyProfile>;

export type KartDifficulty = keyof typeof DIFFICULTY_PROFILES;

export const karetRival = (selisih: number): number => Math.max(-0.05, Math.min(0.05, selisih / 6000));
