import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  DoorOpen,
  Heart,
  KeyRound,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { sound } from '../audio';
import { flickDir, useControlPrefs } from '../controls';
import { ControlModeSwitch } from './ControlModeSwitch';
import { escapeLivesForDifficulty, getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { buildEscapeRooms } from '../contentAdapter';
import { AVATAR_OPTIONS, BIOMES } from '../templates';
import { type CharacterPose, drawCharacter2D } from '../characterRenderer';
import { maxScoreOfGame } from '../storage';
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

function formatClock(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rooms = useMemo(() => buildEscapeRooms(game.config.missions), [game.config.missions]);
  const biome = BIOMES[game.theme] || BIOMES.laboratorium;
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);
  const maxLives = escapeLivesForDifficulty(game.config.escapeLives, difficulty);
  const allowRestart = !onSubmitAnswer;

  const [roomIdx, setRoomIdx] = useState(0);
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const id of initialProgress?.answeredIds || []) init[id] = true;
    return init;
  });
  const [attemptedMap, setAttemptedMap] = useState<Record<string, number>>({});
  const [score, setScore] = useState(initialProgress?.score || 0);
  const [correctCount, setCorrectCount] = useState(initialProgress?.correctCount || 0);
  const [wrongCount, setWrongCount] = useState(initialProgress?.wrongCount || 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ctrl] = useControlPrefs();
  const flick = ctrl.mode === 'flick';
  const flickRef = useRef<{ id: number; x: number; y: number; t: number } | null>(null);
  useEffect(() => {
    if (holdPause) setPaused(true);
  }, [holdPause]);
  const [finished, setFinished] = useState(false);
  const [outOfLives, setOutOfLives] = useState(false);
  const [nearbyTarget, setNearbyTarget] = useState<{ kind: 'mission'; mission: Mission } | { kind: 'door' } | null>(null);
  const [storyMsg, setStoryMsg] = useState('');
  const storyTimerRef = useRef<number | null>(null);

  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const playerXRef = useRef(0.18);
  const facingRef = useRef(1);
  const walkPhaseRef = useRef(0);
  const speedRef = useRef(0);
  const reactionRef = useRef<{ pose: 'celebrate' | 'hurt'; until: number }>({ pose: 'celebrate', until: 0 });
  const targetXRef = useRef<number | null>(null);
  const touchDirRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const keyDirRef = useRef<Set<string>>(new Set());
  const pointersRef = useRef<Map<number, 'left' | 'right'>>(new Map());
  const stateRef = useRef({ roomIdx, solvedMap, attemptedMap, paused, activeMission, finished, avatarId });
  stateRef.current = { roomIdx, solvedMap, attemptedMap, paused, activeMission, finished, avatarId };
  const completedRef = useRef(false);

  const currentRoom = rooms[roomIdx] || rooms[0];
  const totalMissions = game.config.missions.length;
  const solvedCount = Object.values(solvedMap).filter(Boolean).length;
  const doneCount = Object.keys(solvedMap).length;
  const roomDoneCount = currentRoom
    ? currentRoom.missions.filter(m => (allowRestart ? Boolean(solvedMap[m.id]) : m.id in solvedMap)).length
    : 0;
  const roomUnlocked = Boolean(currentRoom && roomDoneCount >= currentRoom.missions.length);
  const livesLeft = Math.max(0, maxLives - wrongCount);
  const maxScore = maxScoreOfGame(game.config);

  const objectPositions = useMemo(() => {
    const ms = currentRoom?.missions || [];
    return ms.map((m, idx) => {
      const span = ms.length === 1 ? 0.5 : 0.32 + (idx / (ms.length - 1)) * 0.42;
      return { mission: m, normX: span };
    });
  }, [currentRoom]);

  const doorNormX = 0.88;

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
    }, 3400);
  }

  useEffect(() => {
    if (paused || finished || activeMission) return;
    const id = window.setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, finished, activeMission]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeMission) {
        if (feedback && (e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          continueAfterMission();
          return;
        }
        return;
      }
      if (finished) return;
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
  }, [activeMission, feedback, finished, nearbyTarget, roomUnlocked, roomIdx]);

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
      const ms = room?.missions || [];
      const positions = ms.map((m, i) => ({
        mission: m,
        normX: ms.length === 1 ? 0.5 : 0.32 + (i / (ms.length - 1)) * 0.42,
      }));
      const unlocked = ms.every(m => (allowRestart ? Boolean(st.solvedMap[m.id]) : m.id in st.solvedMap));

      if (!st.paused && !st.activeMission && !st.finished) {
        const moveLeft = keyDirRef.current.has('ArrowLeft') || keyDirRef.current.has('KeyA') || touchDirRef.current.left;
        const moveRight = keyDirRef.current.has('ArrowRight') || keyDirRef.current.has('KeyD') || touchDirRef.current.right;
        let dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

        if (dir === 0 && targetXRef.current !== null) {
          const delta = targetXRef.current - playerXRef.current;
          if (Math.abs(delta) < 0.018) targetXRef.current = null;
          else dir = delta > 0 ? 1 : -1;
        }

        if (dir !== 0) {
          playerXRef.current = Math.max(0.08, Math.min(0.92, playerXRef.current + dir * 0.36 * diffProfile.mysteryEscape.moveSpeedMult * dt));
          facingRef.current = dir;
          walkPhaseRef.current += dt * 11;
          speedRef.current += (1 - speedRef.current) * Math.min(1, dt * 10);
        } else {
          speedRef.current *= Math.pow(0.001, dt);
          if (speedRef.current < 0.04) speedRef.current = 0;
        }

        let found: { kind: 'mission'; mission: Mission } | { kind: 'door' } | null = null;
        for (const p of positions) {
          const lockedDone = allowRestart ? Boolean(st.solvedMap[p.mission.id]) : p.mission.id in st.solvedMap;
          if (lockedDone) continue;
          if (Math.abs(playerXRef.current - p.normX) < 0.095) {
            found = { kind: 'mission', mission: p.mission };
            break;
          }
        }
        if (!found && Math.abs(playerXRef.current - doorNormX) < 0.095) {
          found = { kind: 'door' };
        }
        setNearbyTarget(prev => {
          if (!prev && !found) return prev;
          if (prev?.kind === 'door' && found?.kind === 'door') return prev;
          if (prev?.kind === 'mission' && found?.kind === 'mission' && prev.mission.id === found.mission.id) return prev;
          return found;
        });
      }

      const w = canvas.width || 1280;
      const h = canvas.height || 720;
      const floorY = h * 0.72;
      const wallTop = h * 0.14;

      const bg = ctx.createLinearGradient(0, 0, 0, floorY);
      const roomHueShift = st.roomIdx === 0 ? ['#1e293b', '#0f172a'] : st.roomIdx === 1 ? ['#164e63', '#0f172a'] : ['#3f2a1d', '#1c1917'];
      bg.addColorStop(0, roomHueShift[0]);
      bg.addColorStop(1, roomHueShift[1]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let i = 0; i < 6; i++) {
        const px = w * (0.06 + i * 0.18);
        ctx.fillRect(px, wallTop, w * 0.015, floorY - wallTop);
      }

      const lampXs = [w * 0.25, w * 0.55, w * 0.85];
      for (const lx of lampXs) {
        const glow = ctx.createRadialGradient(lx, wallTop + 26, 6, lx, wallTop + 140, Math.min(w, h) * 0.34);
        glow.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(lx - 260, wallTop, 520, floorY - wallTop);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.roundRect(lx - 18, wallTop - 4, 36, 12, 6);
        ctx.fill();
      }

      ctx.fillStyle = '#334155';
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = biome.platformTop;
      ctx.fillRect(0, floorY, w, Math.max(6, h * 0.012));

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += w / 8) {
        ctx.beginPath();
        ctx.moveTo(x, floorY);
        ctx.lineTo(x - 36, h);
        ctx.stroke();
      }

      const doorX = w * doorNormX;
      const doorW = Math.max(66, Math.min(110, w * 0.095));
      const doorH = Math.max(135, Math.min(220, h * 0.32));
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(doorX - doorW / 2 - 10, floorY - doorH - 12, doorW + 20, doorH + 12, [14, 14, 0, 0]);
      ctx.fill();

      ctx.fillStyle = unlocked ? '#059669' : '#475569';
      ctx.beginPath();
      ctx.roundRect(doorX - doorW / 2, floorY - doorH, doorW, doorH, [10, 10, 0, 0]);
      ctx.fill();

      if (unlocked) {
        const dGlow = ctx.createRadialGradient(doorX, floorY - doorH / 2, 8, doorX, floorY - doorH / 2, doorW * 1.1);
        dGlow.addColorStop(0, 'rgba(52, 211, 153, 0.55)');
        dGlow.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = dGlow;
        ctx.beginPath();
        ctx.arc(doorX, floorY - doorH / 2, doorW * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(12, Math.round(h * 0.022))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(unlocked ? 'TERBUKA' : 'TERKUNCI', doorX, floorY - doorH - 22);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(doorX + doorW * 0.28, floorY - doorH * 0.45, Math.max(5, doorW * 0.08), 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < positions.length; i++) {
        const p = positions[i];
        const ox = w * p.normX;
        const nextX = i + 1 < positions.length ? w * positions[i + 1].normX : doorX;
        const lit = Boolean(st.solvedMap[p.mission.id]);
        ctx.save();
        ctx.strokeStyle = lit ? '#34d399' : 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = lit ? 5 : 3;
        if (!lit) ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(ox, floorY + 8);
        ctx.lineTo(nextX, floorY + 8);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of positions) {
        const ox = w * p.normX;
        const inMap = p.mission.id in st.solvedMap;
        const ok = Boolean(st.solvedMap[p.mission.id]);
        const retried = !ok && (st.attemptedMap[p.mission.id] || 0) > 0;
        const bob = inMap ? 0 : Math.sin(t * 3.4 + ox) * 5;
        const boxW = Math.max(58, Math.min(92, w * 0.075));
        const boxH = Math.max(64, Math.min(104, h * 0.145));

        if (!inMap) {
          const halo = ctx.createRadialGradient(ox, floorY - boxH * 0.6 + bob, 6, ox, floorY - boxH * 0.6 + bob, boxW * 0.95);
          halo.addColorStop(0, retried ? 'rgba(251, 191, 36, 0.45)' : 'rgba(56, 189, 248, 0.42)');
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(ox, floorY - boxH * 0.6 + bob, boxW * 0.95, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(ox - boxW * 0.6, floorY - 12, boxW * 1.2, 12);

        ctx.fillStyle = inMap ? (ok ? '#065f46' : '#92400e') : '#f8fafc';
        ctx.strokeStyle = inMap ? (ok ? '#34d399' : '#fbbf24') : retried ? '#f59e0b' : '#38bdf8';
        ctx.lineWidth = Math.max(3, Math.round(h * 0.006));
        ctx.beginPath();
        ctx.roundRect(ox - boxW / 2, floorY - boxH - 12 + bob, boxW, boxH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = inMap ? '#ffffff' : retried ? '#b45309' : '#0369a1';
        ctx.font = `bold ${Math.max(18, Math.round(h * 0.04))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(inMap ? (ok ? '✓' : '×') : retried ? '↻' : '?', ox, floorY - boxH / 2 - 12 + bob);

        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = `600 ${Math.max(11, Math.round(h * 0.02))}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(inMap && ok ? 'Kunci Aktif' : retried ? 'Coba Lagi' : p.mission.title.slice(0, 18), ox, floorY - boxH - 28 + bob);
      }

      const px = w * playerXRef.current;
      const scale = Math.max(0.88, Math.min(1.52, h / 540));
      const nowMs = performance.now();
      let pose: CharacterPose = 'idle';
      if (st.finished || (reactionRef.current.pose === 'celebrate' && reactionRef.current.until > nowMs)) pose = 'celebrate';
      else if (reactionRef.current.pose === 'hurt' && reactionRef.current.until > nowMs) pose = 'hurt';
      else if (speedRef.current > 0.12) pose = 'walk';

      const coneGrad = ctx.createRadialGradient(
        px + facingRef.current * 24 * scale,
        floorY - 26 * scale,
        4 * scale,
        px + facingRef.current * 44 * scale,
        floorY - 24 * scale,
        118 * scale,
      );
      coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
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
        lean: pose === 'walk' ? 0.08 * speedRef.current : 0,
        lantern: true,
      });
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [rooms, biome.platformTop]);

  function finishGame(nextScore: number, nextCorrect: number, nextWrong: number, nextDone: number, failed = false) {
    if (completedRef.current) return;
    completedRef.current = true;
    setFinished(true);
    setOutOfLives(failed);
    sound.win();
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

  function openMission(m: Mission) {
    const isLocked = allowRestart ? Boolean(solvedMap[m.id]) : m.id in solvedMap;
    if (isLocked || paused || finished) return;
    touchDirRef.current = { left: false, right: false };
    pointersRef.current.clear();
    targetXRef.current = null;
    sound.open();
    setActiveMission(m);
    setShowHint(false);
    setPickedIndex(null);
    setFeedback(null);
    setSubmitError('');
  }

  function triggerContextAction() {
    if (!nearbyTarget) return;
    if (nearbyTarget.kind === 'mission') {
      openMission(nearbyTarget.mission);
    } else if (nearbyTarget.kind === 'door' && roomUnlocked) {
      sound.unlock();
      if (roomIdx + 1 < rooms.length) {
        setRoomIdx(r => r + 1);
        playerXRef.current = 0.14;
        targetXRef.current = null;
      } else {
        finishGame(score, correctCount, wrongCount, doneCount, false);
      }
    }
  }

  function nextTargetX(dir: 1 | -1): number {
    const px = playerXRef.current;
    const pts = objectPositions
      .filter(p => !(allowRestart ? Boolean(solvedMap[p.mission.id]) : p.mission.id in solvedMap))
      .map(p => p.normX)
      .concat(doorNormX)
      .filter(x => (x - px) * dir > 0.03)
      .sort((a, b) => Math.abs(a - px) - Math.abs(b - px));
    return pts.length ? pts[0] : dir > 0 ? 0.92 : 0.08;
  }

  function onStageDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!flick) {
      handleCanvasTap(e);
      return;
    }
    if (paused || activeMission || finished) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    flickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  }

  function onStageUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const f = flickRef.current;
    flickRef.current = null;
    if (!flick || !f || f.id !== e.pointerId || paused || activeMission || finished) return;
    const dx = e.clientX - f.x;
    const dy = e.clientY - f.y;
    const fl = flickDir(dx, dy, performance.now() - f.t);
    if (!fl) {
      handleCanvasTap(e);
      return;
    }
    if (Math.abs(dy) > Math.abs(dx) && dy < 0) {
      if (nearbyTarget) triggerContextAction();
      else sound.pick();
      return;
    }
    if (Math.abs(dx) >= Math.abs(dy)) {
      targetXRef.current = nextTargetX(dx > 0 ? 1 : -1);
      sound.pick();
    }
  }

  function handleCanvasTap(e: React.PointerEvent<HTMLCanvasElement>) {
    if (paused || activeMission || finished) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);

    for (const p of objectPositions) {
      const isLocked = allowRestart ? Boolean(solvedMap[p.mission.id]) : p.mission.id in solvedMap;
      if (Math.abs(nx - p.normX) < 0.08 && !isLocked) {
        if (Math.abs(playerXRef.current - p.normX) < 0.16) openMission(p.mission);
        else targetXRef.current = p.normX;
        return;
      }
    }
    if (Math.abs(nx - doorNormX) < 0.09) {
      if (roomUnlocked && Math.abs(playerXRef.current - doorNormX) < 0.16) {
        sound.unlock();
        if (roomIdx + 1 < rooms.length) {
          setRoomIdx(r => r + 1);
          playerXRef.current = 0.14;
        } else {
          finishGame(score, correctCount, wrongCount, doneCount, false);
        }
      } else {
        targetXRef.current = doorNormX;
      }
      return;
    }
    targetXRef.current = Math.max(0.08, Math.min(0.92, nx));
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
        reactionRef.current = { pose: res.correct ? 'celebrate' : 'hurt', until: performance.now() + (res.correct ? 1400 : 850) };
        res.correct ? sound.correct() : sound.wrong();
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
    reactionRef.current = { pose: ok ? 'celebrate' : 'hurt', until: performance.now() + (ok ? 1400 : 850) };
    ok ? sound.correct() : sound.wrong();
    if (!ok) {
      setAttemptedMap(prev => ({ ...prev, [activeMission.id]: prevTries + 1 }));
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
    const nextWrong = wrongCount + 1;
    setWrongCount(nextWrong);
    if (nextWrong >= maxLives) {
      setActiveMission(null);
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
    if (allowRestart && !feedback.correct) {
      const nextWrong = wrongCount + 1;
      setWrongCount(nextWrong);
      setActiveMission(null);
      setPickedIndex(null);
      setFeedback(null);
      if (nextWrong >= maxLives) {
        finishGame(score, correctCount, nextWrong, doneCount, true);
      } else {
        showStory(`Kunci belum terbuka! Kesempatan tersisa ${Math.max(0, maxLives - nextWrong)}.`);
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
    setPickedIndex(null);
    setFeedback(null);

    if (unlockedNow && !roomUnlocked) {
      sound.unlock();
      showStory('Semua kunci ditemukan! Pintu keluar ruangan kini terbuka.');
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
    targetXRef.current = null;
    pointersRef.current.set(e.pointerId, dir);
    const vals = new Set(pointersRef.current.values());
    touchDirRef.current = { left: vals.has('left'), right: vals.has('right') };
  }

  function releaseMovePointer(e: React.PointerEvent<HTMLButtonElement>) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.delete(e.pointerId);
    const vals = new Set(pointersRef.current.values());
    touchDirRef.current = { left: vals.has('left'), right: vals.has('right') };
  }

  function handleRestart() {
    completedRef.current = false;
    setRoomIdx(0);
    setSolvedMap({});
    setAttemptedMap({});
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setElapsedSec(0);
    setPaused(false);
    setFinished(false);
    setOutOfLives(false);
    setActiveMission(null);
    setStoryMsg('');
    playerXRef.current = 0.18;
    targetXRef.current = null;
  }

  const totalAttempts = correctCount + wrongCount;
  const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
  const ratingStars = outOfLives ? 1 : accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;
  const controlsActive = !paused && !activeMission && !finished;

  return (
    <div className="gs-game-stage">
      <canvas ref={canvasRef} onPointerDown={onStageDown} onPointerUp={onStageUp} onPointerCancel={() => { flickRef.current = null; }} className="gs-game-canvas absolute inset-0 w-full h-full block touch-none select-none" />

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
              <span className="block text-xs sm:text-sm font-bold truncate max-w-[40vw] sm:max-w-[300px]">
                {currentRoom?.roomTitle || game.title} ({roomIdx + 1}/{rooms.length})
              </span>
            </div>
          </div>

          <div className="gs-hud-pill rounded-full px-2.5 sm:px-3 py-1 inline-flex items-center gap-2 sm:gap-2.5 text-[11px] sm:text-xs font-semibold w-fit tabular-nums">
            <span>Skor {score}</span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <KeyRound className="w-3.5 h-3.5" />
              {roomDoneCount}/{currentRoom?.missions.length || 0}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              {solvedCount}/{totalMissions} benar
            </span>
            <span className="inline-flex items-center gap-1 text-rose-300">
              <Heart className="w-3.5 h-3.5 fill-rose-300" />
              {livesLeft}
            </span>
            <span className="text-white/40">·</span>
            <span className="font-bold text-white/95">{diffOption.label}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="gs-hud-pill rounded-full px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-mono font-bold tabular-nums">
            {formatClock(elapsedSec)}
          </div>
          <button
            type="button"
            disabled={Boolean(activeMission) || finished}
            onClick={() => setPaused(p => !p)}
            aria-label={paused ? 'Lanjutkan' : 'Jeda'}
            className="pointer-events-auto gs-hud-pill w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-40"
          >
            {paused ? <Play className="w-5 h-5 fill-white" /> : <Pause className="w-5 h-5 fill-white" />}
          </button>
        </div>
      </div>

      {storyMsg && controlsActive && (
        <div className="pointer-events-none relative z-20 mx-auto mt-2 px-3 max-w-md w-full">
          <div role="status" className="rounded-xl bg-[#0369a1] text-white border border-sky-200 px-3.5 py-2 text-xs sm:text-sm font-bold text-center shadow-lg gs-pop">
            {storyMsg}
          </div>
        </div>
      )}

      <div className={`pointer-events-none relative z-10 mt-auto flex items-end justify-between gap-3 gs-safe-bottom ${controlsActive ? 'opacity-100' : 'opacity-25'}`}>
        <div className={`flex items-center gap-3 ${controlsActive && !flick ? 'pointer-events-auto' : ''} ${flick ? 'invisible' : ''}`}>
          <button
            type="button"
            aria-label="Jalan kiri"
            onPointerDown={e => setMovePointer('left', e)}
            onPointerUp={releaseMovePointer}
            onPointerCancel={releaseMovePointer}
            onLostPointerCapture={releaseMovePointer}
            className="gs-ctrl-btn w-16 h-16"
          >
            <ArrowLeft className="w-7 h-7" />
          </button>
          <button
            type="button"
            aria-label="Jalan kanan"
            onPointerDown={e => setMovePointer('right', e)}
            onPointerUp={releaseMovePointer}
            onPointerCancel={releaseMovePointer}
            onLostPointerCapture={releaseMovePointer}
            className="gs-ctrl-btn w-16 h-16"
          >
            <ArrowRight className="w-7 h-7" />
          </button>
        </div>

        <div className={`flex items-end gap-2 ${controlsActive ? 'pointer-events-auto' : ''}`}>
          {nearbyTarget?.kind === 'mission' && (
            <button
              type="button"
              onClick={triggerContextAction}
              className="gs-ctrl-btn gs-ctrl-action h-14 px-5 gap-1.5 text-sm font-extrabold gs-pop"
            >
              <KeyRound className="w-5 h-5" />
              <span>Periksa</span>
            </button>
          )}
          {nearbyTarget?.kind === 'door' && roomUnlocked && (
            <button
              type="button"
              onClick={triggerContextAction}
              className="gs-ctrl-btn gs-ctrl-action h-14 px-5 gap-1.5 text-sm font-extrabold gs-pop"
            >
              <DoorOpen className="w-5 h-5" />
              <span>{roomIdx + 1 < rooms.length ? 'Lanjut Ruang' : 'Keluar'}</span>
            </button>
          )}
          {!nearbyTarget && (
            <div className="gs-hud-pill rounded-full px-3 py-1.5 text-[11px] font-medium">
              {flick ? (roomUnlocked ? 'Jentik ke kanan menuju pintu, jentik ke atas untuk keluar.' : 'Jentik kiri/kanan ke objek, jentik ke atas untuk memeriksa.') : roomUnlocked ? 'Pintu terbuka! Pergi ke kanan.' : 'Ketuk objek bercahaya untuk mencari kunci.'}
            </div>
          )}
        </div>
      </div>

      {activeMission && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-6 shadow-2xl my-auto gs-pop">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">
                {activeMission.title} · +{activeMission.points} poin
              </span>
              {!feedback && diffProfile.mysteryEscape.showHints && (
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
            {showHint && !feedback && diffProfile.mysteryEscape.showHints && (
              <div className="mt-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950">
                {activeMission.hint || 'Baca kembali kata kunci utama pada pertanyaan di atas.'}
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
                    className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-sm sm:text-base font-medium flex items-center justify-between gap-2 ${style}`}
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
                        Salah
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {feedback && (
              <div className={`mt-4 rounded-xl border p-3 text-sm text-[#080b14] ${
                feedback.correct ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
              }`}>
                <p className="font-semibold">
                  {feedback.correct
                    ? `Kunci ditemukan! (+${feedback.pointsEarned} poin)`
                    : allowRestart
                      ? 'Belum tepat — kunci masih terkunci! Coba lagi dengan hati-hati.'
                      : 'Kesempatan berkurang. Simak pembahasannya:'}
                </p>
                {feedback.explanation && <p className="mt-1 text-zinc-700">{feedback.explanation}</p>}
              </div>
            )}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {!feedback ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setActiveMission(null)}
                  className="gs-btn-secondary px-4 py-2 text-sm"
                >
                  Nanti saja
                </button>
              ) : allowRestart && !feedback.correct ? (
                <>
                  <button type="button" onClick={continueAfterMission} className="gs-btn-secondary px-4 py-2 text-sm">
                    Tutup
                  </button>
                  <button type="button" onClick={retryMissionLocal} className="gs-btn-primary px-5 py-2 text-sm">
                    Coba lagi
                  </button>
                </>
              ) : (
                <button type="button" onClick={continueAfterMission} className="gs-btn-primary px-5 py-2 text-sm">
                  Lanjutkan
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {paused && !activeMission && !finished && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Escape Room dijeda</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5 truncate">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-0.5">
                {mode === 'class' ? `Ruang ${roomCode || ''}` : 'Single Player'} · {playerName}
              </p>
            </div>
            <button type="button" onClick={() => setPaused(false)} className="gs-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-1.5">
              <Play className="w-4 h-4 fill-white" />
              <span>Lanjutkan</span>
            </button>
            <div className="gs-sand p-3.5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  Efek Suara
                </span>
                <button type="button" onClick={onToggleMute} className="gs-btn-secondary px-3 py-1 text-xs">
                  {muted ? 'Mati' : 'Aktif'}
                </button>
              </div>
              <ControlModeSwitch flickHint="Jentik kiri/kanan untuk berjalan ke objek berikutnya, jentik ke atas untuk memeriksa atau membuka pintu." buttonsHint="Tahan tombol panah untuk berjalan, ketuk objek untuk memeriksa." />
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

      {finished && (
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
