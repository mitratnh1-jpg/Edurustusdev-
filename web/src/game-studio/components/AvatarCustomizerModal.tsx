import { useEffect, useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import {
  AVATAR_ACCESSORIES,
  AVATAR_GENDER_OPTIONS,
  AVATAR_STYLE_OPTIONS,
  type AvatarAccessoryId,
  type AvatarGender,
  type AvatarProfile,
  type AvatarStyle,
  getAvatarProfile,
  saveAvatarProfile,
  subscribeAvatarProfile,
} from '../avatarProfile';
import type { CharacterPose } from '../characterRenderer';
import { AVATAR_OPTIONS } from '../templates';
import type { AvatarId } from '../types';
import { CharacterCompanion } from './CharacterCompanion';
import { MasteryProgressPanel } from './MasteryBadges';

interface AvatarCustomizerModalProps {
  avatarId: AvatarId;
  onAvatarChange: (id: AvatarId) => void;
  onClose: () => void;
}

const POSE_PREVIEWS: { id: CharacterPose; label: string }[] = [
  { id: 'idle', label: 'Santai' },
  { id: 'walk', label: 'Jalan' },
  { id: 'run', label: 'Lari' },
  { id: 'jump', label: 'Lompat' },
  { id: 'interact', label: 'Aksi' },
  { id: 'think', label: 'Pikir' },
  { id: 'celebrate', label: 'Berhasil' },
  { id: 'hurt', label: 'Terkejut' },
  { id: 'defeat', label: 'Gagal' },
];

export function AvatarCustomizerModal({
  avatarId,
  onAvatarChange,
  onClose,
}: AvatarCustomizerModalProps) {
  const [profile, setProfile] = useState<AvatarProfile>(() => getAvatarProfile());
  const [pose, setPose] = useState<CharacterPose>('idle');

  useEffect(() => {
    return subscribeAvatarProfile(setProfile);
  }, []);

  function updateGender(gender: AvatarGender) {
    setProfile(saveAvatarProfile({ gender }));
  }

  function updateStyle(style: AvatarStyle) {
    setProfile(saveAvatarProfile({ style }));
  }

  function updateAccessory(accessory: AvatarAccessoryId) {
    if (!profile.unlockedAccessories.includes(accessory)) return;
    setProfile(saveAvatarProfile({ accessory }));
  }

  const genderCount = AVATAR_ACCESSORIES.filter(a => profile.unlockedAccessories.includes(a.id)).length;

  return (
    <div
      className="gs-scroll-panel fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gs-avatar-title"
    >
      <div className="gs-scroll-panel w-full max-w-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-[#fffdf7] border-2 border-[#e5e0da] p-4 sm:p-6 shadow-2xl gs-pop space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wide text-[#0369a1]">
              Sistem Avatar Bersama
            </p>
            <h2 id="gs-avatar-title" className="text-lg sm:text-xl font-black text-[#0f2942] mt-0.5">
              Kustomisasi Karakter Petualang
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Pilihan karakter ini otomatis dipakai di Adventure, Escape, Sort &amp; Match, dan Quiz Racing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] text-white inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4">
          <div className="rounded-3xl bg-gradient-to-b from-sky-100 via-emerald-50 to-amber-50 border-2 border-white shadow-inner p-4 flex flex-col items-center gap-3">
            <div className="rounded-2xl bg-white/80 border border-sky-200 p-2 shadow-sm">
              <CharacterCompanion
                avatarId={avatarId}
                gender={profile.gender}
                style={profile.style}
                accessory={profile.accessory}
                pose={pose}
                size={136}
              />
            </div>

            <div className="w-full space-y-1.5">
              <span className="block text-[10px] font-black uppercase tracking-wide text-slate-600 text-center">
                Coba Animasi
              </span>
              <div className="grid grid-cols-3 gap-1">
                {POSE_PREVIEWS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPose(p.id)}
                    className={`min-h-[34px] rounded-xl text-[11px] font-bold px-1.5 border transition-all ${
                      pose === p.id
                        ? 'bg-[#0284c7] text-white border-[#0369a1]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full rounded-xl bg-white/85 border border-slate-200 px-3 py-2 text-[11px] text-slate-700 tabular-nums space-y-0.5">
              <div className="flex justify-between">
                <span>Aksesori terbuka</span>
                <b className="text-[#0f2942]">{genderCount}/{AVATAR_ACCESSORIES.length}</b>
              </div>
              <div className="flex justify-between">
                <span>Total bintang</span>
                <b className="text-amber-700">{profile.stats.totalStars}</b>
              </div>
              <div className="flex justify-between">
                <span>Skor kumulatif</span>
                <b className="text-[#0369a1]">{profile.stats.totalScore}</b>
              </div>
            </div>
          </div>

          <div className="space-y-4 min-w-0">
            <div className="space-y-1.5">
              <span className="block text-xs font-black text-[#0f2942]">Karakter Utama</span>
              <div className="grid grid-cols-2 gap-2">
                {AVATAR_GENDER_OPTIONS.map(opt => {
                  const active = profile.gender === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateGender(opt.id)}
                      className={`min-h-[54px] rounded-2xl border-2 px-3 py-2 text-left transition-all flex items-center justify-between gap-2 ${
                        active
                          ? 'border-[#0284c7] bg-sky-50 text-[#0f2942] shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-black">{opt.label}</span>
                        <span className="block text-[11px] text-slate-600 truncate">{opt.tagline}</span>
                      </span>
                      {active && <Check className="w-4 h-4 text-[#0284c7] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-black text-[#0f2942]">Desain Karakter</span>
              <div className="grid grid-cols-2 gap-2">
                {AVATAR_STYLE_OPTIONS.map(st => {
                  const active = profile.style === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateStyle(st.id)}
                      className={`min-h-[52px] rounded-2xl border-2 px-3 py-2 text-left transition-all ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 text-[#0f2942]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="block text-sm font-black">{st.label}</span>
                      <span className="block text-[11px] text-slate-600 line-clamp-1">
                        {profile.gender === 'perempuan' ? st.perempuanDesc : st.lakiDesc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-black text-[#0f2942]">Kostum &amp; Topi Peran</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {AVATAR_OPTIONS.map(av => {
                  const active = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onAvatarChange(av.id)}
                      className={`min-h-[44px] rounded-xl border-2 px-2.5 py-1.5 text-xs font-bold flex items-center gap-2 transition-all ${
                        active
                          ? 'border-[#0284c7] bg-sky-50 text-[#0f2942]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" style={{ background: av.coat }} />
                      <span className="truncate">{av.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-black text-[#0f2942]">Aksesori Pencapaian</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {AVATAR_ACCESSORIES.map(acc => {
                  const unlocked = profile.unlockedAccessories.includes(acc.id);
                  const active = profile.accessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => updateAccessory(acc.id)}
                      className={`min-h-[50px] rounded-xl border-2 px-2.5 py-1.5 text-left transition-all flex flex-col justify-center ${
                        !unlocked
                          ? 'border-slate-200 bg-slate-100 text-slate-500 opacity-80 cursor-not-allowed'
                          : active
                            ? 'border-amber-500 bg-amber-50 text-[#0f2942]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-amber-50/40'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-1 text-xs font-black">
                        <span className="truncate">{acc.label}</span>
                        {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
                        {active && unlocked && <Check className="w-3 h-3 text-amber-600 shrink-0" />}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 line-clamp-1">
                        {unlocked ? 'Siap dipakai' : acc.unlockHint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200">
          <MasteryProgressPanel />
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-6 rounded-2xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-black text-sm border-b-4 border-[#075985] active:translate-y-0.5 active:border-b-2 transition-all"
          >
            Simpan &amp; Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
