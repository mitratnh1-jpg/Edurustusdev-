export type GameGenre = 'platform' | 'sort-match' | 'mystery-escape' | 'quiz-racing' | 'mystery-island-3d';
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

export interface Mission {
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
}

export type AppMode = 'checking' | 'api' | 'local';

export interface StarItem {
  id: string;
  x: number;
  y: number;
  value: number;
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
  joinedAt: string;
  lastSeenAt: string;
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
  storage: string;
  linksLabel: string;
  reportLabel: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface CapacityAddon {
  capacity: number;
  totalMonthly: number;
  addonMonthly: number;
  note: string;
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
}

export interface StudioStore {
  games: GameRecord[];
  rooms: RoomRecord[];
  results: GameResult[];
  usage: UsageState;
  muted: boolean;
}
