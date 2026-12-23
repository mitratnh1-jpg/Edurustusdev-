import { catatHasilJawaban } from './aturanGuru';
import { hapusRemedial, mulaiRemedial } from './remedial';
import type { GameGenre, Mission, QuestionTelemetryEntry, RemedialIsi } from './types';

export type MasteryStatus = 'unseen' | 'learning' | 'recovered' | 'mastered';

export type AchievementId =
  | 'persistent_learner'
  | 'knowledge_builder'
  | 'sharp_thinker'
  | 'explorer'
  | 'racing_master'
  | 'world_finisher';

export interface AchievementMeta {
  id: AchievementId;
  title: string;
  description: string;
  accent: string;
}

export interface QuestionMasteryRecord {
  questionId: string;
  gameId: string;
  category: string;
  status: MasteryStatus;
  firstAttemptCorrect: boolean | null;
  totalAttempts: number;
  wrongAttempts: number;
  hintLevelUsed: number;
  recoverySuccessCount: number;
  reviewSuccessCount: number;
  masteryConfirmed: boolean;
  timeSpentSec: number;
  lastAnsweredAt: string;
}

export interface XpAwardResult {
  knowledgeDelta: number;
  skillDelta: number;
  totalDelta: number;
  duplicate: boolean;
  leveledUp: boolean;
  newLevel: number;
  newAchievements: AchievementId[];
}

export interface MasteryState {
  knowledgeXp: number;
  skillXp: number;
  xpGreenway: number;
  rewardIds: Record<string, true>;
  questions: Record<string, QuestionMasteryRecord>;
  achievements: AchievementId[];
  practiceMode: boolean;
  cleanRacesCompleted: number;
  worldsFinished: number;
  lastReviewByGame: Record<string, string>;
}

export interface ProgressiveHints {
  level1: string;
  level2: string;
  level3: string;
}

export interface ReflectionPrompt {
  questionId: string;
  title: string;
  prompt: string;
  options: string[];
  guideIndex: number;
  explanation: string;
}

export interface RecoveryChoice {
  kind: 'review' | 'reflection';
  mission?: Mission;
  reflection?: ReflectionPrompt;
}

export interface GameMasterySummary {
  totalTracked: number;
  unseen: number;
  learning: number;
  recovered: number;
  mastered: number;
  requiringRecovery: number;
  firstAttemptAccuracy: number;
  finalAccuracy: number;
  totalAttempts: number;
  totalHintsUsed: number;
  totalTimeSec: number;
  knowledgeXp: number;
  skillXp: number;
  totalXp: number;
  level: number;
}

export const XP_RULES = {
  soalLangsung: 100,
  soalSatuSiklus: 75,
  soalDuaSiklus: 50,
  misiSelesai: 150,
  rahasiaEdukatif: 25,
  tantanganBonus: 50,
} as const;

export function xpSoalUtama(siklusRemedial: number): number {
  if (siklusRemedial <= 0) return XP_RULES.soalLangsung;
  return siklusRemedial === 1 ? XP_RULES.soalSatuSiklus : XP_RULES.soalDuaSiklus;
}

export const ACHIEVEMENTS: AchievementMeta[] = [
  {
    id: 'persistent_learner',
    title: 'Pembelajar Tekun',
    description: 'Berhasil memperbaiki minimal 2 jawaban yang sempat salah.',
    accent: '#0284c7',
  },
  {
    id: 'knowledge_builder',
    title: 'Pembangun Konsep',
    description: 'Menguasai minimal 3 soal melalui pembuktian review.',
    accent: '#059669',
  },
  {
    id: 'sharp_thinker',
    title: 'Pemikir Tajam',
    description: 'Menjawab benar 3 soal di percobaan pertama tanpa petunjuk.',
    accent: '#7c3aed',
  },
  {
    id: 'explorer',
    title: 'Penjelajah Andal',
    description: 'Mengumpulkan minimal 100 XP Keterampilan dari tantangan permainan.',
    accent: '#d97706',
  },
  {
    id: 'racing_master',
    title: 'Pengendali Lintasan',
    description: 'Menyelesaikan balapan dengan pemahaman dan kontrol yang baik.',
    accent: '#e11d48',
  },
  {
    id: 'world_finisher',
    title: 'Penakluk Dunia',
    description: 'Menyelesaikan seluruh misi dalam sebuah dunia kampanye.',
    accent: '#0f766e',
  },
];

export const TINGKAT_PEMAIN = [
  { xp: 0, gelar: 'Penjelajah Pemula' },
  { xp: 300, gelar: 'Penjelajah Muda' },
  { xp: 800, gelar: 'Petualang' },
  { xp: 1500, gelar: 'Petualang Cerdas' },
  { xp: 2500, gelar: 'Ahli Tantangan' },
  { xp: 4000, gelar: 'Penjelajah Hebat' },
  { xp: 6000, gelar: 'Master Nusantara' },
  { xp: 9000, gelar: 'Legenda Pengetahuan' },
] as const;

const STORAGE_KEY = 'rutusdev_mastery_xp_v1';
const KUNCI_XP_GREENWAY = 'edu.greenway.xp';

type Listener = (state: MasteryState) => void;
const listeners = new Set<Listener>();
let memoryState: MasteryState | null = null;

function emptyState(): MasteryState {
  return {
    knowledgeXp: 0,
    skillXp: 0,
    xpGreenway: 0,
    rewardIds: {},
    questions: {},
    achievements: [],
    practiceMode: false,
    cleanRacesCompleted: 0,
    worldsFinished: 0,
    lastReviewByGame: {},
  };
}

function sanitizeState(raw: unknown): MasteryState {
  if (!raw || typeof raw !== 'object') return emptyState();
  const obj = raw as Partial<MasteryState>;
  const validAch = new Set<AchievementId>(ACHIEVEMENTS.map(a => a.id));
  return {
    knowledgeXp: Math.max(0, Math.floor(Number(obj.knowledgeXp) || 0)),
    skillXp: Math.max(0, Math.floor(Number(obj.skillXp) || 0)),
    xpGreenway: Math.max(0, Math.floor(Number(obj.xpGreenway) || 0)),
    rewardIds: obj.rewardIds && typeof obj.rewardIds === 'object' ? { ...obj.rewardIds } : {},
    questions: obj.questions && typeof obj.questions === 'object' ? { ...obj.questions } : {},
    achievements: Array.isArray(obj.achievements)
      ? obj.achievements.filter((id): id is AchievementId => validAch.has(id as AchievementId))
      : [],
    practiceMode: Boolean(obj.practiceMode),
    cleanRacesCompleted: Math.max(0, Math.floor(Number(obj.cleanRacesCompleted) || 0)),
    worldsFinished: Math.max(0, Math.floor(Number(obj.worldsFinished) || 0)),
    lastReviewByGame:
      obj.lastReviewByGame && typeof obj.lastReviewByGame === 'object' ? { ...obj.lastReviewByGame } : {},
  };
}

function gabungGreenway(st: MasteryState): MasteryState {
  const xp = Math.min(1_000_000, Math.floor(Number(window.localStorage.getItem(KUNCI_XP_GREENWAY)) || 0));
  if (xp <= st.xpGreenway) return st;
  const next = { ...st, knowledgeXp: st.knowledgeXp + xp - st.xpGreenway, xpGreenway: xp };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function getMasteryState(): MasteryState {
  if (memoryState) return memoryState;
  if (typeof window === 'undefined') {
    memoryState = emptyState();
    return memoryState;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    memoryState = gabungGreenway(sanitizeState(raw ? JSON.parse(raw) : null));
  } catch {
    memoryState = emptyState();
  }
  return memoryState;
}

function persistAndNotify(next: MasteryState): void {
  memoryState = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      void 0;
    }
  }
  listeners.forEach(fn => fn(next));
}

export function subscribeMasteryState(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setPracticeMode(enabled: boolean): MasteryState {
  const cur = getMasteryState();
  const next: MasteryState = { ...cur, practiceMode: enabled };
  persistAndNotify(next);
  return next;
}

export function computeLevelInfo(totalXp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  pct: number;
} {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let i = TINGKAT_PEMAIN.length - 1;
  while (i > 0 && safeXp < TINGKAT_PEMAIN[i].xp) i--;
  const baseXp = TINGKAT_PEMAIN[i].xp;
  const span = i + 1 < TINGKAT_PEMAIN.length ? TINGKAT_PEMAIN[i + 1].xp - baseXp : 0;
  const pct = span > 0 ? Math.max(0, Math.min(100, Math.floor(((safeXp - baseXp) / span) * 100))) : 100;
  return {
    level: i + 1,
    title: TINGKAT_PEMAIN[i].gelar,
    currentLevelXp: safeXp - baseXp,
    nextLevelXp: span,
    pct,
  };
}

function evaluateAchievements(state: MasteryState): AchievementId[] {
  const have = new Set<AchievementId>(state.achievements);
  const newly: AchievementId[] = [];
  const grant = (id: AchievementId) => {
    if (!have.has(id)) {
      have.add(id);
      newly.push(id);
    }
  };
  const recs = Object.values(state.questions);
  const recoveredTotal = recs.filter(r => r.recoverySuccessCount > 0).length;
  const masteredTotal = recs.filter(r => r.status === 'mastered').length;
  const sharpTotal = recs.filter(r => r.firstAttemptCorrect === true && r.hintLevelUsed === 0).length;

  if (recoveredTotal >= 2) grant('persistent_learner');
  if (masteredTotal >= 3) grant('knowledge_builder');
  if (sharpTotal >= 3) grant('sharp_thinker');
  if (state.skillXp >= 100) grant('explorer');
  if (state.cleanRacesCompleted >= 1) grant('racing_master');
  if (state.worldsFinished >= 1) grant('world_finisher');

  return newly;
}

function qKey(gameId: string, questionId: string): string {
  return `${gameId}::${questionId}`;
}

const kunciHadiahSoal = (gameId: string, questionId: string) => `k:main:${gameId}:${questionId}`;

export function hadiahSoalSudahDiberi(gameId: string, questionId: string): boolean {
  const ids = getMasteryState().rewardIds;
  return ['main', 'first', 'rec', 'rev'].some(j => ids[`k:${j}:${gameId}:${questionId}`]);
}

export function awardXpOnce(
  rewardId: string,
  kind: 'knowledge' | 'skill',
  amount: number,
  extra?: { cleanRace?: boolean; worldFinished?: boolean },
): XpAwardResult {
  const cur = getMasteryState();
  const prevLevel = computeLevelInfo(cur.knowledgeXp + cur.skillXp).level;
  if (cur.rewardIds[rewardId]) {
    return {
      knowledgeDelta: 0,
      skillDelta: 0,
      totalDelta: 0,
      duplicate: true,
      leveledUp: false,
      newLevel: prevLevel,
      newAchievements: [],
    };
  }
  const safeAmt = Math.max(0, Math.round(amount));
  const rewardIds = { ...cur.rewardIds, [rewardId]: true as const };
  const rewardKeys = Object.keys(rewardIds).filter(k => k.startsWith('s:'));
  if (rewardKeys.length > 1500) {
    for (const k of rewardKeys.slice(0, rewardKeys.length - 1500)) delete rewardIds[k];
  }
  const nextBase: MasteryState = {
    ...cur,
    knowledgeXp: cur.knowledgeXp + (kind === 'knowledge' ? safeAmt : 0),
    skillXp: cur.skillXp + (kind === 'skill' ? safeAmt : 0),
    rewardIds,
    cleanRacesCompleted: cur.cleanRacesCompleted + (extra?.cleanRace ? 1 : 0),
    worldsFinished: cur.worldsFinished + (extra?.worldFinished ? 1 : 0),
  };
  const newAchievements = evaluateAchievements(nextBase);
  const next: MasteryState = newAchievements.length
    ? { ...nextBase, achievements: [...nextBase.achievements, ...newAchievements] }
    : nextBase;
  persistAndNotify(next);
  const newLevel = computeLevelInfo(next.knowledgeXp + next.skillXp).level;
  return {
    knowledgeDelta: kind === 'knowledge' ? safeAmt : 0,
    skillDelta: kind === 'skill' ? safeAmt : 0,
    totalDelta: safeAmt,
    duplicate: false,
    leveledUp: newLevel > prevLevel,
    newLevel,
    newAchievements,
  };
}

export function getQuestionMastery(gameId: string, questionId: string): QuestionMasteryRecord | null {
  return getMasteryState().questions[qKey(gameId, questionId)] || null;
}

export function recordHintUsed(gameId: string, questionId: string, category: string, level: number): void {
  const cur = getMasteryState();
  const key = qKey(gameId, questionId);
  const prev = cur.questions[key];
  const clamped = Math.max(0, Math.min(3, Math.round(level)));
  const rec: QuestionMasteryRecord = prev
    ? {
        ...prev,
        hintLevelUsed: Math.max(prev.hintLevelUsed, clamped),
      }
    : {
        questionId,
        gameId,
        category,
        status: 'learning',
        firstAttemptCorrect: null,
        totalAttempts: 0,
        wrongAttempts: 0,
        hintLevelUsed: clamped,
        recoverySuccessCount: 0,
        reviewSuccessCount: 0,
        masteryConfirmed: false,
        timeSpentSec: 0,
        lastAnsweredAt: new Date().toISOString(),
      };
  persistAndNotify({
    ...cur,
    questions: { ...cur.questions, [key]: rec },
  });
}

export function recordQuestionAttempt(params: {
  gameId: string;
  questionId: string;
  category?: string;
  correct: boolean;
  isRecoveryRetry?: boolean;
  isReviewRecall?: boolean;
  hintLevel?: number;
  timeSpentSec?: number;
  remedial?: RemedialIsi;
  pilihan?: number;
}): XpAwardResult {
  catatHasilJawaban(params.correct);
  const cur = getMasteryState();
  const key = qKey(params.gameId, params.questionId);
  const prev = cur.questions[key];
  const prevLevel = computeLevelInfo(cur.knowledgeXp + cur.skillXp).level;
  const now = new Date().toISOString();
  const safeHint = Math.max(prev?.hintLevelUsed || 0, Math.max(0, Math.min(3, params.hintLevel || 0)));
  const spent = Math.max(0, Math.round(params.timeSpentSec || 0));

  let status: MasteryStatus = prev?.status || 'unseen';
  let firstAttemptCorrect: boolean | null = prev?.firstAttemptCorrect ?? null;
  let totalAttempts = (prev?.totalAttempts || 0) + 1;
  let wrongAttempts = (prev?.wrongAttempts || 0) + (params.correct ? 0 : 1);
  let recoverySuccessCount = prev?.recoverySuccessCount || 0;
  let reviewSuccessCount = prev?.reviewSuccessCount || 0;
  let masteryConfirmed = prev?.masteryConfirmed || false;

  const rewardId = kunciHadiahSoal(params.gameId, params.questionId);
  const knowledgeDelta = params.correct && !hadiahSoalSudahDiberi(params.gameId, params.questionId) ? xpSoalUtama(wrongAttempts) : 0;

  if (params.isReviewRecall) {
    if (params.correct) {
      reviewSuccessCount += 1;
      masteryConfirmed = true;
      status = 'mastered';
    } else {
      status = 'learning';
    }
  } else if (params.correct) {
    if (firstAttemptCorrect === null) {
      firstAttemptCorrect = true;
      status = safeHint === 0 ? 'recovered' : 'learning';
    } else if (params.isRecoveryRetry || wrongAttempts > 0) {
      recoverySuccessCount += 1;
      status = 'recovered';
    } else {
      if (safeHint === 0 && totalAttempts >= 2) {
        status = 'mastered';
        masteryConfirmed = true;
      }
    }
  } else {
    if (firstAttemptCorrect === null) firstAttemptCorrect = false;
    status = 'learning';
  }

  const nextRewardIds = { ...cur.rewardIds };
  if (knowledgeDelta > 0) nextRewardIds[rewardId] = true;
  if (params.correct) hapusRemedial(params.gameId, params.questionId);
  else if (!params.isReviewRecall) {
    mulaiRemedial(params.gameId, params.questionId, params.remedial, params.pilihan);
  }

  const nextRec: QuestionMasteryRecord = {
    questionId: params.questionId,
    gameId: params.gameId,
    category: params.category || prev?.category || 'Umum',
    status,
    firstAttemptCorrect,
    totalAttempts,
    wrongAttempts,
    hintLevelUsed: safeHint,
    recoverySuccessCount,
    reviewSuccessCount,
    masteryConfirmed,
    timeSpentSec: (prev?.timeSpentSec || 0) + spent,
    lastAnsweredAt: now,
  };

  const nextLastReview = params.isReviewRecall
    ? { ...cur.lastReviewByGame, [params.gameId]: params.questionId }
    : cur.lastReviewByGame;

  const nextBase: MasteryState = {
    ...cur,
    knowledgeXp: cur.knowledgeXp + knowledgeDelta,
    rewardIds: nextRewardIds,
    questions: { ...cur.questions, [key]: nextRec },
    lastReviewByGame: nextLastReview,
  };
  const newAchievements = evaluateAchievements(nextBase);
  const next: MasteryState = newAchievements.length
    ? { ...nextBase, achievements: [...nextBase.achievements, ...newAchievements] }
    : nextBase;
  persistAndNotify(next);
  const newLevel = computeLevelInfo(next.knowledgeXp + next.skillXp).level;
  return {
    knowledgeDelta,
    skillDelta: 0,
    totalDelta: knowledgeDelta,
    duplicate: params.correct && knowledgeDelta === 0,
    leveledUp: newLevel > prevLevel,
    newLevel,
    newAchievements,
  };
}

function tokenize(text: string): Set<string> {
  const stop = new Set(['yang', 'dan', 'atau', 'dari', 'pada', 'adalah', 'untuk', 'dengan', 'dalam', 'akan', 'tidak', 'apa', 'mana', 'siapa', 'bagaimana', 'termasuk', 'kategori', 'manakah']);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !stop.has(w)),
  );
}

function redactOptionMentions(text: string, options: string[]): string {
  let out = text.trim();
  for (const opt of options) {
    const clean = opt.trim();
    if (clean.length < 3) continue;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), 'konsep terkait');
  }
  return out;
}

export function getProgressiveHints(mission: {
  title: string;
  prompt: string;
  options: string[];
  hint?: string;
  category?: string;
  explanation?: string;
}): ProgressiveHints {
  const topic = mission.category || mission.title || 'materi ini';
  const level1 = `Ingat kembali konteks ${topic}. Perhatikan kata kunci utama yang ditanyakan pada soal.`;

  let level2 = '';
  if (mission.hint && mission.hint.trim().length >= 6) {
    level2 = redactOptionMentions(mission.hint, mission.options);
  } else if (mission.explanation && mission.explanation.trim().length >= 12) {
    const sanitized = redactOptionMentions(mission.explanation, mission.options);
    level2 = sanitized.length > 130 ? `${sanitized.slice(0, 127)}...` : sanitized;
  } else {
    level2 = `Pikirkan fungsi utama dan prinsip kerja dari topik ${topic} sebelum memilih jawaban.`;
  }

  const tokens = Array.from(tokenize(mission.prompt)).slice(0, 3);
  const focusWords = tokens.length > 0 ? tokens.join(', ') : topic;
  const level3 =
    mission.options.length === 2
      ? `Bandingkan pernyataan soal dengan fakta utama tentang "${focusWords}", lalu tentukan apakah pernyataan itu sesuai atau bertentangan.`
      : `Bandingkan peran setiap pilihan terhadap kata kunci "${focusWords}". Singkirkan pilihan yang tidak berkaitan dengan fungsi utamanya.`;

  return { level1, level2, level3 };
}

export function pickRecoveryQuestion(
  gameId: string,
  wrongMission: Mission,
  allMissions: Mission[],
): RecoveryChoice {
  const st = getMasteryState();
  const lastRevId = st.lastReviewByGame[gameId];
  const wrongTokens = tokenize(`${wrongMission.title} ${wrongMission.prompt} ${wrongMission.category || ''}`);

  const candidates = allMissions.filter(m => {
    if (m.id === wrongMission.id) return false;
    if (m.options.length < 2) return false;
    if (typeof m.correctIndex !== 'number') return false;
    const rec = st.questions[qKey(gameId, m.id)];
    if (!rec) return false;
    return rec.firstAttemptCorrect === true || rec.recoverySuccessCount > 0 || rec.status === 'recovered' || rec.status === 'mastered';
  });

  if (candidates.length > 0) {
    const scored = candidates.map(m => {
      const rec = st.questions[qKey(gameId, m.id)];
      let weight = 1;
      if (m.category && wrongMission.category && m.category === wrongMission.category) weight += 4;
      const mTokens = tokenize(`${m.title} ${m.prompt} ${m.category || ''}`);
      for (const t of wrongTokens) {
        if (mTokens.has(t)) weight += 1.5;
      }
      if (rec?.status === 'recovered') weight += 3;
      if (rec?.status === 'learning') weight += 2;
      if (candidates.length > 1 && m.id === lastRevId) weight -= 5;
      return { m, weight };
    });
    scored.sort((a, b) => b.weight - a.weight);
    return { kind: 'review', mission: scored[0].m };
  }

  const hints = getProgressiveHints(wrongMission);
  const focus = Array.from(tokenize(wrongMission.prompt)).slice(0, 2).join(' dan ') || 'kata kunci soal';
  const base = [
    `Cari kata "${focus}", lalu uji setiap pilihan terhadapnya`,
    'Menebak pilihan secara acak sampai terbuka',
    'Memilih jawaban terpanjang tanpa membaca soal lagi',
  ];
  let seed = 0;
  for (const ch of wrongMission.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const shift = seed % base.length;
  const options = base.map((_, i) => base[(i + shift) % base.length]);
  return {
    kind: 'reflection',
    reflection: {
      questionId: wrongMission.id,
      title: `Refleksi Konsep: ${wrongMission.title}`,
      prompt: 'Sebelum mencoba ulang, langkah berpikir mana yang paling tepat?',
      options,
      guideIndex: options.indexOf(base[0]),
      explanation: `Bagus! ${hints.level2}`,
    },
  };
}

export function getGameMasterySummary(gameId: string, totalQuestions: number): GameMasterySummary {
  const st = getMasteryState();
  const records = Object.values(st.questions).filter(r => r.gameId === gameId);
  const learning = records.filter(r => r.status === 'learning').length;
  const recovered = records.filter(r => r.status === 'recovered').length;
  const mastered = records.filter(r => r.status === 'mastered').length;
  const tracked = records.length;
  const unseen = Math.max(0, totalQuestions - tracked);
  const requiringRecovery = records.filter(r => r.wrongAttempts > 0).length;
  const firstCorrect = records.filter(r => r.firstAttemptCorrect === true).length;
  const firstEligible = records.filter(r => r.firstAttemptCorrect !== null).length;
  const solvedFinal = records.filter(r => r.status === 'recovered' || r.status === 'mastered').length;
  const totalAttempts = records.reduce((s, r) => s + r.totalAttempts, 0);
  const totalHintsUsed = records.reduce((s, r) => s + (r.hintLevelUsed > 0 ? r.hintLevelUsed : 0), 0);
  const totalTimeSec = records.reduce((s, r) => s + r.timeSpentSec, 0);
  const totalXp = st.knowledgeXp + st.skillXp;

  return {
    totalTracked: tracked,
    unseen,
    learning,
    recovered,
    mastered,
    requiringRecovery,
    firstAttemptAccuracy: firstEligible > 0 ? Math.round((firstCorrect / firstEligible) * 100) : 0,
    finalAccuracy: totalQuestions > 0 ? Math.round((solvedFinal / totalQuestions) * 100) : 0,
    totalAttempts,
    totalHintsUsed,
    totalTimeSec,
    knowledgeXp: st.knowledgeXp,
    skillXp: st.skillXp,
    totalXp,
    level: computeLevelInfo(totalXp).level,
  };
}

export function getMasteryLabel(status: MasteryStatus): string {
  if (status === 'mastered') return 'Dikuasai';
  if (status === 'recovered') return 'Pulih';
  if (status === 'learning') return 'Belajar';
  return 'Baru';
}

export function getGenreSkillLabel(genre: GameGenre): string {
  if (genre === 'quiz-racing') return 'Skill Balap';
  if (genre === 'sort-match') return 'Skill Klasifikasi';
  if (genre === 'mystery-escape') return 'Skill Deduksi';
  if (genre === 'mystery-island-3d') return 'Skill Eksplorasi 3D';
  return 'Skill Petualangan';
}

export function exportMasteryState(): MasteryState {
  return structuredClone(getMasteryState());
}

export function importMasteryState(raw: unknown): MasteryState {
  if (!raw || typeof raw !== 'object') return getMasteryState();
  const cur = getMasteryState();
  const inc = sanitizeState(raw);
  const mergedQuestions: Record<string, QuestionMasteryRecord> = { ...cur.questions };
  for (const [key, rec] of Object.entries(inc.questions)) {
    const prev = mergedQuestions[key];
    if (!prev || rec.totalAttempts >= prev.totalAttempts || rec.status === 'mastered') {
      mergedQuestions[key] = rec;
    }
  }
  const mergedRewards: Record<string, true> = { ...cur.rewardIds, ...inc.rewardIds };
  const mergedAch = Array.from(new Set<AchievementId>([...cur.achievements, ...inc.achievements]));
  const next: MasteryState = {
    knowledgeXp: Math.max(cur.knowledgeXp, inc.knowledgeXp),
    skillXp: Math.max(cur.skillXp, inc.skillXp),
    xpGreenway: Math.max(cur.xpGreenway, inc.xpGreenway),
    rewardIds: mergedRewards,
    questions: mergedQuestions,
    achievements: mergedAch,
    practiceMode: inc.practiceMode,
    cleanRacesCompleted: Math.max(cur.cleanRacesCompleted, inc.cleanRacesCompleted),
    worldsFinished: Math.max(cur.worldsFinished, inc.worldsFinished),
    lastReviewByGame: { ...cur.lastReviewByGame, ...inc.lastReviewByGame },
  };
  persistAndNotify(next);
  return next;
}

export function collectGameQuestionTelemetry(gameId: string, missions: Mission[]): QuestionTelemetryEntry[] {
  const st = getMasteryState();
  const byId = new Map(missions.map(m => [m.id, m]));
  const records = Object.values(st.questions).filter(r => r.gameId === gameId);
  return records.map(r => {
    const m = byId.get(r.questionId);
    return {
      missionId: r.questionId,
      title: m?.title || r.questionId,
      prompt: m?.prompt || '',
      category: r.category || m?.category || 'Umum',
      firstCorrect: r.firstAttemptCorrect,
      solvedFinal: r.status === 'recovered' || r.status === 'mastered',
      attempts: r.totalAttempts,
      wrongAttempts: r.wrongAttempts,
      recovered: r.status === 'recovered' || r.recoverySuccessCount > 0 || (r.wrongAttempts > 0 && r.status === 'mastered'),
      mastered: r.status === 'mastered',
      hintsUsed: r.hintLevelUsed,
    };
  });
}

export function pickAdaptiveReviewCandidates(
  gameId: string,
  allMissions: Mission[],
  maxCount = 2,
): Mission[] {
  const st = getMasteryState();
  const eligible = allMissions
    .map(mission => {
      const rec = st.questions[qKey(gameId, mission.id)];
      if (!rec) return null;
      if (rec.wrongAttempts <= 0 || rec.masteryConfirmed) return null;
      if (mission.options.length < 2) return null;
      return { mission, rec };
    })
    .filter((entry): entry is { mission: Mission; rec: QuestionMasteryRecord } => Boolean(entry));

  eligible.sort((a, b) => {
    const learningDiff = (a.rec.status === 'learning' ? 0 : 1) - (b.rec.status === 'learning' ? 0 : 1);
    if (learningDiff !== 0) return learningDiff;
    const revDiff = a.rec.reviewSuccessCount - b.rec.reviewSuccessCount;
    if (revDiff !== 0) return revDiff;
    return b.rec.wrongAttempts - a.rec.wrongAttempts;
  });

  return eligible.slice(0, Math.max(1, maxCount)).map(e => e.mission);
}

export function hasPendingAdaptiveReview(gameId: string, allMissions: Mission[]): boolean {
  return pickAdaptiveReviewCandidates(gameId, allMissions, 1).length > 0;
}
