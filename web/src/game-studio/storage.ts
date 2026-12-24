import type { GameRecord, GameResult, StudioStore } from './types';
import { computeLevelInfo, getMasteryState } from './masteryEngine';
import { createStarterGames } from './templates';

const STORE_KEY = 'rutusdev.game-studio.v1';
const CHANNEL_NAME = 'rutusdev-game-studio';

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

export function sanitizeText(value: string, maxLen: number): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

const modeRuang = () => typeof window !== 'undefined' && Boolean((window as Window & { EDU_RUANG?: boolean }).EDU_RUANG);
const gameContoh = (g: GameRecord) => typeof g?.id === 'string' && g.id.startsWith('demo-');

function emptyStore(): StudioStore {
  return {
    games: modeRuang() ? [] : createStarterGames(),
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
