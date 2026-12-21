import { useEffect, useMemo, useRef, useState } from 'react';
import { useHideAssistant } from '../hideAssistant';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  Flame,
  Hand,
  Heart,
  HelpCircle,
  Layers,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Target,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { buzz, sound } from '../audio';
import { getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { DifficultySelector } from './DifficultySelector';
import { deriveSortDeck, shuffleItems } from '../contentAdapter';
import { maxScoreOfGame } from '../storage';
import { useControlPrefs } from '../controls';
import { CharacterCompanion } from './CharacterCompanion';
import { ControlModeToggle } from './ControlModeToggle';
import {
  ArenaBackdrop,
  CardArtwork,
  StationBadge,
  detectArenaTheme,
  getCardFrameTheme,
  getCategoryVisual,
  type ArenaTheme,
} from './CardArtwork';
import type { CharacterPose } from '../characterRenderer';
import {
  awardXpOnce,
  getMasteryState,
  getProgressiveHints,
  recordHintUsed,
  recordQuestionAttempt,
  XP_RULES,
} from '../masteryEngine';
import { DualXpBadge } from './MasteryBadges';
import { RecoveryChallengePanel } from './RecoveryChallengePanel';
import type { AnswerFeedback, AvatarId, DifficultyLevel, EngineSnapshot, GameRecord, Mission, SortMode } from '../types';

interface SortMatchGameProps {
  game: GameRecord;
  playerName: string;
  avatarId?: AvatarId;
  mode: 'solo' | 'class';
  roomCode?: string;
  muted: boolean;
  difficulty?: DifficultyLevel;
  onDifficultyChange?: (level: DifficultyLevel) => void;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
  onToggleMute: () => void;
  onSubmitSort?: (itemId: string, categoryIndex: number) => Promise<AnswerFeedback>;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete: (snap: EngineSnapshot, maxScore: number) => void;
  onExit: () => void;
  holdPause?: boolean;
}

type PlayVariant = 'sort' | 'memory';

interface MemoryCard {
  uid: string;
  pairId: string;
  label: string;
  text: string;
  badge: string;
  accent: string;
  role: 'term' | 'clue';
}

interface BurstDot {
  id: number;
  tx: string;
  ty: string;
  color: string;
}

const ARENA_CLASS: Record<ArenaTheme, string> = {
  lab: 'gs-arena-lab',
  wood: 'gs-arena-wood',
  nature: 'gs-arena-nature',
  chalk: 'gs-arena-chalk',
};

const ARENA_LABEL: Record<ArenaTheme, string> = {
  lab: 'Studio Jaringan Ceria',
  wood: 'Meja Puzzle Ceria',
  nature: 'Taman Eksplorasi',
  chalk: 'Pojok Kata & Budaya',
};

const BURST_COLORS = ['#ffd66b', '#73ddb5', '#66c9f5', '#ff8c79', '#b9a2f7', '#fbbf24'];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function buildMemoryDeck(
  items: { id: string; label: string; categoryIndex?: number; explanation?: string }[],
  categories: string[],
): MemoryCard[] {
  const subset = items.slice(0, 6);
  const explanations = subset.map(it => (it.explanation || '').trim());
  const useConceptClue =
    subset.length > 0 &&
    explanations.every(e => e.length >= 8) &&
    new Set(explanations.map(e => e.toLowerCase())).size === subset.length;

  const cards: MemoryCard[] = [];
  subset.forEach((it, idx) => {
    const catIdx = typeof it.categoryIndex === 'number' ? it.categoryIndex : idx % Math.max(1, categories.length);
    const vis = getCategoryVisual(categories[catIdx] || '', catIdx);
    const catLabel = categories[catIdx] || 'Konsep';
    cards.push({
      uid: `${it.id}-a`,
      pairId: it.id,
      label: it.label,
      text: it.label,
      badge: useConceptClue ? 'Objek' : catLabel,
      accent: vis.rim,
      role: 'term',
    });
    cards.push({
      uid: `${it.id}-b`,
      pairId: it.id,
      label: it.label,
      text: useConceptClue ? explanations[idx].slice(0, 64) : it.label,
      badge: useConceptClue ? 'Fungsi' : catLabel,
      accent: vis.rim,
      role: useConceptClue ? 'clue' : 'term',
    });
  });
  return shuffleItems(cards);
}

function makeBurstDots(originId: number): BurstDot[] {
  const dots: BurstDot[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + (i % 2) * 0.14;
    const dist = 36 + (i % 3) * 18;
    dots.push({
      id: originId + i,
      tx: `${Math.round(Math.cos(angle) * dist)}px`,
      ty: `${Math.round(Math.sin(angle) * dist)}px`,
      color: BURST_COLORS[i % BURST_COLORS.length],
    });
  }
  return dots;
}

export function SortMatchGame({
  game,
  playerName,
  avatarId = 'penjelajah',
  mode,
  roomCode,
  muted,
  difficulty = 'medium',
  onDifficultyChange,
  initialProgress,
  onToggleMute,
  onSubmitSort,
  onProgress,
  onComplete,
  onExit,
  holdPause = false,
}: SortMatchGameProps) {
  useHideAssistant();
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);
  const timedLimit = diffProfile.sortMatch.timedSeconds;
  const allowRestart = !onSubmitSort;
  const hasResume = Boolean(initialProgress?.answeredIds && initialProgress.answeredIds.length > 0);
  const hintStart = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 1 : 2;
  const modeLabels: Record<SortMode, string> = {
    classic: 'Classic',
    timed: `Timed (${timedLimit} dtk)`,
    challenge: `Challenge (${diffProfile.sortMatch.challengeLives} nyawa)`,
  };
  const deck = useMemo(() => deriveSortDeck(game.config), [game.config]);
  const arenaTheme = useMemo(
    () => detectArenaTheme(game.title, deck.categories, game.theme),
    [game.title, deck.categories, game.theme],
  );
  const categoryVisuals = useMemo(
    () => deck.categories.map((cat, idx) => getCategoryVisual(cat, idx)),
    [deck.categories],
  );

  const [variant, setVariant] = useState<PlayVariant>('sort');
  const [phase, setPhase] = useState<'ready' | 'playing'>(hasResume ? 'playing' : 'ready');
  const [sortMode, setSortMode] = useState<SortMode>(game.config.sortMode || 'classic');
  const [order, setOrder] = useState(() => shuffleItems(deck.items));
  const [placed, setPlaced] = useState<Record<string, { categoryIndex: number; correct: boolean }>>(() => {
    const map: Record<string, { categoryIndex: number; correct: boolean }> = {};
    for (const id of initialProgress?.answeredIds || []) {
      map[id] = { categoryIndex: 0, correct: true };
    }
    return map;
  });
  const [wrongAttempts, setWrongAttempts] = useState<Record<string, number>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongShakeId, setWrongShakeId] = useState<string | null>(null);
  const [flashBin, setFlashBin] = useState<{ idx: number; ok: boolean } | null>(null);
  const [hintCharges, setHintCharges] = useState(hintStart);
  const [hintTarget, setHintTarget] = useState<{ itemId: string; binIdx: number } | null>(null);
  const [hintLevels, setHintLevels] = useState<Record<string, number>>({});
  const [recoveryMission, setRecoveryMission] = useState<Mission | null>(null);

  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>(() => buildMemoryDeck(deck.items, deck.categories));
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [memoryLock, setMemoryLock] = useState(false);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryShakeUids, setMemoryShakeUids] = useState<string[]>([]);

  const [prefs, updatePrefs] = useControlPrefs();
  const [volume, setVolume] = useState(() => Math.round(sound.getVolume() * 100));
  const [score, setScore] = useState(initialProgress?.score || 0);
  const [correctCount, setCorrectCount] = useState(initialProgress?.correctCount || 0);
  const [wrongCount, setWrongCount] = useState(initialProgress?.wrongCount || 0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (holdPause) setPaused(true);
  }, [holdPause]);
  const [finished, setFinished] = useState(false);
  const [failedOut, setFailedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string; detail: string } | null>(null);
  const [burstDots, setBurstDots] = useState<BurstDot[]>([]);
  const [dragState, setDragState] = useState<{ id: string; label: string; x: number; y: number; flickTarget: number | null } | null>(null);
  const [hoverBin, setHoverBin] = useState<number | null>(null);
  const [mascotPose, setMascotPose] = useState<CharacterPose>('idle');

  const mascotTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const memoryTimerRef = useRef<number | null>(null);
  const burstSeqRef = useRef(1);
  const binRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const completedSentRef = useRef(false);
  const dragOriginRef = useRef<{ id: string; startX: number; startY: number; startT: number; moved: boolean } | null>(null);

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    [],
  );

  useEffect(() => {
    return () => {
      if (mascotTimerRef.current) window.clearTimeout(mascotTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      if (memoryTimerRef.current) window.clearTimeout(memoryTimerRef.current);
    };
  }, []);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    setOrder(shuffleItems(deck.items));
    setMemoryCards(buildMemoryDeck(deck.items, deck.categories));
  }, [deck.items, deck.categories]);

  useEffect(() => {
    setHintCharges(hintStart);
  }, [hintStart]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && phase === 'playing' && !finished) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [phase, finished]);

  useEffect(() => {
    if (phase !== 'playing' || paused || finished) return;
    const id = window.setInterval(() => setElapsedSec(prev => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase, paused, finished]);

  const remaining = useMemo(() => order.filter(it => !placed[it.id]), [order, placed]);
  const selectedItem = useMemo(
    () => (selectedId ? remaining.find(it => it.id === selectedId) || null : null),
    [selectedId, remaining],
  );
  const maxLives = diffProfile.sortMatch.challengeLives;
  const livesLeft = Math.max(0, maxLives - wrongCount);
  const timeLeft = Math.max(0, timedLimit - elapsedSec);
  const isMemory = variant === 'memory' && allowRestart;
  const totalMemoryPairs = Math.floor(memoryCards.length / 2);
  const totalItems = isMemory ? totalMemoryPairs : deck.items.length;
  const doneCount = isMemory ? matchedPairs.length : Object.keys(placed).length;
  const progressPct = totalItems > 0 ? Math.min(100, Math.round((doneCount / totalItems) * 100)) : 0;
  const maxScore = isMemory
    ? totalMemoryPairs * 120
    : Math.max(maxScoreOfGame(game.config), deck.items.reduce((s, it) => s + (it.points || 100), 0));

  useEffect(() => {
    if (phase !== 'playing' || finished || paused) return;
    if (sortMode === 'timed' && elapsedSec >= timedLimit) {
      finishRun(score, correctCount, wrongCount, doneCount, true);
    }
  }, [elapsedSec, sortMode, finished, paused, timedLimit, phase]);


  function triggerMascot(nextPose: CharacterPose, durationMs = 1100) {
    if (mascotTimerRef.current) window.clearTimeout(mascotTimerRef.current);
    setMascotPose(nextPose);
    mascotTimerRef.current = window.setTimeout(() => setMascotPose('idle'), durationMs);
  }

  function spawnBurst() {
    if (reducedMotion) return;
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstSeqRef.current += 14;
    setBurstDots(makeBurstDots(burstSeqRef.current));
    burstTimerRef.current = window.setTimeout(() => setBurstDots([]), 540);
  }

  function pulseBin(idx: number, ok: boolean) {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    setFlashBin({ idx, ok });
    flashTimerRef.current = window.setTimeout(() => setFlashBin(null), 440);
  }

  function makeSnap(nextScore: number, nextCorrect: number, nextWrong: number, nextDone: number, isDone: boolean): EngineSnapshot {
    return {
      score: nextScore,
      stars: nextCorrect,
      starsTotal: totalItems,
      missionsDone: nextDone,
      missionsTotal: totalItems,
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      elapsedSec,
      nearbyMissionId: null,
      status: isDone ? 'finished' : 'playing',
    };
  }

  function finishRun(nextScore: number, nextCorrect: number, nextWrong: number, nextDone: number, timedOut = false) {
    if (completedSentRef.current) return;
    completedSentRef.current = true;
    setFinished(true);
    if (timedOut) setFailedOut(true);
    sound.win();
    spawnBurst();
    awardXpOnce(`s:sort-done:${game.id}`, 'skill', XP_RULES.puzzleComplete);
    const snap = makeSnap(nextScore, nextCorrect, nextWrong, nextDone, true);
    onProgress?.(snap);
    onComplete(snap, maxScore);
  }

  function findBinAtPoint(x: number, y: number): number | null {
    for (let i = 0; i < binRefs.current.length; i++) {
      const el = binRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
    }
    return null;
  }

  function detectFlickBin(dx: number, dy: number, minDist = 42): number | null {
    const count = deck.categories.length;
    if (count < 2) return null;
    const dist = Math.hypot(dx, dy);
    if (dist < minDist) return null;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (count === 2) {
      if (absX >= minDist * 0.65) return dx < 0 ? 0 : 1;
      return null;
    }
    if (absX >= absY) return dx < 0 ? 0 : 1;
    if (dy < 0 && count >= 3) return 2;
    if (dy > 0 && count >= 4) return 3;
    return null;
  }

  function renderDirectionIcon(idx: number) {
    if (idx === 0) return <ArrowLeft className="w-3.5 h-3.5 shrink-0" />;
    if (idx === 1) return <ArrowRight className="w-3.5 h-3.5 shrink-0" />;
    if (idx === 2) return <ArrowUp className="w-3.5 h-3.5 shrink-0" />;
    if (idx === 3) return <ArrowDown className="w-3.5 h-3.5 shrink-0" />;
    return null;
  }

  function useHint() {
    if (!allowRestart || isMemory || hintCharges <= 0 || remaining.length === 0 || paused || finished) return;
    const focus = selectedItem || remaining[0];
    const nextLvl = Math.min(3, (hintLevels[focus.id] || 0) + 1);
    setHintLevels(prev => ({ ...prev, [focus.id]: nextLvl }));
    setHintCharges(c => Math.max(0, c - 1));
    setSelectedId(focus.id);
    setHintTarget({ itemId: focus.id, binIdx: -1 });
    recordHintUsed(game.id, focus.id, 'Klasifikasi', nextLvl);
    const hints = getProgressiveHints({
      title: focus.label,
      prompt: `Kelompokkan "${focus.label}" ke kategori yang tepat.`,
      options: deck.categories,
      explanation: focus.explanation,
      category: game.title,
    });
    const text = nextLvl === 1 ? hints.level1 : nextLvl === 2 ? hints.level2 : hints.level3;
    sound.open();
    buzz(10);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintTarget(null), 3200);
    setBanner({
      ok: true,
      text: `Petunjuk Level ${nextLvl}/3 · ${focus.label}`,
      detail: text,
    });
  }

  async function placeItem(itemId: string, catIdx: number) {
    if (busy || finished || paused || placed[itemId]) return;
    const item = order.find(x => x.id === itemId);
    if (!item) return;

    setSelectedId(null);
    setHintTarget(null);
    setBusy(true);

    try {
      let fb: AnswerFeedback;
      if (onSubmitSort) {
        fb = await onSubmitSort(item.id, catIdx);
      } else {
        const expected = typeof item.categoryIndex === 'number' ? item.categoryIndex : 0;
        const ok = catIdx === expected;
        const tries = wrongAttempts[item.id] || 0;
        const bonusMult = tries === 0 ? 1 : tries === 1 ? 0.8 : 0.6;
        fb = {
          missionId: item.id,
          correct: ok,
          correctIndex: expected,
          explanation: item.explanation || '',
          pointsEarned: ok ? Math.round((item.points || 100) * bonusMult) : 0,
        };
      }

      if (!onSubmitSort && !fb.correct) {
        const nextWrong = wrongCount + 1;
        const itemWrongTries = (wrongAttempts[item.id] || 0) + 1;
        setWrongCount(nextWrong);
        setWrongAttempts(prev => ({ ...prev, [item.id]: itemWrongTries }));
        setWrongShakeId(item.id);
        window.setTimeout(() => setWrongShakeId(null), 380);
        setStreak(0);
        pulseBin(catIdx, false);
        sound.wrong();
        buzz([32, 24, 32]);
        triggerMascot('hurt', 850);
        recordQuestionAttempt({
          gameId: game.id,
          questionId: item.id,
          category: 'Klasifikasi',
          correct: false,
          hintLevel: hintLevels[item.id] || 0,
        });
        const hints = getProgressiveHints({
          title: item.label,
          prompt: `Kelompokkan "${item.label}" ke kategori yang tepat.`,
          options: deck.categories,
          explanation: fb.explanation,
          category: game.title,
        });
        setBanner({
          ok: false,
          text: 'Kartu kembali — periksa hubungannya!',
          detail: itemWrongTries >= 2 ? hints.level2 : hints.level1,
        });
        if (itemWrongTries >= 2 && !getMasteryState().practiceMode) {
          setRecoveryMission({
            id: item.id,
            title: item.label,
            kind: 'mcq',
            prompt: `Termasuk kategori manakah "${item.label}"?`,
            options: deck.categories,
            correctIndex: typeof item.categoryIndex === 'number' ? item.categoryIndex : 0,
            points: item.points || 100,
            explanation: item.explanation || '',
            category: 'Klasifikasi',
            x: 0,
            y: 0,
          });
        }
        const snap = makeSnap(score, correctCount, nextWrong, doneCount, false);
        onProgress?.(snap);
        if (sortMode === 'challenge' && nextWrong >= maxLives) {
          setFailedOut(true);
          finishRun(score, correctCount, nextWrong, doneCount, true);
        }
        return;
      }

      const nextScore = typeof fb.serverScore === 'number' ? fb.serverScore : score + fb.pointsEarned;
      const nextCorrect = correctCount + (fb.correct ? 1 : 0);
      const nextWrong = wrongCount + (fb.correct ? 0 : 1);
      const nextPlaced = { ...placed, [item.id]: { categoryIndex: fb.correctIndex, correct: fb.correct } };
      const nextDone = Object.keys(nextPlaced).length;

      setPlaced(nextPlaced);
      setScore(nextScore);
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);

      recordQuestionAttempt({
        gameId: game.id,
        questionId: item.id,
        category: deck.categories[fb.correctIndex] || 'Klasifikasi',
        correct: fb.correct,
        hintLevel: hintLevels[item.id] || 0,
      });

      if (fb.correct) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setBestStreak(b => Math.max(b, nextStreak));
        sound.snap();
        if (nextStreak >= 2) sound.combo(nextStreak);
        else sound.correct();
        pulseBin(fb.correctIndex, true);
        spawnBurst();
        awardXpOnce(`s:sort-item:${game.id}:${item.id}`, 'skill', 10);
        buzz([14, 24, 14]);
        triggerMascot('celebrate', 1150);
        setBanner({
          ok: true,
          text: nextStreak >= 2 ? `Hebat! Kombo x${nextStreak} (+${fb.pointsEarned})` : `Benar! +${fb.pointsEarned} poin`,
          detail: fb.explanation || `${item.label} masuk ke ${deck.categories[fb.correctIndex]}!`,
        });
      } else {
        setStreak(0);
        pulseBin(catIdx, false);
        sound.wrong();
        buzz([36, 28, 36]);
        triggerMascot('hurt', 850);
        const hints = getProgressiveHints({
          title: item.label,
          prompt: `Kelompokkan "${item.label}" ke kategori yang tepat.`,
          options: deck.categories,
          category: game.title,
        });
        setBanner({
          ok: false,
          text: 'Belum tepat — pahami konsep kategori!',
          detail: hints.level2,
        });
      }

      const snap = makeSnap(nextScore, nextCorrect, nextWrong, nextDone, false);
      onProgress?.(snap);

      const outOfLives = sortMode === 'challenge' && nextWrong >= maxLives;
      if (outOfLives) {
        setFailedOut(true);
        finishRun(nextScore, nextCorrect, nextWrong, nextDone, true);
      } else if (nextDone >= totalItems) {
        window.setTimeout(() => {
          finishRun(nextScore, nextCorrect, nextWrong, nextDone, false);
        }, 420);
      }
    } catch (err) {
      setBanner({
        ok: false,
        text: 'Gagal memeriksa jawaban',
        detail: err instanceof Error ? err.message : 'Periksa koneksi lalu coba lagi.',
      });
    } finally {
      setBusy(false);
    }
  }

  function handleMemoryTap(card: MemoryCard) {
    if (paused || finished || memoryLock) return;
    if (matchedPairs.includes(card.pairId) || flippedUids.includes(card.uid)) return;
    sound.flip();
    buzz(8);
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length < 2) return;
    setMemoryMoves(m => m + 1);
    const first = memoryCards.find(c => c.uid === nextFlipped[0]);
    if (!first) {
      setFlippedUids([]);
      return;
    }

    if (first.pairId === card.pairId) {
      const nextStreak = streak + 1;
      const bonus = nextStreak >= 2 ? 20 : 0;
      const earned = 100 + bonus;
      const nextScore = score + earned;
      const nextCorrect = correctCount + 1;
      const nextMatched = [...matchedPairs, card.pairId];
      setMatchedPairs(nextMatched);
      setFlippedUids([]);
      setScore(nextScore);
      setCorrectCount(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(b => Math.max(b, nextStreak));
      if (nextStreak >= 2) sound.combo(nextStreak);
      else sound.correct();
      spawnBurst();
      buzz([14, 24, 14]);
      triggerMascot('celebrate', 1100);
      setBanner({
        ok: true,
        text: nextStreak >= 2 ? `Cocok! Kombo x${nextStreak} (+${earned})` : `Pasangan cocok! (+${earned})`,
        detail: card.role === 'clue' ? card.text : `Pasangan "${card.label}" ketemu!`,
      });
      if (nextMatched.length >= totalMemoryPairs) {
        window.setTimeout(() => {
          finishRun(nextScore, nextCorrect, wrongCount, nextMatched.length, false);
        }, 420);
      }
      return;
    }

    const nextWrong = wrongCount + 1;
    setMemoryLock(true);
    setMemoryShakeUids(nextFlipped);
    setWrongCount(nextWrong);
    setStreak(0);
    sound.wrong();
    buzz([28, 22, 28]);
    triggerMascot('hurt', 750);
    setBanner({
      ok: false,
      text: 'Belum cocok, ingat posisinya ya!',
      detail: 'Balik kartu lain untuk menemukan pasangannya.',
    });
    if (memoryTimerRef.current) window.clearTimeout(memoryTimerRef.current);
    memoryTimerRef.current = window.setTimeout(() => {
      setFlippedUids([]);
      setMemoryShakeUids([]);
      setMemoryLock(false);
      if (sortMode === 'challenge' && nextWrong >= maxLives) {
        setFailedOut(true);
        finishRun(score, correctCount, nextWrong, matchedPairs.length, true);
      }
    }, 680);
  }

  function handleCardPointerDown(itemId: string, label: string, e: React.PointerEvent<HTMLButtonElement>) {
    if (busy || finished || paused) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragOriginRef.current = { id: itemId, startX: e.clientX, startY: e.clientY, startT: performance.now(), moved: false };
    setDragState({ id: itemId, label, x: e.clientX, y: e.clientY, flickTarget: null });
  }

  function handleCardPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const orig = dragOriginRef.current;
    if (!orig) return;
    const dx = e.clientX - orig.startX;
    const dy = e.clientY - orig.startY;
    if (Math.hypot(dx, dy) > 10) orig.moved = true;
    const overBin = findBinAtPoint(e.clientX, e.clientY);
    const flickTarget = prefs.mode === 'flick' && overBin === null ? detectFlickBin(dx, dy, 38) : null;
    setDragState(prev => (prev ? { ...prev, x: e.clientX, y: e.clientY, flickTarget } : null));
    setHoverBin(overBin !== null ? overBin : flickTarget);
  }

  function handleCardPointerUp(e: React.PointerEvent<HTMLButtonElement>) {
    const orig = dragOriginRef.current;
    dragOriginRef.current = null;
    const dropIdx = orig?.moved ? findBinAtPoint(e.clientX, e.clientY) : null;
    const dx = orig ? e.clientX - orig.startX : 0;
    const dy = orig ? e.clientY - orig.startY : 0;
    const elapsed = orig ? performance.now() - orig.startT : 9999;
    const flickIdx =
      orig?.moved && dropIdx === null && prefs.mode === 'flick' && elapsed < 380
        ? detectFlickBin(dx, dy, 40)
        : null;
    setDragState(null);
    setHoverBin(null);
    if (!orig) return;
    if (orig.moved && dropIdx !== null) {
      buzz(12);
      placeItem(orig.id, dropIdx);
    } else if (flickIdx !== null) {
      buzz(14);
      placeItem(orig.id, flickIdx);
    } else if (!orig.moved) {
      sound.flip();
      buzz(8);
      setSelectedId(prev => (prev === orig.id ? null : orig.id));
    }
  }

  function handleRestart(nextMode?: SortMode, nextVariant?: PlayVariant, startNow = true) {
    completedSentRef.current = false;
    if (nextMode) setSortMode(nextMode);
    if (nextVariant) setVariant(nextVariant);
    setOrder(shuffleItems(deck.items));
    setPlaced({});
    setWrongAttempts({});
    setSelectedId(null);
    setWrongShakeId(null);
    setFlashBin(null);
    setHintTarget(null);
    setHintCharges(hintStart);
    setMemoryCards(buildMemoryDeck(deck.items, deck.categories));
    setFlippedUids([]);
    setMatchedPairs([]);
    setMemoryLock(false);
    setMemoryMoves(0);
    setMemoryShakeUids([]);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setElapsedSec(0);
    setPaused(false);
    setFinished(false);
    setFailedOut(false);
    setBanner(null);
    if (startNow) setPhase('playing');
  }

  const totalAttempts = correctCount + wrongCount;
  const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
  const ratingStars = failedOut ? 1 : accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;
  const bubbleText = banner
    ? banner.text
    : isMemory
      ? `Cari ${Math.max(0, totalMemoryPairs - matchedPairs.length)} pasangan lagi!`
      : selectedId
        ? 'Ketuk pos tujuan di bawah!'
        : prefs.mode === 'flick'
          ? 'Jentik kartu ke panah posnya!'
          : `Ayo kelompokkan ${remaining.length} kartu!`;
  const bubbleDetail = banner
    ? banner.detail
    : isMemory
      ? `${memoryMoves} langkah · ${diffOption.label}`
      : `${ARENA_LABEL[arenaTheme]} · ${modeLabels[sortMode]}`;
  const bubbleTone = banner
    ? banner.ok
      ? 'bg-[#e2fbf0] border-[#10b981] text-[#064e3b]'
      : 'bg-[#fff0ec] border-[#ff8c79] text-[#7f1d1d]'
    : 'bg-[#fffdf7] border-[#66c9f5] text-[#0f2942]';

  return (
    <div className={`gs-game-stage relative ${ARENA_CLASS[arenaTheme]}`}>
      <ArenaBackdrop theme={arenaTheme} />

      {burstDots.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <div className="relative">
            {burstDots.map(d => (
              <span
                key={d.id}
                className="gs-burst-dot"
                style={
                  {
                    backgroundColor: d.color,
                    '--tx': d.tx,
                    '--ty': d.ty,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>
      )}

      <div className="pointer-events-none relative z-10 flex items-center justify-between gap-2 gs-safe-top pb-1">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => (finished || phase === 'ready' ? onExit() : setPaused(true))}
            aria-label="Kembali"
            className="pointer-events-auto gs-cartoon-hud w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-[#0f2942] active:scale-95 transition-transform"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 gs-cartoon-hud rounded-2xl px-3 py-1.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#ffd66b] text-[#451a03] px-2 py-0.5 font-black text-xs sm:text-sm tabular-nums shrink-0 shadow-xs">
              <Star className="w-3.5 h-3.5 fill-[#b45309] text-[#b45309]" />
              {score}
            </span>
            {phase === 'playing' && (
              <span className="text-xs sm:text-sm font-black text-[#0369a1] tabular-nums shrink-0">
                {doneCount}/{totalItems}
              </span>
            )}
            {streak >= 2 && (
              <span className="inline-flex items-center gap-0.5 text-[#c2410c] text-xs sm:text-sm font-black gs-combo-pop shrink-0">
                <Flame className="w-3.5 h-3.5 fill-[#ff8c79] text-[#c2410c]" />
                x{streak}
              </span>
            )}
            {sortMode === 'challenge' && phase === 'playing' && (
              <span className="inline-flex items-center gap-1 text-[#be123c] text-xs font-black tabular-nums shrink-0">
                <Heart className="w-3.5 h-3.5 fill-[#ff8c79] text-[#be123c]" />
                {livesLeft}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isMemory && phase === 'playing' && (
            <ControlModeToggle
              joystick={false}
              compact
              mode={prefs.mode}
              onChange={next => {
                buzz(10);
                updatePrefs({ mode: next });
              }}
            />
          )}
          <div className="gs-cartoon-hud rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-mono font-black text-[#0f2942] tabular-nums">
            {formatClock(sortMode === 'timed' ? timeLeft : elapsedSec)}
          </div>
          <button
            type="button"
            disabled={finished || phase !== 'playing'}
            onClick={() => setPaused(prev => !prev)}
            aria-label={paused ? 'Lanjutkan permainan' : 'Jeda permainan'}
            className="pointer-events-auto gs-cartoon-hud w-11 h-11 rounded-2xl flex items-center justify-center text-[#0f2942] disabled:opacity-40 active:scale-95 transition-transform"
          >
            {paused ? <Play className="w-5 h-5 fill-[#0284c7] text-[#0284c7]" /> : <Pause className="w-5 h-5 fill-[#0284c7] text-[#0284c7]" />}
          </button>
        </div>
      </div>

      {phase === 'ready' && (
        <div className="gs-scroll-panel relative z-20 flex-1 overflow-y-auto px-3 sm:px-6 py-4 flex items-center justify-center">
          <div className="w-full max-w-md rounded-3xl bg-[#fff5df] border-4 border-white p-5 sm:p-6 shadow-2xl gs-pop space-y-4 ring-4 ring-[#66c9f5]/60">
            <div className="flex items-center gap-3.5">
              <div className="rounded-2xl bg-[#66c9f5]/35 border-2 border-[#66c9f5] p-1 shrink-0">
                <CharacterCompanion avatarId={avatarId} size={66} pose="celebrate" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black text-[#0284c7]">{ARENA_LABEL[arenaTheme]}</p>
                <h2 className="text-xl font-black text-[#0f2942] leading-tight truncate">{game.title}</h2>
                <p className="text-xs font-semibold text-slate-600 mt-0.5">
                  {isMemory
                    ? `Temukan ${totalMemoryPairs} pasangan kartu!`
                    : `${deck.items.length} objek · ${deck.categories.length} pos tujuan`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {deck.items.slice(0, 3).map(it => {
                const ft = getCardFrameTheme(it.id + it.label);
                return (
                  <div
                    key={it.id}
                    className="rounded-2xl p-1.5 border-2 border-b-4 shadow-sm"
                    style={{ background: ft.bg, borderColor: ft.border, borderBottomColor: ft.lip }}
                  >
                    <div className="aspect-[4/3] w-full rounded-xl overflow-hidden" style={{ background: ft.stageBg }}>
                      <CardArtwork label={it.label} id={it.id} />
                    </div>
                  </div>
                );
              })}
            </div>

            {allowRestart && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVariant('sort')}
                  className={`rounded-2xl border-2 border-b-4 p-3 text-left transition-all min-h-[54px] ${
                    variant === 'sort'
                      ? 'border-[#0284c7] bg-[#e0f5ff] text-[#0f2942]'
                      : 'border-[#e5dec9] bg-white text-slate-600'
                  }`}
                >
                  <Layers className="w-4 h-4 text-[#0284c7] mb-1" />
                  <span className="block text-xs font-black">Sortir Objek</span>
                  <span className="block text-[11px] opacity-80">Masukkan ke pos</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVariant('memory')}
                  className={`rounded-2xl border-2 border-b-4 p-3 text-left transition-all min-h-[54px] ${
                    variant === 'memory'
                      ? 'border-[#7c3aed] bg-[#f1ecff] text-[#3b0764]'
                      : 'border-[#e5dec9] bg-white text-slate-600'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 text-[#7c3aed] mb-1" />
                  <span className="block text-xs font-black">Memory Match</span>
                  <span className="block text-[11px] opacity-80">Cocokkan pasangan</span>
                </button>
              </div>
            )}

            {allowRestart && (
              <div className="grid grid-cols-3 gap-1.5">
                {(['classic', 'timed', 'challenge'] as SortMode[]).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSortMode(m)}
                    className={`py-2 px-2 rounded-xl text-xs font-black border-2 border-b-4 min-h-[44px] ${
                      sortMode === m
                        ? 'bg-[#73ddb5] text-[#064e3b] border-[#059669]'
                        : 'bg-white text-slate-700 border-[#e5dec9]'
                    }`}
                  >
                    {m === 'classic' ? 'Classic' : m === 'timed' ? 'Timed' : 'Challenge'}
                  </button>
                ))}
              </div>
            )}

            {onDifficultyChange && (
              <div className="rounded-2xl bg-white border-2 border-[#e5dec9] p-3">
                <DifficultySelector value={difficulty} onChange={onDifficultyChange} genre="sort-match" compact />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                sound.open();
                buzz(12);
                setPhase('playing');
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-b from-[#ffd66b] to-[#f59e0b] hover:from-[#ffe082] hover:to-[#fbbf24] text-[#451a03] border-2 border-white border-b-4 border-b-[#b45309] text-sm font-black inline-flex items-center justify-center gap-2 shadow-xl active:translate-y-0.5 active:border-b-2 transition-all min-h-[52px]"
            >
              <Play className="w-4 h-4 fill-[#451a03]" />
              <span>Mulai Main!</span>
            </button>
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <div
          className={`gs-scroll-panel relative z-10 flex-1 overflow-y-auto px-3 sm:px-6 pt-1 flex flex-col max-w-6xl w-full mx-auto gap-2.5 sm:gap-3 ${
            selectedItem && !isMemory ? 'pb-40 sm:pb-32' : 'pb-5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="shrink-0">
                <CharacterCompanion
                  avatarId={avatarId}
                  size={56}
                  pose={
                    finished && !failedOut
                      ? 'celebrate'
                      : failedOut
                        ? 'hurt'
                        : mascotPose !== 'idle'
                          ? mascotPose
                          : dragState || selectedId || flippedUids.length > 0
                            ? 'walk'
                            : 'idle'
                  }
                />
              </div>
              <div
                role="status"
                className={`gs-speech-bubble border-2 border-b-4 px-3 py-1.5 min-w-0 flex-1 max-w-xl gs-pop ${bubbleTone}`}
              >
                <p className="text-xs sm:text-sm font-black leading-tight flex items-center gap-1.5 truncate">
                  {banner ? (
                    banner.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#dc2626] shrink-0" />
                    )
                  ) : (
                    <Target className="w-4 h-4 text-[#0284c7] shrink-0" />
                  )}
                  <span className="truncate">{bubbleText}</span>
                </p>
                <p className="text-[11px] font-semibold opacity-80 leading-snug truncate">{bubbleDetail}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {allowRestart && !isMemory && remaining.length > 0 && (
                <button
                  type="button"
                  disabled={hintCharges <= 0 || busy}
                  onClick={useHint}
                  aria-label={`Petunjuk (${hintCharges} tersisa)`}
                  className="h-11 px-3 rounded-2xl bg-[#ffd66b] hover:bg-[#ffe082] border-2 border-white border-b-4 border-b-[#d97706] text-[#451a03] text-xs font-black inline-flex items-center gap-1 disabled:opacity-45 active:translate-y-0.5 active:border-b-2 transition-all shadow-sm"
                >
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span className="tabular-nums">{hintCharges}</span>
                </button>
              )}
              <div className="gs-cartoon-hud rounded-2xl px-2.5 py-2 flex items-center gap-1.5">
                <div className="w-10 sm:w-16 h-2.5 rounded-full bg-slate-200 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#66c9f5] via-[#73ddb5] to-[#10b981] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-black text-[#0369a1] tabular-nums">{progressPct}%</span>
              </div>
            </div>
          </div>

          {isMemory ? (
            <div className="gs-arena-mat p-3 sm:p-5 grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
              {memoryCards.map((card, idx) => {
                const isMatched = matchedPairs.includes(card.pairId);
                const isFlipped = isMatched || flippedUids.includes(card.uid);
                const isShaking = memoryShakeUids.includes(card.uid);
                const ft = getCardFrameTheme(card.pairId + card.label);
                return (
                  <button
                    key={card.uid}
                    type="button"
                    disabled={isMatched || memoryLock}
                    data-flipped={isFlipped}
                    onClick={() => handleMemoryTap(card)}
                    aria-label={isFlipped ? card.text : `Kartu tertutup ${idx + 1}`}
                    className={`gs-memory-card h-[124px] sm:h-[154px] w-full text-center ${
                      isShaking ? 'gs-shake-soft' : ''
                    } ${isMatched ? 'opacity-90 scale-[0.98]' : 'active:scale-[0.96]'} transition-transform`}
                  >
                    <div className="gs-memory-inner">
                      <div
                        className="gs-memory-face gs-memory-back !border-white !border-b-[#0284c7]"
                        style={{ background: 'linear-gradient(155deg, #66c9f5 0%, #38bdf8 55%, #0284c7 100%)' }}
                      >
                        <div className="w-11 h-11 rounded-2xl bg-[#ffd66b] border-2 border-white flex items-center justify-center mb-1 shadow-sm">
                          <span className="text-lg font-black text-[#451a03]">{idx + 1}</span>
                        </div>
                        <span className="text-[11px] font-black text-white">Balik</span>
                      </div>
                      <div
                        className={`gs-memory-face gs-memory-front !p-2 justify-between ${
                          isMatched ? '!border-[#10b981] !bg-[#e2fbf0]' : ''
                        }`}
                        style={
                          isMatched
                            ? undefined
                            : { background: ft.bg, borderColor: ft.border, borderBottomColor: ft.lip }
                        }
                      >
                        {card.role === 'term' ? (
                          <>
                            <div className="w-full flex-1 min-h-0 rounded-xl overflow-hidden" style={{ background: ft.stageBg }}>
                              <CardArtwork label={card.label} id={card.pairId} />
                            </div>
                            <span className="text-[11px] sm:text-xs font-black leading-tight line-clamp-2 text-[#0f2942] mt-1">
                              {card.text}
                            </span>
                          </>
                        ) : (
                          <>
                            <span
                              className="text-[10px] font-black rounded-lg px-2 py-0.5 text-white"
                              style={{ backgroundColor: isMatched ? '#059669' : card.accent }}
                            >
                              {card.badge}
                            </span>
                            <span className="text-[11px] sm:text-xs font-bold leading-snug line-clamp-4 break-words text-[#0f2942] my-auto">
                              {card.text}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-3 flex-1 justify-between">
              <div className="gs-arena-mat p-2.5 sm:p-4">
                <div className="flex items-center justify-between gap-2 mb-2 px-1">
                  <span className="text-xs sm:text-sm font-black text-[#0f2942] truncate">
                    {game.title}
                  </span>
                  {prefs.mode === 'flick' && remaining.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#78350f] bg-[#ffd66b] rounded-xl px-2 py-0.5 shrink-0">
                      <Hand className="w-3.5 h-3.5 shrink-0" />
                      Jentik cepat
                    </span>
                  )}
                </div>

                {remaining.length === 0 ? (
                  <div className="py-7 text-center text-sm sm:text-base font-black text-[#065f46]">
                    Semua kartu sudah masuk ke posnya!
                  </div>
                ) : (
                  <div
                    className={`grid gap-2.5 sm:gap-3 ${
                      remaining.length <= 4
                        ? 'grid-cols-2 sm:grid-cols-4'
                        : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                    }`}
                  >
                    {remaining.map(item => {
                      const isDragging = dragState?.id === item.id;
                      const isSelected = selectedId === item.id;
                      const isHinted = hintTarget?.itemId === item.id;
                      const isShaking = wrongShakeId === item.id;
                      const tries = wrongAttempts[item.id] || 0;
                      const ft = getCardFrameTheme(item.id + item.label);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={busy}
                          data-selected={isSelected}
                          onPointerDown={e => handleCardPointerDown(item.id, item.label, e)}
                          onPointerMove={handleCardPointerMove}
                          onPointerUp={handleCardPointerUp}
                          onPointerCancel={() => {
                            dragOriginRef.current = null;
                            setDragState(null);
                            setHoverBin(null);
                          }}
                          style={{
                            background: ft.bg,
                            borderColor: isHinted ? '#f59e0b' : isSelected ? '#0284c7' : ft.border,
                            borderBottomColor: isHinted ? '#b45309' : isSelected ? '#0369a1' : ft.lip,
                          }}
                          className={`gs-game-tile p-2 flex flex-col items-center text-center gap-1.5 min-h-[124px] sm:min-h-[146px] ${
                            isDragging ? 'opacity-35 scale-95' : 'opacity-100'
                          } ${isShaking ? 'gs-shake-soft' : ''} ${isHinted ? 'gs-game-tile-hint' : ''}`}
                        >
                          <span
                            className="absolute top-1.5 right-1.5 z-10 inline-flex items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-[10px] font-black tabular-nums shadow-xs border border-white/80"
                            style={{ backgroundColor: ft.badgeBg, color: ft.badgeText }}
                          >
                            +{item.points || 100}
                          </span>
                          <div
                            className="w-full h-[74px] sm:h-[92px] shrink-0 overflow-hidden rounded-2xl border border-white/80"
                            style={{ backgroundColor: ft.stageBg }}
                          >
                            <CardArtwork label={item.label} id={item.id} />
                          </div>
                          <span className="w-full text-[11px] sm:text-xs font-black leading-tight text-[#0f2942] line-clamp-2 break-words px-0.5">
                            {item.label}
                          </span>
                          {tries > 0 && (
                            <span className="text-[10px] font-black text-[#b45309]">
                              Coba #{tries + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                className={`grid gap-2.5 sm:gap-3 ${
                  deck.categories.length <= 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : deck.categories.length === 3
                      ? 'grid-cols-1 sm:grid-cols-3'
                      : 'grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {deck.categories.map((cat, idx) => {
                  const vis = categoryVisuals[idx] || getCategoryVisual(cat, idx);
                  const matchedInBin = order.filter(it => placed[it.id]?.categoryIndex === idx);
                  const dirIcon = renderDirectionIcon(idx);
                  const showDir = prefs.mode === 'flick' && dirIcon !== null && deck.categories.length <= 4;
                  const isHintBin = hintTarget?.binIdx === idx;
                  const flashClass =
                    flashBin?.idx === idx
                      ? flashBin.ok
                        ? 'gs-bin-flash-ok'
                        : 'gs-bin-flash-bad'
                      : '';
                  return (
                    <button
                      key={`${cat}-${idx}`}
                      ref={el => {
                        binRefs.current[idx] = el;
                      }}
                      type="button"
                      disabled={busy}
                      data-over={hoverBin === idx}
                      data-ready={Boolean(selectedId)}
                      onClick={() => {
                        if (selectedId) {
                          buzz(12);
                          placeItem(selectedId, idx);
                        }
                      }}
                      style={{
                        background: vis.bayBg,
                        borderColor: isHintBin ? '#f59e0b' : vis.bayBorder,
                        borderBottomColor: isHintBin ? '#b45309' : vis.rim,
                      }}
                      className={`gs-station-bay overflow-hidden p-0 text-left flex flex-col min-h-[120px] sm:min-h-[138px] ${flashClass} ${
                        isHintBin ? 'gs-station-bay-hint' : ''
                      }`}
                    >
                      <div
                        className="relative overflow-hidden w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-white border-b-2 border-white/40"
                        style={{ backgroundColor: vis.rim, backgroundImage: `${vis.headerBg}` }}
                      >
                        <span aria-hidden="true" className="pointer-events-none absolute inset-0 gs-awning-bar" />
                        <div className="relative z-10 flex items-center gap-2 min-w-0">
                          <span className="w-9 h-9 rounded-2xl bg-white/25 border-2 border-white/60 flex items-center justify-center shrink-0 shadow-xs">
                            <StationBadge icon={vis.icon} className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <span className="block text-sm sm:text-base font-black leading-tight truncate drop-shadow-xs">
                              {cat}
                            </span>
                            {showDir && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black text-white/95">
                                {dirIcon}
                                Jentik ke sini
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="relative z-10 text-sm font-black tabular-nums rounded-xl bg-white text-[#0f2942] px-2.5 py-0.5 shrink-0 shadow-xs">
                          {matchedInBin.length}
                        </span>
                      </div>

                      <div className="p-2.5 sm:p-3 flex flex-wrap gap-1.5 w-full flex-1 items-start content-start">
                        {matchedInBin.length === 0 ? (
                          <div className="w-full h-full min-h-[54px] rounded-2xl border-2 border-dashed border-black/15 bg-white/55 flex items-center justify-center px-3 text-center text-xs font-extrabold text-[#1e293b]/80">
                            {isHintBin
                              ? 'Taruh kartu bercahaya di sini!'
                              : selectedId
                                ? 'Ketuk untuk masukkan!'
                                : 'Area siap menerima kartu'}
                          </div>
                        ) : (
                          matchedInBin.map(m => {
                            const ok = placed[m.id]?.correct;
                            return (
                              <span
                                key={m.id}
                                style={{ backgroundColor: vis.chipBg, color: vis.chipText }}
                                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black shadow-xs gs-pop border border-white/40"
                              >
                                {ok ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#bbf7d0] shrink-0" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5 text-[#fecaca] shrink-0" />
                                )}
                                <span className="truncate max-w-[160px]">{m.label}</span>
                              </span>
                            );
                          })
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'playing' && !isMemory && selectedItem && !paused && !finished && (
        <div className="relative z-20 gs-safe-bottom px-3 pt-2.5 bg-[#fff5df]/95 backdrop-blur-md border-t-4 border-[#66c9f5] shadow-2xl gs-pop">
          <div className="max-w-5xl mx-auto space-y-2">
            <div className="flex items-center justify-between gap-2 text-[#0f2942]">
              <span className="text-xs font-extrabold truncate">
                Masukkan <strong className="text-[#0284c7]">{selectedItem.label}</strong> ke pos:
              </span>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Batalkan pilihan kartu"
                className="w-9 h-9 rounded-xl bg-white border-2 border-[#e5dec9] flex items-center justify-center shrink-0 text-[#0f2942]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className={`grid gap-2 ${
                deck.categories.length <= 2
                  ? 'grid-cols-2'
                  : deck.categories.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {deck.categories.map((cat, idx) => {
                const vis = categoryVisuals[idx] || getCategoryVisual(cat, idx);
                return (
                  <button
                    key={`dock-${cat}-${idx}`}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      buzz(12);
                      placeItem(selectedItem.id, idx);
                    }}
                    className="min-h-[48px] px-2.5 py-2 rounded-2xl text-xs sm:text-sm font-black text-white border-2 border-white/70 border-b-4 border-b-black/25 shadow-md active:translate-y-0.5 transition-transform flex items-center justify-center gap-1.5 text-center leading-tight"
                    style={{ background: vis.headerBg }}
                  >
                    {prefs.mode === 'flick' && deck.categories.length <= 4 && renderDirectionIcon(idx)}
                    <span className="truncate">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {dragState && (
        <div
          className="fixed z-50 pointer-events-none rounded-2xl bg-[#fffdf7] text-[#0f2942] p-2 shadow-2xl w-[138px] flex flex-col items-center gap-1 border-3 border-[#66c9f5]"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: 'translate(-50%, -115%) rotate(-3deg)',
          }}
        >
          <div className="w-full h-16 overflow-hidden rounded-xl bg-[#f0faff]">
            <CardArtwork label={dragState.label} id={dragState.id} />
          </div>
          <span className="text-[11px] font-black truncate max-w-[120px]">{dragState.label}</span>
          {dragState.flickTarget !== null && (
            <span className="text-[10px] font-black text-[#0284c7] inline-flex items-center gap-1">
              {renderDirectionIcon(dragState.flickTarget)}
              <span className="truncate max-w-[100px]">{deck.categories[dragState.flickTarget]}</span>
            </span>
          )}
        </div>
      )}

      {paused && !finished && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-[#0f2942]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-[#fff5df] border-4 border-white p-4 sm:p-5 shadow-2xl gs-pop space-y-4 ring-4 ring-[#66c9f5]/50">
            <div className="text-center">
              <p className="text-xs font-black text-[#0284c7]">Permainan dijeda</p>
              <h3 className="text-xl font-black text-[#0f2942] mt-0.5 truncate">{game.title}</h3>
              <p className="text-xs font-semibold text-slate-600 mt-0.5">
                {mode === 'class' ? `Ruang ${roomCode || ''}` : 'Single Player'} · {playerName}
                {onSubmitSort ? ' · Penilaian server' : ' · Nilai di perangkat ini'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-b from-[#73ddb5] to-[#10b981] text-[#064e3b] border-2 border-white border-b-4 border-b-[#047857] text-sm font-black inline-flex items-center justify-center gap-1.5 min-h-[46px]"
            >
              <Play className="w-4 h-4 fill-[#064e3b]" />
              <span>Lanjutkan</span>
            </button>
            <div className="rounded-2xl bg-white border-2 border-[#e5dec9] p-3.5 space-y-3 text-sm">
              {!isMemory && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-slate-700">Mode Kontrol HP</span>
                  <ControlModeToggle
              joystick={false}
                    mode={prefs.mode}
                    onChange={next => {
                      buzz(10);
                      updatePrefs({ mode: next });
                    }}
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                  <Vibrate className="w-4 h-4" />
                  Getar Sentuh
                </span>
                <button
                  type="button"
                  onClick={() => updatePrefs({ haptic: !prefs.haptic })}
                  className="gs-btn-secondary px-3 py-1.5 text-xs min-h-[38px]"
                >
                  {prefs.haptic ? 'Aktif' : 'Mati'}
                </button>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    Efek Suara
                  </span>
                  <button type="button" onClick={onToggleMute} className="gs-btn-secondary px-3 py-1.5 text-xs min-h-[38px]">
                    {muted ? 'Mati' : 'Aktif'}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="w-12 shrink-0">Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={muted ? 0 : volume}
                    aria-label="Volume efek suara"
                    onChange={e => {
                      const next = Number(e.target.value);
                      setVolume(next);
                      sound.setVolume(next / 100);
                      if (muted && next > 0) onToggleMute();
                    }}
                    className="flex-1 accent-[#0284c7]"
                  />
                  <span className="w-9 text-right tabular-nums font-bold">{muted ? '0%' : `${volume}%`}</span>
                </label>
              </div>
              {allowRestart && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-slate-700">Mode Tantangan</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['classic', 'timed', 'challenge'] as SortMode[]).map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleRestart(m)}
                        className={`py-1.5 rounded-xl text-[11px] font-black border min-h-[38px] ${
                          sortMode === m
                            ? 'bg-[#66c9f5] text-[#082f49] border-[#0284c7]'
                            : 'bg-white text-slate-700 border-[#e5dec9]'
                        }`}
                      >
                        {m === 'classic' ? 'Classic' : m === 'timed' ? 'Timed' : 'Challenge'}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              {allowRestart && (
                <button
                  type="button"
                  onClick={() => handleRestart()}
                  className="gs-btn-secondary flex-1 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi</span>
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-danger flex-1 py-2.5 text-sm font-bold min-h-[44px]">
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {finished && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-[#0f2942]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-[#fff5df] border-4 border-white p-5 sm:p-6 text-center shadow-2xl gs-pop ring-4 ring-[#ffd66b]">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#ffd66b] border-2 border-white text-[#451a03] flex items-center justify-center shadow-md">
              <Trophy className="w-8 h-8" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-2">
              {[1, 2, 3].map(n => (
                <Star
                  key={n}
                  className={`w-8 h-8 ${n <= ratingStars ? 'text-[#f59e0b] fill-[#ffd66b] gs-combo-pop' : 'text-slate-300'}`}
                />
              ))}
            </div>
            <p className="mt-2 text-xs font-black text-[#059669]">
              {failedOut ? 'Sesi berakhir' : isMemory ? 'Semua pasangan ketemu!' : 'Level selesai!'}
            </p>
            <h3 className="mt-1 text-2xl font-black text-[#0f2942]">{game.title}</h3>
            <p className="mt-0.5 text-sm font-semibold text-slate-600">{playerName}</p>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
              <div className="rounded-2xl bg-[#e0f5ff] border-2 border-[#66c9f5] p-2.5">
                <span className="block text-[11px] font-bold text-[#075985]">Skor</span>
                <span className="block text-lg font-black text-[#0284c7]">{score}</span>
              </div>
              <div className="rounded-2xl bg-[#e2fbf0] border-2 border-[#73ddb5] p-2.5">
                <span className="block text-[11px] font-bold text-[#065f46]">Akurasi</span>
                <span className="block text-lg font-black text-[#047857]">{accuracy}%</span>
              </div>
              <div className="rounded-2xl bg-[#fff8dc] border-2 border-[#ffd66b] p-2.5">
                <span className="block text-[11px] font-bold text-[#92400e]">Kombo</span>
                <span className="block text-lg font-black text-[#d97706]">x{bestStreak}</span>
              </div>
              <div className="rounded-2xl bg-[#f3eeff] border-2 border-[#b9a2f7] p-2.5">
                <span className="block text-[11px] font-bold text-[#5b21b6]">Waktu</span>
                <span className="block text-lg font-black text-[#6d28d9]">{formatClock(elapsedSec)}</span>
              </div>
            </div>
            <div className="mt-4">
              <DualXpBadge />
            </div>
            <div className="mt-5 flex flex-col sm:flex-row gap-2">
              {allowRestart && (
                <button
                  type="button"
                  onClick={() => handleRestart()}
                  className="flex-1 py-2.5 rounded-2xl bg-[#73ddb5] text-[#064e3b] border-2 border-white border-b-4 border-b-[#059669] text-sm font-black min-h-[46px]"
                >
                  Main lagi
                </button>
              )}
              {allowRestart && (
                <button
                  type="button"
                  onClick={() => handleRestart(sortMode, variant === 'sort' ? 'memory' : 'sort')}
                  className="flex-1 py-2.5 rounded-2xl bg-[#b9a2f7] text-[#3b0764] border-2 border-white border-b-4 border-b-[#7c3aed] text-sm font-black min-h-[46px]"
                >
                  {variant === 'sort' ? 'Coba Memory' : 'Coba Sortir'}
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="flex-1 py-2.5 rounded-2xl bg-[#ffd66b] text-[#451a03] border-2 border-white border-b-4 border-b-[#d97706] text-sm font-black min-h-[46px]"
              >
                Daftar game
              </button>
            </div>
          </div>
        </div>
      )}

      {recoveryMission && (
        <RecoveryChallengePanel
          gameId={game.id}
          missedMission={recoveryMission}
          allMissions={deck.items.map(it => ({
            id: it.id,
            title: it.label,
            kind: 'mcq' as const,
            prompt: `Termasuk kategori manakah "${it.label}"?`,
            options: deck.categories,
            correctIndex: typeof it.categoryIndex === 'number' ? it.categoryIndex : 0,
            points: it.points || 100,
            explanation: it.explanation || '',
            category: 'Klasifikasi',
            x: 0,
            y: 0,
          }))}
          contextLabel="Pemulihan Klasifikasi Kartu"
          onRecovered={() => {
            const recoveredItem = deck.items.find(it => it.id === recoveryMission.id);
            setRecoveryMission(null);
            if (!recoveredItem) return;
            const targetCat = typeof recoveredItem.categoryIndex === 'number' ? recoveredItem.categoryIndex : 0;
            const earned = Math.max(40, Math.round((recoveredItem.points || 100) * 0.6));
            const nextScore = score + earned;
            const nextCorrect = correctCount + 1;
            const nextPlaced = { ...placed, [recoveredItem.id]: { categoryIndex: targetCat, correct: true } };
            const nextDone = Object.keys(nextPlaced).length;
            setPlaced(nextPlaced);
            setScore(nextScore);
            setCorrectCount(nextCorrect);
            pulseBin(targetCat, true);
            spawnBurst();
            triggerMascot('celebrate', 1000);
            setBanner({
              ok: true,
              text: `Berhasil dipulihkan! +${earned} poin`,
              detail: recoveredItem.explanation || `${recoveredItem.label} berhasil diklasifikasikan!`,
            });
            const snap = makeSnap(nextScore, nextCorrect, wrongCount, nextDone, false);
            onProgress?.(snap);
            if (nextDone >= totalItems) {
              window.setTimeout(() => {
                finishRun(nextScore, nextCorrect, wrongCount, nextDone, false);
              }, 420);
            }
          }}
        />
      )}
    </div>
  );
}
