import { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import { AVATAR_GENDER_OPTIONS, getAvatarProfile, saveAvatarProfile, subscribeAvatarProfile, type AvatarGender } from '../avatarProfile';
import { resolveGenre } from '../contentAdapter';
import { AVATAR_OPTIONS, BIOMES, GENRE_CATALOG } from '../templates';
import { CharacterCompanion } from './CharacterCompanion';
import { DifficultySelector } from './DifficultySelector';
import type { AvatarId, DifficultyLevel, GameRecord } from '../types';

interface SessionSetupModalProps {
  game: GameRecord;
  difficulty: DifficultyLevel;
  avatarId: AvatarId;
  busy?: boolean;
  onDifficultyChange: (level: DifficultyLevel) => void;
  onAvatarChange: (avatar: AvatarId) => void;
  onStart: () => void;
  onCancel: () => void;
}

export function SessionSetupModal({
  game,
  difficulty,
  avatarId,
  busy = false,
  onDifficultyChange,
  onAvatarChange,
  onStart,
  onCancel,
}: SessionSetupModalProps) {
  const [gender, setGender] = useState<AvatarGender>(() => getAvatarProfile().gender);
  useEffect(() => subscribeAvatarProfile(p => setGender(p.gender)), []);
  const genre = resolveGenre(game.config, game.genre);
  const genreMeta = GENRE_CATALOG.find(g => g.id === genre) || GENRE_CATALOG[0];
  const biome = BIOMES[game.theme] || BIOMES.hutan;
  const taskCount = genre === 'sort-match' && game.config.sortItems?.length
    ? game.config.sortItems.length
    : game.config.missions.length;
  const taskLabel = genre === 'sort-match' ? 'kartu' : 'misi';

  return (
    <div
      className="gs-scroll-panel fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gs-setup-title"
    >
      <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">
              {genreMeta.name} · {biome.label}
            </p>
            <h2 id="gs-setup-title" className="text-lg sm:text-xl font-extrabold text-[#080b14] leading-tight mt-0.5">
              {game.title}
            </h2>
            <p className="text-xs text-zinc-600 mt-1 tabular-nums">
              {game.subject} · {taskCount} {taskLabel} · {game.durationMin} menit
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup"
            className="w-9 h-9 rounded-xl bg-red-600 text-white hover:bg-red-700 inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="gs-sand p-3.5">
          <DifficultySelector
            value={difficulty}
            onChange={onDifficultyChange}
            genre={genre}
            baseEscapeLives={game.config.escapeLives}
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-bold text-zinc-800">Pilih Karakter</span>
          <div className="flex items-center gap-3 gs-sand p-2.5">
            <div className="rounded-xl bg-white border border-[#e5e0da] p-1 shrink-0">
              <CharacterCompanion avatarId={avatarId} pose="idle" size={68} />
            </div>
            <div className="grid grid-cols-2 gap-1.5 flex-1 min-w-0">
              {AVATAR_OPTIONS.map(av => (
                <button
                  key={av.id}
                  type="button"
                  aria-pressed={avatarId === av.id}
                  onClick={() => onAvatarChange(av.id)}
                  className={`min-h-[38px] rounded-xl border px-2 py-1 text-xs font-semibold flex items-center gap-1.5 ${
                    avatarId === av.id
                      ? 'border-[#0369a1] bg-sky-50 text-[#080b14]'
                      : 'border-[#e5e0da] bg-white text-zinc-700 hover:bg-[#f4f1ec]'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: av.coat }} />
                  <span className="truncate">{av.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Jenis karakter">
            {AVATAR_GENDER_OPTIONS.map(g => (
              <button
                key={g.id}
                type="button"
                aria-pressed={gender === g.id}
                onClick={() => setGender(saveAvatarProfile({ gender: g.id }).gender)}
                className={`min-h-[40px] rounded-xl border px-2 py-1 text-xs font-semibold ${
                  gender === g.id ? 'border-[#0369a1] bg-sky-50 text-[#080b14]' : 'border-[#e5e0da] bg-white text-zinc-700 hover:bg-[#f4f1ec]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-zinc-600">Karakter laki-laki dan perempuan punya kemampuan yang sama; hanya penampilannya yang berbeda.</p>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="gs-btn-secondary flex-1 py-2.5 text-sm font-semibold"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onStart}
            disabled={busy}
            className="gs-btn-primary flex-[1.5] py-2.5 text-sm font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>{busy ? 'Memulai...' : 'Mulai Bermain'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
