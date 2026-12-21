import { DIFFICULTY_OPTIONS, difficultySummaryForGenre } from '../difficulty';
import type { DifficultyLevel, GameGenre } from '../types';

interface DifficultySelectorProps {
  value: DifficultyLevel;
  onChange: (level: DifficultyLevel) => void;
  genre?: GameGenre;
  baseEscapeLives?: number;
  compact?: boolean;
  label?: string;
}

export function DifficultySelector({
  value,
  onChange,
  genre,
  baseEscapeLives,
  compact = false,
  label = 'Tingkat Kesulitan',
}: DifficultySelectorProps) {
  return (
    <div className="space-y-2">
      <span className="block text-xs font-bold text-zinc-800">{label}</span>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label={label}>
        {DIFFICULTY_OPTIONS.map(opt => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.id)}
              className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-center transition-colors flex flex-col items-center justify-center gap-0.5 ${
                active
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-white text-zinc-800 border-[#e5e0da] hover:bg-[#f4f1ec]'
              }`}
              style={active ? { backgroundColor: opt.accent } : undefined}
            >
              <span className={compact ? 'text-xs font-extrabold leading-none' : 'text-sm font-extrabold leading-none'}>
                {opt.label}
              </span>
              {!compact && (
                <span className={`text-[10px] font-medium leading-tight ${active ? 'text-white/90' : 'text-zinc-500'}`}>
                  {opt.englishLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {genre ? (
        <p className="text-[11px] text-zinc-600 leading-snug">
          {difficultySummaryForGenre(genre, value, baseEscapeLives)}
        </p>
      ) : (
        <p className="text-[11px] text-zinc-600 leading-snug">
          {(DIFFICULTY_OPTIONS.find(o => o.id === value) || DIFFICULTY_OPTIONS[1]).description}
        </p>
      )}
    </div>
  );
}
