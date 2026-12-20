import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { buzz, sound } from '../audio';
import { useControlPrefs } from '../controls';
import { ControlModeSwitch } from './ControlModeSwitch';
import { getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { DifficultySelector } from './DifficultySelector';
import { VEHICLE_OPTIONS } from '../templates';
import { drawRaceVehicle2D } from '../characterRenderer';
import { maxScoreOfGame } from '../storage';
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
  onSubmitAnswer?: (missionId: string, answerIndex: number) => Promise<AnswerFeedback>;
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
  passed?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  size: number;
  color: string;
  rot: number;
  spin: number;
  kind: 'spark' | 'chip';
  road: boolean;
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

const MAX_PARTICLES = 320;

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

function formatClock(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const missions = game.config.missions;
  const allowRestart = !onSubmitAnswer;
  const maxScore = maxScoreOfGame(game.config);
  const trackLength = Math.max(1800, (missions.length + 1) * 520);
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);

  const [vehicle, setVehicle] = useState<RaceVehicle>(game.config.raceVehicle || 'mobil');
  const [phase, setPhase] = useState<'ready' | 'countdown' | 'racing' | 'quiz' | 'finished'>('ready');
  const [combo, setCombo] = useState(0);
  const [ctrl] = useControlPrefs();
  const flick = ctrl.mode === 'flick';
  const [showHint, setShowHint] = useState(true);
  const reduceMotion = useMemo(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (holdPause) setPaused(true);
  }, [holdPause]);
  const [score, setScore] = useState(initialProgress?.score || 0);
  const [correctCount, setCorrectCount] = useState(initialProgress?.correctCount || 0);
  const [wrongCount, setWrongCount] = useState(initialProgress?.wrongCount || 0);
  const [answeredCount, setAnsweredCount] = useState(initialProgress?.answeredIds.length || 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [boostCharge, setBoostCharge] = useState(1);
  const [speedHud, setSpeedHud] = useState(0);

  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const laneRef = useRef(1);
  const laneVisualRef = useRef(1);
  const distRef = useRef(0);
  const speedRef = useRef(210);
  const boostTimerRef = useRef(0);
  const slowTimerRef = useRef(0);
  const triggeredIdsRef = useRef<Set<string>>(new Set(initialProgress?.answeredIds || []));
  const obstaclesRef = useRef<Obstacle[]>([]);
  const completedRef = useRef(false);
  const particlesRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatText[]>([]);
  const shakeRef = useRef(0);
  const flashRef = useRef<{ color: string; a: number }>({ color: '255, 255, 255', a: 0 });
  const countdownRef = useRef(3.2);
  const goTimerRef = useRef(0);
  const clockRef = useRef(0);
  const laneChangeRef = useRef<{ from: number; at: number }>({ from: 1, at: -10 });
  const finishTimerRef = useRef<number | null>(null);
  const comboRef = useRef(0);
  const geomRef = useRef({ w: 1280, h: 720, roadLeft: 0, laneW: 100, playerY: 500, unit: 1 });
  const gestureRef = useRef<{ id: number; x: number; y: number; t: number; moved: boolean } | null>(null);

  function pushParticle(p: Particle) {
    const list = particlesRef.current;
    if (list.length >= MAX_PARTICLES) list.shift();
    list.push(p);
  }

  function spawnDebris(x: number, y: number, unit: number) {
    if (reduceMotion) return;
    for (let i = 0; i < 16; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const sp = (180 + Math.random() * 260) * unit;
      pushParticle({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 900 * unit, life: 0.9, max: 0.9, size: (6 + Math.random() * 7) * unit, color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fb923c' : '#ea580c', rot: Math.random() * 6, spin: (Math.random() - 0.5) * 16, kind: 'chip', road: true });
    }
  }

  function spawnSparks(x: number, y: number, unit: number, n: number, colors: string[]) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = (90 + Math.random() * 220) * unit;
      pushParticle({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 120 * unit, life: 0.6 + Math.random() * 0.4, max: 1, size: (3 + Math.random() * 3) * unit, color: colors[i % colors.length], rot: 0, spin: 0, kind: 'spark', road: false });
    }
  }

  function spawnExhaust(x: number, y: number, unit: number, hot: boolean) {
    if (reduceMotion) return;
    pushParticle({ x: x + (Math.random() - 0.5) * 14 * unit, y: y + 40 * unit, vx: (Math.random() - 0.5) * 40 * unit, vy: (120 + Math.random() * 120) * unit, g: 0, life: hot ? 0.45 : 0.35, max: hot ? 0.45 : 0.35, size: (hot ? 5 : 3.5) * unit * (0.7 + Math.random() * 0.6), color: hot ? (Math.random() < 0.5 ? '#fde047' : '#fb923c') : 'rgba(226, 232, 240, 0.8)', rot: 0, spin: 0, kind: 'spark', road: false });
  }

  function spawnConfetti(w: number, h: number, unit: number, n: number) {
    if (reduceMotion) return;
    const cols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80', '#ffffff', '#fb923c'];
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      const ang = fromLeft ? -Math.PI / 3 - Math.random() * 0.5 : -Math.PI * 2 / 3 + Math.random() * 0.5;
      const sp = (500 + Math.random() * 500) * unit;
      pushParticle({ x: fromLeft ? w * 0.05 : w * 0.95, y: h * 0.9, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 520 * unit, life: 2.4, max: 2.4, size: (7 + Math.random() * 6) * unit, color: cols[i % cols.length], rot: Math.random() * 6, spin: (Math.random() - 0.5) * 14, kind: 'chip', road: false });
    }
  }

  function addFloat(text: string, x: number, y: number, color: string, size: number, life = 1.2) {
    floatsRef.current.push({ text, x, y, life, max: life, color, size });
    if (floatsRef.current.length > 12) floatsRef.current.shift();
  }

  useEffect(() => () => {
    if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
  }, []);

  useEffect(() => {
    if (phase !== 'racing' || !showHint) return;
    const id = window.setTimeout(() => setShowHint(false), 4500);
    return () => window.clearTimeout(id);
  }, [phase, showHint]);
  const stateRef = useRef({ phase, paused, vehicle, avatarId, boostCharge, diffProfile });
  stateRef.current = { phase, paused, vehicle, avatarId, boostCharge, diffProfile };

  const checkpointZs = missions.map((_, i) => Math.round(((i + 1) / (missions.length + 1)) * trackLength));

  function seedObstacles(step = diffProfile.quizRacing.obstacleStep) {
    const obs: Obstacle[] = [];
    for (let z = 280; z < trackLength - 180; z += step) {
      const nearGate = checkpointZs.some(gz => Math.abs(gz - z) < 95);
      if (nearGate) continue;
      obs.push({ lane: Math.floor(Math.random() * 3), z, hit: false });
    }
    obstaclesRef.current = obs;
  }

  useEffect(() => {
    seedObstacles(diffProfile.quizRacing.obstacleStep);
  }, [game.id, diffProfile.quizRacing.obstacleStep]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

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
      else if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        activateTurbo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, paused, feedback, boostCharge]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    let animTime = 0;
    let prevLaneVisual = laneVisualRef.current;
    let lastCount = 4;
    let zoom = 1;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const rnd = (n: number) => {
      const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };

    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
      last = ts;
      animTime += dt;
      clockRef.current = animTime;
      const st = stateRef.current;
      const raceTune = st.diffProfile.quizRacing;
      const w = canvas.width || 1280;
      const h = canvas.height || 720;
      const roadW = Math.min(w * 0.86, Math.max(300, h * 0.78));
      const roadLeft = (w - roadW) / 2;
      const laneW = roadW / 3;
      const playerY = h * 0.72;
      const pxPerUnit = Math.max(0.85, h / 640);
      const unit = Math.max(1, h / 720);
      geomRef.current = { w, h, roadLeft, laneW, playerY, unit };
      let scrollPx = 0;

      if (st.phase === 'countdown' && !st.paused) {
        countdownRef.current -= dt;
        const n = Math.ceil(countdownRef.current - 0.2);
        if (n !== lastCount && n >= 1 && n <= 3) {
          lastCount = n;
          sound.pick();
          buzz(15);
        }
        if (countdownRef.current <= 0.2 && lastCount !== 0) {
          lastCount = 0;
          goTimerRef.current = 0.8;
          sound.boost();
          buzz([20, 30, 40]);
          boostTimerRef.current = 0.6;
          setPhase('racing');
        }
        if (Math.random() < 0.6) spawnExhaust(roadLeft + laneW * (laneVisualRef.current + 0.5), playerY, unit, false);
      }

      if (st.phase === 'racing' && !st.paused) {
        if (boostTimerRef.current > 0) boostTimerRef.current = Math.max(0, boostTimerRef.current - dt);
        if (slowTimerRef.current > 0) slowTimerRef.current = Math.max(0, slowTimerRef.current - dt);

        const targetSpeed = boostTimerRef.current > 0 ? raceTune.boostSpeed : slowTimerRef.current > 0 ? raceTune.slowSpeed : raceTune.cruiseSpeed;
        speedRef.current += (targetSpeed - speedRef.current) * Math.min(1, dt * 6);
        const step = speedRef.current * dt;
        distRef.current += step;
        scrollPx = step * pxPerUnit;
        laneVisualRef.current += (laneRef.current - laneVisualRef.current) * Math.min(1, dt * 14);

        for (const ob of obstaclesRef.current) {
          if (ob.hit) continue;
          const rel = ob.z - distRef.current;
          if (Math.abs(rel) < 26 && Math.round(laneVisualRef.current) === ob.lane) {
            ob.hit = true;
            slowTimerRef.current = raceTune.slowDuration;
            sound.wrong();
            const ox = roadLeft + laneW * (ob.lane + 0.5);
            const oy = playerY - rel * pxPerUnit;
            spawnDebris(ox, oy, unit);
            shakeRef.current = Math.max(shakeRef.current, 0.55);
            flashRef.current = { color: '239, 68, 68', a: 0.32 };
            addFloat('Aduh!', ox, oy - 30 * unit, '#fecaca', 1.1);
          } else if (!ob.passed && rel < -26) {
            ob.passed = true;
            const lc = laneChangeRef.current;
            if (lc.from === ob.lane && animTime - lc.at < 0.5) {
              const ox = roadLeft + laneW * (ob.lane + 0.5);
              addFloat('Nyaris!', ox, playerY - 50 * unit, '#fde047', 1);
              spawnSparks(roadLeft + laneW * (laneVisualRef.current + 0.5), playerY, unit, 10, ['#fde047', '#ffffff']);
            }
          }
        }

        for (let i = 0; i < missions.length; i++) {
          const m = missions[i];
          if (triggeredIdsRef.current.has(m.id)) continue;
          if (distRef.current >= checkpointZs[i]) {
            triggeredIdsRef.current.add(m.id);
            sound.open();
            buzz(20);
            flashRef.current = { color: '255, 255, 255', a: 0.45 };
            spawnSparks(w / 2, playerY - 20 * unit, unit, 26, ['#7dd3fc', '#ffffff', '#fde047']);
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
          sound.win();
          setProgressPct(100);
          flashRef.current = { color: '255, 255, 255', a: 0.55 };
          spawnConfetti(w, h, unit, 160);
          addFloat('FINISH!', w / 2, h * 0.38, '#fde047', 2.4);
          finishTimerRef.current = window.setTimeout(() => setPhase('finished'), reduceMotion ? 250 : 1500);
        }

        if (boostTimerRef.current > 0 && Math.random() < 0.9) spawnExhaust(roadLeft + laneW * (laneVisualRef.current + 0.5), playerY, unit, true);

        if (ts - lastHud > 120) {
          lastHud = ts;
          setProgressPct(Math.min(100, Math.round((distRef.current / trackLength) * 100)));
          setSpeedHud(Math.round(speedRef.current * 0.45));
        }
      }

      const moving = !st.paused && st.phase !== 'quiz';
      const boosting = boostTimerRef.current > 0;
      zoom += ((boosting && !reduceMotion ? 1.045 : 1) - zoom) * Math.min(1, dt * 4);
      const scroll = distRef.current * pxPerUnit;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      if (shakeRef.current > 0 && !reduceMotion) {
        const mag = shakeRef.current * 16 * unit;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      if (moving) shakeRef.current = Math.max(0, shakeRef.current - dt * 1.6);
      if (zoom !== 1) {
        ctx.translate(w / 2, playerY);
        ctx.scale(zoom, zoom);
        ctx.translate(-w / 2, -playerY);
      }

      const bgG = ctx.createLinearGradient(0, 0, w, 0);
      bgG.addColorStop(0, '#1f9d4d');
      bgG.addColorStop(0.5, '#27ae5a');
      bgG.addColorStop(1, '#1f9d4d');
      ctx.fillStyle = bgG;
      ctx.fillRect(-w * 0.1, -h * 0.1, w * 1.2, h * 1.2);

      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      const grassStripe = scroll % 120;
      for (let y = -120; y < h + 120; y += 120) ctx.fillRect(-w * 0.1, y + grassStripe, w * 1.2, 60);

      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(roadLeft - 18, -h * 0.1, 8, h * 1.2);
      ctx.fillRect(roadLeft + roadW + 10, -h * 0.1, 8, h * 1.2);

      const sideSpace = roadLeft - 34;
      if (sideSpace > 36) {
        const r0 = Math.floor((scroll - h - 160) / 150);
        const r1 = Math.floor((scroll + 160) / 150);
        for (let r = r0; r <= r1; r++) {
          const y = scroll - r * 150 + rnd(r * 3.3) * 40;
          for (const side of [-1, 1]) {
            const seed = r * 2 + (side > 0 ? 1 : 0);
            if (rnd(seed) < 0.18) continue;
            const off = 28 + rnd(seed + 9) * Math.max(0, sideSpace - 56);
            const x = side < 0 ? roadLeft - 30 - off : roadLeft + roadW + 30 + off;
            const size = (16 + rnd(seed + 4) * 12) * unit;
            if (rnd(seed + 2) > 0.3) {
              const sway = Math.sin(animTime * 1.6 + seed) * 1.5 * unit;
              ctx.fillStyle = 'rgba(0,0,0,0.16)';
              ctx.beginPath();
              ctx.ellipse(x + 5, y + size * 0.55, size * 1.05, size * 0.8, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#166534';
              ctx.beginPath();
              ctx.arc(x + sway, y, size, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#22a653';
              ctx.beginPath();
              ctx.arc(x - size * 0.2 + sway, y - size * 0.25, size * 0.7, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(190, 242, 100, 0.35)';
              ctx.beginPath();
              ctx.arc(x - size * 0.35 + sway, y - size * 0.4, size * 0.32, 0, Math.PI * 2);
              ctx.fill();
            } else {
              const cols = ['#fb7185', '#fde047', '#ffffff', '#c4b5fd'];
              for (let k = 0; k < 4; k++) {
                ctx.fillStyle = cols[Math.floor(rnd(seed + k) * cols.length)];
                ctx.beginPath();
                ctx.arc(x + (k - 1.5) * 9 * unit, y + (k % 2) * 8 * unit, 3.2 * unit, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      }

      const roadG = ctx.createLinearGradient(roadLeft, 0, roadLeft + roadW, 0);
      roadG.addColorStop(0, '#2b3646');
      roadG.addColorStop(0.5, '#3b4a5f');
      roadG.addColorStop(1, '#2b3646');
      ctx.fillStyle = roadG;
      ctx.fillRect(roadLeft, -h * 0.1, roadW, h * 1.2);

      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let y = -200; y < h + 200; y += 200) ctx.fillRect(roadLeft, y + (scroll % 200), roadW, 2);

      const curbH = 44;
      const curbOff = scroll % (curbH * 2);
      for (let y = -curbH * 2; y < h + curbH * 2; y += curbH) {
        const isRed = Math.floor((y - curbOff) / curbH) % 2 === 0;
        ctx.fillStyle = isRed ? '#ef4444' : '#f8fafc';
        rr(ctx, roadLeft - 11, y + curbOff, 11, curbH - 1, 3);
        rr(ctx, roadLeft + roadW, y + curbOff, 11, curbH - 1, 3);
      }

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      const dashOff = scroll % 88;
      for (let y = -88; y < h + 88; y += 88) {
        rr(ctx, roadLeft + laneW - 3, y + dashOff, 6, 44, 3);
        rr(ctx, roadLeft + laneW * 2 - 3, y + dashOff, 6, 44, 3);
      }

      const finY = playerY - (trackLength - distRef.current) * pxPerUnit;
      if (finY > -80 && finY < h + 80) {
        const sq = roadW / 12;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 12; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
            ctx.fillRect(roadLeft + c * sq, finY - sq + r * sq, sq, sq);
          }
        }
        ctx.fillStyle = '#e2e8f0';
        rr(ctx, roadLeft - 16, finY - sq - 10, 14, sq * 2 + 20, 6);
        rr(ctx, roadLeft + roadW + 2, finY - sq - 10, 14, sq * 2 + 20, 6);
      }

      for (let i = 0; i < missions.length; i++) {
        const m = missions[i];
        const gy = playerY - (checkpointZs[i] - distRef.current) * pxPerUnit;
        if (gy < -60 || gy > h + 60) continue;
        const done = triggeredIdsRef.current.has(m.id);
        const base = done ? '16, 185, 129' : '56, 189, 248';
        const pulse = done ? 0.5 : 0.45 + Math.sin(animTime * 6) * 0.15;
        const band = ctx.createLinearGradient(0, gy - 26, 0, gy + 26);
        band.addColorStop(0, `rgba(${base}, 0)`);
        band.addColorStop(0.5, `rgba(${base}, ${pulse})`);
        band.addColorStop(1, `rgba(${base}, 0)`);
        ctx.fillStyle = band;
        ctx.fillRect(roadLeft, gy - 26, roadW, 52);
        ctx.strokeStyle = done ? '#6ee7b7' : '#e0f2fe';
        ctx.lineWidth = 3;
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(roadLeft, gy);
        ctx.lineTo(roadLeft + roadW, gy);
        ctx.stroke();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
        const fs = Math.max(13, Math.round(h * 0.025));
        ctx.font = `800 ${fs}px "Plus Jakarta Sans", sans-serif`;
        const label = done ? 'SELESAI' : `CHECKPOINT ${i + 1}`;
        const lw = ctx.measureText(label).width + 28;
        ctx.fillStyle = done ? 'rgba(5, 150, 105, 0.92)' : 'rgba(3, 105, 161, 0.92)';
        rr(ctx, w / 2 - lw / 2, gy - fs * 0.95, lw, fs * 1.9, fs);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, w / 2, gy + 1);
      }

      for (const ob of obstaclesRef.current) {
        if (ob.hit) continue;
        const oy = playerY - (ob.z - distRef.current) * pxPerUnit;
        if (oy < -50 || oy > h + 50) continue;
        const ox = roadLeft + laneW * (ob.lane + 0.5);
        const s = unit;
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(ox + 3 * s, oy + 18 * s, 22 * s, 8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        rr(ctx, ox - 20 * s, oy + 10 * s, 40 * s, 10 * s, 5 * s);
        const cone = ctx.createLinearGradient(ox - 16 * s, 0, ox + 16 * s, 0);
        cone.addColorStop(0, '#fb923c');
        cone.addColorStop(0.5, '#fdba74');
        cone.addColorStop(1, '#ea580c');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(ox - 4 * s, oy - 22 * s);
        ctx.quadraticCurveTo(ox, oy - 27 * s, ox + 4 * s, oy - 22 * s);
        ctx.lineTo(ox + 16 * s, oy + 12 * s);
        ctx.lineTo(ox - 16 * s, oy + 12 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(ox - 9 * s, oy - 5 * s);
        ctx.lineTo(ox + 9 * s, oy - 5 * s);
        ctx.lineTo(ox + 12 * s, oy + 3 * s);
        ctx.lineTo(ox - 12 * s, oy + 3 * s);
        ctx.closePath();
        ctx.fill();
      }

      const vx = roadLeft + laneW * (laneVisualRef.current + 0.5);
      const steerVel = (laneVisualRef.current - prevLaneVisual) / Math.max(0.008, dt);
      prevLaneVisual = laneVisualRef.current;
      const steerClamped = Math.max(-1, Math.min(1, steerVel * 0.24));
      const speedNorm = Math.max(0.15, Math.min(1.4, speedRef.current / Math.max(1, raceTune.cruiseSpeed)));
      const hitFlash = slowTimerRef.current > 0 && Math.floor(animTime * 16) % 2 === 0;

      const lineCount = boosting ? 18 : speedNorm > 0.9 && moving && st.phase === 'racing' ? 6 : 0;
      if (lineCount) {
        ctx.save();
        ctx.strokeStyle = boosting ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2 * unit;
        for (let i = 0; i < lineCount; i++) {
          const sx = (i % 2 === 0 ? roadLeft + ((i * 73 + 29) % Math.max(40, roadW - 16)) + 8 : ((i * 97) % Math.max(40, w)));
          const len = (boosting ? 70 : 36) * unit;
          const sy = ((animTime * (boosting ? 1500 : 900) + i * 130) % (h + 160)) - 80;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + len);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (boosting) {
        const glow = ctx.createRadialGradient(vx, playerY + 30 * unit, 4, vx, playerY + 30 * unit, 90 * unit);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
        glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(vx, playerY + 30 * unit, 90 * unit, 0, Math.PI * 2);
        ctx.fill();
      }

      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if (moving) {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt + (p.road ? scrollPx : 0);
          p.vy += p.g * dt;
          p.rot += p.spin * dt;
        }
        if (p.life <= 0 || p.y > h + 60) {
          parts.splice(i, 1);
          continue;
        }
        const a = Math.max(0, Math.min(1, p.life / p.max));
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        if (p.kind === 'spark') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(vx + (hitFlash ? Math.sin(animTime * 55) * 4 : 0), playerY);
      drawRaceVehicle2D(ctx, {
        vehicle: st.vehicle,
        avatarId: st.avatarId,
        time: animTime,
        steer: steerClamped,
        boosting,
        hitFlash,
        speedNorm,
      });
      ctx.restore();
      ctx.restore();

      if (boosting && !reduceMotion) {
        const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
        vg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        vg.addColorStop(1, 'rgba(14, 165, 233, 0.32)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, w, h);
      }

      const floats = floatsRef.current;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        if (moving || st.phase === 'quiz') f.life -= dt;
        if (f.life <= 0) {
          floats.splice(i, 1);
          continue;
        }
        const t = 1 - f.life / f.max;
        const pop = t < 0.15 ? 0.6 + (t / 0.15) * 0.6 : 1.2 - Math.min(0.2, (t - 0.15) * 0.5);
        const fs = Math.round(26 * unit * f.size * pop);
        ctx.globalAlpha = Math.min(1, f.life / Math.min(0.5, f.max));
        ctx.font = `900 ${fs}px "Plus Jakarta Sans", sans-serif`;
        const fy = f.y - t * 60 * unit;
        const half = ctx.measureText(f.text).width / 2 + 8 * unit;
        const fx = Math.min(w - half, Math.max(half, f.x));
        ctx.lineWidth = Math.max(3, fs * 0.16);
        ctx.strokeStyle = 'rgba(8, 11, 20, 0.85)';
        ctx.strokeText(f.text, fx, fy);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, fx, fy);
      }
      ctx.globalAlpha = 1;

      if (st.phase === 'countdown' || goTimerRef.current > 0) {
        if (goTimerRef.current > 0 && moving) goTimerRef.current = Math.max(0, goTimerRef.current - dt);
        const label = st.phase === 'countdown' ? String(Math.max(1, Math.ceil(countdownRef.current - 0.2))) : 'GO!';
        const frac = st.phase === 'countdown' ? (countdownRef.current - 0.2) % 1 : goTimerRef.current / 0.8;
        const scale = reduceMotion ? 1 : 1 + Math.max(0, frac) * 0.6;
        const fs = Math.round(Math.min(w, h) * 0.2 * scale);
        ctx.globalAlpha = st.phase === 'countdown' ? 1 : Math.min(1, goTimerRef.current / 0.4);
        ctx.font = `900 ${fs}px "Plus Jakarta Sans", sans-serif`;
        ctx.lineWidth = Math.max(4, fs * 0.08);
        ctx.strokeStyle = 'rgba(8, 11, 20, 0.85)';
        ctx.strokeText(label, w / 2, h * 0.42);
        ctx.fillStyle = label === 'GO!' ? '#4ade80' : '#fde047';
        ctx.fillText(label, w / 2, h * 0.42);
        ctx.globalAlpha = 1;
      }

      if (flashRef.current.a > 0) {
        ctx.fillStyle = `rgba(${flashRef.current.color}, ${reduceMotion ? flashRef.current.a * 0.4 : flashRef.current.a})`;
        ctx.fillRect(0, 0, w, h);
        flashRef.current.a = Math.max(0, flashRef.current.a - dt * 1.8);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [game.id, missions.length]);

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
    onProgress?.(snap);
    onComplete(snap, maxScore);
  }, [phase]);

  function shiftLane(delta: -1 | 1) {
    const next = Math.max(0, Math.min(2, laneRef.current + delta));
    if (next === laneRef.current) {
      buzz(8);
      return;
    }
    laneChangeRef.current = { from: laneRef.current, at: clockRef.current };
    laneRef.current = next;
    sound.pick();
  }

  function startCountdown() {
    countdownRef.current = 3.2;
    goTimerRef.current = 0;
    setPhase('countdown');
  }

  function onStagePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!flick || phase !== 'racing' || paused) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    gestureRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  }

  function onStagePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const g = gestureRef.current;
    if (!g || g.id !== e.pointerId || phase !== 'racing' || paused) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) {
      shiftLane(dx > 0 ? 1 : -1);
      g.x = e.clientX;
      g.y = e.clientY;
      g.moved = true;
    } else if (dy < -44 && Math.abs(dy) > Math.abs(dx)) {
      activateTurbo();
      g.x = e.clientX;
      g.y = e.clientY;
      g.moved = true;
    }
  }

  function onStagePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const g = gestureRef.current;
    gestureRef.current = null;
    if (!g || g.id !== e.pointerId || g.moved || phase !== 'racing' || paused) return;
    if (performance.now() - g.t > 350) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (nx < 0.4) shiftLane(-1);
    else if (nx > 0.6) shiftLane(1);
  }

  function activateTurbo() {
    if (phase !== 'racing' || paused || boostCharge <= 0 || boostTimerRef.current > 0) return;
    setBoostCharge(c => Math.max(0, c - 1));
    boostTimerRef.current = 1.9;
    sound.boost();
    buzz(25);
    const g = geomRef.current;
    addFloat('TURBO!', g.roadLeft + g.laneW * (laneRef.current + 0.5), g.playerY - 70 * g.unit, '#fdba74', 1.2, 1);
    flashRef.current = { color: '253, 186, 116', a: 0.18 };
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
    const nextScore = typeof feedback.serverScore === 'number' ? feedback.serverScore : score + feedback.pointsEarned;
    const nextCorrect = correctCount + (feedback.correct ? 1 : 0);
    const nextWrong = wrongCount + (feedback.correct ? 0 : 1);
    const nextDone = answeredCount + 1;
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setWrongCount(nextWrong);
    setAnsweredCount(nextDone);
    const g = geomRef.current;
    const carX = g.roadLeft + g.laneW * (laneRef.current + 0.5);
    if (feedback.correct) {
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      boostTimerRef.current = 2.0 + Math.min(3, nextCombo - 1) * 0.35;
      setBoostCharge(c => Math.min(3, c + 1));
      addFloat(`+${feedback.pointsEarned}`, carX, g.playerY - 60 * g.unit, '#86efac', 1.3);
      if (nextCombo >= 2) addFloat(`COMBO x${nextCombo}`, g.w / 2, g.h * 0.3, '#fde047', 1.6, 1.5);
      spawnSparks(carX, g.playerY, g.unit, 40, ['#fde047', '#86efac', '#7dd3fc', '#ffffff']);
      flashRef.current = { color: '134, 239, 172', a: 0.25 };
    } else {
      comboRef.current = 0;
      setCombo(0);
      slowTimerRef.current = 1.0;
      shakeRef.current = Math.max(shakeRef.current, 0.3);
      addFloat('Pelan dulu...', carX, g.playerY - 60 * g.unit, '#fecaca', 1);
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
    speedRef.current = diffProfile.quizRacing.cruiseSpeed;
    boostTimerRef.current = 0;
    slowTimerRef.current = 0;
    triggeredIdsRef.current.clear();
    seedObstacles(diffProfile.quizRacing.obstacleStep);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setAnsweredCount(0);
    setElapsedSec(0);
    setProgressPct(0);
    setBoostCharge(1);
    setPaused(false);
    setActiveMission(null);
    setFeedback(null);
    particlesRef.current = [];
    floatsRef.current = [];
    comboRef.current = 0;
    setCombo(0);
    if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    finishTimerRef.current = null;
    startCountdown();
  }

  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const ratingStars = accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;

  return (
    <div className="gs-game-stage">
      <canvas
        ref={canvasRef}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onPointerCancel={() => { gestureRef.current = null; }}
        className="gs-game-canvas absolute inset-0 w-full h-full block touch-none select-none"
      />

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
                {game.title}
              </span>
            </div>
          </div>
          <div className="gs-hud-pill rounded-full px-3 py-1.5 inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold w-fit tabular-nums">
            <span>Skor {score}</span>
            <span>{progressPct}%</span>
            <span>{speedHud} km/j</span>
            {flick && <span className="font-extrabold text-orange-300">Turbo {boostCharge}</span>}
            {combo >= 2 && <span className="font-extrabold text-amber-300">Combo x{combo}</span>}
            <span className="text-white/40">·</span>
            <span className="font-bold text-white/95">{diffOption.label}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="gs-hud-pill rounded-full px-3 py-2 text-xs sm:text-sm font-mono font-bold tabular-nums">
            {formatClock(elapsedSec)}
          </div>
          <button
            type="button"
            disabled={phase !== 'racing' && phase !== 'countdown'}
            onClick={() => setPaused(p => !p)}
            aria-label={paused ? 'Lanjutkan' : 'Jeda'}
            className="pointer-events-auto gs-hud-pill w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-40"
          >
            {paused ? <Play className="w-5 h-5 fill-white" /> : <Pause className="w-5 h-5 fill-white" />}
          </button>
        </div>
      </div>

      {phase === 'ready' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm pendek:max-w-3xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 pendek:p-3 shadow-2xl gs-pop text-center pendek:grid pendek:grid-cols-2 pendek:gap-4 pendek:items-start">
            <div className="space-y-4 pendek:space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#c2410c]">Quiz Racing</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-1">
                Pilih kendaraan, hindari rintangan di 3 jalur, dan jawab checkpoint untuk mendapat turbo boost.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {VEHICLE_OPTIONS.map(v => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVehicle(v.id)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold flex items-center gap-2 ${
                    vehicle === v.id
                      ? 'border-[#0369a1] bg-sky-50 text-[#080b14]'
                      : 'border-[#e5e0da] bg-white text-zinc-700'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full shrink-0" style={{ background: v.color }} />
                  <span className="truncate">{v.label}</span>
                </button>
              ))}
            </div>
            </div>
            <div className="space-y-4 pendek:space-y-3 mt-4 pendek:mt-0">
            {onDifficultyChange && (
              <div className="gs-sand p-3 text-left">
                <DifficultySelector
                  value={difficulty}
                  onChange={onDifficultyChange}
                  genre="quiz-racing"
                  compact
                />
              </div>
            )}
            <div className="gs-sand p-3">
              <ControlModeSwitch flickHint="Geser kiri/kanan di mana saja untuk pindah jalur, geser ke atas untuk Turbo, atau ketuk sisi layar." buttonsHint="Tombol panah kiri/kanan dan tombol Turbo di bawah layar." />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onExit} className="gs-btn-secondary flex-1 py-2.5 text-sm">Kembali</button>
              <button type="button" onClick={startCountdown} className="gs-btn-primary flex-[2] py-2.5 text-sm">
                Mulai Balapan
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      {flick && (phase === 'countdown' || (phase === 'racing' && showHint)) && (
        <div className="pointer-events-none absolute inset-x-0 top-28 sm:top-32 z-10 flex justify-center px-4">
          <p className="gs-hud-pill rounded-full px-4 py-2 text-xs sm:text-sm font-semibold text-center">Geser kiri/kanan untuk pindah jalur · Geser ke atas untuk Turbo</p>
        </div>
      )}

      {phase === 'racing' && !flick && (
        <div className={`pointer-events-none relative z-10 mt-auto flex items-end justify-between gap-3 gs-safe-bottom ${paused ? 'opacity-25' : 'opacity-100'}`}>
          <div className={`flex items-center gap-3 ${paused ? '' : 'pointer-events-auto'}`}>
            <button
              type="button"
              aria-label="Pindah jalur kiri"
              onPointerDown={() => shiftLane(-1)}
              className="gs-ctrl-btn w-16 h-16"
            >
              <ArrowLeft className="w-7 h-7" />
            </button>
            <button
              type="button"
              aria-label="Pindah jalur kanan"
              onPointerDown={() => shiftLane(1)}
              className="gs-ctrl-btn w-16 h-16"
            >
              <ArrowRight className="w-7 h-7" />
            </button>
          </div>
          <button
            type="button"
            disabled={boostCharge <= 0}
            onPointerDown={activateTurbo}
            className={`pointer-events-auto gs-ctrl-btn h-16 px-5 gap-1.5 text-sm font-extrabold disabled:opacity-40 ${boostCharge > 0 ? 'gs-ctrl-action gs-pulse' : ''}`}
          >
            <Zap className="w-5 h-5" />
            <span>Turbo ({boostCharge})</span>
          </button>
        </div>
      )}

      {phase === 'quiz' && activeMission && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-6 shadow-2xl my-auto gs-pop">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#c2410c]">
              {activeMission.title} · +{activeMission.points} poin
            </p>
            <p className="mt-2 text-base sm:text-lg font-bold text-[#080b14] leading-snug">
              {activeMission.prompt}
            </p>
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
                    className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-sm sm:text-base font-medium flex items-center justify-between gap-2 ${style}`}
                  >
                    <span>{opt}</span>
                    {feedback && isCorrect && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Boost!
                      </span>
                    )}
                    {feedback && chosen && !isCorrect && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 shrink-0">
                        <XCircle className="w-4 h-4" />
                        Salah
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {feedback && (
              <div className="mt-4 rounded-xl bg-[#f4f1ec] border border-[#e5e0da] p-3 text-sm text-[#080b14]">
                <p className="font-semibold">
                  {feedback.correct ? `Turbo aktif! (+${feedback.pointsEarned} poin & +1 Turbo)` : 'Kecepatan melambat sementara.'}
                </p>
                {feedback.explanation && <p className="mt-1 text-zinc-700">{feedback.explanation}</p>}
              </div>
            )}
            {feedback && (
              <div className="mt-4 flex justify-end">
                <button type="button" onClick={continueRace} className="gs-btn-primary px-5 py-2 text-sm">
                  Lanjut Balapan
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {paused && (phase === 'racing' || phase === 'countdown') && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Balapan dijeda</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5 truncate">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-0.5">
                {mode === 'class' ? `Ruang ${roomCode || ''}` : 'Single Player'} · {playerName}
              </p>
            </div>
            <button type="button" onClick={() => setPaused(false)} className="gs-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-1.5">
              <Play className="w-4 h-4 fill-white" />
              <span>Lanjutkan</span>
            </button>
            <div className="gs-sand p-3">
              <ControlModeSwitch flickHint="Geser kiri/kanan untuk pindah jalur, geser ke atas untuk Turbo." buttonsHint="Tombol panah dan Turbo di bawah layar." />
            </div>
            <div className="gs-sand p-3.5 flex items-center justify-between gap-2 text-sm">
              <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                Efek Suara
              </span>
              <button type="button" onClick={onToggleMute} className="gs-btn-secondary px-3 py-1 text-xs">
                {muted ? 'Mati' : 'Aktif'}
              </button>
            </div>
            <div className="flex gap-2">
              {allowRestart && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary flex-1 py-2 text-sm inline-flex items-center justify-center gap-1.5">
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi</span>
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-danger flex-1 py-2 text-sm">
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'finished' && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-5 sm:p-6 text-center shadow-2xl gs-pop">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-1">
              {[1, 2, 3].map(n => (
                <Star key={n} className={`w-6 h-6 ${n <= ratingStars ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'}`} />
              ))}
            </div>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">Garis finis tercapai!</p>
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
                <span className="block text-[11px] text-zinc-500">{correctCount}/{missions.length} benar</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Waktu</span>
                <span className="block text-xl font-extrabold text-[#080b14]">{formatClock(elapsedSec)}</span>
                <span className="block text-[11px] text-zinc-500">{VEHICLE_OPTIONS.find(v => v.id === vehicle)?.label}</span>
              </div>
            </div>
            <div className="mt-5 flex flex-col sm:flex-row gap-2">
              {allowRestart && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary flex-1 py-2.5 text-sm">
                  Balapan lagi
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-primary flex-1 py-2.5 text-sm">
                {exitLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
