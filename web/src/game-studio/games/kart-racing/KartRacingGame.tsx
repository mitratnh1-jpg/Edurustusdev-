import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { useHideAssistant } from '../../hideAssistant';
import { KART_CLASSES, KART_CLASS_LIST, type KartClass } from './config/vehicles';
import { InputState } from './controls/inputState';
import { TouchControls } from './controls/TouchControls';
import type { HudSnapshot, KartGameBridge, KartGameEvent, RaceResult } from './core/GameEvents';
import { GREEN_VALLEY } from './track/greenValley';
import { RaceHUD, fmtTime } from './ui/RaceHUD';

interface Props {
  onExit: () => void;
  exitLabel?: string;
}

const CLASS_TEXT: Record<KartClass, string> = {
  speed: 'Paling cepat, tetapi cengkeraman lebih rendah.',
  balanced: 'Seimbang dan mudah dikendalikan.',
  heavy: 'Berat, stabil, dan tahan benturan.',
};

const INITIAL_HUD: HudSnapshot = { phase: 'countdown', countdown: 3, speed: 0, topSpeed: 430, lap: 1, laps: 3, time: 0, lapTime: 0, turboEnergy: 0, boosting: false, drifting: false, driftTier: 0, checkpoint: 0, checkpoints: 4, bestLap: 0 };

export function KartRacingGame({ onExit, exitLabel = 'Keluar' }: Props) {
  useHideAssistant();
  const [kartClass, setKartClass] = useState<KartClass | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [loadError, setLoadError] = useState('');
  const [ready, setReady] = useState(false);
  const input = useMemo(() => new InputState(), []);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<KartGameBridge | null>(null);
  const pausedRef = useRef(false);

  const reducedMotion = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);

  const setPause = useCallback((p: boolean) => {
    pausedRef.current = p;
    setPaused(p);
    const b = bridgeRef.current;
    if (!b) return;
    if (p) b.pause();
    else b.resume();
  }, []);

  useEffect(() => {
    if (!kartClass || !hostRef.current) return;
    let cancelled = false;
    setReady(false);
    setLoadError('');
    setResult(null);
    setPaused(false);
    pausedRef.current = false;
    import('./core/Game')
      .then(({ createKartGame }) => {
        if (cancelled || !hostRef.current) return;
        const bridge = createKartGame({
          parent: hostRef.current,
          track: GREEN_VALLEY,
          kartClass,
          input,
          reducedMotion: !!reducedMotion,
          callbacks: {
            onHud: s => setHud(s),
            onEvent: (e: KartGameEvent) => {
              if (e.type === 'race:finished') setResult(e.result);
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
  }, [kartClass, input, reducedMotion]);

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

  const restart = () => {
    setResult(null);
    setPause(false);
    bridgeRef.current?.restart();
  };

  if (!kartClass) {
    return (
      <div className="min-h-screen bg-[#fcfbfa] p-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-[#e5e0da] bg-white p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-[#0369a1]">Prototipe</p>
              <h1 className="text-xl font-black text-[#080b14] break-words">Rutusdev Kart Racing</h1>
              <p className="text-sm text-zinc-600 mt-1">Lintasan {GREEN_VALLEY.name}, {GREEN_VALLEY.laps} putaran. Pilih kart Anda.</p>
            </div>
            <button type="button" onClick={onExit} className="gs-btn-danger p-2 shrink-0" aria-label="Tutup">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid gap-2">
            {KART_CLASS_LIST.map(c => (
              <button key={c} type="button" onClick={() => setKartClass(c)} className="gs-kartu-biru p-3 text-left hover:brightness-95 transition">
                <span className="block text-sm font-black text-[#080b14]">{KART_CLASSES[c].label}</span>
                <span className="block text-xs text-zinc-700">{CLASS_TEXT[c]}</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500">Keyboard: panah atau WASD, Spasi untuk drift, Shift untuk turbo.</p>
        </div>
      </div>
    );
  }

  const blocking = paused || hud.phase !== 'racing' || !!result;

  return (
    <div className="fixed inset-0 z-50 bg-[#7cc36a] overflow-hidden touch-none select-none" style={{ touchAction: 'none' }}>
      <div ref={hostRef} className="absolute inset-0" />
      {ready && <RaceHUD hud={hud} />}
      <div className="absolute right-2 top-2 z-30 flex gap-2">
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
            <button type="button" className="gs-btn-primary px-4 py-2 text-sm" onClick={() => setKartClass(null)}>Kembali</button>
          </div>
        </div>
      )}
      {ready && hud.phase === 'countdown' && !paused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <span className="text-8xl font-black text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.35)]">{hud.countdown || 'GO'}</span>
        </div>
      )}
      {paused && !result && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 space-y-3">
            <h2 className="text-lg font-black text-[#080b14]">Jeda</h2>
            <button type="button" className="gs-btn-primary w-full px-4 py-2.5 text-sm" onClick={() => setPause(false)}>Lanjutkan</button>
            <button type="button" className="gs-btn-secondary w-full px-4 py-2.5 text-sm" onClick={restart}>
              <RotateCcw className="inline w-4 h-4 mr-1" />Ulangi balapan
            </button>
            <button type="button" className="gs-btn-secondary w-full px-4 py-2.5 text-sm" onClick={() => { setKartClass(null); }}>Ganti kart</button>
            <button type="button" className="gs-btn-danger w-full px-4 py-2.5 text-sm" onClick={onExit}>{exitLabel}</button>
          </div>
        </div>
      )}
      {result && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 space-y-3">
            <h2 className="text-lg font-black text-[#080b14]">Balapan selesai</h2>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Waktu total</dt><dd className="font-mono font-black">{fmtTime(result.totalTime)}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Putaran terbaik</dt><dd className="font-mono font-black">{fmtTime(result.bestLap)}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Drift berhasil</dt><dd className="font-black">{result.driftsCompleted}</dd></div>
              <div className="gs-kartu-biru p-2"><dt className="text-[11px] text-zinc-600">Tabrakan</dt><dd className="font-black">{result.collisions}</dd></div>
            </dl>
            <ol className="text-xs text-zinc-700 space-y-0.5">
              {result.lapTimes.map((t, i) => (
                <li key={i} className="flex justify-between"><span>Putaran {i + 1}</span><span className="font-mono">{fmtTime(t)}</span></li>
              ))}
            </ol>
            <button type="button" className="gs-btn-primary w-full px-4 py-2.5 text-sm" onClick={restart}>Balap lagi</button>
            <button type="button" className="gs-btn-secondary w-full px-4 py-2.5 text-sm" onClick={() => setKartClass(null)}>Ganti kart</button>
            <button type="button" className="gs-btn-danger w-full px-4 py-2.5 text-sm" onClick={onExit}>{exitLabel}</button>
          </div>
        </div>
      )}
      {ready && <TouchControls input={input} disabled={blocking} />}
    </div>
  );
}
