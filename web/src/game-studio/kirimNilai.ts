import { ringkasAturan } from './aturanGuru';
import { normEmail, normGrup, normWa, urlExec } from '../perangkat-ajar/materi/utils/kirimHasil';
import { WORLD_THEMES } from './campaign';
import { GENRES_2D } from './access';
import { mekarkan, padatkan } from './padat';
import { rapikanRemedial } from './remedial';
import { BIOMES, buildAutoStars, VEHICLE_OPTIONS } from './templates';
import type { CampaignConfig, CampaignLevel, CampaignReward, CampaignWorld, DifficultyLevel, GameGenre, GameRecord, GameTheme, Mission, RaceVehicle, SortItem, SortMode, StarItem, WorldThemeId } from './types';

export const NAMA_GENRE_2D: Record<string, string> = {
  platform: 'Adventure Quest',
  'sort-match': 'Sort & Match',
  'mystery-escape': 'Mystery Escape',
  'quiz-racing': 'Quiz Racing',
};

export const bisaMandiri = (genre: GameGenre | undefined) => GENRES_2D.includes(genre || 'platform');
const genre2d = (v: unknown, d: GameGenre = 'quiz-racing'): GameGenre => (GENRES_2D as unknown[]).includes(v) ? v as GameGenre : d;
const TEMPLATE_GENRE: Record<string, string> = {
  platform: 'tpl-hutan',
  'sort-match': 'tpl-sort-jaringan',
  'mystery-escape': 'tpl-escape-lab',
  'quiz-racing': 'tpl-race-english',
};
const SORT_MODES: SortMode[] = ['classic', 'timed', 'challenge'];

export interface KirimGame {
  namaGuru: string;
  wa: string;
  grup: string;
  email: string;
  skrip: string;
}

export interface HasilMurid {
  nama: string;
  kelas: string;
  skor: number;
  skorMaks: number;
  benar: number;
  salah: number;
  soal: number;
  detik: number;
  percobaan: number;
  catatan?: string;
}

export const KIRIM_KOSONG: KirimGame = { namaGuru: '', wa: '', grup: '', email: '', skrip: '' };
export const HASH_MURID = '#main=';
const KIRIM_KEY = 'rutusdev.game-studio.kirim.v1';
const MAX_HASH = 60_000;
const MAX_ISI = 200_000;
const TANDA_PADAT = 'z.';

export const clip = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
const intIn = (v: unknown, min: number, max: number, d: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

export function rapikanKirim(k: Partial<KirimGame> | null | undefined): KirimGame {
  return {
    namaGuru: clip(k?.namaGuru, 80).replace(/\s+/g, ' '),
    wa: normWa(clip(k?.wa, 40)),
    grup: normGrup(clip(k?.grup, 200)),
    email: normEmail(clip(k?.email, 200)),
    skrip: urlExec(clip(k?.skrip, 400)),
  };
}

export const adaJalur = (k: KirimGame) => Boolean(k.wa || k.grup || k.email || k.skrip);

export function bacaKirimGuru(): Partial<KirimGame> {
  try {
    const raw = JSON.parse(localStorage.getItem(KIRIM_KEY) || 'null') as Partial<KirimGame> | null;
    if (!raw || typeof raw !== 'object') return { ...KIRIM_KOSONG };
    return {
      namaGuru: clip(raw.namaGuru, 80),
      wa: clip(raw.wa, 30),
      grup: clip(raw.grup, 120),
      email: clip(raw.email, 120),
      skrip: clip(raw.skrip, 200),
    };
  } catch {
    return { ...KIRIM_KOSONG };
  }
}

export function simpanKirimGuru(k: Partial<KirimGame>): void {
  try {
    localStorage.setItem(KIRIM_KEY, JSON.stringify(k));
  } catch {
    return;
  }
}

function keBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function dariBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function kemasData(data: unknown): Promise<string> {
  const isi = new TextEncoder().encode(JSON.stringify(data));
  const padat = await padatkan(isi);
  return padat ? TANDA_PADAT + keBase64Url(padat) : keBase64Url(isi);
}

export function bukaData(kemasan: string): unknown {
  if (kemasan.length > MAX_HASH) return null;
  try {
    const isi = kemasan.startsWith(TANDA_PADAT) ? mekarkan(dariBase64Url(kemasan.slice(TANDA_PADAT.length)), MAX_ISI) : dariBase64Url(kemasan);
    return JSON.parse(new TextDecoder().decode(isi));
  } catch {
    return null;
  }
}

export function rapikanMisi(raw: unknown, i: number): Mission | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const kind = m.kind === 'tf' ? 'tf' : 'mcq';
  const prompt = clip(m.prompt, 320);
  if (prompt.length < 2) return null;
  const options = kind === 'tf'
    ? ['Benar', 'Salah']
    : (Array.isArray(m.options) ? m.options.map(o => clip(o, 120)).filter(Boolean).slice(0, 4) : []);
  if (options.length < 2) return null;
  const id = typeof m.id === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(m.id) ? m.id : `m${i + 1}`;
  return {
    id,
    title: clip(m.title, 60) || `Checkpoint ${i + 1}`,
    kind,
    prompt,
    options,
    correctIndex: intIn(m.correctIndex, 0, options.length - 1, 0),
    points: intIn(m.points, 10, 1000, 100),
    explanation: clip(m.explanation, 280),
    hint: clip(m.hint, 200) || undefined,
    category: clip(m.category, 60) || undefined,
    ...rapikanRemedial(m),
    x: intIn(m.x, 0, 12000, 500 + i * 400),
    y: intIn(m.y, 0, 2000, 520),
  };
}

const SAFE_ID = /^[a-zA-Z0-9_-]{1,48}$/;
const UNLOCK_TYPES = ['start', 'complete-prev', 'score-pct', 'open'] as const;
const REWARD_ICONS: CampaignReward['icon'][] = ['shield', 'compass', 'bolt', 'key', 'crown', 'flag', 'flask', 'rocket'];

function rapikanKampanye(raw: unknown, missions: Mission[]): CampaignConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rc = raw as Record<string, unknown>;
  const valid = new Set(missions.map(m => m.id));
  const used = new Set<string>();
  const worlds: CampaignWorld[] = [];
  const rawWorlds = Array.isArray(rc.worlds) ? rc.worlds.slice(0, 8) : [];
  rawWorlds.forEach((wr, wi) => {
    const w = (wr && typeof wr === 'object' ? wr : {}) as Record<string, unknown>;
    const worldId = SAFE_ID.test(String(w.worldId)) ? String(w.worldId) : `w${wi + 1}`;
    const themeId = (Object.keys(WORLD_THEMES) as WorldThemeId[]).includes(w.themeId as WorldThemeId) ? w.themeId as WorldThemeId : 'kamp-pelatihan';
    const tema = WORLD_THEMES[themeId];
    const levels: CampaignLevel[] = [];
    const rawLevels = Array.isArray(w.levels) ? w.levels.slice(0, 4) : [];
    rawLevels.forEach((lr, li) => {
      const l = (lr && typeof lr === 'object' ? lr : {}) as Record<string, unknown>;
      const ids: string[] = [];
      for (const q of Array.isArray(l.questionIds) ? l.questionIds.slice(0, 20) : []) {
        const id = clip(q, 40);
        if (valid.has(id) && !used.has(id)) {
          used.add(id);
          ids.push(id);
        }
      }
      if (!ids.length) return;
      levels.push({
        levelId: SAFE_ID.test(String(l.levelId)) ? String(l.levelId) : `${worldId}-l${li + 1}`,
        title: clip(l.title, 60) || `Level ${li + 1}`,
        missionBrief: clip(l.missionBrief, 200),
        genre: genre2d(l.genre),
        questionIds: ids,
        rewardStars: intIn(l.rewardStars, 1, 5, 3),
        raceVehicle: VEHICLE_OPTIONS.some(v => v.id === l.raceVehicle) ? l.raceVehicle as RaceVehicle : 'mobil',
        ...(l.difficulty === 'easy' || l.difficulty === 'medium' || l.difficulty === 'hard' ? { difficulty: l.difficulty } : {}),
        ...(SORT_MODES.includes(l.sortMode as SortMode) ? { sortMode: l.sortMode as SortMode } : {}),
        ...(l.escapeLives !== undefined ? { escapeLives: intIn(l.escapeLives, 1, 9, 3) } : {}),
        ...(l.isFinalMission ? { isFinalMission: true } : {}),
      });
    });
    if (!levels.length) return;
    const aturan = (w.unlockRule && typeof w.unlockRule === 'object' ? w.unlockRule : {}) as Record<string, unknown>;
    const tipe = UNLOCK_TYPES.find(t => t === aturan.type) || 'complete-prev';
    const hadiah = (w.reward && typeof w.reward === 'object' ? w.reward : {}) as Record<string, unknown>;
    worlds.push({
      worldId,
      order: worlds.length + 1,
      title: clip(w.title, 60) || `Dunia ${worlds.length + 1}`,
      description: clip(w.description, 220),
      themeId,
      gameTheme: tema.gameTheme,
      accent: /^#[0-9a-fA-F]{6}$/.test(String(w.accent)) ? String(w.accent) : tema.accent,
      missionGoal: clip(w.missionGoal, 160),
      unlockRule: { type: worlds.length === 0 ? 'start' : tipe, ...(tipe === 'score-pct' ? { minPct: intIn(aturan.minPct, 10, 100, 60) } : {}) },
      reward: {
        badgeTitle: clip(hadiah.badgeTitle, 40) || 'Penjelajah',
        bonusStars: intIn(hadiah.bonusStars, 1, 10, 3),
        icon: REWARD_ICONS.find(i => i === hadiah.icon) || tema.icon,
      },
      levels,
    });
  });
  if (!worlds.length) return undefined;
  return {
    campaignId: SAFE_ID.test(String(rc.campaignId)) ? String(rc.campaignId) : 'cmp-murid',
    version: 1,
    mode: rc.mode === 'custom' ? 'custom' : 'auto',
    allowQuestionReuse: false,
    includeFinalMission: Boolean(rc.includeFinalMission),
    worlds,
  };
}

export function dataMurid(game: GameRecord, kirim: KirimGame, bantuan = true): Record<string, unknown> {
  const cfg = game.config;
  const g = genre2d(cfg.genre || game.genre, 'platform');
  return {
    v: 1,
    g,
    ww: cfg.worldWidth,
    ...(g === 'platform' && cfg.stars?.length ? { st: cfg.stars.map(x => ({ id: x.id, x: x.x, y: x.y, value: x.value })) } : {}),
    ...(g === 'sort-match' ? { sm: cfg.sortMode || 'classic', sc: cfg.sortCategories || [], si: (cfg.sortItems || []).map(it => ({ id: it.id, label: it.label, categoryIndex: it.categoryIndex ?? 0, points: it.points, explanation: it.explanation || '' })) } : {}),
    ...(g === 'mystery-escape' && cfg.escapeLives ? { el: cfg.escapeLives } : {}),
    t: game.title,
    s: game.subject,
    k: game.className,
    i: game.instructions,
    th: game.theme,
    rv: game.config.raceVehicle || 'mobil',
    d: game.config.difficulty || 'medium',
    ...(ringkasAturan(game.config.aturan) ? { at: ringkasAturan(game.config.aturan) } : {}),
    ...(game.config.campaign ? { cp: game.config.campaign } : {}),
    m: game.config.missions.map(m => ({
      id: m.id,
      title: m.title,
      kind: m.kind,
      prompt: m.prompt,
      options: m.options,
      correctIndex: m.correctIndex ?? 0,
      points: m.points,
      explanation: m.explanation || '',
      hint: m.hint || '',
      ...(m.category ? { category: m.category } : {}),
      ...(bantuan ? rapikanRemedial(m) : {}),
      x: m.x,
      y: m.y,
    })),
    c: kirim,
  };
}

export async function buatTautanMurid(game: GameRecord, kirim: KirimGame): Promise<string> {
  const lengkap = await kemasData(dataMurid(game, kirim));
  const isi = lengkap.length > MAX_HASH ? await kemasData(dataMurid(game, kirim, false)) : lengkap;
  return `${window.location.origin}/tools/game-studio/${HASH_MURID}${isi}`;
}

export function bacaTautanMurid(hash: string): { game: GameRecord; kirim: KirimGame } | null {
  return hash.startsWith(HASH_MURID) ? rapikanDataMurid(bukaData(hash.slice(HASH_MURID.length))) : null;
}

export function rapikanDataMurid(input: unknown): { game: GameRecord; kirim: KirimGame } | null {
  const raw = input as Record<string, unknown>;
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !Array.isArray(raw.m)) return null;
  const missions = (raw.m as unknown[]).slice(0, 20).map(rapikanMisi).filter((m): m is Mission => Boolean(m));
  const theme = (Object.keys(BIOMES) as GameTheme[]).includes(raw.th as GameTheme) ? raw.th as GameTheme : 'nusantara';
  const vehicle = VEHICLE_OPTIONS.some(v => v.id === raw.rv) ? raw.rv as RaceVehicle : 'mobil';
  const difficulty: DifficultyLevel = raw.d === 'easy' || raw.d === 'hard' ? raw.d : 'medium';
  const now = new Date().toISOString();
  const campaign = rapikanKampanye(raw.cp, missions);
  const aturan = ringkasAturan(raw.at);
  const genre = genre2d(raw.g);
  const worldWidth = intIn(raw.ww, 1200, 12000, Math.max(1950, 600 + missions.length * 420));
  const stars: StarItem[] = genre !== 'platform' ? [] : Array.isArray(raw.st) && raw.st.length
    ? (raw.st as unknown[]).slice(0, 80).map((x, i) => {
        const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
        return { id: SAFE_ID.test(String(o.id)) ? String(o.id) : `s${i + 1}`, x: intIn(o.x, 0, 12000, 300 + i * 200), y: intIn(o.y, 0, 2000, 420), value: intIn(o.value, 1, 100, 10) };
      })
    : buildAutoStars(worldWidth, missions);
  const sortCategories = genre === 'sort-match' && Array.isArray(raw.sc) ? (raw.sc as unknown[]).map(c => clip(c, 40)).filter(Boolean).slice(0, 6) : [];
  const sortItems: SortItem[] = genre === 'sort-match' && Array.isArray(raw.si)
    ? (raw.si as unknown[]).slice(0, 40).map((x, i) => {
        const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
        return { id: SAFE_ID.test(String(o.id)) ? String(o.id) : `it${i + 1}`, label: clip(o.label, 80), categoryIndex: intIn(o.categoryIndex, 0, Math.max(0, sortCategories.length - 1), 0), points: intIn(o.points, 10, 1000, 100), explanation: clip(o.explanation, 280) };
      }).filter(it => it.label)
    : [];
  if (!missions.length && (sortCategories.length < 2 || sortItems.length < 2)) return null;
  return {
    game: {
      id: 'tautan-murid',
      templateId: TEMPLATE_GENRE[genre],
      genre,
      title: clip(raw.t, 80) || NAMA_GENRE_2D[genre],
      subject: clip(raw.s, 50),
      className: clip(raw.k, 30),
      instructions: clip(raw.i, 300),
      theme,
      durationMin: 15,
      status: 'published',
      config: {
        genre,
        theme,
        worldWidth,
        missions,
        stars,
        raceVehicle: vehicle,
        difficulty,
        ...(genre === 'sort-match' ? { sortMode: SORT_MODES.includes(raw.sm as SortMode) ? raw.sm as SortMode : 'classic', ...(sortCategories.length >= 2 && sortItems.length ? { sortCategories, sortItems } : {}) } : {}),
        ...(genre === 'mystery-escape' ? { escapeLives: intIn(raw.el, 1, 9, 3) } : {}),
        ...(campaign ? { campaign } : {}),
        ...(aturan ? { aturan } : {}),
      },
      createdAt: now,
      updatedAt: now,
    },
    kirim: rapikanKirim(raw.c as Partial<KirimGame>),
  };
}

export function jam(detik: number): string {
  const s = Math.max(0, Math.round(detik));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function nomorWa(wa: string): string {
  const [kode, sisa] = wa.startsWith('62') ? ['+62 ', wa.slice(2)] : ['+', wa];
  return kode + sisa.replace(/(\d{3})(\d{1,4})?(\d+)?/, (_, a, b, c) => [a, b, c].filter(Boolean).join('-'));
}

export function daftarTujuan(k: KirimGame): [string, string][] {
  return ([
    ['WhatsApp', k.wa && nomorWa(k.wa)],
    ['Email', k.email],
    ['Grup WhatsApp', k.grup && 'kamu pilih sendiri grup kelasmu'],
    ['Google Spreadsheet', k.skrip && 'milik pembuat tautan ini'],
  ] as [string, string][]).filter(([, v]) => v);
}

export const nilaiRatus = (h: Pick<HasilMurid, 'skor' | 'skorMaks'>) => (h.skorMaks > 0 ? Math.max(0, Math.min(100, Math.round((100 * h.skor) / h.skorMaks))) : 0);

export function teksHasil(judul: string, h: HasilMurid, jenis = 'Quiz Racing'): string {
  return [
    `HASIL GAME ${jenis.toUpperCase()}`,
    `Game: ${judul}`,
    `Nama: ${h.nama || '-'}`,
    `Kelas: ${h.kelas || '-'}`,
    `Nilai (0-100): ${nilaiRatus(h)}`,
    `Skor: ${h.skor} dari ${h.skorMaks}`,
    `Benar: ${h.benar} dari ${h.soal} soal`,
    `Salah: ${h.salah}`,
    `Waktu: ${jam(h.detik)}`,
    ...(h.percobaan > 0 ? [`Percobaan ke: ${h.percobaan}`] : []),
    ...(h.catatan ? [h.catatan] : []),
    'Dihitung di peramban murid.',
  ].join('\n');
}

export function tautanWa(nomor: string, teks: string): string {
  return `https://wa.me/${nomor}?text=${encodeURIComponent(teks)}`;
}

export function tautanWaPilih(teks: string): string {
  return `https://wa.me/?text=${encodeURIComponent(teks)}`;
}

export function tautanEmail(email: string, judul: string, h: HasilMurid, teks: string): string {
  const subjek = `[GAME] [${(h.kelas || '-').toUpperCase()}] [${judul.slice(0, 60).toUpperCase()}] ${h.nama}`;
  const isi = `Yth. Bapak/Ibu Guru,\n\nBerikut hasil game saya:\n\n${teks}`;
  return `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent(subjek)}&body=${encodeURIComponent(isi)}`;
}

export async function kirimKeSpreadsheet(url: string, judul: string, h: HasilMurid): Promise<boolean> {
  const tujuan = urlExec(url);
  if (!tujuan) return false;
  const res = await fetch(tujuan, {
    method: 'POST',
    body: JSON.stringify({
      format: 'rutus-game-submit',
      game: judul.slice(0, 120),
      nama: h.nama.slice(0, 60),
      kelas: h.kelas.slice(0, 30),
      skor: h.skor,
      skorMaks: h.skorMaks,
      benar: h.benar,
      salah: h.salah,
      soal: h.soal,
      detik: h.detik,
      percobaan: h.percobaan,
    }),
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
  return Boolean(data?.ok);
}

export function skripGameAppsScript(): string {
  return `function siapkan() {
  Logger.log('Spreadsheet nilai: ' + sheet_().getParent().getUrl());
}

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = id ? SpreadsheetApp.openById(id) : null;
  if (!ss) {
    ss = SpreadsheetApp.create('Nilai Game - Rutusdev Edu');
    props.setProperty('SHEET_ID', ss.getId());
  }
  var sh = ss.getSheetByName('Nilai');
  if (!sh) {
    sh = ss.insertSheet('Nilai');
    sh.appendRow(['Waktu', 'Game', 'Nama', 'Kelas', 'Skor', 'Skor Maks', 'Benar', 'Salah', 'Jumlah Soal', 'Durasi (detik)', 'Percobaan', 'Nilai (0-100)']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function aman_(v, maks) {
  var t = String(v === null || v === undefined ? '' : v).slice(0, maks);
  return /^[=+\\-@\\t\\r]/.test(t) ? "'" + t : t;
}

function angka_(v, maks) {
  var n = Math.round(Number(v));
  return isFinite(n) ? Math.max(0, Math.min(maks, n)) : 0;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ ok: true, app: 'rutus-game' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = e && e.postData ? e.postData.contents : '';
    if (!body || body.length > 4000) return json_({ ok: false });
    var d = JSON.parse(body);
    if (d.format !== 'rutus-game-submit' || !String(d.nama || '').trim()) return json_({ ok: false });
    lock.waitLock(20000);
    var kunci = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, body, Utilities.Charset.UTF_8));
    var cache = CacheService.getScriptCache();
    if (!cache.get(kunci)) {
      sheet_().appendRow([new Date(), aman_(d.game, 120), aman_(d.nama, 60), aman_(d.kelas, 30),
        angka_(d.skor, 100000), angka_(d.skorMaks, 100000), angka_(d.benar, 1000), angka_(d.salah, 1000),
        angka_(d.soal, 1000), angka_(d.detik, 86400), angka_(d.percobaan, 1000),
        Number(d.skorMaks) > 0 ? angka_(100 * Number(d.skor) / Number(d.skorMaks), 100) : 0]);
      cache.put(kunci, '1', 21600);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}
`;
}
