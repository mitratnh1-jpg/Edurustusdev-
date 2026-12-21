import type { HudSnapshot } from '../core/GameEvents';

export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00.0';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

const TIER_LABEL = ['', 'Drift kecil', 'Drift stabil', 'Drift sempurna'];
const TIER_COLOR = ['bg-white/20', 'bg-sky-400', 'bg-orange-400', 'bg-violet-400'];

export function RaceHUD({ hud }: { hud: HudSnapshot }) {
  const speedPct = Math.min(100, (hud.speed / (hud.topSpeed * 1.38)) * 100);
  return (
    <div className="absolute left-2 top-2 z-20 flex flex-col gap-1.5 text-white pointer-events-none max-w-[60vw]" aria-live="off">
      <div className="rounded-xl bg-black/55 px-3 py-1.5 backdrop-blur-sm">
        <p className="text-xs font-bold">Putaran {hud.lap}/{hud.laps}</p>
        <p className="font-mono text-lg font-black leading-tight">{fmtTime(hud.time)}</p>
        {hud.bestLap > 0 && <p className="text-[11px] text-white/80">Terbaik {fmtTime(hud.bestLap)}</p>}
      </div>
      <div className="rounded-xl bg-black/55 px-3 py-1.5 backdrop-blur-sm w-40">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-bold">Kecepatan</span>
          <span className="font-mono text-sm font-black">{Math.round(hud.speed / 4)}</span>
        </div>
        <div className="h-2 rounded-full bg-white/20 overflow-hidden">
          <div className={`h-full ${hud.boosting ? 'bg-orange-400' : 'bg-emerald-400'}`} style={{ width: `${speedPct}%` }} />
        </div>
        <div className="mt-1.5 flex items-baseline justify-between">
          <span className="text-[11px] font-bold">Energi turbo</span>
        </div>
        <div className="h-2 rounded-full bg-white/20 overflow-hidden">
          <div className="h-full bg-orange-400" style={{ width: `${Math.round(hud.turboEnergy * 100)}%` }} />
        </div>
      </div>
      {hud.drifting && (
        <div className={`rounded-full px-3 py-1 text-[11px] font-black ${TIER_COLOR[hud.driftTier]} text-white`}>{hud.driftTier > 0 ? TIER_LABEL[hud.driftTier] : 'Drift...'}</div>
      )}
    </div>
  );
}
