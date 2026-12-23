import type { AturanGuru } from './aturanGuru';

export type GameGenre = 'platform' | 'sort-match' | 'mystery-escape' | 'quiz-racing' | 'mystery-island-3d' | 'kart-racing';
export type SortMode = 'classic' | 'timed' | 'challenge';
export type RaceVehicle = 'mobil' | 'motor' | 'roket' | 'sepeda';
export type GameTheme = 'hutan' | 'sekolah' | 'bengkel' | 'laboratorium' | 'nusantara';
export type AvatarId = 'penjelajah' | 'cendekia' | 'ilmuwan' | 'teknisi' | 'pemandu';
export type GameTier = 'free' | 'terbatas' | 'pro' | 'solo' | 'class';
export type MissionKind = 'mcq' | 'tf';
export type RoomStatus = 'waiting' | 'running' | 'finished' | 'closed';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface GenreMeta {
  id: GameGenre;
  name: string;
  shortName: string;
  description: string;
  subjects: string;
  controlsHint: string;
  accent: string;
  is3d?: boolean;
}

export interface SortItem {
  id: string;
  label: string;
  categoryIndex?: number;
  points: number;
  explanation?: string;
}

export interface SoalBantu {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface RemedialIsi {
  prasyarat?: SoalBantu;
  penjelasan?: string;
  penguatan?: SoalBantu;
}

export interface Mission extends RemedialIsi {
  id: string;
  title: string;
  kind: MissionKind;
  prompt: string;
  options: string[];
  correctIndex?: number;
  points: number;
  explanation?: string;
  hint?: string;
  category?: string;
  x: number;
  y: number;
}

export interface AnswerFeedback {
  missionId: string;
  correct: boolean;
  correctIndex: number;
  explanation: string;
  pointsEarned: number;
  serverScore?: number;
  remedial?: RemedialIsi;
}

export interface TeacherQuota {
  tier: GameTier;
  limits: {
    games: number;
    templates: number;
    monthly_sessions: number;
    multiplayer: boolean;
    max_players: number;
    active_rooms: number;
    room_minutes: number;
    genres?: string[];
    links?: number;
    link_sessions?: number;
  };
  usage: {
    month: string;
    solo_sessions: number;
    class_sessions: number;
    rooms_created: number;
  };
  activeGames: number;
  classQuota: ClassQuota | null;
}

export type AppMode = 'checking' | 'api' | 'local';

export interface StarItem {
  id: string;
  x: number;
  y: number;
  value: number;
}

export type WorldThemeId =
  | 'kamp-pelatihan'
  | 'kota-digital'
  | 'laboratorium-sains'
  | 'jalur-data'
  | 'menara-server'
  | 'pulau-tropis'
  | 'kerajaan-kuno'
  | 'luar-angkasa';

export interface UnlockRule {
  type: 'start' | 'complete-prev' | 'score-pct' | 'open';
  minPct?: number;
}

export interface CampaignReward {
  badgeTitle: string;
  bonusStars: number;
  icon: 'shield' | 'compass' | 'bolt' | 'key' | 'crown' | 'flag' | 'flask' | 'rocket';
}

export interface CampaignLevel {
  levelId: string;
  title: string;
  missionBrief: string;
  genre: GameGenre;
  questionIds: string[];
  difficulty?: DifficultyLevel;
  rewardStars?: number;
  sortMode?: SortMode;
  raceVehicle?: RaceVehicle;
  escapeLives?: number;
  isFinalMission?: boolean;
}

export interface CampaignWorld {
  worldId: string;
  order: number;
  title: string;
  description: string;
  themeId: WorldThemeId;
  gameTheme: GameTheme;
  accent: string;
  missionGoal: string;
  unlockRule: UnlockRule;
  reward: CampaignReward;
  levels: CampaignLevel[];
}

export interface CampaignConfig {
  campaignId: string;
  version: number;
  mode: 'auto' | 'custom';
  pack?: string;
  allowQuestionReuse?: boolean;
  includeFinalMission?: boolean;
  worlds: CampaignWorld[];
}

export interface GameConfig {
  genre?: GameGenre;
  theme: GameTheme;
  worldWidth: number;
  missions: Mission[];
  stars: StarItem[];
  sortMode?: SortMode;
  sortCategories?: string[];
  sortItems?: SortItem[];
  escapeLives?: number;
  raceVehicle?: RaceVehicle;
  islandQuality?: 'ringan' | 'seimbang';
  difficulty?: DifficultyLevel;
  campaign?: CampaignConfig;
  aturan?: Partial<AturanGuru>;
  nusantara?: boolean;
}

export interface GameTemplate {
  id: string;
  name: string;
  genre: GameGenre;
  description: string;
  theme: GameTheme;
  tier: 'free' | 'solo';
  accent: string;
  config: GameConfig;
}

export interface GameRecord {
  id: string;
  templateId: string;
  genre?: GameGenre;
  title: string;
  subject: string;
  className: string;
  instructions: string;
  theme: GameTheme;
  durationMin: number;
  status: 'draft' | 'published';
  config: GameConfig;
  createdAt: string;
  updatedAt: string;
}

export interface Participant {
  id: string;
  nickname: string;
  avatar: AvatarId;
  status: 'active' | 'finished' | 'kicked';
  score: number;
  missionsDone: number;
  missionsTotal: number;
  correctCount: number;
  wrongCount: number;
  starsCollected: number;
  knowledgeXp?: number;
  skillXp?: number;
  totalXp?: number;
  level?: number;
  joinedAt: string;
  lastSeenAt: string;
}

export interface QuestionTelemetryEntry {
  missionId: string;
  title?: string;
  prompt?: string;
  category?: string;
  firstCorrect: boolean | null;
  solvedFinal: boolean;
  attempts: number;
  wrongAttempts: number;
  recovered: boolean;
  mastered: boolean;
  hintsUsed: number;
}

export interface QuestionBlindSpotStat {
  missionId: string;
  title: string;
  prompt: string;
  category: string;
  attemptsCount: number;
  firstAttemptCorrectCount: number;
  firstAttemptWrongCount: number;
  wrongAttemptsTotal: number;
  recoveredCount: number;
  masteredCount: number;
  solvedFinalCount: number;
  hintsUsedTotal: number;
  firstAttemptAccuracy: number;
  recoveryRate: number;
  finalAccuracy: number;
  difficultyTag: 'kritis' | 'perlu-perhatian' | 'dikuasai';
}

export interface ClassAnalyticsSummary {
  sessionsAnalyzed: number;
  questionsTracked: number;
  avgFirstAttemptAccuracy: number;
  avgRecoveryRate: number;
  avgFinalAccuracy: number;
  hardestCount: number;
  totalHintsUsed: number;
}

export interface RoomAnalyticsPayload {
  summary: ClassAnalyticsSummary;
  blindSpots: QuestionBlindSpotStat[];
}

export interface RoomRecord {
  id: string;
  code: string;
  gameId: string;
  title: string;
  status: RoomStatus;
  maxPlayers: number;
  durationMin: number;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  expiresAt: string;
  configSnapshot: GameConfig;
  participants: Participant[];
  xpLeaderboard?: Participant[];
  analytics?: RoomAnalyticsPayload;
}

export interface GameResult {
  id: string;
  gameId: string;
  gameTitle: string;
  genre?: GameGenre;
  roomCode: string | null;
  mode: 'solo' | 'class';
  playerName: string;
  score: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  missionsDone: number;
  missionsTotal: number;
  starsCollected: number;
  durationSec: number;
  completedAt: string;
  difficulty?: DifficultyLevel;
  knowledgeXp?: number;
  skillXp?: number;
  masteredCount?: number;
  recoveryCount?: number;
  firstAttemptAccuracy?: number;
  finalAccuracy?: number;
  totalAttempts?: number;
  hintsUsed?: number;
  questionStats?: QuestionTelemetryEntry[];
}

export interface UsageState {
  month: string;
  soloSessions: number;
  classSessions: number;
  roomsCreated: number;
}

export interface TierMeta {
  id: GameTier;
  group: 'free' | 'pro' | 'game';
  name: string;
  tagline: string;
  priceLabel: string;
  access: string;
  genresLabel: string;
  gamesLimit: number;
  monthlySessions: number;
  maxPlayers: number;
  activeRooms: number;
  roomMinutes: number;
  multiplayer: boolean;
  classSessionsMonth?: number;
  storage: string;
  linksLabel: string;
  reportLabel: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface ClassQuota {
  limit: number;
  used: number;
  monthlyLeft: number;
  creditsLeft: number;
  remaining: number;
  creditExpiresAt: string | null;
}

export interface EngineSnapshot {
  score: number;
  stars: number;
  starsTotal: number;
  missionsDone: number;
  missionsTotal: number;
  missionsSolved?: number;
  missionsAttempted?: number;
  cluesCollected?: number;
  playerProgress?: number;
  portalOpen?: boolean;
  correctCount: number;
  wrongCount: number;
  elapsedSec: number;
  nearbyMissionId: string | null;
  status: 'playing' | 'mission' | 'finished';
  racePlace?: number;
}

export interface StudioStore {
  games: GameRecord[];
  rooms: RoomRecord[];
  results: GameResult[];
  usage: UsageState;
  muted: boolean;
}
