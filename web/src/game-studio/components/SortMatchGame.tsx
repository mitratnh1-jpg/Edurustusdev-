import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Heart,
  Layers,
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
import { angleDiff, flickDir, useControlPrefs } from '../controls';
import { ControlModeSwitch } from './ControlModeSwitch';
import { getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { deriveSortDeck, shuffleItems } from '../contentAdapter';
import { BIOMES } from '../templates';
import { maxScoreOfGame } from '../storage';
import { CharacterCompanion } from './CharacterCompanion';
import type { CharacterPose } from '../characterRenderer';
import type { AnswerFeedback, AvatarId, DifficultyLevel, EngineSnapshot, GameRecord, SortMode } from '../types';

interface SortMatchGameProps {
  game: GameRecord;
  playerName: string;
  avatarId?: AvatarId;
  mode: 'solo' | 'class';
  roomCode?: string;
  muted: boolean;
  difficulty?: DifficultyLevel;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
  onToggleMute: () => void;
  onSubmitSort?: (itemId: string, categoryIndex: number) => Promise<AnswerFeedback>;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete: (snap: EngineSnapshot, maxScore: number) => void;
  onExit: () => void;
  holdPause?: boolean;
}

const BIN_COLORS = ['#0369a1', '#047857', '#b45309', '#7c3aed', '#be123c', '#0f766e'];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function SortMatchGame({
  game,
  playerName,
  avatarId = 'penjelajah',
  mode,
  roomCode,
  muted,
  difficulty = 'medium',
  initialProgress,
  onToggleMute,
  onSubmitSort,
  onProgress,
  onComplete,
  onExit,
  holdPause = false,
}: SortMatchGameProps) {
  const biome = BIOMES[game.theme] || BIOMES.sekolah;
  const diffProfile = getDifficultyProfile(difficulty);
  const diffOption = getDifficultyOption(difficulty);
  const timedLimit = diffProfile.sortMatch.timedSeconds;
  const modeLabels: Record<SortMode, string> = {
    classic: 'Classic',
    timed: `Timed (${timedLimit} dtk)`,
    challenge: `Challenge (${diffProfile.sortMatch.challengeLives} nyawa)`,
  };
  const deck = useMemo(() => deriveSortDeck(game.config), [game.config]);
  const [sortMode, setSortMode] = useState<SortMode>(game.config.sortMode || 'classic');
  const [order, setOrder] = useState(() => shuffleItems(deck.items));
  const [placed, setPlaced] = useState<Record<string, { categoryIndex: number; correct: boolean }>>(() => {
    const map: Record<string, { categoryIndex: number; correct: boolean }> = {};
    for (const id of initialProgress?.answeredIds || []) {
      map[id] = { categoryIndex: 0, correct: true };
    }
    return map;
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(initialProgress?.score || 0);
  const [correctCount, setCorrectCount] = useState(initialProgress?.correctCount || 0);
  const [wrongCount, setWrongCount] = useState(initialProgress?.wrongCount || 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ctrl] = useControlPrefs();
  const flick = ctrl.mode === 'flick';
  useEffect(() => {
    if (holdPause) setPaused(true);
  }, [holdPause]);
  const [finished, setFinished] = useState(false);
  const [failedOut, setFailedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string; detail: string } | null>(null);
  const [dragState, setDragState] = useState<{ id: string; label: string; x: number; y: number } | null>(null);
  const [hoverBin, setHoverBin] = useState<number | null>(null);
  const [mascotPose, setMascotPose] = useState<CharacterPose>('idle');
  const mascotTimerRef = useRef<number | null>(null);
  const binRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const completedSentRef = useRef(false);
  const dragOriginRef = useRef<{ id: string; startX: number; startY: number; moved: boolean; t: number } | null>(null);

  useEffect(() => {
    return () => {
      if (mascotTimerRef.current) window.clearTimeout(mascotTimerRef.current);
    };
  }, []);

  function triggerMascot(nextPose: CharacterPose, durationMs = 1100) {
    if (mascotTimerRef.current) window.clearTimeout(mascotTimerRef.current);
    setMascotPose(nextPose);
    mascotTimerRef.current = window.setTimeout(() => setMascotPose('idle'), durationMs);
  }

  const remaining = useMemo(() => order.filter(it => !placed[it.id]), [order, placed]);
  const maxLives = diffProfile.sortMatch.challengeLives;
  const livesLeft = Math.max(0, maxLives - wrongCount);
  const timeLeft = Math.max(0, timedLimit - elapsedSec);
  const totalItems = deck.items.length;
  const doneCount = Object.keys(placed).length;
  const maxScore = Math.max(maxScoreOfGame(game.config), deck.items.reduce((s, it) => s + (it.points || 100), 0));
  const allowRestart = !onSubmitSort;

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    setOrder(shuffleItems(deck.items));
  }, [deck.items]);

  useEffect(() => {
    if (paused || finished) return;
    const id = window.setInterval(() => {
      setElapsedSec(prev => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, finished]);

  useEffect(() => {
    if (finished || paused) return;
    if (sortMode === 'timed' && elapsedSec >= timedLimit) {
      finishRun(score, correctCount, wrongCount, doneCount, true);
    }
  }, [elapsedSec, sortMode, finished, paused, timedLimit]);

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

  async function placeItem(itemId: string, catIdx: number) {
    if (busy || finished || paused || placed[itemId]) return;
    const item = order.find(x => x.id === itemId);
    if (!item) return;

    setSelectedId(null);
    setBusy(true);

    try {
      let fb: AnswerFeedback;
      if (onSubmitSort) {
        fb = await onSubmitSort(item.id, catIdx);
      } else {
        const expected = typeof item.categoryIndex === 'number' ? item.categoryIndex : 0;
        const ok = catIdx === expected;
        fb = {
          missionId: item.id,
          correct: ok,
          correctIndex: expected,
          explanation: item.explanation || '',
          pointsEarned: ok ? item.points || 100 : 0,
        };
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

      if (fb.correct) {
        sound.correct();
        triggerMascot('celebrate', 1150);
        setBanner({
          ok: true,
          text: `Benar! +${fb.pointsEarned} poin`,
          detail: fb.explanation || `${item.label} masuk ke ${deck.categories[fb.correctIndex]}.`,
        });
      } else {
        sound.wrong();
        triggerMascot('hurt', 850);
        setBanner({
          ok: false,
          text: `Kurang tepat · seharusnya "${deck.categories[fb.correctIndex] || 'kelompok lain'}"`,
          detail: fb.explanation || 'Perhatikan kembali fungsi atau ciri objek tersebut.',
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
        }, 380);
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

  function handleCardPointerDown(itemId: string, label: string, e: React.PointerEvent<HTMLButtonElement>) {
    if (busy || finished || paused) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragOriginRef.current = { id: itemId, startX: e.clientX, startY: e.clientY, moved: false, t: performance.now() };
    setDragState({ id: itemId, label, x: e.clientX, y: e.clientY });
  }

  function handleCardPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const orig = dragOriginRef.current;
    if (!orig) return;
    if (Math.hypot(e.clientX - orig.startX, e.clientY - orig.startY) > 10) orig.moved = true;
    setDragState(prev => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
    setHoverBin(findBinAtPoint(e.clientX, e.clientY));
  }

  function handleCardPointerUp(e: React.PointerEvent<HTMLButtonElement>) {
    const orig = dragOriginRef.current;
    dragOriginRef.current = null;
    const dropIdx = orig?.moved ? findBinAtPoint(e.clientX, e.clientY) : null;
    setDragState(null);
    setHoverBin(null);
    if (!orig) return;
    if (orig.moved && dropIdx !== null) {
      placeItem(orig.id, dropIdx);
    } else if (orig.moved && flick) {
      const fl = flickDir(e.clientX - orig.startX, e.clientY - orig.startY, performance.now() - orig.t, 24);
      if (!fl) return;
      let best = -1;
      let bestDiff = 0.75;
      binRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const d = angleDiff(fl.angle, Math.atan2(r.top + r.height / 2 - orig.startY, r.left + r.width / 2 - orig.startX));
        if (d < bestDiff) { bestDiff = d; best = i; }
      });
      if (best >= 0) placeItem(orig.id, best);
      else sound.pick();
    } else if (!orig.moved) {
      sound.pick();
      setSelectedId(prev => (prev === orig.id ? null : orig.id));
    }
  }

  function handleRestart(nextMode?: SortMode) {
    completedSentRef.current = false;
    if (nextMode) setSortMode(nextMode);
    setOrder(shuffleItems(deck.items));
    setPlaced({});
    setSelectedId(null);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setElapsedSec(0);
    setPaused(false);
    setFinished(false);
    setFailedOut(false);
    setBanner(null);
  }

  const accuracy = doneCount > 0 ? Math.round((correctCount / doneCount) * 100) : 0;
  const ratingStars = failedOut ? 1 : accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;

  return (
    <div
      className="gs-game-stage"
      style={{ background: `linear-gradient(160deg, ${biome.skyTop}, ${biome.skyBottom})` }}
    >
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
              <span className="block text-xs sm:text-sm font-bold leading-tight truncate max-w-[44vw] sm:max-w-[320px]">
                {game.title}
              </span>
            </div>
          </div>
          <div className="gs-hud-pill rounded-full px-3 py-1.5 inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold w-fit tabular-nums">
            <span>Skor {score}</span>
            <span className="opacity-90">Cocok {doneCount}/{totalItems}</span>
            {sortMode === 'challenge' && (
              <span className="inline-flex items-center gap-1 text-rose-300">
                <Heart className="w-3.5 h-3.5 fill-rose-300" />
                {livesLeft}/{maxLives}
              </span>
            )}
            <span className="text-white/40">·</span>
            <span className="font-bold text-white/95">{diffOption.label}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="gs-hud-pill rounded-full px-3 py-2 text-xs sm:text-sm font-mono font-bold tabular-nums">
            {formatClock(sortMode === 'timed' ? timeLeft : elapsedSec)}
          </div>
          <button
            type="button"
            disabled={finished}
            onClick={() => setPaused(prev => !prev)}
            aria-label={paused ? 'Lanjutkan permainan' : 'Jeda permainan'}
            className="pointer-events-auto gs-hud-pill w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-40"
          >
            {paused ? <Play className="w-5 h-5 fill-white" /> : <Pause className="w-5 h-5 fill-white" />}
          </button>
        </div>
      </div>

      <div className="gs-scroll-panel relative z-10 flex-1 overflow-y-auto px-3 sm:px-6 py-3 flex flex-col max-w-5xl w-full mx-auto gap-3">
        <div className="flex items-center justify-between gap-2.5 bg-white/75 border border-white/85 rounded-2xl px-3 py-1.5 pendek:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <CharacterCompanion
              avatarId={avatarId}
              size={58}
              pose={
                finished && !failedOut
                  ? 'celebrate'
                  : failedOut
                    ? 'hurt'
                    : mascotPose !== 'idle'
                      ? mascotPose
                      : dragState || selectedId
                        ? 'walk'
                        : 'idle'
              }
            />
            <div className="min-w-0 text-xs sm:text-sm text-[#080b14]">
              <p className="font-bold leading-snug inline-flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#0369a1] shrink-0" />
                <span className="truncate sm:whitespace-normal">
                  {selectedId ? 'Sekarang ketuk kelompok tujuan di bawah' : flick ? 'Jentik kartu ke arah kelompoknya, atau ketuk kartu lalu pilih kelompok' : 'Seret kartu atau ketuk kartu lalu pilih kelompoknya'}
                </span>
              </p>
              <p className="text-[11px] font-medium text-zinc-700 mt-0.5">{modeLabels[sortMode]}</p>
            </div>
          </div>
        </div>

        {banner && (
          <div
            role="status"
            className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2 gs-pop ${
              banner.ok
                ? 'bg-emerald-50/95 border-emerald-500 text-emerald-950'
                : 'bg-amber-50/95 border-amber-500 text-amber-950'
            }`}
          >
            {banner.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            )}
            <div className="min-w-0">
              <p className="font-bold">{banner.text}</p>
              {banner.detail && <p className="opacity-90 mt-0.5">{banner.detail}</p>}
            </div>
          </div>
        )}

        <div className="space-y-3 pendek:space-y-0 pendek:grid pendek:grid-cols-2 pendek:gap-3 pendek:items-start">
        <div className="bg-white/80 backdrop-blur-xs border border-white/80 rounded-2xl p-3 sm:p-4 shadow-sm pendek:max-h-[calc(100dvh-7.5rem)] pendek:overflow-y-auto">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wide text-zinc-600">
              Kartu untuk Dikelompokkan ({remaining.length} tersisa)
            </span>
          </div>
          {remaining.length === 0 ? (
            <div className="py-6 text-center text-sm font-semibold text-emerald-800">
              Semua kartu sudah dikelompokkan!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 pendek:grid-cols-1 gap-2.5">
              {remaining.map(item => {
                const isDragging = dragState?.id === item.id;
                const isSelected = selectedId === item.id;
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
                    className={`gs-sort-card p-3.5 text-left min-h-[56px] flex items-center justify-between gap-2 shadow-xs ${
                      isDragging ? 'opacity-40' : 'opacity-100'
                    }`}
                  >
                    <span className="text-sm font-bold leading-snug">{item.label}</span>
                    <span className="text-xs font-semibold text-[#0369a1] shrink-0 tabular-nums">
                      +{item.points || 100}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div
          className={`grid gap-3 pb-4 pendek:grid-cols-1 pendek:pb-0 pendek:max-h-[calc(100dvh-7.5rem)] pendek:overflow-y-auto ${
            deck.categories.length <= 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : deck.categories.length === 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {deck.categories.map((cat, idx) => {
            const matchedInBin = order.filter(it => placed[it.id]?.categoryIndex === idx);
            const accent = BIN_COLORS[idx % BIN_COLORS.length];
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
                  if (selectedId) placeItem(selectedId, idx);
                }}
                className="gs-drop-bin p-3.5 sm:p-4 text-left flex flex-col gap-2 min-h-[124px]"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200 w-full">
                  <span className="text-sm font-extrabold" style={{ color: accent }}>
                    {cat}
                  </span>
                  <span className="text-xs font-semibold text-zinc-500 tabular-nums">
                    {matchedInBin.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 w-full">
                  {matchedInBin.length === 0 ? (
                    <span className="text-xs text-zinc-500">
                      {selectedId ? 'Ketuk untuk masukkan ke sini' : 'Lepaskan kartu di sini'}
                    </span>
                  ) : (
                    matchedInBin.map(m => {
                      const ok = placed[m.id]?.correct;
                      return (
                        <span
                          key={m.id}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium ${
                            ok ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {ok ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <XCircle className="w-3 h-3 shrink-0" />}
                          <span className="truncate max-w-[180px]">{m.label}</span>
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
      </div>

      {dragState && (
        <div
          className="fixed z-50 pointer-events-none rounded-xl bg-[#0369a1] text-white px-4 py-2.5 text-sm font-bold shadow-2xl max-w-[240px] truncate"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: 'translate(-50%, -115%)',
          }}
        >
          {dragState.label}
        </div>
      )}

      {paused && !finished && (
        <div className="gs-scroll-panel absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#e5e0da] p-4 sm:p-5 shadow-2xl gs-pop space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Sort &amp; Match dijeda</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5 truncate">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-0.5">
                {mode === 'class' ? `Ruang ${roomCode || ''}` : 'Single Player'} · {playerName}
                {onSubmitSort ? ' · Penilaian server' : ' · Pratinjau lokal'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="gs-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-1.5"
            >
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
              <ControlModeSwitch flickHint="Jentik kartu ke arah kotak kelompoknya. Ketuk kartu lalu kotak juga tetap bisa." buttonsHint="Seret kartu ke kotak kelompok, atau ketuk kartu lalu ketuk kotaknya." />
              {allowRestart && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-zinc-700">Mode Tantangan</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['classic', 'timed', 'challenge'] as SortMode[]).map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleRestart(m)}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold border ${
                          sortMode === m
                            ? 'bg-[#0369a1] text-white border-transparent'
                            : 'bg-white text-zinc-700 border-[#e5e0da]'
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
                  className="gs-btn-secondary flex-1 py-2 text-sm inline-flex items-center justify-center gap-1.5"
                >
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
                <Star
                  key={n}
                  className={`w-6 h-6 ${n <= ratingStars ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'}`}
                />
              ))}
            </div>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              {failedOut ? 'Sesi berakhir' : 'Pengelompokan selesai'}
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
                <span className="block text-[11px] text-zinc-500">{correctCount}/{totalItems} benar</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-xs text-zinc-600">Waktu</span>
                <span className="block text-xl font-extrabold text-[#080b14]">{formatClock(elapsedSec)}</span>
                <span className="block text-[11px] text-zinc-500">{modeLabels[sortMode]}</span>
              </div>
            </div>
            <div className="mt-5 flex flex-col sm:flex-row gap-2">
              {allowRestart && (
                <button type="button" onClick={() => handleRestart()} className="gs-btn-secondary flex-1 py-2.5 text-sm">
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
