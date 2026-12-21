import { isKarakterId, karakterDariGaya, KARAKTER_BERSAMA, type KarakterId } from './karakterBersama';

export type AvatarGender = 'laki' | 'perempuan';
export type AvatarStyle = 'klasik' | 'petualang';
export type AvatarAgeGroup = 'sd' | 'smp' | 'sma-smk';
export type AvatarSkinTone = 'cerah' | 'kuning-langsat' | 'sawo-matang' | 'gelap';
export type AvatarAccessoryId = 'none' | 'kompas' | 'kacamata' | 'jubah' | 'bintang' | 'sayap' | 'mahkota';

export interface AvatarAccessoryMeta {
  id: AvatarAccessoryId;
  label: string;
  unlockHint: string;
  defaultUnlocked?: boolean;
}

export interface AvatarStats {
  totalGames: number;
  totalStars: number;
  totalScore: number;
  bestAccuracy: number;
  worldsCleared: number;
}

export interface AvatarProfile {
  karakter: KarakterId;
  gender: AvatarGender;
  style: AvatarStyle;
  ageGroup: AvatarAgeGroup;
  skinTone: AvatarSkinTone;
  accessory: AvatarAccessoryId;
  unlockedAccessories: AvatarAccessoryId[];
  stats: AvatarStats;
}

export const AVATAR_ACCESSORIES: AvatarAccessoryMeta[] = [
  { id: 'none', label: 'Tanpa Aksesori', unlockHint: 'Terbuka sejak awal', defaultUnlocked: true },
  { id: 'kompas', label: 'Kompas Emas', unlockHint: 'Terbuka sejak awal', defaultUnlocked: true },
  { id: 'kacamata', label: 'Kacamata Cendekia', unlockHint: 'Selesaikan 1 permainan' },
  { id: 'jubah', label: 'Jubah Petualang', unlockHint: 'Kumpulkan 3 bintang' },
  { id: 'bintang', label: 'Bintang Pendamping', unlockHint: 'Capai total 500 poin' },
  { id: 'sayap', label: 'Sayap Jelajah', unlockHint: 'Akurasi 90% atau 10 bintang' },
  { id: 'mahkota', label: 'Mahkota Juara', unlockHint: 'Selesaikan seluruh dunia kampanye' },
];

export const AVATAR_GENDER_OPTIONS: { id: AvatarGender; label: string; tagline: string }[] = [
  { id: 'laki', label: 'Laki-laki', tagline: 'Petualang tangguh & sigap' },
  { id: 'perempuan', label: 'Perempuan', tagline: 'Petualang ceria, manis & cerdas' },
];

export const AVATAR_STYLE_OPTIONS: { id: AvatarStyle; label: string; lakiDesc: string; perempuanDesc: string }[] = [
  {
    id: 'klasik',
    label: 'Klasik',
    lakiDesc: 'Rambut rapi & jaket penjelajah',
    perempuanDesc: 'Kuncir pita manis & rok lipit',
  },
  {
    id: 'petualang',
    label: 'Petualang',
    lakiDesc: 'Rambut energik & ikat kepala',
    perempuanDesc: 'Bob sebahu, jepit bunga & rok saku',
  },
];

const STORAGE_KEY = 'rutusdev_avatar_profile_v1';

const DEFAULT_PROFILE: AvatarProfile = {
  karakter: 'kira',
  gender: 'perempuan',
  style: 'klasik',
  ageGroup: 'sma-smk',
  skinTone: 'kuning-langsat',
  accessory: 'kompas',
  unlockedAccessories: ['none', 'kompas'],
  stats: {
    totalGames: 0,
    totalStars: 0,
    totalScore: 0,
    bestAccuracy: 0,
    worldsCleared: 0,
  },
};

type Listener = (profile: AvatarProfile) => void;
const listeners = new Set<Listener>();
let memoryProfile: AvatarProfile | null = null;

function sanitizeProfile(raw: unknown): AvatarProfile {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PROFILE,
      unlockedAccessories: [...DEFAULT_PROFILE.unlockedAccessories],
      stats: { ...DEFAULT_PROFILE.stats },
    };
  }
  const obj = raw as Partial<AvatarProfile>;
  const gender: AvatarGender = obj.gender === 'laki' ? 'laki' : 'perempuan';
  const style: AvatarStyle = obj.style === 'petualang' ? 'petualang' : 'klasik';
  const karakter: KarakterId = isKarakterId(obj.karakter) ? obj.karakter : karakterDariGaya(gender, style);
  const ageGroup: AvatarAgeGroup = obj.ageGroup === 'sd' || obj.ageGroup === 'smp' ? obj.ageGroup : 'sma-smk';
  const skinTone: AvatarSkinTone = ['cerah', 'kuning-langsat', 'sawo-matang', 'gelap'].includes(String(obj.skinTone))
    ? obj.skinTone as AvatarSkinTone : 'kuning-langsat';
  const validIds = new Set<AvatarAccessoryId>(AVATAR_ACCESSORIES.map(a => a.id));
  const unlockedSet = new Set<AvatarAccessoryId>(['none', 'kompas']);
  if (Array.isArray(obj.unlockedAccessories)) {
    for (const id of obj.unlockedAccessories) {
      if (validIds.has(id as AvatarAccessoryId)) unlockedSet.add(id as AvatarAccessoryId);
    }
  }
  const rawStats = (obj.stats || {}) as Partial<AvatarStats>;
  const stats: AvatarStats = {
    totalGames: Math.max(0, Math.floor(Number(rawStats.totalGames) || 0)),
    totalStars: Math.max(0, Math.floor(Number(rawStats.totalStars) || 0)),
    totalScore: Math.max(0, Math.floor(Number(rawStats.totalScore) || 0)),
    bestAccuracy: Math.max(0, Math.min(100, Math.round(Number(rawStats.bestAccuracy) || 0))),
    worldsCleared: Math.max(0, Math.floor(Number(rawStats.worldsCleared) || 0)),
  };
  const accessory: AvatarAccessoryId =
    validIds.has(obj.accessory as AvatarAccessoryId) && unlockedSet.has(obj.accessory as AvatarAccessoryId)
      ? (obj.accessory as AvatarAccessoryId)
      : 'kompas';
  return {
    karakter,
    gender: KARAKTER_BERSAMA[karakter].gender,
    style: KARAKTER_BERSAMA[karakter].style,
    ageGroup,
    skinTone,
    accessory,
    unlockedAccessories: Array.from(unlockedSet),
    stats,
  };
}

export function getAvatarProfile(): AvatarProfile {
  if (memoryProfile) return memoryProfile;
  if (typeof window === 'undefined') {
    memoryProfile = sanitizeProfile(null);
    return memoryProfile;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    memoryProfile = sanitizeProfile(raw ? JSON.parse(raw) : null);
  } catch {
    memoryProfile = sanitizeProfile(null);
  }
  return memoryProfile;
}

function persistAndNotify(next: AvatarProfile) {
  memoryProfile = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      void 0;
    }
  }
  listeners.forEach(fn => fn(next));
}

export function saveAvatarProfile(patch: Partial<Pick<AvatarProfile, 'karakter' | 'gender' | 'style' | 'ageGroup' | 'skinTone' | 'accessory'>>): AvatarProfile {
  const current = getAvatarProfile();
  const gender0 = patch.gender || current.gender;
  const style0 = patch.style || current.style;
  const karakter: KarakterId = patch.karakter && isKarakterId(patch.karakter)
    ? patch.karakter
    : patch.gender || patch.style ? karakterDariGaya(gender0, style0) : current.karakter;
  const nextAccessory =
    patch.accessory && current.unlockedAccessories.includes(patch.accessory)
      ? patch.accessory
      : current.accessory;
  const next: AvatarProfile = {
    ...current,
    karakter,
    gender: KARAKTER_BERSAMA[karakter].gender,
    style: KARAKTER_BERSAMA[karakter].style,
    ageGroup: patch.ageGroup || current.ageGroup,
    skinTone: patch.skinTone || current.skinTone,
    accessory: nextAccessory,
  };
  persistAndNotify(next);
  return next;
}

export function subscribeAvatarProfile(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function recordAvatarAchievement(event: {
  score: number;
  stars: number;
  accuracy: number;
  campaignAllDone?: boolean;
}): AvatarAccessoryId[] {
  const current = getAvatarProfile();
  const stats: AvatarStats = {
    totalGames: current.stats.totalGames + 1,
    totalStars: current.stats.totalStars + Math.max(0, Math.round(event.stars)),
    totalScore: current.stats.totalScore + Math.max(0, Math.round(event.score)),
    bestAccuracy: Math.max(current.stats.bestAccuracy, Math.round(event.accuracy)),
    worldsCleared: current.stats.worldsCleared + (event.campaignAllDone ? 1 : 0),
  };

  const unlocked = new Set<AvatarAccessoryId>(current.unlockedAccessories);
  const newlyUnlocked: AvatarAccessoryId[] = [];
  const unlock = (id: AvatarAccessoryId) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (stats.totalGames >= 1) unlock('kacamata');
  if (stats.totalStars >= 3) unlock('jubah');
  if (stats.totalScore >= 500) unlock('bintang');
  if (stats.bestAccuracy >= 90 || stats.totalStars >= 10) unlock('sayap');
  if (stats.worldsCleared >= 1 || event.campaignAllDone) unlock('mahkota');

  const next: AvatarProfile = {
    ...current,
    unlockedAccessories: Array.from(unlocked),
    stats,
  };
  persistAndNotify(next);
  return newlyUnlocked;
}

export function exportAvatarProfileState(): AvatarProfile {
  return structuredClone(getAvatarProfile());
}

export function importAvatarProfileState(raw: unknown): AvatarProfile {
  if (!raw || typeof raw !== 'object') return getAvatarProfile();
  const current = getAvatarProfile();
  const incoming = sanitizeProfile(raw);
  const unlockedSet = new Set<AvatarAccessoryId>([
    ...current.unlockedAccessories,
    ...incoming.unlockedAccessories,
  ]);
  const stats: AvatarStats = {
    totalGames: Math.max(current.stats.totalGames, incoming.stats.totalGames),
    totalStars: Math.max(current.stats.totalStars, incoming.stats.totalStars),
    totalScore: Math.max(current.stats.totalScore, incoming.stats.totalScore),
    bestAccuracy: Math.max(current.stats.bestAccuracy, incoming.stats.bestAccuracy),
    worldsCleared: Math.max(current.stats.worldsCleared, incoming.stats.worldsCleared),
  };
  const next: AvatarProfile = {
    karakter: incoming.karakter,
    gender: incoming.gender,
    style: incoming.style,
    ageGroup: incoming.ageGroup,
    skinTone: incoming.skinTone,
    accessory: unlockedSet.has(incoming.accessory) ? incoming.accessory : current.accessory,
    unlockedAccessories: Array.from(unlockedSet),
    stats,
  };
  persistAndNotify(next);
  return next;
}
