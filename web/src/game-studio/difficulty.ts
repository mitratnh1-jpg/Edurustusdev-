import { aturanAktif, penaltiRingan } from './aturanGuru';
import type { DifficultyLevel, GameGenre } from './types';

const DIFFICULTY_STORAGE_KEY = 'rutusdev.game-studio.difficulty.v1';

export interface DifficultyOption {
  id: DifficultyLevel;
  label: string;
  englishLabel: string;
  description: string;
  accent: string;
  badgeClass: string;
}

export interface DifficultyProfile {
  id: DifficultyLevel;
  label: string;
  platform: {
    speedMult: number;
    movingPlatformMult: number;
    showHints: boolean;
    retryMultiplier: number;
  };
  sortMatch: {
    timedSeconds: number;
    challengeLives: number;
  };
  mysteryEscape: {
    extraLives: number;
    showHints: boolean;
    moveSpeedMult: number;
    retryMultiplier: number;
  };
  quizRacing: {
    cruiseSpeed: number;
    boostSpeed: number;
    slowSpeed: number;
    slowDuration: number;
    obstacleStep: number;
  };
  island3d: {
    moveSpeed: number;
    jumpVel: number;
    interactDist: number;
    showHints: boolean;
    retryMultiplier: number;
  };
}

export const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Mudah',
    englishLabel: 'Easy',
    description: 'Tempo santai, waktu & energi ekstra, petunjuk tersedia.',
    accent: '#047857',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  {
    id: 'medium',
    label: 'Sedang',
    englishLabel: 'Medium',
    description: 'Tantangan seimbang sesuai rancangan bawaan permainan.',
    accent: '#0369a1',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  {
    id: 'hard',
    label: 'Sulit',
    englishLabel: 'Hard',
    description: 'Tempo lebih cepat, waktu & energi ketat, tanpa petunjuk.',
    accent: '#b45309',
    badgeClass: 'bg-amber-50 text-amber-950 border-amber-300',
  },
];

export const DIFFICULTY_PROFILES: Record<DifficultyLevel, DifficultyProfile> = {
  easy: {
    id: 'easy',
    label: 'Mudah',
    platform: {
      speedMult: 0.9,
      movingPlatformMult: 0.65,
      showHints: true,
      retryMultiplier: 0.8,
    },
    sortMatch: {
      timedSeconds: 120,
      challengeLives: 5,
    },
    mysteryEscape: {
      extraLives: 2,
      showHints: true,
      moveSpeedMult: 1.06,
      retryMultiplier: 0.8,
    },
    quizRacing: {
      cruiseSpeed: 185,
      boostSpeed: 375,
      slowSpeed: 140,
      slowDuration: 0.6,
      obstacleStep: 340,
    },
    island3d: {
      moveSpeed: 7.0,
      jumpVel: 7.4,
      interactDist: 3.7,
      showHints: true,
      retryMultiplier: 0.8,
    },
  },
  medium: {
    id: 'medium',
    label: 'Sedang',
    platform: {
      speedMult: 1.0,
      movingPlatformMult: 1.0,
      showHints: true,
      retryMultiplier: 0.6,
    },
    sortMatch: {
      timedSeconds: 90,
      challengeLives: 3,
    },
    mysteryEscape: {
      extraLives: 0,
      showHints: true,
      moveSpeedMult: 1.0,
      retryMultiplier: 0.6,
    },
    quizRacing: {
      cruiseSpeed: 225,
      boostSpeed: 410,
      slowSpeed: 115,
      slowDuration: 0.85,
      obstacleStep: 260,
    },
    island3d: {
      moveSpeed: 6.4,
      jumpVel: 7.1,
      interactDist: 3.25,
      showHints: true,
      retryMultiplier: 0.6,
    },
  },
  hard: {
    id: 'hard',
    label: 'Sulit',
    platform: {
      speedMult: 1.14,
      movingPlatformMult: 1.55,
      showHints: false,
      retryMultiplier: 0.4,
    },
    sortMatch: {
      timedSeconds: 60,
      challengeLives: 2,
    },
    mysteryEscape: {
      extraLives: -1,
      showHints: false,
      moveSpeedMult: 0.94,
      retryMultiplier: 0.4,
    },
    quizRacing: {
      cruiseSpeed: 280,
      boostSpeed: 460,
      slowSpeed: 90,
      slowDuration: 1.2,
      obstacleStep: 195,
    },
    island3d: {
      moveSpeed: 5.9,
      jumpVel: 6.9,
      interactDist: 2.9,
      showHints: false,
      retryMultiplier: 0.4,
    },
  },
};

const profilTeratur = new Map<string, DifficultyProfile>();

export function getDifficultyProfile(level?: DifficultyLevel): DifficultyProfile {
  const id: DifficultyLevel = level === 'easy' || level === 'hard' ? level : 'medium';
  const dasar = DIFFICULTY_PROFILES[id];
  const { petunjuk, penalti, waktuTambahan } = aturanAktif();
  const ringan = penaltiRingan();
  if (petunjuk === 'standar' && !ringan && !waktuTambahan) return dasar;
  const kunci = [id, petunjuk, penalti, ringan, waktuTambahan].join('|');
  const ada = profilTeratur.get(kunci);
  if (ada) return ada;
  const petunjukTampil = (bawaan: boolean) => (petunjuk === 'mati' ? false : petunjuk === 'intensif' ? true : bawaan);
  const ulang = (n: number) => (ringan ? Math.max(0.9, n) : n);
  const tetapRingan = penalti === 'ringan';
  const baru: DifficultyProfile = {
    ...dasar,
    platform: { ...dasar.platform, showHints: petunjukTampil(dasar.platform.showHints), retryMultiplier: ulang(dasar.platform.retryMultiplier) },
    sortMatch: {
      timedSeconds: Math.round(dasar.sortMatch.timedSeconds * (waktuTambahan ? 1.5 : 1)),
      challengeLives: dasar.sortMatch.challengeLives + (tetapRingan ? 2 : 0),
    },
    mysteryEscape: {
      ...dasar.mysteryEscape,
      extraLives: dasar.mysteryEscape.extraLives + (tetapRingan ? 1 : 0),
      showHints: petunjukTampil(dasar.mysteryEscape.showHints),
      retryMultiplier: ulang(dasar.mysteryEscape.retryMultiplier),
    },
    quizRacing: {
      ...dasar.quizRacing,
      slowDuration: ringan ? dasar.quizRacing.slowDuration * 0.5 : dasar.quizRacing.slowDuration,
      slowSpeed: ringan ? Math.round(dasar.quizRacing.slowSpeed * 1.3) : dasar.quizRacing.slowSpeed,
    },
    island3d: { ...dasar.island3d, showHints: petunjukTampil(dasar.island3d.showHints), retryMultiplier: ulang(dasar.island3d.retryMultiplier) },
  };
  profilTeratur.set(kunci, baru);
  return baru;
}

export function getDifficultyOption(level?: DifficultyLevel): DifficultyOption {
  const id: DifficultyLevel = level === 'easy' || level === 'hard' ? level : 'medium';
  return DIFFICULTY_OPTIONS.find(o => o.id === id) || DIFFICULTY_OPTIONS[1];
}

export function escapeLivesForDifficulty(baseLives: number | undefined, level?: DifficultyLevel): number {
  const base = Math.max(2, baseLives || 3);
  const delta = getDifficultyProfile(level).mysteryEscape.extraLives;
  return Math.max(2, base + delta);
}

export function difficultySummaryForGenre(
  genre: GameGenre,
  level: DifficultyLevel,
  baseEscapeLives?: number,
): string {
  const p = getDifficultyProfile(level);
  if (genre === 'sort-match') {
    return `Mode Timed: ${p.sortMatch.timedSeconds} detik · Mode Challenge: ${p.sortMatch.challengeLives} energi.`;
  }
  if (genre === 'mystery-escape') {
    const lives = escapeLivesForDifficulty(baseEscapeLives, level);
    const hintText = p.mysteryEscape.showHints ? 'petunjuk tersedia' : 'tanpa petunjuk';
    return `${lives} energi · ${hintText} · skor ulang ${Math.round(p.mysteryEscape.retryMultiplier * 100)}%.`;
  }
  if (genre === 'quiz-racing') {
    const pace = level === 'easy' ? 'Santai' : level === 'hard' ? 'Cepat' : 'Standar';
    const density = level === 'easy' ? 'jarang' : level === 'hard' ? 'rapat' : 'sedang';
    return `Kecepatan ${pace.toLowerCase()} · rintangan ${density} · perlambatan ${p.quizRacing.slowDuration} dtk.`;
  }
  if (genre === 'kart-racing') {
    const rival = level === 'easy' ? 'lambat' : level === 'hard' ? 'agresif' : 'seimbang';
    return `Rival ${rival} · 3 putaran · 3 gerbang soal per putaran.`;
  }
  if (genre === 'mystery-island-3d') {
    const hintText = p.island3d.showHints ? 'petunjuk tersedia' : 'tanpa petunjuk';
    return `Laju penjelajahan ${p.island3d.moveSpeed.toFixed(1)} · ${hintText} · skor ulang ${Math.round(p.island3d.retryMultiplier * 100)}%.`;
  }
  const platSpeed = level === 'easy' ? 'lambat' : level === 'hard' ? 'cepat' : 'normal';
  const hintText = p.platform.showHints ? 'petunjuk tersedia' : 'tanpa petunjuk';
  return `Platform bergerak ${platSpeed} · ${hintText} · skor ulang ${Math.round(p.platform.retryMultiplier * 100)}%.`;
}

export function readStoredDifficulty(): DifficultyLevel {
  try {
    const raw = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
    if (raw === 'easy' || raw === 'medium' || raw === 'hard') return raw;
  } catch {
    return 'medium';
  }
  return 'medium';
}

export function saveStoredDifficulty(level: DifficultyLevel): void {
  try {
    localStorage.setItem(DIFFICULTY_STORAGE_KEY, level);
  } catch {
    return;
  }
}
