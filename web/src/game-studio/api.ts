import type {
  AnswerFeedback,
  AvatarId,
  GameConfig,
  GameRecord,
  GameResult,
  GameTheme,
  Participant,
  RoomRecord,
  TeacherQuota,
} from './types';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const STUDENT_SESSION_KEY = 'rutusdev.game-studio.student.v1';

export interface StoredStudentSession {
  code: string;
  token: string;
  participantId: string;
  nickname: string;
  avatar: AvatarId;
}

export function saveStudentSession(sess: StoredStudentSession | null): void {
  try {
    if (!sess) sessionStorage.removeItem(STUDENT_SESSION_KEY);
    else sessionStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(sess));
  } catch {
    return;
  }
}

export function readStudentSession(code?: string): StoredStudentSession | null {
  try {
    const raw = sessionStorage.getItem(STUDENT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredStudentSession;
    if (!parsed?.token || !parsed?.code) return null;
    if (code && parsed.code.toUpperCase() !== code.toUpperCase()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readTeacherToken(): string {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || '';
      if (/^sb-[a-z0-9]+-auth-token$/i.test(key)) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const token = parsed?.access_token || parsed?.currentSession?.access_token || '';
        if (typeof token === 'string' && token.length > 20) return token;
      }
    }
  } catch {
    return '';
  }
  return '';
}

async function reqJson<T>(
  path: string,
  init: RequestInit = {},
  bearer?: string,
): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...((init.headers as Record<string, string>) || {}),
  };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const res = await fetch(`/api/game/${path}`, { ...init, headers });
  let data: Record<string, unknown> | null = null;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const code = String(data?.error || 'error');
    const detail = String(data?.detail || `Permintaan gagal (${res.status}).`);
    throw new ApiError(res.status, code, detail);
  }
  return data as T;
}

export async function probeGameApi(): Promise<boolean> {
  try {
    const res = await fetch('/api/game/templates', { method: 'GET' });
    if (!res.ok) return false;
    const ct = res.headers.get('Content-Type') || '';
    if (!ct.includes('application/json')) return false;
    const data = await res.json();
    return Boolean(data && Array.isArray(data.templates));
  } catch {
    return false;
  }
}

export async function fetchTeacherQuota(): Promise<TeacherQuota> {
  const token = readTeacherToken();
  const data = await reqJson<{
    tier: TeacherQuota['tier'];
    limits: TeacherQuota['limits'];
    usage: TeacherQuota['usage'];
    active_games: number;
  }>('me', { method: 'GET' }, token);
  return {
    tier: data.tier,
    limits: data.limits,
    usage: data.usage,
    activeGames: Number(data.active_games || 0),
  };
}

interface RawGameRow {
  id: string;
  template_id: string;
  title: string;
  subject: string;
  class_name: string;
  instructions: string;
  theme: GameTheme;
  duration_min: number;
  config_json: string;
  status: 'draft' | 'published';
  created_at: string;
  updated_at: string;
}

export async function fetchGamesApi(): Promise<GameRecord[]> {
  const token = readTeacherToken();
  const data = await reqJson<{ games: RawGameRow[] }>('games', { method: 'GET' }, token);
  return (data.games || []).map(row => {
    const cfg = JSON.parse(row.config_json) as GameConfig;
    return {
      id: row.id,
      templateId: row.template_id,
      genre: cfg.genre || 'platform',
      title: row.title,
      subject: row.subject || 'Umum',
      className: row.class_name || '',
      instructions: row.instructions || '',
      theme: row.theme,
      durationMin: Number(row.duration_min || 15),
      status: row.status === 'draft' ? 'draft' : 'published',
      config: cfg,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });
}

export async function createGameApi(game: GameRecord): Promise<string> {
  const token = readTeacherToken();
  const data = await reqJson<{ id: string }>(
    'games',
    {
      method: 'POST',
      body: JSON.stringify({
        template_id: game.templateId,
        title: game.title,
        subject: game.subject,
        class_name: game.className,
        instructions: game.instructions,
        duration_min: game.durationMin,
        status: game.status,
        config: game.config,
      }),
    },
    token,
  );
  return data.id;
}

export async function updateGameApi(game: GameRecord): Promise<void> {
  const token = readTeacherToken();
  await reqJson<{ ok: boolean }>(
    `games/${encodeURIComponent(game.id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        title: game.title,
        subject: game.subject,
        class_name: game.className,
        instructions: game.instructions,
        duration_min: game.durationMin,
        status: game.status,
        config: game.config,
      }),
    },
    token,
  );
}

export async function deleteGameApi(gameId: string): Promise<void> {
  const token = readTeacherToken();
  await reqJson<{ ok: boolean }>(`games/${encodeURIComponent(gameId)}`, { method: 'DELETE' }, token);
}

export async function startSoloApi(gameId: string, playerName: string): Promise<{ sessionId: string; config: GameConfig }> {
  const token = readTeacherToken();
  return reqJson<{ sessionId: string; config: GameConfig }>(
    'solo/start',
    { method: 'POST', body: JSON.stringify({ gameId, playerName }) },
    token,
  );
}

interface ProgressResponse {
  ok?: boolean;
  already?: boolean;
  score: number;
  correct_count: number;
  wrong_count: number;
  missions_done: number;
  missions_total: number;
  stars_collected?: number;
  feedback?: AnswerFeedback | null;
}

export type ProgressPayload =
  | { type: 'answer'; missionId: string; answerIndex: number }
  | { type: 'sort'; itemId: string; categoryIndex: number }
  | { type: 'star'; starsCount: number }
  | { type: 'finish' };

export async function sendSoloProgressApi(
  sessionId: string,
  payload: ProgressPayload,
): Promise<ProgressResponse> {
  const token = readTeacherToken();
  return reqJson<ProgressResponse>(
    `solo/${encodeURIComponent(sessionId)}/progress`,
    { method: 'POST', body: JSON.stringify(payload) },
    token,
  );
}

export async function fetchResultsApi(): Promise<GameResult[]> {
  const token = readTeacherToken();
  const data = await reqJson<{
    results: {
      id: string;
      game_id: string;
      room_id: string | null;
      mode: 'solo' | 'class';
      player_name: string;
      score: number;
      max_score: number;
      correct_count: number;
      wrong_count: number;
      missions_done: number;
      missions_total: number;
      duration_sec: number;
      completed_at: string;
    }[];
  }>('results', { method: 'GET' }, token);
  return (data.results || []).map(r => ({
    id: r.id,
    gameId: r.game_id,
    gameTitle: r.game_id,
    roomCode: r.room_id ? 'KELAS' : null,
    mode: r.mode,
    playerName: r.player_name,
    score: Number(r.score),
    maxScore: Number(r.max_score),
    correctCount: Number(r.correct_count),
    wrongCount: Number(r.wrong_count),
    missionsDone: Number(r.missions_done),
    missionsTotal: Number(r.missions_total),
    starsCollected: 0,
    durationSec: Number(r.duration_sec),
    completedAt: r.completed_at,
  }));
}

export async function createRoomApi(gameId: string, durationMin: number): Promise<RoomRecord> {
  const token = readTeacherToken();
  const d = await reqJson<{
    id: string;
    code: string;
    title: string;
    max_players: number;
    duration_min: number;
    expires_at: string;
  }>('rooms', { method: 'POST', body: JSON.stringify({ gameId, duration_min: durationMin }) }, token);
  return {
    id: d.id,
    code: d.code,
    gameId,
    title: d.title,
    status: 'waiting',
    maxPlayers: d.max_players,
    durationMin: d.duration_min,
    createdAt: new Date().toISOString(),
    startedAt: null,
    endedAt: null,
    expiresAt: d.expires_at,
    configSnapshot: { theme: 'hutan', worldWidth: 2200, missions: [], stars: [] },
    participants: [],
  };
}

export async function fetchRoomsApi(): Promise<{
  id: string;
  game_id: string;
  code_hint: string;
  title: string;
  status: RoomRecord['status'];
  max_players: number;
  duration_min: number;
  created_at: string;
  expires_at: string;
}[]> {
  const token = readTeacherToken();
  const data = await reqJson<{ rooms: {
    id: string;
    game_id: string;
    code_hint: string;
    title: string;
    status: RoomRecord['status'];
    max_players: number;
    duration_min: number;
    created_at: string;
    expires_at: string;
  }[] }>('rooms', { method: 'GET' }, token);
  return data.rooms || [];
}

export async function fetchRoomPublicApi(code: string): Promise<{
  code: string;
  title: string;
  status: RoomRecord['status'];
  players: number;
  active_players: number;
  max_players: number;
  duration_min: number;
  expires_at: string;
}> {
  return reqJson(`rooms/${encodeURIComponent(code.toUpperCase())}`, { method: 'GET' });
}

export async function fetchRoomSnapshotApi(code: string): Promise<{
  code: string;
  title: string;
  status: RoomRecord['status'];
  max_players: number;
  player_count: number;
  active_players: number;
  progress_pct: number;
  leaderboard: Participant[];
}> {
  const d = await reqJson<{
    code: string;
    title: string;
    status: RoomRecord['status'];
    max_players: number;
    player_count: number;
    active_players: number;
    progress_pct: number;
    leaderboard: {
      id: string;
      nickname: string;
      avatar: AvatarId;
      status: Participant['status'];
      score: number;
      missions_done: number;
      missions_total: number;
      correct_count: number;
      wrong_count: number;
      last_seen_at?: string;
    }[];
  }>(`rooms/${encodeURIComponent(code.toUpperCase())}/snapshot`, { method: 'GET' });
  return {
    ...d,
    leaderboard: (d.leaderboard || []).map(p => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      status: p.status,
      score: Number(p.score),
      missionsDone: Number(p.missions_done),
      missionsTotal: Number(p.missions_total),
      correctCount: Number(p.correct_count),
      wrongCount: Number(p.wrong_count),
      starsCollected: 0,
      joinedAt: '',
      lastSeenAt: p.last_seen_at || '',
    })),
  };
}

export async function startRoomApi(code: string): Promise<void> {
  const token = readTeacherToken();
  await reqJson(`rooms/${encodeURIComponent(code.toUpperCase())}/start`, { method: 'POST' }, token);
}

export async function finishRoomApi(code: string): Promise<void> {
  const token = readTeacherToken();
  await reqJson(`rooms/${encodeURIComponent(code.toUpperCase())}/finish`, { method: 'POST' }, token);
}

export async function kickParticipantApi(code: string, participantId: string): Promise<void> {
  const token = readTeacherToken();
  await reqJson(
    `rooms/${encodeURIComponent(code.toUpperCase())}/kick`,
    { method: 'POST', body: JSON.stringify({ participantId }) },
    token,
  );
}

export async function joinRoomApi(
  code: string,
  nickname: string,
  avatar: AvatarId,
  resumeToken?: string,
): Promise<{
  resumed: boolean;
  token: string;
  participantId: string;
  sessionId: string;
  room: { code: string; title: string; status: RoomRecord['status']; duration_min: number; expires_at: string };
  progress: { score: number; correct_count: number; wrong_count: number; stars_collected: number; answered_ids: string[] };
  config: GameConfig;
}> {
  return reqJson(`rooms/${encodeURIComponent(code.toUpperCase())}/join`, {
    method: 'POST',
    body: JSON.stringify({ nickname, avatar, ...(resumeToken ? { resumeToken } : {}) }),
  });
}

export async function heartbeatRoomApi(
  code: string,
  studentToken: string,
): Promise<{ ok: boolean; status: RoomRecord['status']; participant_status: Participant['status'] }> {
  return reqJson(
    `rooms/${encodeURIComponent(code.toUpperCase())}/heartbeat`,
    { method: 'POST' },
    studentToken,
  );
}

export async function sendRoomProgressApi(
  code: string,
  studentToken: string,
  payload: ProgressPayload,
): Promise<ProgressResponse> {
  return reqJson<ProgressResponse>(
    `rooms/${encodeURIComponent(code.toUpperCase())}/progress`,
    { method: 'POST', body: JSON.stringify(payload) },
    studentToken,
  );
}

export async function fetchCatalogApi(): Promise<{ genres: { id: string; name: string; enabled: boolean }[] }> {
  return reqJson('catalog', { method: 'GET' });
}
