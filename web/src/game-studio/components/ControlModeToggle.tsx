import { Gamepad2, Hand } from 'lucide-react';
import type { CtrlMode } from '../controls';

interface ControlModeToggleProps {
  mode: CtrlMode;
  onChange: (next: CtrlMode) => void;
  compact?: boolean;
  dark?: boolean;
}

export function ControlModeToggle({ mode, onChange, compact = false, dark = true }: ControlModeToggleProps) {
  if (compact) {
    const next: CtrlMode = mode === 'flick' ? 'buttons' : 'flick';
    return (
      <button
        type="button"
        onClick={() => onChange(next)}
        aria-label={next === 'flick' ? 'Ganti ke Sentuh Jentik' : 'Ganti ke kontrol tombol'}
        className={`pointer-events-auto h-11 px-3 rounded-full inline-flex items-center gap-1.5 text-[11px] font-bold active:scale-95 transition-transform shrink-0 ${
          dark ? 'gs-hud-pill hover:bg-slate-900/80' : 'bg-white border border-[#e5e0da] text-[#080b14]'
        }`}
      >
        {mode === 'flick' ? <Hand className="w-4 h-4 text-amber-300 shrink-0" /> : <Gamepad2 className="w-4 h-4 text-sky-300 shrink-0" />}
        <span className="hidden sm:inline">{mode === 'flick' ? 'Jentik' : 'Tombol'}</span>
      </button>
    );
  }

  const opsi: { id: CtrlMode; label: string; Ikon: typeof Hand }[] = [
    { id: 'buttons', label: 'Tombol', Ikon: Gamepad2 },
    { id: 'flick', label: 'Sentuh Jentik', Ikon: Hand },
  ];
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {opsi.map(({ id, label, Ikon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={mode === id}
          onClick={() => onChange(id)}
          className={`py-2.5 px-2 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1 min-h-[44px] active:scale-[0.98] transition-all ${
            mode === id ? 'bg-[#0369a1] text-white border-transparent shadow-sm' : 'bg-white text-zinc-800 border-[#e5e0da] hover:bg-[#f4f1ec]'
          }`}
        >
          <Ikon className="w-4 h-4 shrink-0" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
