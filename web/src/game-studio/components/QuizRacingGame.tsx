import { aturanAktif, bolehMainUlang, kurangiGerak, naikRuntun, pembahasanTampil } from '../aturanGuru';
import { BantuSoal } from './BantuSoal';
import { RingkasanPemain } from './RingkasanPemain';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHideAssistant } from '../hideAssistant';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Flag,
  ChevronsUp,
  Flame,
  Gauge,
  Hand,
  Joystick,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { buzz, sound } from '../audio';
import { CTRL_SIZE, nextCtrlMode, useControlPrefs } from '../controls';
import { ControlModeSwitch } from './ControlModeSwitch';
import { FloatingJoystickSurface } from './FloatingJoystickSurface';
import { analogSteer } from '../racing/analogController';
import { handlingFor } from '../racing/vehicleHandling';
import { createVehicleState, resetVehicleState, speedSteerFactor, stepAnalog, stepAssist } from '../racing/vehiclePhysics';
import {
  createRaceStats,
  driftXpKey,
  formatRaceClock,
  medalFor,
  MEDAL_LABEL,
  medalXpFraction,
  recordDrift,
  recordNearMiss,
  resetRaceStats,
  timeTargets,
} from '../racing/challenges';
import {
  createDriftState,
  driftRisk,
  driftSlide,
  resetDriftState,
  stepDrift,
} from '../racing/driftController';
import {
  createFrameMeter,
  deviceRecommendation,
  GFX_LABEL,
  GFX_PROFILES,
  lowerLevel,
  pushFrame,
  readGfxPref,
  saveGfxPref,
  type GfxLevel,
  type GfxPref,
} from '../racing/graphicsQuality';
import { buildRoadTrack, createRoadSample, curveLateralForce, sampleRoad, slopeSpeedFactor, SURFACE_TUNE } from '../racing/roadTrack';
import {
  decisionInterval,
  isNearMiss,
  pickTargetLane,
  rivalStance,
  speedAdjust,
  wantsBoost,
  type RivalPersonality,
} from '../racing/rivalAI';
import { createRoadView, curveOffsetAt, flatDepth, normFromDepth, screenDepth, updateRoadView } from '../racing/roadProjection';
import { getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { DifficultySelector } from './DifficultySelector';
import { BIOMES, VEHICLE_OPTIONS } from '../templates';
import { drawRaceVehicle2D } from '../characterRenderer';
import { KARAKTER_BERSAMA, KARAKTER_URUT, karakterDariGaya } from '../karakterBersama';
import { getAvatarProfile } from '../avatarProfile';
import { maxScoreOfGame } from '../storage';
import {
  awardXpOnce,
  getMasteryState,
  recordQuestionAttempt,
  XP_RULES,
} from '../masteryEngine';
import { DualXpBadge } from './MasteryBadges';
import { RecoveryChallengePanel } from './RecoveryChallengePanel';
import type { AnswerFeedback, AvatarId, DifficultyLevel, EngineSnapshot, GameRecord, Mission, RaceVehicle } from '../types';

interface QuizRacingGameProps {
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
  onSubmitAnswer?: (missionId: string, answerIndex: number, ulang?: boolean) => Promise<AnswerFeedback>;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete: (snap: EngineSnapshot, maxScore: number) => void;
  onExit: () => void;
  holdPause?: boolean;
  exitLabel?: string;
}

interface Obstacle {
  lane: number;
  z: number;
  hit: boolean;
  near?: boolean;
  kind: 'cone' | 'barrier';
}

interface EnergyStar {
  lane: number;
  z: number;
  taken: boolean;
  kind?: 'coin' | 'data';
}

interface BoostPad {
  lane: number;
  z: number;
  used: boolean;
}

interface MovingGate {
  z: number;
  phase: number;
  speed: number;
  hit: boolean;
  gapLane: number;
}

interface BranchSplit {
  z: number;
  len: number;
  safeLane: number;
  bonusLane: number;
  labelSafe: string;
  labelBonus: string;
}

interface Puddle {
  lane: number;
  z: number;
  splashed: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape?: 'dot' | 'star' | 'spark';
  rot?: number;
  vRot?: number;
  drag?: number;
  gravityScale?: number;
  glow?: boolean;
}

interface FloatingTag {
  text: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

interface RivalCar {
  lane: number;
  targetLane: number;
  z: number;
  speedMult: number;
  phase: number;
  decisionAt: number;
  boosting: boolean;
  vehicle: RaceVehicle;
  avatarId: AvatarId;
  gender?: 'laki' | 'perempuan';
  style?: 'klasik' | 'petualang';
  kind: 'traffic' | 'chase';
  personality: RivalPersonality;
  overtaken?: boolean;
}

interface ProjectedPoint {
  y: number;
  scale: number;
  centerX: number;
  roadW: number;
  left: number;
  norm: number;
}

interface ZoneTheme {
  id: 'valley' | 'neon' | 'bridge' | 'storm' | 'final';
  name: string;
  subtitle: string;
  start: number;
  end: number;
  skyTop: string;
  skyBottom: string;
  sun: string;
  cloud: string;
  farHill: string;
  midHill: string;
  turfBase: string;
  turfEdge: string;
  roadTint: string;
  curbA: string;
  curbB: string;
  dashColor: string;
  accent: string;
}

interface ZoneBannerState {
  index: number;
  name: string;
  subtitle: string;
  accent: string;
}

interface DriveGateToast {
  ok: boolean;
  title: string;
  detail: string;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const CONFETTI_COLORS = ['#facc15', '#38bdf8', '#34d399', '#fb7185', '#a78bfa', '#f97316'];

const LANE_INPUT_COOLDOWN_MS = 70;
const FLICK_DEAD_ZONE_PX = 38;
const TURBO_FLICK_MIN_PX = 48;
const DIAGONAL_RATIO = 1.35;

const RACING_ZONES: ZoneTheme[] = [
  {
    id: 'valley',
    name: 'Green Valley',
    subtitle: 'Pemanasan · Koin & Turbo',
    start: 0,
    end: 0.2,
    skyTop: '#0284c7',
    skyBottom: '#bae6fd',
    sun: '#fef08a',
    cloud: 'rgba(255,255,255,0.78)',
    farHill: '#15803d',
    midHill: '#166534',
    turfBase: '#16a34a',
    turfEdge: '#14532d',
    roadTint: 'rgba(15,23,42,0.06)',
    curbA: '#ef4444',
    curbB: '#f8fafc',
    dashColor: 'rgba(255,255,255,0.86)',
    accent: '#22c55e',
  },
  {
    id: 'neon',
    name: 'Neon City',
    subtitle: 'Tantangan Trafik & Data',
    start: 0.2,
    end: 0.4,
    skyTop: '#0f172a',
    skyBottom: '#312e81',
    sun: '#f472b6',
    cloud: 'rgba(129,140,248,0.28)',
    farHill: '#1e1b4b',
    midHill: '#312e81',
    turfBase: '#1e293b',
    turfEdge: '#0f172a',
    roadTint: 'rgba(88,28,135,0.22)',
    curbA: '#ec4899',
    curbB: '#22d3ee',
    dashColor: 'rgba(34,211,238,0.82)',
    accent: '#38bdf8',
  },
  {
    id: 'bridge',
    name: 'Data Bridge',
    subtitle: 'Jalur Cabang & Gerbang Gerak',
    start: 0.4,
    end: 0.6,
    skyTop: '#0369a1',
    skyBottom: '#7dd3fc',
    sun: '#e0f2fe',
    cloud: 'rgba(224,242,254,0.68)',
    farHill: '#0c4a6e',
    midHill: '#075985',
    turfBase: '#0284c7',
    turfEdge: '#0c4a6e',
    roadTint: 'rgba(14,116,144,0.16)',
    curbA: '#38bdf8',
    curbB: '#e2e8f0',
    dashColor: 'rgba(186,230,253,0.9)',
    accent: '#06b6d4',
  },
  {
    id: 'storm',
    name: 'Storm Highway',
    subtitle: 'Hujan Deras & Genangan',
    start: 0.6,
    end: 0.8,
    skyTop: '#1e293b',
    skyBottom: '#475569',
    sun: '#cbd5e1',
    cloud: 'rgba(100,116,139,0.55)',
    farHill: '#334155',
    midHill: '#1e293b',
    turfBase: '#273449',
    turfEdge: '#0f172a',
    roadTint: 'rgba(15,23,42,0.34)',
    curbA: '#f59e0b',
    curbB: '#334155',
    dashColor: 'rgba(253,224,71,0.78)',
    accent: '#f59e0b',
  },
  {
    id: 'final',
    name: 'Final Circuit',
    subtitle: 'Kejar Rival menuju Finis',
    start: 0.8,
    end: 1.01,
    skyTop: '#7c2d12',
    skyBottom: '#fb923c',
    sun: '#fef08a',
    cloud: 'rgba(254,215,170,0.52)',
    farHill: '#451a03',
    midHill: '#7c2d12',
    turfBase: '#15803d',
    turfEdge: '#052e16',
    roadTint: 'rgba(251,146,60,0.12)',
    curbA: '#facc15',
    curbB: '#0f172a',
    dashColor: 'rgba(254,240,138,0.92)',
    accent: '#facc15',
  },
];

function getZoneAtProgress(prog: number): { index: number; zone: ZoneTheme } {
  const p = Math.max(0, Math.min(0.9999, prog));
  const idx = Math.min(RACING_ZONES.length - 1, Math.floor(p * RACING_ZONES.length));
  return { index: idx, zone: RACING_ZONES[idx] };
}

function getMovingGateGapLane(g: MovingGate, t: number): number {
  const wave = Math.sin(t * g.speed + g.phase);
  if (wave < -0.33) return 0;
  if (wave > 0.33) return 2;
  return 1;
}

function formatClock(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

function createAsphaltTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  tctx.fillStyle = '#2f3b4d';
  tctx.fillRect(0, 0, 128, 128);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * 128;
    const y = rand() * 128;
    const s = 1 + rand() * 2;
    tctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(15,23,42,0.18)';
    tctx.fillRect(x, y, s, s);
  }
  tctx.fillStyle = 'rgba(15,23,42,0.14)';
  tctx.fillRect(28, 0, 6, 128);
  tctx.fillRect(94, 0, 6, 128);
  return tile;
}

export function QuizRacingGame({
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
  onSubmitAnswer,
  onProgress,
  onComplete,
  onExit,
  holdPause = false,
  exitLabel = 'Kembali ke daftar',
}: QuizRacingGameProps) {
  useHideAssistant();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const missions = game.config.missions;
  const biome = BIOMES[game.theme] || BIOMES.hutan;
  const allowRestart = !onSubmitAnswer;
  const maxScore = maxScoreOfGame(game.config);
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);

  const [raceLengthMode, setRaceLengthMode] = useState<'short' | 'long'>('long');

  const segmentLength = useMemo(() => {
    const baseSeg = Math.round(Math.max(1280, diffProfile.quizRacing.cruiseSpeed * 5.8));
    if (raceLengthMode === 'short') return baseSeg;
    const targetTrack = Math.round(diffProfile.quizRacing.cruiseSpeed * 112);
    return Math.max(baseSeg, Math.round(targetTrack / Math.max(1, missions.length + 1)));
  }, [diffProfile.quizRacing.cruiseSpeed, raceLengthMode, missions.length]);

  const trackLength = useMemo(() => {
    const raw = segmentLength * (missions.length + 1);
    const minLen = raceLengthMode === 'long' ? Math.round(diffProfile.quizRacing.cruiseSpeed * 105) : 5400;
    return Math.max(minLen, raw);
  }, [segmentLength, missions.length, raceLengthMode, diffProfile.quizRacing.cruiseSpeed]);

  const visibleAhead = useMemo(
    () => Math.round(Math.min(1850, Math.max(1260, diffProfile.quizRacing.cruiseSpeed * 6.2))),
    [diffProfile.quizRacing.cruiseSpeed],
  );
  const roadTrack = useMemo(() => buildRoadTrack(trackLength, visibleAhead), [trackLength, visibleAhead]);
  const roadViewRef = useRef(createRoadView());
  const roadSampleRef = useRef(createRoadSample());
  const driftRef = useRef(createDriftState());
  const nearMissRef = useRef({ count: 0, at: -10 });
  const raceStatsRef = useRef(createRaceStats());
  const bossAnnouncedRef = useRef(false);
  const brakeRef = useRef(false);
  const [brakeOn, setBrakeOn] = useState(false);
  const camTiltRef = useRef(0);
  const bgScrollRef = useRef(0);
  const smokeTimerRef = useRef(0);
  const frameMeterRef = useRef(createFrameMeter());
  const [gfxPref, setGfxPref] = useState<GfxPref>(() => readGfxPref());
  const [autoGfxLevel, setAutoGfxLevel] = useState<GfxLevel>(() => deviceRecommendation());
  const gfxLevel: GfxLevel = gfxPref === 'auto' ? autoGfxLevel : gfxPref;
  const gfxLevelRef = useRef<GfxLevel>(gfxLevel);
  gfxLevelRef.current = gfxLevel;
  const gfxPrefRef = useRef<GfxPref>(gfxPref);
  gfxPrefRef.current = gfxPref;
  const checkpointZs = useMemo(() => {
    const step = trackLength / Math.max(1, missions.length + 1);
    return missions.map((_, i) => Math.round(step * (i + 1)));
  }, [missions.length, trackLength]);

  const driveGateMap = useMemo(() => {
    const map = new Map<string, { laneLabels: [string, string, string]; laneToOpt: [number, number, number] }>();
    if (onSubmitAnswer) return map;
    for (const m of missions) {
      if (m.options.length === 3) {
        map.set(m.id, { laneLabels: ['A', 'B', 'C'], laneToOpt: [0, 1, 2] });
      } else if (m.options.length === 2) {
        map.set(m.id, { laneLabels: ['A', '?', 'B'], laneToOpt: [0, -1, 1] });
      }
    }
    return map;
  }, [missions, onSubmitAnswer]);

  const reducedMotion = useMemo(
    kurangiGerak,
    [],
  );

  const [vehicle, setVehicle] = useState<RaceVehicle>(game.config.raceVehicle || 'mobil');
  const [phase, setPhase] = useState<'ready' | 'countdown' | 'racing' | 'quiz' | 'finished'>('ready');
  const [countdownNum, setCountdownNum] = useState(3);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    setPaused(holdPause);
  }, [holdPause]);
  const [score, setScore] = useState(initialProgress?.score || 0);
  const [correctCount, setCorrectCount] = useState(initialProgress?.correctCount || 0);
  const [wrongCount, setWrongCount] = useState(initialProgress?.wrongCount || 0);
  const [streak, setStreak] = useState(0);
  const [coinsCollected, setCoinsCollected] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(initialProgress?.answeredIds.length || 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [boostCharge, setBoostCharge] = useState(1);
  const [speedHud, setSpeedHud] = useState(0);
  const [currentZoneIdx, setCurrentZoneIdx] = useState(0);
  const [zoneBanner, setZoneBanner] = useState<ZoneBannerState | null>(null);
  const [driveToast, setDriveToast] = useState<DriveGateToast | null>(null);
  const [approachMission, setApproachMission] = useState<{ index: number; mission: Mission; isTwoChoice: boolean } | null>(null);
  const [nextCpInfo, setNextCpInfo] = useState<{ index: number; distMeters: number; approaching: boolean } | null>(null);

  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [recoveryMission, setRecoveryMission] = useState<Mission | null>(null);
  const [recoveryGateIdx, setRecoveryGateIdx] = useState<number>(-1);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const laneRef = useRef(1);
  const laneVisualRef = useRef(1);
  const laneVelRef = useRef(0);
  const laneCooldownUntilRef = useRef(0);
  const distRef = useRef(0);
  const speedRef = useRef(0);
  const gasRef = useRef(false);
  const [gasOn, setGasOn] = useState(false);
  const boostTimerRef = useRef(0);
  const slowTimerRef = useRef(0);
  const puddleSlipRef = useRef(0);
  const shakeRef = useRef(0);
  const boostChargeRef = useRef(1);
  const scoreRef = useRef(initialProgress?.score || 0);
  const correctRef = useRef(initialProgress?.correctCount || 0);
  const wrongRef = useRef(initialProgress?.wrongCount || 0);
  const answeredRef = useRef(initialProgress?.answeredIds.length || 0);
  const streakRef = useRef(0);
  const elapsedRef = useRef(0);
  const zoneIdxRef = useRef(0);
  const zoneBannerTimerRef = useRef<number | null>(null);
  const driveToastTimerRef = useRef<number | null>(null);
  const finishConfettiRef = useRef(false);
  const triggeredIdsRef = useRef<Set<string>>(new Set(initialProgress?.answeredIds || []));
  const gatePassedAtRef = useRef<Map<string, number>>(new Map());
  const gateOutcomeRef = useRef<Map<string, 'ok' | 'wrong'>>(new Map());
  const pendingGatePulseRef = useRef<string | null>(null);
  const recoveryMissionRef = useRef<Mission | null>(null);
  const recoveryTargetDistRef = useRef<number | null>(null);
  const gateWrongCountsRef = useRef<Map<string, number>>(new Map());
  const penalizedGatesRef = useRef<Set<string>>(new Set());
  recoveryMissionRef.current = recoveryMission;
  const obstaclesRef = useRef<Obstacle[]>([]);
  const starsRef = useRef<EnergyStar[]>([]);
  const boostPadsRef = useRef<BoostPad[]>([]);
  const movingGatesRef = useRef<MovingGate[]>([]);
  const branchSplitsRef = useRef<BranchSplit[]>([]);
  const puddlesRef = useRef<Puddle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const tagsRef = useRef<FloatingTag[]>([]);
  const rivalsRef = useRef<RivalCar[]>([]);
  const coinsRef = useRef(0);

  scoreRef.current = score;
  correctRef.current = correctCount;
  wrongRef.current = wrongCount;
  answeredRef.current = answeredCount;
  streakRef.current = streak;
  elapsedRef.current = elapsedSec;

  const [prefs, updatePrefs] = useControlPrefs();
  const [volume, setVolume] = useState(() => Math.round(sound.getVolume() * 100));
  const [swipeBadge, setSwipeBadge] = useState<'left' | 'right' | 'turbo' | null>(null);
  const analogXRef = useRef(0);
  const steerModeRef = useRef<'assist' | 'analog'>('assist');
  const vehicleRef = useRef(createVehicleState(1));
  const swipeRef = useRef<{ id: number; startX: number; startY: number; handled: boolean } | null>(null);
  const swipeBadgeTimerRef = useRef<number | null>(null);

  const vibrate = (ms: number | number[]) => buzz(ms);
  function flashSwipe(kind: 'left' | 'right' | 'turbo') {
    setSwipeBadge(kind);
    if (swipeBadgeTimerRef.current) window.clearTimeout(swipeBadgeTimerRef.current);
    swipeBadgeTimerRef.current = window.setTimeout(() => setSwipeBadge(null), 260);
  }
  function showZoneBanner(idx: number) {
    const z = RACING_ZONES[idx];
    if (!z) return;
    setZoneBanner({ index: idx, name: z.name, subtitle: z.subtitle, accent: z.accent });
    if (zoneBannerTimerRef.current) window.clearTimeout(zoneBannerTimerRef.current);
    zoneBannerTimerRef.current = window.setTimeout(() => setZoneBanner(null), 2600);
  }
  function showDriveToast(ok: boolean, title: string, detail: string) {
    setDriveToast({ ok, title, detail });
    if (driveToastTimerRef.current) window.clearTimeout(driveToastTimerRef.current);
    driveToastTimerRef.current = window.setTimeout(() => setDriveToast(null), 2200);
  }

  const completedRef = useRef(false);
  const stateRef = useRef({ phase, paused, vehicle, avatarId, diffProfile, biome });
  stateRef.current = { phase, paused, vehicle, avatarId, diffProfile, biome };

  useEffect(() => {
    if (phase !== 'ready') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const render = (ts: number) => {
      const t = (ts - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = 160 * dpr;
      const h = 112 * dpr;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.62, 42 * dpr, 30 * dpr, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(w / 2, h * 0.56 + Math.sin(t * 4) * 2.5 * dpr);
      ctx.scale(1.22 * dpr, 1.22 * dpr);
      drawRaceVehicle2D(ctx, {
        vehicle,
        avatarId,
        time: t,
        steer: Math.sin(t * 1.8) * 0.25,
        boosting: true,
        hitFlash: false,
        speedNorm: 1,
      });
      ctx.restore();
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [phase, vehicle, avatarId]);

  function spawnParticles(x: number, y: number, count: number, color: string, speedMax = 210, spreadY = 1) {
    if (reducedMotion) return;
    const pool = particlesRef.current;
    for (let i = 0; i < count; i++) {
      if (pool.length >= GFX_PROFILES[gfxLevelRef.current].particleCap) pool.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * speedMax;
      pool.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * spreadY,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.34,
        size: 3.5 + Math.random() * 5,
        color,
      });
    }
  }

  function spawnCheckpointBurst(cx: number, cy: number, scaleUnit: number, isFinish = false) {
    if (reducedMotion) return;
    const pool = particlesRef.current;
    const palette = isFinish
      ? ['#facc15', '#fde047', '#34d399', '#38bdf8', '#ffffff']
      : ['#34d399', '#6ee7b7', '#a7f3d0', '#facc15', '#ffffff'];

    for (let i = 0; i < 16; i++) {
      if (pool.length >= GFX_PROFILES[gfxLevelRef.current].particleCap) pool.shift();
      const t = i / 15;
      const ang = -Math.PI * (0.1 + 0.8 * t) + (Math.random() - 0.5) * 0.2;
      const spd = (150 + Math.random() * 195) * scaleUnit;
      pool.push({
        x: cx + (t - 0.5) * 140 * scaleUnit,
        y: cy + (Math.random() - 0.5) * 20 * scaleUnit,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35 * scaleUnit,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.42,
        size: (3.2 + Math.random() * 3.8) * scaleUnit,
        color: palette[i % palette.length],
        shape: 'spark',
        drag: 1.9,
        gravityScale: 0.65,
        glow: true,
      });
    }

    for (let i = 0; i < 10; i++) {
      if (pool.length >= GFX_PROFILES[gfxLevelRef.current].particleCap) pool.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = (65 + Math.random() * 155) * scaleUnit;
      pool.push({
        x: cx + (Math.random() - 0.5) * 90 * scaleUnit,
        y: cy - 10 * scaleUnit + (Math.random() - 0.5) * 40 * scaleUnit,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45 * scaleUnit,
        life: 0,
        maxLife: 0.68 + Math.random() * 0.45,
        size: (6 + Math.random() * 5.5) * scaleUnit,
        color: i % 3 === 0 ? '#ffffff' : palette[(i + 1) % palette.length],
        shape: 'star',
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 5.2,
        drag: 2.2,
        gravityScale: 0.25,
        glow: true,
      });
    }

    for (let i = 0; i < 8; i++) {
      if (pool.length >= GFX_PROFILES[gfxLevelRef.current].particleCap) pool.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = (40 + Math.random() * 115) * scaleUnit;
      pool.push({
        x: cx + (Math.random() - 0.5) * 110 * scaleUnit,
        y: cy + (Math.random() - 0.5) * 32 * scaleUnit,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.7 - 55 * scaleUnit,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        size: (4.5 + Math.random() * 4.5) * scaleUnit,
        color: palette[i % palette.length],
        shape: 'dot',
        drag: 1.5,
        gravityScale: -0.18,
        glow: true,
      });
    }
  }

  function spawnTag(text: string, x: number, y: number, color: string) {
    if (reducedMotion) return;
    tagsRef.current.push({ text, x, y, life: 0, maxLife: 0.85, color });
    if (tagsRef.current.length > 6) tagsRef.current.shift();
  }

  function seedTrack(step = diffProfile.quizRacing.obstacleStep) {
    const obs: Obstacle[] = [];
    const coins: EnergyStar[] = [];
    const pads: BoostPad[] = [];
    const mGates: MovingGate[] = [];
    const splits: BranchSplit[] = [];
    const puddles: Puddle[] = [];
    const safeGatePad = 260;

    let seed = 4207 + trackLength % 997;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const isNearGate = (z: number, pad = safeGatePad) =>
      checkpointZs.some(gz => Math.abs(gz - z) < pad) || Math.abs(trackLength - z) < pad + 60;

    const splitCandidates = [0.44, 0.54, 0.87];
    splitCandidates.forEach((p, idx) => {
      const z = Math.round(trackLength * p);
      if (isNearGate(z, 220)) return;
      const safeLane = idx % 2 === 0 ? 0 : 2;
      const bonusLane = safeLane === 0 ? 2 : 0;
      splits.push({
        z,
        len: 480,
        safeLane,
        bonusLane,
        labelSafe: 'AMAN',
        labelBonus: 'BONUS',
      });
      for (let k = 0; k < 3; k++) {
        coins.push({ lane: bonusLane, z: z + 95 + k * 115, taken: false, kind: 'data' });
      }
      pads.push({ lane: bonusLane, z: z + 420, used: false });
      obs.push({ lane: bonusLane, z: z + 215, hit: false, kind: 'cone' });
    });

    const gateCandidates = [0.49, 0.58, 0.84, 0.92];
    gateCandidates.forEach((p, idx) => {
      const z = Math.round(trackLength * p);
      if (isNearGate(z, 280)) return;
      if (splits.some(sp => z > sp.z - 120 && z < sp.z + sp.len + 120)) return;
      mGates.push({
        z,
        phase: idx * 1.45,
        speed: 1.05 + (idx >= 2 ? 0.25 : 0),
        hit: false,
        gapLane: 1,
      });
    });

    const padCandidates = [0.09, 0.17, 0.29, 0.37, 0.66, 0.76, 0.96];
    padCandidates.forEach((p, idx) => {
      const z = Math.round(trackLength * p);
      if (isNearGate(z, 190)) return;
      pads.push({ lane: (idx * 2 + 1) % 3, z, used: false });
    });

    let toggle = 0;
    const baseStep = Math.round(step * 1.42);
    for (let z = 440; z < trackLength - 340; z += baseStep) {
      if (isNearGate(z, safeGatePad)) continue;
      if (splits.some(sp => z >= sp.z - 90 && z <= sp.z + sp.len + 90)) continue;
      if (mGates.some(mg => Math.abs(mg.z - z) < 210)) continue;

      const prog = z / Math.max(1, trackLength);
      const { index: zoneIdx } = getZoneAtProgress(prog);

      if (zoneIdx === 0) {
        if (toggle % 2 === 0) {
          const obsLane = toggle % 4 === 0 ? 0 : 2;
          obs.push({ lane: obsLane, z, hit: false, kind: 'cone' });
          const coinLane = 1;
          coins.push({ lane: coinLane, z: z + 70, taken: false, kind: 'coin' });
          coins.push({ lane: coinLane, z: z + 170, taken: false, kind: 'coin' });
        } else {
          const arcStart = toggle % 3;
          for (let c = 0; c < 3; c++) {
            coins.push({ lane: Math.min(2, Math.max(0, arcStart === 0 ? c : 2 - c)), z: z + c * 95, taken: false, kind: 'coin' });
          }
        }
      } else if (zoneIdx === 1) {
        const obsLane = Math.floor(rand() * 3);
        obs.push({ lane: obsLane, z, hit: false, kind: toggle % 2 === 0 ? 'barrier' : 'cone' });
        const dataLane = (obsLane + 1) % 3;
        coins.push({ lane: dataLane, z: z + 40, taken: false, kind: 'data' });
        coins.push({ lane: (dataLane + (toggle % 2)) % 3, z: z + 145, taken: false, kind: 'data' });
      } else if (zoneIdx === 2) {
        const obsLane = toggle % 3;
        obs.push({ lane: obsLane, z, hit: false, kind: 'barrier' });
        coins.push({ lane: (obsLane + 2) % 3, z: z + 60, taken: false, kind: 'data' });
      } else if (zoneIdx === 3) {
        const pudLane = Math.floor(rand() * 3);
        puddles.push({ lane: pudLane, z, splashed: false });
        const obsLane = (pudLane + 1) % 3;
        obs.push({ lane: obsLane, z: z + 55, hit: false, kind: toggle % 3 === 0 ? 'barrier' : 'cone' });
        const coinLane = (pudLane + 2) % 3;
        coins.push({ lane: coinLane, z: z + 30, taken: false, kind: 'coin' });
        coins.push({ lane: coinLane, z: z + 130, taken: false, kind: 'data' });
      } else {
        const obsLane = Math.floor(rand() * 3);
        obs.push({ lane: obsLane, z, hit: false, kind: 'barrier' });
        const freeLane = (obsLane + 1 + (toggle % 2)) % 3;
        coins.push({ lane: freeLane, z: z + 45, taken: false, kind: 'coin' });
        if (toggle % 3 === 0) {
          pads.push({ lane: freeLane, z: z + 145, used: false });
        }
      }
      toggle += 1;
    }

    obstaclesRef.current = obs;
    starsRef.current = coins;
    boostPadsRef.current = pads;
    movingGatesRef.current = mGates;
    branchSplitsRef.current = splits;
    puddlesRef.current = puddles;
    particlesRef.current = [];
    tagsRef.current = [];
    gatePassedAtRef.current.clear();
    gateOutcomeRef.current.clear();
    pendingGatePulseRef.current = null;
    finishConfettiRef.current = false;

    const rivalPool: RaceVehicle[] = (['mobil', 'motor', 'roket', 'sepeda'] as RaceVehicle[]).filter(v => v !== vehicle);
    const rivalKarakter = KARAKTER_URUT.filter(k => k !== getAvatarProfile().karakter);
    rivalsRef.current = [
      {
        lane: 0,
        targetLane: 0,
        z: 260,
        speedMult: 0.94,
        phase: 0.4,
        decisionAt: 2.4,
        boosting: false,
        vehicle: rivalPool[0] || 'motor',
        avatarId: 'cendekia',
        gender: KARAKTER_BERSAMA[rivalKarakter[0]].gender,
        style: KARAKTER_BERSAMA[rivalKarakter[0]].style,
        kind: 'traffic',
        personality: 'aggressive',
      },
      {
        lane: 2,
        targetLane: 2,
        z: 140,
        speedMult: 0.87,
        phase: 2.1,
        decisionAt: 3.3,
        boosting: false,
        vehicle: rivalPool[1] || 'sepeda',
        avatarId: 'ilmuwan',
        gender: KARAKTER_BERSAMA[rivalKarakter[1]].gender,
        style: KARAKTER_BERSAMA[rivalKarakter[1]].style,
        kind: 'traffic',
        personality: 'defensive',
      },
      {
        lane: 1,
        targetLane: 1,
        z: Math.round(trackLength * 0.805),
        speedMult: 1.03,
        phase: 0.9,
        decisionAt: 1.5,
        boosting: true,
        vehicle: rivalPool[2] || 'roket',
        avatarId: 'teknisi',
        gender: KARAKTER_BERSAMA[rivalKarakter[2]].gender,
        style: KARAKTER_BERSAMA[rivalKarakter[2]].style,
        kind: 'chase',
        personality: 'adaptive',
        overtaken: false,
      },
    ];
  }

  useEffect(() => {
    seedTrack(diffProfile.quizRacing.obstacleStep);
  }, [game.id, diffProfile.quizRacing.obstacleStep, vehicle, trackLength]);

  useEffect(() => {
    window.dispatchEvent(new Event('resize'));
  }, [gfxLevel]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    return () => {
      if (swipeBadgeTimerRef.current) window.clearTimeout(swipeBadgeTimerRef.current);
      if (zoneBannerTimerRef.current) window.clearTimeout(zoneBannerTimerRef.current);
      if (driveToastTimerRef.current) window.clearTimeout(driveToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && phase === 'racing') setPaused(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'countdown') return;
    if (reducedMotion) {
      sound.countdown(true);
      setPhase('racing');
      return;
    }
    setCountdownNum(3);
    sound.countdown(false);
    const t1 = window.setTimeout(() => {
      setCountdownNum(2);
      sound.countdown(false);
    }, 520);
    const t2 = window.setTimeout(() => {
      setCountdownNum(1);
      sound.countdown(false);
    }, 1040);
    const t3 = window.setTimeout(() => {
      setCountdownNum(0);
      sound.countdown(true);
    }, 1560);
    const t4 = window.setTimeout(() => {
      setPhase('racing');
    }, 1920);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [phase, reducedMotion]);

  useEffect(() => {
    if (phase !== 'racing' || paused) return;
    const id = window.setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase, paused]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === 'quiz') {
        if (feedback && (e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          continueRace();
          return;
        }
        if (!feedback && activeMission) {
          const digitMap: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
          if (e.code in digitMap && digitMap[e.code] < activeMission.options.length) {
            e.preventDefault();
            handleChoose(digitMap[e.code]);
          }
        }
        return;
      }
      if (phase !== 'racing') return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPaused(p => !p);
        return;
      }
      if (paused) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') shiftLane(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') shiftLane(1);
      else if (e.code === 'Space') {
        e.preventDefault();
        activateTurbo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, paused, feedback, activeMission]);

  useEffect(() => {
    if (phase !== 'racing' || paused) {
      gasRef.current = false;
      brakeRef.current = false;
      analogXRef.current = 0;
      resetDriftState(driftRef.current);
      setGasOn(false);
      setBrakeOn(false);
      sound.engineStop();
    }
  }, [phase, paused]);

  useEffect(() => {
    const release = () => {
      analogXRef.current = 0;
    };
    const onVisibility = () => {
      if (document.hidden) release();
    };
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const setGas = (on: boolean) => {
      if (gasRef.current === on) return;
      gasRef.current = on;
      setGasOn(on);
    };
    const setBrake = (on: boolean) => {
      if (brakeRef.current === on) return;
      brakeRef.current = on;
      setBrakeOn(on);
    };
    const isGas = (e: KeyboardEvent) => e.code === 'ArrowUp' || e.code === 'KeyW';
    const isBrake = (e: KeyboardEvent) => e.code === 'ArrowDown' || e.code === 'KeyS';
    const down = (e: KeyboardEvent) => {
      if (phase !== 'racing' || paused) return;
      if (isGas(e)) {
        e.preventDefault();
        setGas(true);
      } else if (isBrake(e)) {
        e.preventDefault();
        setBrake(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (isGas(e)) setGas(false);
      if (isBrake(e)) setBrake(false);
    };
    const off = () => {
      setGas(false);
      setBrake(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', off);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', off);
      sound.engineStop(true);
    };
  }, [phase, paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const asphaltTile = createAsphaltTile();
    const asphaltPattern = asphaltTile ? ctx.createPattern(asphaltTile, 'repeat') : null;

    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    let animTime = 0;
    let exhaustTimer = 0;
    let prevLaneVisual = laneVisualRef.current;
    let wallCooldown = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, GFX_PROFILES[gfxLevelRef.current].dprCap);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
      last = ts;
      animTime += dt;
      const st = stateRef.current;
      if (st.phase === 'racing' && !st.paused && !document.hidden && gfxPrefRef.current === 'auto') {
        const verdict = pushFrame(frameMeterRef.current, dt);
        if (verdict === 'slow' && gfxLevelRef.current !== 'low') {
          const lowered = lowerLevel(gfxLevelRef.current);
          gfxLevelRef.current = lowered;
          setAutoGfxLevel(lowered);
        }
      }
      const gfx = GFX_PROFILES[gfxLevelRef.current];

      const dpr = Math.min(window.devicePixelRatio || 1, GFX_PROFILES[gfxLevelRef.current].dprCap);
      const w = canvas.width || 1280;
      const h = canvas.height || 720;
      const horizonY = Math.round(Math.min(116 * dpr, h * 0.175));
      const playerY = h * 0.74;
      const roadSpanY = Math.max(120 * dpr, playerY - horizonY);
      const roadBaseW = Math.min(w * 0.88, Math.max(310 * dpr, h * 0.96));
      const vehScaleBase = Math.max(0.95 * dpr, Math.min(1.58 * dpr, ((roadBaseW / 3) * 0.6) / 48));
      const curveAmp = reducedMotion ? 0 : w * 0.17;
      const hillScale = reducedMotion ? 0 : 1;
      const roadView = roadViewRef.current;
      const refreshRoadView = () => updateRoadView(roadView, roadTrack, distRef.current, visibleAhead);
      refreshRoadView();

      const projectZ = (worldZ: number): ProjectedPoint => {
        const relZ = worldZ - distRef.current;
        const norm = relZ / Math.max(1, visibleAhead);
        const y = playerY - screenDepth(roadView, norm, hillScale) * roadSpanY;
        const yFlat = playerY - flatDepth(norm) * roadSpanY;
        const tY = Math.max(0.28, Math.min(1.32, (yFlat - horizonY) / roadSpanY));
        const scale = 0.4 + 0.6 * tY;
        const roadW = roadBaseW * scale;
        const centerX = w * 0.5 + curveOffsetAt(roadView, Math.max(0, norm)) * 2 * curveAmp;
        return {
          y,
          scale,
          centerX,
          roadW,
          left: centerX - roadW * 0.5,
          norm,
        };
      };

      const projectFromY = (yPos: number): ProjectedPoint => {
        const norm = normFromDepth(roadView, (playerY - yPos) / roadSpanY, hillScale);
        const yFlat = playerY - flatDepth(norm) * roadSpanY;
        const tY = Math.max(0.28, Math.min(1.32, (yFlat - horizonY) / roadSpanY));
        const scale = 0.4 + 0.6 * tY;
        const roadW = roadBaseW * scale;
        const centerX = w * 0.5 + curveOffsetAt(roadView, Math.max(0, norm)) * 2 * curveAmp;
        return { y: yPos, scale, centerX, roadW, left: centerX - roadW * 0.5, norm };
      };

      const pProjDrift = () => projectZ(distRef.current);

      const getZoneNow = (worldZ: number) => getZoneAtProgress(worldZ / Math.max(1, trackLength));
      const curZoneInfo = getZoneNow(distRef.current + visibleAhead * 0.12);
      const curZone = curZoneInfo.zone;

      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - dt * 3.8);
      if (puddleSlipRef.current > 0) puddleSlipRef.current = Math.max(0, puddleSlipRef.current - dt * 2.4);

      if (st.phase === 'racing' && !st.paused) {
        const raceTune = st.diffProfile.quizRacing;
        const hv = handlingFor(st.vehicle);
        sound.engineUpdate(st.vehicle, speedRef.current / Math.max(1, raceTune.cruiseSpeed), gasRef.current, boostTimerRef.current > 0);
        if (recoveryTargetDistRef.current !== null) {
          const targetZ = recoveryTargetDistRef.current;
          const diffZ = targetZ - distRef.current;
          if (Math.abs(diffZ) < 6) {
            distRef.current = targetZ;
            recoveryTargetDistRef.current = null;
            speedRef.current = 0;
          } else {
            distRef.current += diffZ * (1 - Math.exp(-5.0 * dt));
            speedRef.current = Math.max(0, speedRef.current * Math.exp(-4.5 * dt));
          }
        } else if (!recoveryMissionRef.current) {
          if (boostTimerRef.current > 0) boostTimerRef.current = Math.max(0, boostTimerRef.current - dt);
          if (slowTimerRef.current > 0) slowTimerRef.current = Math.max(0, slowTimerRef.current - dt);

          const roadHere = sampleRoad(roadTrack, distRef.current, roadSampleRef.current);
          const surfaceTune = SURFACE_TUNE[roadHere.surface];
          const roadSpeedMult = slopeSpeedFactor(roadHere.slope) * surfaceTune.speed;
          const zonePaceMult =
            curZoneInfo.index === 0 ? 0.96 : curZoneInfo.index === 3 ? 1.07 : curZoneInfo.index === 4 ? 1.1 : 1.0;
          const gasHeld = gasRef.current && !brakeRef.current;
          const brakeHeld = brakeRef.current;
          const nitro = boostTimerRef.current > 0;
          const targetSpeed = !gasHeld
            ? 0
            : nitro
              ? raceTune.boostSpeed * (curZoneInfo.index === 4 ? 1.05 : 1)
              : slowTimerRef.current > 0
                ? raceTune.slowSpeed
                : raceTune.cruiseSpeed * zonePaceMult * hv.paceMult * roadSpeedMult;
          const cur = speedRef.current;
          const accelRate = nitro && gasHeld ? 3.4 : brakeHeld ? 6.5 : targetSpeed > cur ? (2.15 + (1 - Math.min(1, cur / Math.max(1, raceTune.cruiseSpeed))) * 0.9) * hv.accelMult : gasHeld ? 5.2 : 1.25;
          speedRef.current += (targetSpeed - cur) * (1 - Math.exp(-accelRate * dt));
          if (!gasHeld && speedRef.current < 5) speedRef.current = 0;
          if (!bossAnnouncedRef.current && distRef.current >= trackLength * 0.72) {
            bossAnnouncedRef.current = true;
            showDriveToast(true, 'Boss Race!', 'Salip BOSS sebelum garis finis');
          }
          distRef.current += speedRef.current * dt;
        } else {
          speedRef.current = Math.max(0, speedRef.current * Math.exp(-6.0 * dt));
        }

        {
          const phys = vehicleRef.current;
          phys.x = laneVisualRef.current;
          phys.v = laneVelRef.current;
          const roadGrip = SURFACE_TUNE[roadSampleRef.current.surface].grip;
          const drive = {
            handling: hv,
            surfaceGrip: (1 - 0.55 * puddleSlipRef.current) * roadGrip,
            speedFactor: speedSteerFactor(speedRef.current, raceTune.cruiseSpeed, hv),
            lateralForce:
              steerModeRef.current === 'analog' && !reducedMotion
                ? curveLateralForce(roadSampleRef.current.curve, speedRef.current / Math.max(1, raceTune.cruiseSpeed))
                : 0,
            slide: driftSlide(driftRef.current),
          };
          if (steerModeRef.current === 'analog') {
            stepAnalog(phys, analogXRef.current, drive, dt);
            laneRef.current = Math.max(0, Math.min(2, Math.round(phys.x)));
            const driftEvent = stepDrift(
              driftRef.current,
              {
                steer: phys.steer,
                lateralVelocity: phys.v,
                maxLateral: hv.maxLateralSpeed,
                speedRatio: speedRef.current / Math.max(1, raceTune.cruiseSpeed),
                wall: phys.wall !== 0,
              },
              dt,
            );
            if (driftEvent?.type === 'release') {
              recordDrift(raceStatsRef.current, driftEvent.perfect);
              if (driftEvent.perfect) awardXpOnce(driftXpKey(game.id, 0), 'skill', XP_RULES.tantanganBonus);
              boostChargeRef.current = Math.min(3, +(boostChargeRef.current + driftEvent.charge * 0.6).toFixed(2));
              sound.boost();
              spawnTag(
                driftEvent.perfect ? 'DRIFT SEMPURNA!' : 'DRIFT +TURBO',
                pProjDrift().centerX,
                playerY - 72 * vehScaleBase,
                driftEvent.perfect ? '#fde047' : '#7dd3fc',
              );
            } else if (driftEvent?.type === 'spin') {
              speedRef.current *= 0.74;
              slowTimerRef.current = Math.max(slowTimerRef.current, 0.9);
              shakeRef.current = Math.max(shakeRef.current, 0.5);
              phys.v -= driftEvent.dir * 1.6;
              sound.oops();
              spawnTag('KEHILANGAN KENDALI', pProjDrift().centerX, playerY - 72 * vehScaleBase, '#fca5a5');
            }
          } else {
            if (driftRef.current.active || driftRef.current.angle !== 0) resetDriftState(driftRef.current);
            stepAssist(phys, laneRef.current, drive, dt);
          }
          laneVisualRef.current = phys.x;
          laneVelRef.current = phys.v;
          wallCooldown = Math.max(0, wallCooldown - dt);
          if (phys.wall !== 0 && speedRef.current > 0) {
            speedRef.current *= Math.exp(-1.8 * dt);
            if (phys.wallImpact > 1.2 && wallCooldown <= 0) {
              wallCooldown = 0.5;
              shakeRef.current = Math.max(shakeRef.current, 0.3);
            }
          }
        }

        const newZoneIdx = getZoneNow(distRef.current).index;
        if (newZoneIdx !== zoneIdxRef.current) {
          zoneIdxRef.current = newZoneIdx;
          setCurrentZoneIdx(newZoneIdx);
          showZoneBanner(newZoneIdx);
          sound.pick();
        }

        for (let ri = 0; ri < rivalsRef.current.length; ri++) {
          const r = rivalsRef.current[ri];
          const isChase = r.kind === 'chase';
          if (isChase && distRef.current < trackLength * 0.72) {
            r.z = Math.round(trackLength * 0.805);
            continue;
          }
          const gapToPlayer = r.z - distRef.current;
          const stance = rivalStance(r.personality, gapToPlayer);
          if (animTime >= r.decisionAt) {
            r.decisionAt = animTime + decisionInterval(r.personality, isChase, Math.random);
            r.targetLane = pickTargetLane(
              r.personality,
              { z: r.z, lane: r.lane, targetLane: r.targetLane, chase: isChase },
              { z: distRef.current, lane: laneVisualRef.current },
              rivalsRef.current.filter((_, oi) => oi !== ri).map(o => ({ z: o.z, targetLane: o.targetLane })),
              Math.random,
            );
          }
          r.lane += (r.targetLane - r.lane) * (1 - Math.exp(-(isChase ? 4.8 : 3.9) * dt));
          const surgeWave = Math.sin(animTime * (isChase ? 1.3 : 0.92) + r.phase);
          r.boosting = wantsBoost(r.personality, stance, gapToPlayer, surgeWave);
          const densityBonus = curZoneInfo.index === 1 ? 0.04 : curZoneInfo.index === 4 ? 0.03 : 0;
          const rivalSpeed =
            raceTune.cruiseSpeed *
            (r.speedMult + densityBonus + surgeWave * 0.05 + (r.boosting ? 0.09 : 0) + speedAdjust(r.personality, stance, gapToPlayer));
          r.z += rivalSpeed * dt;
          if (!isChase && r.z < distRef.current - 340) {
            r.z = distRef.current + visibleAhead * 0.88 + ri * 160;
          }
          if (isChase && !r.overtaken && distRef.current > r.z + 60 && distRef.current > trackLength * 0.8) {
            r.overtaken = true;
            raceStatsRef.current.bossBeaten = true;
            awardXpOnce(`s:race-boss:${game.id}`, 'skill', XP_RULES.tantanganBonus);
            const bonus = 50;
            scoreRef.current += bonus;
            setScore(scoreRef.current);
            boostChargeRef.current = Math.min(3, +(boostChargeRef.current + 0.5).toFixed(2));
            sound.boost();
            const rp = projectZ(distRef.current);
            spawnCheckpointBurst(rp.centerX, playerY - 40 * vehScaleBase, dpr * 0.8, false);
            spawnTag('SALIP BOSS +50', rp.centerX, playerY - 76 * vehScaleBase, '#fde047');
            showDriveToast(true, 'Boss Tersalip!', '+50 poin & +50% Turbo');
          }
          if (r.z > trackLength - 85) r.z = trackLength - 85;
        }

        const pProj = projectZ(distRef.current);
        const vxNow = pProj.left + (pProj.roadW / 3) * (laneVisualRef.current + 0.5);
        if (pendingGatePulseRef.current) {
          const pulseId = pendingGatePulseRef.current;
          pendingGatePulseRef.current = null;
          gatePassedAtRef.current.set(pulseId, animTime);
          gateOutcomeRef.current.set(pulseId, 'ok');
          spawnCheckpointBurst(pProj.centerX, playerY - 40 * vehScaleBase, dpr, false);
        }
        if (boostTimerRef.current > 0) {
          exhaustTimer -= dt;
          if (exhaustTimer <= 0) {
            exhaustTimer = 0.045;
            spawnParticles(vxNow, playerY + 38 * vehScaleBase, 2, '#fde047', 85 * dpr, 1.5);
          }
        }

        for (const pad of boostPadsRef.current) {
          if (pad.used) continue;
          const rel = pad.z - distRef.current;
          if (Math.abs(rel) < 42 && Math.abs(laneVisualRef.current - pad.lane) < 0.5) {
            pad.used = true;
            boostTimerRef.current = Math.max(boostTimerRef.current, 1.15);
            boostChargeRef.current = Math.min(3, +(boostChargeRef.current + 0.2).toFixed(2));
            shakeRef.current = 0.4;
            sound.boost();
            vibrate(14);
            const bx = pProj.left + (pProj.roadW / 3) * (pad.lane + 0.5);
            spawnParticles(bx, playerY + 8 * dpr, 10, '#38bdf8', 190 * dpr);
            spawnTag('TURBO PAD!', bx, playerY - 52 * vehScaleBase, '#7dd3fc');
          }
        }

        for (const pud of puddlesRef.current) {
          if (pud.splashed) continue;
          const rel = pud.z - distRef.current;
          if (Math.abs(rel) < 44 && Math.abs(laneVisualRef.current - pud.lane) < 0.52) {
            pud.splashed = true;
            puddleSlipRef.current = 1;
            laneVelRef.current += (Math.random() < 0.5 ? -1 : 1) * 0.9;
            const px = pProj.left + (pProj.roadW / 3) * (pud.lane + 0.5);
            spawnParticles(px, playerY + 14 * dpr, 8, '#bae6fd', 140 * dpr, 0.7);
            spawnTag('LICIN', px, playerY - 40 * vehScaleBase, '#bae6fd');
          }
        }

        for (const mg of movingGatesRef.current) {
          mg.gapLane = getMovingGateGapLane(mg, animTime);
          if (mg.hit) continue;
          const rel = mg.z - distRef.current;
          if (Math.abs(rel) < 34 && Math.abs(laneVisualRef.current - mg.gapLane) > 0.46) {
            mg.hit = true;
            slowTimerRef.current = Math.max(slowTimerRef.current, raceTune.slowDuration * 0.9);
            shakeRef.current = 1;
            sound.wrong();
            sound.scream(0.95);
            vibrate([32, 24, 32]);
            spawnParticles(vxNow, playerY - 6 * dpr, 12, '#f59e0b', 195 * dpr);
            spawnTag('TERTAHAN', vxNow, playerY - 52 * vehScaleBase, '#fde047');
          }
        }

        for (const ob of obstaclesRef.current) {
          if (ob.hit) continue;
          const rel = ob.z - distRef.current;
          if (Math.abs(rel) < 34 && Math.abs(laneVisualRef.current - ob.lane) < 0.44) {
            ob.hit = true;
            slowTimerRef.current = raceTune.slowDuration;
            shakeRef.current = 1;
            sound.wrong();
            vibrate([32, 24, 32]);
            spawnParticles(pProj.left + (pProj.roadW / 3) * (ob.lane + 0.5), playerY, 10, '#fb923c', 180 * dpr);
            spawnTag('MELAMBAT', vxNow, playerY - 46 * vehScaleBase, '#fca5a5');
          } else if (!ob.near && rel < 0 && rel > -70) {
            ob.near = true;
            if (isNearMiss(laneVisualRef.current - ob.lane)) {
              const nm = nearMissRef.current;
              const nowSec = performance.now() / 1000;
              nm.count = nowSec - nm.at < 2.5 ? nm.count + 1 : 1;
              nm.at = nowSec;
              recordNearMiss(raceStatsRef.current, nm.count);
              boostChargeRef.current = Math.min(3, +(boostChargeRef.current + 0.12 + Math.min(2, nm.count - 1) * 0.04).toFixed(2));
              sound.snap();
              spawnParticles(vxNow, playerY - 8 * dpr, 6, '#67e8f9', 140 * dpr);
              spawnTag(nm.count > 1 ? `NEAR MISS x${nm.count}` : 'NEAR MISS', vxNow, playerY - 58 * vehScaleBase, '#67e8f9');
            }
          }
        }

        for (const star of starsRef.current) {
          if (star.taken) continue;
          const rel = star.z - distRef.current;
          if (Math.abs(rel) < 42 && Math.abs(laneVisualRef.current - star.lane) < 0.52) {
            star.taken = true;
            coinsRef.current += 1;
            boostChargeRef.current = Math.min(3, +(boostChargeRef.current + (star.kind === 'data' ? 0.3 : 0.25)).toFixed(2));
            sound.collect();
            vibrate(9);
            const sx = pProj.left + (pProj.roadW / 3) * (star.lane + 0.5);
            const isData = star.kind === 'data';
            if (isData) raceStatsRef.current.bonusRoute++;
            spawnParticles(sx, playerY - 10 * dpr, 10, isData ? '#38bdf8' : '#facc15', 160 * dpr);
            spawnTag(isData ? '+DATA TURBO' : '+25% TURBO', sx, playerY - 48 * vehScaleBase, isData ? '#7dd3fc' : '#fde047');
          }
        }

        for (let i = 0; i < missions.length; i++) {
          const m = missions[i];
          if (triggeredIdsRef.current.has(m.id)) continue;
          if (distRef.current >= checkpointZs[i]) {
            triggeredIdsRef.current.add(m.id);
            gatePassedAtRef.current.set(m.id, animTime);
            const dg = driveGateMap.get(m.id);
            if (dg) {
              const laneChoice = Math.max(0, Math.min(2, Math.round(laneRef.current)));
              const optIdx = dg.laneToOpt[laneChoice];
              if (optIdx >= 0) {
                const expected = typeof m.correctIndex === 'number' ? m.correctIndex : 0;
                const ok = optIdx === expected;
                const nextScore = scoreRef.current + (ok ? m.points : 0);
                const nextCorrect = correctRef.current + (ok ? 1 : 0);
                const nextWrong = wrongRef.current + (ok ? 0 : 1);
                const nextDone = answeredRef.current + 1;
                scoreRef.current = nextScore;
                correctRef.current = nextCorrect;
                wrongRef.current = nextWrong;
                answeredRef.current = nextDone;
                setScore(nextScore);
                setCorrectCount(nextCorrect);
                setWrongCount(nextWrong);
                setAnsweredCount(nextDone);
                gateOutcomeRef.current.set(m.id, ok ? 'ok' : 'wrong');
                if (ok) {
                  const nextStreak = naikRuntun(streakRef.current);
                  streakRef.current = nextStreak;
                  setStreak(nextStreak);
                  boostTimerRef.current = 1.95;
                  boostChargeRef.current = Math.min(3, +(boostChargeRef.current + 0.75).toFixed(2));
                  shakeRef.current = 0.55;
                  sound.checkpoint();
                  sound.boost();
                  if (nextStreak >= 2) sound.combo(nextStreak);
                  if (nextStreak === 3 || (nextStreak > 0 && nextStreak % 5 === 0)) sound.cheer();
                  const xp = recordQuestionAttempt({
                    gameId: game.id,
                    questionId: m.id,
                    category: m.category || m.title,
                    correct: true,
                  });
                  spawnCheckpointBurst(pProj.centerX, playerY - 44 * vehScaleBase, dpr, false);
                  spawnTag(`BENAR +${m.points}`, pProj.centerX, playerY - 72 * vehScaleBase, '#a7f3d0');
                  showDriveToast(true, `Gerbang ${i + 1} Benar!`, xp.knowledgeDelta > 0 ? `+${m.points} poin · +${xp.knowledgeDelta} XP Pengetahuan` : `+${m.points} poin`);
                } else {
                  streakRef.current = 0;
                  setStreak(0);
                  slowTimerRef.current = 1.35;
                  boostChargeRef.current = Math.max(0, +(boostChargeRef.current - 0.25).toFixed(2));
                  sound.wrong();
                  sound.oops();
                  vibrate([26, 22, 26]);
                  recordQuestionAttempt({
                    gameId: game.id,
                    questionId: m.id,
                    category: m.category || m.title,
                    correct: false,
                    remedial: m,
                    pilihan: optIdx,
                  });
                  const prevWrong = gateWrongCountsRef.current.get(m.id) || 0;
                  gateWrongCountsRef.current.set(m.id, prevWrong + 1);
                  spawnParticles(pProj.centerX, playerY - 24 * vehScaleBase, 10, '#fb923c', 175 * dpr);
                  spawnTag('GERBANG TERKUNCI', pProj.centerX, playerY - 70 * vehScaleBase, '#fde047');
                  if (!getMasteryState().practiceMode) {
                    if (!penalizedGatesRef.current.has(m.id) && prevWrong >= 1) {
                      penalizedGatesRef.current.add(m.id);
                      recoveryTargetDistRef.current = Math.max(0, checkpointZs[i] - 240);
                    }
                    setRecoveryGateIdx(i);
                    setRecoveryMission(m);
                  } else {
                    showDriveToast(
                      false,
                      `Gerbang ${i + 1} belum tepat`,
                      'Mode latihan aktif — pahami konsepnya tanpa mundur.',
                    );
                  }
                }
                onProgress?.({
                  score: nextScore,
                  stars: nextCorrect,
                  starsTotal: missions.length,
                  missionsDone: nextDone,
                  missionsTotal: missions.length,
                  correctCount: nextCorrect,
                  wrongCount: nextWrong,
                  elapsedSec: elapsedRef.current,
                  nearbyMissionId: null,
                  status: 'playing',
                });
                setApproachMission(null);
                continue;
              }
            }
            sound.checkpoint();
            spawnCheckpointBurst(pProj.centerX, playerY - 44 * vehScaleBase, dpr, false);
            spawnTag(`CP ${i + 1} ✓`, pProj.centerX, playerY - 68 * vehScaleBase, '#a7f3d0');
            setApproachMission(null);
            setActiveMission(m);
            setPickedIndex(null);
            setFeedback(null);
            setSubmitError('');
            setPhase('quiz');
            break;
          }
        }

        if (distRef.current >= trackLength && !completedRef.current) {
          completedRef.current = true;
          gatePassedAtRef.current.set('__finish__', animTime);
          gateOutcomeRef.current.set('__finish__', 'ok');
          sound.win();
          sound.cheer();
          if (!finishConfettiRef.current) {
            finishConfettiRef.current = true;
            spawnCheckpointBurst(pProj.centerX, playerY - 48 * vehScaleBase, dpr, true);
            for (let c = 0; c < 4; c++) {
              spawnParticles(vxNow + (c - 1.5) * 48 * dpr, playerY - 24 * dpr, 6, CONFETTI_COLORS[c % CONFETTI_COLORS.length], 230 * dpr);
            }
          }
          setApproachMission(null);
          setPhase('finished');
          setProgressPct(100);
          setNextCpInfo(null);
        }

        if (ts - lastHud > 110) {
          lastHud = ts;
          setProgressPct(Math.min(100, Math.round((distRef.current / trackLength) * 100)));
          setSpeedHud(Math.round(speedRef.current * 0.48));
          setCoinsCollected(coinsRef.current);
          setBoostCharge(boostChargeRef.current);
          const nextIdx = missions.findIndex(m => !triggeredIdsRef.current.has(m.id));
          if (nextIdx >= 0) {
            const distUnits = Math.max(0, checkpointZs[nextIdx] - distRef.current);
            const approaching = distUnits <= visibleAhead * 0.48;
            setNextCpInfo({ index: nextIdx + 1, distMeters: Math.round(distUnits / 5), approaching });
            const nextM = missions[nextIdx];
            if (driveGateMap.has(nextM.id) && distUnits <= visibleAhead * 0.96) {
              setApproachMission({ index: nextIdx, mission: nextM, isTwoChoice: nextM.options.length === 2 });
            } else {
              setApproachMission(null);
            }
          } else {
            setNextCpInfo(null);
            setApproachMission(null);
          }
        }
      }

      if (st.phase === 'finished' && !st.paused && particlesRef.current.length < 22 && Math.random() < 0.16) {
        spawnParticles(
          w * (0.18 + Math.random() * 0.64),
          h * 0.24,
          4,
          CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          190 * dpr,
        );
      }

      const pool = particlesRef.current;
      for (let i = pool.length - 1; i >= 0; i--) {
        const pt = pool[i];
        pt.life += dt;
        const damp = pt.drag ? Math.max(0, 1 - pt.drag * dt) : 1;
        pt.vx *= damp;
        pt.vy *= damp;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 150 * dpr * (pt.gravityScale ?? 1) * dt;
        if (pt.vRot) pt.rot = (pt.rot || 0) + pt.vRot * dt;
        if (pt.life >= pt.maxLife) pool.splice(i, 1);
      }

      const tagPool = tagsRef.current;
      for (let i = tagPool.length - 1; i >= 0; i--) {
        tagPool[i].life += dt;
        tagPool[i].y -= 52 * dpr * dt;
        if (tagPool[i].life >= tagPool[i].maxLife) tagPool.splice(i, 1);
      }

      ctx.save();
      refreshRoadView();

      {
        const speedRatioNow = speedRef.current / Math.max(1, st.diffProfile.quizRacing.cruiseSpeed);
        const curveNow = reducedMotion ? 0 : roadSampleRef.current.curve;
        if (!reducedMotion && st.phase === 'racing' && !st.paused) {
          bgScrollRef.current += curveNow * speedRatioNow * dt * 34 * dpr;
        }
        const maxLat = handlingFor(st.vehicle).maxLateralSpeed;
        const tiltTarget =
          reducedMotion || !gfx.cameraTilt || st.phase !== 'racing' || st.paused
            ? 0
            : Math.max(-1, Math.min(1, laneVelRef.current / maxLat)) * -0.009 - curveNow * Math.min(1.2, speedRatioNow) * 0.008;
        camTiltRef.current += (tiltTarget - camTiltRef.current) * (1 - Math.exp(-6 * dt));
      }
      if (Math.abs(camTiltRef.current) > 0.0004) {
        ctx.translate(w / 2, h);
        ctx.rotate(camTiltRef.current);
        ctx.translate(-w / 2, -h);
      }

      if (shakeRef.current > 0 && !reducedMotion) {
        const mag = shakeRef.current * 6 * dpr;
        ctx.translate(
          Math.sin(animTime * 68) * mag,
          Math.cos(animTime * 54) * mag * 0.65,
        );
      }

      const turfGrad = ctx.createLinearGradient(0, horizonY, w, horizonY);
      turfGrad.addColorStop(0, curZone.turfEdge);
      turfGrad.addColorStop(0.5, curZone.turfBase);
      turfGrad.addColorStop(1, curZone.turfEdge);
      ctx.fillStyle = turfGrad;
      ctx.fillRect(-20, horizonY, w + 40, h - horizonY + 20);

      const turfBandStep = 190;
      const firstBand = Math.floor((distRef.current - 260) / turfBandStep) * turfBandStep;
      for (let z = firstBand; z <= distRef.current + visibleAhead; z += turfBandStep) {
        const p0 = projectZ(z);
        const p1 = projectZ(z + turfBandStep * 0.52);
        if (p1.y < horizonY || p0.y > h + 30) continue;
        const idx = Math.abs(Math.floor(z / turfBandStep));
        const bandZone = getZoneNow(z).zone;
        ctx.fillStyle =
          bandZone.id === 'bridge'
            ? idx % 2 === 0
              ? 'rgba(186, 230, 253, 0.24)'
              : 'rgba(12, 74, 110, 0.28)'
            : bandZone.id === 'neon'
              ? idx % 2 === 0
                ? 'rgba(236, 72, 153, 0.08)'
                : 'rgba(34, 211, 238, 0.06)'
              : idx % 2 === 0
                ? 'rgba(255, 255, 255, 0.065)'
                : 'rgba(0, 0, 0, 0.07)';
        ctx.fillRect(-20, Math.max(horizonY, p1.y), w + 40, Math.max(0, p0.y - Math.max(horizonY, p1.y)));
      }

      const segs = 14;
      ctx.save();
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const sy = horizonY + ((h - horizonY + 24) * s) / segs;
        const pp = projectFromY(sy);
        if (s === 0) ctx.moveTo(pp.left, sy);
        else ctx.lineTo(pp.left, sy);
      }
      for (let s = segs; s >= 0; s--) {
        const sy = horizonY + ((h - horizonY + 24) * s) / segs;
        const pp = projectFromY(sy);
        ctx.lineTo(pp.left + pp.roadW, sy);
      }
      ctx.closePath();
      ctx.clip();

      if (asphaltPattern) {
        const patOffY = (distRef.current * 0.95) % 128;
        ctx.save();
        ctx.translate(0, patOffY);
        ctx.fillStyle = asphaltPattern;
        ctx.fillRect(0, horizonY - 140, w, h - horizonY + 280);
        ctx.restore();
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, horizonY, w, h - horizonY);
      }

      ctx.fillStyle = curZone.roadTint;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      const sheen = ctx.createLinearGradient(0, horizonY, 0, h);
      sheen.addColorStop(0, 'rgba(15,23,42,0.45)');
      sheen.addColorStop(0.4, curZone.id === 'storm' ? 'rgba(186,230,253,0.08)' : 'rgba(255,255,255,0.02)');
      sheen.addColorStop(1, curZone.id === 'storm' ? 'rgba(186,230,253,0.16)' : 'rgba(255,255,255,0.08)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.fillStyle = boostTimerRef.current > 0 ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.1)';
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const sy = horizonY + ((h - horizonY + 24) * s) / segs;
        const pp = projectFromY(sy);
        ctx.lineTo(pp.left + (pp.roadW / 3) * laneVisualRef.current, sy);
      }
      for (let s = segs; s >= 0; s--) {
        const sy = horizonY + ((h - horizonY + 24) * s) / segs;
        const pp = projectFromY(sy);
        ctx.lineTo(pp.left + (pp.roadW / 3) * (laneVisualRef.current + 1), sy);
      }
      ctx.closePath();
      ctx.fill();

      {
        const surfZ0 = distRef.current - 120;
        const surfZ1 = distRef.current + visibleAhead;
        const scroll = (animTime * 90) % 120;
        for (const seg of roadTrack.segments) {
          if (seg.surface === 'normal' || seg.end < surfZ0 || seg.start > surfZ1) continue;
          const zA = Math.max(seg.start, surfZ0);
          const zB = Math.min(seg.end, surfZ1);
          for (let z = zA; z < zB; z += 70) {
            const zn = Math.min(zB, z + 70);
            const q0 = projectZ(z);
            const q1 = projectZ(zn);
            if (q1.y > h + 40 || q0.y < horizonY - 4) continue;
            ctx.fillStyle =
              seg.surface === 'wet'
                ? 'rgba(186, 230, 253, 0.13)'
                : seg.surface === 'mud'
                  ? 'rgba(120, 72, 24, 0.5)'
                  : 'rgba(250, 204, 21, 0.2)';
            ctx.beginPath();
            ctx.moveTo(q0.left, q0.y);
            ctx.lineTo(q0.left + q0.roadW, q0.y);
            ctx.lineTo(q1.left + q1.roadW, q1.y);
            ctx.lineTo(q1.left, q1.y);
            ctx.closePath();
            ctx.fill();
          }
          for (let z = Math.floor((zA - scroll) / 120) * 120 + scroll; gfx.surfaceDecor && z < zB; z += 120) {
            if (z < zA) continue;
            const q = projectZ(z);
            if (q.y > h + 20 || q.y < horizonY) continue;
            if (seg.surface === 'wet') {
              ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
              ctx.fillRect(q.left + q.roadW * 0.08, q.y, q.roadW * 0.84, Math.max(1, 2.4 * dpr * q.scale));
            } else if (seg.surface === 'mud') {
              ctx.fillStyle = 'rgba(66, 32, 6, 0.42)';
              ctx.fillRect(q.left + q.roadW * (0.12 + ((z / 120) % 3) * 0.22), q.y, q.roadW * 0.2, Math.max(1.5, 4 * dpr * q.scale));
            } else {
              const cx = q.left + q.roadW * 0.5;
              const cw = q.roadW * 0.3;
              const ch = Math.max(2, 9 * dpr * q.scale);
              ctx.strokeStyle = 'rgba(254, 240, 138, 0.8)';
              ctx.lineWidth = Math.max(1.5, 3 * dpr * q.scale);
              ctx.beginPath();
              ctx.moveTo(cx - cw, q.y);
              ctx.lineTo(cx, q.y - ch);
              ctx.lineTo(cx + cw, q.y);
              ctx.stroke();
            }
          }
        }
      }
      ctx.restore();

      for (const sp of branchSplitsRef.current) {
        if (sp.z + sp.len < distRef.current - 120 || sp.z > distRef.current + visibleAhead) continue;
        const zStart = Math.max(distRef.current - 60, sp.z);
        const zEnd = Math.min(distRef.current + visibleAhead, sp.z + sp.len);
        if (zEnd <= zStart) continue;
        const p0 = projectZ(zStart);
        const p1 = projectZ(zEnd);
        const safeL0 = p0.left + (p0.roadW / 3) * sp.safeLane;
        const safeR0 = safeL0 + p0.roadW / 3;
        const safeL1 = p1.left + (p1.roadW / 3) * sp.safeLane;
        const safeR1 = safeL1 + p1.roadW / 3;
        ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
        ctx.beginPath();
        ctx.moveTo(safeL0, p0.y);
        ctx.lineTo(safeR0, p0.y);
        ctx.lineTo(safeR1, p1.y);
        ctx.lineTo(safeL1, p1.y);
        ctx.closePath();
        ctx.fill();

        const bonL0 = p0.left + (p0.roadW / 3) * sp.bonusLane;
        const bonR0 = bonL0 + p0.roadW / 3;
        const bonL1 = p1.left + (p1.roadW / 3) * sp.bonusLane;
        const bonR1 = bonL1 + p1.roadW / 3;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.beginPath();
        ctx.moveTo(bonL0, p0.y);
        ctx.lineTo(bonR0, p0.y);
        ctx.lineTo(bonR1, p1.y);
        ctx.lineTo(bonL1, p1.y);
        ctx.closePath();
        ctx.fill();

        if (sp.z > distRef.current - 40 && sp.z < distRef.current + visibleAhead * 0.9) {
          const mp = projectZ(sp.z + 20);
          const fpx = Math.max(8 * dpr, Math.round(11 * dpr * Math.max(0.65, mp.scale)));
          ctx.font = `900 ${fpx}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const sx = mp.left + (mp.roadW / 3) * (sp.safeLane + 0.5);
          const bx = mp.left + (mp.roadW / 3) * (sp.bonusLane + 0.5);
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(sx - 28 * dpr * mp.scale, mp.y - 10 * dpr * mp.scale, 56 * dpr * mp.scale, 20 * dpr * mp.scale);
          ctx.fillStyle = '#86efac';
          ctx.fillText(sp.labelSafe, sx, mp.y);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(bx - 30 * dpr * mp.scale, mp.y - 10 * dpr * mp.scale, 60 * dpr * mp.scale, 20 * dpr * mp.scale);
          ctx.fillStyle = '#fde047';
          ctx.fillText(sp.labelBonus, bx, mp.y);
        }
      }

      const curbStep = 92;
      const firstCurb = Math.floor((distRef.current - 220) / curbStep) * curbStep;
      for (let z = firstCurb; z <= distRef.current + visibleAhead; z += curbStep) {
        const p0 = projectZ(z);
        const p1 = projectZ(z + curbStep);
        if (p1.y > h + 40 || p0.y < horizonY) continue;
        const isA = Math.abs(Math.floor(z / curbStep)) % 2 === 0;
        const cw0 = 15 * dpr * p0.scale;
        const cw1 = 15 * dpr * p1.scale;
        const cz = getZoneNow(z).zone;
        ctx.fillStyle = isA ? cz.curbA : cz.curbB;

        ctx.beginPath();
        ctx.moveTo(p0.left - cw0, p0.y);
        ctx.lineTo(p0.left, p0.y);
        ctx.lineTo(p1.left, p1.y);
        ctx.lineTo(p1.left - cw1, p1.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(p0.left + p0.roadW, p0.y);
        ctx.lineTo(p0.left + p0.roadW + cw0, p0.y);
        ctx.lineTo(p1.left + p1.roadW + cw1, p1.y);
        ctx.lineTo(p1.left + p1.roadW, p1.y);
        ctx.closePath();
        ctx.fill();

        if (isA) {
          const dashH0 = p0.y;
          const dashH1 = p1.y;
          const dl0 = Math.max(2, 6.5 * dpr * p0.scale);
          const dl1 = Math.max(1.5, 6.5 * dpr * p1.scale);
          ctx.fillStyle = cz.dashColor;
          for (const laneSplit of [1, 2]) {
            const x0 = p0.left + (p0.roadW * laneSplit) / 3;
            const x1 = p1.left + (p1.roadW * laneSplit) / 3;
            ctx.beginPath();
            ctx.moveTo(x0 - dl0 * 0.5, dashH0);
            ctx.lineTo(x0 + dl0 * 0.5, dashH0);
            ctx.lineTo(x1 + dl1 * 0.5, dashH1);
            ctx.lineTo(x1 - dl1 * 0.5, dashH1);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      const startZ = 0;
      if (startZ > distRef.current - 200 && startZ < distRef.current + visibleAhead) {
        const sp = projectZ(startZ);
        if (sp.y >= horizonY && sp.y <= h + 40) {
          const sq = sp.roadW / 12;
          const sh = Math.max(4, sq * 0.65);
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 12; c++) {
              ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(15,23,42,0.85)';
              ctx.fillRect(sp.left + c * sq, sp.y - sh + r * sh, sq + 0.5, sh + 0.5);
            }
          }
        }
      }

      const propStep = gfx.propStep;
      const maxPropZ = distRef.current + visibleAhead;
      const firstProp = Math.floor((distRef.current - 160) / propStep) * propStep;
      for (let z = Math.floor(maxPropZ / propStep) * propStep; z >= firstProp; z -= propStep) {
        const pp = projectZ(z);
        if (pp.y < horizonY - 8 * dpr || pp.y > h + 60 * dpr) continue;
        const propIdx = Math.abs(Math.floor(z / propStep));
        const ps = pp.scale;
        const pz = getZoneNow(z).zone;
        const nearGate = checkpointZs.some(gz => Math.abs(gz - z) < 120) || Math.abs(trackLength - z) < 120;
        if (nearGate) continue;

        const drawSideProp = (side: -1 | 1) => {
          const xEdge = side === -1 ? pp.left : pp.left + pp.roadW;
          const offset = (26 + 52) * dpr * ps;
          const px = xEdge + side * offset;
          if (px < -90 * dpr || px > w + 90 * dpr) return;

          if (pz.id === 'bridge') {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(xEdge + side * 18 * dpr * ps - 4 * dpr * ps, pp.y - 42 * dpr * ps, 8 * dpr * ps, 48 * dpr * ps);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(xEdge + side * 18 * dpr * ps, pp.y - 44 * dpr * ps, 5 * dpr * ps, 0, Math.PI * 2);
            ctx.fill();
            return;
          }

          if (pz.id === 'neon') {
            const bh = (36 + (propIdx % 3) * 18) * dpr * ps;
            const bw = 34 * dpr * ps;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px - bw * 0.5, pp.y - bh, bw, bh + 4 * dpr * ps);
            ctx.fillStyle = propIdx % 2 === 0 ? '#ec4899' : '#22d3ee';
            ctx.fillRect(px - bw * 0.5 + 3 * dpr * ps, pp.y - bh + 4 * dpr * ps, bw - 6 * dpr * ps, 4 * dpr * ps);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
            for (let wy = 14; wy < bh / (dpr * ps) - 8; wy += 12) {
              ctx.fillRect(px - bw * 0.28, pp.y - wy * dpr * ps, 6 * dpr * ps, 5 * dpr * ps);
              ctx.fillRect(px + bw * 0.08, pp.y - wy * dpr * ps, 6 * dpr * ps, 5 * dpr * ps);
            }
            return;
          }

          if (pz.id === 'storm') {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(px - 3 * dpr * ps, pp.y - 44 * dpr * ps, 6 * dpr * ps, 48 * dpr * ps);
            ctx.fillStyle = propIdx % 2 === 0 ? '#facc15' : '#94a3b8';
            ctx.beginPath();
            ctx.arc(px, pp.y - 45 * dpr * ps, 6 * dpr * ps, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
            ctx.beginPath();
            ctx.arc(px, pp.y - 45 * dpr * ps, 16 * dpr * ps, 0, Math.PI * 2);
            ctx.fill();
            return;
          }

          if (pz.id === 'final') {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px - 30 * dpr * ps, pp.y - 28 * dpr * ps, 60 * dpr * ps, 32 * dpr * ps);
            for (let b = 0; b < 5; b++) {
              ctx.fillStyle = b % 2 === 0 ? '#facc15' : '#f97316';
              ctx.fillRect(px - 28 * dpr * ps + b * 11 * dpr * ps, pp.y - 26 * dpr * ps, 9 * dpr * ps, 10 * dpr * ps);
            }
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px - 30 * dpr * ps, pp.y - 31 * dpr * ps, 60 * dpr * ps, 4 * dpr * ps);
            return;
          }

          const kind = (propIdx + (side === 1 ? 1 : 0)) % 4;
          if (kind === 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(px - 28 * dpr * ps, pp.y - 10 * dpr * ps, 56 * dpr * ps, 22 * dpr * ps);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(px - 24 * dpr * ps, pp.y - 26 * dpr * ps, 48 * dpr * ps, 28 * dpr * ps);
            for (let b = 0; b < 4; b++) {
              ctx.fillStyle = b % 2 === 0 ? (side === -1 ? '#0284c7' : '#f59e0b') : '#1e293b';
              ctx.fillRect(px - 24 * dpr * ps + b * 12 * dpr * ps, pp.y - 26 * dpr * ps, 12 * dpr * ps, 28 * dpr * ps);
            }
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px - 26 * dpr * ps, pp.y - 29 * dpr * ps, 52 * dpr * ps, 4 * dpr * ps);
          } else if (kind === 2) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(px - 2.5 * dpr * ps, pp.y - 36 * dpr * ps, 5 * dpr * ps, 40 * dpr * ps);
            ctx.fillStyle = side === -1 ? '#0ea5e9' : '#f43f5e';
            ctx.beginPath();
            ctx.moveTo(px, pp.y - 36 * dpr * ps);
            ctx.lineTo(px - side * 24 * dpr * ps, pp.y - 27 * dpr * ps + Math.sin(animTime * 8 + propIdx) * 2.5 * dpr * ps);
            ctx.lineTo(px, pp.y - 18 * dpr * ps);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(px + 4 * dpr * ps, pp.y + 4 * dpr * ps, 22 * dpr * ps, 9 * dpr * ps, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#14532d';
            ctx.beginPath();
            ctx.arc(px, pp.y - 10 * dpr * ps, 22 * dpr * ps, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.arc(px - 4 * dpr * ps, pp.y - 14 * dpr * ps, 15 * dpr * ps, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.arc(px - 8 * dpr * ps, pp.y - 18 * dpr * ps, 6 * dpr * ps, 0, Math.PI * 2);
            ctx.fill();
          }
        };

        drawSideProp(-1);
        drawSideProp(1);
      }

      const drawCheckpointGate = (
        worldZ: number,
        labelText: string,
        shortNum: string,
        accentHex: string,
        passedAt: number | undefined,
        isFinish: boolean,
        laneLabels?: [string, string, string],
        outcome?: 'ok' | 'wrong',
      ) => {
        const gp = projectZ(worldZ);
        if (gp.norm > 1.02 || gp.y > h + 90 * dpr || gp.y < horizonY - 24 * dpr) return;

        const gs = gp.scale;
        const approaching = !passedAt && gp.norm <= 0.44 && gp.norm > 0;
        const passAge = typeof passedAt === 'number' ? animTime - passedAt : -1;
        const pulseDur = 1.45;
        const isFlashing = !reducedMotion && passAge >= 0 && passAge < pulseDur;
        const isPassed = typeof passedAt === 'number';
        const isWrongPass = isPassed && outcome === 'wrong';
        const showFullLabel = isFinish || approaching || isPassed;
        const laneEdgePad = 14 * dpr * gs;
        const leftPylonX = gp.left - laneEdgePad;
        const rightPylonX = gp.left + gp.roadW + laneEdgePad;
        const pylonW = 14 * dpr * gs;
        const archH = Math.max(24 * dpr, (isFinish ? 92 : 82) * dpr * gs);
        const beamTopY = gp.y - archH;
        const breathe = isPassed ? 0.55 + 0.45 * Math.sin(animTime * 4.2) : 0;
        const passT = isFlashing ? Math.min(1, passAge / pulseDur) : 0;
        const easeOut = 1 - Math.pow(1 - passT, 3);
        const pulseGlow = isFlashing ? (1 - passT) * (1 - passT * 0.25) : 0;
        const glowRgb = isFinish ? '250, 204, 21' : isWrongPass ? '251, 146, 60' : '52, 211, 153';
        const coreRgb = isFinish ? '254, 249, 195' : isWrongPass ? '254, 215, 170' : '167, 243, 208';

        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(gp.centerX, gp.y + 4 * dpr * gs, gp.roadW * 0.56, 7 * dpr * gs, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isPassed) {
          const bloomR = gp.roadW * 0.62 + (isFlashing ? easeOut * gp.roadW * 0.42 : 0);
          const bloomAlpha = Math.min(0.75, 0.14 + breathe * 0.1 + pulseGlow * 0.48);
          const bloomGrad = ctx.createRadialGradient(
            gp.centerX,
            gp.y - archH * 0.48,
            4 * dpr * gs,
            gp.centerX,
            gp.y - archH * 0.48,
            bloomR,
          );
          bloomGrad.addColorStop(0, `rgba(${coreRgb}, ${bloomAlpha.toFixed(3)})`);
          bloomGrad.addColorStop(0.45, `rgba(${glowRgb}, ${(bloomAlpha * 0.48).toFixed(3)})`);
          bloomGrad.addColorStop(1, `rgba(${glowRgb}, 0)`);
          ctx.fillStyle = bloomGrad;
          ctx.beginPath();
          ctx.ellipse(gp.centerX, gp.y - archH * 0.48, bloomR, archH * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (isFinish) {
          const sq = gp.roadW / 12;
          const sh = Math.max(4, 11 * dpr * gs);
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 12; c++) {
              ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
              ctx.fillRect(gp.left + c * sq, gp.y - sh + r * sh, sq + 0.5, sh + 0.5);
            }
          }
          if (isPassed) {
            ctx.fillStyle = `rgba(250, 204, 21, ${(0.2 + breathe * 0.15 + pulseGlow * 0.45).toFixed(3)})`;
            ctx.fillRect(gp.left, gp.y - sh - 3 * dpr * gs, gp.roadW, sh * 2 + 6 * dpr * gs);
          }
        } else {
          if (isPassed) {
            const stripGlow = 0.28 + breathe * 0.18 + pulseGlow * 0.45;
            ctx.fillStyle = `rgba(${glowRgb}, ${stripGlow.toFixed(3)})`;
            ctx.fillRect(gp.left - 8 * dpr * gs, gp.y - 9 * dpr * gs, gp.roadW + 16 * dpr * gs, Math.max(6, 18 * dpr * gs));
          }
          ctx.fillStyle = isPassed
            ? isWrongPass
              ? 'rgba(251, 146, 60, 0.85)'
              : 'rgba(52, 211, 153, 0.85)'
            : approaching
              ? 'rgba(56, 189, 248, 0.48)'
              : 'rgba(255, 255, 255, 0.4)';
          ctx.fillRect(gp.left, gp.y - 3.5 * dpr * gs, gp.roadW, Math.max(2.5, 7 * dpr * gs));
        }

        if (isFlashing) {
          const beamAlpha = pulseGlow * 0.42;
          const beamH = archH * (1.2 + easeOut * 0.9);
          const beamW = pylonW * (2.4 - easeOut * 0.8);
          for (const px of [leftPylonX, rightPylonX]) {
            const pGrad = ctx.createLinearGradient(px, gp.y, px, gp.y - beamH);
            pGrad.addColorStop(0, `rgba(${coreRgb}, ${beamAlpha.toFixed(3)})`);
            pGrad.addColorStop(0.55, `rgba(${glowRgb}, ${(beamAlpha * 0.65).toFixed(3)})`);
            pGrad.addColorStop(1, `rgba(${glowRgb}, 0)`);
            ctx.fillStyle = pGrad;
            ctx.fillRect(px - beamW * 0.5, gp.y - beamH, beamW, beamH);
          }
        }

        const towerColor = isPassed ? (isWrongPass ? '#7c2d12' : '#065f46') : '#0f172a';
        ctx.fillStyle = towerColor;
        ctx.fillRect(leftPylonX - pylonW * 0.5, beamTopY, pylonW, archH + 4 * dpr * gs);
        ctx.fillRect(rightPylonX - pylonW * 0.5, beamTopY, pylonW, archH + 4 * dpr * gs);

        const stripeColor = isPassed ? (isWrongPass ? '#fb923c' : '#34d399') : isFinish ? '#facc15' : accentHex;
        ctx.fillStyle = stripeColor;
        ctx.fillRect(leftPylonX - pylonW * 0.25, beamTopY + archH * 0.25, pylonW * 0.5, archH * 0.16);
        ctx.fillRect(rightPylonX - pylonW * 0.25, beamTopY + archH * 0.25, pylonW * 0.5, archH * 0.16);

        if (isPassed) {
          const haloAlpha = 0.2 + breathe * 0.16 + pulseGlow * 0.52;
          ctx.strokeStyle = `rgba(${glowRgb}, ${haloAlpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(6, (16 + pulseGlow * 14) * dpr * gs);
          ctx.beginPath();
          ctx.moveTo(leftPylonX, beamTopY + 12 * dpr * gs);
          ctx.quadraticCurveTo(gp.centerX, beamTopY - 22 * dpr * gs, rightPylonX, beamTopY + 12 * dpr * gs);
          ctx.stroke();
        }

        ctx.strokeStyle = isPassed
          ? isFinish
            ? '#fde047'
            : isWrongPass
              ? '#fdba74'
              : '#6ee7b7'
          : isFinish
            ? '#facc15'
            : '#e2e8f0';
        ctx.lineWidth = Math.max(2.5, 6.5 * dpr * gs);
        ctx.beginPath();
        ctx.moveTo(leftPylonX, beamTopY + 12 * dpr * gs);
        ctx.quadraticCurveTo(gp.centerX, beamTopY - 22 * dpr * gs, rightPylonX, beamTopY + 12 * dpr * gs);
        ctx.stroke();

        ctx.strokeStyle = isPassed ? `rgba(255, 255, 255, ${(0.35 + pulseGlow * 0.6).toFixed(3)})` : '#0f172a';
        ctx.lineWidth = Math.max(1.2, (isPassed ? 2.4 : 3) * dpr * gs);
        ctx.beginPath();
        ctx.moveTo(leftPylonX, beamTopY + (isPassed ? 12 : 20) * dpr * gs);
        ctx.quadraticCurveTo(gp.centerX, beamTopY - (isPassed ? 22 : 12) * dpr * gs, rightPylonX, beamTopY + (isPassed ? 12 : 20) * dpr * gs);
        ctx.stroke();

        const blink = Math.sin(animTime * (approaching ? 12 : 4)) > 0;
        const lampColor = isPassed ? (isFinish ? '#fef08a' : isWrongPass ? '#fed7aa' : '#a7f3d0') : blink ? '#facc15' : '#38bdf8';
        const lampR = Math.max(2.5, 5.5 * dpr * gs);
        if (isPassed) {
          const lHaloAlpha = 0.28 + breathe * 0.22 + pulseGlow * 0.45;
          ctx.fillStyle = `rgba(${glowRgb}, ${lHaloAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(leftPylonX, beamTopY, lampR * (2.6 + pulseGlow * 1.4), 0, Math.PI * 2);
          ctx.arc(rightPylonX, beamTopY, lampR * (2.6 + pulseGlow * 1.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lampColor;
        ctx.beginPath();
        ctx.arc(leftPylonX, beamTopY, lampR, 0, Math.PI * 2);
        ctx.arc(rightPylonX, beamTopY, lampR, 0, Math.PI * 2);
        ctx.fill();

        if (!isPassed && laneLabels && gp.norm <= 0.92 && gp.norm >= -0.05) {
          const pillColors = ['#0284c7', '#7c3aed', '#059669'];
          for (let ln = 0; ln < 3; ln++) {
            const lx = gp.left + (gp.roadW / 3) * (ln + 0.5);
            const ly = beamTopY + archH * 0.34;
            const lw = Math.max(22 * dpr * gs, (gp.roadW / 3) * 0.52);
            const lh = Math.max(16 * dpr, 26 * dpr * Math.max(0.7, gs));
            ctx.fillStyle = laneLabels[ln] === '?' ? 'rgba(15,23,42,0.78)' : pillColors[ln];
            ctx.beginPath();
            ctx.roundRect(lx - lw * 0.5, ly - lh * 0.5, lw, lh, lh * 0.38);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.2, 2 * dpr * gs);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${Math.max(10 * dpr, Math.round(14 * dpr * Math.max(0.7, gs)))}px "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(laneLabels[ln], lx, ly + 0.5 * dpr);
          }
        }

        if (isFlashing) {
          const rx1 = gp.roadW * (0.28 + easeOut * 0.68);
          const ry1 = archH * (0.34 + easeOut * 0.72);
          ctx.save();
          ctx.strokeStyle = `rgba(${glowRgb}, ${(pulseGlow * 0.9).toFixed(3)})`;
          ctx.lineWidth = Math.max(2, (7.5 * (1 - passT * 0.6)) * dpr * gs);
          ctx.beginPath();
          ctx.ellipse(gp.centerX, gp.y - archH * 0.5, rx1, ry1, 0, 0, Math.PI * 2);
          ctx.stroke();

          if (passAge > 0.14) {
            const p2 = Math.min(1, (passAge - 0.14) / (pulseDur - 0.14));
            const e2 = 1 - Math.pow(1 - p2, 3);
            const a2 = (1 - p2) * 0.85;
            ctx.strokeStyle = `rgba(${coreRgb}, ${a2.toFixed(3)})`;
            ctx.lineWidth = Math.max(1.5, (4.5 * (1 - p2 * 0.65)) * dpr * gs);
            ctx.beginPath();
            ctx.ellipse(
              gp.centerX,
              gp.y - archH * 0.5,
              gp.roadW * (0.2 + e2 * 0.54),
              archH * (0.24 + e2 * 0.56),
              0,
              0,
              Math.PI * 2,
            );
            ctx.stroke();
          }
          ctx.restore();
        }

        const badgeText = isFinish
          ? isPassed
            ? '✓ FINIS'
            : 'FINIS'
          : isPassed
            ? isWrongPass
              ? `✗ ${shortNum}`
              : `✓ ${shortNum}`
            : showFullLabel
              ? labelText
              : shortNum;
        const fontPx = Math.max(9 * dpr, Math.round((showFullLabel ? 12.5 : 10.5) * dpr * Math.max(0.7, gs)));
        ctx.font = `900 ${fontPx}px "Plus Jakarta Sans", sans-serif`;
        const metrics = ctx.measureText(badgeText);
        const bw = Math.max(24 * dpr * gs, metrics.width + 18 * dpr * gs);
        const bh = Math.max(16 * dpr, 24 * dpr * Math.max(0.72, gs));
        const by = beamTopY - 12 * dpr * gs - bh * 0.5;
        const badgePop = isFlashing && passAge < 0.42 ? 1 + Math.sin((passAge / 0.42) * Math.PI) * 0.24 : 1;

        ctx.save();
        ctx.translate(gp.centerX, by + bh * 0.5);
        ctx.scale(badgePop, badgePop);

        if (isPassed) {
          ctx.fillStyle = `rgba(${glowRgb}, ${(0.22 + breathe * 0.18 + pulseGlow * 0.45).toFixed(3)})`;
          ctx.beginPath();
          ctx.roundRect(-bw * 0.5 - 6 * dpr * gs, -bh * 0.5 - 6 * dpr * gs, bw + 12 * dpr * gs, bh + 12 * dpr * gs, bh * 0.65);
          ctx.fill();
        }

        ctx.fillStyle = isFinish ? '#facc15' : isPassed ? (isWrongPass ? '#ea580c' : '#059669') : '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, bh * 0.42);
        ctx.fill();
        ctx.strokeStyle = isFinish ? (isPassed ? '#ffffff' : '#0f172a') : isPassed ? (isWrongPass ? '#fed7aa' : '#a7f3d0') : stripeColor;
        ctx.lineWidth = Math.max(1.2, 2.2 * dpr * gs);
        ctx.stroke();

        ctx.fillStyle = isFinish ? '#0f172a' : '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, 0, bh * 0.02);
        ctx.restore();
      };

      const renderQueue: Array<{ z: number; draw: () => void }> = [];

      for (const pad of boostPadsRef.current) {
        const rel = pad.z - distRef.current;
        if (rel < -120 || rel > visibleAhead) continue;
        renderQueue.push({
          z: pad.z + 10,
          draw: () => {
            const bp = projectZ(pad.z);
            const bx = bp.left + (bp.roadW / 3) * (pad.lane + 0.5);
            const bw = (bp.roadW / 3) * 0.62;
            const bh = 28 * dpr * bp.scale;
            ctx.fillStyle = pad.used ? 'rgba(56, 189, 248, 0.25)' : 'rgba(14, 165, 233, 0.55)';
            ctx.beginPath();
            ctx.roundRect(bx - bw * 0.5, bp.y - bh * 0.5, bw, bh, 6 * dpr * bp.scale);
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = Math.max(1.5, 2.8 * dpr * bp.scale);
            const chevPulse = ((animTime * 4) % 1) * bh * 0.3;
            for (let c = 0; c < 2; c++) {
              const cy = bp.y + bh * 0.2 - c * bh * 0.38 - chevPulse * 0.4;
              ctx.beginPath();
              ctx.moveTo(bx - bw * 0.28, cy + bh * 0.16);
              ctx.lineTo(bx, cy - bh * 0.14);
              ctx.lineTo(bx + bw * 0.28, cy + bh * 0.16);
              ctx.stroke();
            }
          },
        });
      }

      for (const pud of puddlesRef.current) {
        const rel = pud.z - distRef.current;
        if (rel < -120 || rel > visibleAhead) continue;
        renderQueue.push({
          z: pud.z + 8,
          draw: () => {
            const pp = projectZ(pud.z);
            const px = pp.left + (pp.roadW / 3) * (pud.lane + 0.5);
            const rx = (pp.roadW / 3) * 0.38;
            const ry = 10 * dpr * pp.scale;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
            ctx.beginPath();
            ctx.ellipse(px, pp.y, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
            ctx.beginPath();
            ctx.ellipse(px - rx * 0.2, pp.y - ry * 0.2, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2);
            ctx.fill();
          },
        });
      }

      for (const mg of movingGatesRef.current) {
        const rel = mg.z - distRef.current;
        if (rel < -120 || rel > visibleAhead) continue;
        renderQueue.push({
          z: mg.z,
          draw: () => {
            const mp = projectZ(mg.z);
            const gap = getMovingGateGapLane(mg, animTime);
            const ms = mp.scale;
            for (let ln = 0; ln < 3; ln++) {
              const lx = mp.left + (mp.roadW / 3) * ln;
              const lw = mp.roadW / 3;
              if (ln === gap) {
                ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
                ctx.fillRect(lx + 4 * dpr * ms, mp.y - 6 * dpr * ms, lw - 8 * dpr * ms, 12 * dpr * ms);
                ctx.strokeStyle = '#86efac';
                ctx.lineWidth = Math.max(1.5, 2.5 * dpr * ms);
                ctx.beginPath();
                ctx.moveTo(lx + lw * 0.5 - 8 * dpr * ms, mp.y + 4 * dpr * ms);
                ctx.lineTo(lx + lw * 0.5, mp.y - 6 * dpr * ms);
                ctx.lineTo(lx + lw * 0.5 + 8 * dpr * ms, mp.y + 4 * dpr * ms);
                ctx.stroke();
              } else {
                ctx.fillStyle = mg.hit ? 'rgba(251, 146, 60, 0.65)' : '#dc2626';
                ctx.fillRect(lx + 2 * dpr * ms, mp.y - 24 * dpr * ms, lw - 4 * dpr * ms, 26 * dpr * ms);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(lx + 6 * dpr * ms, mp.y - 18 * dpr * ms, lw - 12 * dpr * ms, 6 * dpr * ms);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(lx + 2 * dpr * ms, mp.y - 2 * dpr * ms, lw - 4 * dpr * ms, 4 * dpr * ms);
              }
            }
          },
        });
      }

      for (const star of starsRef.current) {
        if (star.taken) continue;
        const rel = star.z - distRef.current;
        if (rel < -120 || rel > visibleAhead) continue;
        renderQueue.push({
          z: star.z,
          draw: () => {
            const sp = projectZ(star.z);
            const sx = sp.left + (sp.roadW / 3) * (star.lane + 0.5);
            const bob = Math.sin(animTime * 6 + star.z) * 4 * dpr * sp.scale;
            const sr = 14.5 * dpr * sp.scale;
            const isData = star.kind === 'data';
            ctx.fillStyle = isData ? 'rgba(56, 189, 248, 0.36)' : 'rgba(250, 204, 21, 0.34)';
            ctx.beginPath();
            ctx.arc(sx, sp.y - 8 * dpr * sp.scale + bob, sr * 1.65, 0, Math.PI * 2);
            ctx.fill();
            if (isData) {
              ctx.save();
              ctx.translate(sx, sp.y - 8 * dpr * sp.scale + bob);
              ctx.rotate(animTime * 2.4);
              ctx.fillStyle = '#38bdf8';
              ctx.strokeStyle = '#e0f2fe';
              ctx.lineWidth = Math.max(1, 2 * dpr * sp.scale);
              ctx.beginPath();
              ctx.moveTo(0, -sr);
              ctx.lineTo(sr * 0.85, 0);
              ctx.lineTo(0, sr);
              ctx.lineTo(-sr * 0.85, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            } else {
              ctx.fillStyle = '#facc15';
              ctx.strokeStyle = '#92400e';
              ctx.lineWidth = Math.max(1, 2 * dpr * sp.scale);
              ctx.beginPath();
              for (let p = 0; p < 10; p++) {
                const rad = p % 2 === 0 ? sr : sr * 0.48;
                const ang = -Math.PI / 2 + (Math.PI * p) / 5 + animTime * 2.2;
                const px = sx + Math.cos(ang) * rad;
                const py = sp.y - 8 * dpr * sp.scale + bob + Math.sin(ang) * rad;
                if (p === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
          },
        });
      }

      for (const ob of obstaclesRef.current) {
        if (ob.hit) continue;
        const rel = ob.z - distRef.current;
        if (rel < -120 || rel > visibleAhead) continue;
        renderQueue.push({
          z: ob.z,
          draw: () => {
            const op = projectZ(ob.z);
            const ox = op.left + (op.roadW / 3) * (ob.lane + 0.5);
            const os = op.scale * Math.max(0.95 * dpr, Math.min(1.32 * dpr, (roadBaseW / 3) / 98));
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(ox + 2 * os, op.y + 8 * os, 22 * os, 6 * os, 0, 0, Math.PI * 2);
            ctx.fill();
            if (ob.kind === 'barrier') {
              ctx.fillStyle = '#dc2626';
              ctx.beginPath();
              ctx.roundRect(ox - 27 * os, op.y - 16 * os, 54 * os, 22 * os, 5 * os);
              ctx.fill();
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(ox - 18 * os, op.y - 14 * os, 8 * os, 18 * os);
              ctx.fillRect(ox + 10 * os, op.y - 14 * os, 8 * os, 18 * os);
            } else {
              ctx.fillStyle = '#f97316';
              ctx.beginPath();
              ctx.moveTo(ox, op.y - 26 * os);
              ctx.lineTo(ox - 18 * os, op.y + 8 * os);
              ctx.lineTo(ox + 18 * os, op.y + 8 * os);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(ox - 10 * os, op.y - 7 * os, 20 * os, 6 * os);
              ctx.fillStyle = '#c2410c';
              ctx.fillRect(ox - 20 * os, op.y + 6 * os, 40 * os, 4 * os);
            }
          },
        });
      }

      for (const r of rivalsRef.current) {
        const rel = r.z - distRef.current;
        if (rel < -220 || rel > visibleAhead) continue;
        renderQueue.push({
          z: r.z,
          draw: () => {
            const rp = projectZ(r.z);
            const rx = rp.left + (rp.roadW / 3) * (r.lane + 0.5);
            const rs = vehScaleBase * (r.kind === 'chase' ? 0.94 : 0.86) * rp.scale;
            ctx.save();
            ctx.translate(rx, rp.y);
            ctx.scale(rs, rs);
            drawRaceVehicle2D(ctx, {
              vehicle: r.vehicle,
              avatarId: r.avatarId,
              karakter: karakterDariGaya(r.gender || 'laki', r.style || 'klasik'),
              gender: r.gender,
              style: r.style,
              accessory: 'none',
              time: animTime + r.phase,
              steer: Math.max(-0.5, Math.min(0.5, (r.targetLane - r.lane) * 0.8)),
              boosting: r.boosting,
              hitFlash: false,
              speedNorm: 1,
            });
            ctx.restore();
            if (r.kind === 'chase') {
              const badgeY = rp.y - 60 * rs;
              ctx.fillStyle = '#facc15';
              ctx.beginPath();
              ctx.roundRect(rx - 26 * dpr * rp.scale, badgeY - 9 * dpr * rp.scale, 52 * dpr * rp.scale, 18 * dpr * rp.scale, 6 * dpr * rp.scale);
              ctx.fill();
              ctx.fillStyle = '#0f172a';
              ctx.font = `900 ${Math.max(8 * dpr, Math.round(10 * dpr * rp.scale))}px "Plus Jakarta Sans", sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('BOSS', rx, badgeY);
            }
          },
        });
      }

      for (let i = 0; i < missions.length; i++) {
        const m = missions[i];
        const gz = checkpointZs[i];
        const rel = gz - distRef.current;
        if (rel < -220 || rel > visibleAhead) continue;
        const dg = driveGateMap.get(m.id);
        renderQueue.push({
          z: gz,
          draw: () =>
            drawCheckpointGate(
              gz,
              `CP ${i + 1}`,
              `${i + 1}`,
              '#0ea5e9',
              gatePassedAtRef.current.get(m.id),
              false,
              dg?.laneLabels,
              gateOutcomeRef.current.get(m.id),
            ),
        });
      }

      if (trackLength - distRef.current <= visibleAhead && trackLength - distRef.current >= -220) {
        renderQueue.push({
          z: trackLength,
          draw: () =>
            drawCheckpointGate(
              trackLength,
              'FINIS',
              'F',
              '#facc15',
              gatePassedAtRef.current.get('__finish__'),
              true,
            ),
        });
      }

      renderQueue.sort((a, b) => b.z - a.z);
      for (const item of renderQueue) {
        item.draw();
      }

      const pProj = projectZ(distRef.current);
      const puddleWobble = puddleSlipRef.current > 0 && !reducedMotion ? Math.sin(animTime * 28) * 7 * dpr * puddleSlipRef.current : 0;
      const vx = pProj.left + (pProj.roadW / 3) * (laneVisualRef.current + 0.5) + puddleWobble;
      const steerVel = (laneVisualRef.current - prevLaneVisual) / Math.max(0.008, dt);
      prevLaneVisual = laneVisualRef.current;
      const steerClamped = Math.max(-1, Math.min(1, steerVel * 0.24));
      const raceTune = st.diffProfile.quizRacing;
      const speedNorm = Math.max(0.15, Math.min(1.4, speedRef.current / Math.max(1, raceTune.cruiseSpeed)));
      const hitFlash = slowTimerRef.current > 0 && Math.floor(animTime * 16) % 2 === 0;
      const suspBob = reducedMotion ? 0 : Math.sin(animTime * (8 + speedNorm * 6)) * 1.4 * dpr;

      if (boostTimerRef.current > 0 && !reducedMotion) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
        ctx.lineWidth = 3 * dpr;
        for (let i = 0; i < gfx.speedLines; i++) {
          const lx = ((i * 107 + 41) % Math.max(60, w - 30)) + 15;
          const ly = horizonY + ((animTime * 1350 * dpr + i * 160 * dpr) % Math.max(140, h - horizonY + 80)) - 40;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly + 66 * dpr);
          ctx.stroke();
        }
        if (gfx.vignette) {
          const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.72);
          vig.addColorStop(0, 'rgba(250, 204, 21, 0)');
          vig.addColorStop(1, 'rgba(245, 158, 11, 0.22)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, horizonY, w, h - horizonY);
        }
        ctx.restore();
      }

      if (Math.abs(steerClamped) > 0.34 || boostTimerRef.current > 0) {
        ctx.fillStyle = boostTimerRef.current > 0 ? 'rgba(250, 204, 21, 0.28)' : 'rgba(15, 23, 42, 0.34)';
        const treadOff = 18 * vehScaleBase;
        ctx.fillRect(vx - treadOff - 3 * dpr, playerY + 24 * vehScaleBase, 6 * dpr, 48 * dpr);
        ctx.fillRect(vx + treadOff - 3 * dpr, playerY + 24 * vehScaleBase, 6 * dpr, 48 * dpr);
      }

      const driftNow = driftRef.current;
      if (driftNow.active && gfx.tireSmoke && !reducedMotion) {
        smokeTimerRef.current -= dt;
        if (smokeTimerRef.current <= 0) {
          smokeTimerRef.current = 0.05;
          spawnParticles(vx - 16 * vehScaleBase, playerY + 34 * vehScaleBase, 1, 'rgba(226, 232, 240, 0.7)', 36 * dpr, 0.35);
          spawnParticles(vx + 16 * vehScaleBase, playerY + 34 * vehScaleBase, 1, 'rgba(226, 232, 240, 0.7)', 36 * dpr, 0.35);
        }
      }

      ctx.save();
      ctx.translate(vx + (hitFlash ? Math.sin(animTime * 55) * 6 * dpr : 0), playerY + suspBob);
      if (!reducedMotion && st.phase === 'racing') {
        const rollLimit = handlingFor(st.vehicle).maxLateralSpeed;
        ctx.rotate(driftNow.angle + Math.max(-1, Math.min(1, laneVelRef.current / rollLimit)) * 0.05);
      }
      if (st.phase === 'finished') {
        ctx.translate(0, Math.sin(animTime * 10) * -8 * dpr);
      }
      ctx.scale(vehScaleBase, vehScaleBase);
      drawRaceVehicle2D(ctx, {
        vehicle: st.vehicle,
        avatarId: st.avatarId,
        time: animTime,
        steer: steerClamped,
        boosting: boostTimerRef.current > 0,
        hitFlash,
        speedNorm,
        throttle: gasRef.current ? 1 : 0,
        braking: !gasRef.current || brakeRef.current,
      });
      ctx.restore();

      if (driftNow.active) {
        const risk = driftRisk(driftNow);
        const bw = 88 * dpr;
        const bh = 9 * dpr;
        const bx = vx - bw / 2;
        const by = playerY + 58 * vehScaleBase;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
        ctx.beginPath();
        ctx.roundRect(bx - 2 * dpr, by - 2 * dpr, bw + 4 * dpr, bh + 4 * dpr, 6 * dpr);
        ctx.fill();
        ctx.fillStyle = risk > 0.78 ? (Math.floor(animTime * 10) % 2 === 0 ? '#ef4444' : '#fca5a5') : driftNow.charge >= 0.7 ? '#facc15' : '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(bx, by, Math.max(bh, bw * driftNow.charge), bh, 5 * dpr);
        ctx.fill();
        ctx.font = `900 ${10 * dpr}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(risk > 0.78 ? 'LEPAS!' : 'DRIFT', vx, by - 5 * dpr);
      }

      for (const pt of pool) {
        const lifeRatio = Math.max(0, 1 - pt.life / pt.maxLife);
        const alpha = Math.pow(lifeRatio, 0.82);
        const popScale = pt.life < 0.08 ? 0.55 + (pt.life / 0.08) * 0.55 : 0.35 + lifeRatio * 0.72;
        const r = pt.size * popScale;
        if (pt.shape === 'spark') {
          const ang = Math.atan2(pt.vy, pt.vx);
          const spd = Math.hypot(pt.vx, pt.vy);
          const len = Math.max(r * 2.2, Math.min(26 * dpr, spd * 0.065));
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(ang);
          if (pt.glow) {
            ctx.globalAlpha = alpha * 0.34;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, len * 0.78, r * 1.45, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.roundRect(-len * 0.5, -r * 0.45, len, r * 0.9, r * 0.45);
          ctx.fill();
          ctx.restore();
        } else if (pt.shape === 'star') {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot || 0);
          if (pt.glow) {
            ctx.globalAlpha = alpha * 0.3;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          for (let sp = 0; sp < 8; sp++) {
            const rad = sp % 2 === 0 ? r : r * 0.34;
            const a = (Math.PI * sp) / 4;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (sp === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          if (pt.glow) {
            ctx.globalAlpha = alpha * 0.28;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r * 1.85 + 2 * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r + 1.5 * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      for (const tg of tagPool) {
        const alpha = Math.max(0, 1 - tg.life / tg.maxLife);
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${15 * dpr}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(tg.text, tg.x + 1.5 * dpr, tg.y + 1.5 * dpr);
        ctx.fillStyle = tg.color;
        ctx.fillText(tg.text, tg.x, tg.y);
      }
      ctx.globalAlpha = 1;

      if (curZone.id === 'storm' && !reducedMotion) {
        ctx.save();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
        ctx.lineWidth = Math.max(1, 1.5 * dpr);
        for (let r = 0; r < gfx.rainDrops; r++) {
          const rx = ((r * 137 + animTime * 120 * dpr) % (w + 40)) - 20;
          const ry = horizonY + ((animTime * 960 * dpr + r * 95 * dpr) % Math.max(160, h - horizonY + 40)) - 20;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 8 * dpr, ry + 26 * dpr);
          ctx.stroke();
        }
        ctx.restore();
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, curZone.skyTop);
      skyGrad.addColorStop(1, curZone.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-20, -20, w + 40, horizonY + 20);

      ctx.fillStyle = curZone.sun;
      ctx.globalAlpha = curZone.id === 'storm' ? 0.35 : 0.9;
      ctx.beginPath();
      ctx.arc(w * 0.82, horizonY * 0.52, Math.max(20 * dpr, horizonY * 0.3), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      const cloudShift = (((distRef.current * 0.04 + bgScrollRef.current * 0.6) % (w + 180 * dpr)) + (w + 180 * dpr)) % (w + 180 * dpr);
      ctx.fillStyle = curZone.cloud;
      for (let c = 0; c < 4; c++) {
        const cx = ((c * w * 0.32 - cloudShift) % (w + 180 * dpr) + (w + 180 * dpr)) % (w + 180 * dpr) - 90 * dpr;
        const cy = horizonY * (0.28 + (c % 2) * 0.22);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42 * dpr, 13 * dpr, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const hillShift = (((distRef.current * 0.1 + bgScrollRef.current * 1.5) % w) + w) % w;
      if (curZone.id === 'neon') {
        ctx.fillStyle = curZone.farHill;
        const colW = 34 * dpr;
        for (let bx = -colW; bx <= w + colW; bx += colW) {
          const idx = Math.abs(Math.floor((bx + hillShift) / colW));
          const bh = 18 * dpr + (idx % 4) * 14 * dpr;
          ctx.fillRect(bx, horizonY - bh, colW - 4 * dpr, bh);
          if (idx % 3 === 0) {
            ctx.fillStyle = idx % 2 === 0 ? '#ec4899' : '#22d3ee';
            ctx.fillRect(bx + 4 * dpr, horizonY - bh + 4 * dpr, colW - 12 * dpr, 3 * dpr);
            ctx.fillStyle = curZone.farHill;
          }
        }
      } else {
        ctx.fillStyle = curZone.farHill;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let hx = -100 * dpr; hx <= w + 140 * dpr; hx += 100 * dpr) {
          const hh = 20 * dpr + Math.abs(Math.sin((hx + hillShift) * 0.008)) * 34 * dpr;
          ctx.lineTo(hx, horizonY - hh);
        }
        ctx.lineTo(w, horizonY);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = curZone.midHill;
      ctx.fillRect(0, horizonY - 9 * dpr, w, 12 * dpr);

      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [game.id, missions.length, checkpointZs, trackLength, visibleAhead, reducedMotion, driveGateMap]);

  useEffect(() => {
    if (phase !== 'finished') return;
    const snap: EngineSnapshot = {
      score,
      stars: correctCount,
      starsTotal: missions.length,
      missionsDone: answeredCount,
      missionsTotal: missions.length,
      correctCount,
      wrongCount,
      elapsedSec,
      nearbyMissionId: null,
      status: 'finished',
    };
    const finishMedal = medalFor(elapsedSec, timeTargets(trackLength, diffProfile.quizRacing.cruiseSpeed, handlingFor(vehicle).paceMult));
    if (aturanAktif().bonusCepat && medalXpFraction(finishMedal) > 0) awardXpOnce(`s:race-time:${game.id}`, 'skill', XP_RULES.tantanganBonus);
    awardXpOnce(`s:race-finish:${game.id}`, 'skill', XP_RULES.misiSelesai, { cleanRace: wrongCount <= 1 });
    onProgress?.(snap);
    onComplete(snap, maxScore);
  }, [phase]);

  function shiftLane(delta: -1 | 1) {
    if (phase !== 'racing' || paused) return;
    const now = performance.now();
    if (now < laneCooldownUntilRef.current) return;
    const base = steerModeRef.current === 'analog' ? Math.max(0, Math.min(2, Math.round(laneVisualRef.current))) : laneRef.current;
    const next = Math.max(0, Math.min(2, base + delta));
    if (next === laneRef.current && steerModeRef.current === 'assist') return;
    steerModeRef.current = 'assist';
    analogXRef.current = 0;
    laneRef.current = next;
    laneCooldownUntilRef.current = now + LANE_INPUT_COOLDOWN_MS;
    sound.pick();
  }

  function activateTurbo() {
    if (phase !== 'racing' || paused || boostChargeRef.current < 1 || boostTimerRef.current > 0) return;
    boostChargeRef.current = Math.max(0, +(boostChargeRef.current - 1).toFixed(2));
    setBoostCharge(boostChargeRef.current);
    boostTimerRef.current = 2.1;
    shakeRef.current = 0.72;
    sound.boost();
    vibrate([14, 18, 14]);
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
        recordQuestionAttempt({
          gameId: game.id,
          questionId: activeMission.id,
          category: activeMission.category || activeMission.title,
          correct: res.correct,
          remedial: res.remedial,
          pilihan: idx,
        });
        res.correct ? sound.boost() : sound.wrong();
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
    ok ? sound.boost() : sound.wrong();
    recordQuestionAttempt({
      gameId: game.id,
      questionId: activeMission.id,
      category: activeMission.category || activeMission.title,
      correct: ok,
      remedial: activeMission,
      pilihan: idx,
    });
    setFeedback({
      missionId: activeMission.id,
      correct: ok,
      correctIndex: expected,
      explanation: activeMission.explanation || '',
      pointsEarned: ok ? activeMission.points : 0,
    });
  }

  function continueRace() {
    if (!activeMission || !feedback) return;
    if (!feedback.correct && !getMasteryState().practiceMode) {
      const m = activeMission;
      const idx = missions.findIndex(x => x.id === m.id);
      setStreak(0);
      slowTimerRef.current = 1.4;
      if (idx >= 0 && !penalizedGatesRef.current.has(m.id)) {
        const prevWrong = gateWrongCountsRef.current.get(m.id) || 0;
        gateWrongCountsRef.current.set(m.id, prevWrong + 1);
        if (prevWrong >= 1) {
          penalizedGatesRef.current.add(m.id);
          recoveryTargetDistRef.current = Math.max(0, checkpointZs[idx] - 240);
        }
      }
      const nextWrong = wrongCount + 1;
      setWrongCount(nextWrong);
      setActiveMission(null);
      setPickedIndex(null);
      setFeedback(null);
      setPhase('racing');
      setRecoveryGateIdx(idx);
      setRecoveryMission(m);
      return;
    }
    const nextScore = typeof feedback.serverScore === 'number' ? feedback.serverScore : score + feedback.pointsEarned;
    const nextCorrect = correctCount + (feedback.correct ? 1 : 0);
    const nextWrong = wrongCount + (feedback.correct ? 0 : 1);
    const nextDone = answeredCount + 1;
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setWrongCount(nextWrong);
    setAnsweredCount(nextDone);
    if (feedback.correct) {
      const nextStreak = naikRuntun(streak);
      setStreak(nextStreak);
      if (nextStreak >= 2) sound.combo(nextStreak);
      boostTimerRef.current = 2.1;
      shakeRef.current = 0.62;
      boostChargeRef.current = Math.min(3, +(boostChargeRef.current + 1).toFixed(2));
      setBoostCharge(boostChargeRef.current);
      pendingGatePulseRef.current = activeMission.id;
    } else {
      setStreak(0);
      slowTimerRef.current = 0.95;
    }
    onProgress?.({
      score: nextScore,
      stars: nextCorrect,
      starsTotal: missions.length,
      missionsDone: nextDone,
      missionsTotal: missions.length,
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      elapsedSec,
      nearbyMissionId: null,
      status: 'playing',
    });
    setActiveMission(null);
    setPickedIndex(null);
    setFeedback(null);
    setPhase('racing');
  }

  function handleRestart() {
    completedRef.current = false;
    distRef.current = 0;
    laneRef.current = 1;
    laneVisualRef.current = 1;
    laneVelRef.current = 0;
    steerModeRef.current = 'assist';
    analogXRef.current = 0;
    resetVehicleState(vehicleRef.current, 1);
    resetDriftState(driftRef.current);
    nearMissRef.current = { count: 0, at: -10 };
    resetRaceStats(raceStatsRef.current);
    bossAnnouncedRef.current = false;
    brakeRef.current = false;
    setBrakeOn(false);
    camTiltRef.current = 0;
    bgScrollRef.current = 0;
    laneCooldownUntilRef.current = 0;
    speedRef.current = 0;
    boostTimerRef.current = 0;
    slowTimerRef.current = 0;
    puddleSlipRef.current = 0;
    shakeRef.current = 0;
    boostChargeRef.current = 1;
    coinsRef.current = 0;
    scoreRef.current = 0;
    correctRef.current = 0;
    wrongRef.current = 0;
    answeredRef.current = 0;
    streakRef.current = 0;
    zoneIdxRef.current = 0;
    setCurrentZoneIdx(0);
    setZoneBanner(null);
    setDriveToast(null);
    setApproachMission(null);
    triggeredIdsRef.current.clear();
    gateWrongCountsRef.current.clear();
    penalizedGatesRef.current.clear();
    recoveryTargetDistRef.current = null;
    setRecoveryMission(null);
    setRecoveryGateIdx(-1);
    seedTrack(diffProfile.quizRacing.obstacleStep);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setCoinsCollected(0);
    setAnsweredCount(0);
    setElapsedSec(0);
    setProgressPct(0);
    setNextCpInfo(null);
    setBoostCharge(1);
    setPaused(false);
    setActiveMission(null);
    setFeedback(null);
    setPhase('countdown');
  }

  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const ratingStars = accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;
  const raceTargets = timeTargets(trackLength, diffProfile.quizRacing.cruiseSpeed, handlingFor(vehicle).paceMult);
  const bahas = feedback?.correct ? pembahasanTampil(game.id, feedback.missionId, feedback.explanation) : '';
  const raceMedal = medalFor(elapsedSec, raceTargets);
  const raceStats = raceStatsRef.current;
  const finishPlace = accuracy >= 80 ? 'Juara 1' : accuracy >= 50 ? 'Posisi 2' : 'Posisi 3';
  const fullCharges = Math.floor(boostCharge);
  const sz = CTRL_SIZE[prefs.size];
  const currentZone = RACING_ZONES[currentZoneIdx] || RACING_ZONES[0];

  function handleTrackSwipeDown(e: React.PointerEvent<HTMLDivElement>) {
    if (phase !== 'racing' || paused) return;
    if (swipeRef.current && swipeRef.current.id !== e.pointerId) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    swipeRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, handled: false };
  }

  function handleTrackSwipeMove(e: React.PointerEvent<HTMLDivElement>) {
    if (phase !== 'racing' || paused) return;
    const tr = swipeRef.current;
    if (!tr || tr.id !== e.pointerId || tr.handled) return;
    const dx = e.clientX - tr.startX;
    const dy = e.clientY - tr.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (absX >= FLICK_DEAD_ZONE_PX && absX >= absY * DIAGONAL_RATIO) {
      tr.handled = true;
      const dir = dx < 0 ? -1 : 1;
      shiftLane(dir);
      vibrate(10);
      flashSwipe(dir === -1 ? 'left' : 'right');
      tr.startX = e.clientX;
      tr.startY = e.clientY;
      tr.handled = false;
    } else if (dy <= -TURBO_FLICK_MIN_PX && absY >= absX * DIAGONAL_RATIO) {
      tr.handled = true;
      activateTurbo();
      flashSwipe('turbo');
    }
  }

  function handleTrackSwipeCancel(e: React.PointerEvent<HTMLDivElement>) {
    const tr = swipeRef.current;
    if (!tr || tr.id !== e.pointerId) return;
    swipeRef.current = null;
  }

  function handleTrackSwipeUp(e: React.PointerEvent<HTMLDivElement>) {
    const tr = swipeRef.current;
    if (!tr || tr.id !== e.pointerId) return;
    swipeRef.current = null;
    if (phase !== 'racing' || paused) return;
    if (!tr.handled) {
      const dx = e.clientX - tr.startX;
      const dy = e.clientY - tr.startY;
      if (Math.hypot(dx, dy) > 22) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const dir = relX < 0.5 ? -1 : 1;
      shiftLane(dir);
      vibrate(8);
      flashSwipe(dir === -1 ? 'left' : 'right');
    }
  }

  return (
    <div className="gs-game-stage">
      <canvas ref={canvasRef} className="gs-game-canvas absolute inset-0 w-full h-full block" />

      {phase === 'racing' && !paused && prefs.mode === 'joystick' && (
        <FloatingJoystickSurface
          ariaLabel="Area joystick melayang Quiz Racing"
          haptic={prefs.haptic}
          onChange={vec => {
            if (!vec.active) {
              analogXRef.current = 0;
              return;
            }
            steerModeRef.current = 'analog';
            analogXRef.current = analogSteer(vec.x);
          }}
          onUpPull={() => {
            activateTurbo();
            flashSwipe('turbo');
          }}
        />
      )}

      {phase === 'racing' && !paused && prefs.mode === 'flick' && (
        <div
          className="gs-flick-surface"
          aria-label="Area sentuh jentik Quiz Racing"
          onPointerDown={handleTrackSwipeDown}
          onPointerMove={handleTrackSwipeMove}
          onPointerUp={handleTrackSwipeUp}
          onPointerCancel={handleTrackSwipeCancel}
          onLostPointerCapture={handleTrackSwipeCancel}
        >
          {swipeBadge && (
            <div className="fixed inset-x-0 top-1/2 -translate-y-1/2 flex justify-center pointer-events-none">
              <div className="gs-flick-ring !relative !m-0 !w-16 !h-16 gs-pop">
                {swipeBadge === 'left' ? (
                  <ArrowLeft className="w-7 h-7" />
                ) : swipeBadge === 'right' ? (
                  <ArrowRight className="w-7 h-7" />
                ) : (
                  <Zap className="w-7 h-7 text-amber-300" />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="pointer-events-none relative z-10 flex items-center justify-between gap-2 gs-safe-top">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => (phase === 'finished' || phase === 'ready' ? onExit() : setPaused(true))}
            aria-label="Kembali"
            className="pointer-events-auto gs-arcade-badge w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="gs-arcade-badge rounded-2xl px-3 py-1.5 flex items-center gap-2.5 tabular-nums">
            <span className="inline-flex items-center gap-1 text-amber-300 font-black text-sm">
              <Star className="w-4 h-4 fill-amber-400 text-amber-300" />
              {score}
            </span>
            <span className="text-white/25">|</span>
            <span className="inline-flex items-center gap-1 text-sky-300 font-black text-xs sm:text-sm">
              <Gauge className="w-3.5 h-3.5" />
              {speedHud}
            </span>
            {coinsCollected > 0 && (
              <span className="hidden sm:inline-flex items-center gap-0.5 text-yellow-200 font-bold text-xs">
                <Zap className="w-3.5 h-3.5 fill-yellow-300 text-yellow-300" />
                {coinsCollected}
              </span>
            )}
            {streak >= 2 && (
              <span className="inline-flex items-center gap-0.5 text-orange-300 font-black text-xs gs-combo-pop">
                <Flame className="w-3.5 h-3.5 fill-orange-400" />
                x{streak}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              vibrate(12);
              updatePrefs({ mode: nextCtrlMode(prefs.mode) });
            }}
            aria-label="Ganti mode kontrol"
            className="pointer-events-auto gs-arcade-badge rounded-2xl h-11 px-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold active:scale-95 transition-transform"
          >
            {prefs.mode === 'joystick' ? <Joystick className="w-4 h-4" /> : <Hand className="w-4 h-4" />}
            <span className="hidden sm:inline">{prefs.mode === 'flick' ? 'Jentik' : prefs.mode === 'joystick' ? 'Joystick' : 'Tombol'}</span>
          </button>
          <div className="gs-arcade-badge rounded-2xl px-2.5 py-2 text-xs font-mono font-bold tabular-nums">
            {formatClock(elapsedSec)}
          </div>
          <button
            type="button"
            disabled={phase !== 'racing'}
            onClick={() => setPaused(p => !p)}
            aria-label={paused ? 'Lanjutkan' : 'Jeda'}
            className="pointer-events-auto gs-arcade-badge w-11 h-11 rounded-2xl flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
          >
            {paused ? <Play className="w-5 h-5 fill-white" /> : <Pause className="w-5 h-5 fill-white" />}
          </button>
        </div>
      </div>

      {phase === 'racing' && (
        <div className="pointer-events-none relative z-10 mx-auto mt-1.5 px-3 w-full max-w-md flex flex-col items-center gap-1">
          <div className="gs-arcade-badge rounded-2xl px-3 py-1.5 flex items-center gap-2 w-full">
            <span
              className="text-[10px] font-black shrink-0 px-1.5 py-0.5 rounded-md bg-white/10"
              style={{ color: currentZone.accent }}
            >
              Z{currentZoneIdx + 1} · {currentZone.name}
            </span>
            <div className="relative flex-1 h-2 rounded-full bg-white/15">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
              {checkpointZs.map((cz, i) => {
                const posPct = Math.round((cz / trackLength) * 100);
                const passed = triggeredIdsRef.current.has(missions[i].id);
                return (
                  <span
                    key={`dot-${i}`}
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border ${
                      passed ? 'bg-emerald-400 border-white' : 'bg-slate-900 border-amber-300'
                    }`}
                    style={{ left: `${posPct}%` }}
                  />
                );
              })}
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-amber-400 shadow-md transition-all duration-150"
                style={{ left: `${progressPct}%` }}
              />
            </div>
            <Flag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-[11px] font-black text-white tabular-nums shrink-0">{progressPct}%</span>
          </div>

          {zoneBanner && (
            <div
              className="gs-arcade-badge rounded-2xl px-3.5 py-1.5 text-center gs-pop border-2"
              style={{ borderColor: zoneBanner.accent }}
            >
              <p className="text-[11px] font-black tracking-wide" style={{ color: zoneBanner.accent }}>
                ZONA {zoneBanner.index + 1} · {zoneBanner.name.toUpperCase()}
              </p>
              <p className="text-[10px] font-semibold text-white/90">{zoneBanner.subtitle}</p>
            </div>
          )}

          {driveToast && (
            <div
              className={`rounded-2xl px-3.5 py-1.5 text-center shadow-lg border gs-pop ${
                driveToast.ok
                  ? 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
                  : 'bg-amber-950/90 border-amber-400 text-amber-100'
              }`}
            >
              <p className="text-[11px] font-black">{driveToast.title}</p>
              {driveToast.detail && <p className="text-[10px] font-medium opacity-90 line-clamp-1">{driveToast.detail}</p>}
            </div>
          )}

          {approachMission && (
            <div className="w-full rounded-2xl bg-slate-950/88 border-2 border-sky-400 px-3 py-2 shadow-xl gs-pop">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black text-sky-300 shrink-0">
                  GERBANG CP {approachMission.index + 1}
                </span>
                {nextCpInfo && (
                  <span className="text-[10px] font-black text-amber-300 tabular-nums shrink-0">
                    {nextCpInfo.distMeters} m
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-extrabold text-white leading-snug line-clamp-2">
                {approachMission.mission.prompt}
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {approachMission.isTwoChoice ? (
                  <>
                    <span className="rounded-lg bg-sky-700/90 px-1.5 py-1 text-[10px] font-bold text-white truncate text-center">
                      A: {approachMission.mission.options[0]}
                    </span>
                    <span className="rounded-lg bg-slate-800/90 px-1.5 py-1 text-[10px] font-bold text-slate-300 text-center">
                      ← Pilih →
                    </span>
                    <span className="rounded-lg bg-emerald-700/90 px-1.5 py-1 text-[10px] font-bold text-white truncate text-center">
                      B: {approachMission.mission.options[1]}
                    </span>
                  </>
                ) : (
                  approachMission.mission.options.slice(0, 3).map((opt, idx) => (
                    <span
                      key={idx}
                      className={`rounded-lg px-1.5 py-1 text-[10px] font-bold text-white truncate text-center ${
                        idx === 0 ? 'bg-sky-700/90' : idx === 1 ? 'bg-violet-700/90' : 'bg-emerald-700/90'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}: {opt}
                    </span>
                  ))
                )}
              </div>
            </div>
          )}

          {!approachMission && !zoneBanner && nextCpInfo && nextCpInfo.approaching && (
            <span className="gs-arcade-badge rounded-full px-2.5 py-0.5 text-[10px] font-black text-amber-200 tabular-nums gs-pop">
              Gerbang CP {nextCpInfo.index} · {nextCpInfo.distMeters} m
            </span>
          )}
        </div>
      )}

      {phase === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div
            key={countdownNum}
            className="gs-race-countdown rounded-3xl bg-slate-950/88 border-4 border-amber-400 px-10 py-6 text-center shadow-2xl"
          >
            <p className="text-xs font-black text-amber-300">Siap di garis start</p>
            <p className="text-6xl font-black text-white mt-1 tabular-nums">
              {countdownNum > 0 ? countdownNum : 'GAS!'}
            </p>
          </div>
        </div>
      )}

      {phase === 'ready' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-slate-900/92 border-2 border-white/25 p-5 shadow-2xl gs-pop space-y-4 text-center text-white">
            <div>
              <p className="text-xs font-bold text-amber-300">Balapan Edukasi Arcade</p>
              <h3 className="text-xl font-extrabold text-white mt-0.5">{game.title}</h3>
              <p className="text-xs text-slate-300 mt-1">
                Tahan tombol GAS untuk melaju, kumpulkan bintang Turbo, hindari rintangan, dan taklukkan {missions.length} gerbang kuis.
              </p>
            </div>

            <div className="flex justify-center">
              <canvas
                ref={previewCanvasRef}
                width={160}
                height={112}
                className="w-[160px] h-[112px] rounded-2xl bg-slate-800/80 border border-white/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {VEHICLE_OPTIONS.map(v => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVehicle(v.id)}
                  className={`rounded-2xl border-2 px-3 py-2.5 text-sm font-bold flex items-center gap-2 min-h-[46px] transition-all ${
                    vehicle === v.id
                      ? 'border-amber-400 bg-amber-400/20 text-white shadow-xs'
                      : 'border-white/15 bg-white/5 text-slate-200'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full shrink-0 border border-white/40" style={{ background: v.color }} />
                  <span className="truncate">{v.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5 text-left">
              <span className="block text-[11px] font-bold text-slate-300">Panjang Lintasan (5 Zona)</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRaceLengthMode('short')}
                  className={`rounded-xl border-2 px-3 py-2 text-xs font-black min-h-[44px] transition-all ${
                    raceLengthMode === 'short'
                      ? 'border-sky-400 bg-sky-400/20 text-white'
                      : 'border-white/15 bg-white/5 text-slate-200'
                  }`}
                >
                  Singkat
                </button>
                <button
                  type="button"
                  onClick={() => setRaceLengthMode('long')}
                  className={`rounded-xl border-2 px-3 py-2 text-xs font-black min-h-[44px] transition-all ${
                    raceLengthMode === 'long'
                      ? 'border-amber-400 bg-amber-400/20 text-white'
                      : 'border-white/15 bg-white/5 text-slate-200'
                  }`}
                >
                  Panjang (~110 dtk)
                </button>
              </div>
            </div>

            {onDifficultyChange && (
              <div className="rounded-2xl bg-white/95 text-[#080b14] p-3 text-left">
                <DifficultySelector value={difficulty} onChange={onDifficultyChange} genre="quiz-racing" compact />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                speedRef.current = 0;
                zoneIdxRef.current = 0;
                setCurrentZoneIdx(0);
                showZoneBanner(0);
                setPhase('countdown');
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 border-b-4 border-orange-800 text-sm font-black min-h-[50px] inline-flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Mulai Balapan</span>
            </button>
          </div>
        </div>
      )}

      {phase === 'racing' && (
        <div
          className={`pointer-events-none relative z-10 mt-auto flex items-end justify-between gap-3 gs-safe-bottom ${
            paused ? 'opacity-25' : 'opacity-100'
          }`}
        >
          {prefs.mode === 'buttons' ? (
            <div className={`gs-ctrl-rocker ${paused ? '' : 'pointer-events-auto'}`}>
              <button
                type="button"
                aria-label="Pindah jalur kiri"
                onPointerDown={() => {
                  vibrate(8);
                  shiftLane(-1);
                }}
                className={`gs-ctrl-btn ${sz.move}`}
              >
                <ArrowLeft className="w-7 h-7" />
                <span className="text-[9px] font-bold opacity-90 leading-none">Kiri</span>
              </button>
              <button
                type="button"
                aria-label="Pindah jalur kanan"
                onPointerDown={() => {
                  vibrate(8);
                  shiftLane(1);
                }}
                className={`gs-ctrl-btn ${sz.move}`}
              >
                <ArrowRight className="w-7 h-7" />
                <span className="text-[9px] font-bold opacity-90 leading-none">Kanan</span>
              </button>
            </div>
          ) : (
            <div className="gs-flick-hint-bar rounded-2xl px-3.5 py-2 text-[11px] sm:text-xs font-bold inline-flex items-center gap-2 max-w-[60vw]">
              {prefs.mode === 'joystick' ? <Joystick className="w-4 h-4 text-emerald-300 shrink-0" /> : <Hand className="w-4 h-4 text-amber-300 shrink-0" />}
              <span className="truncate">{prefs.mode === 'joystick' ? 'Tahan GAS · Joystick bebas · Belok tajam = Drift' : 'Tahan GAS · ← Geser jalur → · ↑ Turbo'}</span>
            </div>
          )}

          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              aria-label="Rem, tahan untuk memperlambat"
              aria-pressed={brakeOn}
              onPointerDown={e => {
                e.preventDefault();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                if (paused) return;
                brakeRef.current = true;
                setBrakeOn(true);
                vibrate(8);
              }}
              onPointerUp={() => {
                brakeRef.current = false;
                setBrakeOn(false);
              }}
              onPointerCancel={() => {
                brakeRef.current = false;
                setBrakeOn(false);
              }}
              onLostPointerCapture={() => {
                brakeRef.current = false;
                setBrakeOn(false);
              }}
              onContextMenu={e => e.preventDefault()}
              style={{ touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
              className={`pointer-events-auto h-[40px] [@media(max-height:480px)]:h-[34px] min-w-[132px] px-5 rounded-2xl border-b-4 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 select-none transition-all ${
                brakeOn
                  ? 'translate-y-0.5 border-b-2 border-rose-900 bg-gradient-to-b from-rose-400 to-rose-600 shadow-[0_0_18px_rgba(244,63,94,0.55)]'
                  : 'border-rose-900 bg-gradient-to-b from-rose-500 to-rose-700 shadow-lg'
              }`}
            >
              <span className="tracking-wider">REM</span>
            </button>
            <button
              type="button"
              aria-label="Gas, tahan untuk melaju"
              aria-pressed={gasOn}
              onPointerDown={e => {
                e.preventDefault();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                if (paused) return;
                gasRef.current = true;
                setGasOn(true);
                vibrate(8);
              }}
              onPointerUp={() => {
                gasRef.current = false;
                setGasOn(false);
              }}
              onPointerCancel={() => {
                gasRef.current = false;
                setGasOn(false);
              }}
              onLostPointerCapture={() => {
                gasRef.current = false;
                setGasOn(false);
              }}
              onContextMenu={e => e.preventDefault()}
              style={{ touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
              className={`pointer-events-auto h-[84px] [@media(max-height:480px)]:h-[56px] min-w-[132px] px-5 rounded-2xl border-b-4 text-white font-black text-sm inline-flex flex-col items-center justify-center gap-0.5 transition-transform ${
                gasOn
                  ? 'translate-y-0.5 border-b-2 border-emerald-900 bg-gradient-to-b from-emerald-300 to-emerald-500 shadow-[0_0_24px_rgba(52,211,153,0.65)]'
                  : 'border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 shadow-lg'
              }`}
            >
              <ChevronsUp className="w-7 h-7" />
              <span className="tracking-wider">GAS</span>
            </button>
          <button
            type="button"
            disabled={fullCharges <= 0}
            onPointerDown={() => activateTurbo()}
            className={`pointer-events-auto gs-ctrl-btn h-[60px] [@media(max-height:480px)]:h-[48px] px-5 gap-1 text-xs font-black disabled:opacity-45 min-w-[132px] ${
              fullCharges > 0 ? 'gs-ctrl-action gs-turbo-ready' : ''
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Zap className="w-4 h-4 fill-white" />
              <span>Turbo ({fullCharges})</span>
            </span>
            <span className="w-20 h-2 rounded-full bg-black/35 overflow-hidden border border-white/30">
              <span
                className="block h-full bg-gradient-to-r from-yellow-200 to-amber-300 transition-all duration-150"
                style={{ width: `${Math.min(100, Math.round((boostCharge / 3) * 100))}%` }}
              />
            </span>
          </button>
          </div>
        </div>
      )}

      {phase === 'racing' && !paused && !gasOn && speedHud < 6 && (
        <div className="pointer-events-none absolute inset-x-0 top-[58%] z-10 flex justify-center px-4">
          <div className="gs-flick-hint-bar rounded-2xl px-4 py-2 text-xs sm:text-sm font-black inline-flex items-center gap-2 gs-pop">
            <ChevronsUp className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Tahan GAS (atau tombol ↑ / W) untuk melaju</span>
          </div>
        </div>
      )}

      {phase === 'quiz' && activeMission && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/72 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-white border-4 border-sky-400 p-4 sm:p-6 shadow-2xl my-auto gs-pop">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#0369a1]">
                Checkpoint {answeredCount + 1}/{missions.length} · +{activeMission.points} poin
              </span>
              {streak >= 2 && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 bg-amber-100 rounded-lg px-2 py-0.5">
                  <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
                  x{streak}
                </span>
              )}
            </div>
            <p className="mt-2 text-base sm:text-lg font-extrabold text-[#080b14] leading-snug">
              {activeMission.prompt}
            </p>
            <BantuSoal misi={activeMission} terjawab={Boolean(feedback) || submitting} />
            {submitError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {submitError}
              </div>
            )}
            <div className="mt-4 grid gap-2">
              {activeMission.options.map((opt, idx) => {
                const chosen = pickedIndex === idx;
                const isCorrect = feedback ? idx === feedback.correctIndex : false;
                let style = 'bg-slate-50 border-slate-200 border-b-4 hover:border-sky-400 text-[#080b14]';
                if (feedback) {
                  if (feedback.correct && isCorrect) style = 'bg-emerald-50 border-emerald-600 border-b-4 text-emerald-950';
                  else if (chosen && !feedback.correct) style = 'bg-amber-50 border-amber-600 border-b-4 text-amber-950 gs-shake-soft';
                  else style = 'bg-zinc-50 border-[#e5e0da] text-zinc-600';
                }
                return (
                  <button
                    key={`${activeMission.id}-${idx}`}
                    type="button"
                    disabled={Boolean(feedback) || submitting}
                    onClick={() => handleChoose(idx)}
                    className={`w-full text-left rounded-2xl border-2 px-3.5 py-3 min-h-[52px] text-sm sm:text-base font-bold flex items-center justify-between gap-2 transition-colors ${style}`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0">
                        {OPTION_LETTERS[idx] || idx + 1}
                      </span>
                      <span className="break-words">{opt}</span>
                    </span>
                    {feedback && feedback.correct && isCorrect && (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Boost!
                      </span>
                    )}
                    {feedback && chosen && !feedback.correct && (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 shrink-0">
                        <XCircle className="w-4 h-4" />
                        Belum tepat
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {feedback && (
              <div className={`mt-4 rounded-2xl border p-3 text-sm text-[#080b14] ${
                feedback.correct ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
              }`}>
                <p className="font-extrabold">
                  {feedback.correct
                    ? `Turbo aktif! (+${feedback.pointsEarned} poin & +1 Turbo)`
                    : 'Gerbang terkunci! Kendaraan melambat — pulihkan pemahaman dulu untuk membuka jalur.'}
                </p>
                {bahas && <p className="mt-1 text-zinc-700">{bahas}</p>}
              </div>
            )}
            {feedback && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={continueRace}
                  className="gs-btn-primary px-6 py-2.5 text-sm font-extrabold min-h-[44px]"
                >
                  {feedback.correct ? 'Lanjut Balapan' : 'Periksa konsep dasar'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {paused && phase === 'racing' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/68 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold text-[#0369a1]">Balapan dijeda</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5 truncate">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-0.5">
                {mode === 'class' ? `Ruang ${roomCode || ''}` : 'Single Player'} · {playerName} · {diffOption.label}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="gs-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-1.5 min-h-[44px]"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Lanjutkan</span>
            </button>
            <div className="gs-sand p-3.5 space-y-3 text-sm">
              <div className="space-y-1.5">
                <ControlModeSwitch flickHint="Tahan tombol GAS agar melaju. Geser kiri/kanan untuk pindah jalur, geser ke atas untuk Turbo, atau ketuk sisi layar." buttonsHint="Tahan GAS agar melaju. Tombol panah kiri/kanan dan tombol Turbo di bawah layar." joystickHint="Sentuh dan geser kiri/kanan di mana saja untuk mengemudi bebas, tarik ke atas untuk Turbo. Lepas jari: kendaraan meluncur dan berhenti di tempat. Belok tajam sambil melaju untuk drift, lepas sebelum terlalu lama agar Turbo terisi." />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-zinc-700">
                  Kualitas Grafis{gfxPref === 'auto' ? ` · otomatis: ${GFX_LABEL[gfxLevel]}` : ''}
                </div>
                <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Kualitas grafis">
                  {(['auto', 'low', 'medium', 'high'] as GfxPref[]).map(opt => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={gfxPref === opt}
                      onClick={() => {
                        setGfxPref(opt);
                        saveGfxPref(opt);
                      }}
                      className={`${gfxPref === opt ? 'gs-btn-primary' : 'gs-btn-secondary'} px-1 py-1.5 text-[11px] min-h-[38px]`}
                    >
                      {GFX_LABEL[opt]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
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
                  <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    Efek Suara
                  </span>
                  <button type="button" onClick={onToggleMute} className="gs-btn-secondary px-3 py-1.5 text-xs min-h-[38px]">
                    {muted ? 'Mati' : 'Aktif'}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs text-zinc-600">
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
                    className="flex-1 accent-[#0369a1]"
                  />
                  <span className="w-9 text-right tabular-nums font-semibold">{muted ? '0%' : `${volume}%`}</span>
                </label>
              </div>
            </div>
            <div className="flex gap-2">
              {allowRestart && bolehMainUlang() && (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="gs-btn-secondary flex-1 py-2.5 text-sm inline-flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi</span>
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-danger flex-1 py-2.5 text-sm min-h-[44px]">
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'finished' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/72 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-white border border-[#e5e0da] p-5 sm:p-6 text-center shadow-2xl gs-pop">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-7 h-7" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {[1, 2, 3].map(n => (
                <Star
                  key={n}
                  className={`w-7 h-7 ${n <= ratingStars ? 'text-amber-400 fill-amber-400 gs-combo-pop' : 'text-zinc-300'}`}
                />
              ))}
            </div>
            <p className="mt-2 text-xs font-extrabold text-emerald-700">
              {finishPlace} · Garis finis tercapai!
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-[#080b14]">{game.title}</h3>
            <p className="mt-0.5 text-sm text-zinc-600">{playerName}</p>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
              <div className="gs-sand p-2.5">
                <span className="block text-[11px] text-zinc-600">Skor</span>
                <span className="block text-lg font-extrabold text-[#0369a1]">{score}</span>
              </div>
              <div className="gs-sand p-2.5">
                <span className="block text-[11px] text-zinc-600">Akurasi</span>
                <span className="block text-lg font-extrabold text-[#080b14]">{accuracy}%</span>
              </div>
              <div className="gs-sand p-2.5">
                <span className="block text-[11px] text-zinc-600">Bintang</span>
                <span className="block text-lg font-extrabold text-amber-600">{coinsCollected}</span>
              </div>
              <div className="gs-sand p-2.5">
                <span className="block text-[11px] text-zinc-600">Waktu</span>
                <span className="block text-lg font-extrabold text-[#080b14]">{formatClock(elapsedSec)}</span>
              </div>
            </div>
            <div className="mt-3 gs-sand p-3 text-left text-xs space-y-1.5">
              {aturanAktif().bonusCepat && <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-zinc-800">Target waktu</span>
                <span
                  className={`font-extrabold ${
                    raceMedal === 'gold' ? 'text-amber-600' : raceMedal === 'silver' ? 'text-slate-600' : raceMedal === 'bronze' ? 'text-orange-700' : 'text-zinc-500'
                  }`}
                >
                  {MEDAL_LABEL[raceMedal]}
                </span>
              </div>}
              {aturanAktif().bonusCepat && <p className="text-[11px] text-zinc-600">
                Emas ≤ {formatRaceClock(raceTargets.goldSec)} · Perak ≤ {formatRaceClock(raceTargets.silverSec)} · Perunggu ≤ {formatRaceClock(raceTargets.bronzeSec)}
              </p>}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-[11px] text-zinc-700 tabular-nums">
                <span>Drift sempurna: <b>{raceStats.perfectDrifts}</b>/{raceStats.drifts}</span>
                <span>Near miss: <b>{raceStats.nearMisses}</b></span>
                <span>Bintang data: <b>{raceStats.bonusRoute}</b></span>
                <span>Boss: <b>{raceStats.bossBeaten ? 'Dikalahkan' : 'Belum disalip'}</b></span>
              </div>
            </div>
            <div className="mt-4">
              <DualXpBadge />
            </div>
            <RingkasanPemain gameId={game.id} misi={missions} />
            <div className="mt-5 flex flex-col sm:flex-row gap-2">
              {allowRestart && bolehMainUlang() && (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="gs-btn-secondary flex-1 py-2.5 text-sm min-h-[44px]"
                >
                  Balapan lagi
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-primary flex-1 py-2.5 text-sm min-h-[44px]">
                {exitLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {recoveryMission && (
        <RecoveryChallengePanel
          gameId={game.id}
          missedMission={recoveryMission}
          allMissions={missions}
          periksaUlang={onSubmitAnswer ? (id, i) => onSubmitAnswer(id, i, true) : undefined}
          contextLabel={recoveryGateIdx >= 0 ? `Momentum ditahan · Gerbang ${recoveryGateIdx + 1}` : 'Momentum ditahan'}
          onRecovered={() => {
            const recoveredId = recoveryMission.id;
            gateOutcomeRef.current.set(recoveredId, 'ok');
            pendingGatePulseRef.current = recoveredId;
            recoveryTargetDistRef.current = null;
            boostTimerRef.current = 1.65;
            slowTimerRef.current = 0;
            sound.boost();
            setRecoveryMission(null);
            setRecoveryGateIdx(-1);
            showDriveToast(true, 'Momentum Pulih!', 'Pemahaman diperkuat. Turbo aktif lagi.');
            if (onSubmitAnswer) {
              const nextDone = answeredRef.current + 1;
              answeredRef.current = nextDone;
              setAnsweredCount(nextDone);
            }
          }}
        />
      )}
    </div>
  );
}
