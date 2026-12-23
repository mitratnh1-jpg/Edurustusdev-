import { buildAutoStars } from './templates';
import type {
  CampaignConfig,
  CampaignLevel,
  CampaignReward,
  CampaignWorld,
  DifficultyLevel,
  GameConfig,
  GameGenre,
  GameRecord,
  GameTheme,
  Mission,
  RaceVehicle,
  SortItem,
  WorldThemeId,
} from './types';

export interface WorldThemeDef {
  id: WorldThemeId;
  label: string;
  shortLabel: string;
  gameTheme: GameTheme;
  defaultGenre: GameGenre;
  accent: string;
  accentDark: string;
  chipBg: string;
  chipText: string;
  islandTop: string;
  islandSide: string;
  skyTint: string;
  icon: CampaignReward['icon'];
  gateColor: string;
}

export const WORLD_THEMES: Record<WorldThemeId, WorldThemeDef> = {
  'kamp-pelatihan': {
    id: 'kamp-pelatihan',
    label: 'Kamp Pelatihan',
    shortLabel: 'Kamp',
    gameTheme: 'hutan',
    defaultGenre: 'sort-match',
    accent: '#22c55e',
    accentDark: '#15803d',
    chipBg: '#dcfce7',
    chipText: '#14532d',
    islandTop: '#86efac',
    islandSide: '#16a34a',
    skyTint: '#d8f9e6',
    icon: 'shield',
    gateColor: '#34d399',
  },
  'kota-digital': {
    id: 'kota-digital',
    label: 'Kota Modern',
    shortLabel: 'Kota',
    gameTheme: 'sekolah',
    defaultGenre: 'platform',
    accent: '#0ea5e9',
    accentDark: '#0369a1',
    chipBg: '#e0f2fe',
    chipText: '#0c4a6e',
    islandTop: '#7dd3fc',
    islandSide: '#0284c7',
    skyTint: '#dff2ff',
    icon: 'compass',
    gateColor: '#38bdf8',
  },
  'laboratorium-sains': {
    id: 'laboratorium-sains',
    label: 'Laboratorium Sains',
    shortLabel: 'Lab',
    gameTheme: 'laboratorium',
    defaultGenre: 'mystery-escape',
    accent: '#06b6d4',
    accentDark: '#0e7490',
    chipBg: '#cffafe',
    chipText: '#164e63',
    islandTop: '#67e8f9',
    islandSide: '#0891b2',
    skyTint: '#dcf7fb',
    icon: 'flask',
    gateColor: '#22d3ee',
  },
  'jalur-data': {
    id: 'jalur-data',
    label: 'Jalur Balap',
    shortLabel: 'Balap',
    gameTheme: 'bengkel',
    defaultGenre: 'quiz-racing',
    accent: '#f97316',
    accentDark: '#c2410c',
    chipBg: '#ffedd5',
    chipText: '#7c2d12',
    islandTop: '#fdba74',
    islandSide: '#ea580c',
    skyTint: '#fff0dc',
    icon: 'bolt',
    gateColor: '#fb923c',
  },
  'menara-server': {
    id: 'menara-server',
    label: 'Menara Misteri',
    shortLabel: 'Menara',
    gameTheme: 'laboratorium',
    defaultGenre: 'mystery-escape',
    accent: '#8b5cf6',
    accentDark: '#6d28d9',
    chipBg: '#ede9fe',
    chipText: '#4c1d95',
    islandTop: '#c4b5fd',
    islandSide: '#7c3aed',
    skyTint: '#eee8ff',
    icon: 'key',
    gateColor: '#a78bfa',
  },
  'pulau-tropis': {
    id: 'pulau-tropis',
    label: 'Pulau Tropis',
    shortLabel: 'Pulau',
    gameTheme: 'nusantara',
    defaultGenre: 'mystery-island-3d',
    accent: '#14b8a6',
    accentDark: '#0f766e',
    chipBg: '#ccfbf1',
    chipText: '#134e4a',
    islandTop: '#5eead4',
    islandSide: '#0d9488',
    skyTint: '#d8fbf5',
    icon: 'flag',
    gateColor: '#2dd4bf',
  },
  'kerajaan-kuno': {
    id: 'kerajaan-kuno',
    label: 'Kerajaan Kuno',
    shortLabel: 'Kerajaan',
    gameTheme: 'nusantara',
    defaultGenre: 'platform',
    accent: '#f59e0b',
    accentDark: '#b45309',
    chipBg: '#fef3c7',
    chipText: '#78350f',
    islandTop: '#fde68a',
    islandSide: '#d97706',
    skyTint: '#fff6d9',
    icon: 'crown',
    gateColor: '#facc15',
  },
  'luar-angkasa': {
    id: 'luar-angkasa',
    label: 'Luar Angkasa',
    shortLabel: 'Angkasa',
    gameTheme: 'laboratorium',
    defaultGenre: 'quiz-racing',
    accent: '#ec4899',
    accentDark: '#be185d',
    chipBg: '#fce7f3',
    chipText: '#831843',
    islandTop: '#f9a8d4',
    islandSide: '#db2777',
    skyTint: '#ffe8f3',
    icon: 'rocket',
    gateColor: '#f472b6',
  },
};

export const WORLD_THEME_LIST: WorldThemeDef[] = Object.values(WORLD_THEMES);

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  maxScore: number;
  stars: number;
  correctCount: number;
  wrongCount: number;
  attempts: number;
  lastPlayedAt: string;
}

export interface CampaignProgressState {
  campaignId: string;
  playerKey: string;
  levels: Record<string, LevelProgress>;
  unlockedWorldIds: string[];
  lastWorldId?: string;
  lastLevelId?: string;
  updatedAt: string;
}

export interface CampaignSummary {
  totalWorlds: number;
  completedWorlds: number;
  totalLevels: number;
  completedLevels: number;
  totalStars: number;
  maxStars: number;
  totalBestScore: number;
  pct: number;
  allDone: boolean;
}

const PROGRESS_KEY_PREFIX = 'rutusdev.game-studio.campaign.v1.';

const DEFAULT_WORLD_SEQUENCE: {
  themeId: WorldThemeId;
  title: string;
  description: string;
  missionGoal: string;
  badgeTitle: string;
  genre: GameGenre;
  raceVehicle?: RaceVehicle;
}[] = [
  {
    themeId: 'kamp-pelatihan',
    title: 'Gerbang Pengetahuan',
    description: 'Pemanasan, pengenalan konsep, dan pemahaman dasar materi.',
    missionGoal: 'Kenali konsep dasar dari materi',
    badgeTitle: 'Lencana Pemula',
    genre: 'quiz-racing',
    raceVehicle: 'mobil',
  },
  {
    themeId: 'kota-digital',
    title: 'Kota Tantangan',
    description: 'Uji pemahaman, hubungkan konsep, dan kelompokkan informasi.',
    missionGoal: 'Kelompokkan konsep dengan tepat',
    badgeTitle: 'Lencana Penjelajah',
    genre: 'sort-match',
  },
  {
    themeId: 'laboratorium-sains',
    title: 'Zona Eksperimen',
    description: 'Terapkan pengetahuan lewat simulasi, analisis kasus, dan eksperimen.',
    missionGoal: 'Lalui seluruh pos eksperimen',
    badgeTitle: 'Lencana Peneliti',
    genre: 'platform',
  },
  {
    themeId: 'menara-server',
    title: 'Menara Pemecahan Masalah',
    description: 'Gabungkan beberapa kompetensi untuk memecahkan teka-teki di setiap lantai.',
    missionGoal: 'Buka seluruh pintu menuju puncak menara',
    badgeTitle: 'Lencana Pemecah Masalah',
    genre: 'mystery-escape',
  },
  {
    themeId: 'jalur-data',
    title: 'Jalur Cepat',
    description: 'Pacu kendaraanmu melewati checkpoint dan aktifkan turbo dengan jawaban tepat.',
    missionGoal: 'Capai garis finis dengan akurasi tinggi',
    badgeTitle: 'Lencana Pembalap',
    genre: 'quiz-racing',
    raceVehicle: 'mobil',
  },
  {
    themeId: 'pulau-tropis',
    title: 'Pulau Eksplorasi',
    description: 'Lintasi pos-pos pulau untuk menuntaskan misi lapangan.',
    missionGoal: 'Kumpulkan seluruh bukti di setiap zona pulau',
    badgeTitle: 'Lencana Penjelajah Pulau',
    genre: 'platform',
  },
  {
    themeId: 'kerajaan-kuno',
    title: 'Kerajaan Pengetahuan',
    description: 'Susun ulang pengetahuan untuk membuka gerbang istana.',
    missionGoal: 'Klasifikasikan konsep dengan tepat',
    badgeTitle: 'Lencana Cendekia',
    genre: 'sort-match',
  },
  {
    themeId: 'luar-angkasa',
    title: 'Stasiun Orbit',
    description: 'Melaju kencang di lintasan orbit sambil menuntaskan tantangan lanjutan.',
    missionGoal: 'Tuntaskan checkpoint orbit menuju stasiun utama',
    badgeTitle: 'Lencana Komandan',
    genre: 'quiz-racing',
    raceVehicle: 'roket',
  },
];

export interface AdventurePack {
  id: string;
  label: string;
  adventure: string;
  story: string;
  worlds: [string, string, string, string];
  final: string;
}

export const ADVENTURE_PACKS: AdventurePack[] = [
  { id: 'umum', label: 'Universal (semua mapel)', adventure: 'Petualangan Belajar', story: 'Jelajahi dunia demi dunia, kumpulkan bintang dan lencana, lalu taklukkan Arena Mastery.', worlds: ['Gerbang Pengetahuan', 'Kota Tantangan', 'Zona Eksperimen', 'Menara Pemecahan Masalah'], final: 'Arena Mastery' },
  { id: 'matematika', label: 'Matematika', adventure: 'Kerajaan Angka', story: 'Kerajaan Angka kehilangan rumusnya. Pecahkan pola dan hitungan untuk memulihkannya.', worlds: ['Gerbang Angka', 'Kota Angka', 'Laboratorium Pola', 'Menara Logika'], final: 'Arena Hitung' },
  { id: 'bahasa-indonesia', label: 'Bahasa Indonesia', adventure: 'Labirin Literasi', story: 'Temukan kata, susun kalimat, dan baca petunjuk cerita untuk keluar dari labirin.', worlds: ['Gerbang Kata', 'Labirin Literasi', 'Taman Kalimat', 'Menara Cerita'], final: 'Arena Bahasa' },
  { id: 'bahasa-inggris', label: 'Bahasa Inggris', adventure: 'Global Mission', story: 'Selesaikan misi di berbagai kota dunia dengan kosakata, kalimat, dan percakapan.', worlds: ['Gateway Vocabulary', 'Global City', 'Grammar Lab', 'Dialogue Tower'], final: 'Mastery Arena' },
  { id: 'ipa', label: 'IPA', adventure: 'Ekspedisi Sains', story: 'Ikuti ekspedisi para ilmuwan, uji hipotesis, dan temukan jawaban lewat eksperimen.', worlds: ['Gerbang Sains', 'Kota Ilmuwan', 'Laboratorium Eksperimen', 'Menara Hipotesis'], final: 'Arena Penemu' },
  { id: 'ips', label: 'IPS', adventure: 'Ekspedisi Peradaban', story: 'Telusuri jejak peradaban, pahami sebab dan akibat, lalu simpulkan perubahannya.', worlds: ['Gerbang Nusantara', 'Kota Peradaban', 'Jalur Rempah', 'Menara Perubahan'], final: 'Arena Dunia' },
  { id: 'informatika', label: 'Informatika', adventure: 'Cyber Challenge', story: 'Amankan sistem, telusuri data, dan pecahkan tantangan siber di setiap lapisan.', worlds: ['Gerbang Digital', 'Kota Siber', 'Jalur Data', 'Menara Server'], final: 'Arena Cyber' },
  { id: 'sejarah', label: 'Sejarah', adventure: 'Mesin Waktu', story: 'Naiki mesin waktu, kenali tokoh, susun kronologi, dan pecahkan misteri peristiwa.', worlds: ['Gerbang Waktu', 'Kota Kuno', 'Lorong Peristiwa', 'Menara Kronologi'], final: 'Arena Sejarawan' },
  { id: 'pjok', label: 'PJOK', adventure: 'Arena Strategi', story: 'Latih pengetahuan olahraga, atur strategi, dan raih gelar juara.', worlds: ['Gerbang Latihan', 'Kota Atlet', 'Lapangan Strategi', 'Menara Kebugaran'], final: 'Arena Juara' },
  { id: 'produktif-smk', label: 'Produktif SMK', adventure: 'Workshop Simulator', story: 'Kenali komponen, pilih alat, diagnosis masalah, lalu selesaikan kasus pekerjaan.', worlds: ['Gerbang Keselamatan', 'Kota Komponen', 'Bengkel Diagnosis', 'Menara Prosedur'], final: 'Arena Uji Kompetensi' },
];

export const DEFAULT_PACK_ID = 'umum';

export function packById(id?: string): AdventurePack {
  return ADVENTURE_PACKS.find(p => p.id === id) || ADVENTURE_PACKS[0];
}

export function recommendWorldCount(questionCount: number): { min: number; max: number; recommended: number } {
  if (questionCount <= 10) return { min: 1, max: 2, recommended: questionCount >= 6 ? 2 : 1 };
  if (questionCount <= 20) return { min: 2, max: 4, recommended: questionCount >= 16 ? 4 : 3 };
  if (questionCount <= 40) return { min: 4, max: 6, recommended: questionCount >= 30 ? 5 : 4 };
  return { min: 6, max: 8, recommended: Math.min(8, Math.max(6, Math.round(questionCount / 8))) };
}

export function recommendGenreForMission(mission: Mission): { genre: GameGenre; reason: string } {
  const txt = `${mission.title} ${mission.prompt}`.toLowerCase();
  if (mission.category && mission.category.trim().length > 0) {
    return { genre: 'sort-match', reason: 'Memiliki kategori — cocok untuk Sort & Match' };
  }
  if (/mengapa|analisis|bandingkan|penyebab|masalah|petunjuk|solusi|gejala|langkah/.test(txt)) {
    return { genre: 'mystery-escape', reason: 'Berbasis analisis — cocok untuk Mystery Escape' };
  }
  if (/contoh|hitung|hasil|fungsi|pengertian|definisi|arti|sinonim|lawan|kepanjangan/.test(txt)) {
    return { genre: 'quiz-racing', reason: 'Cepat & terukur — cocok untuk Quiz Racing' };
  }
  return { genre: 'platform', reason: 'Eksplorasi umum — cocok untuk Adventure Quest' };
}

export function recommendGenreForSlice(missions: Mission[], fallback: GameGenre): GameGenre {
  if (missions.length === 0) return fallback;
  const cats = new Set(missions.map(m => (m.category || '').trim()).filter(Boolean));
  if (cats.size >= 2) return 'sort-match';
  const tally: Record<GameGenre, number> = {
    platform: 0,
    'sort-match': 0,
    'mystery-escape': 0,
    'quiz-racing': 0,
    'mystery-island-3d': 0,
    'kart-racing': 0,
  };
  for (const m of missions) {
    tally[recommendGenreForMission(m).genre] += 1;
  }
  const ranked = (Object.entries(tally) as [GameGenre, number][]).sort((a, b) => b[1] - a[1]);
  return ranked[0][1] > 0 ? ranked[0][0] : fallback;
}

const GENRE_FALLBACK: GameGenre[] = ['mystery-escape', 'platform', 'quiz-racing', 'sort-match', 'mystery-island-3d'];

export function canSortSlice(missions: Mission[]): boolean {
  if (missions.length < 2) return false;
  if (missions.some(m => !(m.category || '').trim() || /^soal\s*\d+$/i.test(m.title.trim()))) return false;
  return new Set(missions.map(m => (m.category || '').trim())).size >= 2;
}

export function fitGenre(preferred: GameGenre, slice: Mission[], allowed?: GameGenre[]): GameGenre {
  const ok = (g: GameGenre) => (!allowed || allowed.includes(g)) && (g !== 'sort-match' || canSortSlice(slice));
  if (ok(preferred)) return preferred;
  return GENRE_FALLBACK.find(ok) || allowed?.find(g => g !== 'sort-match') || 'quiz-racing';
}

export function campaignGenres(game?: GameRecord | null): GameGenre[] {
  const out = new Set<GameGenre>();
  for (const w of game?.config?.campaign?.worlds || []) for (const l of w.levels) out.add(l.genre);
  return Array.from(out);
}

export function buildAutoCampaign(params: {
  campaignId?: string;
  missions: Mission[];
  worldCount?: number;
  difficulty?: DifficultyLevel;
  includeFinalMission?: boolean;
  allowQuestionReuse?: boolean;
  allowedGenres?: GameGenre[];
  pack?: string;
}): CampaignConfig {
  const all = params.missions.filter(Boolean);
  const includeFinal = Boolean(params.includeFinalMission && all.length >= 6);
  const finalCount = includeFinal ? Math.min(6, Math.max(2, Math.round(all.length * 0.2))) : 0;
  const missions = all.slice(0, all.length - finalCount);
  const finalMissions = all.slice(all.length - finalCount);
  const rec = recommendWorldCount(missions.length);
  const count = Math.max(1, Math.min(includeFinal ? 7 : 8, Math.min(Math.max(1, missions.length), params.worldCount || rec.recommended)));
  const allowReuse = false;
  const pack = packById(params.pack);

  const base = Math.floor(missions.length / count);
  const rem = missions.length % count;
  const worlds: CampaignWorld[] = [];
  let cursor = 0;

  for (let i = 0; i < count; i++) {
    const take = base + (i < rem ? 1 : 0);
    const slice = missions.slice(cursor, cursor + take);
    cursor += take;
    const base0 = DEFAULT_WORLD_SEQUENCE[i % DEFAULT_WORLD_SEQUENCE.length];
    const preset = i < pack.worlds.length ? { ...base0, title: pack.worlds[i] } : base0;
    const themeDef = WORLD_THEMES[preset.themeId];
    const suggestedGenre = fitGenre(i < 4 ? preset.genre : recommendGenreForSlice(slice, preset.genre), slice, params.allowedGenres);
    const worldId = `w${i + 1}`;
    const levels: CampaignLevel[] = [
      {
        levelId: `${worldId}-l1`,
        title: `Misi Dunia ${i + 1}`,
        missionBrief: preset.missionGoal,
        genre: suggestedGenre,
        questionIds: slice.map(m => m.id),
        difficulty: params.difficulty || 'medium',
        rewardStars: 3,
        ...(suggestedGenre === 'sort-match' ? { sortMode: 'classic' as const } : {}),
        ...(suggestedGenre === 'quiz-racing' ? { raceVehicle: preset.raceVehicle || 'mobil' } : {}),
        ...(suggestedGenre === 'mystery-escape' ? { escapeLives: 3 } : {}),
      },
    ];
    worlds.push({
      worldId,
      order: i + 1,
      title: preset.title,
      description: preset.description,
      themeId: preset.themeId,
      gameTheme: themeDef.gameTheme,
      accent: themeDef.accent,
      missionGoal: preset.missionGoal,
      unlockRule: i === 0 ? { type: 'start' } : { type: 'complete-prev' },
      reward: {
        badgeTitle: preset.badgeTitle,
        bonusStars: 3,
        icon: themeDef.icon,
      },
      levels,
    });
  }

  if (includeFinal && finalMissions.length > 0 && worlds.length < 8) {
    const finalIds = finalMissions.map(m => m.id);
    const finalGenre = fitGenre('quiz-racing', finalMissions, params.allowedGenres);
    const finalWorldId = `w${worlds.length + 1}`;
    const finalTheme = WORLD_THEMES['kerajaan-kuno'];
    worlds.push({
      worldId: finalWorldId,
      order: worlds.length + 1,
      title: pack.final,
      description: 'Ujian akhir dengan soal pamungkas dari materi yang sama.',
      themeId: 'kerajaan-kuno',
      gameTheme: finalTheme.gameTheme,
      accent: finalTheme.accent,
      missionGoal: 'Selesaikan ujian akhir untuk menamatkan petualangan',
      unlockRule: { type: 'complete-prev' },
      reward: {
        badgeTitle: 'Master Petualangan',
        bonusStars: 5,
        icon: 'crown',
      },
      levels: [
        {
          levelId: `${finalWorldId}-final`,
          title: 'Tantangan Puncak',
          missionBrief: 'Jawab soal pamungkas untuk meraih mahkota petualangan.',
          genre: finalGenre,
          questionIds: finalIds,
          difficulty: params.difficulty === 'easy' ? 'medium' : 'hard',
          rewardStars: 5,
          ...(finalGenre === 'quiz-racing' ? { raceVehicle: 'roket' as const } : {}),
          ...(finalGenre === 'mystery-escape' ? { escapeLives: 3 } : {}),
          isFinalMission: true,
        },
      ],
    });
  }

  return {
    campaignId: params.campaignId || `cmp-${Date.now().toString(36)}`,
    version: 1,
    mode: 'auto',
    pack: pack.id,
    allowQuestionReuse: allowReuse,
    includeFinalMission: includeFinal,
    worlds,
  };
}

export function findDuplicateQuestionIds(campaign: CampaignConfig): string[] {
  const seen = new Map<string, number>();
  for (const w of campaign.worlds) {
    for (const lv of w.levels) {
      if (lv.isFinalMission) continue;
      for (const qid of lv.questionIds) {
        seen.set(qid, (seen.get(qid) || 0) + 1);
      }
    }
  }
  return Array.from(seen.entries())
    .filter(([, count]) => count > 1)
    .map(([qid]) => qid);
}

export function isCampaignGame(game?: GameRecord | null): boolean {
  return Boolean(game?.config?.campaign && Array.isArray(game.config.campaign.worlds) && game.config.campaign.worlds.length > 0);
}

export function sanitizePlayerKey(name: string, roomCode?: string): string {
  const cleanName = (name || 'murid').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'murid';
  const cleanRoom = (roomCode || 'solo').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'solo';
  return `${cleanRoom}:${cleanName}`;
}

function progressStorageKey(campaignId: string, playerKey: string): string {
  return `${PROGRESS_KEY_PREFIX}${campaignId}.${playerKey}`;
}

export function createEmptyCampaignProgress(campaign: CampaignConfig, playerKey: string): CampaignProgressState {
  const firstWorldId = campaign.worlds[0]?.worldId;
  return {
    campaignId: campaign.campaignId,
    playerKey,
    levels: {},
    unlockedWorldIds: firstWorldId ? [firstWorldId] : [],
    lastWorldId: firstWorldId,
    lastLevelId: campaign.worlds[0]?.levels[0]?.levelId,
    updatedAt: new Date().toISOString(),
  };
}

export function loadCampaignProgress(campaign: CampaignConfig, playerKey: string): CampaignProgressState {
  try {
    const raw = localStorage.getItem(progressStorageKey(campaign.campaignId, playerKey));
    if (!raw) return createEmptyCampaignProgress(campaign, playerKey);
    const parsed = JSON.parse(raw) as Partial<CampaignProgressState>;
    const firstWorldId = campaign.worlds[0]?.worldId;
    const unlocked = Array.isArray(parsed.unlockedWorldIds) ? parsed.unlockedWorldIds.filter(Boolean) : [];
    if (firstWorldId && !unlocked.includes(firstWorldId)) unlocked.unshift(firstWorldId);
    return {
      campaignId: campaign.campaignId,
      playerKey,
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      unlockedWorldIds: unlocked,
      lastWorldId: parsed.lastWorldId || firstWorldId,
      lastLevelId: parsed.lastLevelId || campaign.worlds[0]?.levels[0]?.levelId,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return createEmptyCampaignProgress(campaign, playerKey);
  }
}

export function saveCampaignProgress(state: CampaignProgressState): void {
  try {
    localStorage.setItem(progressStorageKey(state.campaignId, state.playerKey), JSON.stringify(state));
  } catch {
    return;
  }
}

export function resetCampaignProgress(campaign: CampaignConfig, playerKey: string): CampaignProgressState {
  const fresh = createEmptyCampaignProgress(campaign, playerKey);
  saveCampaignProgress(fresh);
  return fresh;
}

export function computeLevelStars(score: number, maxScore: number, correctCount: number, wrongCount: number): number {
  const totalQ = correctCount + wrongCount;
  const accuracy = totalQ > 0 ? correctCount / totalQ : maxScore > 0 ? score / maxScore : 0;
  if (accuracy >= 0.85) return 3;
  if (accuracy >= 0.55) return 2;
  return 1;
}

export function isWorldCompleted(world: CampaignWorld, progress: CampaignProgressState): boolean {
  return world.levels.length > 0 && world.levels.every(lv => Boolean(progress.levels[lv.levelId]?.completed));
}

export function worldScorePct(world: CampaignWorld, progress: CampaignProgressState): number {
  let best = 0;
  let max = 0;
  for (const lv of world.levels) {
    const lp = progress.levels[lv.levelId];
    if (lp) {
      best += lp.bestScore;
      max += lp.maxScore;
    }
  }
  return max > 0 ? Math.round((best / max) * 100) : 0;
}

export function isWorldUnlocked(
  campaign: CampaignConfig,
  worldIndex: number,
  progress: CampaignProgressState,
): boolean {
  const world = campaign.worlds[worldIndex];
  if (!world) return false;
  if (worldIndex === 0 || world.unlockRule.type === 'start' || world.unlockRule.type === 'open') return true;
  if (progress.unlockedWorldIds.includes(world.worldId)) return true;
  const prev = campaign.worlds[worldIndex - 1];
  if (!prev) return true;
  if (world.unlockRule.type === 'complete-prev') {
    return isWorldCompleted(prev, progress);
  }
  if (world.unlockRule.type === 'score-pct') {
    const need = world.unlockRule.minPct ?? 60;
    return isWorldCompleted(prev, progress) && worldScorePct(prev, progress) >= need;
  }
  return false;
}

export function isLevelUnlocked(world: CampaignWorld, levelIndex: number, progress: CampaignProgressState): boolean {
  if (levelIndex === 0) return true;
  const prev = world.levels[levelIndex - 1];
  return prev ? Boolean(progress.levels[prev.levelId]?.completed) : true;
}

export function recordLevelCompletion(
  campaign: CampaignConfig,
  progress: CampaignProgressState,
  worldId: string,
  levelId: string,
  result: { score: number; maxScore: number; correctCount: number; wrongCount: number },
): { state: CampaignProgressState; newlyUnlockedWorld: CampaignWorld | null } {
  const prev = progress.levels[levelId];
  const earnedStars = computeLevelStars(result.score, result.maxScore, result.correctCount, result.wrongCount);
  const nextLevels: Record<string, LevelProgress> = {
    ...progress.levels,
    [levelId]: {
      completed: true,
      bestScore: Math.max(prev?.bestScore || 0, result.score),
      maxScore: Math.max(prev?.maxScore || 0, result.maxScore),
      stars: Math.max(prev?.stars || 0, earnedStars),
      correctCount: Math.max(prev?.correctCount || 0, result.correctCount),
      wrongCount: prev ? Math.min(prev.wrongCount, result.wrongCount) : result.wrongCount,
      attempts: (prev?.attempts || 0) + 1,
      lastPlayedAt: new Date().toISOString(),
    },
  };

  const nextUnlocked = new Set(progress.unlockedWorldIds);
  let draft: CampaignProgressState = {
    ...progress,
    levels: nextLevels,
    unlockedWorldIds: Array.from(nextUnlocked),
    lastWorldId: worldId,
    lastLevelId: levelId,
    updatedAt: new Date().toISOString(),
  };

  let newlyUnlockedWorld: CampaignWorld | null = null;
  for (let i = 0; i < campaign.worlds.length; i++) {
    const w = campaign.worlds[i];
    if (!nextUnlocked.has(w.worldId) && isWorldUnlocked(campaign, i, draft)) {
      nextUnlocked.add(w.worldId);
      if (!newlyUnlockedWorld) newlyUnlockedWorld = w;
    }
  }

  draft = { ...draft, unlockedWorldIds: Array.from(nextUnlocked) };
  saveCampaignProgress(draft);
  return { state: draft, newlyUnlockedWorld };
}

export function syncAnsweredProgress(
  campaign: CampaignConfig,
  progress: CampaignProgressState,
  answeredIds: string[],
): CampaignProgressState {
  if (!answeredIds.length) return progress;
  const answered = new Set(answeredIds);
  const levels = { ...progress.levels };
  let changed = false;
  for (const w of campaign.worlds) {
    for (const lv of w.levels) {
      if (levels[lv.levelId]?.completed || lv.questionIds.length === 0) continue;
      if (!lv.questionIds.every(id => answered.has(id))) continue;
      levels[lv.levelId] = { completed: true, bestScore: 1, maxScore: 1, stars: 1, correctCount: 0, wrongCount: 0, attempts: 1, lastPlayedAt: new Date().toISOString() };
      changed = true;
    }
  }
  if (!changed) return progress;
  let draft: CampaignProgressState = { ...progress, levels, updatedAt: new Date().toISOString() };
  const unlocked = new Set(draft.unlockedWorldIds);
  for (let i = 0; i < campaign.worlds.length; i++) {
    if (isWorldUnlocked(campaign, i, draft)) unlocked.add(campaign.worlds[i].worldId);
  }
  draft = { ...draft, unlockedWorldIds: Array.from(unlocked) };
  saveCampaignProgress(draft);
  return draft;
}

export function getCampaignSummary(campaign: CampaignConfig, progress: CampaignProgressState): CampaignSummary {
  let completedWorlds = 0;
  let totalLevels = 0;
  let completedLevels = 0;
  let totalStars = 0;
  let maxStars = 0;
  let totalBestScore = 0;

  for (const w of campaign.worlds) {
    if (isWorldCompleted(w, progress)) completedWorlds += 1;
    for (const lv of w.levels) {
      totalLevels += 1;
      maxStars += 3;
      const lp = progress.levels[lv.levelId];
      if (lp?.completed) {
        completedLevels += 1;
        totalStars += lp.stars;
        totalBestScore += lp.bestScore;
      }
    }
  }

  const pct = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;
  return {
    totalWorlds: campaign.worlds.length,
    completedWorlds,
    totalLevels,
    completedLevels,
    totalStars,
    maxStars,
    totalBestScore,
    pct,
    allDone: totalLevels > 0 && completedLevels === totalLevels,
  };
}

export function findNextPlayableLevel(
  campaign: CampaignConfig,
  progress: CampaignProgressState,
): { world: CampaignWorld; level: CampaignLevel } | null {
  for (let wi = 0; wi < campaign.worlds.length; wi++) {
    const world = campaign.worlds[wi];
    if (!isWorldUnlocked(campaign, wi, progress)) continue;
    for (let li = 0; li < world.levels.length; li++) {
      const level = world.levels[li];
      if (!progress.levels[level.levelId]?.completed && isLevelUnlocked(world, li, progress)) {
        return { world, level };
      }
    }
  }
  const firstWorld = campaign.worlds[0];
  const firstLevel = firstWorld?.levels[0];
  return firstWorld && firstLevel ? { world: firstWorld, level: firstLevel } : null;
}

function buildSortDeckFromMissions(missions: Mission[]): { categories: string[]; items: SortItem[] } {
  const categories = Array.from(new Set(missions.map(m => (m.category || '').trim()).filter(Boolean))).slice(0, 6);
  const items: SortItem[] = [];
  for (const m of missions) {
    const idx = categories.indexOf((m.category || '').trim());
    if (idx < 0) continue;
    items.push({ id: m.id, label: m.title.slice(0, 56), categoryIndex: idx, points: m.points || 100, explanation: m.explanation || '' });
  }
  return { categories, items };
}

export function buildLevelGameRecord(
  parentGame: GameRecord,
  world: CampaignWorld,
  level: CampaignLevel,
  fallbackDifficulty: DifficultyLevel = 'medium',
): GameRecord {
  const allMissions = parentGame.config.missions || [];
  const byId = new Map(allMissions.map(m => [m.id, m]));
  const pickedRaw = level.questionIds
    .map(id => byId.get(id))
    .filter((m): m is Mission => Boolean(m));
  const selected = pickedRaw.length > 0 ? pickedRaw : allMissions.slice(0, Math.min(5, allMissions.length));

  const worldWidth = Math.max(1800, 600 + selected.length * 420);
  const spacedMissions: Mission[] = selected.map((m, idx) => ({
    ...m,
    x: 420 + idx * Math.round((worldWidth - 760) / Math.max(1, selected.length)),
    y: m.y || 520,
  }));

  const cfg: GameConfig = {
    genre: level.genre,
    theme: world.gameTheme,
    worldWidth,
    missions: spacedMissions,
    stars: level.genre === 'platform' ? buildAutoStars(worldWidth, spacedMissions) : [],
    difficulty: level.difficulty || parentGame.config.difficulty || fallbackDifficulty,
    ...(parentGame.config.aturan ? { aturan: parentGame.config.aturan } : {}),
  };

  if (cfg.genre === 'sort-match' && !canSortSlice(spacedMissions)) {
    cfg.genre = 'mystery-escape';
  }

  if (cfg.genre === 'sort-match') {
    const deck = buildSortDeckFromMissions(spacedMissions);
    cfg.sortCategories = deck.categories;
    cfg.sortItems = deck.items;
    cfg.sortMode = level.sortMode || 'classic';
  }

  if (cfg.genre === 'quiz-racing') {
    cfg.raceVehicle = level.raceVehicle || parentGame.config.raceVehicle || 'mobil';
  }

  if (cfg.genre === 'mystery-escape') {
    cfg.escapeLives = level.escapeLives || parentGame.config.escapeLives || 3;
  }

  if (cfg.genre === 'mystery-island-3d') {
    cfg.islandQuality = parentGame.config.islandQuality || 'seimbang';
  }

  return {
    ...parentGame,
    id: `${parentGame.id}__${world.worldId}__${level.levelId}`,
    genre: cfg.genre || level.genre,
    title: `${world.title} — ${level.title}`,
    instructions: level.missionBrief || world.missionGoal || parentGame.instructions,
    theme: world.gameTheme,
    config: cfg,
  };
}

const contohSoal = (id: string, kategori: string, prompt: string, options: string[], correctIndex: number, explanation: string, hint: string): Mission => ({
  id,
  title: prompt.replace(/\s*\.{3}$/, '').slice(0, 40),
  kind: 'mcq',
  category: kategori,
  prompt,
  options,
  correctIndex,
  points: 100,
  explanation,
  hint,
  x: 460,
  y: 520,
});

export const UMUM_STARTER_MISSIONS: Mission[] = [
  contohSoal('u1', 'Matematika', 'Hasil dari 7 x 8 adalah ...', ['54', '56', '58', '64'], 1, '7 x 8 = 56.', 'Ingat tabel perkalian 7.'),
  contohSoal('u2', 'IPA', 'Planet terbesar di tata surya adalah ...', ['Mars', 'Bumi', 'Jupiter', 'Venus'], 2, 'Jupiter adalah planet terbesar di tata surya.', 'Planet gas raksasa.'),
  contohSoal('u3', 'Bahasa', 'Sinonim kata "cerdas" adalah ...', ['Pandai', 'Malas', 'Lambat', 'Takut'], 0, 'Cerdas dan pandai memiliki arti yang sama.', 'Kata dengan makna sama.'),
  contohSoal('u4', 'Sejarah', 'Proklamasi kemerdekaan Indonesia dibacakan pada tanggal ...', ['17 Agustus 1945', '1 Juni 1945', '28 Oktober 1928', '10 November 1945'], 0, 'Proklamasi dibacakan pada 17 Agustus 1945.', 'Hari kemerdekaan.'),
  contohSoal('u5', 'Matematika', 'Keliling persegi dengan sisi 6 cm adalah ...', ['12 cm', '24 cm', '36 cm', '18 cm'], 1, 'Keliling = 4 x sisi = 4 x 6 = 24 cm.', 'Empat sisi sama panjang.'),
  contohSoal('u6', 'IPA', 'Gas yang paling dibutuhkan manusia untuk bernapas adalah ...', ['Nitrogen', 'Karbon dioksida', 'Oksigen', 'Helium'], 2, 'Manusia menghirup oksigen untuk respirasi.', 'Dihasilkan tumbuhan.'),
  contohSoal('u7', 'Bahasa', 'Kalimat yang menggunakan huruf kapital dengan benar adalah ...', ['saya tinggal di jakarta.', 'Saya tinggal di Jakarta.', 'saya Tinggal di jakarta.', 'Saya tinggal di jakarta.'], 1, 'Huruf kapital dipakai di awal kalimat dan nama kota.', 'Awal kalimat dan nama tempat.'),
  contohSoal('u8', 'Sejarah', 'Candi Borobudur adalah peninggalan kerajaan bercorak ...', ['Islam', 'Buddha', 'Kristen', 'Konghucu'], 1, 'Borobudur dibangun pada masa Wangsa Syailendra yang bercorak Buddha.', 'Bangunan stupa.'),
];

export const NETWORK_CAMPAIGN_MISSIONS: Mission[] = [
  { id: 'n1', title: 'Router', kind: 'mcq', category: 'Koneksi & Jaringan', prompt: 'Perangkat yang menghubungkan dua atau lebih jaringan berbeda adalah ...', options: ['Router', 'Monitor', 'Printer', 'Scanner'], correctIndex: 0, points: 100, explanation: 'Router meneruskan paket data antar jaringan yang berbeda alamat IP.', hint: 'Gerbang utama antarjaringan.', x: 460, y: 520 },
  { id: 'n2', title: 'Switch', kind: 'mcq', category: 'Koneksi & Jaringan', prompt: 'Switch bekerja terutama pada lapisan ... model OSI.', options: ['Physical', 'Data Link', 'Presentation', 'Application'], correctIndex: 1, points: 100, explanation: 'Switch menggunakan alamat MAC pada lapisan Data Link (Layer 2).', hint: 'Bekerja dengan MAC address.', x: 760, y: 520 },
  { id: 'n3', title: 'Modem', kind: 'mcq', category: 'Koneksi & Jaringan', prompt: 'Fungsi utama modem pada jaringan rumah atau sekolah adalah ...', options: ['Mencetak dokumen', 'Menghubungkan jaringan lokal ke ISP', 'Memperbesar suara', 'Menyimpan film'], correctIndex: 1, points: 100, explanation: 'Modem memodulasi dan mendemodulasi sinyal dari penyedia layanan internet (ISP).', hint: 'Jembatan ke penyedia internet.', x: 1060, y: 520 },
  { id: 'n4', title: 'Access Point', kind: 'mcq', category: 'Akses & Perangkat Akhir', prompt: 'Perangkat yang memancarkan sinyal Wi-Fi ke laptop dan smartphone adalah ...', options: ['Access Point', 'Crimping Tool', 'PSU', 'Heatsink'], correctIndex: 0, points: 100, explanation: 'Access Point menjadi pemancar jaringan nirkabel untuk perangkat pengguna.', hint: 'Membuat titik sinyal Wi-Fi.', x: 1360, y: 520 },
  { id: 'n5', title: 'Laptop Murid', kind: 'mcq', category: 'Akses & Perangkat Akhir', prompt: 'Contoh perangkat akhir (end device) pada jaringan kelas adalah ...', options: ['Kabel UTP', 'Laptop murid', 'Patch panel', 'Rak server'], correctIndex: 1, points: 100, explanation: 'Laptop murid adalah end device tempat layanan jaringan digunakan.', hint: 'Langsung dipakai pengguna.', x: 1660, y: 520 },
  { id: 'n6', title: 'Kabel Straight', kind: 'mcq', category: 'Media Transmisi', prompt: 'Kabel UTP susunan straight digunakan untuk menghubungkan ...', options: ['Router ke Router', 'Switch ke Komputer', 'Komputer ke Komputer', 'Switch ke Switch lama'], correctIndex: 1, points: 100, explanation: 'Kabel straight dipakai menghubungkan dua perangkat berbeda jenis.', hint: 'Dua perangkat yang berbeda.', x: 460, y: 520 },
  { id: 'n7', title: 'Konektor RJ-45', kind: 'tf', category: 'Media Transmisi', prompt: 'Konektor standar yang digunakan pada ujung kabel UTP LAN adalah RJ-45.', options: ['Benar', 'Salah'], correctIndex: 0, points: 100, explanation: 'Benar. RJ-45 memiliki 8 pin untuk menyambungkan kabel UTP.', hint: 'Terdiri dari 8 pin tembaga.', x: 760, y: 520 },
  { id: 'n8', title: 'Topologi Star', kind: 'mcq', category: 'Topologi', prompt: 'Pada topologi Star, seluruh komputer terhubung ke satu perangkat pusat berupa ...', options: ['Printer', 'Switch atau Hub', 'Keyboard', 'Flashdisk'], correctIndex: 1, points: 100, explanation: 'Topologi Star memusatkan koneksi di Switch atau Hub agar mudah dikelola.', hint: 'Berbentuk bintang dengan satu titik tengah.', x: 1060, y: 520 },
  { id: 'n9', title: 'Fiber Optik', kind: 'mcq', category: 'Media Transmisi', prompt: 'Media transmisi yang menghantarkan data menggunakan pulsa cahaya adalah ...', options: ['Kabel koaksial', 'Fiber optik', 'Kabel telepon tembaga', 'Kabel daya'], correctIndex: 1, points: 100, explanation: 'Fiber optik memakai serat kaca untuk menghantarkan cahaya berkecepatan tinggi.', hint: 'Tidak memakai listrik, melainkan cahaya.', x: 1360, y: 520 },
  { id: 'n10', title: 'LAN Sekolah', kind: 'tf', category: 'Jaringan Lokal', prompt: 'Jaringan komputer dalam satu ruang laboratorium sekolah termasuk kategori LAN.', options: ['Benar', 'Salah'], correctIndex: 0, points: 100, explanation: 'Benar. LAN (Local Area Network) mencakup area kecil seperti ruang lab atau gedung.', hint: 'Local Area Network.', x: 1660, y: 520 },
  { id: 'n11', title: 'Alamat IPv4', kind: 'mcq', category: 'Pengalamatan', prompt: 'Contoh alamat IPv4 privat kelas C yang umum digunakan di sekolah adalah ...', options: ['192.168.1.10', '999.168.1.1', '192.168.1', '256.0.0.1'], correctIndex: 0, points: 100, explanation: 'Setiap oktet IPv4 bernilai 0 sampai 255, dan 192.168.x.x adalah rentang privat.', hint: 'Nilai tiap bagian antara 0 dan 255.', x: 460, y: 520 },
  { id: 'n12', title: 'DHCP', kind: 'mcq', category: 'Layanan Jaringan', prompt: 'Layanan yang membagikan alamat IP otomatis kepada perangkat yang terhubung adalah ...', options: ['DNS', 'DHCP', 'HTTP', 'FTP'], correctIndex: 1, points: 100, explanation: 'DHCP secara otomatis memberi IP, subnet mask, dan gateway kepada klien.', hint: 'Dynamic Host Configuration Protocol.', x: 760, y: 520 },
  { id: 'n13', title: 'DNS', kind: 'mcq', category: 'Layanan Jaringan', prompt: 'Fungsi utama server DNS adalah menerjemahkan ...', options: ['Gambar menjadi suara', 'Nama domain menjadi alamat IP', 'Kabel menjadi Wi-Fi', 'Kata sandi menjadi kode'], correctIndex: 1, points: 100, explanation: 'DNS mengubah nama situs yang mudah diingat menjadi alamat IP tujuan.', hint: 'Seperti buku telepon internet.', x: 1060, y: 520 },
  { id: 'n14', title: 'Ping', kind: 'mcq', category: 'Pengujian', prompt: 'Perintah dasar untuk menguji koneksi ke komputer atau server lain adalah ...', options: ['ping', 'mkdir', 'calc', 'copy'], correctIndex: 0, points: 100, explanation: 'Perintah ping mengirim paket ICMP Echo untuk mengecek konektivitas dan latensi.', hint: 'Mengukur balasan jaringan.', x: 1360, y: 520 },
  { id: 'n15', title: 'Bandwidth', kind: 'tf', category: 'Performa', prompt: 'Bandwidth menunjukkan kapasitas maksimum pengiriman data dalam satu detik.', options: ['Benar', 'Salah'], correctIndex: 0, points: 100, explanation: 'Benar. Bandwidth diukur dalam Mbps atau Gbps.', hint: 'Diukur dalam Mbps.', x: 1660, y: 520 },
  { id: 'n16', title: 'Firewall', kind: 'mcq', category: 'Keamanan', prompt: 'Komponen keamanan yang menyaring lalu lintas data masuk dan keluar jaringan adalah ...', options: ['Firewall', 'Speaker', 'Projector', 'Mouse'], correctIndex: 0, points: 120, explanation: 'Firewall menerapkan aturan izin atau blokir pada paket data jaringan.', hint: 'Seperti dinding pelindung.', x: 460, y: 520 },
  { id: 'n17', title: 'HTTPS', kind: 'tf', category: 'Keamanan', prompt: 'Protokol HTTPS mengenkripsi komunikasi antara peramban dan server web.', options: ['Benar', 'Salah'], correctIndex: 0, points: 120, explanation: 'Benar. Huruf S pada HTTPS berarti Secure menggunakan enkripsi TLS.', hint: 'Ikon gembok di bilah alamat.', x: 760, y: 520 },
  { id: 'n18', title: 'Kata Sandi Kuat', kind: 'mcq', category: 'Keamanan', prompt: 'Praktik terbaik untuk membuat kata sandi Wi-Fi sekolah yang aman adalah ...', options: ['Menggunakan 12345678', 'Kombinasi huruf, angka, dan simbol', 'Menggunakan nama sekolah saja', 'Membiarkan tanpa sandi'], correctIndex: 1, points: 120, explanation: 'Kata sandi panjang dengan variasi karakter jauh lebih sulit ditebak.', hint: 'Campur jenis karakter.', x: 1060, y: 520 },
  { id: 'n19', title: 'Backup Data', kind: 'mcq', category: 'Keandalan', prompt: 'Tujuan utama melakukan backup rutin pada server sekolah adalah ...', options: ['Memperlambat komputer', 'Menyelamatkan data saat terjadi kerusakan', 'Menghapus akun murid', 'Mengubah warna layar'], correctIndex: 1, points: 120, explanation: 'Salinan cadangan memungkinkan pemulihan cepat jika server bermasalah.', hint: 'Sedia cadangan data.', x: 1360, y: 520 },
  { id: 'n20', title: 'UPS Server', kind: 'mcq', category: 'Keandalan', prompt: 'Perangkat yang memberi daya cadangan sementara ke server saat listrik padam adalah ...', options: ['UPS', 'Scanner', 'Flashdisk', 'Keyboard'], correctIndex: 0, points: 150, explanation: 'UPS mencegah server mati mendadak sehingga data tetap aman.', hint: 'Baterai cadangan ruang server.', x: 1660, y: 520 },
];

export function createStarterCampaignGame(): GameRecord {
  const now = new Date().toISOString();
  const worlds: CampaignWorld[] = [
    {
      worldId: 'w1',
      order: 1,
      title: 'Kamp Pelatihan',
      description: 'Kenali perangkat penghubung dan perangkat akhir di jaringan komputer.',
      themeId: 'kamp-pelatihan',
      gameTheme: 'hutan',
      accent: WORLD_THEMES['kamp-pelatihan'].accent,
      missionGoal: 'Kelompokkan 5 perangkat jaringan dengan benar',
      unlockRule: { type: 'start' },
      reward: { badgeTitle: 'Lencana Rekrut', bonusStars: 3, icon: 'shield' },
      levels: [
        {
          levelId: 'w1-l1',
          title: 'Kenali Perangkat',
          missionBrief: 'Sortir kartu perangkat ke kelompok Koneksi & Jaringan atau Akses & Perangkat Akhir.',
          genre: 'sort-match',
          questionIds: ['n1', 'n2', 'n3', 'n4', 'n5'],
          difficulty: 'easy',
          rewardStars: 3,
          sortMode: 'classic',
        },
      ],
    },
    {
      worldId: 'w2',
      order: 2,
      title: 'Kota Koneksi',
      description: 'Bangun pemahaman tentang kabel, konektor, topologi, dan jaringan lokal.',
      themeId: 'kota-digital',
      gameTheme: 'sekolah',
      accent: WORLD_THEMES['kota-digital'].accent,
      missionGoal: 'Selesaikan 5 pos misi jaringan di Kota Koneksi',
      unlockRule: { type: 'complete-prev' },
      reward: { badgeTitle: 'Lencana Navigator', bonusStars: 3, icon: 'compass' },
      levels: [
        {
          levelId: 'w2-l1',
          title: 'Jembatan Koneksi',
          missionBrief: 'Jelajahi distrik kota digital, kumpulkan bintang, dan jawab 5 pos misi.',
          genre: 'platform',
          questionIds: ['n6', 'n7', 'n8', 'n9', 'n10'],
          difficulty: 'medium',
          rewardStars: 3,
        },
      ],
    },
    {
      worldId: 'w3',
      order: 3,
      title: 'Jalur Data',
      description: 'Kirim paket data menembus lintasan IP, DNS, DHCP, dan bandwidth.',
      themeId: 'jalur-data',
      gameTheme: 'bengkel',
      accent: WORLD_THEMES['jalur-data'].accent,
      missionGoal: 'Tuntaskan 5 checkpoint balapan data dengan turbo',
      unlockRule: { type: 'complete-prev' },
      reward: { badgeTitle: 'Lencana Pembalap', bonusStars: 3, icon: 'bolt' },
      levels: [
        {
          levelId: 'w3-l1',
          title: 'Sirkuit Paket Data',
          missionBrief: 'Hindari rintangan dan jawab 5 checkpoint agar mendapat turbo boost.',
          genre: 'quiz-racing',
          questionIds: ['n11', 'n12', 'n13', 'n14', 'n15'],
          difficulty: 'medium',
          rewardStars: 3,
          raceVehicle: 'mobil',
        },
      ],
    },
    {
      worldId: 'w4',
      order: 4,
      title: 'Menara Server',
      description: 'Amankan pusat data dari gangguan dengan memecahkan ruang rahasia.',
      themeId: 'menara-server',
      gameTheme: 'laboratorium',
      accent: WORLD_THEMES['menara-server'].accent,
      missionGoal: 'Buka seluruh ruang keamanan menara server',
      unlockRule: { type: 'complete-prev' },
      reward: { badgeTitle: 'Lencana Penjaga', bonusStars: 3, icon: 'key' },
      levels: [
        {
          levelId: 'w4-l1',
          title: 'Brankas Keamanan',
          missionBrief: 'Temukan petunjuk di setiap ruangan dan buka kunci pintu keluar menara.',
          genre: 'mystery-escape',
          questionIds: ['n16', 'n17', 'n18', 'n19', 'n20'],
          difficulty: 'medium',
          rewardStars: 3,
          escapeLives: 3,
        },
      ],
    },
    {
      worldId: 'w5',
      order: 5,
      title: 'Misi Terakhir',
      description: 'Tantangan gabungan dari seluruh materi jaringan yang sudah kamu kuasai.',
      themeId: 'kerajaan-kuno',
      gameTheme: 'nusantara',
      accent: WORLD_THEMES['kerajaan-kuno'].accent,
      missionGoal: 'Selesaikan ujian puncak untuk menamatkan kampanye',
      unlockRule: { type: 'complete-prev' },
      reward: { badgeTitle: 'Master Jaringan', bonusStars: 5, icon: 'crown' },
      levels: [
        {
          levelId: 'w5-final',
          title: 'Network Master',
          missionBrief: 'Jawab 6 soal gabungan untuk meraih mahkota Master Jaringan.',
          genre: 'quiz-racing',
          questionIds: ['n1', 'n6', 'n11', 'n13', 'n16', 'n20'],
          difficulty: 'hard',
          rewardStars: 5,
          raceVehicle: 'roket',
          isFinalMission: true,
        },
      ],
    },
  ];

  return {
    id: 'demo-campaign-jaringan',
    templateId: 'tpl-sort-jaringan',
    genre: 'platform',
    title: 'Misi Jaringan Digital',
    subject: 'Informatika / TKJ',
    className: 'X-TKJ',
    instructions: 'Jelajahi 4 dunia dan Misi Terakhir untuk menguasai dasar jaringan komputer lewat Sort & Match, Adventure Quest, Quiz Racing, dan Mystery Escape.',
    theme: 'hutan',
    durationMin: 40,
    status: 'published',
    config: {
      genre: 'platform',
      theme: 'hutan',
      worldWidth: 2400,
      missions: structuredClone(NETWORK_CAMPAIGN_MISSIONS),
      stars: [],
      campaign: {
        campaignId: 'cmp-jaringan-digital',
        version: 1,
        mode: 'custom',
        allowQuestionReuse: true,
        includeFinalMission: true,
        worlds,
      },
    },
    createdAt: now,
    updatedAt: now,
  };
}
