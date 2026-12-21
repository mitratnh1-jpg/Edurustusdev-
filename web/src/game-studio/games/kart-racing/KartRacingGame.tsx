import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Hand, Joystick, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { buzz, sound } from '../../audio';
import { CTRL_MODE_LABEL, nextCtrlMode, useControlPrefs } from '../../controls';
import { ControlModeSwitch } from '../../components/ControlModeSwitch';
import { useHideAssistant } from '../../hideAssistant';
import { awardXpOnce, XP_RULES } from '../../masteryEngine';
import type { AnswerFeedback, EngineSnapshot, GameRecord, Mission } from '../../types';
import { getAvatarProfile, saveAvatarProfile, type AvatarAgeGroup } from '../../avatarProfile';
import { EMOTION_COLOR, EMOTION_LABEL } from './core/Emotion';
import { KARAKTER, KARAKTER_LIST, type KarakterId } from './config/karakter';
import type { KartDifficulty } from './config/difficulty';
import { DRIVE_HINT, DRIVE_LABEL, InputState, readDriveMode, saveDriveMode, type DriveMode } from './controls/inputState';
import { TouchControls } from './controls/TouchControls';
import type { ChallengeOutcome, HudSnapshot, KartGameBridge, KartGameEvent, RaceMode, RaceResult } from './core/GameEvents';
import { QuestionQueue } from './learning/QuestionAdapter';
import { buildSnapshot, type LearningTally } from './learning/ProgressAdapter';
import { SAMPLE_MISSIONS } from './learning/sampleMissions';
import { awardRace, loadRaceProgress, saveRaceProgress, type RaceAward, type RaceProgressRecord } from './learning/RaceProgression';
import { GREEN_VALLEY } from './track/greenValley';
import { KnowledgePanel } from './ui/KnowledgePanel';
import { RaceHUD, fmtTime } from './ui/RaceHUD';

interface Props {
  onExit: () => void;
  exitLabel?: string;
  game?: GameRecord;
  difficulty?: KartDifficulty;
  onSubmitAnswer?: (missionId: string, answerIndex: number) => Promise<AnswerFeedback>;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete?: (snap: EngineSnapshot, maxScore: number) => void;
  holdPause?: boolean;
}

const MUTE_KEY = 'rutusdev.game-studio.kart-muted.v1';

const DIFF_LABEL: Record<KartDifficulty, string> = { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' };

const INITIAL_HUD: HudSnapshot = {
  phase: 'countdown', countdown: 3, speed: 0, topSpeed: 430, lap: 1, laps: 3, time: 0, lapTime: 0, turboEnergy: 0, boosting: false, drifting: false,
  driftTier: 0, checkpoint: 0, checkpoints: 4, bestLap: 0, place: 4, racers: 4, item: null, shield: false, slowed: false, onDirt: false, airborne: false, recovering: false, emotion: 'santai',
};

const EMPTY_TALLY: LearningTally = { correct: 0, wrong: 0, asked: 0, planned: 0, score: 0, maxScore: 0, elapsedSec: 0 };

function DriveSwitch({ value, onChange }: { value: DriveMode; onChange: (m: DriveMode) => void }) {
  const btn = (a: boolean) => `rounded-xl border-2 px-2 py-2 text-xs font-bold ${a ? 'border-[#0369a1] bg-sky-50 text-[#080b14]' : 'border-[#e5e0da] bg-white text-zinc-700'}`;
  return (
    <div className="space-y-1.5 text-left">
      <span className="block text-xs font-bold text-zinc-700">Cara berkendara</span>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilih cara berkendara">
        {(['autogas', 'manual', 'cruise'] as DriveMode[]).map(m => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(m)} className={btn(value === m)}>{DRIVE_LABEL[m]}</button>
        ))}
      </div>
      <p className="text-[11px] text-zinc-600">{DRIVE_HINT[value]}</p>
    </div>
  );
}

/** Jenjang di profil karakter bersama dipetakan ke pembalap Kart Racing agar identitasnya konsisten antar game. */
const JENJANG_PROFIL: Record<KarakterId, AvatarAgeGroup> = { rutu: 'sd', kira: 'smp', arka: 'sma-smk' };
function bacaProfilKarakter(): KarakterId {
  try {
    const g = getAvatarProfile().ageGroup;
    return (Object.keys(JENJANG_PROFIL) as KarakterId[]).find(k => JENJANG_PROFIL[k] === g) ?? 'arka';
  } catch { return 'arka'; }
}

export function KartRacingGame({ onExit, exitLabel = 'Keluar', game, difficulty = 'medium', onSubmitAnswer, onProgress, onComplete, holdPause = false }: Props) {
  const serverGraded = Boolean(onSubmitAnswer);
  useHideAssistant();
  const missions: Mission[] = useMemo(() => (game?.config.missions?.length ? game.config.missions : SAMPLE_MISSIONS), [game]);
  const gameId = game?.id || 'kart-prototype';
  const [karakter, setKarakter] = useState<KarakterId | null>(null);
  const [prefs, updatePrefs] = useControlPrefs();
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const prevHud = useRef<HudSnapshot>(INITIAL_HUD);
  const [drive, setDrive] = useState<DriveMode>(() => readDriveMode());
  const [mode, setMode] = useState<RaceMode>(serverGraded ? 'knowledge' : 'free');
  const [level, setLevel] = useState<KartDifficulty>(difficulty);
  const profilKarakter = useMemo(bacaProfilKarakter, []);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [career, setCareer] = useState<RaceProgressRecord>(() => loadRaceProgress(gameId));
  const [lastAward, setLastAward] = useState<RaceAward | null>(null);
  const [loadError, setLoadError] = useState('');
  const [ready, setReady] = useState(false);
  const [question, setQuestion] = useState<{ mission: Mission; label: string } | null>(null);
  const input = useMemo(() => new InputState(), []);
  input.drive = drive;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<KartGameBridge | null>(null);
  const pausedRef = useRef(false);
  const queueRef = useRef<QuestionQueue | null>(null);
  const tallyRef = useRef<LearningTally>({ ...EMPTY_TALLY });
  const completedRef = useRef(false);
  const seenRef = useRef<Set<string>>(new Set());
  const callbacksRef = useRef({ onProgress, onComplete });

  useEffect(() => {
    setCareer(loadRaceProgress(gameId));
    setLastAward(null);
  }, [gameId]);
  callbacksRef.current = { onProgress, onComplete };

  const reducedMotion = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);

  const setPause = useCallback((p: boolean) => {
    pausedRef.current = p;
    setPaused(p);
    const b = bridgeRef.current;
    if (!b) return;
    if (p) b.pause();
    else b.resume();
  }, []);

  const changeDrive = (m: DriveMode) => {
    setDrive(m);
    saveDriveMode(m);
    input.drive = m;
    input.releaseAll();
  };

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    sound.setMuted(m);
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      void 0;
    }
  };

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => () => sound.engineStop(true), []);

  useEffect(() => {
    const p = prevHud.current;
    prevHud.current = hud;
    if (!started) return;
    const live = hud.phase === 'racing' && !paused && !question && !result;
    if (live) sound.engineUpdate('mobil', hud.speed / Math.max(1, hud.topSpeed), true, hud.boosting);
    else sound.engineStop();
    if (paused) return;
    if (hud.phase === 'countdown' && hud.countdown > 0 && hud.countdown !== p.countdown) sound.countdown(false);
    if (p.phase === 'countdown' && hud.phase === 'racing') sound.countdown(true);
    if (hud.boosting && !p.boosting) {
      sound.boost();
      buzz(30);
    }
    if (hud.airborne && !p.airborne) sound.jump();
    if (hud.driftTier > p.driftTier && hud.drifting) sound.combo(hud.driftTier);
    if (hud.item && !p.item) sound.pick();
    if (hud.shield && !p.shield) sound.collect();
    if ((hud.slowed && !p.slowed) || (hud.recovering && !p.recovering)) {
      sound.oops();
      buzz([40, 30, 40]);
    }
    if (hud.lap > p.lap && hud.phase === 'racing') sound.checkpoint();
  }, [hud, started, paused, question, result]);

  useEffect(() => {
    if (!result) return;
    if (result.place <= 3) sound.win();
    else sound.cheer();
  }, [result]);

  const resetLearning = useCallback(() => {
    queueRef.current = new QuestionQueue(missions, Date.now() & 0xffff);
    tallyRef.current = { ...EMPTY_TALLY, planned: GREEN_VALLEY.knowledgeGates.length * GREEN_VALLEY.laps };
    completedRef.current = false;
    seenRef.current = new Set();
    setQuestion(null);
  }, [missions]);

  useEffect(() => {
    if (!started || !karakter || !hostRef.current) return;
    let cancelled = false;
    setReady(false);
    setLoadError('');
    setResult(null);
    setLastAward(null);
    setPaused(false);
    pausedRef.current = false;
    resetLearning();
    import('./core/Game')
      .then(({ createKartGame }) => {
        if (cancelled || !hostRef.current) return;
        const bridge = createKartGame({
          parent: hostRef.current,
          track: GREEN_VALLEY,
          karakter,
          input,
          reducedMotion,
          mode,
          difficulty: level,
          callbacks: {
            onHud: s => setHud(s),
            onEvent: (e: KartGameEvent) => {
              if (e.type === 'learning:challenge') {
                const m = queueRef.current?.next();
                if (!m) {
                  bridgeRef.current?.resolveChallenge('skipped');
                  return;
                }
                setQuestion({ mission: m, label: `Gerbang ${e.index + 1} · Putaran ${e.lap + 1}` });
              } else if (e.type === 'race:finished') {
                setResult(e.result);
                const award = awardRace(e.result, loadRaceProgress(gameId));
                saveRaceProgress(gameId, award.record);
                setCareer(award.record);
                setLastAward(award);
                if (mode === 'knowledge' && !completedRef.current) {
                  completedRef.current = true;
                  const t = tallyRef.current;
                  t.elapsedSec = e.result.totalTime;
                  awardXpOnce(`s:kart-finish:${gameId}`, 'skill', XP_RULES.areaComplete, { cleanRace: t.wrong <= 1 });
                  callbacksRef.current.onComplete?.({ ...buildSnapshot(t, 'finished'), racePlace: e.result.place }, t.maxScore);
                }
              }
            },
          },
        });
        bridgeRef.current = bridge;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setLoadError('Mesin balap gagal dimuat. Periksa koneksi lalu coba lagi.');
      });
    return () => {
      cancelled = true;
      bridgeRef.current?.destroy();
      bridgeRef.current = null;
      input.releaseAll();
    };
  }, [started, karakter, mode, level, input, reducedMotion, resetLearning, gameId]);

  useEffect(() => {
    const auto = () => {
      if (document.hidden && bridgeRef.current && !pausedRef.current) setPause(true);
    };
    const blur = () => {
      if (bridgeRef.current && !pausedRef.current) setPause(true);
    };
    document.addEventListener('visibilitychange', auto);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('visibilitychange', auto);
      window.removeEventListener('blur', blur);
    };
  }, [setPause]);

  useEffect(() => {
    if (holdPause && bridgeRef.current && !pausedRef.current) setPause(true);
  }, [holdPause, setPause]);

  const restart = () => {
    setResult(null);
    setLastAward(null);
    resetLearning();
    setPause(false);
    bridgeRef.current?.restart();
  };

  const backToMenu = () => {
    setStarted(false);
    setKarakter(null);
    setQuestion(null);
    setResult(null);
    setPaused(false);
  };

  function answered(correct: boolean, points: number) {
    const t = tallyRef.current;
    const id = question?.mission.id || '';
    if (id && seenRef.current.has(id)) return;
    if (id) seenRef.current.add(id);
    t.asked += 1;
    t.maxScore += question?.mission.points ?? 0;
    if (correct) sound.correct();
    else sound.wrong();
    if (correct) {
      t.correct += 1;
      t.score += points;
    } else t.wrong += 1;
    callbacksRef.current.onProgress?.(buildSnapshot(t, 'playing'));
  }

  function finishQuestion(outcome: ChallengeOutcome) {
    setQuestion(null);
    bridgeRef.current?.resolveChallenge(outcome);
  }

  if (!started || !karakter) {
    return (
      <div className="min-h-screen bg-[#fcfbfa] p-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-[#e5e0da] bg-white p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-[#0369a1]">{game ? 'Kart Racing' : 'Prototipe'}</p>
              <h1 className="text-xl font-black text-[#080b14] break-words">Rutusdev Kart Racing</h1>
              <p className="text-sm text-zinc-600 mt-1">{GREEN_VALLEY.name}, {GREEN_VALLEY.laps} putaran, 3 rival.</p>
            </div>
            <button type="button" onClick={onExit} className="gs-btn-danger p-2 shrink-0" aria-label="Tutup">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div><p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">Karier lokal</p><p className="text-sm font-black text-emerald-950">{career.title}</p></div>
              <div className="text-right"><p className="text-lg font-black text-emerald-950">{career.careerPoints} XP</p><p className="text-[10px] text-emerald-800">{career.races} balapan</p></div>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-emerald-900">
              <span>🥇 {career.gold}</span><span>🥈 {career.silver}</span><span>🥉 {career.bronze}</span><span>Rekor posisi #{career.bestPlace === 99 ? '—' : career.bestPlace}</span>
            </div>
            <p className="text-[10px] text-emerald-800">Progres tersimpan di perangkat ini, tanpa akun atau server tambahan.</p>
          </div>
          <div>
            <p className="text-xs font-bold text-zinc-700 mb-1.5">Mode balapan</p>
            <div className="grid grid-cols-2 gap-2">
              {((serverGraded ? ['knowledge'] : ['free', 'knowledge']) as RaceMode[]).map(m => (
                <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className={`rounded-xl border-2 px-3 py-2 text-left text-sm font-bold ${mode === m ? 'border-[#0369a1] bg-sky-50' : 'border-[#e5e0da] bg-white'}`}>
                  {m === 'free' ? 'Free Racing' : 'Knowledge Racing'}
                  <span className="block text-[11px] font-medium text-zinc-600">{m === 'free' ? 'Balapan tanpa soal.' : '3 gerbang soal per putaran.'}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-zinc-700 mb-1.5">Tingkat rival</p>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(DIFF_LABEL) as KartDifficulty[]).map(l => (
                <button key={l} type="button" onClick={() => setLevel(l)} aria-pressed={level === l} className={`rounded-xl border-2 px-2 py-1.5 text-sm font-bold ${level === l ? 'border-[#0369a1] bg-sky-50' : 'border-[#e5e0da] bg-white'}`}>
                  {DIFF_LABEL[l]}
                </button>
              ))}
            </div>
          </div>
          <DriveSwitch value={drive} onChange={changeDrive} />
          <ControlModeSwitch
            flickHint="Jentik kiri atau kanan di layar untuk berbelok, lepas jari untuk lurus. Jentik ke atas untuk Turbo. Gas otomatis."
            buttonsHint="Tombol panah kiri dan kanan besar di kiri bawah. Gas otomatis; tahan REM untuk mengerem."
            joystickHint="Sentuh dan geser kiri atau kanan di mana saja, joystick muncul di jarimu. Tarik ke atas untuk Turbo. Gas otomatis."
          />
          <div>
            <p className="text-xs font-bold text-zinc-700 mb-1.5">Pilih pembalap</p>
            <div className="grid grid-cols-3 gap-2">
              {KARAKTER_LIST.map(c => (
                <button key={c} type="button" onClick={() => { sound.countdown(false); try { saveAvatarProfile({ ageGroup: JENJANG_PROFIL[c] }); } catch { /* profil lokal opsional */ } setKarakter(c); setStarted(true); }} className={`gs-kartu-biru p-2 text-center hover:brightness-95 transition ${c === profilKarakter ? 'ring-2 ring-[#0369a1]' : ''}`}>
                  {c === profilKarakter && <span className="block text-[9px] font-black uppercase text-[#0369a1]">Sesuai profilmu</span>}
                  <img src={`/assets/kart/${c}-potret.webp`} alt={KARAKTER[c].nama} className="mx-auto h-20 w-auto object-contain" loading="lazy" />
                  <span className="block text-sm font-black text-[#080b14]">{KARAKTER[c].nama}</span>
                  <span className="block text-[10px] font-bold text-[#0369a1]">{KARAKTER[c].jenjang}</span>
                  <span className="block text-[10px] leading-tight text-zinc-700 mt-0.5">{KARAKTER[c].ciri}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-zinc-500">Keyboard: panah atau A/D untuk belok, S rem, Spasi drift, Shift turbo, E pakai item. Gas otomatis pada mode Auto Gas dan Cruise.</p>
          <p className="text-[11px] text-zinc-500">Karakter pembalap orisinal Rutusdev. <a className="underline" href="/tools/game-studio/?kredit=1" target="_blank" rel="noopener noreferrer">Kredit aset</a></p>
        </div>
      </div>
    );
  }

  const blocking = paused || hud.phase !== 'racing' || !!result || !!question;

  return (
    <div className="fixed inset-0 z-50 bg-[#7cc36a] overflow-hidden touch-none select-none" style={{ touchAction: 'none' }}>
      <div ref={hostRef} className="absolute inset-0" />
      {ready && <RaceHUD hud={hud} karakter={karakter} />}
      <div className="absolute right-2 top-2 z-30 flex gap-2">
        <button type="button" onClick={() => updatePrefs({ mode: nextCtrlMode(prefs.mode) })} className="gs-btn-secondary flex items-center gap-1 px-2 py-2 text-xs font-bold" aria-label={`Kontrol: ${CTRL_MODE_LABEL[prefs.mode]}. Ketuk untuk ganti`}>
          {prefs.mode === 'joystick' ? <Joystick className="w-4 h-4" /> : <Hand className="w-4 h-4" />}
          <span>{CTRL_MODE_LABEL[prefs.mode]}</span>
        </button>
        <button type="button" onClick={toggleMute} className="gs-btn-secondary p-2" aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'} aria-pressed={muted}>
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button type="button" onClick={() => setPause(!paused)} className="gs-btn-secondary p-2" aria-label={paused ? 'Lanjutkan' : 'Jeda'}>
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>
        <button type="button" onClick={onExit} className="gs-btn-danger p-2" aria-label={exitLabel}>
          <X className="w-4 h-4" />
        </button>
      </div>
      {!ready && !loadError && <p className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">Memuat mesin balap...</p>}
      {loadError && (
        <div className="absolute inset-0 z-40 flex items-center justify-center p-4">
          <div className="rounded-2xl bg-white p-5 max-w-xs text-center space-y-3">
            <p className="text-sm font-semibold text-[#080b14]">{loadError}</p>
            <button type="button" className="gs-btn-primary px-4 py-2 text-sm" onClick={backToMenu}>Kembali</button>
          </div>
        </div>
      )}
      {ready && hud.phase === 'countdown' && !paused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <span className="text-8xl font-black text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.35)]">{hud.countdown || 'GO'}</span>
        </div>
      )}
      {question && !paused && (
        <KnowledgePanel
          gameId={gameId}
          mission={question.mission}
          allMissions={missions}
          gateLabel={question.label}
          onSubmitAnswer={onSubmitAnswer}
          onAnswered={answered}
          onDone={finishQuestion}
        />
      )}
      {paused && !result && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 space-y-3">
            <h2 className="text-lg font-black text-[#080b14]">Jeda</h2>
            <DriveSwitch value={drive} onChange={changeDrive} />
            <button type="button" className="gs-btn-primary w-full px-4 py-2.5 text-sm" onClick={() => setPause(false)}>Lanjutkan</button>
            <button type="button" className="gs-btn-secondary w-full px-4 py-2.5 text-sm" onClick={restart}>
              <RotateCcw className="inline w-4 h-4 mr-1" />Ulangi balapan
            </button>
            <button type="button" className="gs-btn-secondary w-full px-4 py-2.5 text-sm" onClick={backToMenu}>Menu pilihan</button>
            <button type="button" className="gs-btn-danger w-full px-4 py-2.5 text-sm" onClick={onExit}>{exitLabel}</button>
          </div>
        </div>
      )}
      {result && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3 overflow-y-auto">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 space-y-3 my-auto">
            <div className="flex items-center gap-3">
              {karakter && (() => {
                const em = result.place <= Math.ceil(result.standings.length / 2) ? 'gembira' : 'kecewa';
                return <div className="shrink-0 text-center"><img src={`/assets/kart/${karakter}-potret.webp`} alt={KARAKTER[karakter].nama} className="h-16 w-16 rounded-full border-4 bg-sky-50 object-contain object-top" style={{ borderColor: EMOTION_COLOR[em], transform: em === 'gembira' ? 'rotate(-4deg) scale(1.05)' : 'translateY(2px)' }} /><span className="text-[10px] font-bold" style={{ color: '#334155' }}>{EMOTION_LABEL[em]}</span></div>;
              })()}
              <h2 className="text-lg font-black text-[#080b14]">{result.place === 1 ? 'Juara 1!' : `Finis posisi ${result.place}`}</h2>
            </div>
            {lastAward && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-center justify-between gap-2"><div><p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Medali balapan</p><p className="text-base font-black text-amber-950">{lastAward.medal === 'gold' ? '🥇 Emas' : lastAward.medal === 'silver' ? '🥈 Perak' : lastAward.medal === 'bronze' ? '🥉 Perunggu' : '🏁 Finisher'}</p></div><p className="text-xl font-black text-amber-950">+{lastAward.points} XP</p></div>
              <p className="mt-1 text-xs font-semibold text-amber-900">Gelar: {lastAward.title} · Total {lastAward.record.careerPoints} XP</p>
              <p className="mt-1 text-[10px] text-amber-800">Bonus: +25 XP tanpa tabrakan, +10 XP jika memakai jalur pintas.</p>
            </div>}
            <ol className="text-sm space-y-1">
              {result.standings.map(s => (
                <li key={s.name} className={`flex justify-between rounded-lg px-2 py-1 ${s.isPlayer ? 'bg-sky-100 font-black' : 'bg-zinc-50'}`}>
                  <span>{s.place}. {s.name}</span>
                  <span className="font-mono text-xs">{s.finished ? fmtTime(s.time) : 'Belum finis'}</span>
                </li>
              ))}
            </ol>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Putaran terbaik</dt><dd className="font-mono font-black">{fmtTime(result.bestLap)}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Drift berhasil</dt><dd className="font-black">{result.driftsCompleted}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Lompatan</dt><dd className="font-black">{result.jumps}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Item dipakai</dt><dd className="font-black">{result.itemsUsed}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Jalur pintas</dt><dd className="font-black">{result.shortcutsUsed}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Tabrakan</dt><dd className="font-black">{result.collisions}</dd></div>
            </dl>
            {result.mode === 'knowledge' && (
              <p className="text-xs text-zinc-700">Soal benar {tallyRef.current.correct} dari {tallyRef.current.asked}. XP tercatat satu kali per soal dan per balapan.</p>
            )}
            <button type="button" className="gs-btn-primary w-full px-4 py-2.5 text-sm" onClick={restart}>Balap lagi</button>
            <button type="button" className="gs-btn-secondary w-full px-4 py-2.5 text-sm" onClick={backToMenu}>Menu pilihan</button>
            <button type="button" className="gs-btn-danger w-full px-4 py-2.5 text-sm" onClick={onExit}>{exitLabel}</button>
          </div>
        </div>
      )}
      {ready && <TouchControls input={input} disabled={blocking} mode={prefs.mode} drive={drive} />}
    </div>
  );
}
