import type { AvatarId, GameRecord, GameResult, Participant, RoomRecord, StudioStore } from './types';
import { computeLevelInfo, getMasteryState } from './masteryEngine';
import { createStarterGames } from './templates';

const STORE_KEY = 'rutusdev.game-studio.v1';
const CHANNEL_NAME = 'rutusdev-game-studio';
const CODE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function makeId(prefix = 'g'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function generateRoomCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += CODE_ALPHA[b % CODE_ALPHA.length];
  return out;
}

export function sanitizeText(value: string, maxLen: number): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

const modeRuang = () => typeof window !== 'undefined' && Boolean((window as Window & { EDU_RUANG?: boolean }).EDU_RUANG);
const gameContoh = (g: GameRecord) => typeof g?.id === 'string' && g.id.startsWith('demo-');

function emptyStore(): StudioStore {
  return {
    games: modeRuang() ? [] : createStarterGames(),
    rooms: [],
    results: [],
    usage: { month: currentMonth(), soloSessions: 0, classSessions: 0, roomsCreated: 0 },
    muted: false,
  };
}

export function loadStore(): StudioStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const seed = emptyStore();
      saveStore(seed, false);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<StudioStore>;
    const monthNow = currentMonth();
    const usage = parsed.usage && parsed.usage.month === monthNow
      ? parsed.usage
      : { month: monthNow, soloSessions: 0, classSessions: 0, roomsCreated: 0 };
    return {
      games: modeRuang()
        ? (Array.isArray(parsed.games) ? parsed.games.filter(g => !gameContoh(g)) : [])
        : Array.isArray(parsed.games) && parsed.games.length ? parsed.games : createStarterGames(),
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
      results: Array.isArray(parsed.results) ? parsed.results : [],
      usage,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return emptyStore();
  }
}

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

function contohTersimpan(): GameRecord[] {
  try {
    const lama = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') as Partial<StudioStore>;
    return Array.isArray(lama.games) ? lama.games.filter(gameContoh) : [];
  } catch {
    return [];
  }
}

export function saveStore(store: StudioStore, broadcast = true): void {
  try {
    const simpan = modeRuang() ? { ...store, games: [...store.games.filter(g => !gameContoh(g)), ...contohTersimpan()] } : store;
    localStorage.setItem(STORE_KEY, JSON.stringify(simpan));
  } catch {
    return;
  }
  if (broadcast) {
    try {
      getChannel()?.postMessage({ type: 'sync', at: Date.now() });
    } catch {
      return;
    }
  }
}

export function subscribeStore(onChange: () => void): () => void {
  const ch = getChannel();
  const onMsg = () => onChange();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORE_KEY) onChange();
  };
  ch?.addEventListener('message', onMsg);
  window.addEventListener('storage', onStorage);
  return () => {
    ch?.removeEventListener('message', onMsg);
    window.removeEventListener('storage', onStorage);
  };
}

export function maxScoreOfGame(config: GameRecord['config']): number {
  if (config.genre === 'sort-match' && Array.isArray(config.sortItems) && config.sortItems.length > 0) {
    return config.sortItems.reduce((sum, x) => sum + (x.points || 100), 0);
  }
  const m = config.missions.reduce((sum, x) => sum + x.points, 0);
  const s = config.stars.reduce((sum, x) => sum + x.value, 0);
  return m + s + (config.genre === 'kart-racing' ? 60 : 0);
}

export function upsertGame(store: StudioStore, game: GameRecord): StudioStore {
  const idx = store.games.findIndex(g => g.id === game.id);
  const games = idx >= 0
    ? store.games.map(g => (g.id === game.id ? game : g))
    : [game, ...store.games];
  const next = { ...store, games };
  saveStore(next);
  return next;
}

export function removeGame(store: StudioStore, gameId: string): StudioStore {
  const next = { ...store, games: store.games.filter(g => g.id !== gameId) };
  saveStore(next);
  return next;
}

export function createRoom(store: StudioStore, game: GameRecord, durationMin: number, maxPlayers: number): { store: StudioStore; room: RoomRecord } {
  const now = Date.now();
  const dur = Math.max(10, Math.min(90, Math.round(durationMin) || 60));
  const room: RoomRecord = {
    id: makeId('rm'),
    code: generateRoomCode(),
    gameId: game.id,
    title: game.title,
    status: 'waiting',
    maxPlayers,
    durationMin: dur,
    createdAt: new Date(now).toISOString(),
    startedAt: null,
    endedAt: null,
    expiresAt: new Date(now + dur * 60_000).toISOString(),
    configSnapshot: structuredClone(game.config),
    participants: [],
  };
  const next: StudioStore = {
    ...store,
    rooms: [room, ...store.rooms].slice(0, 20),
    usage: { ...store.usage, roomsCreated: store.usage.roomsCreated + 1 },
  };
  saveStore(next);
  return { store: next, room };
}

export function setRoomStatus(store: StudioStore, code: string, status: RoomRecord['status']): StudioStore {
  const now = new Date().toISOString();
  const next: StudioStore = {
    ...store,
    rooms: store.rooms.map(r => {
      if (r.code !== code) return r;
      return {
        ...r,
        status,
        startedAt: status === 'running' && !r.startedAt ? now : r.startedAt,
        endedAt: status === 'closed' || status === 'finished' ? now : r.endedAt,
      };
    }),
  };
  saveStore(next);
  return next;
}

export function joinLocalRoom(
  code: string,
  nicknameRaw: string,
  avatar: AvatarId,
): { ok: true; room: RoomRecord; participant: Participant } | { ok: false; error: string } {
  const cleanCode = code.trim().toUpperCase();
  const nickname = sanitizeText(nicknameRaw, 32).replace(/[<>"'`]/g, '');
  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(cleanCode)) return { ok: false, error: 'Kode ruang terdiri dari 8 huruf/angka.' };
  if (nickname.length < 2) return { ok: false, error: 'Nama panggilan minimal 2 karakter.' };
  const store = loadStore();
  const room = store.rooms.find(r => r.code === cleanCode);
  if (!room) return { ok: false, error: 'Kode ruang tidak ditemukan di peramban ini.' };
  if (room.status === 'closed' || room.status === 'finished' || Date.parse(room.expiresAt) < Date.now()) {
    return { ok: false, error: 'Ruang sudah ditutup atau masa berlakunya habis.' };
  }
  const activeCount = room.participants.filter(p => p.status !== 'kicked').length;
  if (activeCount >= room.maxPlayers) {
    return { ok: false, error: `Kapasitas ruang penuh (${room.maxPlayers} murid).` };
  }
  const now = new Date().toISOString();
  const mastery = getMasteryState();
  const totalXp = mastery.knowledgeXp + mastery.skillXp;
  const lvl = computeLevelInfo(totalXp).level;
  const participant: Participant = {
    id: makeId('p'),
    nickname,
    avatar,
    status: 'active',
    score: 0,
    missionsDone: 0,
    missionsTotal: room.configSnapshot.genre === 'sort-match' && room.configSnapshot.sortItems?.length
      ? room.configSnapshot.sortItems.length
      : room.configSnapshot.missions.length,
    correctCount: 0,
    wrongCount: 0,
    starsCollected: 0,
    knowledgeXp: mastery.knowledgeXp,
    skillXp: mastery.skillXp,
    totalXp,
    level: lvl,
    joinedAt: now,
    lastSeenAt: now,
  };
  const updatedRoom: RoomRecord = { ...room, participants: [...room.participants, participant] };
  const next: StudioStore = {
    ...store,
    rooms: store.rooms.map(r => (r.code === cleanCode ? updatedRoom : r)),
    usage: { ...store.usage, classSessions: store.usage.classSessions + 1 },
  };
  saveStore(next);
  return { ok: true, room: updatedRoom, participant };
}

export function updateParticipantProgress(
  code: string,
  participantId: string,
  patch: Pick<Participant, 'score' | 'missionsDone' | 'correctCount' | 'wrongCount' | 'starsCollected'> & {
    finished?: boolean;
    knowledgeXp?: number;
    skillXp?: number;
    totalXp?: number;
    level?: number;
  },
): void {
  const store = loadStore();
  const now = new Date().toISOString();
  const mastery = getMasteryState();
  const nextKnowledge = typeof patch.knowledgeXp === 'number' ? patch.knowledgeXp : mastery.knowledgeXp;
  const nextSkill = typeof patch.skillXp === 'number' ? patch.skillXp : mastery.skillXp;
  const nextTotal = typeof patch.totalXp === 'number' ? patch.totalXp : nextKnowledge + nextSkill;
  const nextLevel = typeof patch.level === 'number' ? patch.level : computeLevelInfo(nextTotal).level;
  const rooms = store.rooms.map(r => {
    if (r.code !== code) return r;
    return {
      ...r,
      participants: r.participants.map(p => {
        if (p.id !== participantId || p.status === 'kicked') return p;
        return {
          ...p,
          score: patch.score,
          missionsDone: patch.missionsDone,
          correctCount: patch.correctCount,
          wrongCount: patch.wrongCount,
          starsCollected: patch.starsCollected,
          knowledgeXp: Math.max(p.knowledgeXp || 0, nextKnowledge),
          skillXp: Math.max(p.skillXp || 0, nextSkill),
          totalXp: Math.max(p.totalXp || 0, nextTotal),
          level: Math.max(p.level || 1, nextLevel),
          status: patch.finished ? 'finished' : p.status,
          lastSeenAt: now,
        };
      }),
    };
  });
  saveStore({ ...store, rooms });
}

export function kickParticipant(store: StudioStore, code: string, participantId: string): StudioStore {
  const rooms = store.rooms.map(r => (
    r.code !== code
      ? r
      : { ...r, participants: r.participants.map(p => (p.id === participantId ? { ...p, status: 'kicked' as const } : p)) }
  ));
  const next = { ...store, rooms };
  saveStore(next);
  return next;
}

export function recordResult(store: StudioStore, result: Omit<GameResult, 'id' | 'completedAt'>): StudioStore {
  const entry: GameResult = {
    ...result,
    id: makeId('res'),
    completedAt: new Date().toISOString(),
  };
  const next: StudioStore = {
    ...store,
    results: [entry, ...store.results].slice(0, 200),
    usage: result.mode === 'solo'
      ? { ...store.usage, soloSessions: store.usage.soloSessions + 1 }
      : store.usage,
  };
  saveStore(next);
  return next;
}

export function clearResults(store: StudioStore): StudioStore {
  const next = { ...store, results: [] };
  saveStore(next);
  return next;
}

export async function pingApiHealth(): Promise<boolean> {
  try {
    const r = await fetch('/api/game/templates', { method: 'GET' });
    if (!r.ok) return false;
    const ct = r.headers.get('Content-Type') || '';
    if (!ct.includes('application/json')) return false;
    const data = await r.json();
    return Boolean(data && Array.isArray(data.templates));
  } catch {
    return false;
  }
}
