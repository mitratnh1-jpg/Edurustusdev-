import { useEffect, useMemo, useRef, useState } from 'react';
import { useHideAssistant } from '../hideAssistant';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Compass,
  DoorOpen,
  FlaskConical,
  Hand,
  Joystick,
  Heart,
  KeyRound,
  Lightbulb,
  Link2,
  Lock,
  Pause,
  Play,
  Puzzle,
  RotateCcw,
  Star,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  Wrench,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { sound } from '../audio';
import { buzz } from '../audio';
import { CTRL_SIZE, nextCtrlMode, useControlPrefs } from '../controls';
import { ControlModeSwitch } from './ControlModeSwitch';
import { FloatingJoystickSurface } from './FloatingJoystickSurface';
import { escapeLivesForDifficulty, getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { buildEscapeRooms } from '../contentAdapter';
import {
  buildMissionProfile,
  buildRoomChainCode,
  buildRoomHiddenProps,
  buildRoomInventoryItem,
  getRoomPalette,
  type EscapeHiddenProp,
  type EscapeInventoryItem,
  type EscapeMissionProfile,
  type EscapePropVisual,
  type EscapeRoomPalette,
} from '../escapeAdventure';
import { AVATAR_OPTIONS, BIOMES } from '../templates';
import {
  type CharacterAnimState,
  type CharacterPose,
  createCharacterAnimState,
  drawCharacter2D,
  stepCharacterAnim,
} from '../characterRenderer';
import { maxScoreOfGame } from '../storage';
import {
  awardXpOnce,
  getMasteryState,
  getProgressiveHints,
  pickAdaptiveReviewCandidates,
  pickRecoveryQuestion,
  recordHintUsed,
  recordQuestionAttempt,
  XP_RULES,
} from '../masteryEngine';
import { DualXpBadge, useMasteryState } from './MasteryBadges';
import { AdaptiveReviewModal } from './AdaptiveReviewModal';
import { RecoveryChallengePanel } from './RecoveryChallengePanel';
import type { AnswerFeedback, AvatarId, DifficultyLevel, EngineSnapshot, GameRecord, Mission } from '../types';

interface MysteryEscapeGameProps {
  game: GameRecord;
  playerName: string;
  avatarId: AvatarId;
  mode: 'solo' | 'class';
  roomCode?: string;
  muted: boolean;
  difficulty?: DifficultyLevel;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
  onToggleMute: () => void;
  onAvatarChange?: (avatar: AvatarId) => void;
  onSubmitAnswer?: (missionId: string, answerIndex: number) => Promise<AnswerFeedback>;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete: (snap: EngineSnapshot, maxScore: number) => void;
  onExit: () => void;
  holdPause?: boolean;
}

interface EscapeSave {
  roomIdx: number;
  solvedMap: Record<string, boolean>;
  attemptedMap: Record<string, number>;
  inventory: EscapeInventoryItem[];
  collectedPropIds: Record<string, boolean>;
  roomChainScanned: Record<number, boolean>;
  score: number;
  correctCount: number;
  wrongCount: number;
  elapsedSec: number;
  at: number;
}

const ESCAPE_SAVE_KEY = 'rutusdev.escape.save.v1';

function readEscapeSaves(): Record<string, EscapeSave> {
  try {
    const raw = JSON.parse(localStorage.getItem(ESCAPE_SAVE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function loadEscapeSave(key: string): EscapeSave | null {
  const all = readEscapeSaves();
  const hit = all[key];
  if (!hit || typeof hit.roomIdx !== 'number' || Date.now() - Number(hit.at || 0) > 864e5 * 3) return null;
  return hit;
}

function writeEscapeSave(key: string, save: EscapeSave | null) {
  try {
    const all = readEscapeSaves();
    if (save) all[key] = save;
    else delete all[key];
    const keys = Object.keys(all).sort((a, b) => Number(all[b].at || 0) - Number(all[a].at || 0)).slice(0, 12);
    const next: Record<string, EscapeSave> = {};
    for (const k of keys) next[k] = all[k];
    localStorage.setItem(ESCAPE_SAVE_KEY, JSON.stringify(next));
  } catch {
    return;
  }
}

interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star';
}

interface CanvasRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
  lineW: number;
}

interface ConduitPulse {
  x1: number;
  x2: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatTag {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

type NearbyTarget =
  | { kind: 'mission'; mission: Mission; profile: EscapeMissionProfile; normX: number }
  | { kind: 'hidden'; prop: EscapeHiddenProp }
  | { kind: 'door' };

function formatClock(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

function drawPropArt(
  ctx: CanvasRenderingContext2D,
  visual: EscapePropVisual,
  cx: number,
  floorY: number,
  w: number,
  h: number,
  t: number,
  done: boolean,
  ok: boolean,
  retried: boolean,
  shakeX: number,
) {
  const propW = Math.max(58, Math.min(88, w * 0.072));
  const propH = Math.max(70, Math.min(108, h * 0.145));
  const bob = done ? 0 : Math.sin(t * 3.1 + cx * 0.02) * 3;
  const x = cx + shakeX;
  const topY = floorY - propH - 12 + bob;

  ctx.save();
  if (!done) {
    const halo = ctx.createRadialGradient(x, topY + propH * 0.45, 6, x, topY + propH * 0.45, propW * 0.95);
    halo.addColorStop(0, retried ? 'rgba(251, 191, 36, 0.42)' : 'rgba(56, 189, 248, 0.42)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, topY + propH * 0.45, propW * 0.95, 0, Math.PI * 2);
    ctx.fill();
  } else if (ok) {
    const halo = ctx.createRadialGradient(x, topY + propH * 0.45, 6, x, topY + propH * 0.45, propW * 0.9);
    halo.addColorStop(0, 'rgba(52, 211, 153, 0.36)');
    halo.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, topY + propH * 0.45, propW * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(x - propW * 0.62, floorY - 14, propW * 1.24, 14, 5);
  ctx.fill();
  ctx.fillStyle = done ? (ok ? '#10b981' : '#f59e0b') : '#38bdf8';
  ctx.fillRect(x - propW * 0.46, floorY - 11, propW * 0.92, 3);

  const cardBg = done ? (ok ? '#065f46' : '#92400e') : '#f8fafc';
  const stroke = done ? (ok ? '#34d399' : '#fbbf24') : retried ? '#f59e0b' : '#0284c7';
  ctx.fillStyle = cardBg;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(2.5, Math.round(h * 0.005));
  ctx.beginPath();
  ctx.roundRect(x - propW * 0.48, topY, propW * 0.96, propH, 12);
  ctx.fill();
  ctx.stroke();

  if (visual === 'rack') {
    const tubeCols = ['#38bdf8', '#f43f5e', '#10b981'];
    for (let i = 0; i < 3; i++) {
      const tx = x - propW * 0.24 + i * propW * 0.24;
      ctx.fillStyle = done ? 'rgba(255,255,255,0.22)' : '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(tx - 5, topY + propH * 0.24, 10, propH * 0.5, 5);
      ctx.fill();
      ctx.fillStyle = tubeCols[i];
      const fillRatio = 0.52 + 0.14 * Math.sin(t * 3.8 + i);
      ctx.beginPath();
      ctx.roundRect(tx - 4, topY + propH * (0.74 - 0.34 * fillRatio), 8, propH * 0.34 * fillRatio, 4);
      ctx.fill();
    }
  } else if (visual === 'microscope') {
    ctx.strokeStyle = done ? '#d1fae5' : '#0369a1';
    ctx.lineWidth = Math.max(4, propW * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - propW * 0.15, topY + propH * 0.72);
    ctx.lineTo(x + propW * 0.18, topY + propH * 0.72);
    ctx.moveTo(x + propW * 0.08, topY + propH * 0.7);
    ctx.quadraticCurveTo(x + propW * 0.22, topY + propH * 0.45, x, topY + propH * 0.26);
    ctx.stroke();
    ctx.fillStyle = done ? '#34d399' : '#0ea5e9';
    ctx.beginPath();
    ctx.arc(x - propW * 0.06, topY + propH * 0.3, propW * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (visual === 'console') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x - propW * 0.34, topY + propH * 0.18, propW * 0.68, propH * 0.42, 6);
    ctx.fill();
    ctx.strokeStyle = done ? '#34d399' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = -3; px <= 3; px++) {
      const sx = x + px * propW * 0.08;
      const sy = topY + propH * 0.39 + Math.sin(t * 5 + px) * propH * 0.08;
      if (px === -3) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    for (let b = 0; b < 3; b++) {
      ctx.fillStyle = done ? '#34d399' : b === Math.floor(t * 2) % 3 ? '#facc15' : '#64748b';
      ctx.beginPath();
      ctx.arc(x - propW * 0.2 + b * propW * 0.2, topY + propH * 0.74, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (visual === 'notebook') {
    ctx.fillStyle = done ? '#ecfdf5' : '#fef3c7';
    ctx.beginPath();
    ctx.roundRect(x - propW * 0.3, topY + propH * 0.22, propW * 0.6, propH * 0.56, 5);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      const ly = topY + propH * (0.34 + r * 0.14);
      ctx.beginPath();
      ctx.moveTo(x - propW * 0.2, ly);
      ctx.lineTo(x + propW * 0.2, ly);
      ctx.stroke();
    }
  } else if (visual === 'cabinet') {
    ctx.fillStyle = done ? '#047857' : '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(x - propW * 0.32, topY + propH * 0.18, propW * 0.64, propH * 0.64, 5);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - propW * 0.3, topY + propH * 0.5);
    ctx.lineTo(x + propW * 0.3, topY + propH * 0.5);
    ctx.stroke();
  } else {
    ctx.strokeStyle = done ? '#34d399' : '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, topY + propH * 0.5, propW * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = done ? '#10b981' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, topY + propH * 0.5, propW * 0.12 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = done ? (ok ? '#10b981' : '#f59e0b') : retried ? '#d97706' : '#0284c7';
  ctx.beginPath();
  ctx.arc(x + propW * 0.35, topY + 6, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.max(11, Math.round(h * 0.021))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(done ? (ok ? '✓' : '×') : retried ? '↻' : '?', x + propW * 0.35, topY + 6.5);
  ctx.restore();
}

function drawHiddenPropArt(
  ctx: CanvasRenderingContext2D,
  prop: EscapeHiddenProp,
  cx: number,
  floorY: number,
  w: number,
  h: number,
  t: number,
  collected: boolean,
  hasRequiredItem: boolean,
  palette: EscapeRoomPalette,
) {
  const bw = Math.max(46, Math.min(72, w * 0.056));
  const bh = Math.max(42, Math.min(62, h * 0.085));
  ctx.save();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(cx - bw * 0.58, floorY - bh * 0.52, bw * 1.16, bh * 0.52, 6);
  ctx.fill();
  ctx.fillStyle = palette.trim;
  ctx.fillRect(cx - bw * 0.58, floorY - bh * 0.52, bw * 1.16, 4);

  if (prop.kind === 'collectible') {
    if (!collected) {
      const floatY = floorY - bh * 0.9 + Math.sin(t * 4.2) * 4;
      const g = ctx.createRadialGradient(cx, floatY, 3, cx, floatY, bw * 0.72);
      g.addColorStop(0, 'rgba(250, 204, 21, 0.58)');
      g.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, floatY, bw * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cx - bw * 0.28, floatY - bh * 0.34, bw * 0.56, bh * 0.58, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#854d0e';
      ctx.fillRect(cx - bw * 0.16, floatY - bh * 0.14, bw * 0.32, 3);
      ctx.fillRect(cx - bw * 0.16, floatY - bh * 0.02, bw * 0.22, 3);
    } else {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(cx, floorY - bh * 0.78, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', cx, floorY - bh * 0.78);
    }
  } else {
    const glowCol = collected ? 'rgba(52, 211, 153, 0.45)' : hasRequiredItem ? 'rgba(56, 189, 248, 0.48)' : 'rgba(251, 191, 36, 0.3)';
    const g = ctx.createRadialGradient(cx, floorY - bh * 0.9, 4, cx, floorY - bh * 0.9, bw * 0.7);
    g.addColorStop(0, glowCol);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, floorY - bh * 0.9, bw * 0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = collected ? '#065f46' : '#1e293b';
    ctx.strokeStyle = collected ? '#34d399' : hasRequiredItem ? '#38bdf8' : '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - bw * 0.32, floorY - bh * 1.24, bw * 0.64, bh * 0.7, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = collected ? '#a7f3d0' : hasRequiredItem ? '#7dd3fc' : '#fde68a';
    ctx.beginPath();
    ctx.arc(cx, floorY - bh * 0.89, 6 + (collected ? 0 : Math.sin(t * 4) * 1.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function MysteryEscapeGame({
  game,
  playerName,
  avatarId,
  mode,
  roomCode,
  muted,
  difficulty = 'medium',
  initialProgress,
  onToggleMute,
  onAvatarChange,
  onSubmitAnswer,
  onProgress,
  onComplete,
  onExit,
  holdPause = false,
}: MysteryEscapeGameProps) {
  useHideAssistant();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rooms = useMemo(() => buildEscapeRooms(game.config.missions), [game.config.missions]);
  const biome = BIOMES[game.theme] || BIOMES.laboratorium;
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);
  const maxLives = escapeLivesForDifficulty(game.config.escapeLives, difficulty);
  const allowRestart = !onSubmitAnswer;
  const mastery = useMasteryState();

  const saveKey = `${game.id}|${game.updatedAt}|${mode}|${roomCode || ''}|${playerName}`;
  const [restored] = useState<EscapeSave | null>(() => (allowRestart && !initialProgress ? loadEscapeSave(saveKey) : null));
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>(() => {
    if (restored) return restored.solvedMap || {};
    const init: Record<string, boolean> = {};
    for (const id of initialProgress?.answeredIds || []) init[id] = true;
    return init;
  });
  const [roomIdx, setRoomIdx] = useState(() => {
    if (restored) return Math.min(Math.max(0, restored.roomIdx), Math.max(0, rooms.length - 1));
    const answered = new Set(initialProgress?.answeredIds || []);
    if (answered.size === 0) return 0;
    const idx = rooms.findIndex(r => r.missions.some(m => !answered.has(m.id)));
    return idx < 0 ? Math.max(0, rooms.length - 1) : idx;
  });
  const [attemptedMap, setAttemptedMap] = useState<Record<string, number>>(() => restored?.attemptedMap || {});
  const [inventory, setInventory] = useState<EscapeInventoryItem[]>(() => restored?.inventory || []);
  const [collectedPropIds, setCollectedPropIds] = useState<Record<string, boolean>>(() => restored?.collectedPropIds || {});
  const [recentCollectedId, setRecentCollectedId] = useState<string | null>(null);
  const [roomBriefingOpen, setRoomBriefingOpen] = useState(true);
  const [showJournal, setShowJournal] = useState(false);
  const [roomChainScanned, setRoomChainScanned] = useState<Record<number, boolean>>(() => restored?.roomChainScanned || {});

  const [score, setScore] = useState(restored?.score ?? initialProgress?.score ?? 0);
  const [correctCount, setCorrectCount] = useState(restored?.correctCount ?? initialProgress?.correctCount ?? 0);
  const [wrongCount, setWrongCount] = useState(restored?.wrongCount ?? initialProgress?.wrongCount ?? 0);
  const [elapsedSec, setElapsedSec] = useState(restored?.elapsedSec ?? 0);
  const elapsedRef = useRef(elapsedSec);
  elapsedRef.current = elapsedSec;
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [outOfLives, setOutOfLives] = useState(false);
  const [nearbyTarget, setNearbyTarget] = useState<NearbyTarget | null>(null);
  const [storyMsg, setStoryMsg] = useState('');
  const storyTimerRef = useRef<number | null>(null);

  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [activeProfile, setActiveProfile] = useState<EscapeMissionProfile | null>(null);
  const [seqProgress, setSeqProgress] = useState(0);
  const [dialValue, setDialValue] = useState(1);
  const [finalStage, setFinalStage] = useState<1 | 2>(2);
  const [finalStagePicked, setFinalStagePicked] = useState<number | null>(null);
  const [finalStageOk, setFinalStageOk] = useState(false);
  const [chainLinkStep, setChainLinkStep] = useState(0);
  const [modalShakeKey, setModalShakeKey] = useState(0);

  const [recoveryMission, setRecoveryMission] = useState<Mission | null>(null);
  const [reviewCandidates, setReviewCandidates] = useState<Mission[]>([]);
  const [hintLevel, setHintLevel] = useState(0);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const playerXRef = useRef(0.09);
  const facingRef = useRef(1);
  const walkPhaseRef = useRef(0);
  const speedRef = useRef(0);
  const stepIdxRef = useRef(0);
  const reactionRef = useRef<{ pose: 'celebrate' | 'hurt' | 'interact'; until: number }>({ pose: 'celebrate', until: 0 });
  const charAnimRef = useRef<CharacterAnimState>(createCharacterAnimState());
  const targetXRef = useRef<number | null>(null);
  const touchDirRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const keyDirRef = useRef<Set<string>>(new Set());
  const pointersRef = useRef<Map<number, 'left' | 'right'>>(new Map());

  const particlesRef = useRef<CanvasParticle[]>([]);
  const ringsRef = useRef<CanvasRing[]>([]);
  const conduitsRef = useRef<ConduitPulse[]>([]);
  const floatTagsRef = useRef<FloatTag[]>([]);
  const propShakeRef = useRef<Record<string, number>>({});
  const doorOpenProgressRef = useRef(0);
  const roomRevealTimeRef = useRef(0);
  const reducedMotionRef = useRef(
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  const currentRoom = rooms[roomIdx] || rooms[0];
  const totalMissions = game.config.missions.length;
  const solvedCount = Object.values(solvedMap).filter(Boolean).length;
  const doneCount = Object.keys(solvedMap).length;
  const roomDoneCount = currentRoom
    ? currentRoom.missions.filter(m => (allowRestart ? Boolean(solvedMap[m.id]) : m.id in solvedMap)).length
    : 0;
  const roomRemainingCount = Math.max(0, (currentRoom?.missions.length || 0) - roomDoneCount);
  const roomUnlocked = Boolean(currentRoom && roomDoneCount >= currentRoom.missions.length);
  const livesLeft = Math.max(0, maxLives - wrongCount);
  const maxScore = maxScoreOfGame(game.config);
  const masteredCount = useMemo(
    () =>
      Object.values(mastery.questions).filter(
        q => q.gameId === game.id && (q.status === 'mastered' || q.status === 'recovered'),
      ).length,
    [mastery.questions, game.id],
  );

  const doorNormX = 0.9;

  const hiddenProps = useMemo(
    () => (currentRoom ? buildRoomHiddenProps(currentRoom) : []),
    [currentRoom],
  );

  const objectPositions = useMemo(() => {
    const ms = currentRoom?.missions || [];
    const baseOffset = rooms.slice(0, roomIdx).reduce((sum, r) => sum + r.missions.length, 0);
    const activeRoomIndex = currentRoom?.roomIndex ?? roomIdx;
    const roomItemId = `inv-room-${activeRoomIndex}`;
    return ms.map((m, idx) => {
      const span = ms.length === 1 ? 0.48 : 0.3 + (idx / (ms.length - 1)) * 0.38;
      const profile = buildMissionProfile(
        m,
        baseOffset + idx,
        Boolean(currentRoom?.isFinalRoom),
        idx === ms.length - 1,
        roomItemId,
        activeRoomIndex,
      );
      return { mission: m, normX: span, profile };
    });
  }, [currentRoom, rooms, roomIdx]);

  const stateRef = useRef({
    roomIdx,
    solvedMap,
    attemptedMap,
    collectedPropIds,
    inventory,
    roomChainScanned,
    paused,
    showJournal,
    activeMission,
    recoveryMission,
    reviewActive: reviewCandidates.length > 0,
    finished,
    outOfLives,
    avatarId,
    objectPositions,
    hiddenProps,
    nearbyTarget,
  });
  stateRef.current = {
    roomIdx,
    solvedMap,
    attemptedMap,
    collectedPropIds,
    inventory,
    roomChainScanned,
    paused,
    showJournal,
    activeMission,
    recoveryMission,
    reviewActive: reviewCandidates.length > 0,
    finished,
    outOfLives,
    avatarId,
    objectPositions,
    hiddenProps,
    nearbyTarget,
  };

  const [prefs, updatePrefs] = useControlPrefs();
  const [pressedDir, setPressedDir] = useState<{ left: boolean; right: boolean }>({ left: false, right: false });
  const [flickVisual, setFlickVisual] = useState<{ anchorX: number; anchorY: number; x: number; y: number; dir: -1 | 0 | 1 } | null>(null);
  const flickOriginRef = useRef<{ id: number; startX: number; startY: number; startT: number; dir: -1 | 0 | 1; moved: boolean } | null>(null);
  const flickMomentumRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const finalRecallChoice = useMemo(() => {
    if (!activeMission || !activeProfile?.isFinalChallenge) return null;
    return pickRecoveryQuestion(game.id, activeMission, game.config.missions);
  }, [activeMission, activeProfile, game.id, game.config.missions]);

  const vibrate = (ms: number | number[]) => buzz(ms);

  useEffect(() => {
    if (holdPause) setPaused(true);
  }, [holdPause]);

  useEffect(() => {
    if (restored) showStory(`Progres sebelumnya dipulihkan — lanjut di Ruang ${roomIdx + 1}.`);
  }, []);

  useEffect(() => {
    if (!allowRestart) return;
    if (finished) {
      writeEscapeSave(saveKey, null);
      return;
    }
    if (Object.keys(attemptedMap).length === 0 && Object.keys(solvedMap).length === 0 && roomIdx === 0) return;
    const t = window.setTimeout(() => {
      writeEscapeSave(saveKey, { roomIdx, solvedMap, attemptedMap, inventory, collectedPropIds, roomChainScanned, score, correctCount, wrongCount, elapsedSec: elapsedRef.current, at: Date.now() });
    }, 400);
    return () => window.clearTimeout(t);
  }, [allowRestart, finished, saveKey, roomIdx, solvedMap, attemptedMap, inventory, collectedPropIds, roomChainScanned, score, correctCount, wrongCount]);

  useEffect(() => {
    if (!allowRestart || finished) return;
    const flush = () => {
      if (Object.keys(attemptedMap).length === 0 && roomIdx === 0) return;
      writeEscapeSave(saveKey, { roomIdx, solvedMap, attemptedMap, inventory, collectedPropIds, roomChainScanned, score, correctCount, wrongCount, elapsedSec: elapsedRef.current, at: Date.now() });
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, [allowRestart, finished, saveKey, roomIdx, solvedMap, attemptedMap, inventory, collectedPropIds, roomChainScanned, score, correctCount, wrongCount]);

  function spawnFxBurst(normX: number, kind: 'success' | 'fail' | 'collect' | 'unlock', label?: string) {
    const canvas = canvasRef.current;
    const w = canvas?.width || 1280;
    const h = canvas?.height || 720;
    const floorY = h * 0.72;
    const cx = w * normX;
    const cy = floorY - h * 0.11;
    const reduced = reducedMotionRef.current;
    const count = reduced ? 4 : kind === 'unlock' ? 24 : kind === 'success' ? 18 : 12;

    if (kind === 'success' || kind === 'unlock') {
      ringsRef.current.push({
        x: cx,
        y: cy,
        maxR: kind === 'unlock' ? 130 : 95,
        color: '#34d399',
        life: 0,
        maxLife: 0.65,
        lineW: 4.5,
      });
      if (kind === 'success') {
        conduitsRef.current.push({
          x1: cx,
          x2: w * doorNormX,
          y: floorY + 9,
          color: '#34d399',
          life: 0,
          maxLife: 0.7,
        });
      }
      const cols = ['#34d399', '#fde047', '#38bdf8', '#a7f3d0'];
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
        const spd = (reduced ? 40 : 120) + Math.random() * (reduced ? 40 : 180);
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          r: 3 + Math.random() * 4,
          color: cols[i % cols.length],
          life: 0,
          maxLife: 0.6 + Math.random() * 0.35,
          shape: i % 2 === 0 ? 'star' : 'circle',
        });
      }
    } else if (kind === 'collect') {
      ringsRef.current.push({
        x: cx,
        y: cy,
        maxR: 80,
        color: '#facc15',
        life: 0,
        maxLife: 0.55,
        lineW: 4,
      });
      const px = w * playerXRef.current;
      const py = floorY - h * 0.08;
      const cols = ['#fde047', '#38bdf8', '#fef08a'];
      for (let i = 0; i < count; i++) {
        const frac = i / Math.max(1, count - 1);
        particlesRef.current.push({
          x: cx + (px - cx) * frac * 0.35,
          y: cy + (py - cy) * frac * 0.35 - Math.sin(frac * Math.PI) * 28,
          vx: (px - cx) * 1.4 + (Math.random() - 0.5) * 45,
          vy: (py - cy) * 1.4 - 30 + (Math.random() - 0.5) * 45,
          r: 3.5 + Math.random() * 3,
          color: cols[i % cols.length],
          life: 0,
          maxLife: 0.52,
          shape: i % 3 === 0 ? 'star' : 'circle',
        });
      }
    } else {
      ringsRef.current.push({
        x: cx,
        y: cy,
        maxR: 72,
        color: '#f59e0b',
        life: 0,
        maxLife: 0.45,
        lineW: 3.5,
      });
      const cols = ['#f59e0b', '#fb7185', '#fde68a'];
      for (let i = 0; i < count; i++) {
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 26,
          y: cy + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 130,
          vy: -35 - Math.random() * 70,
          r: 2.5 + Math.random() * 2.5,
          color: cols[i % cols.length],
          life: 0,
          maxLife: 0.48,
          shape: 'circle',
        });
      }
    }

    if (label) {
      floatTagsRef.current.push({
        x: cx,
        y: cy - 26,
        text: label,
        color: kind === 'fail' ? '#fde68a' : kind === 'collect' ? '#fef08a' : '#6ee7b7',
        life: 0,
        maxLife: 1.05,
      });
    }
  }

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    return () => {
      if (storyTimerRef.current !== null) window.clearTimeout(storyTimerRef.current);
    };
  }, []);

  function showStory(msg: string) {
    setStoryMsg(msg);
    if (storyTimerRef.current !== null) window.clearTimeout(storyTimerRef.current);
    storyTimerRef.current = window.setTimeout(() => {
      setStoryMsg('');
      storyTimerRef.current = null;
    }, 3600);
  }

  useEffect(() => {
    if (paused || finished || activeMission || recoveryMission || reviewCandidates.length > 0 || roomBriefingOpen || showJournal) return;
    const id = window.setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, finished, activeMission, recoveryMission, reviewCandidates.length, roomBriefingOpen, showJournal]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (roomBriefingOpen && !activeMission && !finished) {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
          e.preventDefault();
          setRoomBriefingOpen(false);
        }
        return;
      }
      if (activeMission) {
        if (feedback && (e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          continueAfterMission();
          return;
        }
        return;
      }
      if (finished || recoveryMission) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPaused(p => !p);
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        keyDirRef.current.add(e.code);
        targetXRef.current = null;
      }
      if (e.code === 'KeyE' || e.code === 'Enter') {
        triggerContextAction();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keyDirRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeMission, recoveryMission, feedback, finished, nearbyTarget, roomUnlocked, roomIdx, roomBriefingOpen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let t = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
      last = ts;
      t += dt;

      const st = stateRef.current;
      const room = rooms[st.roomIdx] || rooms[0];
      const palette = getRoomPalette(room?.themeKind);
      const positions = st.objectPositions;
      const hProps = st.hiddenProps;
      const unlocked = Boolean(
        room && room.missions.every(m => (allowRestart ? Boolean(st.solvedMap[m.id]) : m.id in st.solvedMap)),
      );

      doorOpenProgressRef.current += ((unlocked ? 1 : 0) - doorOpenProgressRef.current) * (1 - Math.exp(-5 * dt));

      if (!st.paused && !st.showJournal && !st.activeMission && !st.recoveryMission && !st.reviewActive && !st.finished) {
        const moveLeft = keyDirRef.current.has('ArrowLeft') || keyDirRef.current.has('KeyA') || touchDirRef.current.left;
        const moveRight = keyDirRef.current.has('ArrowRight') || keyDirRef.current.has('KeyD') || touchDirRef.current.right;
        let dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

        if (dir === 0 && targetXRef.current !== null) {
          const delta = targetXRef.current - playerXRef.current;
          if (Math.abs(delta) < 0.016) targetXRef.current = null;
          else dir = delta > 0 ? 1 : -1;
        }

        if (dir !== 0) {
          const mag = Math.min(1, Math.abs(dir));
          playerXRef.current = Math.max(
            0.07,
            Math.min(0.93, playerXRef.current + dir * 0.37 * diffProfile.mysteryEscape.moveSpeedMult * dt),
          );
          facingRef.current = dir > 0 ? 1 : -1;
          speedRef.current += (mag - speedRef.current) * (1 - Math.exp(-11 * dt));
          walkPhaseRef.current += dt * (8.8 + speedRef.current * 4.5);
          const stepNow = Math.floor(walkPhaseRef.current / Math.PI);
          if (stepNow !== stepIdxRef.current) {
            stepIdxRef.current = stepNow;
            sound.footstep();
          }
        } else {
          speedRef.current *= Math.pow(0.001, dt);
          if (speedRef.current > 0.04) walkPhaseRef.current += dt * (6.5 * speedRef.current);
          else speedRef.current = 0;
        }

        let found: NearbyTarget | null = null;
        let bestDist = 0.088;
        for (const p of positions) {
          const lockedDone = allowRestart ? Boolean(st.solvedMap[p.mission.id]) : p.mission.id in st.solvedMap;
          if (lockedDone) continue;
          const d = Math.abs(playerXRef.current - p.normX);
          if (d < bestDist) {
            bestDist = d;
            found = { kind: 'mission', mission: p.mission, profile: p.profile, normX: p.normX };
          }
        }
        for (const hp of hProps) {
          if (st.collectedPropIds[hp.id]) continue;
          const d = Math.abs(playerXRef.current - hp.normX);
          if (d < 0.078 && d < bestDist) {
            bestDist = d;
            found = { kind: 'hidden', prop: hp };
          }
        }
        if (!found && Math.abs(playerXRef.current - doorNormX) < 0.09) {
          found = { kind: 'door' };
        }
        setNearbyTarget(prev => {
          if (!prev && !found) return prev;
          if (prev?.kind === 'door' && found?.kind === 'door') return prev;
          if (prev?.kind === 'mission' && found?.kind === 'mission' && prev.mission.id === found.mission.id) return prev;
          if (prev?.kind === 'hidden' && found?.kind === 'hidden' && prev.prop.id === found.prop.id) return prev;
          return found;
        });
      }

      const w = canvas.width || 1280;
      const h = canvas.height || 720;
      const floorY = h * 0.72;
      const wallTop = h * 0.13;
      const nowMs = performance.now();
      const revealGlow = Math.max(0, 1 - (nowMs - roomRevealTimeRef.current) / 1400);

      const bg = ctx.createLinearGradient(0, 0, 0, floorY);
      bg.addColorStop(0, palette.wallTop);
      bg.addColorStop(1, palette.wallBottom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(0, wallTop - 6, w, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(0, floorY - 38, w, 38);
      ctx.fillStyle = palette.trim;
      ctx.globalAlpha = 0.25 + (unlocked ? 0.25 : 0);
      ctx.fillRect(0, floorY - 39, w, 3);
      ctx.globalAlpha = 1;

      const windowXs = [w * 0.19, w * 0.48, w * 0.74];
      for (let wi = 0; wi < windowXs.length; wi++) {
        const wx = windowXs[wi];
        const ww = Math.max(48, Math.min(86, w * 0.066));
        const wh = Math.max(92, Math.min(164, h * 0.23));
        const wy = wallTop + h * 0.07;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        ctx.beginPath();
        ctx.roundRect(wx - ww / 2 - 6, wy - 6, ww + 12, wh + 12, [ww * 0.52, ww * 0.52, 4, 4]);
        ctx.fill();

        const winGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        winGrad.addColorStop(0, palette.windowTint);
        winGrad.addColorStop(1, 'rgba(255, 255, 255, 0.16)');
        ctx.fillStyle = winGrad;
        ctx.globalAlpha = 0.42 + revealGlow * 0.25;
        ctx.beginPath();
        ctx.roundRect(wx - ww / 2, wy, ww, wh, [ww * 0.48, ww * 0.48, 2, 2]);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx, wy + wh);
        ctx.moveTo(wx - ww / 2, wy + wh * 0.52);
        ctx.lineTo(wx + ww / 2, wy + wh * 0.52);
        ctx.stroke();

        ctx.fillStyle = palette.lightGlow;
        ctx.globalAlpha = 0.3 + revealGlow * 0.3;
        ctx.beginPath();
        ctx.moveTo(wx - ww / 2, wy + wh);
        ctx.lineTo(wx + ww / 2, wy + wh);
        ctx.lineTo(wx + ww * 1.4, floorY);
        ctx.lineTo(wx - ww * 0.3, floorY);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      const boardX = w * 0.33;
      const boardY = wallTop + h * 0.14;
      const boardW = Math.max(96, Math.min(148, w * 0.11));
      const boardH = Math.max(54, Math.min(78, h * 0.11));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(boardX - boardW / 2, boardY, boardW, boardH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = `800 ${Math.max(10, Math.round(h * 0.019))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(palette.wallSymbol, boardX, boardY + boardH * 0.36);
      ctx.strokeStyle = palette.floorAccent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let sx = -3; sx <= 3; sx++) {
        const px = boardX + sx * (boardW * 0.1);
        const py = boardY + boardH * 0.68 + Math.sin(t * 4.2 + sx) * 4;
        if (sx === -3) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      const shelfX = w * 0.04;
      const shelfW = Math.max(44, w * 0.054);
      const shelfH = Math.max(90, h * 0.2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
      ctx.beginPath();
      ctx.roundRect(shelfX, floorY - shelfH, shelfW, shelfH, [6, 6, 0, 0]);
      ctx.fill();
      const bookCols = ['#38bdf8', '#fbbf24', '#34d399', '#fb7185', '#a78bfa'];
      for (let row = 0; row < 3; row++) {
        const sy = floorY - shelfH + 14 + row * (shelfH / 3.2);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(shelfX + 5, sy, shelfW - 10, 4);
        for (let b = 0; b < 4; b++) {
          ctx.fillStyle = bookCols[(row * 2 + b) % bookCols.length];
          ctx.globalAlpha = 0.85;
          ctx.fillRect(shelfX + 7 + b * ((shelfW - 14) / 4), sy - 15, Math.max(5, (shelfW - 22) / 4), 15);
        }
        ctx.globalAlpha = 1;
      }

      const lampXs = [w * 0.26, w * 0.56, w * 0.84];
      for (let li = 0; li < lampXs.length; li++) {
        const lx = lampXs[li];
        const flicker = 0.34 + Math.sin(t * 4.2 + li * 2.1) * 0.04 + revealGlow * 0.25;
        const glow = ctx.createRadialGradient(lx, wallTop + 26, 6, lx, wallTop + 130, Math.min(w, h) * 0.36);
        glow.addColorStop(0, `rgba(254, 240, 138, ${flicker})`);
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(lx - 240, wallTop, 480, floorY - wallTop);
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.roundRect(lx - 20, wallTop - 4, 40, 11, 6);
        ctx.fill();
      }

      ctx.save();
      ctx.fillStyle = '#fef9c3';
      for (let i = 0; i < 14; i++) {
        const mx = (i * 97 + Math.sin(t * 0.5 + i) * 40 + w) % w;
        const my = wallTop + ((i * 63 + t * 14) % Math.max(40, floorY - wallTop - 16));
        ctx.globalAlpha = 0.16 + Math.sin(t * 2 + i) * 0.08;
        ctx.beginPath();
        ctx.arc(mx, my, 2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
      floorGrad.addColorStop(0, palette.floorTop);
      floorGrad.addColorStop(1, palette.floorBottom);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = palette.trim;
      ctx.fillRect(0, floorY, w, Math.max(5, h * 0.01));

      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += w / 8) {
        ctx.beginPath();
        ctx.moveTo(x, floorY);
        ctx.lineTo(x - 42, h);
        ctx.stroke();
      }

      const doorX = w * doorNormX;
      const doorW = Math.max(66, Math.min(108, w * 0.09));
      const doorH = Math.max(134, Math.min(212, h * 0.31));
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(doorX - doorW / 2 - 10, floorY - doorH - 12, doorW + 20, doorH + 12, [14, 14, 0, 0]);
      ctx.fill();

      ctx.fillStyle = unlocked ? '#064e3b' : '#334155';
      ctx.beginPath();
      ctx.roundRect(doorX - doorW / 2, floorY - doorH, doorW, doorH, [10, 10, 0, 0]);
      ctx.fill();

      const slideAmt = doorOpenProgressRef.current * doorW * 0.86;
      if (doorOpenProgressRef.current > 0.02) {
        const portal = ctx.createRadialGradient(
          doorX,
          floorY - doorH * 0.5,
          6,
          doorX,
          floorY - doorH * 0.5,
          doorW * 0.72,
        );
        portal.addColorStop(0, '#a7f3d0');
        portal.addColorStop(0.55, '#10b981');
        portal.addColorStop(1, 'rgba(16, 185, 129, 0.08)');
        ctx.fillStyle = portal;
        ctx.beginPath();
        ctx.roundRect(doorX - doorW / 2 + 4, floorY - doorH + 4, doorW - 8, doorH - 4, [8, 8, 0, 0]);
        ctx.fill();
      }

      if (slideAmt < doorW * 0.84) {
        ctx.fillStyle = unlocked ? '#059669' : palette.doorLocked;
        ctx.beginPath();
        ctx.roundRect(doorX - doorW / 2, floorY - doorH, Math.max(8, doorW - slideAmt), doorH, [10, 10, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(doorX + doorW * 0.25 - slideAmt * 0.8, floorY - doorH * 0.45, Math.max(5, doorW * 0.07), 0, Math.PI * 2);
        ctx.fill();
      }

      const msList = room?.missions || [];
      for (let li = 0; li < msList.length; li++) {
        const lampOk = Boolean(st.solvedMap[msList[li].id]);
        const lx = doorX + (li - (msList.length - 1) / 2) * 16;
        ctx.fillStyle = lampOk ? '#34d399' : '#475569';
        ctx.beginPath();
        ctx.arc(lx, floorY - doorH - 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (rooms.length > 1) {
        const sealY = floorY - doorH - 38;
        const spanW = (rooms.length - 1) * 16;
        const startSealX = doorX - spanW / 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startSealX, sealY);
        ctx.lineTo(startSealX + spanW, sealY);
        ctx.stroke();
        for (let ri = 0; ri < rooms.length; ri++) {
          const sx = startSealX + ri * 16;
          const linked =
            st.inventory.some(it => it.roomIndex === ri) ||
            Boolean(st.roomChainScanned[ri]) ||
            ri < st.roomIdx;
          ctx.fillStyle = linked ? '#fbbf24' : '#334155';
          ctx.strokeStyle = linked ? '#fef08a' : '#64748b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx, sealY, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.fillStyle = unlocked ? '#a7f3d0' : '#ffffff';
      ctx.font = `800 ${Math.max(11, Math.round(h * 0.02))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(unlocked ? 'TERBUKA' : 'TERKUNCI', doorX, floorY - doorH - 20);

      for (let i = 0; i < positions.length; i++) {
        const p = positions[i];
        const ox = w * p.normX;
        const nextX = i + 1 < positions.length ? w * positions[i + 1].normX : doorX;
        const lit = Boolean(st.solvedMap[p.mission.id]);
        ctx.save();
        ctx.strokeStyle = lit ? '#34d399' : 'rgba(226, 232, 240, 0.28)';
        ctx.lineWidth = lit ? 5 : 3;
        if (!lit) ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(ox, floorY + 9);
        ctx.lineTo(nextX, floorY + 9);
        ctx.stroke();
        ctx.restore();
      }

      for (const hp of hProps) {
        const hx = w * hp.normX;
        const collected = Boolean(st.collectedPropIds[hp.id]);
        const hasItem = Boolean(hp.requiresItemId && st.inventory.some(item => item.id === hp.requiresItemId));
        drawHiddenPropArt(ctx, hp, hx, floorY, w, h, t, collected, hasItem, palette);
      }

      for (const p of positions) {
        const ox = w * p.normX;
        const inMap = p.mission.id in st.solvedMap;
        const ok = Boolean(st.solvedMap[p.mission.id]);
        const retried = !ok && (st.attemptedMap[p.mission.id] || 0) > 0;
        const shakeAge = (nowMs - (propShakeRef.current[p.mission.id] || 0)) / 1000;
        const shakeX =
          !reducedMotionRef.current && shakeAge >= 0 && shakeAge < 0.42
            ? Math.sin(shakeAge * 46) * 8 * (1 - shakeAge / 0.42)
            : 0;
        drawPropArt(ctx, p.profile.visual, ox, floorY, w, h, t, inMap, ok, retried, shakeX);
      }

      if (st.nearbyTarget) {
        let labelX = doorX;
        let labelText = '';
        let labelAccent = '#38bdf8';
        if (st.nearbyTarget.kind === 'mission') {
          labelX = w * st.nearbyTarget.normX;
          labelText = `${st.nearbyTarget.profile.verb}: ${st.nearbyTarget.mission.title.slice(0, 18)}`;
          labelAccent = '#0284c7';
        } else if (st.nearbyTarget.kind === 'hidden') {
          labelX = w * st.nearbyTarget.prop.normX;
          labelText = `${st.nearbyTarget.prop.verb}: ${st.nearbyTarget.prop.title}`;
          labelAccent = st.nearbyTarget.prop.kind === 'collectible' ? '#ca8a04' : '#0891b2';
        } else {
          labelX = doorX;
          const rem = room ? room.missions.filter(m => !(allowRestart ? st.solvedMap[m.id] : m.id in st.solvedMap)).length : 0;
          labelText = unlocked ? 'Buka Pintu Ruang' : `Terkunci · ${rem} teka-teki lagi`;
          labelAccent = unlocked ? '#059669' : '#d97706';
        }
        const ly = floorY - Math.max(122, h * 0.195);
        ctx.save();
        ctx.font = `800 ${Math.max(11, Math.round(h * 0.019))}px "Plus Jakarta Sans", sans-serif`;
        const tw = Math.min(w * 0.44, ctx.measureText(labelText).width + 24);
        const clampedX = Math.max(tw / 2 + 12, Math.min(w - tw / 2 - 12, labelX));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = labelAccent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(clampedX - tw / 2, ly - 15, tw, 30, 15);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, clampedX, ly);
        ctx.restore();
      }

      const px = w * playerXRef.current;
      const scale = Math.max(1.05, Math.min(1.68, h / 460));
      let pose: CharacterPose = 'idle';
      if (st.outOfLives) pose = 'defeat';
      else if (st.finished || (reactionRef.current.pose === 'celebrate' && reactionRef.current.until > nowMs)) pose = 'celebrate';
      else if (reactionRef.current.pose === 'hurt' && reactionRef.current.until > nowMs) pose = 'hurt';
      else if (reactionRef.current.pose === 'interact' && reactionRef.current.until > nowMs) pose = 'interact';
      else if (st.activeMission || st.recoveryMission) pose = 'think';
      else if (speedRef.current > 0.9) pose = 'run';
      else if (speedRef.current > 0.12) pose = 'walk';

      const coneGrad = ctx.createRadialGradient(
        px + facingRef.current * 24 * scale,
        floorY - 26 * scale,
        4 * scale,
        px + facingRef.current * 44 * scale,
        floorY - 24 * scale,
        118 * scale,
      );
      coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
      coneGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.08)');
      coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.arc(px + facingRef.current * 28 * scale, floorY - 24 * scale, 118 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(px, floorY + 5, 22 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      stepCharacterAnim(charAnimRef.current, dt, {
        pose,
        time: t,
        walkPhase: walkPhaseRef.current,
        speedNorm: speedRef.current,
        lean: pose === 'walk' || pose === 'run' ? 0.09 * speedRef.current : 0,
        lantern: true,
      });

      ctx.save();
      ctx.translate(px, floorY);
      drawCharacter2D(ctx, {
        avatarId: st.avatarId,
        time: t,
        pose,
        walkPhase: walkPhaseRef.current,
        speedNorm: speedRef.current,
        facing: facingRef.current,
        scale,
        lean: pose === 'walk' || pose === 'run' ? 0.09 * speedRef.current : 0,
        lantern: true,
        animState: charAnimRef.current,
      });
      ctx.restore();

      const nextConduits: ConduitPulse[] = [];
      for (const c of conduitsRef.current) {
        c.life += dt;
        if (c.life >= c.maxLife) continue;
        nextConduits.push(c);
        const prog = c.life / c.maxLife;
        const bx = c.x1 + (c.x2 - c.x1) * prog;
        ctx.save();
        ctx.fillStyle = c.color;
        ctx.globalAlpha = 1 - prog * 0.25;
        ctx.beginPath();
        ctx.arc(bx, c.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      conduitsRef.current = nextConduits;

      const nextRings: CanvasRing[] = [];
      for (const r of ringsRef.current) {
        r.life += dt;
        if (r.life >= r.maxLife) continue;
        nextRings.push(r);
        const prog = r.life / r.maxLife;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineW * (1 - prog * 0.55);
        ctx.globalAlpha = 1 - prog;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 12 + (r.maxR - 12) * prog, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ringsRef.current = nextRings;

      const nextParts: CanvasParticle[] = [];
      for (const pt of particlesRef.current) {
        pt.life += dt;
        if (pt.life >= pt.maxLife) continue;
        nextParts.push(pt);
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 240 * dt;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        if (pt.shape === 'star') {
          ctx.moveTo(pt.x, pt.y - pt.r * 1.4);
          ctx.lineTo(pt.x + pt.r * 0.9, pt.y);
          ctx.lineTo(pt.x, pt.y + pt.r * 1.4);
          ctx.lineTo(pt.x - pt.r * 0.9, pt.y);
          ctx.closePath();
        } else {
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
      particlesRef.current = nextParts;

      const nextTags: FloatTag[] = [];
      for (const ft of floatTagsRef.current) {
        ft.life += dt;
        if (ft.life >= ft.maxLife) continue;
        nextTags.push(ft);
        const prog = ft.life / ft.maxLife;
        const fy = ft.y - prog * 36;
        ctx.save();
        ctx.globalAlpha = prog < 0.2 ? prog / 0.2 : 1 - (prog - 0.2) / 0.8;
        ctx.font = `900 ${Math.max(13, Math.round(h * 0.025))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, fy);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, fy);
        ctx.restore();
      }
      floatTagsRef.current = nextTags;

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [rooms, biome.platformTop, allowRestart, diffProfile.mysteryEscape.moveSpeedMult]);

  function finishGame(nextScore: number, nextCorrect: number, nextWrong: number, nextDone: number, failed = false) {
    if (completedRef.current) return;
    completedRef.current = true;
    setFinished(true);
    setOutOfLives(failed);
    if (failed) sound.scream(0.9);
    else {
      sound.win();
      sound.cheer();
    }
    if (!failed) awardXpOnce(`s:esc-finish:${game.id}`, 'skill', XP_RULES.areaComplete);
    const snap: EngineSnapshot = {
      score: nextScore,
      stars: nextCorrect,
      starsTotal: totalMissions,
      missionsDone: nextDone,
      missionsTotal: totalMissions,
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      elapsedSec,
      nearbyMissionId: null,
      status: 'finished',
    };
    onProgress?.(snap);
    onComplete(snap, maxScore);
  }

  function openMission(m: Mission, profile: EscapeMissionProfile) {
    const isLocked = allowRestart ? Boolean(solvedMap[m.id]) : m.id in solvedMap;
    if (isLocked || paused || finished) return;
    touchDirRef.current = { left: false, right: false };
    pointersRef.current.clear();
    targetXRef.current = null;
    sound.open();
    setRoomBriefingOpen(false);
    setShowJournal(false);
    setActiveMission(m);
    setActiveProfile(profile);
    setSeqProgress(0);
    setDialValue(1);
    setFinalStage(profile.isFinalChallenge ? 1 : 2);
    setFinalStagePicked(null);
    setFinalStageOk(false);
    setChainLinkStep(0);
    setHintLevel(0);
    setPickedIndex(null);
    setFeedback(null);
    setSubmitError('');
  }

  function scanPreviousRoomChain(prevRoomIndex: number) {
    const targetRoom = rooms[prevRoomIndex];
    const generated = buildRoomInventoryItem(prevRoomIndex, targetRoom?.themeKind);
    sound.collect();
    vibrate(12);
    setRoomChainScanned(prev => ({ ...prev, [prevRoomIndex]: true }));
    setInventory(prev => (prev.some(it => it.roomIndex === prevRoomIndex) ? prev : [...prev, generated]));
    awardXpOnce(`s:esc-chain-scan:${game.id}:${prevRoomIndex}`, 'skill', 10);
    showStory(`Pemindaian arsip memulihkan ${generated.name} (${generated.chainCode}) dari Ruang ${prevRoomIndex + 1}!`);
  }

  function interactHiddenProp(hp: EscapeHiddenProp) {
    if (collectedPropIds[hp.id] || paused || finished) return;
    setRoomBriefingOpen(false);
    if (hp.kind === 'collectible' && hp.rewardItem) {
      sound.collect();
      vibrate(14);
      setCollectedPropIds(prev => ({ ...prev, [hp.id]: true }));
      setInventory(prev => (prev.some(it => it.id === hp.rewardItem!.id) ? prev : [...prev, hp.rewardItem!]));
      setRecentCollectedId(hp.rewardItem.id);
      window.setTimeout(() => setRecentCollectedId(cur => (cur === hp.rewardItem!.id ? null : cur)), 900);
      awardXpOnce(`s:esc-item:${game.id}:${hp.id}`, 'skill', hp.bonusXp);
      reactionRef.current = { pose: 'interact', until: performance.now() + 750 };
      spawnFxBurst(hp.normX, 'collect', `+${hp.bonusXp} SK`);
      showStory(hp.clueText);
      return;
    }

    if (hp.kind === 'secret-panel') {
      const hasReq = Boolean(hp.requiresItemId && inventory.some(it => it.id === hp.requiresItemId));
      if (!hasReq) {
        sound.pick();
        vibrate(10);
        spawnFxBurst(hp.normX, 'fail', 'Butuh Item');
        showStory('Belum bisa digabungkan — ambil benda petunjuk di meja kiri ruangan ini terlebih dahulu.');
        return;
      }
      const hasPrevChain =
        hp.requiresPrevRoomIndex === undefined ||
        inventory.some(it => it.roomIndex === hp.requiresPrevRoomIndex) ||
        Boolean(roomChainScanned[hp.requiresPrevRoomIndex]);
      if (hp.requiresPrevRoomIndex !== undefined && !hasPrevChain) {
        scanPreviousRoomChain(hp.requiresPrevRoomIndex);
      }
      const extraChainXp = hp.requiresPrevRoomIndex !== undefined && hasPrevChain ? 10 : 0;
      sound.combo(2);
      vibrate(18);
      setCollectedPropIds(prev => ({ ...prev, [hp.id]: true }));
      awardXpOnce(`s:esc-secret:${game.id}:${hp.id}`, 'skill', hp.bonusXp + extraChainXp);
      reactionRef.current = { pose: 'celebrate', until: performance.now() + 1100 };
      spawnFxBurst(hp.normX, 'success', `+${hp.bonusXp + extraChainXp} SK`);
      showStory(
        extraChainXp > 0
          ? `${hp.clueText} (+${extraChainXp} SK Bonus Rantai Antar Ruang)`
          : hp.clueText,
      );
    }
  }

  function proceedPastRoom() {
    if (roomIdx + 1 < rooms.length) {
      setRoomIdx(r => r + 1);
      setRoomBriefingOpen(true);
      playerXRef.current = 0.09;
      targetXRef.current = null;
    } else {
      finishGame(score, correctCount, wrongCount, doneCount, false);
    }
  }

  function advanceOrFinishRoom() {
    if (!roomUnlocked) {
      sound.pick();
      spawnFxBurst(doorNormX, 'fail', 'Terkunci');
      showStory(`Pintu terkunci! Selesaikan ${roomRemainingCount} teka-teki lagi di ruangan ini.`);
      return;
    }
    sound.unlock();
    vibrate(16);
    const pool = roomIdx + 1 < rooms.length && currentRoom ? currentRoom.missions : game.config.missions;
    const candidates = pickAdaptiveReviewCandidates(game.id, pool, 2);
    if (candidates.length > 0) {
      setReviewCandidates(candidates);
      return;
    }
    proceedPastRoom();
  }

  function triggerContextAction() {
    if (!nearbyTarget) return;
    if (nearbyTarget.kind === 'mission') {
      openMission(nearbyTarget.mission, nearbyTarget.profile);
    } else if (nearbyTarget.kind === 'hidden') {
      interactHiddenProp(nearbyTarget.prop);
    } else if (nearbyTarget.kind === 'door') {
      advanceOrFinishRoom();
    }
  }

  function handleTapAtClientX(clientX: number) {
    if (paused || showJournal || activeMission || recoveryMission || finished) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (roomBriefingOpen) setRoomBriefingOpen(false);
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / Math.max(1, rect.width);

    for (const p of objectPositions) {
      const isLocked = allowRestart ? Boolean(solvedMap[p.mission.id]) : p.mission.id in solvedMap;
      if (Math.abs(nx - p.normX) < 0.075 && !isLocked) {
        if (Math.abs(playerXRef.current - p.normX) < 0.145) openMission(p.mission, p.profile);
        else targetXRef.current = p.normX;
        return;
      }
    }

    for (const hp of hiddenProps) {
      if (!collectedPropIds[hp.id] && Math.abs(nx - hp.normX) < 0.07) {
        if (Math.abs(playerXRef.current - hp.normX) < 0.145) interactHiddenProp(hp);
        else targetXRef.current = hp.normX;
        return;
      }
    }

    if (Math.abs(nx - doorNormX) < 0.085) {
      if (Math.abs(playerXRef.current - doorNormX) < 0.145) {
        advanceOrFinishRoom();
      } else {
        targetXRef.current = doorNormX;
      }
      return;
    }
    targetXRef.current = Math.max(0.07, Math.min(0.93, nx));
  }

  function handleCanvasTap(e: React.PointerEvent<HTMLCanvasElement>) {
    handleTapAtClientX(e.clientX);
  }

  async function handleChoose(idx: number) {
    if (!activeMission || feedback || submitting) return;
    setPickedIndex(idx);
    setSubmitError('');
    const missionNormX = objectPositions.find(o => o.mission.id === activeMission.id)?.normX ?? 0.5;

    if (onSubmitAnswer) {
      setSubmitting(true);
      try {
        const res = await onSubmitAnswer(activeMission.id, idx);
        setFeedback(res);
        recordQuestionAttempt({
          gameId: game.id,
          questionId: activeMission.id,
          category: activeMission.category || activeMission.title,
          correct: res.correct,
          hintLevel,
        });
        if (res.correct) {
          awardXpOnce(`s:esc-clue:${game.id}:${activeMission.id}`, 'skill', XP_RULES.puzzleComplete);
          spawnFxBurst(missionNormX, 'success', 'Kunci Aktif!');
        } else {
          propShakeRef.current[activeMission.id] = performance.now();
          setModalShakeKey(k => k + 1);
          spawnFxBurst(missionNormX, 'fail', 'Terkunci');
        }
        reactionRef.current = {
          pose: res.correct ? 'celebrate' : 'hurt',
          until: performance.now() + (res.correct ? 1400 : 850),
        };
        if (res.correct) {
          sound.correct();
          sound.cheer();
        } else {
          sound.wrong();
          sound.oops();
        }
      } catch (err) {
        setPickedIndex(null);
        setSubmitError(err instanceof Error ? err.message : 'Gagal memeriksa jawaban di server.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const expected = typeof activeMission.correctIndex === 'number' ? activeMission.correctIndex : 0;
    const ok = idx === expected;
    const prevTries = attemptedMap[activeMission.id] || 0;
    const awardedPoints = ok
      ? prevTries === 0
        ? activeMission.points
        : Math.max(40, Math.round(activeMission.points * diffProfile.mysteryEscape.retryMultiplier))
      : 0;
    recordQuestionAttempt({
      gameId: game.id,
      questionId: activeMission.id,
      category: activeMission.category || activeMission.title,
      correct: ok,
      hintLevel,
    });
    if (ok) {
      awardXpOnce(`s:esc-clue:${game.id}:${activeMission.id}`, 'skill', XP_RULES.puzzleComplete);
      spawnFxBurst(missionNormX, 'success', 'Kunci Aktif!');
    } else {
      propShakeRef.current[activeMission.id] = performance.now();
      setModalShakeKey(k => k + 1);
      spawnFxBurst(missionNormX, 'fail', 'Belum Tepat');
      setAttemptedMap(prev => ({ ...prev, [activeMission.id]: prevTries + 1 }));
    }
    reactionRef.current = { pose: ok ? 'celebrate' : 'hurt', until: performance.now() + (ok ? 1400 : 850) };
    if (ok) {
      sound.correct();
      sound.cheer();
    } else {
      sound.wrong();
      sound.oops();
    }
    setFeedback({
      missionId: activeMission.id,
      correct: ok,
      correctIndex: expected,
      explanation: activeMission.explanation || '',
      pointsEarned: awardedPoints,
    });
  }

  function retryMissionLocal() {
    if (!activeMission) return;
    if (!getMasteryState().practiceMode) {
      const m = activeMission;
      setActiveMission(null);
      setActiveProfile(null);
      setPickedIndex(null);
      setFeedback(null);
      setSubmitError('');
      setRecoveryMission(m);
      return;
    }
    const nextWrong = wrongCount + 1;
    setWrongCount(nextWrong);
    if (nextWrong >= maxLives) {
      setActiveMission(null);
      setActiveProfile(null);
      setPickedIndex(null);
      setFeedback(null);
      finishGame(score, correctCount, nextWrong, doneCount, true);
      return;
    }
    setPickedIndex(null);
    setFeedback(null);
    setSubmitError('');
  }

  function continueAfterMission() {
    if (!activeMission || !feedback) return;
    if (!feedback.correct && !getMasteryState().practiceMode && !allowRestart) {
      const m = activeMission;
      setActiveMission(null);
      setActiveProfile(null);
      setPickedIndex(null);
      setFeedback(null);
      setRecoveryMission(m);
      return;
    }
    if (allowRestart && !feedback.correct) {
      const nextWrong = wrongCount + 1;
      setWrongCount(nextWrong);
      setActiveMission(null);
      setActiveProfile(null);
      setPickedIndex(null);
      setFeedback(null);
      if (nextWrong >= maxLives) {
        finishGame(score, correctCount, nextWrong, doneCount, true);
      } else {
        showStory(`Mekanisme belum terbuka! Kesempatan tersisa ${Math.max(0, maxLives - nextWrong)}.`);
      }
      return;
    }

    const nextSolved = { ...solvedMap, [activeMission.id]: feedback.correct };
    const nextScore = typeof feedback.serverScore === 'number' ? feedback.serverScore : score + feedback.pointsEarned;
    const nextCorrect = correctCount + (feedback.correct ? 1 : 0);
    const nextWrong = wrongCount + (feedback.correct ? 0 : 1);
    const nextDone = Object.keys(nextSolved).length;
    const nextRoomDone = currentRoom
      ? currentRoom.missions.filter(m => (allowRestart ? Boolean(nextSolved[m.id]) : m.id in nextSolved)).length
      : 0;
    const unlockedNow = Boolean(currentRoom && nextRoomDone >= currentRoom.missions.length);

    setSolvedMap(nextSolved);
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setWrongCount(nextWrong);
    setActiveMission(null);
    setActiveProfile(null);
    setPickedIndex(null);
    setFeedback(null);

    if (unlockedNow && !roomUnlocked) {
      sound.unlock();
      roomRevealTimeRef.current = performance.now();
      spawnFxBurst(doorNormX, 'unlock', 'Pintu Terbuka!');
      showStory(currentRoom?.unlockSurprise || 'Semua kunci ditemukan! Pintu keluar ruangan kini terbuka.');
    } else if (feedback.correct) {
      showStory(`Kunci aktif! Sisa ${Math.max(0, (currentRoom?.missions.length || 0) - nextRoomDone)} teka-teki di ruangan ini.`);
    }

    const snap: EngineSnapshot = {
      score: nextScore,
      stars: nextCorrect,
      starsTotal: totalMissions,
      missionsDone: nextDone,
      missionsTotal: totalMissions,
      missionsSolved: Object.values(nextSolved).filter(Boolean).length,
      missionsAttempted: Math.max(nextDone, Object.keys(attemptedMap).length),
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      elapsedSec,
      nearbyMissionId: null,
      status: 'playing',
    };
    onProgress?.(snap);

    if (nextWrong >= maxLives) {
      finishGame(nextScore, nextCorrect, nextWrong, nextDone, true);
    }
  }

  function setMovePointer(dir: 'left' | 'right', e: React.PointerEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    vibrate(8);
    if (roomBriefingOpen) setRoomBriefingOpen(false);
    targetXRef.current = null;
    pointersRef.current.set(e.pointerId, dir);
    const vals = new Set(pointersRef.current.values());
    const next = { left: vals.has('left'), right: vals.has('right') };
    touchDirRef.current = next;
    setPressedDir(next);
  }

  function releaseMovePointer(e: React.PointerEvent<HTMLButtonElement>) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.delete(e.pointerId);
    const vals = new Set(pointersRef.current.values());
    const next = { left: vals.has('left'), right: vals.has('right') };
    touchDirRef.current = next;
    setPressedDir(next);
  }

  function handleFlickSurfaceDown(e: React.PointerEvent<HTMLDivElement>) {
    if (paused || activeMission || recoveryMission || finished) return;
    if (roomBriefingOpen) setRoomBriefingOpen(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (flickMomentumRef.current !== null) {
      window.clearTimeout(flickMomentumRef.current);
      flickMomentumRef.current = null;
    }
    targetXRef.current = null;
    flickOriginRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startT: performance.now(),
      dir: 0,
      moved: false,
    };
    setFlickVisual({ anchorX: e.clientX, anchorY: e.clientY, x: e.clientX, y: e.clientY, dir: 0 });
  }

  function handleFlickSurfaceMove(e: React.PointerEvent<HTMLDivElement>) {
    const tr = flickOriginRef.current;
    if (!tr || tr.id !== e.pointerId) return;
    const dx = e.clientX - tr.startX;
    const dy = e.clientY - tr.startY;
    if (Math.hypot(dx, dy) > 14) tr.moved = true;
    const nextDir: -1 | 0 | 1 = dx < -18 ? -1 : dx > 18 ? 1 : 0;
    if (nextDir !== tr.dir) {
      tr.dir = nextDir;
      if (nextDir !== 0) vibrate(6);
    }
    touchDirRef.current = { left: nextDir === -1, right: nextDir === 1 };
    const dist = Math.hypot(dx, dy);
    const cap = 56;
    const ratio = dist > cap ? cap / dist : 1;
    setFlickVisual({
      anchorX: tr.startX,
      anchorY: tr.startY,
      x: tr.startX + dx * ratio,
      y: tr.startY + dy * ratio,
      dir: nextDir,
    });
  }

  function handleFlickSurfaceUp(e: React.PointerEvent<HTMLDivElement>) {
    const tr = flickOriginRef.current;
    if (!tr || tr.id !== e.pointerId) return;
    flickOriginRef.current = null;
    setFlickVisual(null);
    const elapsed = performance.now() - tr.startT;
    const dx = e.clientX - tr.startX;
    const dy = e.clientY - tr.startY;
    if (!tr.moved && elapsed < 260) {
      touchDirRef.current = { left: false, right: false };
      handleCanvasTap(e as unknown as React.PointerEvent<HTMLCanvasElement>);
      return;
    }
    if (dy < -44 && Math.abs(dy) > Math.abs(dx) && nearbyTarget) {
      vibrate(14);
      touchDirRef.current = { left: false, right: false };
      triggerContextAction();
      return;
    }
    if (tr.dir !== 0 && elapsed < 260 && Math.abs(dx) > 28) {
      touchDirRef.current = { left: tr.dir === -1, right: tr.dir === 1 };
      flickMomentumRef.current = window.setTimeout(() => {
        touchDirRef.current = { left: false, right: false };
        flickMomentumRef.current = null;
      }, 320);
      return;
    }
    touchDirRef.current = { left: false, right: false };
  }

  function handleRestart() {
    completedRef.current = false;
    writeEscapeSave(saveKey, null);
    setRoomIdx(0);
    setSolvedMap({});
    setAttemptedMap({});
    setInventory([]);
    setCollectedPropIds({});
    setRoomChainScanned({});
    setShowJournal(false);
    setRecentCollectedId(null);
    setRoomBriefingOpen(true);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setElapsedSec(0);
    setPaused(false);
    setFinished(false);
    setOutOfLives(false);
    setActiveMission(null);
    setActiveProfile(null);
    setRecoveryMission(null);
    setStoryMsg('');
    particlesRef.current = [];
    ringsRef.current = [];
    conduitsRef.current = [];
    floatTagsRef.current = [];
    propShakeRef.current = {};
    doorOpenProgressRef.current = 0;
    playerXRef.current = 0.09;
    targetXRef.current = null;
  }

  const totalAttempts = correctCount + wrongCount;
  const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
  const ratingStars = outOfLives ? 1 : accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;
  const controlsActive = !paused && !showJournal && !activeMission && !recoveryMission && !finished;
  const sz = CTRL_SIZE[prefs.size];

  const seqGateReady =
    !activeProfile ||
    activeProfile.puzzleKind !== 'urutan' ||
    seqProgress >= (activeProfile.sequenceSteps?.length || 3);
  const dialGateReady =
    !activeProfile ||
    activeProfile.puzzleKind !== 'eksperimen' ||
    dialValue === (activeProfile.experimentDialTarget || 2);
  const finalChainNeeded = Boolean(activeProfile?.isFinalChallenge && rooms.length > 1);
  const finalChainGateReady = !finalChainNeeded || chainLinkStep >= rooms.length;
  const canPickAnswer =
    (!activeProfile?.isFinalChallenge || (finalStage === 2 && finalChainGateReady)) &&
    seqGateReady &&
    dialGateReady;

  const roomCollectedItem = useMemo(
    () => inventory.find(it => it.roomIndex === (currentRoom?.roomIndex ?? roomIdx)),
    [inventory, currentRoom, roomIdx],
  );
  const prevRoomIndex = activeProfile?.requiresPrevRoomIndex;
  const prevRoomItem = useMemo(
    () =>
      prevRoomIndex !== undefined
        ? inventory.find(it => it.roomIndex === prevRoomIndex) || null
        : null,
    [inventory, prevRoomIndex],
  );
  const chainLinkedCount = useMemo(
    () =>
      rooms.filter(
        r => inventory.some(it => it.roomIndex === r.roomIndex) || Boolean(roomChainScanned[r.roomIndex]),
      ).length,
    [rooms, inventory, roomChainScanned],
  );

  return (
    <div className="gs-game-stage">
      <canvas ref={canvasRef} onPointerDown={handleCanvasTap} className="gs-game-canvas absolute inset-0 w-full h-full block" />

      {prefs.mode === 'joystick' && controlsActive && (
        <FloatingJoystickSurface
          ariaLabel="Area joystick melayang untuk berjalan"
          haptic={prefs.haptic}
          onChange={vec => {
            touchDirRef.current = { left: vec.active && vec.x < -0.25, right: vec.active && vec.x > 0.25 };
          }}
          onQuickTap={x => handleTapAtClientX(x)}
          onUpPull={() => {
            if (nearbyTarget) triggerContextAction();
          }}
        />
      )}

      {prefs.mode === 'flick' && controlsActive && (
        <div
          className="gs-flick-surface"
          aria-label="Area sentuh jentik Mystery Escape"
          onPointerDown={handleFlickSurfaceDown}
          onPointerMove={handleFlickSurfaceMove}
          onPointerUp={handleFlickSurfaceUp}
          onPointerCancel={handleFlickSurfaceUp}
          onLostPointerCapture={handleFlickSurfaceUp}
        >
          {flickVisual && (
            <>
              <svg className="fixed inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                <line
                  x1={flickVisual.anchorX}
                  y1={flickVisual.anchorY}
                  x2={flickVisual.x}
                  y2={flickVisual.y}
                  stroke="rgba(255,255,255,0.6)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="6 6"
                />
              </svg>
              <div className="gs-flick-anchor" style={{ left: flickVisual.anchorX, top: flickVisual.anchorY }} />
              <div className="gs-flick-ring" style={{ left: flickVisual.x, top: flickVisual.y }}>
                {flickVisual.dir === -1 ? (
                  <ArrowLeft className="w-6 h-6" />
                ) : flickVisual.dir === 1 ? (
                  <ArrowRight className="w-6 h-6" />
                ) : (
                  <Hand className="w-5 h-5" />
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="pointer-events-none relative z-10 flex items-start justify-between gap-2 gs-safe-top">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onExit}
              aria-label="Kembali"
              className="pointer-events-auto gs-hud-pill w-11 h-11 rounded-full flex items-center justify-center shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 gs-hud-pill rounded-full px-3 py-1.5">
              <span className="block text-xs sm:text-sm font-bold truncate max-w-[44vw] sm:max-w-[320px]">
                {currentRoom?.roomTitle || game.title} ({roomIdx + 1}/{rooms.length})
              </span>
            </div>
          </div>

          <div className="gs-hud-pill rounded-2xl px-2.5 sm:px-3 py-1.5 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs font-semibold w-fit max-w-[78vw] tabular-nums">
            <span>Skor {score}</span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <KeyRound className="w-3.5 h-3.5" />
              {roomDoneCount}/{currentRoom?.missions.length || 0}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              {solvedCount}/{totalMissions} benar
            </span>
            <span className="inline-flex items-center gap-1 text-sky-300">
              <BookOpen className="w-3.5 h-3.5" />
              {mastery.knowledgeXp} XP
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Zap className="w-3.5 h-3.5" />
              {mastery.skillXp} SK
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-cyan-200">
              KM {masteredCount}
            </span>
            <span className="inline-flex items-center gap-1 text-rose-300">
              <Heart className="w-3.5 h-3.5 fill-rose-300" />
              {livesLeft}
            </span>
            <span className="font-bold text-white/95">{diffOption.label}</span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 max-w-[82vw]">
            <button
              type="button"
              onClick={() => {
                sound.open();
                setRoomBriefingOpen(false);
                setShowJournal(true);
              }}
              className="min-h-[34px] rounded-full bg-indigo-950/90 text-indigo-100 border border-indigo-300/75 px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1 shadow-md hover:bg-indigo-900"
            >
              <Link2 className="w-3 h-3 text-indigo-300 shrink-0" />
              <span>Jurnal {chainLinkedCount}/{rooms.length}</span>
            </button>
            {inventory.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sound.pick();
                  showStory(`${item.name} (${item.chainCode}): ${item.chainClue}`);
                }}
                className={`min-h-[34px] rounded-full bg-amber-950/85 text-amber-100 border border-amber-300/70 px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1 shadow-md hover:bg-amber-900 ${
                  recentCollectedId === item.id ? 'gs-collect-pop ring-2 ring-amber-300' : ''
                }`}
              >
                <KeyRound className="w-3 h-3 text-amber-300 shrink-0" />
                <span>{item.shortTag}</span>
                <span className="font-mono text-[10px] text-amber-300">{item.chainCode}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              vibrate(12);
              updatePrefs({ mode: nextCtrlMode(prefs.mode) });
            }}
            aria-label="Ganti mode kontrol"
            className="pointer-events-auto gs-hud-pill rounded-full h-11 px-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold active:scale-95 transition-transform"
          >
            {prefs.mode === 'joystick' ? <Joystick className="w-4 h-4" /> : <Hand className="w-4 h-4" />}
            <span className="hidden sm:inline">{prefs.mode === 'flick' ? 'Jentik' : prefs.mode === 'joystick' ? 'Joystick' : 'Tombol'}</span>
          </button>
          <div className="gs-hud-pill rounded-full px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-mono font-bold tabular-nums">
            {formatClock(elapsedSec)}
          </div>
          <button
            type="button"
            disabled={Boolean(activeMission) || Boolean(recoveryMission) || finished}
            onClick={() => setPaused(p => !p)}
            aria-label={paused ? 'Lanjutkan' : 'Jeda'}
            className="pointer-events-auto gs-hud-pill w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
          >
            {paused ? <Play className="w-5 h-5 fill-white" /> : <Pause className="w-5 h-5 fill-white" />}
          </button>
        </div>
      </div>

      {roomBriefingOpen && currentRoom && controlsActive && !storyMsg && (
        <div className="pointer-events-none relative z-20 mx-auto mt-3 px-3 max-w-md w-full">
          <div className="pointer-events-auto rounded-2xl bg-slate-900/92 text-white border border-sky-300/50 p-3.5 shadow-2xl gs-pop space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-sky-300">
                  Ruang {roomIdx + 1} · {currentRoom.chainClueLabel || currentRoom.subtitle || 'Investigasi'}
                </p>
                <h2 className="text-base font-extrabold text-white truncate">{currentRoom.roomTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setRoomBriefingOpen(false)}
                className="min-h-[44px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold shrink-0"
              >
                Mulai Investigasi
              </button>
            </div>
            {currentRoom.introStory && (
              <p className="text-xs text-slate-200 leading-relaxed">{currentRoom.introStory}</p>
            )}
            {roomIdx > 0 && rooms[roomIdx - 1]?.chainNextHint && (
              <div className="rounded-xl bg-indigo-950/75 border border-indigo-400/50 px-2.5 py-1.5 text-[11px] text-indigo-100 inline-flex items-start gap-1.5 w-full">
                <Link2 className="w-3.5 h-3.5 text-indigo-300 shrink-0 mt-0.5" />
                <span>
                  <b>Sambungan Ruang {roomIdx}:</b> {rooms[roomIdx - 1].chainNextHint}
                </span>
              </div>
            )}
            {currentRoom.objective && (
              <p className="text-[11px] font-semibold text-amber-200">
                Target: {currentRoom.objective}
              </p>
            )}
          </div>
        </div>
      )}

      {storyMsg && controlsActive && (
        <div className="pointer-events-none relative z-20 mx-auto mt-2 px-3 max-w-md w-full">
          <div
            role="status"
            className="rounded-xl bg-[#0369a1] text-white border border-sky-200 px-3.5 py-2 text-xs sm:text-sm font-bold text-center shadow-lg gs-collect-pop"
          >
            {storyMsg}
          </div>
        </div>
      )}

      <div className={`pointer-events-none relative z-10 mt-auto flex items-end justify-between gap-3 gs-safe-bottom ${controlsActive ? 'opacity-100' : 'opacity-25'}`}>
        {prefs.mode === 'buttons' ? (
          <div className={`gs-ctrl-rocker ${controlsActive ? 'pointer-events-auto' : ''}`}>
            <button
              type="button"
              data-active={pressedDir.left}
              aria-label="Jalan kiri"
              onPointerDown={e => setMovePointer('left', e)}
              onPointerUp={releaseMovePointer}
              onPointerCancel={releaseMovePointer}
              onLostPointerCapture={releaseMovePointer}
              className={`gs-ctrl-btn ${sz.move}`}
            >
              <ArrowLeft className="w-7 h-7" />
              <span className="text-[9px] font-bold opacity-85 leading-none">Kiri</span>
            </button>
            <button
              type="button"
              data-active={pressedDir.right}
              aria-label="Jalan kanan"
              onPointerDown={e => setMovePointer('right', e)}
              onPointerUp={releaseMovePointer}
              onPointerCancel={releaseMovePointer}
              onLostPointerCapture={releaseMovePointer}
              className={`gs-ctrl-btn ${sz.move}`}
            >
              <ArrowRight className="w-7 h-7" />
              <span className="text-[9px] font-bold opacity-85 leading-none">Kanan</span>
            </button>
          </div>
        ) : (
          <div className="gs-flick-hint-bar rounded-full px-3.5 py-2 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-2 max-w-[66vw]">
            {prefs.mode === 'joystick' ? <Joystick className="w-4 h-4 text-emerald-300 shrink-0" /> : <Hand className="w-4 h-4 text-amber-300 shrink-0" />}
            <span className="truncate">
              {prefs.mode === 'joystick'
                ? nearbyTarget ? '↑ Tarik joystick / ketuk tombol aksi' : 'Joystick melayang · Geser jalan · Ketuk objek'
                : nearbyTarget ? '↑ Jentik atas / ketuk tombol aksi' : '← Geser jalan → · Ketuk objek'}
            </span>
          </div>
        )}

        <div className={`flex items-end gap-2 ${controlsActive ? 'pointer-events-auto' : ''}`}>
          {nearbyTarget?.kind === 'mission' && (
            <button
              type="button"
              onClick={() => {
                vibrate(14);
                triggerContextAction();
              }}
              className="gs-ctrl-btn gs-ctrl-action min-h-[44px] h-14 px-5 gap-1.5 text-sm font-extrabold gs-pop flex-row"
            >
              {nearbyTarget.profile.puzzleKind === 'eksperimen' ? (
                <FlaskConical className="w-5 h-5" />
              ) : nearbyTarget.profile.puzzleKind === 'urutan' ? (
                <Wrench className="w-5 h-5" />
              ) : nearbyTarget.profile.puzzleKind === 'deduksi' ? (
                <Puzzle className="w-5 h-5" />
              ) : (
                <Compass className="w-5 h-5" />
              )}
              <span>{nearbyTarget.profile.verb}</span>
            </button>
          )}
          {nearbyTarget?.kind === 'hidden' && (
            <button
              type="button"
              onClick={() => {
                vibrate(14);
                triggerContextAction();
              }}
              className="gs-ctrl-btn gs-ctrl-action min-h-[44px] h-14 px-5 gap-1.5 text-sm font-extrabold gs-pop flex-row"
            >
              <Compass className="w-5 h-5" />
              <span>{nearbyTarget.prop.verb}</span>
            </button>
          )}
          {nearbyTarget?.kind === 'door' && (
            <button
              type="button"
              onClick={() => {
                vibrate(14);
                triggerContextAction();
              }}
              className={`gs-ctrl-btn min-h-[44px] h-14 px-5 gap-1.5 text-sm font-extrabold gs-pop flex-row ${
                roomUnlocked ? 'gs-ctrl-action' : 'bg-amber-600 text-white border-amber-300'
              }`}
            >
              {roomUnlocked ? <DoorOpen className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              <span>{roomUnlocked ? (roomIdx + 1 < rooms.length ? 'Lanjut Ruang' : 'Keluar') : `Terkunci (${roomRemainingCount})`}</span>
            </button>
          )}
          {!nearbyTarget && prefs.mode === 'buttons' && (
            <div className="gs-hud-pill rounded-full px-3 py-1.5 text-[11px] font-medium hidden sm:block">
              {roomUnlocked ? 'Pintu terbuka! Pergi ke kanan.' : 'Ketuk instrumen bercahaya atau ambil petunjuk.'}
            </div>
          )}
        </div>
      </div>

      {activeMission && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div
            key={`${activeMission.id}-${modalShakeKey}`}
            className={`gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-6 shadow-2xl my-auto ${
              feedback?.correct
                ? 'gs-feedback-success border-emerald-400'
                : modalShakeKey > 0 || (feedback && !feedback.correct)
                  ? 'gs-feedback-fail border-amber-400'
                  : 'gs-pop'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-sky-100 text-sky-900 border border-sky-200 text-[11px] font-extrabold shrink-0">
                  {activeProfile?.puzzleBadge || 'Investigasi'}
                </span>
                <span className="text-xs font-semibold text-[#0369a1] truncate">
                  {activeMission.title} · +{activeMission.points} poin
                </span>
              </div>
              {!feedback && diffProfile.mysteryEscape.showHints && (
                <button
                  type="button"
                  disabled={hintLevel >= 3}
                  onClick={() => {
                    const next = Math.min(3, hintLevel + 1);
                    setHintLevel(next);
                    recordHintUsed(game.id, activeMission.id, activeMission.category || activeMission.title, next);
                  }}
                  className="min-h-[36px] px-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 inline-flex items-center gap-1 hover:bg-amber-100 disabled:opacity-60"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{hintLevel >= 3 ? 'Petunjuk 3/3' : hintLevel === 0 ? 'Petunjuk' : `Petunjuk ${hintLevel + 1}/3`}</span>
                </button>
              )}
            </div>

            {activeProfile && !feedback && (
              <div className="mt-2.5 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700 space-y-1">
                <p className="font-semibold text-slate-900">{activeProfile.investigationPrompt}</p>
                <p>{activeProfile.actionInstruction}</p>
              </div>
            )}

            {activeProfile && prevRoomIndex !== undefined && !feedback && (
              <div className="mt-2.5 rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-950 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-extrabold inline-flex items-center gap-1 text-indigo-900">
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Rantai Petunjuk Ruang {prevRoomIndex + 1}</span>
                  </p>
                  {prevRoomItem ? (
                    <p className="text-indigo-900">
                      <b>{prevRoomItem.name} ({prevRoomItem.chainCode}):</b> {prevRoomItem.chainClue}
                    </p>
                  ) : (
                    <p className="text-indigo-800">
                      Kode berantai dari {rooms[prevRoomIndex]?.roomTitle || `Ruang ${prevRoomIndex + 1}`} belum tercatat di jurnal.
                    </p>
                  )}
                </div>
                {!prevRoomItem && (
                  <button
                    type="button"
                    onClick={() => scanPreviousRoomChain(prevRoomIndex)}
                    className="min-h-[36px] px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shrink-0"
                  >
                    Pindai Arsip R{prevRoomIndex + 1}
                  </button>
                )}
              </div>
            )}

            {activeProfile?.isFinalChallenge && finalStage === 1 && finalRecallChoice && !feedback && (
              <div className="mt-3 rounded-xl bg-indigo-50 border-2 border-indigo-200 p-3.5 space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wide text-indigo-800">
                  Tahap 1/2 · Menghubungkan Konsep Ruangan Sebelumnya
                </p>
                {finalRecallChoice.kind === 'review' && finalRecallChoice.mission ? (
                  <>
                    <p className="text-sm font-bold text-slate-900">{finalRecallChoice.mission.prompt}</p>
                    <div className="grid gap-1.5">
                      {finalRecallChoice.mission.options.map((opt, idx) => (
                        <button
                          key={`fin-rev-${idx}`}
                          type="button"
                          disabled={finalStageOk}
                          onClick={() => {
                            setFinalStagePicked(idx);
                            if (idx === finalRecallChoice.mission!.correctIndex) {
                              sound.correct();
                              setFinalStageOk(true);
                            } else {
                              sound.wrong();
                              setModalShakeKey(k => k + 1);
                            }
                          }}
                          className={`min-h-[44px] text-left rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold ${
                            finalStagePicked === idx
                              ? idx === finalRecallChoice.mission!.correctIndex
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                                : 'bg-amber-50 border-amber-500 text-amber-950'
                              : 'bg-white border-indigo-200 text-slate-900'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </>
                ) : finalRecallChoice.reflection ? (
                  <>
                    <p className="text-sm font-bold text-slate-900">{finalRecallChoice.reflection.prompt}</p>
                    <div className="grid gap-1.5">
                      {finalRecallChoice.reflection.options.map((opt, idx) => (
                        <button
                          key={`fin-ref-${idx}`}
                          type="button"
                          disabled={finalStageOk}
                          onClick={() => {
                            setFinalStagePicked(idx);
                            if (idx === finalRecallChoice.reflection!.guideIndex) {
                              sound.correct();
                              setFinalStageOk(true);
                            } else {
                              sound.wrong();
                              setModalShakeKey(k => k + 1);
                            }
                          }}
                          className={`min-h-[44px] text-left rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold ${
                            finalStagePicked === idx
                              ? idx === finalRecallChoice.reflection!.guideIndex
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                                : 'bg-amber-50 border-amber-500 text-amber-950'
                              : 'bg-white border-indigo-200 text-slate-900'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
                {finalStageOk ? (
                  <button
                    type="button"
                    onClick={() => setFinalStage(2)}
                    className="gs-btn-primary w-full min-h-[44px] py-2 text-xs sm:text-sm"
                  >
                    Lanjut ke Konsol Inti (Tahap 2/2)
                  </button>
                ) : finalStagePicked !== null ? (
                  <p className="text-xs font-semibold text-amber-800">
                    Pilih koneksi konsep yang paling tepat untuk membuka Konsol Inti.
                  </p>
                ) : null}
              </div>
            )}

            {(!activeProfile?.isFinalChallenge || finalStage === 2) && (
              <>
                {finalChainNeeded && !feedback && (
                  <div className="mt-3 rounded-xl bg-amber-50 border border-amber-300 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-950">
                      <span className="inline-flex items-center gap-1">
                        <Link2 className="w-3.5 h-3.5" />
                        Rakit Segel Berantai Ruang (1 → {rooms.length})
                      </span>
                      <span className="tabular-nums">
                        {chainLinkStep}/{rooms.length} terpasang
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {rooms.map((rm, rOrder) => {
                        const code = buildRoomChainCode(rm.roomIndex, rm.themeKind);
                        const linked = rOrder < chainLinkStep;
                        return (
                          <button
                            key={rm.roomIndex}
                            type="button"
                            disabled={linked}
                            onClick={() => {
                              if (rOrder === chainLinkStep) {
                                sound.snap();
                                setChainLinkStep(rOrder + 1);
                              } else {
                                sound.wrong();
                                setModalShakeKey(k => k + 1);
                              }
                            }}
                            className={`min-h-[42px] rounded-xl border px-2.5 py-1.5 text-xs font-bold text-left transition-colors ${
                              linked
                                ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                                : 'bg-white border-amber-300 text-amber-950 hover:bg-amber-100'
                            }`}
                          >
                            <span className="block font-mono text-[11px] font-black">
                              {linked ? `✓ ${code}` : `R${rOrder + 1}: ${code}`}
                            </span>
                            <span className="block text-[10px] truncate opacity-80">{rm.roomTitle}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {activeProfile?.puzzleKind === 'urutan' && activeProfile.sequenceSteps && !feedback && (
                  <div className="mt-3 rounded-xl bg-sky-50 border border-sky-200 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-sky-900">
                      <span>Urutan Aktivasi Rangkaian</span>
                      <span>{seqProgress}/{activeProfile.sequenceSteps.length} aktif</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {activeProfile.sequenceSteps.map((stepLabel, idx) => {
                        const active = idx < seqProgress;
                        return (
                          <button
                            key={stepLabel}
                            type="button"
                            disabled={active}
                            onClick={() => {
                              if (idx === seqProgress) {
                                sound.snap();
                                setSeqProgress(idx + 1);
                              } else {
                                sound.wrong();
                                setModalShakeKey(k => k + 1);
                              }
                            }}
                            className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-bold text-center transition-colors ${
                              active
                                ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                                : 'bg-white border-sky-300 text-sky-950 hover:bg-sky-100'
                            }`}
                          >
                            {active ? `✓ ${stepLabel}` : stepLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeProfile?.puzzleKind === 'eksperimen' && !feedback && (
                  <div className="mt-3 rounded-xl bg-teal-50 border border-teal-200 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-teal-950">
                      <span>Kalibrasi Skala Pengamatan</span>
                      <span className={dialGateReady ? 'text-emerald-700' : 'text-amber-800'}>
                        {dialGateReady ? `Terukur: Skala ${dialValue} ✓` : `Target: Skala ${activeProfile.experimentDialTarget}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Kurangi skala"
                        onClick={() => {
                          const next = Math.max(1, dialValue - 1);
                          setDialValue(next);
                          if (next === activeProfile.experimentDialTarget) sound.snap();
                          else sound.pick();
                        }}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-teal-300 font-extrabold text-teal-900"
                      >
                        -
                      </button>
                      <div className="flex-1 grid grid-cols-5 gap-1">
                        {[1, 2, 3, 4, 5].map(n => (
                          <div
                            key={n}
                            className={`h-3 rounded-full ${
                              n <= dialValue
                                ? dialGateReady
                                  ? 'bg-emerald-500'
                                  : 'bg-teal-500'
                                : 'bg-teal-200/70'
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        aria-label="Tambah skala"
                        onClick={() => {
                          const next = Math.min(5, dialValue + 1);
                          setDialValue(next);
                          if (next === activeProfile.experimentDialTarget) sound.snap();
                          else sound.pick();
                        }}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-teal-300 font-extrabold text-teal-900"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                {activeProfile?.puzzleKind === 'deduksi' && roomCollectedItem && !feedback && (
                  <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950">
                    <b>Catatan Inventori ({roomCollectedItem.name}):</b> {roomCollectedItem.clueNote}
                  </div>
                )}

                <p className="mt-3 text-base sm:text-lg font-bold text-[#080b14] leading-snug break-words">
                  {activeMission.prompt}
                </p>

                {hintLevel > 0 && !feedback && diffProfile.mysteryEscape.showHints && (() => {
                  const ph = getProgressiveHints(activeMission);
                  return (
                    <div className="mt-2.5 space-y-1.5">
                      {hintLevel >= 1 && (
                        <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-950">
                          <b>Konteks:</b> {ph.level1}
                        </div>
                      )}
                      {hintLevel >= 2 && (
                        <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-950">
                          <b>Konsep:</b> {ph.level2}
                        </div>
                      )}
                      {hintLevel >= 3 && (
                        <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-950">
                          <b>Panduan:</b> {ph.level3}
                        </div>
                      )}
                    </div>
                  );
                })()}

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
                      if (feedback.correct && isCorrect) style = 'bg-emerald-50 border-emerald-600 text-emerald-950';
                      else if (chosen && !feedback.correct) style = 'bg-amber-50 border-amber-600 text-amber-950';
                      else style = 'bg-zinc-50 border-[#e5e0da] text-zinc-600';
                    } else if (!canPickAnswer) {
                      style = 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed';
                    }
                    return (
                      <button
                        key={`${activeMission.id}-${idx}`}
                        type="button"
                        disabled={Boolean(feedback) || submitting || !canPickAnswer}
                        onClick={() => handleChoose(idx)}
                        className={`w-full min-h-[44px] text-left rounded-xl border px-3.5 py-2.5 text-sm sm:text-base font-medium flex items-center justify-between gap-2 ${style}`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-bold w-6 h-6 rounded-md bg-black/5 flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="break-words">{opt}</span>
                        </span>
                        {feedback && feedback.correct && isCorrect && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                            Benar
                          </span>
                        )}
                        {feedback && chosen && !feedback.correct && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 shrink-0">
                            <XCircle className="w-4 h-4" />
                            Belum tepat
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {feedback && (
              <div
                className={`mt-4 rounded-xl border p-3 text-sm text-[#080b14] ${
                  feedback.correct ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
                }`}
              >
                <p className="font-semibold">
                  {feedback.correct
                    ? `Kunci ditemukan! (+${feedback.pointsEarned} poin)`
                    : 'Kode belum tepat — mekanisme pintu masih terkunci!'}
                </p>
                {feedback.correct && feedback.explanation && <p className="mt-1 text-zinc-700">{feedback.explanation}</p>}
                {!feedback.correct && (
                  <p className="mt-1 text-xs text-amber-900">
                    Selesaikan pemulihan konsep untuk menemukan kembali logika kodenya.
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {!feedback ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setActiveMission(null);
                    setActiveProfile(null);
                  }}
                  className="gs-btn-secondary min-h-[44px] px-4 py-2 text-sm"
                >
                  Nanti saja
                </button>
              ) : allowRestart && !feedback.correct ? (
                <>
                  <button type="button" onClick={continueAfterMission} className="gs-btn-secondary min-h-[44px] px-4 py-2 text-sm">
                    Tutup
                  </button>
                  <button type="button" onClick={retryMissionLocal} className="gs-btn-primary min-h-[44px] px-5 py-2 text-sm">
                    {getMasteryState().practiceMode ? 'Coba lagi' : 'Mulai Pemulihan'}
                  </button>
                </>
              ) : (
                <button type="button" onClick={continueAfterMission} className="gs-btn-primary min-h-[44px] px-5 py-2 text-sm">
                  {feedback.correct ? 'Lanjutkan' : 'Mulai Pemulihan'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {paused && !activeMission && !recoveryMission && !finished && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Escape Room dijeda</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5 truncate">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-0.5">
                {mode === 'class' ? `Ruang ${roomCode || ''}` : 'Single Player'} · {playerName}
              </p>
            </div>
            <DualXpBadge compact />
            <button type="button" onClick={() => setPaused(false)} className="gs-btn-primary w-full min-h-[44px] py-2.5 text-sm inline-flex items-center justify-center gap-1.5">
              <Play className="w-4 h-4 fill-white" />
              <span>Lanjutkan</span>
            </button>
            <div className="gs-sand p-3.5 space-y-3 text-sm">
              <ControlModeSwitch flickHint="Geser kiri atau kanan untuk berjalan, jentik ke atas untuk memeriksa, ketuk objek untuk mendekat." buttonsHint="Tahan tombol panah untuk berjalan, ketuk objek bercahaya untuk memeriksa." />
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <Vibrate className="w-4 h-4" />
                  Getar Sentuh
                </span>
                <button
                  type="button"
                  onClick={() => updatePrefs({ haptic: !prefs.haptic })}
                  className="gs-btn-secondary min-h-[36px] px-3 py-1 text-xs"
                >
                  {prefs.haptic ? 'Aktif' : 'Mati'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  Efek Suara
                </span>
                <button type="button" onClick={onToggleMute} className="gs-btn-secondary min-h-[36px] px-3 py-1 text-xs">
                  {muted ? 'Mati' : 'Aktif'}
                </button>
              </div>
              {onAvatarChange && (
                <div className="space-y-1">
                  <label htmlFor="esc-avatar" className="block text-xs font-semibold text-zinc-700">Karakter</label>
                  <select
                    id="esc-avatar"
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
                <button type="button" onClick={handleRestart} className="gs-btn-secondary flex-1 min-h-[44px] py-2 text-sm inline-flex items-center justify-center gap-1.5">
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi</span>
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-danger flex-1 min-h-[44px] py-2 text-sm">
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {finished && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-5 sm:p-6 text-center shadow-2xl gs-feedback-success">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-1">
              {[1, 2, 3].map(n => (
                <Star key={n} className={`w-6 h-6 ${n <= ratingStars ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'}`} />
              ))}
            </div>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              {outOfLives ? 'Kesempatan habis' : 'Berhasil keluar dari ruangan!'}
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-[#080b14]">{game.title}</h3>
            <p className="mt-0.5 text-sm text-zinc-600">{playerName}</p>
            <div className="mt-5 grid grid-cols-3 gap-2 tabular-nums">
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Skor</span>
                <span className="block text-xl font-extrabold text-[#0369a1]">{score}</span>
                <span className="block text-[11px] text-zinc-500">dari {maxScore}</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Akurasi</span>
                <span className="block text-xl font-extrabold text-[#080b14]">{accuracy}%</span>
                <span className="block text-[11px] text-zinc-500">{correctCount}/{totalMissions} benar</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Waktu</span>
                <span className="block text-xl font-extrabold text-[#080b14]">{formatClock(elapsedSec)}</span>
                <span className="block text-[11px] text-zinc-500">{rooms.length} ruangan</span>
              </div>
            </div>
            <div className="mt-4">
              <DualXpBadge />
            </div>
            <div className="mt-5 flex flex-col sm:flex-row gap-2">
              {allowRestart && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary flex-1 min-h-[44px] py-2.5 text-sm">
                  Main lagi
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-primary flex-1 min-h-[44px] py-2.5 text-sm">
                Kembali ke daftar
              </button>
            </div>
          </div>
        </div>
      )}

      {showJournal && (
        <div
          className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Jurnal Berantai Antar Ruang"
        >
          <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-3 my-auto">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wide text-indigo-700 inline-flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5" />
                  Jurnal Berantai Antar Ruang
                </p>
                <h3 className="text-lg font-extrabold text-[#080b14]">
                  Peta Petunjuk ({chainLinkedCount}/{rooms.length} Segel)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowJournal(false)}
                aria-label="Tutup jurnal berantai"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white inline-flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {rooms.map((rm, idx) => {
                const item = inventory.find(it => it.roomIndex === rm.roomIndex);
                const scanned = Boolean(roomChainScanned[rm.roomIndex]);
                const secretDone = Boolean(collectedPropIds[`prop-secret-${rm.roomIndex}`]);
                const code = item?.chainCode || buildRoomChainCode(rm.roomIndex, rm.themeKind);
                const isUnlockedRoom = idx <= roomIdx;
                return (
                  <div
                    key={rm.roomIndex}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      idx === roomIdx
                        ? 'bg-sky-50 border-sky-300'
                        : item || scanned
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-zinc-50 border-[#e5e0da]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#080b14] truncate">
                        Ruang {idx + 1}: {rm.roomTitle}
                      </span>
                      <span className="font-mono text-[11px] font-black px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 shrink-0">
                        {code}
                      </span>
                    </div>
                    {item ? (
                      <p className="text-xs text-emerald-900">
                        <b>{item.name}:</b> {item.chainClue}
                      </p>
                    ) : isUnlockedRoom ? (
                      <p className="text-xs text-slate-700">
                        Ambil benda petunjuk di sisi kiri ruangan ini untuk membuka segel {code}.
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Akan terhubung setelah pintu Ruang {idx} berhasil dibuka.
                      </p>
                    )}
                    {rm.chainNextHint && (
                      <p className="text-[11px] font-medium text-indigo-800">
                        {secretDone ? 'Panel penghubung aktif · ' : ''}
                        {rm.chainNextHint}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {recoveryMission && (
        <RecoveryChallengePanel
          gameId={game.id}
          missedMission={recoveryMission}
          allMissions={game.config.missions}
          apiMode={Boolean(onSubmitAnswer)}
          contextLabel={`Mekanisme Terkunci · ${recoveryMission.title}`}
          onRecovered={() => {
            const m = recoveryMission;
            const missionNormX = objectPositions.find(o => o.mission.id === m.id)?.normX ?? 0.5;
            setRecoveryMission(null);
            const nextSolved = { ...solvedMap, [m.id]: allowRestart ? true : false };
            const earned = allowRestart ? Math.max(40, Math.round(m.points * diffProfile.mysteryEscape.retryMultiplier)) : 0;
            const nextScore = score + earned;
            const nextCorrect = correctCount + (allowRestart ? 1 : 0);
            const nextDone = Object.keys(nextSolved).length;
            const nextRoomDone = currentRoom
              ? currentRoom.missions.filter(x => (allowRestart ? Boolean(nextSolved[x.id]) : x.id in nextSolved)).length
              : 0;
            const unlockedNow = Boolean(currentRoom && nextRoomDone >= currentRoom.missions.length);
            setSolvedMap(nextSolved);
            setScore(nextScore);
            setCorrectCount(nextCorrect);
            spawnFxBurst(missionNormX, 'success', 'Mekanisme Pulih!');
            if (unlockedNow && !roomUnlocked) {
              sound.unlock();
              roomRevealTimeRef.current = performance.now();
              spawnFxBurst(doorNormX, 'unlock', 'Pintu Terbuka!');
              showStory(currentRoom?.unlockSurprise || 'Semua kunci ditemukan! Pintu keluar ruangan kini terbuka.');
            } else {
              showStory('Mekanisme terbuka! Lanjutkan pencarian petunjuk.');
            }
            onProgress?.({
              score: nextScore,
              stars: nextCorrect,
              starsTotal: totalMissions,
              missionsDone: nextDone,
              missionsTotal: totalMissions,
              missionsSolved: Object.values(nextSolved).filter(Boolean).length,
              correctCount: nextCorrect,
              wrongCount,
              elapsedSec,
              nearbyMissionId: null,
              status: 'playing',
            });
          }}
          onCancel={() => setRecoveryMission(null)}
        />
      )}

      {reviewCandidates.length > 0 && (
        <AdaptiveReviewModal
          gameId={game.id}
          candidates={reviewCandidates}
          apiMode={Boolean(onSubmitAnswer)}
          title="Pos Review Adaptif Antar Ruang"
          subtitle="Ulas kembali soal yang sempat keliru di ruangan ini sebelum melangkah ke gerbang berikutnya."
          onComplete={() => {
            setReviewCandidates([]);
            proceedPastRoom();
          }}
          onSkip={() => {
            setReviewCandidates([]);
            proceedPastRoom();
          }}
        />
      )}
    </div>
  );
}
