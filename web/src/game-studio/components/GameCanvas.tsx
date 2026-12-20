import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  Compass,
  DoorOpen,
  Gamepad2,
  Hand,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { PlatformGameEngine } from '../engine';
import { sound } from '../audio';
import { getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { DifficultySelector } from './DifficultySelector';
import { AVATAR_OPTIONS } from '../templates';
import { maxScoreOfGame } from '../storage';
import type { AnswerFeedback, AvatarId, DifficultyLevel, EngineSnapshot, GameRecord, GameTheme, Mission } from '../types';

const STORY_BEATS: Record<GameTheme, { title: string; premise: string; relic: string; effect: string; portal: string }> = {
  hutan: {
    title: 'Misi Menara Rimba',
    premise: 'Lampu jalur hutan padam. Aktifkan setiap pos dengan jawaban benar agar gerbang kembali menyala.',
    relic: 'Lentera',
    effect: 'Jalur cahaya rimba menyala ke pos berikutnya!',
    portal: 'Gerbang Rimba',
  },
  sekolah: {
    title: 'Ekspedisi Kampus Ilmu',
    premise: 'Kumpulkan seluruh kunci pos belajar untuk membuka pintu kelulusan di ujung lorong.',
    relic: 'Lencana',
    effect: 'Jalur koridor menuju pos berikutnya kini terbuka!',
    portal: 'Gerbang Ilmu',
  },
  bengkel: {
    title: 'Operasi Daya Bengkel',
    premise: 'Hubungkan kembali arus energi di tiap pos kerja supaya gerbang utama bisa beroperasi.',
    relic: 'Sekring',
    effect: 'Kabel daya menuju pos kerja berikutnya aktif!',
    portal: 'Gerbang Utama',
  },
  laboratorium: {
    title: 'Pemulihan Energi Lab',
    premise: 'Nyalakan seluruh stasiun riset dengan analisis yang tepat untuk membuka portal keluar.',
    relic: 'Inti Energi',
    effect: 'Konduit energi menuju stasiun berikutnya aktif!',
    portal: 'Portal Keluar',
  },
  nusantara: {
    title: 'Jejak Prasasti Nusantara',
    premise: 'Ungkap petunjuk di setiap pos candi agar gerbang pusaka di ujung jalur terbuka.',
    relic: 'Prasasti',
    effect: 'Cahaya pusaka menuntunmu ke pos berikutnya!',
    portal: 'Gerbang Pusaka',
  },
};

type CtrlSize = 'sm' | 'md' | 'lg';
type CtrlMode = 'buttons' | 'flick';
type MoveKey = 'left' | 'right' | 'jump';

interface FlickTracker {
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startT: number;
  lastT: number;
  dir: -1 | 0 | 1;
  jumpedInStroke: boolean;
  isDrag: boolean;
}

interface FlickIndicator {
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  dir: -1 | 0 | 1;
  jump: boolean;
}

const PREFS_KEY = 'rutusdev.game-studio.prefs.v1';
const TUTORIAL_KEY = 'rutusdev.game-studio.tutorial.v1';
const FLICK_TUTORIAL_KEY = 'rutusdev.game-studio.flick-tutorial.v1';

interface ControlPrefs {
  mode: CtrlMode;
  size: CtrlSize;
  haptic: boolean;
}

const SIZE_MAP: Record<CtrlSize, { move: string; jump: string; label: string }> = {
  sm: { move: 'w-14 h-14', jump: 'w-16 h-16', label: 'Kecil' },
  md: { move: 'w-16 h-16', jump: 'w-[4.75rem] h-[4.75rem]', label: 'Normal' },
  lg: { move: 'w-[4.5rem] h-[4.5rem]', jump: 'w-[5.25rem] h-[5.25rem]', label: 'Besar' },
};

function readPrefs(): ControlPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    const mode: CtrlMode = raw?.mode === 'flick' ? 'flick' : 'buttons';
    const size: CtrlSize = raw?.size === 'sm' || raw?.size === 'lg' ? raw.size : 'md';
    return { mode, size, haptic: raw?.haptic !== false };
  } catch {
    return { mode: 'buttons', size: 'md', haptic: true };
  }
}

function savePrefs(p: ControlPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    return;
  }
}

function readTutorialSeen(mode: CtrlMode): boolean {
  try {
    return localStorage.getItem(mode === 'flick' ? FLICK_TUTORIAL_KEY : TUTORIAL_KEY) === '1';
  } catch {
    return true;
  }
}

function markTutorialSeen(mode: CtrlMode) {
  try {
    localStorage.setItem(mode === 'flick' ? FLICK_TUTORIAL_KEY : TUTORIAL_KEY, '1');
  } catch {
    return;
  }
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface GameCanvasProps {
  game: GameRecord;
  playerName: string;
  avatarId: AvatarId;
  mode: 'solo' | 'class';
  roomCode?: string;
  muted: boolean;
  difficulty?: DifficultyLevel;
  onDifficultyChange?: (level: DifficultyLevel) => void;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
  onToggleMute: () => void;
  onAvatarChange?: (avatar: AvatarId) => void;
  onSubmitAnswer?: (missionId: string, answerIndex: number) => Promise<AnswerFeedback>;
  onStarCollect?: (starsCount: number) => void;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete: (snap: EngineSnapshot, maxScore: number) => void;
  onExit: () => void;
}

export function GameCanvas({
  game,
  playerName,
  avatarId,
  mode,
  roomCode,
  muted,
  difficulty = 'medium',
  onDifficultyChange,
  initialProgress,
  onToggleMute,
  onAvatarChange,
  onSubmitAnswer,
  onStarCollect,
  onProgress,
  onComplete,
  onExit,
}: GameCanvasProps) {
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PlatformGameEngine | null>(null);
  const activePointersRef = useRef<Map<number, MoveKey>>(new Map());
  const flickPointersRef = useRef<Map<number, FlickTracker>>(new Map());
  const flickMoveTimerRef = useRef<number | null>(null);
  const flickJumpTimerRef = useRef<number | null>(null);
  const flickMomentumDirRef = useRef<-1 | 0 | 1>(0);
  const flickJumpPulseRef = useRef(false);

  const [snap, setSnap] = useState<EngineSnapshot>({
    score: initialProgress?.score || 0,
    stars: 0,
    starsTotal: game.config.stars.length,
    missionsDone: initialProgress?.answeredIds.length || 0,
    missionsTotal: game.config.missions.length,
    correctCount: initialProgress?.correctCount || 0,
    wrongCount: initialProgress?.wrongCount || 0,
    elapsedSec: 0,
    nearbyMissionId: null,
    status: 'playing',
  });
  const [paused, setPaused] = useState(false);
  const [prefs, setPrefs] = useState<ControlPrefs>(() => readPrefs());
  const [showIntro, setShowIntro] = useState(() => !(initialProgress?.answeredIds?.length));
  const [showTutorial, setShowTutorial] = useState(() => !readTutorialSeen(readPrefs().mode));
  const [storyBanner, setStoryBanner] = useState<{ text: string; kind: 'clue' | 'portal' | 'retry' } | null>(null);
  const [missionStates, setMissionStates] = useState<Array<{ id: string; title: string; xNorm: number; state: 'pending' | 'retry' | 'solved' }>>([]);
  const storyTimerRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState<{ left: boolean; right: boolean; jump: boolean }>({
    left: false,
    right: false,
    jump: false,
  });
  const [flickVisual, setFlickVisual] = useState<FlickIndicator | null>(null);

  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [retryCounts, setRetryCounts] = useState<Record<string, number>>({});
  const story = STORY_BEATS[game.theme] || STORY_BEATS.hutan;

  const progressCbRef = useRef(onProgress);
  const starCbRef = useRef(onStarCollect);
  const completeCbRef = useRef(onComplete);
  progressCbRef.current = onProgress;
  starCbRef.current = onStarCollect;
  completeCbRef.current = onComplete;

  const vibrate = (ms: number | number[]) => {
    if (!prefs.haptic) return;
    try {
      navigator.vibrate?.(ms);
    } catch {
      return;
    }
  };

  const syncTouchFromPointers = () => {
    const vals = new Set(activePointersRef.current.values());
    const next = {
      left: vals.has('left'),
      right: vals.has('right'),
      jump: vals.has('jump'),
    };
    setPressed(next);
    engineRef.current?.setTouchInput(next);
  };

  const syncFlickInput = () => {
    let left = flickMomentumDirRef.current === -1;
    let right = flickMomentumDirRef.current === 1;
    for (const tr of flickPointersRef.current.values()) {
      if (tr.dir === -1) left = true;
      if (tr.dir === 1) right = true;
    }
    const next = { left, right, jump: flickJumpPulseRef.current };
    setPressed(next);
    engineRef.current?.setTouchInput(next);
  };

  const clearFlickTimers = () => {
    if (flickMoveTimerRef.current !== null) {
      window.clearTimeout(flickMoveTimerRef.current);
      flickMoveTimerRef.current = null;
    }
    if (flickJumpTimerRef.current !== null) {
      window.clearTimeout(flickJumpTimerRef.current);
      flickJumpTimerRef.current = null;
    }
    flickMomentumDirRef.current = 0;
    flickJumpPulseRef.current = false;
  };

  const triggerFlickJump = () => {
    flickJumpPulseRef.current = true;
    vibrate(12);
    if (flickJumpTimerRef.current !== null) window.clearTimeout(flickJumpTimerRef.current);
    syncFlickInput();
    flickJumpTimerRef.current = window.setTimeout(() => {
      flickJumpPulseRef.current = false;
      flickJumpTimerRef.current = null;
      syncFlickInput();
    }, 130);
  };

  const clearAllPointers = () => {
    activePointersRef.current.clear();
    flickPointersRef.current.clear();
    clearFlickTimers();
    setFlickVisual(null);
    const empty = { left: false, right: false, jump: false };
    setPressed(empty);
    engineRef.current?.setTouchInput(empty);
  };

  const dismissTutorial = () => {
    if (!showTutorial) return;
    setShowTutorial(false);
    markTutorialSeen(prefs.mode);
  };

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    engineRef.current?.setAvatar(avatarId);
  }, [avatarId]);

  useEffect(() => {
    engineRef.current?.setDifficulty(difficulty);
  }, [difficulty]);

  const showStoryBanner = (text: string, kind: 'clue' | 'portal' | 'retry') => {
    setStoryBanner({ text, kind });
    if (storyTimerRef.current !== null) window.clearTimeout(storyTimerRef.current);
    storyTimerRef.current = window.setTimeout(() => {
      setStoryBanner(null);
      storyTimerRef.current = null;
    }, 3800);
  };

  useEffect(() => {
    engineRef.current?.setPaused(paused || showIntro);
    if (paused || showIntro) clearAllPointers();
  }, [paused, showIntro]);

  useEffect(() => {
    clearAllPointers();
    setShowTutorial(!readTutorialSeen(prefs.mode));
  }, [prefs.mode]);

  useEffect(() => {
    return () => {
      clearFlickTimers();
      if (storyTimerRef.current !== null) window.clearTimeout(storyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let engine: PlatformGameEngine | null = null;
    engine = new PlatformGameEngine(canvas, game.config, avatarId, {
      onSnapshot: next => {
        setSnap(next);
        if (engine) setMissionStates(engine.getMissionStates());
      },
      onOpenMission: mission => {
        clearAllPointers();
        dismissTutorial();
        setActiveMission(mission);
        setShowHint(false);
        setPickedIndex(null);
        setFeedback(null);
        setSubmitError('');
      },
      onStarCollect: starsCollected => {
        vibrate(14);
        starCbRef.current?.(starsCollected);
        if (engine) progressCbRef.current?.(engine.getSnapshot());
      },
      onStoryEvent: (message, kind) => {
        showStoryBanner(message, kind);
      },
      onFinish: finalSnap => {
        clearAllPointers();
        vibrate([30, 40, 60]);
        const maxScore = maxScoreOfGame(game.config);
        completeCbRef.current(finalSnap, maxScore);
        progressCbRef.current?.(finalSnap);
      },
    });
    engine.setAllowRetry(!onSubmitAnswer);
    engine.setDifficulty(difficulty);
    if (initialProgress) engine.hydrateProgress(initialProgress);
    engine.setPaused(showIntro || paused);
    setMissionStates(engine.getMissionStates());
    engineRef.current = engine;
    return () => {
      engine?.destroy();
      engineRef.current = null;
    };
  }, [game.id, game.updatedAt]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (activeMission) {
        if (feedback && (e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          continueAfterMission();
          return;
        }
        if (!feedback && !submitting && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          if (idx >= 0 && idx < activeMission.options.length) {
            e.preventDefault();
            handleChoose(idx);
          }
        }
        return;
      }
      if (snap.status === 'finished' || showIntro) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPaused(prev => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [activeMission, feedback, pickedIndex, submitting, snap.status, showIntro]);

  function handlePointerDown(control: MoveKey, e: React.PointerEvent<HTMLButtonElement>) {
    if (paused || activeMission || snap.status === 'finished') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    activePointersRef.current.set(e.pointerId, control);
    syncTouchFromPointers();
    dismissTutorial();
    vibrate(control === 'jump' ? 12 : 8);
  }

  function handlePointerEnd(e: React.PointerEvent<HTMLButtonElement>) {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.delete(e.pointerId);
    syncTouchFromPointers();
  }

  function handleFlickDown(e: React.PointerEvent<HTMLDivElement>) {
    if (paused || activeMission || snap.status === 'finished') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (flickMoveTimerRef.current !== null) {
      window.clearTimeout(flickMoveTimerRef.current);
      flickMoveTimerRef.current = null;
      flickMomentumDirRef.current = 0;
    }
    const now = performance.now();
    flickPointersRef.current.set(e.pointerId, {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      startT: now,
      lastT: now,
      dir: 0,
      jumpedInStroke: false,
      isDrag: false,
    });
    setFlickVisual({
      anchorX: e.clientX,
      anchorY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      dir: 0,
      jump: false,
    });
    dismissTutorial();
  }

  function handleFlickMove(e: React.PointerEvent<HTMLDivElement>) {
    const tr = flickPointersRef.current.get(e.pointerId);
    if (!tr || paused || activeMission || snap.status === 'finished') return;
    e.preventDefault();
    const now = performance.now();
    const dx = e.clientX - tr.startX;
    const dy = e.clientY - tr.startY;
    const stepDt = Math.max(8, now - tr.lastT);
    const stepVy = (e.clientY - tr.lastY) / stepDt;
    const stepDy = e.clientY - tr.lastY;

    if (Math.hypot(dx, dy) > 14) tr.isDrag = true;

    const prevDir = tr.dir;
    if (dx <= -20) tr.dir = -1;
    else if (dx >= 20) tr.dir = 1;
    else if (Math.abs(dx) < 10) tr.dir = 0;
    if (tr.dir !== prevDir && tr.dir !== 0) vibrate(8);

    const isUpwardFlick = (dy <= -34 && !tr.jumpedInStroke) || (stepVy <= -0.55 && stepDy <= -12 && !tr.jumpedInStroke);
    if (isUpwardFlick) {
      tr.jumpedInStroke = true;
      triggerFlickJump();
    } else if (stepDy > 14) {
      tr.jumpedInStroke = false;
    }

    tr.lastX = e.clientX;
    tr.lastY = e.clientY;
    tr.lastT = now;

    syncFlickInput();
    const clampDist = 52;
    const dist = Math.hypot(dx, dy);
    const ratio = dist > clampDist ? clampDist / dist : 1;
    setFlickVisual({
      anchorX: tr.startX,
      anchorY: tr.startY,
      x: tr.startX + dx * ratio,
      y: tr.startY + dy * ratio,
      dir: tr.dir,
      jump: flickJumpPulseRef.current,
    });
  }

  function handleFlickEnd(e: React.PointerEvent<HTMLDivElement>) {
    const tr = flickPointersRef.current.get(e.pointerId);
    if (!tr) return;
    flickPointersRef.current.delete(e.pointerId);

    const now = performance.now();
    const elapsed = now - tr.startT;
    const dx = e.clientX - tr.startX;
    const dy = e.clientY - tr.startY;
    const totalDist = Math.hypot(dx, dy);
    const otherActive = flickPointersRef.current.size > 0;

    if (!tr.isDrag && totalDist < 16 && elapsed < 240) {
      if (snap.nearbyMissionId && !otherActive) {
        vibrate(14);
        engineRef.current?.triggerInteract();
      } else {
        triggerFlickJump();
      }
    } else if (tr.dir !== 0 && elapsed < 260 && Math.abs(dx) >= 24 && !otherActive) {
      flickMomentumDirRef.current = tr.dir;
      if (flickMoveTimerRef.current !== null) window.clearTimeout(flickMoveTimerRef.current);
      flickMoveTimerRef.current = window.setTimeout(() => {
        flickMomentumDirRef.current = 0;
        flickMoveTimerRef.current = null;
        syncFlickInput();
      }, 250);
    }

    if (flickPointersRef.current.size === 0) {
      setFlickVisual(null);
    }
    syncFlickInput();
  }

  function updatePrefs(patch: Partial<ControlPrefs>) {
    setPrefs(prev => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  }

  async function handleChoose(idx: number) {
    if (!activeMission || feedback || submitting) return;
    setPickedIndex(idx);
    setSubmitError('');
    if (onSubmitAnswer) {
      setSubmitting(true);
      try {
        const res = await onSubmitAnswer(activeMission.id, idx);
        setFeedback(res);
        vibrate(res.correct ? [18, 28, 30] : 40);
      } catch (err) {
        setPickedIndex(null);
        setSubmitError(err instanceof Error ? err.message : 'Gagal memeriksa jawaban di server.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const correctIndex = typeof activeMission.correctIndex === 'number' ? activeMission.correctIndex : 0;
    const ok = idx === correctIndex;
    const prevTries = retryCounts[activeMission.id] || 0;
    const awardedPoints = ok
      ? prevTries === 0
        ? activeMission.points
        : Math.max(40, Math.round(activeMission.points * diffProfile.platform.retryMultiplier))
      : 0;
    vibrate(ok ? [18, 28, 30] : 40);
    if (!ok) {
      setRetryCounts(prev => ({ ...prev, [activeMission.id]: prevTries + 1 }));
      engineRef.current?.markRetryAttempt(activeMission.id);
    }
    setFeedback({
      missionId: activeMission.id,
      correct: ok,
      correctIndex,
      explanation: activeMission.explanation || '',
      pointsEarned: awardedPoints,
    });
  }

  function retryMissionLocal() {
    if (!activeMission) return;
    setPickedIndex(null);
    setFeedback(null);
    setSubmitError('');
  }

  function continueAfterMission() {
    if (!activeMission || !feedback) return;
    if (!onSubmitAnswer && !feedback.correct) {
      engineRef.current?.closeMissionWithoutAnswer();
      setActiveMission(null);
      setPickedIndex(null);
      setFeedback(null);
      showStoryBanner(`Pos belum terbuka. Jelajahi lagi atau tekan Buka untuk mencoba kembali.`, 'retry');
      return;
    }
    engineRef.current?.resolveMission(
      activeMission.id,
      feedback.correct,
      feedback.pointsEarned,
      feedback.serverScore,
    );
    setActiveMission(null);
    setPickedIndex(null);
    setFeedback(null);
    const current = engineRef.current?.getSnapshot();
    if (current) progressCbRef.current?.(current);
  }

  function handleRestart() {
    clearAllPointers();
    setPaused(false);
    setShowIntro(false);
    setActiveMission(null);
    setPickedIndex(null);
    setFeedback(null);
    setSubmitError('');
    setRetryCounts({});
    setStoryBanner(null);
    engineRef.current?.restart();
  }

  const maxScore = maxScoreOfGame(game.config);
  const solvedCount = onSubmitAnswer ? snap.correctCount : (snap.missionsSolved ?? snap.missionsDone);
  const totalAttempts = snap.correctCount + snap.wrongCount;
  const accuracy = totalAttempts > 0 ? Math.round((snap.correctCount / totalAttempts) * 100) : 0;
  const ratingStars = accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;
  const allowRestart = !onSubmitAnswer;
  const controlsActive = !paused && !showIntro && !activeMission && snap.status !== 'finished';
  const sz = SIZE_MAP[prefs.size];

  return (
    <div className="gs-game-stage">
      <canvas ref={canvasRef} className="gs-game-canvas absolute inset-0 w-full h-full block" />

      {prefs.mode === 'flick' && controlsActive && (
        <div
          className="gs-flick-surface"
          aria-label="Area sentuh jentik untuk menggerakkan karakter"
          onPointerDown={handleFlickDown}
          onPointerMove={handleFlickMove}
          onPointerUp={handleFlickEnd}
          onPointerCancel={handleFlickEnd}
          onLostPointerCapture={handleFlickEnd}
        >
          {flickVisual && (
            <>
              <div
                className="gs-flick-anchor"
                style={{ left: flickVisual.anchorX, top: flickVisual.anchorY }}
              />
              <div
                className="gs-flick-ring"
                style={{ left: flickVisual.x, top: flickVisual.y }}
              >
                {flickVisual.jump ? (
                  <ArrowUp className="w-6 h-6" />
                ) : flickVisual.dir === -1 ? (
                  <ArrowLeft className="w-6 h-6" />
                ) : flickVisual.dir === 1 ? (
                  <ArrowRight className="w-6 h-6" />
                ) : null}
              </div>
            </>
          )}
        </div>
      )}

      <div className="pointer-events-none relative z-10 flex flex-col gap-1.5 gs-safe-top">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (snap.status === 'finished' || showIntro) onExit();
                  else setPaused(true);
                }}
                aria-label="Kembali"
                className="pointer-events-auto gs-hud-pill w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-transform"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0 gs-hud-pill rounded-full px-3 py-1.5">
                <span className="block text-xs sm:text-sm font-bold leading-tight truncate max-w-[40vw] sm:max-w-[300px]">
                  {game.title}
                </span>
              </div>
            </div>

            <div className="gs-hud-pill rounded-full px-2.5 sm:px-3 py-1 inline-flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-semibold w-fit tabular-nums">
              <span>Skor {snap.score}</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Sparkles className="w-3 h-3" />
                {story.relic} {solvedCount}/{snap.missionsTotal}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Star className="w-3 h-3 fill-amber-300" />
                {snap.stars}/{snap.starsTotal}
              </span>
              <span className="text-white/40">·</span>
              <span className="font-bold text-white/95">{diffOption.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="gs-hud-pill rounded-full px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-mono font-bold tabular-nums">
              {formatClock(snap.elapsedSec)}
            </div>
            <button
              type="button"
              disabled={Boolean(activeMission) || snap.status === 'finished' || showIntro}
              onClick={() => setPaused(prev => !prev)}
              aria-label={paused ? 'Lanjutkan permainan' : 'Jeda permainan'}
              className="pointer-events-auto gs-hud-pill w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
            >
              {paused ? <Play className="w-5 h-5 fill-white" /> : <Pause className="w-5 h-5 fill-white" />}
            </button>
          </div>
        </div>

        {!showIntro && missionStates.length > 0 && (
          <div className="gs-hud-pill rounded-full px-3 py-1.5 w-full max-w-sm flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <div className="relative flex-1 h-2 rounded-full bg-white/20">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-emerald-400/75 transition-all duration-200"
                style={{ width: `${Math.round((snap.playerProgress || 0) * 100)}%` }}
              />
              {missionStates.map((ms, idx) => (
                <span
                  key={ms.id}
                  title={`Pos ${idx + 1}: ${ms.title}`}
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-slate-900 ${
                    ms.state === 'solved'
                      ? 'bg-emerald-400'
                      : ms.state === 'retry'
                        ? 'bg-amber-400'
                        : 'bg-sky-300'
                  }`}
                  style={{ left: `${Math.round(ms.xNorm * 100)}%` }}
                />
              ))}
              <span
                title={story.portal}
                className={`absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-sm border border-slate-900 ${
                  snap.portalOpen ? 'bg-emerald-300' : 'bg-white/60'
                }`}
              />
            </div>
            <span className="text-[10px] font-bold text-white/90 shrink-0 whitespace-nowrap">
              {snap.portalOpen ? 'Gerbang!' : `${solvedCount}/${snap.missionsTotal}`}
            </span>
          </div>
        )}
      </div>

      {storyBanner && controlsActive && (
        <div className="pointer-events-none relative z-20 mx-auto mt-2 px-3 max-w-md w-full">
          <div
            role="status"
            className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold text-center shadow-lg border gs-pop ${
              storyBanner.kind === 'portal'
                ? 'bg-emerald-700 text-white border-emerald-300'
                : storyBanner.kind === 'retry'
                  ? 'bg-amber-600 text-white border-amber-200'
                  : 'bg-[#0369a1] text-white border-sky-200'
            }`}
          >
            {storyBanner.text}
          </div>
        </div>
      )}

      {showIntro && snap.status !== 'finished' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">
                {story.title}
              </p>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#080b14] leading-tight">
                {game.title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed">
                {story.premise}
              </p>
            </div>

            <div className="gs-sand p-3 space-y-2">
              <span className="block text-xs font-bold text-zinc-800">
                Pilih Mode Kontrol (bisa diubah saat Jeda)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={prefs.mode === 'buttons'}
                  onClick={() => updatePrefs({ mode: 'buttons' })}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 min-h-[44px] ${
                    prefs.mode === 'buttons'
                      ? 'bg-[#0369a1] text-white border-transparent'
                      : 'bg-white text-zinc-800 border-[#e5e0da]'
                  }`}
                >
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span>Tombol</span>
                </button>
                <button
                  type="button"
                  aria-pressed={prefs.mode === 'flick'}
                  onClick={() => updatePrefs({ mode: 'flick' })}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 min-h-[44px] ${
                    prefs.mode === 'flick'
                      ? 'bg-[#0369a1] text-white border-transparent'
                      : 'bg-white text-zinc-800 border-[#e5e0da]'
                  }`}
                >
                  <Hand className="w-4 h-4 shrink-0" />
                  <span>Sentuh Jentik</span>
                </button>
              </div>
              <p className="text-[11px] text-zinc-600 leading-snug">
                {prefs.mode === 'flick'
                  ? 'Geser layar kiri/kanan untuk lari, jentik atas/ketuk untuk lompat, dan ketuk dekat pos misi (atau tekan tombol Buka) untuk membukanya.'
                  : 'Gunakan tombol arah di kiri bawah dan tombol lompat di kanan bawah. Tekan tombol Buka saat berada dekat pos misi.'}
              </p>
            </div>

            {onDifficultyChange && (
              <div className="gs-sand p-3">
                <DifficultySelector
                  value={difficulty}
                  onChange={onDifficultyChange}
                  genre="platform"
                  compact
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setShowIntro(false);
                dismissTutorial();
              }}
              className="gs-btn-primary w-full py-3 text-sm font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Mulai Petualangan</span>
            </button>
          </div>
        </div>
      )}

      {!showIntro && showTutorial && controlsActive && (
        <div className="relative z-10 mx-auto mt-auto mb-2 px-3 max-w-sm w-full pointer-events-none">
          <div className="pointer-events-auto gs-hud-pill rounded-2xl p-3 text-center gs-pop">
            <p className="text-xs font-semibold leading-snug">
              {prefs.mode === 'flick'
                ? 'Geser kiri/kanan untuk berlari, jentik atas untuk lompat, dan ketuk dekat pos untuk membuka tantangan.'
                : 'Gunakan tombol kiri/kanan dan lompat di bawah layar. Tekan Buka saat dekat pos misi.'}
            </p>
            <button
              type="button"
              onClick={dismissTutorial}
              className="mt-2 rounded-full bg-white text-[#080b14] px-4 py-1 text-xs font-bold"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {prefs.mode === 'buttons' ? (
        <div
          className={`pointer-events-none relative z-10 mt-auto flex items-end justify-between gap-3 gs-safe-bottom transition-opacity duration-150 ${
            controlsActive ? 'opacity-100' : 'opacity-25'
          }`}
        >
          <div className={`flex items-center gap-3 ${controlsActive ? 'pointer-events-auto' : 'pointer-events-none'}`}>
            <button
              type="button"
              data-active={pressed.left}
              aria-label="Gerak kiri"
              onPointerDown={e => handlePointerDown('left', e)}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onLostPointerCapture={handlePointerEnd}
              className={`gs-ctrl-btn ${sz.move}`}
            >
              <ArrowLeft className="w-7 h-7" />
            </button>
            <button
              type="button"
              data-active={pressed.right}
              aria-label="Gerak kanan"
              onPointerDown={e => handlePointerDown('right', e)}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onLostPointerCapture={handlePointerEnd}
              className={`gs-ctrl-btn ${sz.move}`}
            >
              <ArrowRight className="w-7 h-7" />
            </button>
          </div>

          <div className={`flex items-end gap-3 ${controlsActive ? 'pointer-events-auto' : 'pointer-events-none'}`}>
            {snap.nearbyMissionId && (
              <button
                type="button"
                onClick={() => {
                  vibrate(14);
                  engineRef.current?.triggerInteract();
                }}
                aria-label="Buka pos misi"
                className="gs-ctrl-btn gs-ctrl-action h-14 px-4 gap-1.5 text-sm font-extrabold gs-pop"
              >
                <DoorOpen className="w-5 h-5" />
                <span>Buka</span>
              </button>
            )}
            <button
              type="button"
              data-active={pressed.jump}
              aria-label="Lompat"
              onPointerDown={e => handlePointerDown('jump', e)}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onLostPointerCapture={handlePointerEnd}
              className={`gs-ctrl-btn gs-ctrl-jump ${sz.jump}`}
            >
              <ArrowUp className="w-8 h-8" />
            </button>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none relative z-10 mt-auto flex items-end justify-between gap-3 gs-safe-bottom">
          <div className="gs-hud-pill rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 opacity-90 max-w-[70vw]">
            <Hand className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {snap.nearbyMissionId ? 'Ketuk layar / tombol Buka untuk pos misi' : 'Geser lari · Jentik atas lompat'}
            </span>
          </div>
          {snap.nearbyMissionId && controlsActive && (
            <button
              type="button"
              onClick={() => {
                vibrate(14);
                engineRef.current?.triggerInteract();
              }}
              aria-label="Buka pos misi"
              className="pointer-events-auto gs-ctrl-btn gs-ctrl-action h-14 px-4 gap-1.5 text-sm font-extrabold gs-pop shrink-0"
            >
              <DoorOpen className="w-5 h-5" />
              <span>Buka</span>
            </button>
          )}
        </div>
      )}

      {paused && !activeMission && snap.status !== 'finished' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Permainan dijeda</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5 truncate">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-0.5">
                {mode === 'class' ? `Ruang ${roomCode || ''}` : 'Single Player'} · {playerName}
                {onSubmitAnswer ? ' · Penilaian server' : ' · Pratinjau lokal'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPaused(false)}
              className="gs-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Lanjutkan Bermain</span>
            </button>

            <div className="gs-sand p-3.5 space-y-3 text-sm">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-zinc-700">Mode Kontrol HP</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    aria-pressed={prefs.mode === 'buttons'}
                    onClick={() => updatePrefs({ mode: 'buttons' })}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold border inline-flex items-center justify-center gap-1.5 ${
                      prefs.mode === 'buttons'
                        ? 'bg-[#0369a1] text-white border-transparent'
                        : 'bg-white text-zinc-700 border-[#e5e0da]'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Tombol</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={prefs.mode === 'flick'}
                    onClick={() => updatePrefs({ mode: 'flick' })}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold border inline-flex items-center justify-center gap-1.5 ${
                      prefs.mode === 'flick'
                        ? 'bg-[#0369a1] text-white border-transparent'
                        : 'bg-white text-zinc-700 border-[#e5e0da]'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" />
                    <span>Sentuh Jentik</span>
                  </button>
                </div>
                <p className="text-[11px] text-zinc-600 leading-snug">
                  {prefs.mode === 'flick'
                    ? 'Geser/jentik layar kiri & kanan untuk bergerak, jentik atas atau ketuk untuk melompat.'
                    : 'Gunakan tombol arah & lompat transparan di bagian bawah layar.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  Efek Suara
                </span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="gs-btn-secondary px-3 py-1 text-xs"
                >
                  {muted ? 'Mati' : 'Aktif'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <Vibrate className="w-4 h-4" />
                  Getar Sentuh
                </span>
                <button
                  type="button"
                  onClick={() => updatePrefs({ haptic: !prefs.haptic })}
                  className="gs-btn-secondary px-3 py-1 text-xs"
                >
                  {prefs.haptic ? 'Aktif' : 'Mati'}
                </button>
              </div>

              {prefs.mode === 'buttons' && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-zinc-700">Ukuran Tombol Kontrol</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['sm', 'md', 'lg'] as CtrlSize[]).map(key => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updatePrefs({ size: key })}
                        className={`py-1.5 rounded-lg text-xs font-semibold border ${
                          prefs.size === key
                            ? 'bg-[#0369a1] text-white border-transparent'
                            : 'bg-white text-zinc-700 border-[#e5e0da]'
                        }`}
                      >
                        {SIZE_MAP[key].label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {onAvatarChange && (
                <div className="space-y-1">
                  <label htmlFor="gs-pause-avatar" className="block text-xs font-semibold text-zinc-700">Karakter</label>
                  <select
                    id="gs-pause-avatar"
                    value={avatarId}
                    onChange={e => onAvatarChange(e.target.value as AvatarId)}
                    className="gs-input !py-1.5 text-xs"
                  >
                    {AVATAR_OPTIONS.map(av => (
                      <option key={av.id} value={av.id}>{av.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              {allowRestart && (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="gs-btn-secondary flex-1 py-2 text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="gs-btn-danger flex-1 py-2 text-sm"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {activeMission && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-6 shadow-2xl my-auto gs-pop">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">
                {activeMission.title} · +{activeMission.points} poin
              </span>
              {!feedback && activeMission.hint && diffProfile.platform.showHints && (
                <button
                  type="button"
                  onClick={() => setShowHint(h => !h)}
                  className="text-xs font-semibold text-amber-700 inline-flex items-center gap-1 hover:underline"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Tutup petunjuk' : 'Petunjuk'}</span>
                </button>
              )}
            </div>
            <p className="mt-2 text-base sm:text-lg font-bold text-[#080b14] leading-snug">
              {activeMission.prompt}
            </p>
            {showHint && !feedback && activeMission.hint && diffProfile.platform.showHints && (
              <div className="mt-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950">
                {activeMission.hint}
              </div>
            )}

            {submitError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {submitError}
              </div>
            )}

            <div className="mt-4 grid gap-2">
              {activeMission.options.map((opt, idx) => {
                const chosen = pickedIndex === idx;
                const isCorrect = feedback ? idx === feedback.correctIndex : false;
                let style = 'bg-white border-[#e5e0da] hover:border-[#0369a1] text-[#080b14]';
                if (feedback) {
                  if (isCorrect) style = 'bg-emerald-50 border-emerald-600 text-emerald-950 gs-shine';
                  else if (chosen) style = 'bg-amber-50 border-amber-600 text-amber-950';
                  else style = 'bg-zinc-50 border-[#e5e0da] text-zinc-500';
                }
                return (
                  <button
                    key={`${activeMission.id}-${idx}`}
                    type="button"
                    disabled={Boolean(feedback) || submitting}
                    onClick={() => handleChoose(idx)}
                    className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-sm sm:text-base font-medium transition-colors flex items-center justify-between gap-2 ${style}`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-xs font-bold w-6 h-6 rounded-md bg-black/5 flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="break-words">{opt}</span>
                    </span>
                    {feedback && isCorrect && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Benar
                      </span>
                    )}
                    {feedback && chosen && !isCorrect && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 shrink-0">
                        <XCircle className="w-4 h-4" />
                        Kurang tepat
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {submitting && (
              <p className="mt-3 text-xs font-medium text-zinc-600">Memeriksa jawaban di server...</p>
            )}

            {feedback && (
              <div className={`mt-4 rounded-xl border p-3 text-sm text-[#080b14] ${
                feedback.correct ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
              }`}>
                <p className="font-bold">
                  {feedback.correct
                    ? `Hebat! +1 ${story.relic} (+${feedback.pointsEarned} poin)`
                    : !onSubmitAnswer
                      ? 'Belum tepat — pos masih terkunci!'
                      : 'Belum tepat. Simak pembahasannya:'}
                </p>
                {feedback.correct && (
                  <p className="mt-1 text-xs font-semibold text-emerald-800">{story.effect}</p>
                )}
                {feedback.explanation && (
                  <p className="mt-1 text-zinc-700">{feedback.explanation}</p>
                )}
                {!feedback.correct && !onSubmitAnswer && (
                  <p className="mt-1 text-xs text-amber-900">
                    Coba lagi untuk membuka pos ini (nilai percobaan ulang: +{Math.max(40, Math.round(activeMission.points * 0.6))} poin).
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              {!feedback && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    engineRef.current?.closeMissionWithoutAnswer();
                    setActiveMission(null);
                  }}
                  className="gs-btn-secondary px-4 py-2 text-sm"
                >
                  Nanti saja
                </button>
              )}
              {feedback && !feedback.correct && !onSubmitAnswer && (
                <>
                  <button
                    type="button"
                    onClick={continueAfterMission}
                    className="gs-btn-secondary px-4 py-2 text-sm"
                  >
                    Tutup &amp; jelajahi
                  </button>
                  <button
                    type="button"
                    onClick={retryMissionLocal}
                    className="gs-btn-primary px-5 py-2 text-sm"
                  >
                    Coba lagi
                  </button>
                </>
              )}
              {feedback && (feedback.correct || Boolean(onSubmitAnswer)) && (
                <button
                  type="button"
                  onClick={continueAfterMission}
                  className="gs-btn-primary px-5 py-2 text-sm"
                >
                  Lanjutkan petualangan
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {snap.status === 'finished' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-5 sm:p-6 text-center shadow-2xl gs-pop">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-1">
              {[1, 2, 3].map(n => (
                <Star
                  key={n}
                  className={`w-6 h-6 ${n <= ratingStars ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'}`}
                />
              ))}
            </div>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Petualangan selesai
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-[#080b14]">{game.title}</h3>
            <p className="mt-0.5 text-sm text-zinc-600">{playerName}</p>

            <div className="mt-5 grid grid-cols-3 gap-2 tabular-nums">
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Skor</span>
                <span className="block text-xl font-extrabold text-[#0369a1]">{snap.score}</span>
                <span className="block text-[11px] text-zinc-500">dari {maxScore}</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Akurasi</span>
                <span className="block text-xl font-extrabold text-[#080b14]">{accuracy}%</span>
                <span className="block text-[11px] text-zinc-500">{snap.correctCount}/{snap.missionsTotal} benar</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Waktu</span>
                <span className="block text-xl font-extrabold text-[#080b14]">{formatClock(snap.elapsedSec)}</span>
                <span className="block text-[11px] text-zinc-500">{snap.stars} bintang</span>
              </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2">
              {allowRestart && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary flex-1 py-2.5 text-sm">
                  Main lagi
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-primary flex-1 py-2.5 text-sm">
                Kembali ke daftar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
