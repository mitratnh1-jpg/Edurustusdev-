import type { HudSnapshot } from '../core/GameEvents';
import { ITEM_LABEL } from '../items/ItemSystem';
import { EMOTION_COLOR, EMOTION_LABEL } from '../core/Emotion';
import type { KarakterId } from '../config/karakter';
import { potretKarakter } from '../../../karakterBersama';

export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00.0';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

const TIER_LABEL = ['', 'Drift kecil', 'Drift stabil', 'Drift sempurna'];
const TIER_COLOR = ['bg-white/20', 'bg-sky-400', 'bg-orange-400', 'bg-violet-400'];

function ordinal(n: number): string {
  return `${n}`;
}

export function RaceHUD({ hud, karakter }: { hud: HudSnapshot; karakter: KarakterId }) {
  const speedPct = Math.min(100, (hud.speed / (hud.topSpeed * 1.38)) * 100);
  const status: string[] = [];
  if (hud.onDirt) status.push('Jalur tanah, pakai turbo');
  if (hud.slowed) status.push('Terhambat');
  if (hud.recovering) status.push('Kembali ke lintasan');
  return (
    <div className="absolute left-2 top-2 z-20 flex flex-col gap-1.5 text-white pointer-events-none max-w-[62vw]" aria-live="off">
      <div className="rounded-xl bg-black/55 px-3 py-1.5 backdrop-blur-sm flex items-center gap-3">
        <div className="flex flex-col items-center leading-none" aria-label={`Ekspresi pengemudi: ${EMOTION_LABEL[hud.emotion]}`}>
          <img src={potretKarakter(karakter)} alt="" className="h-11 w-11 rounded-full object-cover object-top bg-white/15 border-2 transition-transform duration-150" style={{ borderColor: EMOTION_COLOR[hud.emotion], transform: hud.emotion === 'terkejut' ? 'rotate(-6deg) scale(1.08)' : hud.emotion === 'antusias' || hud.emotion === 'gembira' ? 'scale(1.1)' : hud.emotion === 'kecewa' ? 'translateY(2px)' : 'none' }} />
          <span className="mt-0.5 text-[9px] font-black" style={{ color: EMOTION_COLOR[hud.emotion] }}>{EMOTION_LABEL[hud.emotion]}</span>
        </div>
        <div className="text-center leading-none">
          <p className="text-2xl font-black">{ordinal(hud.place)}<span className="text-xs font-bold text-white/70">/{hud.racers}</span></p>
          <p className="text-[10px] font-bold text-white/70">Posisi</p>
        </div>
        <div>
          <p className="text-xs font-bold">Putaran {hud.lap}/{hud.laps}</p>
          <p className="font-mono text-lg font-black leading-tight">{fmtTime(hud.time)}</p>
          {hud.bestLap > 0 && <p className="text-[11px] text-white/80">Terbaik {fmtTime(hud.bestLap)}</p>}
        </div>
      </div>
      <div className="rounded-xl bg-black/55 px-3 py-1.5 backdrop-blur-sm w-40">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-bold">Kecepatan</span>
          <span className="font-mono text-sm font-black">{Math.round(hud.speed / 4)}</span>
        </div>
        <div className="h-2 rounded-full bg-white/20 overflow-hidden">
          <div className={`h-full ${hud.boosting ? 'bg-orange-400' : 'bg-emerald-400'}`} style={{ width: `${speedPct}%` }} />
        </div>
        <p className="mt-1.5 text-[11px] font-bold">Energi turbo</p>
        <div className="h-2 rounded-full bg-white/20 overflow-hidden">
          <div className="h-full bg-orange-400" style={{ width: `${Math.round(hud.turboEnergy * 100)}%` }} />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {hud.item && <span className="rounded-full bg-sky-500 px-3 py-1 text-[11px] font-black">{ITEM_LABEL[hud.item]}</span>}
        {hud.shield && <span className="rounded-full bg-sky-700 px-3 py-1 text-[11px] font-black">Perisai aktif</span>}
        {hud.drifting && <span className={`rounded-full px-3 py-1 text-[11px] font-black ${TIER_COLOR[hud.driftTier]}`}>{hud.driftTier > 0 ? TIER_LABEL[hud.driftTier] : 'Drift...'}</span>}
        {status.map(s => (
          <span key={s} className="rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold">{s}</span>
        ))}
      </div>
    </div>
  );
}
