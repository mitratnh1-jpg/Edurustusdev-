import { type Env, type Row, json, clip, clientIp, nowIso, uuid, missBlocked, noteMiss, missResponse, readText, sebaris } from './util';
import { eduUser, entitlement, month, rid, sha256, type Ent } from './edu';

type GameTier = 'free' | 'terbatas' | 'pro' | 'solo' | 'class';
type GameGenre = 'platform' | 'sort-match' | 'mystery-escape' | 'quiz-racing' | 'mystery-island-3d' | 'kart-racing';
type SortMode = 'classic' | 'timed' | 'challenge';
type RaceVehicle = 'mobil' | 'motor' | 'roket' | 'sepeda';
type TierLimit = { games: number; templates: number; monthly_sessions: number; multiplayer: boolean; max_players: number; active_rooms: number; room_minutes: number; links: number; link_sessions: number; class_sessions_month: number; genres: GameGenre[] };
type MissionKind = 'mcq' | 'tf';
type SortItemRaw = { id: string; label: string; categoryIndex: number; points: number; explanation: string };
type MissionRaw = { id: string; title: string; kind: MissionKind; prompt: string; options: string[]; correctIndex: number; points: number; explanation: string; hint?: string; category?: string; prasyarat?: SoalBantuRaw; penjelasan?: string; penguatan?: SoalBantuRaw; x: number; y: number };
type SoalBantuRaw = { prompt: string; options: string[]; correctIndex: number };
type CampaignLevelRaw = { levelId: string; title: string; missionBrief: string; genre: GameGenre; questionIds: string[]; difficulty?: string; rewardStars: number; sortMode?: SortMode; raceVehicle?: RaceVehicle; escapeLives?: number; isFinalMission?: boolean };
type CampaignWorldRaw = { worldId: string; order: number; title: string; description: string; themeId: string; gameTheme: string; accent: string; missionGoal: string; unlockRule: { type: string; minPct?: number }; reward: { badgeTitle: string; bonusStars: number; icon: string }; levels: CampaignLevelRaw[] };
type CampaignRaw = { campaignId: string; version: number; mode: 'auto' | 'custom'; pack?: string; allowQuestionReuse: boolean; includeFinalMission: boolean; worlds: CampaignWorldRaw[] };
type GameConfig = { genre?: GameGenre; theme: string; worldWidth: number; missions: MissionRaw[]; stars: { id: string; x: number; y: number; value: number }[]; sortMode?: SortMode; sortCategories?: string[]; sortItems?: SortItemRaw[]; escapeLives?: number; raceVehicle?: RaceVehicle; islandQuality?: 'ringan' | 'seimbang'; campaign?: CampaignRaw; aturan?: Row; nusantara?: true };

const GENRES = new Set(['platform', 'sort-match', 'mystery-escape', 'quiz-racing', 'mystery-island-3d', 'kart-racing']);
const SORT_MODES = new Set(['classic', 'timed', 'challenge']);
const VEHICLES = new Set(['mobil', 'motor', 'roket', 'sepeda']);
const THEMES = new Set(['hutan', 'sekolah', 'bengkel', 'laboratorium', 'nusantara']);
const AVATARS = new Set(['penjelajah', 'cendekia', 'ilmuwan', 'teknisi', 'pemandu']);
const WORLD_THEMES = new Set(['kamp-pelatihan', 'kota-digital', 'laboratorium-sains', 'jalur-data', 'menara-server', 'pulau-tropis', 'kerajaan-kuno', 'luar-angkasa']);
const UNLOCK_TYPES = new Set(['start', 'complete-prev', 'score-pct', 'open']);
const REWARD_ICONS = new Set(['shield', 'compass', 'bolt', 'key', 'crown', 'flag', 'flask', 'rocket']);
const DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const SAFE_ID = /^[a-zA-Z0-9_-]{1,32}$/;
const CODE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;
const MAX_CONFIG_BYTES = 100_000;
const MAX_RETENTION_DAYS = 180;
const ACTIVE_WINDOW_MS = 10 * 60_000;

const ALL_GENRES: GameGenre[] = ['platform', 'sort-match', 'mystery-escape', 'quiz-racing', 'mystery-island-3d', 'kart-racing'];
const MAX_ROOM_PLAYERS = 40;
const MIN_CLASS_SEATS = 2;
const CREDIT_PACK_SESSIONS = 10;
const CREDIT_VALID_DAYS = 90;
const KART_PODIUM = [60, 40, 20];
const KART_MIN_RACE_SEC = 70;
const GENRES_2D: GameGenre[] = ['platform', 'sort-match', 'mystery-escape', 'quiz-racing'];
const TIERS: GameTier[] = ['free', 'terbatas', 'pro', 'solo', 'class'];
const TIER_NAME: Record<GameTier, string> = { free: 'Paket Free', terbatas: 'PRO Terbatas', pro: 'Paket PRO', solo: 'Paket Game Solo', class: 'Paket Game Class' };

const DEFAULT_LIMITS: Record<GameTier, TierLimit> = {
  free: { games: 0, templates: 0, monthly_sessions: 0, multiplayer: false, max_players: 1, active_rooms: 0, room_minutes: 0, links: 0, link_sessions: 0, class_sessions_month: 0, genres: GENRES_2D },
  terbatas: { games: 2, templates: 4, monthly_sessions: 30, multiplayer: false, max_players: 1, active_rooms: 0, room_minutes: 0, links: 1, link_sessions: 30, class_sessions_month: 0, genres: GENRES_2D },
  pro: { games: 10, templates: 9, monthly_sessions: 600, multiplayer: true, max_players: MAX_ROOM_PLAYERS, active_rooms: 1, room_minutes: 90, links: 10, link_sessions: 200, class_sessions_month: 4, genres: ALL_GENRES },
  solo: { games: 5, templates: 9, monthly_sessions: 300, multiplayer: false, max_players: 1, active_rooms: 0, room_minutes: 0, links: 5, link_sessions: 100, class_sessions_month: 0, genres: ALL_GENRES },
  class: { games: 5, templates: 9, monthly_sessions: 600, multiplayer: true, max_players: MAX_ROOM_PLAYERS, active_rooms: 1, room_minutes: 90, links: 5, link_sessions: 200, class_sessions_month: 20, genres: ALL_GENRES },
};

const bad = (detail: string, status = 400) => json({ error: 'invalid', detail }, status);

async function readJson(req: Request, max = 120_000): Promise<Row | null> {
  if (Number(req.headers.get('Content-Length') || 0) > max) return null;
  const text = await readText(req, max * 3);
  if (text === null || text.length > max) return null;
  try {
    const d = JSON.parse(text);
    return d && typeof d === 'object' && !Array.isArray(d) ? d : null;
  } catch {
    return null;
  }
}

function randomRoomCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += CODE_ALPHA[b % CODE_ALPHA.length];
  return out;
}

function resolveTiers(ent: Ent): { tier: GameTier; tiers: GameTier[] } {
  if (ent.status !== 'active' || ent.suspended) return { tier: 'free', tiers: ['free'] };
  const f = new Set(ent.features || []);
  const tiers: GameTier[] = [];
  if (f.has('game_studio_class')) tiers.push('class');
  if (f.has('game_studio_solo')) tiers.push('solo');
  if (ent.trial) tiers.push('terbatas');
  else if (f.has('studio')) tiers.push('pro');
  if (!tiers.length) tiers.push('free');
  const rank: GameTier[] = ['class', 'pro', 'solo', 'terbatas', 'free'];
  const tier = rank.find(t => tiers.includes(t)) || 'free';
  return { tier, tiers };
}

function mergeLimits(all: Record<GameTier, TierLimit>, tiers: GameTier[]): TierLimit {
  const list = tiers.map(t => all[t]);
  const out: TierLimit = { ...list[0], genres: [...list[0].genres] };
  for (const l of list.slice(1)) {
    out.games = Math.max(out.games, l.games);
    out.templates = Math.max(out.templates, l.templates);
    out.monthly_sessions = Math.max(out.monthly_sessions, l.monthly_sessions);
    out.multiplayer = out.multiplayer || l.multiplayer;
    out.max_players = Math.max(out.max_players, l.max_players);
    out.active_rooms = Math.max(out.active_rooms, l.active_rooms);
    out.room_minutes = Math.max(out.room_minutes, l.room_minutes);
    out.links = Math.max(out.links, l.links);
    out.link_sessions = Math.max(out.link_sessions, l.link_sessions);
    out.class_sessions_month = Math.max(out.class_sessions_month, l.class_sessions_month);
    for (const g of l.genres) if (!out.genres.includes(g)) out.genres.push(g);
  }
  out.genres = ALL_GENRES.filter(g => out.genres.includes(g));
  return out;
}

function cleanLimit(raw: unknown, base: TierLimit): TierLimit {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Row : {};
  const n = (v: unknown, d: number, max: number) => (Number.isInteger(v) && Number(v) >= 0 ? Math.min(max, Number(v)) : d);
  const genres = Array.isArray(o.genres) ? ALL_GENRES.filter(g => (o.genres as unknown[]).includes(g)) : base.genres;
  return {
    games: n(o.games, base.games, 100),
    templates: n(o.templates, base.templates, 100),
    monthly_sessions: n(o.monthly_sessions, base.monthly_sessions, 100_000),
    multiplayer: typeof o.multiplayer === 'boolean' ? o.multiplayer : base.multiplayer,
    max_players: n(o.max_players, base.max_players, MAX_ROOM_PLAYERS),
    active_rooms: n(o.active_rooms, base.active_rooms, 10),
    room_minutes: n(o.room_minutes, base.room_minutes, 240),
    links: n(o.links, base.links, 50),
    link_sessions: n(o.link_sessions, base.link_sessions, 1000),
    class_sessions_month: n(o.class_sessions_month, base.class_sessions_month, 1000),
    genres: genres.length ? genres : base.genres,
  };
}

const genresOf = (configJson: string): GameGenre[] => {
  try {
    const c = JSON.parse(configJson) as Row;
    const out = new Set<GameGenre>([GENRES.has(String(c?.genre || '')) ? String(c.genre) as GameGenre : 'platform']);
    const worlds = Array.isArray((c?.campaign as Row | undefined)?.worlds) ? (c.campaign as Row).worlds as Row[] : [];
    for (const w of worlds) for (const l of Array.isArray(w?.levels) ? w.levels as Row[] : []) if (GENRES.has(String(l?.genre || ''))) out.add(String(l.genre) as GameGenre);
    if (c?.nusantara === true) out.add('kart-racing');
    return Array.from(out);
  } catch {
    return ['platform'];
  }
};

const anyGenreDenied = (limit: TierLimit, tier: GameTier, configJson: string) => {
  for (const g of genresOf(configJson)) {
    const d = genreDenied(limit, tier, g);
    if (d) return d;
  }
  return null;
};

const sortable = (list: MissionRaw[]) => list.length >= 2
  && list.every(m => Boolean(m.category) && !/^soal\s*\d+$/i.test(m.title.trim()))
  && new Set(list.map(m => m.category)).size >= 2;

function campaignSortItem(cfg: GameConfig, itemId: string): { item: SortItemRaw; catCount: number } | null {
  if (!cfg.campaign) return null;
  const byId = new Map(cfg.missions.map(m => [m.id, m]));
  for (const w of cfg.campaign.worlds) {
    for (const l of w.levels) {
      if (l.genre !== 'sort-match' || !l.questionIds.includes(itemId)) continue;
      const list = l.questionIds.map(id => byId.get(id)).filter((m): m is MissionRaw => Boolean(m));
      if (!sortable(list)) continue;
      const cats = Array.from(new Set(list.map(m => String(m.category)))).slice(0, 6);
      const m = byId.get(itemId);
      const idx = m ? cats.indexOf(String(m.category)) : -1;
      if (!m || idx < 0) continue;
      return { item: { id: m.id, label: m.title, categoryIndex: idx, points: m.points, explanation: m.explanation }, catCount: cats.length };
    }
  }
  return null;
}

function sanitizeCampaign(raw: unknown, missions: MissionRaw[]): CampaignRaw | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const rc = raw as Row;
  const valid = new Set(missions.map(m => m.id));
  const used = new Set<string>();
  const worlds: CampaignWorldRaw[] = [];
  const rawWorlds = Array.isArray(rc.worlds) ? rc.worlds.slice(0, 8) : [];
  for (let wi = 0; wi < rawWorlds.length; wi++) {
    const w = (rawWorlds[wi] && typeof rawWorlds[wi] === 'object' ? rawWorlds[wi] : {}) as Row;
    const worldId = SAFE_ID.test(String(w.worldId || '')) ? String(w.worldId) : `w${wi + 1}`;
    const rule = (w.unlockRule && typeof w.unlockRule === 'object' ? w.unlockRule : {}) as Row;
    const ruleType = UNLOCK_TYPES.has(String(rule.type || '')) ? String(rule.type) : wi === 0 ? 'start' : 'complete-prev';
    const reward = (w.reward && typeof w.reward === 'object' ? w.reward : {}) as Row;
    const levels: CampaignLevelRaw[] = [];
    const rawLevels = Array.isArray(w.levels) ? w.levels.slice(0, 4) : [];
    for (let li = 0; li < rawLevels.length; li++) {
      const l = (rawLevels[li] && typeof rawLevels[li] === 'object' ? rawLevels[li] : {}) as Row;
      const ids: string[] = [];
      for (const q of Array.isArray(l.questionIds) ? l.questionIds.slice(0, 20) : []) {
        const id = clip(q, 32);
        if (valid.has(id) && !used.has(id)) {
          used.add(id);
          ids.push(id);
        }
      }
      if (!ids.length) continue;
      const genre = GENRES.has(String(l.genre || '')) ? String(l.genre) as GameGenre : 'platform';
      levels.push({
        levelId: SAFE_ID.test(String(l.levelId || '')) ? String(l.levelId) : `${worldId}-l${li + 1}`,
        title: clip(l.title, 60) || `Level ${li + 1}`,
        missionBrief: clip(l.missionBrief, 200),
        genre,
        questionIds: ids,
        ...(DIFFICULTIES.has(String(l.difficulty || '')) ? { difficulty: String(l.difficulty) } : {}),
        rewardStars: Math.max(1, Math.min(5, Math.round(Number(l.rewardStars) || 3))),
        ...(SORT_MODES.has(String(l.sortMode || '')) ? { sortMode: String(l.sortMode) as SortMode } : {}),
        ...(VEHICLES.has(String(l.raceVehicle || '')) ? { raceVehicle: String(l.raceVehicle) as RaceVehicle } : {}),
        ...(genre === 'mystery-escape' ? { escapeLives: Math.max(1, Math.min(5, Math.round(Number(l.escapeLives) || 3))) } : {}),
        ...(l.isFinalMission ? { isFinalMission: true } : {}),
      });
    }
    if (!levels.length) continue;
    worlds.push({
      worldId,
      order: worlds.length + 1,
      title: clip(w.title, 60) || `Dunia ${worlds.length + 1}`,
      description: clip(w.description, 220),
      themeId: WORLD_THEMES.has(String(w.themeId || '')) ? String(w.themeId) : 'kamp-pelatihan',
      gameTheme: THEMES.has(String(w.gameTheme || '')) ? String(w.gameTheme) : 'hutan',
      accent: /^#[0-9a-fA-F]{6}$/.test(String(w.accent || '')) ? String(w.accent) : '#2e49d9',
      missionGoal: clip(w.missionGoal, 160),
      unlockRule: { type: worlds.length === 0 ? 'start' : ruleType, ...(ruleType === 'score-pct' ? { minPct: Math.max(10, Math.min(100, Math.round(Number(rule.minPct) || 60))) } : {}) },
      reward: {
        badgeTitle: clip(reward.badgeTitle, 40) || 'Penjelajah',
        bonusStars: Math.max(1, Math.min(10, Math.round(Number(reward.bonusStars) || 3))),
        icon: REWARD_ICONS.has(String(reward.icon || '')) ? String(reward.icon) : 'shield',
      },
      levels,
    });
  }
  if (!worlds.length) return undefined;
  return {
    campaignId: /^[a-zA-Z0-9_-]{1,48}$/.test(String(rc.campaignId || '')) ? String(rc.campaignId) : `cmp-${uuid().slice(0, 8)}`,
    version: 1,
    mode: rc.mode === 'custom' ? 'custom' : 'auto',
    ...(/^[a-z-]{1,24}$/.test(String(rc.pack || '')) ? { pack: String(rc.pack) } : {}),
    allowQuestionReuse: false,
    includeFinalMission: Boolean(rc.includeFinalMission),
    worlds,
  };
}

const genreDenied = (limit: TierLimit, tier: GameTier, genre: GameGenre) => limit.genres.includes(genre)
  ? null
  : json({ error: 'upgrade', detail: genre === 'mystery-island-3d'
    ? `Mystery Island 3D hanya untuk Paket PRO dan Paket Khusus Game. Paket Anda: ${TIER_NAME[tier]}.`
    : genre === 'kart-racing'
    ? `Kart Racing dan editor Ekspedisi Nusantara hanya untuk Paket PRO dan Paket Khusus Game. Paket Anda: ${TIER_NAME[tier]}.`
    : `Jenis game ini tidak termasuk ${TIER_NAME[tier]}. Game 3D (Mystery Island 3D, Kart Racing) khusus Paket PRO.` }, 402);

const SETTING_TTL_MS = 30_000;
const settingCache = new Map<string, { exp: number; value: unknown }>();

export function resetGameCache(): void {
  settingCache.clear();
  roomCache.clear();
  linkCache.clear();
}

async function cachedSetting<T>(env: Env, key: string, parse: (raw: string | null) => T): Promise<T> {
  const hit = settingCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.value as T;
  const row = await env.DB.prepare('SELECT value_json FROM edu_game_settings WHERE key = ?').bind(key).first<Row>().catch(() => null);
  const value = parse(row?.value_json ? String(row.value_json) : null);
  settingCache.set(key, { exp: Date.now() + SETTING_TTL_MS, value });
  return value;
}

function moduleEnabled(env: Env): Promise<boolean> {
  return cachedSetting(env, 'module_enabled', raw => {
    if (!raw) return true;
    try { return JSON.parse(raw) !== false; } catch { return true; }
  });
}

function getLimits(env: Env): Promise<Record<GameTier, TierLimit>> {
  return cachedSetting(env, 'tier_limits', raw => {
    if (!raw) return DEFAULT_LIMITS;
    try {
      const parsed = JSON.parse(raw) as Row;
      const out = {} as Record<GameTier, TierLimit>;
      for (const t of TIERS) out[t] = cleanLimit(parsed?.[t], DEFAULT_LIMITS[t]);
      return out;
    } catch {
      return DEFAULT_LIMITS;
    }
  });
}

function bersihkanBantu(raw: unknown): SoalBantuRaw | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const b = raw as Row;
  const prompt = clip(b.prompt, 240);
  const isi = Array.isArray(b.options) ? b.options.slice(0, 4).map((x: unknown) => clip(x, 100)) : [];
  const kunci = Number(b.correctIndex);
  if (prompt.length < 4 || !Number.isInteger(kunci) || !isi[kunci]) return null;
  const options = isi.filter(Boolean);
  if (options.length < 2) return null;
  return { prompt, options, correctIndex: isi.slice(0, kunci).filter(Boolean).length };
}

function bantuanBelajar(raw: Row): Pick<MissionRaw, 'prasyarat' | 'penjelasan' | 'penguatan'> {
  const prasyarat = bersihkanBantu(raw?.prasyarat);
  const penjelasan = clip(raw?.penjelasan, 400);
  const penguatan = bersihkanBantu(raw?.penguatan);
  return { ...(prasyarat ? { prasyarat } : {}), ...(penjelasan ? { penjelasan } : {}), ...(penguatan ? { penguatan } : {}) };
}

const ATURAN_PILIHAN: Record<string, string[]> = {
  pembahasan: ['remedial', 'misi'],
  petunjuk: ['mati', 'intensif'],
  penalti: ['ringan', 'adaptif'],
  remedial: ['singkat'],
  mainUlang: ['dibatasi'],
};
const ATURAN_SAKLAR: Record<string, boolean> = { acakUlang: false, bonusCepat: false, teksBesar: true, bacakan: true, waktuTambahan: true, kurangiGerak: true };

function bersihkanAturan(raw: unknown): Row | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Row;
  const out: Row = {};
  for (const [k, isi] of Object.entries(ATURAN_PILIHAN)) if (isi.includes(String(r[k]))) out[k] = String(r[k]);
  for (const [k, v] of Object.entries(ATURAN_SAKLAR)) if (r[k] === v) out[k] = v;
  const detik = Math.round(Number(r.waktuSoal));
  if (Number.isFinite(detik) && detik > 0) out.waktuSoal = Math.max(15, Math.min(300, detik));
  return Object.keys(out).length ? out : undefined;
}

function umpanBalik(id: string, ok: boolean, kunci: number, explanation: string, poin: number, bantuan: Partial<MissionRaw> = {}): Row {
  if (ok) return { missionId: id, correct: true, correctIndex: kunci, explanation, pointsEarned: poin };
  const remedial = {
    ...(bantuan.prasyarat ? { prasyarat: bantuan.prasyarat } : {}),
    ...(bantuan.penjelasan ? { penjelasan: bantuan.penjelasan } : {}),
    ...(bantuan.penguatan ? { penguatan: bantuan.penguatan } : {}),
  };
  return { missionId: id, correct: false, correctIndex: -1, explanation: '', pointsEarned: 0, ...(Object.keys(remedial).length ? { remedial } : {}) };
}

function sanitizeConfig(raw: unknown, fallbackTheme: string): { ok: true; cfg: GameConfig; rawJson: string } | { ok: false; err: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, err: 'Konfigurasi permainan tidak valid.' };
  const obj = raw as Row;
  const genre: GameGenre = GENRES.has(String(obj.genre || '')) ? (String(obj.genre) as GameGenre) : 'platform';
  const theme = THEMES.has(String(obj.theme || fallbackTheme)) ? String(obj.theme || fallbackTheme) : 'hutan';
  const worldWidth = Math.max(1600, Math.min(12000, Math.round(Number(obj.worldWidth) || 2200)));
  const mList = Array.isArray(obj.missions) ? obj.missions : [];
  if (genre !== 'sort-match' && (mList.length < 1 || mList.length > 20)) return { ok: false, err: 'Jumlah misi harus antara 1 sampai 20.' };
  if (mList.length > 20) return { ok: false, err: 'Jumlah misi maksimal 20.' };
  const missions: MissionRaw[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < mList.length; i++) {
    const m = mList[i] as Row;
    const id = /^[a-zA-Z0-9_-]{1,32}$/.test(String(m?.id || '')) && !usedIds.has(String(m.id)) ? String(m.id) : `m${i + 1}`;
    usedIds.add(id);
    const kind: MissionKind = m?.kind === 'tf' ? 'tf' : 'mcq';
    const prompt = clip(m?.prompt, 320);
    if (prompt.length < 4) return { ok: false, err: `Pertanyaan misi ${i + 1} terlalu pendek.` };
    const options = kind === 'tf'
      ? ['Benar', 'Salah']
      : (Array.isArray(m?.options) ? m.options.map((x: unknown) => clip(x, 120)).filter(Boolean).slice(0, 4) : []);
    if (kind === 'mcq' && options.length < 2) return { ok: false, err: `Misi ${i + 1} minimal memiliki 2 pilihan jawaban.` };
    const correctIndex = Number(m?.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      return { ok: false, err: `Kunci jawaban misi ${i + 1} tidak valid.` };
    }
    const points = Math.max(10, Math.min(500, Math.round(Number(m?.points) || 100)));
    const x = Math.max(240, Math.min(worldWidth - 260, Math.round(Number(m?.x) || (360 + i * 320))));
    const y = Math.max(140, Math.min(440, Math.round(Number(m?.y) || 340)));
    const hint = clip(m?.hint, 180);
    const category = clip(m?.category, 40);
    missions.push({
      id,
      title: clip(m?.title, 60) || `Pos ${i + 1}`,
      kind,
      prompt,
      options,
      correctIndex,
      points,
      explanation: clip(m?.explanation, 280),
      ...(hint ? { hint } : {}),
      ...(category ? { category } : {}),
      ...bantuanBelajar(m),
      x,
      y,
    });
  }
  const sList = Array.isArray(obj.stars) ? obj.stars.slice(0, 40) : [];
  const stars = sList.map((s: Row, i: number) => ({
    id: /^[a-zA-Z0-9_-]{1,32}$/.test(String(s?.id || '')) ? String(s.id) : `s${i + 1}`,
    x: Math.max(120, Math.min(worldWidth - 140, Math.round(Number(s?.x) || (240 + i * 140)))),
    y: Math.max(100, Math.min(440, Math.round(Number(s?.y) || 260))),
    value: 10,
  }));

  const sortMode: SortMode = SORT_MODES.has(String(obj.sortMode || '')) ? (String(obj.sortMode) as SortMode) : 'classic';
  const sortCategories = Array.isArray(obj.sortCategories)
    ? obj.sortCategories.map((c: unknown) => clip(c, 48)).filter(Boolean).slice(0, 6)
    : [];
  const sortItems: SortItemRaw[] = [];
  const usedSortIds = new Set<string>();
  if (Array.isArray(obj.sortItems)) {
    const rawItems = obj.sortItems.slice(0, 24);
    for (let i = 0; i < rawItems.length; i++) {
      const it = rawItems[i] as Row;
      const sid = /^[a-zA-Z0-9_-]{1,32}$/.test(String(it?.id || '')) && !usedSortIds.has(String(it.id)) ? String(it.id) : `si${i + 1}`;
      usedSortIds.add(sid);
      const label = clip(it?.label, 96);
      if (label.length < 1) continue;
      const catIdx = Number(it?.categoryIndex);
      if (sortCategories.length >= 2 && (!Number.isInteger(catIdx) || catIdx < 0 || catIdx >= sortCategories.length)) {
        return { ok: false, err: `Kategori item sortir ${i + 1} tidak valid.` };
      }
      sortItems.push({
        id: sid,
        label,
        categoryIndex: Number.isInteger(catIdx) && catIdx >= 0 ? catIdx : 0,
        points: Math.max(10, Math.min(500, Math.round(Number(it?.points) || 100))),
        explanation: clip(it?.explanation, 240),
      });
    }
  }
  if (genre === 'sort-match' && (sortCategories.length < 2 || sortItems.length < 2) && missions.length < 1) {
    return { ok: false, err: 'Game Sort & Match minimal memiliki 2 kategori dan 2 item.' };
  }

  const escapeLives = Math.max(1, Math.min(5, Math.round(Number(obj.escapeLives) || 3)));
  const raceVehicle: RaceVehicle = VEHICLES.has(String(obj.raceVehicle || '')) ? (String(obj.raceVehicle) as RaceVehicle) : 'mobil';
  const islandQuality: 'ringan' | 'seimbang' = obj.islandQuality === 'ringan' ? 'ringan' : 'seimbang';
  const campaign = sanitizeCampaign(obj.campaign, missions);
  const aturan = bersihkanAturan(obj.aturan);

  const cfg: GameConfig = {
    genre,
    theme,
    worldWidth,
    missions,
    stars,
    ...(sortCategories.length ? { sortMode, sortCategories, sortItems } : {}),
    ...(genre === 'mystery-escape' ? { escapeLives } : {}),
    ...(genre === 'quiz-racing' ? { raceVehicle } : {}),
    ...(genre === 'quiz-racing' && obj.nusantara === true ? { nusantara: true as const } : {}),
    ...(genre === 'mystery-island-3d' ? { islandQuality } : {}),
    ...(campaign ? { campaign } : {}),
    ...(aturan ? { aturan } : {}),
  };
  const rawJson = JSON.stringify(cfg);
  if (rawJson.length > MAX_CONFIG_BYTES) return { ok: false, err: 'Konfigurasi terlalu besar (maks. 100 KB).' };
  return { ok: true, cfg, rawJson };
}

function publicConfig(cfg: GameConfig) {
  return {
    genre: cfg.genre || 'platform',
    theme: cfg.theme,
    worldWidth: cfg.worldWidth,
    stars: cfg.stars,
    ...(cfg.sortMode ? { sortMode: cfg.sortMode } : {}),
    ...(cfg.sortCategories ? { sortCategories: cfg.sortCategories } : {}),
    ...(cfg.sortItems ? { sortItems: cfg.sortItems.map(it => ({ id: it.id, label: it.label, points: it.points })) } : {}),
    ...(cfg.escapeLives ? { escapeLives: cfg.escapeLives } : {}),
    ...(cfg.raceVehicle ? { raceVehicle: cfg.raceVehicle } : {}),
    ...(cfg.islandQuality ? { islandQuality: cfg.islandQuality } : {}),
    ...(cfg.campaign ? { campaign: cfg.campaign } : {}),
    ...(cfg.aturan ? { aturan: cfg.aturan } : {}),
    missions: cfg.missions.map(m => ({
      id: m.id,
      title: m.title,
      kind: m.kind,
      prompt: m.prompt,
      options: m.options,
      points: m.points,
      ...(m.hint ? { hint: m.hint } : {}),
      ...(m.category ? { category: m.category } : {}),
      x: m.x,
      y: m.y,
    })),
  };
}

function sanitizeTemplateConfig(rawJson: string, fallbackTheme: string) {
  try {
    const parsed = JSON.parse(rawJson) as Row;
    const genre: GameGenre = GENRES.has(String(parsed?.genre || '')) ? (String(parsed?.genre) as GameGenre) : 'platform';
    const theme = THEMES.has(String(parsed?.theme || fallbackTheme)) ? String(parsed?.theme || fallbackTheme) : 'hutan';
    const worldWidth = Math.max(1600, Math.min(3600, Math.round(Number(parsed?.worldWidth) || 2200)));
    const rawMissions = Array.isArray(parsed?.missions) ? parsed.missions : [];
    const missions = rawMissions.slice(0, 20).map((m: Row, i: number) => ({
      id: /^[a-zA-Z0-9_-]{1,32}$/.test(String(m?.id || '')) ? String(m.id) : `m${i + 1}`,
      title: clip(m?.title, 60) || `Pos ${i + 1}`,
      kind: m?.kind === 'tf' ? 'tf' : 'mcq',
      prompt: clip(m?.prompt, 320),
      options: m?.kind === 'tf'
        ? ['Benar', 'Salah']
        : (Array.isArray(m?.options) ? m.options.map((x: unknown) => clip(x, 120)).filter(Boolean).slice(0, 4) : []),
      points: Math.max(10, Math.min(500, Math.round(Number(m?.points) || 100))),
      ...(clip(m?.hint, 180) ? { hint: clip(m?.hint, 180) } : {}),
      ...(clip(m?.category, 40) ? { category: clip(m?.category, 40) } : {}),
      x: Math.max(240, Math.min(worldWidth - 260, Math.round(Number(m?.x) || (360 + i * 320)))),
      y: Math.max(140, Math.min(440, Math.round(Number(m?.y) || 340))),
    }));
    const rawStars = Array.isArray(parsed?.stars) ? parsed.stars : [];
    const stars = rawStars.slice(0, 40).map((s: Row, i: number) => ({
      id: /^[a-zA-Z0-9_-]{1,32}$/.test(String(s?.id || '')) ? String(s.id) : `s${i + 1}`,
      x: Math.max(120, Math.min(worldWidth - 140, Math.round(Number(s?.x) || (240 + i * 140)))),
      y: Math.max(100, Math.min(440, Math.round(Number(s?.y) || 260))),
      value: 10,
    }));
    const sortCategories = Array.isArray(parsed?.sortCategories)
      ? parsed.sortCategories.map((c: unknown) => clip(c, 48)).filter(Boolean).slice(0, 6)
      : undefined;
    const sortItems = Array.isArray(parsed?.sortItems)
      ? parsed.sortItems.slice(0, 24).map((it: Row, i: number) => ({
          id: /^[a-zA-Z0-9_-]{1,32}$/.test(String(it?.id || '')) ? String(it.id) : `si${i + 1}`,
          label: clip(it?.label, 96),
          points: Math.max(10, Math.min(500, Math.round(Number(it?.points) || 100))),
        }))
      : undefined;
    return {
      genre,
      theme,
      worldWidth,
      missions,
      stars,
      ...(sortCategories ? { sortCategories } : {}),
      ...(sortItems ? { sortItems } : {}),
    };
  } catch {
    return { genre: 'platform', theme: THEMES.has(fallbackTheme) ? fallbackTheme : 'hutan', worldWidth: 2200, missions: [], stars: [] };
  }
}

function totalTasksOf(cfg: GameConfig): number {
  if (cfg.genre === 'sort-match' && Array.isArray(cfg.sortItems) && cfg.sortItems.length > 0) {
    return cfg.sortItems.length;
  }
  return cfg.missions.length;
}

function maxScoreOf(cfg: GameConfig): number {
  if (cfg.genre === 'sort-match' && Array.isArray(cfg.sortItems) && cfg.sortItems.length > 0) {
    return cfg.sortItems.reduce((sum, it) => sum + (it.points || 100), 0);
  }
  return cfg.missions.reduce((sum, m) => sum + m.points, 0) + cfg.stars.reduce((sum, s) => sum + s.value, 0) + (cfg.genre === 'kart-racing' ? KART_PODIUM[0] : 0);
}

function racePodiumBonus(cfg: GameConfig, b: Row, startedAt: string, alreadyAwarded: number): number {
  if (cfg.genre !== 'kart-racing' || alreadyAwarded > 0) return 0;
  const place = Number(b.place);
  if (!Number.isInteger(place) || place < 1 || place > KART_PODIUM.length) return 0;
  const elapsed = (Date.now() - Date.parse(startedAt)) / 1000;
  if (!Number.isFinite(elapsed) || elapsed < KART_MIN_RACE_SEC) return 0;
  return KART_PODIUM[place - 1];
}

const monthStartIso = () => new Date(`${month()}-01T00:00:00+07:00`).toISOString();

async function linkSessionsThisMonth(env: Env, uid: string): Promise<number> {
  try {
    const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM edu_game_link_sessions WHERE uid = ? AND started_at >= ?').bind(uid, monthStartIso()).first<Row>();
    return Number(r?.n || 0);
  } catch {
    return 0;
  }
}

async function usageOf(env: Env, uid: string): Promise<{ month: string; solo_sessions: number; class_sessions: number; link_sessions: number; rooms_created: number; rooms_started: number }> {
  const m = month();
  const row = await env.DB.prepare('SELECT solo_sessions, class_sessions, rooms_created, rooms_started FROM edu_game_usage WHERE uid = ? AND month = ?').bind(uid, m).first<Row>();
  return {
    month: m,
    solo_sessions: Number(row?.solo_sessions || 0),
    class_sessions: Number(row?.class_sessions || 0),
    link_sessions: await linkSessionsThisMonth(env, uid),
    rooms_created: Number(row?.rooms_created || 0),
    rooms_started: Number(row?.rooms_started || 0),
  };
}

type ClassQuota = { limit: number; used: number; monthly_left: number; credits_left: number; remaining: number; credit_expires_at: string | null };

async function classQuotaOf(env: Env, uid: string, limit: TierLimit): Promise<ClassQuota> {
  const m = month();
  const [usage, credits] = await env.DB.batch([
    env.DB.prepare('SELECT rooms_started FROM edu_game_usage WHERE uid = ? AND month = ?').bind(uid, m),
    env.DB.prepare('SELECT COALESCE(SUM(sessions_total - sessions_used), 0) AS left, MIN(expires_at) AS next FROM edu_game_class_credits WHERE uid = ? AND sessions_used < sessions_total AND expires_at > ?').bind(uid, nowIso()),
  ]);
  const used = Number(((usage.results?.[0] || {}) as Row).rooms_started || 0);
  const credit = (credits.results?.[0] || {}) as Row;
  const monthlyLeft = Math.max(0, limit.class_sessions_month - used);
  const creditsLeft = Number(credit.left || 0);
  return { limit: limit.class_sessions_month, used, monthly_left: monthlyLeft, credits_left: creditsLeft, remaining: monthlyLeft + creditsLeft, credit_expires_at: credit.next ? String(credit.next) : null };
}

async function chargeClassSession(env: Env, uid: string, limit: TierLimit): Promise<string | null> {
  const m = month();
  await env.DB.prepare('INSERT OR IGNORE INTO edu_game_usage (uid, month) VALUES (?, ?)').bind(uid, m).run();
  const monthly = await env.DB.prepare('UPDATE edu_game_usage SET rooms_started = rooms_started + 1 WHERE uid = ? AND month = ? AND rooms_started < ?').bind(uid, m, limit.class_sessions_month).run();
  if (monthly.meta.changes) return `monthly:${m}`;
  for (let i = 0; i < 3; i++) {
    const now = nowIso();
    const credit = await env.DB.prepare('SELECT id FROM edu_game_class_credits WHERE uid = ? AND sessions_used < sessions_total AND expires_at > ? ORDER BY expires_at ASC LIMIT 1').bind(uid, now).first<Row>();
    if (!credit) return null;
    const taken = await env.DB.prepare('UPDATE edu_game_class_credits SET sessions_used = sessions_used + 1 WHERE id = ? AND sessions_used < sessions_total AND expires_at > ?').bind(String(credit.id), now).run();
    if (taken.meta.changes) return `credit:${String(credit.id)}`;
  }
  return null;
}

async function refundClassSession(env: Env, uid: string, roomId: string, source: string): Promise<void> {
  if (!source) return;
  const cleared = await env.DB.prepare("UPDATE edu_game_rooms SET quota_source = '' WHERE id = ? AND quota_source = ?").bind(roomId, source).run();
  if (!cleared.meta.changes) return;
  if (source.startsWith('monthly:')) {
    await env.DB.prepare('UPDATE edu_game_usage SET rooms_started = MAX(0, rooms_started - 1) WHERE uid = ? AND month = ?').bind(uid, source.slice(8)).run();
  } else if (source.startsWith('credit:')) {
    await env.DB.prepare('UPDATE edu_game_class_credits SET sessions_used = MAX(0, sessions_used - 1) WHERE id = ?').bind(source.slice(7)).run();
  }
}

const quotaExhausted = (q: ClassQuota) => json({ error: 'quota', detail: `Jatah ruang kelas bulan ini habis (${q.used} dari ${q.limit} sesi terpakai) dan tidak ada sesi tambahan. Beli paket sesi tambahan (${CREDIT_PACK_SESSIONS} sesi) lewat admin.` }, 409);

const usedSessions = (u: { solo_sessions: number; class_sessions: number; link_sessions: number }) => u.solo_sessions + u.class_sessions + u.link_sessions;

async function bumpUsage(env: Env, uid: string, field: 'solo_sessions' | 'class_sessions' | 'rooms_created'): Promise<void> {
  const m = month();
  await env.DB.prepare(
    `INSERT INTO edu_game_usage (uid, month, ${field}) VALUES (?, ?, 1) ON CONFLICT(uid, month) DO UPDATE SET ${field} = ${field} + 1`,
  ).bind(uid, m).run();
}

const LINK_TOKEN_RE = /^[a-z0-9]{32}$/;
const SESSION_TOKEN_RE = /^[a-z0-9]{40}$/;
const CLIENT_KEY_RE = /^[A-Za-z0-9-]{16,64}$/;
const ACCESS_CODE_RE = /^[A-Z0-9]{4,12}$/;
const LINK_SESSION_MS = 3 * 3600_000;
const LINK_BURST_PER_MIN = 40;

type Answered = Record<string, { answerIndex: number; correct: boolean; bantuan?: number }>;

function catatBantuan(answered: Answered, raw: unknown): void {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
  for (const [id, n] of Object.entries(raw as Row).slice(0, 60)) {
    const j = Object.prototype.hasOwnProperty.call(answered, id) ? answered[id] : undefined;
    const kali = Math.round(Number(n));
    if (j && !j.correct && Number.isFinite(kali) && kali > 0) j.bantuan = Math.max(j.bantuan || 0, Math.min(20, kali));
  }
}

function soalLaporan(cfg: GameConfig): Row[] {
  const kartu = (cfg.sortItems || []).map(it => ({ id: it.id, topik: cfg.sortCategories?.[it.categoryIndex] || 'Pengelompokan', soal: it.label, pilihan: cfg.sortCategories || [], kunci: it.categoryIndex }));
  const punya = new Set(kartu.map(k => k.id));
  return [...kartu, ...cfg.missions.filter(m => !punya.has(m.id)).map(m => ({ id: m.id, topik: m.category || m.title, soal: m.prompt, pilihan: m.options, kunci: m.correctIndex }))];
}

function jawabanLaporan(raw: unknown): Row {
  const answered = JSON.parse(String(raw || '{}')) as Answered;
  return Object.fromEntries(Object.entries(answered).map(([id, j]) => [id, [j.answerIndex, j.correct ? 1 : 0, j.correct ? 0 : j.bantuan || 1]]));
}
type GradeState = { score: number; correct: number; wrong: number; stars: number };

function gradeStep(cfg: GameConfig, answered: Answered, st: GradeState, b: Row, startedAt = ''): { err?: string; already?: Row; feedback?: Row } {
  if (b.type === 'answer') {
    const mid = clip(b.missionId, 32);
    const ans = Number(b.answerIndex);
    const mission = cfg.missions.find(m => m.id === mid);
    if (!mission || !Number.isInteger(ans) || ans < 0 || ans >= mission.options.length) return { err: 'Jawaban tidak valid.' };
    const fb = (ok: boolean, poin = mission.points) => umpanBalik(mid, ok, mission.correctIndex, mission.explanation, poin, mission);
    if (b.ulang === true) return answered[mid] ? { already: fb(ans === mission.correctIndex, 0) } : { err: 'Jawab soal ini dulu.' };
    if (answered[mid]) return { already: fb(answered[mid].correct) };
    const ok = ans === mission.correctIndex;
    answered[mid] = { answerIndex: ans, correct: ok };
    if (ok) { st.score += mission.points; st.correct += 1; } else { st.wrong += 1; }
    return { feedback: fb(ok) };
  }
  if (b.type === 'sort') {
    const itemId = clip(b.itemId, 32);
    const catIdx = Number(b.categoryIndex);
    const sortItems = Array.isArray(cfg.sortItems) ? cfg.sortItems : [];
    const fromCampaign = sortItems.some(it => it.id === itemId) ? null : campaignSortItem(cfg, itemId);
    const catCount = fromCampaign ? fromCampaign.catCount : Array.isArray(cfg.sortCategories) ? cfg.sortCategories.length : 0;
    const item = fromCampaign ? fromCampaign.item : sortItems.find(it => it.id === itemId);
    if (!item || !Number.isInteger(catIdx) || catIdx < 0 || catIdx >= Math.max(2, catCount)) return { err: 'Pengelompokan tidak valid.' };
    const fb = (ok: boolean, poin = item.points) => umpanBalik(itemId, ok, item.categoryIndex, item.explanation, poin);
    if (b.ulang === true) return answered[itemId] ? { already: fb(catIdx === item.categoryIndex, 0) } : { err: 'Kelompokkan kartu ini dulu.' };
    if (answered[itemId]) return { already: fb(answered[itemId].correct) };
    const ok = catIdx === item.categoryIndex;
    answered[itemId] = { answerIndex: catIdx, correct: ok };
    if (ok) { st.score += item.points; st.correct += 1; } else { st.wrong += 1; }
    return { feedback: fb(ok) };
  }
  if (b.type === 'star') {
    const starCount = Math.max(0, Math.min(cfg.stars.length, Math.round(Number(b.starsCount) || 0)));
    if (starCount > st.stars) {
      st.score += (starCount - st.stars) * 10;
      st.stars = starCount;
    }
    return {};
  }
  if (b.type === 'race') {
    const bonus = racePodiumBonus(cfg, b, startedAt, st.stars);
    if (bonus > 0) {
      st.score += bonus;
      st.stars = 1;
    }
    return {};
  }
  if (b.type === 'finish') return {};
  return { err: 'Jenis kiriman tidak dikenal.' };
}

const linkResult = (sess: Row) => ({
  score: Number(sess.score),
  max_score: Number(sess.max_score),
  correct_count: Number(sess.correct_count),
  wrong_count: Number(sess.wrong_count),
  missions_done: Object.keys(JSON.parse(String(sess.answered_json || '{}'))).length,
  missions_total: Number(sess.missions_total),
  duration_sec: Number(sess.duration_sec),
  finished_at: sess.finished_at ? String(sess.finished_at) : null,
});

const LINK_TTL_MS = 5_000;
const linkCache = new Map<string, { at: number; cfg: GameConfig | null }>();
async function linkForProgress(env: Env, linkId: string): Promise<GameConfig | null> {
  const hit = linkCache.get(linkId);
  if (hit && Date.now() - hit.at < LINK_TTL_MS) return hit.cfg;
  const link = await env.DB.prepare('SELECT status, config_snapshot FROM edu_game_links WHERE id = ?').bind(linkId).first<Row>();
  const cfg = link && String(link.status) === 'active' ? JSON.parse(String(link.config_snapshot)) as GameConfig : null;
  if (linkCache.size > 200) linkCache.clear();
  linkCache.set(linkId, { at: Date.now(), cfg });
  return cfg;
}

async function findLink(env: Env, token: string): Promise<{ link?: Row; res?: Response }> {
  if (!LINK_TOKEN_RE.test(token)) return { res: json({ error: 'notfound', detail: 'Tautan tugas tidak valid.' }, 404) };
  const link = await env.DB.prepare('SELECT * FROM edu_game_links WHERE token_hash = ?').bind(await sha256(token)).first<Row>();
  if (!link) return { res: json({ error: 'notfound', detail: 'Tautan tidak ditemukan atau sudah diganti guru. Minta tautan terbaru.' }, 404) };
  if (String(link.status) !== 'active') return { res: json({ error: 'closed', detail: 'Guru sudah menutup tautan ini.' }, 410) };
  if (Date.parse(String(link.expires_at)) < Date.now()) return { res: json({ error: 'closed', detail: 'Masa berlaku tautan sudah habis.' }, 410) };
  return { link };
}

async function handleLinkPublic(req: Request, env: Env, action: string, ip: string): Promise<Response> {
  if (action === 'info') {
    const b = await readJson(req, 512);
    const { link, res } = await findLink(env, clip(b?.token, 64));
    if (!link) return res as Response;
    const cfg = JSON.parse(String(link.config_snapshot)) as GameConfig;
    return json({
      title: String(link.title),
      genre: cfg.genre || 'platform',
      tasks: totalTasksOf(cfg),
      requires_code: Boolean(link.access_code_hash),
      expires_at: String(link.expires_at),
      full: Number(link.sessions_count) >= Number(link.max_sessions),
    });
  }

  if (action === 'start') {
    const startGate = env.RATE_LIMITER_PUBLIC;
    if (startGate && !(await startGate.limit({ key: `gamet-start:${ip}` })).success) {
      return json({ error: 'rate', detail: 'Terlalu banyak percobaan masuk. Tunggu sebentar.' }, 429, { 'Retry-After': '30' });
    }
    const b = await readJson(req, 1024);
    if (!b) return bad('Data tidak valid.');
    const { link, res } = await findLink(env, clip(b.token, 64));
    if (!link) return res as Response;
    const clientKey = clip(b.clientKey, 64);
    if (!CLIENT_KEY_RE.test(clientKey)) return bad('Kunci perangkat tidak valid. Muat ulang halaman.');
    if (link.access_code_hash) {
      const code = clip(b.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!ACCESS_CODE_RE.test(code) || (await sha256(`${link.id}:${code}`)) !== String(link.access_code_hash)) {
        return json({ error: 'code', detail: 'Kode akses kelas salah.' }, 403, { 'X-Miss': '1' });
      }
    }
    const cfg = JSON.parse(String(link.config_snapshot)) as GameConfig;
    const now = nowIso();
    const token = rid(40);
    const tokenHash = await sha256(token);
    const exp = new Date(Date.now() + LINK_SESSION_MS).toISOString();
    const existing = await env.DB.prepare('SELECT * FROM edu_game_link_sessions WHERE link_id = ? AND client_key = ?').bind(String(link.id), clientKey).first<Row>();
    if (existing) {
      if (String(existing.status) === 'completed') {
        return json({ completed: true, player_name: String(existing.player_name), title: String(link.title), result: linkResult(existing) });
      }
      if (String(existing.status) === 'running' || String(existing.status) === 'expired') {
        const habis = Date.parse(String(existing.expires_at)) > Date.now() ? String(existing.expires_at) : exp;
        await env.DB.prepare("UPDATE edu_game_link_sessions SET token_hash = ?, status = 'running', expires_at = ? WHERE id = ? AND status IN ('running', 'expired')").bind(tokenHash, habis, String(existing.id)).run();
        const answered = JSON.parse(String(existing.answered_json || '{}')) as Answered;
        return json({
          resumed: true,
          sessionToken: token,
          title: String(link.title),
          player_name: String(existing.player_name),
          expires_at: habis,
          config: publicConfig(cfg),
          progress: { score: Number(existing.score), correct_count: Number(existing.correct_count), wrong_count: Number(existing.wrong_count), stars_collected: Number(existing.stars_collected), answered_ids: Object.keys(answered) },
        });
      }
      return json({ error: 'closed', detail: 'Sesi di perangkat ini sudah berakhir.' }, 410);
    }
    const nama = sebaris(b.nama, 60).replace(/[<>"'`]/g, '');
    if (nama.length < 2) return bad('Nama minimal 2 huruf.');
    const kelas = sebaris(b.kelas, 30).replace(/[<>"'`]/g, '');
    const ownerEnt = await entitlement(env, String(link.uid));
    if (ownerEnt.suspended) return json({ error: 'closed', detail: 'Tautan tidak dapat menerima murid saat ini.' }, 403);
    const owner = resolveTiers(ownerEnt);
    const ownerLimit = mergeLimits(await getLimits(env), owner.tiers);
    if (ownerLimit.links <= 0 || !genresOf(JSON.stringify(cfg)).every(g => ownerLimit.genres.includes(g))) {
      return json({ error: 'closed', detail: 'Paket guru tidak lagi mencakup tautan tugas ini.' }, 410);
    }
    const usage = await usageOf(env, String(link.uid));
    if (usedSessions(usage) >= ownerLimit.monthly_sessions) {
      return json({ error: 'quota', detail: 'Kuota sesi bulanan guru sudah habis. Hubungi guru.' }, 409);
    }
    const burst = await env.DB.prepare('SELECT COUNT(*) AS n FROM edu_game_link_sessions WHERE link_id = ? AND started_at >= ?').bind(String(link.id), new Date(Date.now() - 60_000).toISOString()).first<Row>();
    if (Number(burst?.n || 0) >= LINK_BURST_PER_MIN) {
      return json({ error: 'rate', detail: 'Terlalu banyak murid masuk bersamaan. Coba lagi sebentar lagi.' }, 429, { 'Retry-After': '20' });
    }
    const seat = await env.DB.prepare("UPDATE edu_game_links SET sessions_count = sessions_count + 1 WHERE id = ? AND status = 'active' AND expires_at > ? AND sessions_count < max_sessions").bind(String(link.id), now).run();
    if (!seat.meta.changes) return json({ error: 'full', detail: `Batas ${Number(link.max_sessions)} murid untuk tautan ini sudah tercapai.` }, 409);
    const sessionId = uuid();
    try {
      await env.DB.prepare('INSERT INTO edu_game_link_sessions (id, link_id, uid, client_key, player_name, class_name, token_hash, status, answered_json, max_score, missions_total, started_at, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(sessionId, String(link.id), String(link.uid), clientKey, nama, kelas, tokenHash, 'running', '{}', maxScoreOf(cfg), totalTasksOf(cfg), now, exp).run();
    } catch (err) {
      await env.DB.prepare('UPDATE edu_game_links SET sessions_count = MAX(0, sessions_count - 1) WHERE id = ?').bind(String(link.id)).run().catch(() => undefined);
      if (/UNIQUE/i.test(err instanceof Error ? err.message : String(err))) return json({ error: 'busy', detail: 'Sesi sedang dibuat. Tekan Mulai sekali lagi.' }, 409);
      throw err;
    }
    return json({
      resumed: false,
      sessionToken: token,
      title: String(link.title),
      player_name: nama,
      expires_at: exp,
      config: publicConfig(cfg),
      progress: { score: 0, correct_count: 0, wrong_count: 0, stars_collected: 0, answered_ids: [] },
    }, 201);
  }

  if (action === 'progress') {
    const auth = req.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!SESSION_TOKEN_RE.test(token)) return json({ error: 'unauthorized', detail: 'Token sesi tidak valid.' }, 401);
    const b = await readJson(req, 2048);
    if (!b) return bad('Payload tidak valid.');
    const sess = await env.DB.prepare('SELECT * FROM edu_game_link_sessions WHERE token_hash = ?').bind(await sha256(token)).first<Row>();
    if (!sess) return json({ error: 'unauthorized', detail: 'Sesi tidak ditemukan. Buka ulang tautan dari guru.' }, 401);
    if (String(sess.status) === 'completed') {
      if (b.type === 'finish') return json({ ok: true, already: true, ...linkResult(sess) });
      const sent = JSON.parse(String(sess.answered_json || '{}')) as Answered;
      const doneCfg = (b.type === 'answer' && sent[clip(b.missionId, 32)]) || (b.type === 'sort' && sent[clip(b.itemId, 32)]) ? await linkForProgress(env, String(sess.link_id)) : null;
      if (doneCfg) {
        const again = gradeStep(doneCfg, sent, { score: 0, correct: 0, wrong: 0, stars: 0 }, b);
        if (again.already) return json({ ok: true, already: true, ...linkResult(sess), feedback: again.already });
      }
      return json({ error: 'done', detail: 'Permainan ini sudah selesai dan nilainya tersimpan.' }, 409);
    }
    if (String(sess.status) !== 'running' || Date.parse(String(sess.expires_at)) < Date.now()) return json({ error: 'closed', detail: 'Sesi ini sudah lama terbuka. Buka lagi tautan tugas dari guru untuk melanjutkan. Jawaban yang sudah terkirim tetap tersimpan.' }, 410);
    const cfg = await linkForProgress(env, String(sess.link_id));
    if (!cfg) return json({ error: 'closed', detail: 'Guru sudah menutup tautan ini.' }, 410);
    const answered = JSON.parse(String(sess.answered_json || '{}')) as Answered;
    const st: GradeState = { score: Number(sess.score), correct: Number(sess.correct_count), wrong: Number(sess.wrong_count), stars: Number(sess.stars_collected) };
    const step = gradeStep(cfg, answered, st, b, String(sess.started_at));
    if (!step.already) catatBantuan(answered, b.bantuan);
    if (step.err) return bad(step.err);
    const maxAllowed = maxScoreOf(cfg);
    const totalTasks = totalTasksOf(cfg);
    if (step.already) {
      return json({ already: true, correct: step.already.correct, score: st.score, max_score: maxAllowed, correct_count: st.correct, wrong_count: st.wrong, missions_done: Object.keys(answered).length, missions_total: totalTasks, feedback: step.already });
    }
    if (b.type !== 'race' && b.place !== undefined) gradeStep(cfg, answered, st, { type: 'race', place: b.place }, String(sess.started_at));
    st.score = Math.max(0, Math.min(maxAllowed, st.score));
    const now = nowIso();
    if (b.type === 'finish' || (b.type === 'answer' && b.finish === true && Object.keys(answered).length >= totalTasks)) {
      const sec = Math.max(1, Math.min(10_800, Math.round((Date.now() - Date.parse(String(sess.started_at))) / 1000)));
      const done = await env.DB.prepare("UPDATE edu_game_link_sessions SET answered_json = ?, score = ?, correct_count = ?, wrong_count = ?, stars_collected = ?, status = 'completed', finished_at = ?, duration_sec = ? WHERE id = ? AND status = 'running'")
        .bind(JSON.stringify(answered), st.score, st.correct, st.wrong, st.stars, now, sec, String(sess.id)).run();
      if (done.meta.changes) await env.DB.prepare('UPDATE edu_game_links SET results_count = results_count + 1 WHERE id = ?').bind(String(sess.link_id)).run();
      const fresh = await env.DB.prepare('SELECT * FROM edu_game_link_sessions WHERE id = ?').bind(String(sess.id)).first<Row>();
      return json({ ok: true, already: !done.meta.changes, ...linkResult(fresh || sess), ...(step.feedback ? { feedback: step.feedback } : {}) });
    }
    const upd = await env.DB.prepare("UPDATE edu_game_link_sessions SET answered_json = ?, score = ?, correct_count = ?, wrong_count = ?, stars_collected = ? WHERE id = ? AND status = 'running' AND answered_json = ? AND score = ? AND stars_collected = ?")
      .bind(JSON.stringify(answered), st.score, st.correct, st.wrong, st.stars, String(sess.id), String(sess.answered_json || '{}'), Number(sess.score), Number(sess.stars_collected)).run();
    if (!upd.meta.changes) return BUSY();
    return json({ ok: true, score: st.score, max_score: maxAllowed, correct_count: st.correct, wrong_count: st.wrong, missions_done: Object.keys(answered).length, missions_total: totalTasks, stars_collected: st.stars, feedback: step.feedback || null });
  }

  return json({ error: 'notfound' }, 404);
}

const ROOM_TTL_MS = 5_000;
const roomCache = new Map<string, { at: number; room: Row | null; cfg: GameConfig | null }>();
async function roomForProgress(env: Env, codeHash: string): Promise<{ room: Row | null; cfg: GameConfig } | null> {
  const hit = roomCache.get(codeHash);
  if (hit && Date.now() - hit.at < ROOM_TTL_MS) return hit.room && hit.cfg ? { room: hit.room, cfg: hit.cfg } : null;
  const room = await env.DB.prepare('SELECT id, game_id, uid, status, expires_at, config_snapshot FROM edu_game_rooms WHERE code_hash = ?').bind(codeHash).first<Row>();
  let cfg: GameConfig | null = null;
  if (room) { cfg = JSON.parse(String(room.config_snapshot)) as GameConfig; delete room.config_snapshot; }
  if (roomCache.size > 500) roomCache.clear();
  roomCache.set(codeHash, { at: Date.now(), room, cfg });
  return room && cfg ? { room, cfg } : null;
}

const PUBLIC_ROOM_PARTS = new Set(['', 'join', 'heartbeat', 'progress', 'snapshot']);
const BUSY = () => json({ error: 'busy', detail: 'Jawaban sedang diproses. Coba lagi.' }, 409);

export async function handleGame(req: Request, env: Env, path: string): Promise<Response> {
  const seg = path.replace(/^\/api\/game\/?/, '').split('/').filter(Boolean);
  const isPublic = seg[0] === 't' || (seg[0] === 'rooms' && !!seg[1] && ROOM_CODE_RE.test(seg[1].toUpperCase()) && PUBLIC_ROOM_PARTS.has(seg[2] || '') && seg.length <= 3);
  if (isPublic && missBlocked(req)) return missResponse();
  const res = await routeGame(req, env, path);
  if (isPublic && (res.status === 404 || res.status === 401 || res.headers.get('X-Miss') === '1')) await noteMiss(env, req);
  return res;
}

async function routeGame(req: Request, env: Env, path: string): Promise<Response> {
  if (!(await moduleEnabled(env))) return json({ error: 'disabled', detail: 'Modul Game Studio sedang dinonaktifkan sementara.' }, 503);
  const method = req.method;
  const seg = path.replace(/^\/api\/game\/?/, '').split('/').filter(Boolean);
  const ip = clientIp(req);
  const isLink = seg[0] === 't';
  const roomPart = seg[0] === 'rooms' && seg[1] && ROOM_CODE_RE.test(seg[1].toUpperCase()) ? seg[2] || '' : null;
  const bearer = (req.headers.get('Authorization') || '').startsWith('Bearer ') ? (req.headers.get('Authorization') || '').slice(7).trim() : '';
  let gate = isLink ? env.RATE_LIMITER_COLLECT : env.RATE_LIMITER_PUBLIC;
  let gateKey = `${isLink ? 'gamet' : 'game'}:${ip}`;
  if (roomPart !== null && method === 'POST' && (roomPart === 'heartbeat' || roomPart === 'progress') && bearer.length >= 24 && env.RATE_LIMITER_GAME_TOKEN) {
    gate = env.RATE_LIMITER_GAME_TOKEN;
    gateKey = `gametok:${await sha256(bearer)}`;
  } else if (roomPart !== null && ((method === 'POST' && roomPart === 'join') || (method === 'GET' && (roomPart === '' || roomPart === 'snapshot'))) && env.RATE_LIMITER_GAME_ROOM) {
    gate = env.RATE_LIMITER_GAME_ROOM;
    gateKey = `gameroom:${seg[1].toUpperCase()}`;
  }
  if (gate && !(await gate.limit({ key: gateKey })).success) {
    return json({ error: 'rate', detail: 'Terlalu banyak permintaan. Tunggu sebentar.' }, 429, { 'Retry-After': '30' });
  }
  if (isLink) {
    if (method !== 'POST' || !['info', 'start', 'progress'].includes(seg[1] || '') || seg.length !== 2) return json({ error: 'notfound' }, 404);
    return handleLinkPublic(req, env, seg[1], ip);
  }

  if (seg[0] === 'catalog' && method === 'GET') {
    const setting = await env.DB.prepare('SELECT value_json FROM edu_game_settings WHERE key = ?').bind('enabled_genres').first<Row>().catch(() => null);
    let enabledSet = new Set(['platform', 'sort-match', 'mystery-escape', 'quiz-racing', 'mystery-island-3d', 'kart-racing']);
    if (setting?.value_json) {
      try {
        const parsed = JSON.parse(String(setting.value_json));
        if (Array.isArray(parsed)) enabledSet = new Set(parsed.map(String));
      } catch {
        enabledSet = new Set(['platform', 'sort-match', 'mystery-escape', 'quiz-racing', 'mystery-island-3d', 'kart-racing']);
      }
    }
    const genres = [
      { id: 'platform', name: 'Adventure Quest', enabled: enabledSet.has('platform'), is3d: false },
      { id: 'sort-match', name: 'Sort & Match', enabled: enabledSet.has('sort-match'), is3d: false },
      { id: 'mystery-escape', name: 'Mystery Escape', enabled: enabledSet.has('mystery-escape'), is3d: false },
      { id: 'quiz-racing', name: 'Quiz Racing', enabled: enabledSet.has('quiz-racing'), is3d: false },
      { id: 'mystery-island-3d', name: 'Mystery Island 3D', enabled: enabledSet.has('mystery-island-3d'), is3d: true },
      { id: 'kart-racing', name: 'Rutusdev Kart Racing', enabled: enabledSet.has('kart-racing'), is3d: false },
    ];
    return json({ genres });
  }

  if (seg[0] === 'templates' && method === 'GET') {
    const r = await env.DB.prepare('SELECT id, name, description, theme, tier, config_json, version FROM edu_game_templates WHERE active = 1 ORDER BY sort_order, name').all<Row>();
    const templates = (r.results || []).map(row => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description),
      theme: String(row.theme),
      tier: String(row.tier),
      version: Number(row.version || 1),
      config: sanitizeTemplateConfig(String(row.config_json || '{}'), String(row.theme || 'hutan')),
    }));
    return json({ templates });
  }

  if (seg[0] === 'rooms' && seg[1] && seg[2] === 'join' && method === 'POST') {
    const code = seg[1].toUpperCase();
    if (!ROOM_CODE_RE.test(code)) return bad('Kode ruang tidak valid.');
    const b = await readJson(req, 1024);
    const codeHash = await sha256(code);
    const room = await env.DB.prepare('SELECT * FROM edu_game_rooms WHERE code_hash = ?').bind(codeHash).first<Row>();
    if (!room) return json({ error: 'notfound', detail: 'Kode ruang tidak ditemukan.' }, 404);
    if (String(room.status) === 'closed' || String(room.status) === 'finished' || Date.parse(String(room.expires_at)) < Date.now()) {
      return json({ error: 'closed', detail: 'Ruang sudah ditutup atau kedaluwarsa.' }, 410);
    }
    const cfg = JSON.parse(String(room.config_snapshot)) as GameConfig;
    const now = nowIso();
    const resumeRaw = clip(b?.resumeToken, 128);
    if (resumeRaw.length >= 24) {
      const resumeHash = await sha256(resumeRaw);
      const existing = await env.DB.prepare('SELECT * FROM edu_game_participants WHERE room_id = ? AND token_hash = ?').bind(String(room.id), resumeHash).first<Row>();
      if (existing && String(existing.status) !== 'kicked') {
        const existingSess = await env.DB.prepare('SELECT * FROM edu_game_sessions WHERE room_id = ? AND token_hash = ?').bind(String(room.id), resumeHash).first<Row>();
        await env.DB.prepare('UPDATE edu_game_participants SET last_seen_at = ? WHERE id = ?').bind(now, String(existing.id)).run();
        const answered = existingSess ? JSON.parse(String(existingSess.answered_json || '{}')) : {};
        return json({
          resumed: true,
          token: resumeRaw,
          participantId: String(existing.id),
          sessionId: existingSess ? String(existingSess.id) : '',
          room: { code, title: String(room.title), status: String(room.status), duration_min: Number(room.duration_min), expires_at: String(room.expires_at) },
          progress: {
            score: Number(existingSess?.score ?? existing.score ?? 0),
            correct_count: Number(existingSess?.correct_count ?? existing.correct_count ?? 0),
            wrong_count: Number(existingSess?.wrong_count ?? existing.wrong_count ?? 0),
            stars_collected: Number(existingSess?.stars_collected ?? 0),
            answered_ids: Object.keys(answered),
          },
          config: publicConfig(cfg),
        });
      }
    }
    const nickname = sebaris(b?.nickname, 32).replace(/[<>"'`]/g, '');
    if (nickname.length < 2) return bad('Nama panggilan minimal 2 karakter.');
    const avatar = AVATARS.has(String(b?.avatar || '')) ? String(b?.avatar) : 'penjelajah';
    const ownerEnt = await entitlement(env, String(room.uid));
    if (ownerEnt.suspended) return json({ error: 'closed', detail: 'Ruang tidak dapat menerima peserta saat ini.' }, 403);
    const owner = resolveTiers(ownerEnt);
    const ownerLimit = mergeLimits(await getLimits(env), owner.tiers);
    if (!ownerLimit.multiplayer) return json({ error: 'closed', detail: 'Paket pemilik ruang tidak lagi mencakup ruang kelas.' }, 410);
    const usage = await usageOf(env, String(room.uid));
    if (usedSessions(usage) >= ownerLimit.monthly_sessions) {
      return json({ error: 'quota', detail: `Kuota sesi bulanan pemilik ruang (${ownerLimit.monthly_sessions}) sudah habis.` }, 409);
    }
    const activeCutoff = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString();
    const maxSeat = Math.min(Number(room.max_players), ownerLimit.max_players > 0 ? ownerLimit.max_players : Number(room.max_players));
    const participantId = uuid();
    const sessionId = uuid();
    const token = rid(40);
    const tokenHash = await sha256(token);
    const reserve = await env.DB.prepare(
      "INSERT INTO edu_game_participants (id, room_id, nickname, token_hash, avatar, status, score, missions_done, missions_total, correct_count, wrong_count, joined_at, last_seen_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM edu_game_participants WHERE room_id = ? AND status = 'active' AND last_seen_at >= ?) < ?",
    ).bind(participantId, String(room.id), nickname, tokenHash, avatar, 'active', 0, 0, totalTasksOf(cfg), 0, 0, now, now, String(room.id), activeCutoff, maxSeat).run();
    if (!reserve.meta.changes) {
      return json({ error: 'full', detail: `Kapasitas aktif ruang penuh (${maxSeat} murid).` }, 409);
    }
    try {
      await env.DB.prepare('INSERT INTO edu_game_sessions (id, game_id, room_id, uid, mode, player_id, player_name, token_hash, status, answered_json, score, correct_count, wrong_count, stars_collected, started_at, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(sessionId, String(room.game_id), String(room.id), String(room.uid), 'class', participantId, nickname, tokenHash, 'running', '{}', 0, 0, 0, 0, now, String(room.expires_at)).run();
    } catch (err) {
      await env.DB.prepare('DELETE FROM edu_game_participants WHERE id = ?').bind(participantId).run().catch(() => undefined);
      throw err;
    }
    return json({
      resumed: false,
      token,
      participantId,
      sessionId,
      room: { code, title: String(room.title), status: String(room.status), duration_min: Number(room.duration_min), expires_at: String(room.expires_at) },
      progress: { score: 0, correct_count: 0, wrong_count: 0, stars_collected: 0, answered_ids: [] },
      config: publicConfig(cfg),
    }, 201);
  }

  if (seg[0] === 'rooms' && seg[1] && seg[2] === 'heartbeat' && method === 'POST') {
    const code = seg[1].toUpperCase();
    if (!ROOM_CODE_RE.test(code)) return bad('Kode ruang tidak valid.');
    const auth = req.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (token.length < 24) return json({ error: 'unauthorized', detail: 'Token murid tidak valid.' }, 401);
    const codeHash = await sha256(code);
    const beatAt = nowIso();
    const fast = await env.DB.prepare("UPDATE edu_game_participants SET last_seen_at = ? WHERE token_hash = ? AND status != 'kicked' AND room_id = (SELECT id FROM edu_game_rooms WHERE code_hash = ? AND status NOT IN ('closed', 'finished') AND expires_at > ?)")
      .bind(beatAt, await sha256(token), codeHash, beatAt).run();
    if (fast.meta.changes) return json({ ok: true });
    const room = await env.DB.prepare('SELECT id, status, expires_at FROM edu_game_rooms WHERE code_hash = ?').bind(codeHash).first<Row>();
    if (!room) return json({ error: 'notfound', detail: 'Ruang tidak ditemukan.' }, 404);
    const expired = Date.parse(String(room.expires_at)) < Date.now();
    const roomStatus = expired && String(room.status) !== 'closed' ? 'finished' : String(room.status);
    if (roomStatus === 'closed' || roomStatus === 'finished') return json({ error: 'closed', status: roomStatus, detail: 'Ruang sudah ditutup atau kedaluwarsa.' }, 410);
    const tokenHash = await sha256(token);
    const p = await env.DB.prepare('SELECT id, status FROM edu_game_participants WHERE room_id = ? AND token_hash = ?').bind(String(room.id), tokenHash).first<Row>();
    if (!p || String(p.status) === 'kicked') return json({ error: 'unauthorized', detail: 'Peserta dikeluarkan atau tidak terdaftar.' }, 401);
    await env.DB.prepare('UPDATE edu_game_participants SET last_seen_at = ? WHERE id = ?').bind(nowIso(), String(p.id)).run();
    return json({ ok: true, status: roomStatus, participant_status: String(p.status) });
  }

  if (seg[0] === 'rooms' && seg[1] && !seg[2] && method === 'GET') {
    const code = seg[1].toUpperCase();
    if (!ROOM_CODE_RE.test(code)) return bad('Kode ruang tidak valid.');
    const edge = typeof caches !== 'undefined' ? caches.default : null;
    const edgeKey = new Request(`https://cache.rutusdev.invalid/game/room/${code}`);
    const edgeHit = edge ? await edge.match(edgeKey).catch(() => undefined) : undefined;
    if (edgeHit) return edgeHit;
    const room = await env.DB.prepare('SELECT id, title, status, max_players, duration_min, expires_at, started_at, ended_at FROM edu_game_rooms WHERE code_hash = ?').bind(await sha256(code)).first<Row>();
    if (!room) {
      const miss = json({ error: 'notfound', detail: 'Kode ruang tidak ditemukan.' }, 404, { 'Cache-Control': 'public, max-age=0, s-maxage=20' });
      if (edge) await edge.put(edgeKey, miss.clone()).catch(() => undefined);
      return miss;
    }
    const activeCutoff = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString();
    const [cntAll, cntActive] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM edu_game_participants WHERE room_id = ? AND status != 'kicked'").bind(String(room.id)),
      env.DB.prepare("SELECT COUNT(*) AS n FROM edu_game_participants WHERE room_id = ? AND status = 'active' AND last_seen_at >= ?").bind(String(room.id), activeCutoff),
    ]);
    const infoRes = json({
      code,
      title: String(room.title),
      status: Date.parse(String(room.expires_at)) < Date.now() && room.status !== 'closed' ? 'finished' : String(room.status),
      players: Number((cntAll.results?.[0] as Row)?.n || 0),
      active_players: Number((cntActive.results?.[0] as Row)?.n || 0),
      max_players: Number(room.max_players),
      duration_min: Number(room.duration_min),
      expires_at: String(room.expires_at),
    }, 200, { 'Cache-Control': 'public, max-age=0, s-maxage=3' });
    if (edge) await edge.put(edgeKey, infoRes.clone()).catch(() => undefined);
    return infoRes;
  }

  if (seg[0] === 'rooms' && seg[1] && seg[2] === 'progress' && method === 'POST') {
    const code = seg[1].toUpperCase();
    if (!ROOM_CODE_RE.test(code)) return bad('Kode ruang tidak valid.');
    const auth = req.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (token.length < 24) return json({ error: 'unauthorized', detail: 'Token murid tidak valid.' }, 401);
    const tokenHash = await sha256(token);
    const b = await readJson(req, 4096);
    if (!b) return bad('Payload tidak valid.');
    const cached = await roomForProgress(env, await sha256(code));
    const room = cached?.room;
    if (!cached || !room || String(room.status) === 'closed' || Date.parse(String(room.expires_at)) < Date.now()) {
      return json({ error: 'closed', detail: 'Ruang sudah ditutup atau kedaluwarsa.' }, 410, room ? {} : { 'X-Miss': '1' });
    }
    const both = await env.DB.prepare('SELECT p.id AS p_id, p.status AS p_status, p.nickname AS p_nickname, s.id, s.answered_json, s.score, s.correct_count, s.wrong_count, s.stars_collected, s.status, s.started_at, s.finished_at FROM edu_game_participants p LEFT JOIN edu_game_sessions s ON s.room_id = p.room_id AND s.token_hash = p.token_hash WHERE p.room_id = ? AND p.token_hash = ?').bind(String(room.id), tokenHash).first<Row>();
    if (!both || String(both.p_status) === 'kicked') return json({ error: 'unauthorized', detail: 'Peserta tidak terdaftar di ruang ini.' }, 401);
    const p: Row = { id: both.p_id, status: both.p_status, nickname: both.p_nickname };
    if (!both.id) return json({ error: 'notfound', detail: 'Sesi tidak ditemukan.' }, 404);
    const sess: Row = both;
    const cfg = cached.cfg;
    const answered = JSON.parse(String(sess.answered_json || '{}')) as Record<string, { answerIndex: number; correct: boolean }>;
    let score = Number(sess.score || 0);
    let correctCount = Number(sess.correct_count || 0);
    let wrongCount = Number(sess.wrong_count || 0);
    let starsCollected = Number(sess.stars_collected || 0);
    let feedback: Row | null = null;
    const totalTasks = totalTasksOf(cfg);
    if (b.type === 'answer') {
      const mid = clip(b.missionId, 32);
      const ans = Number(b.answerIndex);
      const mission = cfg.missions.find(m => m.id === mid);
      if (!mission || !Number.isInteger(ans) || ans < 0 || ans >= mission.options.length) return bad('Jawaban tidak valid.');
      if (b.ulang === true) {
        if (!answered[mid]) return bad('Jawab soal ini dulu.');
        return json({ already: true, score, correct_count: correctCount, wrong_count: wrongCount, missions_done: Object.keys(answered).length, missions_total: totalTasks, feedback: umpanBalik(mid, ans === mission.correctIndex, mission.correctIndex, mission.explanation, 0, mission) });
      }
      if (answered[mid]) {
        return json({
          already: true,
          correct: answered[mid].correct,
          score,
          correct_count: correctCount,
          wrong_count: wrongCount,
          missions_done: Object.keys(answered).length,
          missions_total: totalTasks,
          feedback: umpanBalik(mid, answered[mid].correct, mission.correctIndex, mission.explanation, mission.points, mission),
        });
      }
      const ok = ans === mission.correctIndex;
      answered[mid] = { answerIndex: ans, correct: ok };
      if (ok) { score += mission.points; correctCount += 1; } else { wrongCount += 1; }
      feedback = umpanBalik(mid, ok, mission.correctIndex, mission.explanation, mission.points, mission);
    } else if (b.type === 'sort') {
      const itemId = clip(b.itemId, 32);
      const catIdx = Number(b.categoryIndex);
      const sortItems = Array.isArray(cfg.sortItems) ? cfg.sortItems : [];
      const fromCampaign = sortItems.some(it => it.id === itemId) ? null : campaignSortItem(cfg, itemId);
      const catCount = fromCampaign ? fromCampaign.catCount : Array.isArray(cfg.sortCategories) ? cfg.sortCategories.length : 0;
      const item = fromCampaign ? fromCampaign.item : sortItems.find(it => it.id === itemId);
      if (!item || !Number.isInteger(catIdx) || catIdx < 0 || catIdx >= Math.max(2, catCount)) return bad('Pengelompokan tidak valid.');
      if (b.ulang === true) {
        if (!answered[itemId]) return bad('Kelompokkan kartu ini dulu.');
        return json({ already: true, score, correct_count: correctCount, wrong_count: wrongCount, missions_done: Object.keys(answered).length, missions_total: totalTasks, feedback: umpanBalik(itemId, catIdx === item.categoryIndex, item.categoryIndex, item.explanation, 0) });
      }
      if (answered[itemId]) {
        return json({
          already: true,
          correct: answered[itemId].correct,
          score,
          correct_count: correctCount,
          wrong_count: wrongCount,
          missions_done: Object.keys(answered).length,
          missions_total: totalTasks,
          feedback: umpanBalik(itemId, answered[itemId].correct, item.categoryIndex, item.explanation, item.points),
        });
      }
      const ok = catIdx === item.categoryIndex;
      answered[itemId] = { answerIndex: catIdx, correct: ok };
      if (ok) { score += item.points; correctCount += 1; } else { wrongCount += 1; }
      feedback = umpanBalik(itemId, ok, item.categoryIndex, item.explanation, item.points);
    } else if (b.type === 'star') {
      const starCount = Math.max(0, Math.min(cfg.stars.length, Math.round(Number(b.starsCount) || 0)));
      if (starCount > starsCollected) {
        score += (starCount - starsCollected) * 10;
        starsCollected = starCount;
      }
    } else if (b.type === 'race') {
      const bonus = racePodiumBonus(cfg, b, String(sess.started_at), starsCollected);
      if (bonus > 0) {
        score += bonus;
        starsCollected = 1;
      }
    }
    catatBantuan(answered, b.bantuan);
    const maxAllowed = maxScoreOf(cfg);
    score = Math.max(0, Math.min(maxAllowed, score));
    const now = nowIso();
    const missionsDone = Object.keys(answered).length;
    const isFinish = b.type === 'finish';
    const nextJson = JSON.stringify(answered);
    const [sessUpd] = await env.DB.batch([
      env.DB.prepare('UPDATE edu_game_sessions SET answered_json = ?, score = ?, correct_count = ?, wrong_count = ?, stars_collected = ?, status = ?, finished_at = ? WHERE id = ? AND answered_json = ? AND score = ? AND stars_collected = ?')
        .bind(nextJson, score, correctCount, wrongCount, starsCollected, isFinish ? 'completed' : String(sess.status), isFinish ? now : sess.finished_at, String(sess.id), String(sess.answered_json || '{}'), Number(sess.score || 0), Number(sess.stars_collected || 0)),
      env.DB.prepare('UPDATE edu_game_participants SET score = ?, missions_done = ?, correct_count = ?, wrong_count = ?, status = ?, last_seen_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM edu_game_sessions WHERE id = ? AND answered_json = ? AND score = ?)')
        .bind(score, missionsDone, correctCount, wrongCount, isFinish ? 'finished' : String(p.status), now, String(p.id), String(sess.id), nextJson, score),
    ]);
    if (!sessUpd.meta.changes) return BUSY();
    const kosong = String(sess.answered_json || '{}') === '{}' && !Number(sess.score) && !Number(sess.stars_collected) && String(sess.status) === 'running';
    if (kosong && (isFinish || missionsDone > 0 || score > 0 || starsCollected > 0)) await bumpUsage(env, String(room.uid), 'class_sessions');
    if (isFinish) {
      const sec = Math.max(1, Math.min(7200, Math.round((Date.now() - Date.parse(String(sess.started_at))) / 1000)));
      await env.DB.prepare('INSERT INTO edu_game_results (id, game_id, room_id, session_id, uid, mode, player_name, score, max_score, correct_count, wrong_count, missions_done, missions_total, duration_sec, completed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET score = excluded.score, correct_count = excluded.correct_count, wrong_count = excluded.wrong_count, missions_done = excluded.missions_done, duration_sec = excluded.duration_sec, completed_at = excluded.completed_at')
        .bind(uuid(), String(room.game_id), String(room.id), String(sess.id), String(room.uid), 'class', String(p.nickname), score, maxAllowed, correctCount, wrongCount, missionsDone, totalTasks, sec, now).run();
    }
    return json({ ok: true, score, max_score: maxAllowed, correct_count: correctCount, wrong_count: wrongCount, missions_done: missionsDone, missions_total: totalTasks, stars_collected: starsCollected, feedback });
  }

  if (seg[0] === 'rooms' && seg[1] && seg[2] === 'snapshot' && method === 'GET') {
    const code = seg[1].toUpperCase();
    if (!ROOM_CODE_RE.test(code)) return bad('Kode ruang tidak valid.');
    const room = await env.DB.prepare('SELECT id, title, status, max_players, duration_min, expires_at, started_at, ended_at FROM edu_game_rooms WHERE code_hash = ?').bind(await sha256(code)).first<Row>();
    if (!room) return json({ error: 'notfound', detail: 'Ruang tidak ditemukan.' }, 404);
    const activeCutoff = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString();
    const list = await env.DB.prepare("SELECT id, nickname, avatar, status, score, missions_done, missions_total, correct_count, wrong_count, last_seen_at FROM edu_game_participants WHERE room_id = ? AND status != 'kicked' ORDER BY score DESC, missions_done DESC, joined_at ASC LIMIT 100").bind(String(room.id)).all<Row>();
    const rows = list.results || [];
    const activePlayers = rows.filter(x => String(x.status) === 'active' && String(x.last_seen_at || '') >= activeCutoff).length;
    const avgPct = rows.length
      ? Math.round(rows.reduce((sum, x) => sum + (Number(x.missions_total) > 0 ? Number(x.missions_done) / Number(x.missions_total) : 0), 0) / rows.length * 100)
      : 0;
    return json({
      code,
      title: String(room.title),
      status: Date.parse(String(room.expires_at)) < Date.now() && String(room.status) !== 'closed' ? 'finished' : String(room.status),
      max_players: Number(room.max_players),
      player_count: rows.length,
      active_players: activePlayers,
      progress_pct: avgPct,
      leaderboard: rows.map((r, i) => ({
        rank: i + 1,
        id: String(r.id),
        nickname: String(r.nickname),
        avatar: String(r.avatar),
        status: String(r.status),
        score: Number(r.score),
        missions_done: Number(r.missions_done),
        missions_total: Number(r.missions_total),
        correct_count: Number(r.correct_count),
        wrong_count: Number(r.wrong_count),
        last_seen_at: String(r.last_seen_at || ''),
      })),
    });
  }

  const user = await eduUser(req, env);
  if (!user) return json({ error: 'unauthorized', detail: 'Silakan masuk di halaman Akun Rutusdev Edu terlebih dahulu.' }, 401);
  const ent = await entitlement(env, user.uid);
  if (ent.suspended) return json({ error: 'suspended', detail: 'Akun sedang ditangguhkan.' }, 403);
  const resolved = resolveTiers(ent);
  const tier = resolved.tier;
  const limit: TierLimit = mergeLimits(await getLimits(env), resolved.tiers);

  if (tier === 'free' && method !== 'GET') {
    return json({ error: 'upgrade', detail: 'Paket Free Game Studio berjalan di peramban tanpa server. Buka Game Studio tanpa masuk akun, atau aktifkan Paket PRO untuk menyimpan game di server.' }, 402);
  }

  if (seg[0] === 'me' && method === 'GET') {
    const usage = await usageOf(env, user.uid);
    const activeGames = await env.DB.prepare("SELECT COUNT(*) AS n FROM edu_games WHERE uid = ? AND status != 'archived'").bind(user.uid).first<Row>();
    const classQuota = limit.multiplayer ? await classQuotaOf(env, user.uid, limit) : null;
    return json({ tier, tier_name: TIER_NAME[tier], limits: limit, usage, active_games: Number(activeGames?.n || 0), class_quota: classQuota });
  }

  if (seg[0] === 'games' && !seg[1] && method === 'GET') {
    const r = await env.DB.prepare("SELECT id, template_id, title, subject, class_name, instructions, theme, duration_min, config_json, status, created_at, updated_at FROM edu_games WHERE uid = ? AND status != 'archived' ORDER BY updated_at DESC LIMIT 50").bind(user.uid).all<Row>();
    return json({ games: r.results || [] });
  }

  if (seg[0] === 'games' && !seg[1] && method === 'POST') {
    const b = await readJson(req, MAX_CONFIG_BYTES + 4096);
    if (!b) return bad('Payload permainan tidak valid.');
    const cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM edu_games WHERE uid = ? AND status != 'archived'").bind(user.uid).first<Row>();
    if (Number(cnt?.n || 0) >= limit.games) return json({ error: 'quota', detail: `Batas ${limit.games} game aktif untuk ${TIER_NAME[tier]} tercapai.` }, 409);
    const title = clip(b.title, 80);
    if (title.length < 3) return bad('Judul permainan minimal 3 karakter.');
    const templateId = clip(b.template_id, 40) || 'tpl-hutan';
    const tpl = await env.DB.prepare('SELECT id, theme, tier FROM edu_game_templates WHERE id = ? AND active = 1').bind(templateId).first<Row>();
    if (!tpl) return bad('Template tidak tersedia.');
    const clean = sanitizeConfig(b.config, String(tpl.theme));
    if (!clean.ok) return bad(clean.err);
    const deniedNew = anyGenreDenied(limit, tier, clean.rawJson);
    if (deniedNew) return deniedNew;
    const id = uuid();
    const now = nowIso();
    const buat = await env.DB.prepare("INSERT INTO edu_games (id, uid, template_id, title, subject, class_name, instructions, theme, duration_min, config_json, status, created_at, updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM edu_games WHERE uid = ? AND status != 'archived') < ?")
      .bind(id, user.uid, templateId, title, clip(b.subject, 50) || 'Umum', clip(b.class_name, 30), clip(b.instructions, 300), clean.cfg.theme, Math.max(5, Math.min(90, Math.round(Number(b.duration_min) || 15))), clean.rawJson, b.status === 'draft' ? 'draft' : 'published', now, now, user.uid, limit.games).run();
    if (!buat.meta.changes) return json({ error: 'quota', detail: `Batas ${limit.games} game aktif untuk ${TIER_NAME[tier]} tercapai.` }, 409);
    return json({ id, ok: true }, 201);
  }

  if (seg[0] === 'games' && seg[1] && method === 'PUT') {
    const b = await readJson(req, MAX_CONFIG_BYTES + 4096);
    if (!b) return bad('Payload tidak valid.');
    const cur = await env.DB.prepare('SELECT id, theme FROM edu_games WHERE id = ? AND uid = ?').bind(seg[1], user.uid).first<Row>();
    if (!cur) return json({ error: 'notfound', detail: 'Permainan tidak ditemukan.' }, 404);
    const clean = sanitizeConfig(b.config, String(cur.theme));
    if (!clean.ok) return bad(clean.err);
    const deniedEdit = anyGenreDenied(limit, tier, clean.rawJson);
    if (deniedEdit) return deniedEdit;
    await env.DB.prepare('UPDATE edu_games SET title = ?, subject = ?, class_name = ?, instructions = ?, theme = ?, duration_min = ?, config_json = ?, status = ?, updated_at = ? WHERE id = ? AND uid = ?')
      .bind(clip(b.title, 80) || 'Game', clip(b.subject, 50) || 'Umum', clip(b.class_name, 30), clip(b.instructions, 300), clean.cfg.theme, Math.max(5, Math.min(90, Math.round(Number(b.duration_min) || 15))), clean.rawJson, b.status === 'draft' ? 'draft' : 'published', nowIso(), seg[1], user.uid).run();
    return json({ ok: true });
  }

  if (seg[0] === 'games' && seg[1] && method === 'DELETE') {
    const r = await env.DB.prepare("UPDATE edu_games SET status = 'archived', updated_at = ? WHERE id = ? AND uid = ?").bind(nowIso(), seg[1], user.uid).run();
    if (!r.meta.changes) return json({ error: 'notfound', detail: 'Permainan tidak ditemukan.' }, 404);
    return json({ ok: true });
  }

  if (seg[0] === 'solo' && seg[1] === 'start' && method === 'POST') {
    const b = await readJson(req, 1024);
    const game = await env.DB.prepare("SELECT * FROM edu_games WHERE id = ? AND uid = ? AND status != 'archived'").bind(clip(b?.gameId, 64), user.uid).first<Row>();
    if (!game) return json({ error: 'notfound', detail: 'Permainan tidak ditemukan.' }, 404);
    const deniedPlay = anyGenreDenied(limit, tier, String(game.config_json));
    if (deniedPlay) return deniedPlay;
    const usage = await usageOf(env, user.uid);
    if (usedSessions(usage) >= limit.monthly_sessions) {
      return json({ error: 'quota', detail: `Kuota ${limit.monthly_sessions} sesi permainan bulan ini sudah habis.` }, 409);
    }
    const cfg = JSON.parse(String(game.config_json)) as GameConfig;
    const sessionId = uuid();
    const now = nowIso();
    const exp = new Date(Date.now() + 2 * 3600_000).toISOString();
    await env.DB.prepare('INSERT INTO edu_game_sessions (id, game_id, room_id, uid, mode, player_id, player_name, status, answered_json, score, correct_count, wrong_count, stars_collected, started_at, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(sessionId, String(game.id), null, user.uid, 'solo', null, sebaris(b?.playerName, 32) || 'Latihan Guru', 'running', '{}', 0, 0, 0, 0, now, exp).run();
    await bumpUsage(env, user.uid, 'solo_sessions');
    return json({ sessionId, config: publicConfig(cfg) }, 201);
  }

  if (seg[0] === 'solo' && seg[1] && seg[2] === 'progress' && method === 'POST') {
    const sess = await env.DB.prepare("SELECT * FROM edu_game_sessions WHERE id = ? AND uid = ? AND mode = 'solo'").bind(clip(seg[1], 64), user.uid).first<Row>();
    if (!sess) return json({ error: 'notfound', detail: 'Sesi solo tidak ditemukan.' }, 404);
    const game = await env.DB.prepare('SELECT id, config_json FROM edu_games WHERE id = ?').bind(String(sess.game_id)).first<Row>();
    if (!game) return json({ error: 'notfound', detail: 'Permainan tidak ditemukan.' }, 404);
    const b = await readJson(req, 4096);
    if (!b) return bad('Payload tidak valid.');
    const cfg = JSON.parse(String(game.config_json)) as GameConfig;
    const answered = JSON.parse(String(sess.answered_json || '{}')) as Record<string, { answerIndex: number; correct: boolean }>;
    let score = Number(sess.score || 0);
    let correctCount = Number(sess.correct_count || 0);
    let wrongCount = Number(sess.wrong_count || 0);
    let starsCollected = Number(sess.stars_collected || 0);
    let feedback: Row | null = null;
    const totalTasks = totalTasksOf(cfg);
    if (b.type === 'answer') {
      const mid = clip(b.missionId, 32);
      const ans = Number(b.answerIndex);
      const mission = cfg.missions.find(m => m.id === mid);
      if (!mission || !Number.isInteger(ans) || ans < 0 || ans >= mission.options.length) return bad('Jawaban tidak valid.');
      if (b.ulang === true) {
        if (!answered[mid]) return bad('Jawab soal ini dulu.');
        return json({ already: true, score, correct_count: correctCount, wrong_count: wrongCount, missions_done: Object.keys(answered).length, missions_total: totalTasks, feedback: umpanBalik(mid, ans === mission.correctIndex, mission.correctIndex, mission.explanation, 0, mission) });
      }
      if (answered[mid]) return json({ already: true, correct: answered[mid].correct, score, correct_count: correctCount, wrong_count: wrongCount });
      const ok = ans === mission.correctIndex;
      answered[mid] = { answerIndex: ans, correct: ok };
      if (ok) { score += mission.points; correctCount += 1; } else { wrongCount += 1; }
      feedback = umpanBalik(mid, ok, mission.correctIndex, mission.explanation, mission.points, mission);
    } else if (b.type === 'sort') {
      const itemId = clip(b.itemId, 32);
      const catIdx = Number(b.categoryIndex);
      const sortItems = Array.isArray(cfg.sortItems) ? cfg.sortItems : [];
      const fromCampaign = sortItems.some(it => it.id === itemId) ? null : campaignSortItem(cfg, itemId);
      const catCount = fromCampaign ? fromCampaign.catCount : Array.isArray(cfg.sortCategories) ? cfg.sortCategories.length : 0;
      const item = fromCampaign ? fromCampaign.item : sortItems.find(it => it.id === itemId);
      if (!item || !Number.isInteger(catIdx) || catIdx < 0 || catIdx >= Math.max(2, catCount)) return bad('Pengelompokan tidak valid.');
      if (b.ulang === true) {
        if (!answered[itemId]) return bad('Kelompokkan kartu ini dulu.');
        return json({ already: true, score, correct_count: correctCount, wrong_count: wrongCount, missions_done: Object.keys(answered).length, missions_total: totalTasks, feedback: umpanBalik(itemId, catIdx === item.categoryIndex, item.categoryIndex, item.explanation, 0) });
      }
      if (answered[itemId]) return json({ already: true, correct: answered[itemId].correct, score, correct_count: correctCount, wrong_count: wrongCount });
      const ok = catIdx === item.categoryIndex;
      answered[itemId] = { answerIndex: catIdx, correct: ok };
      if (ok) { score += item.points; correctCount += 1; } else { wrongCount += 1; }
      feedback = umpanBalik(itemId, ok, item.categoryIndex, item.explanation, item.points);
    } else if (b.type === 'star') {
      const starCount = Math.max(0, Math.min(cfg.stars.length, Math.round(Number(b.starsCount) || 0)));
      if (starCount > starsCollected) {
        score += (starCount - starsCollected) * 10;
        starsCollected = starCount;
      }
    } else if (b.type === 'race') {
      const bonus = racePodiumBonus(cfg, b, String(sess.started_at), starsCollected);
      if (bonus > 0) {
        score += bonus;
        starsCollected = 1;
      }
    }
    const maxAllowed = maxScoreOf(cfg);
    score = Math.max(0, Math.min(maxAllowed, score));
    const now = nowIso();
    const missionsDone = Object.keys(answered).length;
    const isFinish = b.type === 'finish';
    const soloUpd = await env.DB.prepare('UPDATE edu_game_sessions SET answered_json = ?, score = ?, correct_count = ?, wrong_count = ?, stars_collected = ?, status = ?, finished_at = ? WHERE id = ? AND answered_json = ? AND score = ? AND stars_collected = ?')
      .bind(JSON.stringify(answered), score, correctCount, wrongCount, starsCollected, isFinish ? 'completed' : 'running', isFinish ? now : sess.finished_at, String(sess.id), String(sess.answered_json || '{}'), Number(sess.score || 0), Number(sess.stars_collected || 0)).run();
    if (!soloUpd.meta.changes) return BUSY();
    if (isFinish) {
      const sec = Math.max(1, Math.round((Date.now() - Date.parse(String(sess.started_at))) / 1000));
      await env.DB.prepare('INSERT INTO edu_game_results (id, game_id, room_id, session_id, uid, mode, player_name, score, max_score, correct_count, wrong_count, missions_done, missions_total, duration_sec, completed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET score = excluded.score, correct_count = excluded.correct_count, wrong_count = excluded.wrong_count, missions_done = excluded.missions_done, duration_sec = excluded.duration_sec, completed_at = excluded.completed_at')
        .bind(uuid(), String(game.id), null, String(sess.id), user.uid, 'solo', String(sess.player_name || 'Latihan Guru'), score, maxAllowed, correctCount, wrongCount, missionsDone, totalTasks, sec, now).run();
    }
    return json({ ok: true, score, max_score: maxAllowed, correct_count: correctCount, wrong_count: wrongCount, missions_done: missionsDone, missions_total: totalTasks, feedback });
  }

  if (seg[0] === 'rooms' && !seg[1] && method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, game_id, code_hint, title, status, max_players, duration_min, created_at, started_at, ended_at, expires_at FROM edu_game_rooms WHERE uid = ? ORDER BY created_at DESC LIMIT 20').bind(user.uid).all<Row>();
    return json({ rooms: rows.results || [] });
  }

  if (seg[0] === 'rooms' && !seg[1] && method === 'POST') {
    if (!limit.multiplayer) return json({ error: 'upgrade', detail: `Ruang kelas memerlukan Paket PRO atau Paket Game Class. Paket Anda: ${TIER_NAME[tier]}.` }, 402);
    const active = await env.DB.prepare("SELECT COUNT(*) AS n FROM edu_game_rooms WHERE uid = ? AND status IN ('waiting', 'running') AND expires_at > ?").bind(user.uid, nowIso()).first<Row>();
    if (Number(active?.n || 0) >= limit.active_rooms) return json({ error: 'quota', detail: `Maksimal ${limit.active_rooms} ruang aktif bersamaan. Tutup ruang lama terlebih dahulu.` }, 409);
    const quotaNow = await classQuotaOf(env, user.uid, limit);
    if (quotaNow.remaining <= 0) return quotaExhausted(quotaNow);
    const b = await readJson(req, 1024);
    const game = await env.DB.prepare("SELECT * FROM edu_games WHERE id = ? AND uid = ? AND status != 'archived'").bind(clip(b?.gameId, 64), user.uid).first<Row>();
    if (!game) return json({ error: 'notfound', detail: 'Permainan tidak ditemukan.' }, 404);
    const deniedRoom = anyGenreDenied(limit, tier, String(game.config_json));
    if (deniedRoom) return deniedRoom;
    const code = randomRoomCode();
    const roomId = uuid();
    const now = nowIso();
    const dur = Math.max(10, Math.min(limit.room_minutes, Math.round(Number(b?.duration_min) || 60)));
    const exp = new Date(Date.now() + dur * 60_000).toISOString();
    const buka = await env.DB.prepare("INSERT INTO edu_game_rooms (id, game_id, uid, code_hash, code_hint, title, status, max_players, duration_min, config_snapshot, created_at, expires_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM edu_game_rooms WHERE uid = ? AND status IN ('waiting', 'running') AND expires_at > ?) < ?")
      .bind(roomId, String(game.id), user.uid, await sha256(code), code.slice(0, 4) + '••••', String(game.title), 'waiting', limit.max_players, dur, String(game.config_json), now, exp, user.uid, now, limit.active_rooms).run();
    if (!buka.meta.changes) return json({ error: 'quota', detail: `Maksimal ${limit.active_rooms} ruang aktif bersamaan. Tutup ruang lama terlebih dahulu.` }, 409);
    await bumpUsage(env, user.uid, 'rooms_created');
    return json({ id: roomId, code, title: String(game.title), max_players: limit.max_players, duration_min: dur, expires_at: exp }, 201);
  }

  if (seg[0] === 'rooms' && seg[1] && ['start', 'finish', 'kick', 'report'].includes(seg[2] || '')) {
    const code = seg[1].toUpperCase();
    const room = /^[0-9a-f-]{36}$/i.test(seg[1])
      ? await env.DB.prepare('SELECT * FROM edu_game_rooms WHERE id = ? AND uid = ?').bind(seg[1].toLowerCase(), user.uid).first<Row>()
      : await env.DB.prepare('SELECT * FROM edu_game_rooms WHERE code_hash = ? AND uid = ?').bind(await sha256(code), user.uid).first<Row>();
    if (!room) return json({ error: 'notfound', detail: 'Ruang tidak ditemukan atau bukan milik akun ini.' }, 404);
    if (seg[2] === 'start' && method === 'POST') {
      if (String(room.status) === 'running') return json({ ok: true, status: 'running' });
      if (String(room.status) !== 'waiting' || Date.parse(String(room.expires_at)) < Date.now()) return json({ error: 'closed', detail: 'Ruang sudah ditutup atau kedaluwarsa.' }, 410);
      const source = await chargeClassSession(env, user.uid, limit);
      if (!source) return quotaExhausted(await classQuotaOf(env, user.uid, limit));
      const started = await env.DB.prepare("UPDATE edu_game_rooms SET status = 'running', started_at = ?, quota_source = ? WHERE id = ? AND status = 'waiting'").bind(nowIso(), source, String(room.id)).run();
      if (!started.meta.changes) {
        await env.DB.prepare('UPDATE edu_game_rooms SET quota_source = ? WHERE id = ?').bind(source, String(room.id)).run();
        await refundClassSession(env, user.uid, String(room.id), source);
      }
      return json({ ok: true, status: 'running', class_quota: await classQuotaOf(env, user.uid, limit) });
    }
    if (seg[2] === 'finish' && method === 'POST') {
      await env.DB.prepare("UPDATE edu_game_rooms SET status = 'closed', ended_at = ? WHERE id = ?").bind(nowIso(), String(room.id)).run();
      const quotaSource = String(room.quota_source || '');
      if (quotaSource) {
        const seated = await env.DB.prepare("SELECT COUNT(*) AS n FROM edu_game_participants WHERE room_id = ? AND status != 'kicked'").bind(String(room.id)).first<Row>();
        if (Number(seated?.n || 0) < MIN_CLASS_SEATS) await refundClassSession(env, user.uid, String(room.id), quotaSource);
      }
      return json({ ok: true, status: 'closed' });
    }
    if (seg[2] === 'kick' && method === 'POST') {
      const b = await readJson(req, 512);
      await env.DB.prepare("UPDATE edu_game_participants SET status = 'kicked' WHERE id = ? AND room_id = ?").bind(clip(b?.participantId, 64), String(room.id)).run();
      return json({ ok: true });
    }
    if (seg[2] === 'report' && method === 'GET') {
      const rows = await env.DB.prepare("SELECT p.id, p.nickname, p.avatar, p.status, p.score, p.missions_done, p.missions_total, p.correct_count, p.wrong_count, p.joined_at, p.last_seen_at, s.answered_json, s.started_at AS mulai, s.finished_at AS tamat FROM edu_game_participants p LEFT JOIN edu_game_sessions s ON s.room_id = p.room_id AND s.token_hash = p.token_hash WHERE p.room_id = ? AND p.status != 'kicked' ORDER BY p.score DESC, p.nickname ASC LIMIT 200").bind(String(room.id)).all<Row>();
      return json({
        room: { id: room.id, title: room.title, status: room.status, max_players: room.max_players, created_at: room.created_at, ended_at: room.ended_at },
        soal: soalLaporan(JSON.parse(String(room.config_snapshot)) as GameConfig),
        participants: (rows.results || []).map(({ answered_json, mulai, tamat, ...p }) => ({
          ...p,
          duration_sec: mulai && tamat ? Math.max(1, Math.min(7200, Math.round((Date.parse(String(tamat)) - Date.parse(String(mulai))) / 1000))) : 0,
          jawaban: jawabanLaporan(answered_json),
        })),
      });
    }
  }

  if (seg[0] === 'links' && !seg[1] && method === 'GET') {
    const r = await env.DB.prepare('SELECT id, game_id, title, token_hint, status, max_sessions, sessions_count, results_count, access_code_hash, created_at, rotated_at, expires_at, closed_at FROM edu_game_links WHERE uid = ? ORDER BY created_at DESC LIMIT 50').bind(user.uid).all<Row>();
    const now = Date.now();
    return json({
      links: (r.results || []).map(l => ({
        id: String(l.id),
        game_id: String(l.game_id),
        title: String(l.title),
        token_hint: String(l.token_hint),
        status: String(l.status) === 'active' && Date.parse(String(l.expires_at)) < now ? 'expired' : String(l.status),
        max_sessions: Number(l.max_sessions),
        sessions_count: Number(l.sessions_count),
        results_count: Number(l.results_count),
        has_code: Boolean(l.access_code_hash),
        created_at: String(l.created_at),
        rotated_at: l.rotated_at ? String(l.rotated_at) : null,
        expires_at: String(l.expires_at),
        closed_at: l.closed_at ? String(l.closed_at) : null,
      })),
      limits: { links: limit.links, link_sessions: limit.link_sessions },
    });
  }

  if (seg[0] === 'links' && !seg[1] && method === 'POST') {
    if (limit.links <= 0) return json({ error: 'upgrade', detail: `Tautan tugas khusus paket PRO. Paket Anda: ${TIER_NAME[tier]}.` }, 402);
    const b = await readJson(req, 1024);
    if (!b) return bad('Data tidak valid.');
    const active = await env.DB.prepare("SELECT COUNT(*) AS n FROM edu_game_links WHERE uid = ? AND status = 'active' AND expires_at > ?").bind(user.uid, nowIso()).first<Row>();
    if (Number(active?.n || 0) >= limit.links) return json({ error: 'quota', detail: `Maksimal ${limit.links} tautan aktif untuk ${TIER_NAME[tier]}. Tutup tautan lama terlebih dahulu.` }, 409);
    const game = await env.DB.prepare("SELECT id, title, config_json FROM edu_games WHERE id = ? AND uid = ? AND status != 'archived'").bind(clip(b.gameId, 64), user.uid).first<Row>();
    if (!game) return json({ error: 'notfound', detail: 'Permainan tidak ditemukan.' }, 404);
    const deniedLink = anyGenreDenied(limit, tier, String(game.config_json));
    if (deniedLink) return deniedLink;
    const days = Math.max(1, Math.min(30, Math.round(Number(b.days) || 7)));
    const maxSessions = Math.max(1, Math.min(limit.link_sessions, Math.round(Number(b.max_sessions) || limit.link_sessions)));
    const rawCode = clip(b.access_code, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (rawCode && !ACCESS_CODE_RE.test(rawCode)) return bad('Kode akses kelas 4 sampai 12 huruf atau angka.');
    const id = uuid();
    const token = rid(32);
    const now = nowIso();
    const exp = new Date(Date.now() + days * 864e5).toISOString();
    const buat = await env.DB.prepare("INSERT INTO edu_game_links (id, game_id, uid, token_hash, token_hint, title, config_snapshot, access_code_hash, status, max_sessions, created_at, expires_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM edu_game_links WHERE uid = ? AND status = 'active' AND expires_at > ?) < ?")
      .bind(id, String(game.id), user.uid, await sha256(token), token.slice(0, 4) + '…', String(game.title), String(game.config_json), rawCode ? await sha256(`${id}:${rawCode}`) : null, 'active', maxSessions, now, exp, user.uid, now, limit.links).run();
    if (!buat.meta.changes) return json({ error: 'quota', detail: `Maksimal ${limit.links} tautan aktif untuk ${TIER_NAME[tier]}. Tutup tautan lama terlebih dahulu.` }, 409);
    return json({ id, token, title: String(game.title), max_sessions: maxSessions, expires_at: exp, has_code: Boolean(rawCode) }, 201);
  }

  if (seg[0] === 'links' && seg[1] && ['close', 'rotate', 'report'].includes(seg[2] || '') && seg.length === 3) {
    const link = await env.DB.prepare('SELECT * FROM edu_game_links WHERE id = ? AND uid = ?').bind(clip(seg[1], 64), user.uid).first<Row>();
    if (!link) return json({ error: 'notfound', detail: 'Tautan tidak ditemukan.' }, 404);
    if (seg[2] === 'close' && method === 'POST') {
      await env.DB.prepare("UPDATE edu_game_links SET status = 'closed', closed_at = COALESCE(closed_at, ?) WHERE id = ?").bind(nowIso(), String(link.id)).run();
      linkCache.delete(String(link.id));
      return json({ ok: true, status: 'closed' });
    }
    if (seg[2] === 'rotate' && method === 'POST') {
      if (limit.links <= 0) return json({ error: 'upgrade', detail: `Tautan tugas khusus paket PRO. Paket Anda: ${TIER_NAME[tier]}.` }, 402);
      if (String(link.status) !== 'active' || Date.parse(String(link.expires_at)) < Date.now()) return json({ error: 'closed', detail: 'Tautan sudah ditutup atau habis masa berlakunya. Buat tautan baru.' }, 410);
      const game = await env.DB.prepare("SELECT title, config_json FROM edu_games WHERE id = ? AND uid = ? AND status != 'archived'").bind(String(link.game_id), user.uid).first<Row>();
      const snapshot = game && genresOf(String(game.config_json)).every(g => limit.genres.includes(g)) ? String(game.config_json) : String(link.config_snapshot);
      const token = rid(32);
      await env.DB.prepare('UPDATE edu_game_links SET token_hash = ?, token_hint = ?, rotated_at = ?, config_snapshot = ?, title = ? WHERE id = ?')
        .bind(await sha256(token), token.slice(0, 4) + '…', nowIso(), snapshot, game ? String(game.title) : String(link.title), String(link.id)).run();
      linkCache.delete(String(link.id));
      return json({ ok: true, token, expires_at: String(link.expires_at) });
    }
    if (seg[2] === 'report' && method === 'GET') {
      const t10 = new Date(Date.now() - 10 * 60_000).toISOString();
      const t60 = new Date(Date.now() - 3600_000).toISOString();
      const [rows, s10, s60] = await env.DB.batch([
        env.DB.prepare('SELECT player_name, class_name, status, score, max_score, correct_count, wrong_count, missions_total, answered_json, duration_sec, started_at, finished_at FROM edu_game_link_sessions WHERE link_id = ? ORDER BY started_at DESC LIMIT 1000').bind(String(link.id)),
        env.DB.prepare('SELECT COUNT(*) AS n FROM edu_game_link_sessions WHERE link_id = ? AND started_at >= ?').bind(String(link.id), t10),
        env.DB.prepare('SELECT COUNT(*) AS n FROM edu_game_link_sessions WHERE link_id = ? AND started_at >= ?').bind(String(link.id), t60),
      ]);
      const starts10 = Number((s10.results?.[0] as Row | undefined)?.n || 0);
      return json({
        link: { id: String(link.id), title: String(link.title), status: String(link.status), max_sessions: Number(link.max_sessions), sessions_count: Number(link.sessions_count), results_count: Number(link.results_count), expires_at: String(link.expires_at) },
        monitor: { starts_10m: starts10, starts_1h: Number((s60.results?.[0] as Row | undefined)?.n || 0), spike: starts10 >= Math.max(30, Math.ceil(Number(link.max_sessions) * 0.5)) },
        soal: soalLaporan(JSON.parse(String(link.config_snapshot)) as GameConfig),
        sessions: ((rows.results || []) as Row[]).map(r => ({
          player_name: String(r.player_name),
          class_name: String(r.class_name),
          status: String(r.status),
          score: Number(r.score),
          max_score: Number(r.max_score),
          correct_count: Number(r.correct_count),
          wrong_count: Number(r.wrong_count),
          missions_done: Object.keys(JSON.parse(String(r.answered_json || '{}'))).length,
          missions_total: Number(r.missions_total),
          jawaban: jawabanLaporan(r.answered_json),
          duration_sec: Number(r.duration_sec),
          started_at: String(r.started_at),
          finished_at: r.finished_at ? String(r.finished_at) : null,
        })),
      });
    }
    return json({ error: 'notfound' }, 404);
  }

  if (seg[0] === 'results' && method === 'GET') {
    const r = await env.DB.prepare('SELECT id, game_id, room_id, mode, player_name, score, max_score, correct_count, wrong_count, missions_done, missions_total, duration_sec, completed_at FROM edu_game_results WHERE uid = ? ORDER BY completed_at DESC LIMIT 200').bind(user.uid).all<Row>();
    return json({ results: r.results || [] });
  }

  return json({ error: 'notfound' }, 404);
}

export async function handleGameAdmin(req: Request, env: Env, path: string): Promise<Response> {
  const seg = path.replace(/^\/api\/admin\/game\/?/, '').split('/').filter(Boolean);
  if (seg[0] === 'overview' && req.method === 'GET') {
    const [enabled, limits, rooms, results, usage] = await env.DB.batch([
      env.DB.prepare('SELECT value_json FROM edu_game_settings WHERE key = ?').bind('module_enabled'),
      env.DB.prepare('SELECT value_json FROM edu_game_settings WHERE key = ?').bind('tier_limits'),
      env.DB.prepare("SELECT COUNT(*) AS n FROM edu_game_rooms WHERE status IN ('waiting', 'running') AND expires_at > ?").bind(nowIso()),
      env.DB.prepare('SELECT COUNT(*) AS n FROM edu_game_results WHERE completed_at >= ?').bind(new Date(Date.now() - 30 * 864e5).toISOString()),
      env.DB.prepare('SELECT COALESCE(SUM(solo_sessions),0) AS solo, COALESCE(SUM(class_sessions),0) AS cls, COALESCE(SUM(rooms_created),0) AS rooms, COALESCE(SUM(rooms_started),0) AS rooms_started FROM edu_game_usage WHERE month = ?').bind(month()),
    ]);
    const one = (r: D1Result) => (r.results?.[0] || {}) as Row;
    return json({
      module_enabled: one(enabled).value_json ? JSON.parse(String(one(enabled).value_json)) : true,
      tier_limits: one(limits).value_json ? await getLimits(env) : DEFAULT_LIMITS,
      tier_names: TIER_NAME,
      active_rooms: Number(one(rooms).n || 0),
      results_30d: Number(one(results).n || 0),
      usage_month: one(usage),
      links: await env.DB.batch([
        env.DB.prepare("SELECT COUNT(*) AS n FROM edu_game_links WHERE status = 'active' AND expires_at > ?").bind(nowIso()),
        env.DB.prepare('SELECT COUNT(*) AS n FROM edu_game_link_sessions WHERE started_at >= ?').bind(new Date(Date.now() - 864e5).toISOString()),
        env.DB.prepare('SELECT link_id, COUNT(*) AS n FROM edu_game_link_sessions WHERE started_at >= ? GROUP BY link_id HAVING n >= 30 ORDER BY n DESC LIMIT 10').bind(new Date(Date.now() - 10 * 60_000).toISOString()),
      ]).then(([a, d, sp]) => ({ active: Number(one(a).n || 0), sessions_24h: Number(one(d).n || 0), spikes_10m: sp.results || [] })).catch(() => null),
    });
  }
  if (seg[0] === 'config' && req.method === 'POST') {
    const b = await readJson(req, 8192);
    if (!b) return bad('Payload tidak valid.');
    const now = nowIso();
    if (typeof b.module_enabled === 'boolean') {
      await env.DB.prepare('INSERT INTO edu_game_settings (key, value_json, updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at')
        .bind('module_enabled', JSON.stringify(b.module_enabled), now).run();
    }
    if (b.tier_limits && typeof b.tier_limits === 'object' && !Array.isArray(b.tier_limits)) {
      const cleanAll = {} as Record<GameTier, TierLimit>;
      for (const t of TIERS) cleanAll[t] = cleanLimit((b.tier_limits as Row)[t], DEFAULT_LIMITS[t]);
      await env.DB.prepare('INSERT INTO edu_game_settings (key, value_json, updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at')
        .bind('tier_limits', JSON.stringify(cleanAll), now).run();
    }
    resetGameCache();
    return json({ ok: true });
  }
  if (seg[0] === 'credits' && req.method === 'POST') {
    const b = await readJson(req, 1024);
    const uid = clip(b?.uid, 64);
    if (!b || !/^[0-9a-f-]{36}$/i.test(uid)) return bad('uid akun guru tidak valid.');
    const sessions = Number.isInteger(b.sessions) && Number(b.sessions) >= 1 && Number(b.sessions) <= 100 ? Number(b.sessions) : CREDIT_PACK_SESSIONS;
    const now = nowIso();
    const expires = new Date(Date.now() + CREDIT_VALID_DAYS * 864e5).toISOString();
    const id = uuid();
    await env.DB.prepare('INSERT INTO edu_game_class_credits (id, uid, sessions_total, sessions_used, note, created_at, expires_at) VALUES (?,?,?,?,?,?,?)').bind(id, uid, sessions, 0, clip(b.note, 120), now, expires).run();
    return json({ ok: true, id, sessions, expires_at: expires }, 201);
  }
  if (seg[0] === 'credits' && req.method === 'GET') {
    const uid = clip(new URL(req.url).searchParams.get('uid'), 64);
    if (!/^[0-9a-f-]{36}$/i.test(uid)) return bad('uid akun guru tidak valid.');
    const r = await env.DB.prepare('SELECT id, sessions_total, sessions_used, note, created_at, expires_at FROM edu_game_class_credits WHERE uid = ? ORDER BY created_at DESC LIMIT 20').bind(uid).all<Row>();
    return json({ credits: r.results || [] });
  }
  return json({ error: 'notfound' }, 404);
}

export async function gameCleanup(env: Env): Promise<void> {
  const now = nowIso();
  const cutoff = new Date(Date.now() - MAX_RETENTION_DAYS * 864e5).toISOString();
  await env.DB.batch([
    env.DB.prepare("UPDATE edu_game_rooms SET status = 'closed', ended_at = COALESCE(ended_at, ?) WHERE status IN ('waiting', 'running') AND expires_at < ?").bind(now, now),
    env.DB.prepare('DELETE FROM edu_game_results WHERE completed_at < ?').bind(cutoff),
    env.DB.prepare("DELETE FROM edu_game_sessions WHERE expires_at < ? AND status = 'running'").bind(now),
    env.DB.prepare('DELETE FROM edu_game_sessions WHERE COALESCE(finished_at, started_at) < ?').bind(cutoff),
    env.DB.prepare('DELETE FROM edu_game_participants WHERE last_seen_at < ?').bind(cutoff),
    env.DB.prepare("DELETE FROM edu_game_rooms WHERE status IN ('closed', 'finished') AND COALESCE(ended_at, expires_at) < ?").bind(cutoff),
  ]);
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE edu_game_link_sessions SET status = 'expired' WHERE status = 'running' AND expires_at < ?").bind(now),
      env.DB.prepare('DELETE FROM edu_game_link_sessions WHERE started_at < ?').bind(cutoff),
      env.DB.prepare("UPDATE edu_game_links SET status = 'closed', closed_at = COALESCE(closed_at, expires_at) WHERE status = 'active' AND expires_at < ?").bind(now),
      env.DB.prepare('DELETE FROM edu_game_links WHERE expires_at < ?').bind(cutoff),
      env.DB.prepare("DELETE FROM edu_games WHERE id IN (SELECT id FROM edu_games WHERE status = 'archived' AND updated_at < ? AND id NOT IN (SELECT game_id FROM edu_game_links) AND id NOT IN (SELECT game_id FROM edu_game_rooms) AND id NOT IN (SELECT game_id FROM edu_game_results) LIMIT 200)").bind(new Date(Date.now() - 30 * 864e5).toISOString()),
    ]);
  } catch (e) {
    if (!/no such table/i.test(e instanceof Error ? e.message : String(e))) throw e;
  }
}
