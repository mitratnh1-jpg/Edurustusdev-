import { useEffect, useRef, useState } from 'react';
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
import { sound } from '../audio';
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
}

interface Obstacle {
  lane: number;
  z: number;
  hit: boolean;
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
}: QuizRacingGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const missions = game.config.missions;
  const allowRestart = !onSubmitAnswer;
  const maxScore = maxScoreOfGame(game.config);
  const trackLength = Math.max(1800, (missions.length + 1) * 520);
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);

  const [vehicle, setVehicle] = useState<RaceVehicle>(game.config.raceVehicle || 'mobil');
  const [phase, setPhase] = useState<'ready' | 'racing' | 'quiz' | 'finished'>('ready');
  const [paused, setPaused] = useState(false);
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
      animTime += dt;
      const st = stateRef.current;

      if (st.phase === 'racing' && !st.paused) {
        if (boostTimerRef.current > 0) boostTimerRef.current = Math.max(0, boostTimerRef.current - dt);
        if (slowTimerRef.current > 0) slowTimerRef.current = Math.max(0, slowTimerRef.current - dt);

        const raceTune = st.diffProfile.quizRacing;
        const targetSpeed = boostTimerRef.current > 0 ? raceTune.boostSpeed : slowTimerRef.current > 0 ? raceTune.slowSpeed : raceTune.cruiseSpeed;
        speedRef.current += (targetSpeed - speedRef.current) * Math.min(1, dt * 6);
        distRef.current += speedRef.current * dt;
        laneVisualRef.current += (laneRef.current - laneVisualRef.current) * Math.min(1, dt * 14);

        for (const ob of obstaclesRef.current) {
          if (ob.hit) continue;
          const rel = ob.z - distRef.current;
          if (Math.abs(rel) < 26 && Math.round(laneVisualRef.current) === ob.lane) {
            ob.hit = true;
            slowTimerRef.current = raceTune.slowDuration;
            sound.wrong();
          }
        }

        for (let i = 0; i < missions.length; i++) {
          const m = missions[i];
          if (triggeredIdsRef.current.has(m.id)) continue;
          if (distRef.current >= checkpointZs[i]) {
            triggeredIdsRef.current.add(m.id);
            sound.open();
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
          setPhase('finished');
          setProgressPct(100);
        }

        if (ts - lastHud > 120) {
          lastHud = ts;
          setProgressPct(Math.min(100, Math.round((distRef.current / trackLength) * 100)));
          setSpeedHud(Math.round(speedRef.current * 0.45));
        }
      }

      const w = canvas.width || 1280;
      const h = canvas.height || 720;
      const roadW = Math.min(w * 0.86, Math.max(300, h * 0.78));
      const roadLeft = (w - roadW) / 2;
      const laneW = roadW / 3;
      const playerY = h * 0.72;
      const pxPerUnit = Math.max(0.85, h / 640);

      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#166534';
      const grassStripe = (distRef.current * pxPerUnit) % 120;
      for (let y = -120; y < h + 120; y += 120) {
        ctx.fillRect(0, y + grassStripe, w, 60);
      }

      ctx.fillStyle = '#334155';
      ctx.fillRect(roadLeft, 0, roadW, h);

      const curbH = 44;
      const curbOff = (distRef.current * pxPerUnit) % (curbH * 2);
      for (let y = -curbH * 2; y < h + curbH * 2; y += curbH) {
        const isRed = Math.floor((y - curbOff) / curbH) % 2 === 0;
        ctx.fillStyle = isRed ? '#ef4444' : '#f8fafc';
        ctx.fillRect(roadLeft - 10, y + curbOff, 10, curbH);
        ctx.fillRect(roadLeft + roadW, y + curbOff, 10, curbH);
      }

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      const dashOff = (distRef.current * pxPerUnit) % 88;
      for (let y = -88; y < h + 88; y += 88) {
        ctx.fillRect(roadLeft + laneW - 3, y + dashOff, 6, 44);
        ctx.fillRect(roadLeft + laneW * 2 - 3, y + dashOff, 6, 44);
      }

      const finY = playerY - (trackLength - distRef.current) * pxPerUnit;
      if (finY > -60 && finY < h + 60) {
        const sq = roadW / 12;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 12; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
            ctx.fillRect(roadLeft + c * sq, finY - sq + r * sq, sq, sq);
          }
        }
      }

      for (let i = 0; i < missions.length; i++) {
        const m = missions[i];
        const gy = playerY - (checkpointZs[i] - distRef.current) * pxPerUnit;
        if (gy < -50 || gy > h + 50) continue;
        const done = triggeredIdsRef.current.has(m.id);
        ctx.fillStyle = done ? 'rgba(16, 185, 129, 0.32)' : 'rgba(56, 189, 248, 0.45)';
        ctx.fillRect(roadLeft, gy - 16, roadW, 32);
        ctx.strokeStyle = done ? '#34d399' : '#e0f2fe';
        ctx.lineWidth = 3;
        ctx.strokeRect(roadLeft, gy - 16, roadW, 32);
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.max(13, Math.round(h * 0.025))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(done ? 'SELESAI' : `CHECKPOINT ${i + 1}`, w / 2, gy);
      }

      for (const ob of obstaclesRef.current) {
        if (ob.hit) continue;
        const oy = playerY - (ob.z - distRef.current) * pxPerUnit;
        if (oy < -40 || oy > h + 40) continue;
        const ox = roadLeft + laneW * (ob.lane + 0.5);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(ox, oy - 22);
        ctx.lineTo(ox - 18, oy + 16);
        ctx.lineTo(ox + 18, oy + 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox - 10, oy - 2, 20, 6);
      }

      const vx = roadLeft + laneW * (laneVisualRef.current + 0.5);
      const steerVel = (laneVisualRef.current - prevLaneVisual) / Math.max(0.008, dt);
      prevLaneVisual = laneVisualRef.current;
      const steerClamped = Math.max(-1, Math.min(1, steerVel * 0.24));
      const raceTune = st.diffProfile.quizRacing;
      const speedNorm = Math.max(0.15, Math.min(1.4, speedRef.current / Math.max(1, raceTune.cruiseSpeed)));
      const hitFlash = slowTimerRef.current > 0 && Math.floor(animTime * 16) % 2 === 0;

      if (boostTimerRef.current > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const sx = roadLeft + ((i * 73 + 29) % Math.max(40, roadW - 16)) + 8;
          const sy = ((animTime * 980 + i * 130) % (h + 120)) - 60;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + 46);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(vx + (hitFlash ? Math.sin(animTime * 55) * 4 : 0), playerY);
      drawRaceVehicle2D(ctx, {
        vehicle: st.vehicle,
        avatarId: st.avatarId,
        time: animTime,
        steer: steerClamped,
        boosting: boostTimerRef.current > 0,
        hitFlash,
        speedNorm,
      });
      ctx.restore();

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
    laneRef.current = Math.max(0, Math.min(2, laneRef.current + delta));
    sound.pick();
  }

  function activateTurbo() {
    if (phase !== 'racing' || paused || boostCharge <= 0 || boostTimerRef.current > 0) return;
    setBoostCharge(c => Math.max(0, c - 1));
    boostTimerRef.current = 1.9;
    sound.boost();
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
    if (feedback.correct) {
      boostTimerRef.current = 2.0;
      setBoostCharge(c => Math.min(3, c + 1));
    } else {
      slowTimerRef.current = 1.0;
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
    setPhase('racing');
  }

  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const ratingStars = accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;

  return (
    <div className="gs-game-stage">
      <canvas ref={canvasRef} className="gs-game-canvas absolute inset-0 w-full h-full block" />

      <div className="pointer-events-none relative z-10 flex items-start justify-between gap-2 gs-safe-top">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => (phase === 'finished' || phase === 'ready' ? onExit() : setPaused(true))}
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
            disabled={phase !== 'racing'}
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
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4 text-center">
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
            <button type="button" onClick={() => setPhase('racing')} className="gs-btn-primary w-full py-2.5 text-sm">
              Mulai Balapan
            </button>
          </div>
        </div>
      )}

      {phase === 'racing' && (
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
            className={`pointer-events-auto gs-ctrl-btn h-16 px-5 gap-1.5 text-sm font-extrabold disabled:opacity-40 ${boostCharge > 0 ? 'gs-ctrl-action' : ''}`}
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
                  if (isCorrect) style = 'bg-emerald-50 border-emerald-600 text-emerald-950';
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

      {paused && phase === 'racing' && (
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
                Kembali ke daftar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
