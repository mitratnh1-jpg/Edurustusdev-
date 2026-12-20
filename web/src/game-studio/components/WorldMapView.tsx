import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  Check,
  Compass,
  Crown,
  Flag,
  FlaskConical,
  KeyRound,
  Lock,
  Play,
  Rocket,
  RotateCcw,
  Shield,
  Star,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  findNextPlayableLevel,
  getCampaignSummary,
  isLevelUnlocked,
  isWorldCompleted,
  isWorldUnlocked,
  WORLD_THEMES,
} from '../campaign';
import type { CampaignProgressState } from '../campaign';
import {
  getAvatarProfile,
  subscribeAvatarProfile,
  type AvatarProfile,
} from '../avatarProfile';
import { pickAdaptiveReviewCandidates } from '../masteryEngine';
import { GENRE_CATALOG } from '../templates';
import { AdaptiveReviewModal } from './AdaptiveReviewModal';
import { AvatarCustomizerModal } from './AvatarCustomizerModal';
import { CharacterCompanion } from './CharacterCompanion';
import { DualXpBadge, useMasteryState } from './MasteryBadges';
import type { AppMode, AvatarId, CampaignLevel, CampaignReward, CampaignWorld, GameRecord, WorldThemeId } from '../types';

interface WorldMapViewProps {
  game: GameRecord;
  progress: CampaignProgressState;
  playerName: string;
  mode?: 'solo' | 'class';
  roomCode?: string;
  appMode?: AppMode;
  avatarId?: AvatarId;
  previewMode?: boolean;
  unlockedBannerWorld?: CampaignWorld | null;
  onAvatarChange?: (id: AvatarId) => void;
  onDismissUnlockBanner?: () => void;
  onPlayLevel: (world: CampaignWorld, level: CampaignLevel) => void;
  onResetProgress?: () => void;
  onExit: () => void;
}

function RewardIcon({ icon, className }: { icon: CampaignReward['icon']; className?: string }) {
  if (icon === 'compass') return <Compass className={className} />;
  if (icon === 'bolt') return <Zap className={className} />;
  if (icon === 'key') return <KeyRound className={className} />;
  if (icon === 'crown') return <Crown className={className} />;
  if (icon === 'flag') return <Flag className={className} />;
  if (icon === 'flask') return <FlaskConical className={className} />;
  if (icon === 'rocket') return <Rocket className={className} />;
  return <Shield className={className} />;
}

function WorldLandmarkSvg({ themeId, locked }: { themeId: WorldThemeId; locked: boolean }) {
  const theme = WORLD_THEMES[themeId] || WORLD_THEMES['kamp-pelatihan'];
  const top = locked ? '#cbd5e1' : theme.islandTop;
  const side = locked ? '#64748b' : theme.islandSide;
  const main = locked ? '#94a3b8' : theme.accent;
  const dark = locked ? '#475569' : theme.accentDark;

  return (
    <svg viewBox="0 0 120 96" className="w-24 h-20 sm:w-28 sm:h-22 drop-shadow-sm" aria-hidden="true">
      <ellipse cx="60" cy="84" rx="44" ry="8" fill="rgba(15,23,42,0.16)" />
      <path d="M16 64 C16 56 36 50 60 50 C84 50 104 56 104 64 L96 76 C88 83 32 83 24 76 Z" fill={side} />
      <ellipse cx="60" cy="63" rx="44" ry="13" fill={top} />
      <ellipse cx="60" cy="61" rx="34" ry="8" fill="rgba(255,255,255,0.28)" />

      {themeId === 'kamp-pelatihan' && (
        <g>
          <path d="M36 58 L60 22 L84 58 Z" fill={locked ? '#64748b' : '#ffffff'} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
          <path d="M51 58 L60 39 L69 58 Z" fill={dark} />
          <line x1="60" y1="22" x2="60" y2="10" stroke={dark} strokeWidth="3" strokeLinecap="round" />
          <path d="M60 11 L74 16 L60 21 Z" fill={locked ? '#94a3b8' : '#facc15'} />
          <circle cx="28" cy="54" r="7" fill={locked ? '#64748b' : '#15803d'} />
          <circle cx="92" cy="54" r="6" fill={locked ? '#64748b' : '#16a34a'} />
        </g>
      )}

      {themeId === 'kota-digital' && (
        <g>
          <rect x="30" y="34" width="16" height="28" rx="3" fill={dark} />
          <rect x="49" y="18" width="22" height="44" rx="4" fill={main} stroke="#ffffff" strokeWidth="2" />
          <rect x="74" y="29" width="16" height="33" rx="3" fill={dark} />
          <rect x="54" y="25" width="4" height="5" rx="1" fill="#fef08a" />
          <rect x="62" y="25" width="4" height="5" rx="1" fill="#e0f2fe" />
          <rect x="54" y="35" width="4" height="5" rx="1" fill="#e0f2fe" />
          <rect x="62" y="35" width="4" height="5" rx="1" fill="#fef08a" />
          <rect x="35" y="40" width="6" height="4" rx="1" fill="#bae6fd" />
          <rect x="79" y="36" width="6" height="4" rx="1" fill="#bae6fd" />
        </g>
      )}

      {themeId === 'jalur-data' && (
        <g>
          <path d="M28 58 Q60 12 92 58" fill="none" stroke={dark} strokeWidth="9" strokeLinecap="round" />
          <path d="M28 58 Q60 12 92 58" fill="none" stroke={locked ? '#cbd5e1' : '#fef08a'} strokeWidth="4" strokeDasharray="6 6" />
          <rect x="44" y="24" width="32" height="14" rx="6" fill={locked ? '#64748b' : '#0f172a'} />
          <rect x="49" y="28" width="22" height="6" rx="3" fill={locked ? '#cbd5e1' : '#facc15'} />
          <circle cx="28" cy="56" r="5" fill={dark} />
          <circle cx="92" cy="56" r="5" fill={dark} />
        </g>
      )}

      {themeId === 'menara-server' && (
        <g>
          <rect x="43" y="14" width="34" height="48" rx="6" fill={locked ? '#475569' : '#1e1b4b'} stroke={main} strokeWidth="3" />
          <rect x="49" y="22" width="22" height="7" rx="2" fill={main} />
          <rect x="49" y="34" width="22" height="7" rx="2" fill={locked ? '#64748b' : '#38bdf8'} />
          <rect x="49" y="46" width="22" height="7" rx="2" fill={main} />
          <circle cx="54" cy="25.5" r="1.8" fill="#a7f3d0" />
          <circle cx="54" cy="37.5" r="1.8" fill="#fef08a" />
          <circle cx="54" cy="49.5" r="1.8" fill="#a7f3d0" />
          <line x1="60" y1="14" x2="60" y2="6" stroke={dark} strokeWidth="3" />
          <circle cx="60" cy="6" r="3.5" fill={locked ? '#94a3b8' : '#34d399'} />
        </g>
      )}

      {themeId === 'laboratorium-sains' && (
        <g>
          <path d="M32 58 A28 28 0 0 1 88 58 Z" fill={locked ? '#cbd5e1' : '#ecfeff'} stroke={dark} strokeWidth="3" />
          <rect x="49" y="24" width="22" height="34" rx="5" fill={main} opacity="0.85" />
          <circle cx="60" cy="37" r="7" fill={locked ? '#94a3b8' : '#fef08a'} />
          <rect x="30" y="54" width="60" height="8" rx="4" fill={dark} />
        </g>
      )}

      {themeId === 'pulau-tropis' && (
        <g>
          <path d="M40 60 L58 24 L82 60 Z" fill={locked ? '#64748b' : '#0f766e'} />
          <rect x="54" y="16" width="12" height="34" rx="4" fill={locked ? '#cbd5e1' : '#ffffff'} stroke={dark} strokeWidth="2" />
          <path d="M52 18 L60 10 L68 18 Z" fill={locked ? '#64748b' : '#ef4444'} />
          <circle cx="60" cy="14" r="3" fill={locked ? '#94a3b8' : '#fef08a'} />
        </g>
      )}

      {themeId === 'kerajaan-kuno' && (
        <g>
          <rect x="34" y="28" width="52" height="32" rx="4" fill={locked ? '#94a3b8' : '#fef3c7'} stroke={dark} strokeWidth="3" />
          <path d="M34 28 L34 18 L43 24 L52 14 L60 24 L68 14 L77 24 L86 18 L86 28 Z" fill={locked ? '#64748b' : '#facc15'} stroke={dark} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M52 60 L52 44 A8 8 0 0 1 68 44 L68 60 Z" fill={dark} />
        </g>
      )}

      {themeId === 'luar-angkasa' && (
        <g>
          <ellipse cx="60" cy="36" rx="30" ry="9" fill="none" stroke={locked ? '#94a3b8' : '#fde047'} strokeWidth="4" />
          <circle cx="60" cy="36" r="16" fill={main} stroke="#ffffff" strokeWidth="2.5" />
          <path d="M46 42 Q60 32 74 42" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="2.5" />
          <circle cx="34" cy="24" r="3" fill="#ffffff" />
          <circle cx="88" cy="22" r="2.5" fill="#fef08a" />
        </g>
      )}
    </svg>
  );
}

export function WorldMapView({
  game,
  progress,
  playerName,
  mode = 'solo',
  roomCode,
  appMode,
  avatarId = 'penjelajah',
  previewMode = false,
  unlockedBannerWorld,
  onAvatarChange,
  onDismissUnlockBanner,
  onPlayLevel,
  onResetProgress,
  onExit,
}: WorldMapViewProps) {
  const campaign = game.config.campaign;
  const mastery = useMasteryState();
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showAdaptiveReview, setShowAdaptiveReview] = useState(false);
  const [avatarProfile, setAvatarProfile] = useState<AvatarProfile>(() => getAvatarProfile());

  useEffect(() => {
    return subscribeAvatarProfile(setAvatarProfile);
  }, []);

  const summary = useMemo(
    () => (campaign ? getCampaignSummary(campaign, progress) : null),
    [campaign, progress],
  );
  const nextPlayable = useMemo(
    () => (campaign ? findNextPlayableLevel(campaign, progress) : null),
    [campaign, progress],
  );
  const reviewCandidates = useMemo(
    () => pickAdaptiveReviewCandidates(game.id, game.config.missions, 3),
    [game.id, game.config.missions, mastery.questions],
  );

  if (!campaign || !summary) return null;

  const selectedWorld = campaign.worlds.find(w => w.worldId === selectedWorldId) || null;
  const selectedWorldIdx = selectedWorld ? campaign.worlds.indexOf(selectedWorld) : -1;
  const selectedUnlocked = selectedWorldIdx >= 0 ? isWorldUnlocked(campaign, selectedWorldIdx, progress) : false;

  return (
    <div className="gs-world-map-bg min-h-screen w-full flex flex-col relative overflow-x-clip text-[#0f2942]">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <svg className="gs-cloud-drift absolute top-16 left-6 w-32 h-14 opacity-75" viewBox="0 0 120 50">
          <path d="M25 40 H95 A16 16 0 0 0 92 9 A22 22 0 0 0 49 12 A15 15 0 0 0 25 40 Z" fill="#ffffff" />
        </svg>
        <svg className="gs-cloud-drift-slow absolute top-24 right-8 w-40 h-16 opacity-65" viewBox="0 0 120 50">
          <path d="M25 40 H95 A16 16 0 0 0 92 9 A22 22 0 0 0 49 12 A15 15 0 0 0 25 40 Z" fill="#ffffff" />
        </svg>
        <div className="absolute -top-12 right-10 w-44 h-44 rounded-full bg-[#ffd66b]/55 blur-2xl" />
        <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-[#bbf7d0]/60 to-transparent" />
      </div>

      <header className="sticky top-0 z-20 px-3 sm:px-6 py-3 bg-[#fffdf7]/88 backdrop-blur-md border-b-2 border-white shadow-sm">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] border-2 border-[#fca5a5] inline-flex items-center justify-center shrink-0 transition-colors"
              aria-label="Keluar dari Peta Dunia"
              title="Keluar"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-black leading-tight truncate text-[#0f2942]">
                  {game.title}
                </h1>
                {previewMode && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#fef3c7] text-[#92400e] border border-[#fcd34d] shrink-0">
                    Pratinjau
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-700 truncate">
                {game.subject} · {playerName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!previewMode && onAvatarChange && (
              <button
                type="button"
                onClick={() => setShowCustomizer(true)}
                className="min-h-[44px] min-w-[44px] pl-1 pr-2.5 rounded-2xl bg-[#f0f9ff] hover:bg-[#e0f2fe] text-[#0c4a6e] border-2 border-[#7dd3fc] inline-flex items-center gap-1.5 transition-colors"
                aria-label="Kustomisasi Karakter"
                title="Ganti Karakter & Aksesori"
              >
                <span className="w-8 h-8 rounded-xl bg-white border border-sky-200 flex items-center justify-center overflow-hidden shrink-0">
                  <CharacterCompanion
                    avatarId={avatarId}
                    gender={avatarProfile.gender}
                    style={avatarProfile.style}
                    accessory={avatarProfile.accessory}
                    pose="idle"
                    size={36}
                  />
                </span>
                <span className="hidden sm:inline text-xs font-black">
                  Karakter
                </span>
              </button>
            )}
            <DualXpBadge compact />
            <div className="gs-cartoon-hud px-3 py-1.5 rounded-2xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-black tabular-nums">
              <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
              <span>{summary.totalStars}/{summary.maxStars}</span>
            </div>
            <div className="gs-cartoon-hud px-3 py-1.5 rounded-2xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-black tabular-nums">
              <Flag className="w-4 h-4 text-sky-600" />
              <span>{summary.completedWorlds}/{summary.totalWorlds} Dunia</span>
            </div>
            {nextPlayable && !summary.allDone && (
              <button
                type="button"
                onClick={() => onPlayLevel(nextPlayable.world, nextPlayable.level)}
                className="min-h-[44px] px-4 rounded-2xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-black text-xs sm:text-sm border-b-4 border-[#075985] active:translate-y-0.5 active:border-b-2 inline-flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Lanjutkan</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        <section className="gs-arena-mat px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#ffd66b] border-2 border-[#f59e0b] flex items-center justify-center shrink-0 text-[#78350f]">
              <Trophy className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-black text-[#0f2942]">
                {summary.allDone
                  ? 'Semua Dunia Selesai! Petualangan Berhasil Ditamatkan!'
                  : nextPlayable
                    ? `Misi Aktif: ${nextPlayable.world.title}`
                    : 'Pilih dunia untuk memulai petualangan'}
              </p>
              <div className="mt-1.5 flex items-center gap-2.5">
                <div className="flex-1 sm:w-52 h-3 rounded-full bg-white border-2 border-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#22c55e] to-[#0ea5e9] transition-all duration-500"
                    style={{ width: `${summary.pct}%` }}
                  />
                </div>
                <span className="text-xs font-black tabular-nums text-[#0f2942]">{summary.pct}%</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!previewMode && reviewCandidates.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAdaptiveReview(true)}
                className="min-h-[40px] px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white border-b-2 border-indigo-900 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Brain className="w-3.5 h-3.5" />
                <span>Pos Review ({reviewCandidates.length})</span>
              </button>
            )}
            <span className="text-xs font-bold text-slate-700 tabular-nums">
              Skor Terbaik: <b className="text-[#0f2942]">{summary.totalBestScore}</b>
            </span>
            {onResetProgress && !previewMode && summary.completedLevels > 0 && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] px-3 rounded-xl bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] border border-[#fca5a5] text-xs font-bold inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ulangi</span>
              </button>
            )}
          </div>
        </section>

        {game.instructions && <p className="px-1 text-sm text-slate-700 break-words">{game.instructions}</p>}

        <section aria-label="Peta Petualangan Dunia" className="relative py-2 sm:py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 relative">
            {campaign.worlds.map((world, idx) => {
              const theme = WORLD_THEMES[world.themeId] || WORLD_THEMES['kamp-pelatihan'];
              const unlocked = isWorldUnlocked(campaign, idx, progress);
              const completed = isWorldCompleted(world, progress);
              const isCurrent = unlocked && !completed && nextPlayable?.world.worldId === world.worldId;
              const worldStars = world.levels.reduce((s, lv) => s + (progress.levels[lv.levelId]?.stars || 0), 0);
              const worldMaxStars = world.levels.length * 3;
              const primaryLevel = world.levels[0];
              const gMeta = primaryLevel ? GENRE_CATALOG.find(g => g.id === primaryLevel.genre) : null;
              const qCount = world.levels.reduce((s, lv) => s + lv.questionIds.length, 0);
              const hasFinal = world.levels.some(lv => lv.isFinalMission);

              return (
                <div key={world.worldId} className="relative flex flex-col">
                  {idx < campaign.worlds.length - 1 && (
                    <svg
                      aria-hidden="true"
                      className="md:hidden absolute -bottom-6 left-1/2 -translate-x-1/2 w-8 h-6"
                      viewBox="0 0 32 24"
                    >
                      <line
                        x1="16"
                        y1="0"
                        x2="16"
                        y2="24"
                        stroke={completed ? '#10b981' : '#94a3b8'}
                        strokeWidth="4"
                        className={completed ? 'gs-map-path-flow' : undefined}
                        strokeDasharray="5 5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedWorldId(world.worldId)}
                    className={`gs-map-node relative text-left rounded-[28px] p-4 sm:p-5 border-[3px] border-b-[7px] flex flex-col gap-3 min-h-[212px] ${
                      isCurrent ? 'gs-map-node-active' : ''
                    } ${
                      completed
                        ? 'bg-[#f0fdf4] border-[#34d399] border-b-[#059669]'
                        : unlocked
                          ? 'bg-[#fffdf7] border-[#38bdf8] border-b-[#0284c7]'
                          : 'bg-[#f1f5f9]/95 border-[#cbd5e1] border-b-[#94a3b8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="px-2.5 py-1 rounded-xl text-[11px] font-black uppercase tracking-wide border"
                        style={{
                          background: unlocked ? theme.chipBg : '#e2e8f0',
                          color: unlocked ? theme.chipText : '#475569',
                          borderColor: unlocked ? theme.accent : '#cbd5e1',
                        }}
                      >
                        {hasFinal ? 'Misi Terakhir' : `Dunia ${world.order}`}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-black inline-flex items-center gap-1 ${
                          completed
                            ? 'bg-[#059669] text-white'
                            : isCurrent
                              ? 'bg-[#f59e0b] text-[#451a03]'
                              : unlocked
                                ? 'bg-[#0284c7] text-white'
                                : 'bg-slate-600 text-white'
                        }`}
                      >
                        {completed ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Selesai</span>
                          </>
                        ) : unlocked ? (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>{isCurrent ? 'Aktif' : 'Terbuka'}</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Terkunci</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="shrink-0">
                        <WorldLandmarkSvg themeId={world.themeId} locked={!unlocked} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h2 className={`text-base sm:text-lg font-black leading-tight break-words ${unlocked ? 'text-[#0f2942]' : 'text-slate-700'}`}>
                          {world.title}
                        </h2>
                        <p className="text-xs font-semibold text-slate-600 line-clamp-2">
                          {unlocked
                            ? world.missionGoal || world.description
                            : world.unlockRule.type === 'score-pct'
                              ? `Selesaikan dunia sebelumnya (skor min. ${world.unlockRule.minPct ?? 60}%)`
                              : `Selesaikan ${campaign.worlds[idx - 1]?.title || 'dunia sebelumnya'}`}
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs font-bold">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-white"
                          style={{ background: unlocked ? theme.accent : '#64748b' }}
                        >
                          <RewardIcon icon={world.reward.icon} className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate text-slate-700">
                          {gMeta?.shortName || 'Misi'} · {qCount} soal
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 tabular-nums text-amber-600">
                        <Star className={`w-4 h-4 ${worldStars > 0 ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`} />
                        <span>{worldStars}/{worldMaxStars}</span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="gs-arena-mat px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {campaign.worlds.map(w => {
              const done = isWorldCompleted(w, progress);
              const th = WORLD_THEMES[w.themeId] || WORLD_THEMES['kamp-pelatihan'];
              return (
                <div
                  key={w.worldId}
                  className={`px-3 py-1.5 rounded-2xl border-2 text-xs font-extrabold inline-flex items-center gap-1.5 ${
                    done
                      ? 'bg-[#dcfce7] border-[#34d399] text-[#14532d]'
                      : 'bg-white/75 border-slate-200 text-slate-600'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-white"
                    style={{ background: done ? th.accent : '#94a3b8' }}
                  >
                    <RewardIcon icon={w.reward.icon} className="w-3 h-3" />
                  </span>
                  <span>{w.reward.badgeTitle}</span>
                </div>
              );
            })}
          </div>
          <span className="text-xs font-bold text-slate-600">
            Ketuk dunia yang terbuka untuk melihat level dan misi.
          </span>
        </section>
      </main>

      {selectedWorld && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail ${selectedWorld.title}`}
        >
          <div className="gs-gate-unlock w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] bg-[#fffdf7] border-[3px] border-white shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col">
            <div
              className="relative px-5 py-4 text-white flex items-center justify-between gap-3"
              style={{
                background: selectedUnlocked
                  ? `linear-gradient(135deg, ${(WORLD_THEMES[selectedWorld.themeId] || WORLD_THEMES['kamp-pelatihan']).accent}, ${(WORLD_THEMES[selectedWorld.themeId] || WORLD_THEMES['kamp-pelatihan']).accentDark})`
                  : 'linear-gradient(135deg, #475569, #334155)',
              }}
            >
              <div className="min-w-0">
                <span className="text-[11px] font-black uppercase tracking-wider opacity-90">
                  Dunia {selectedWorld.order} · {selectedWorld.reward.badgeTitle}
                </span>
                <h2 className="text-xl font-black leading-tight break-words">{selectedWorld.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWorldId(null)}
                className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] text-white border-2 border-white/80 inline-flex items-center justify-center shrink-0"
                aria-label="Tutup panel dunia"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto gs-scroll-panel">
              <p className="text-sm font-semibold text-slate-700 leading-relaxed">
                {selectedWorld.description || selectedWorld.missionGoal}
              </p>

              {!selectedUnlocked ? (
                <div className="rounded-2xl bg-slate-100 border-2 border-slate-200 p-4 flex items-center gap-3 text-sm font-bold text-slate-700">
                  <Lock className="w-6 h-6 text-slate-600 shrink-0" />
                  <span>
                    Dunia ini masih terkunci.{' '}
                    {selectedWorld.unlockRule.type === 'score-pct'
                      ? `Selesaikan dunia sebelumnya dengan skor minimal ${selectedWorld.unlockRule.minPct ?? 60}%.`
                      : `Selesaikan seluruh level di ${campaign.worlds[selectedWorldIdx - 1]?.title || 'dunia sebelumnya'} untuk membuka gerbang ini.`}
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedWorld.levels.map((lv, li) => {
                    const lp = progress.levels[lv.levelId];
                    const lvUnlocked = isLevelUnlocked(selectedWorld, li, progress);
                    const gMeta = GENRE_CATALOG.find(g => g.id === lv.genre);
                    return (
                      <div
                        key={lv.levelId}
                        className={`rounded-2xl border-2 p-4 flex flex-col gap-3 ${
                          lp?.completed
                            ? 'bg-[#f0fdf4] border-[#34d399]'
                            : lvUnlocked
                              ? 'bg-white border-sky-200'
                              : 'bg-slate-100 border-slate-200 opacity-85'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-sky-100 text-sky-900">
                                {gMeta?.name || lv.genre}
                              </span>
                              <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 tabular-nums">
                                {lv.questionIds.length} soal
                              </span>
                              {lv.isFinalMission && (
                                <span className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-amber-100 text-amber-900">
                                  Misi Terakhir
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-black text-[#0f2942]">{lv.title}</h3>
                            <p className="text-xs font-semibold text-slate-600 mt-0.5">{lv.missionBrief}</p>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            {[1, 2, 3].map(n => (
                              <Star
                                key={n}
                                className={`w-4 h-4 ${(lp?.stars || 0) >= n ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                          <span className="text-xs font-bold text-slate-600 tabular-nums">
                            {lp?.completed ? `Skor terbaik: ${lp.bestScore}` : 'Belum diselesaikan'}
                          </span>
                          <button
                            type="button"
                            disabled={!lvUnlocked}
                            onClick={() => {
                              setSelectedWorldId(null);
                              onPlayLevel(selectedWorld, lv);
                            }}
                            className={`min-h-[44px] px-4 rounded-xl text-sm font-black inline-flex items-center gap-1.5 border-b-[3px] transition-all ${
                              !lvUnlocked
                                ? 'bg-slate-300 text-slate-600 border-slate-400 cursor-not-allowed'
                                : lp?.completed
                                  ? 'bg-[#059669] hover:bg-[#047857] text-white border-[#065f46]'
                                  : 'bg-[#0284c7] hover:bg-[#0369a1] text-white border-[#075985]'
                            }`}
                          >
                            {lvUnlocked ? (
                              <>
                                <Play className="w-4 h-4 fill-current" />
                                <span>{lp?.completed ? 'Main Ulang' : 'Mulai Level'}</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-4 h-4" />
                                <span>Terkunci</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {unlockedBannerWorld && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Gerbang dunia terbuka"
        >
          <div className="gs-gate-unlock max-w-sm w-full rounded-[30px] bg-[#fffdf7] border-4 border-[#ffd66b] shadow-2xl p-6 text-center space-y-4">
            <div className="mx-auto w-24 h-20 flex items-center justify-center">
              <WorldLandmarkSvg themeId={unlockedBannerWorld.themeId} locked={false} />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-emerald-700">Gerbang Terbuka</p>
              <h2 className="text-2xl font-black text-[#0f2942] mt-1">{unlockedBannerWorld.title}</h2>
              <p className="text-sm font-semibold text-slate-600 mt-1">{unlockedBannerWorld.missionGoal}</p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onDismissUnlockBanner}
                className="flex-1 min-h-[44px] rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-sm"
              >
                Lihat Peta
              </button>
              {unlockedBannerWorld.levels[0] && (
                <button
                  type="button"
                  onClick={() => {
                    const target = unlockedBannerWorld;
                    onDismissUnlockBanner?.();
                    onPlayLevel(target, target.levels[0]);
                  }}
                  className="flex-1 min-h-[44px] rounded-2xl bg-[#059669] hover:bg-[#047857] text-white border-b-4 border-[#065f46] font-black text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Masuk</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmReset && onResetProgress && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi ulangi progres"
        >
          <div className="max-w-sm w-full rounded-3xl bg-white border border-slate-200 shadow-xl p-5 space-y-4">
            <h2 className="text-lg font-black text-[#0f2942]">Ulangi Progres Kampanye?</h2>
            <p className="text-sm text-slate-700">
              Progres bintang dan dunia yang terbuka untuk {playerName} pada kampanye ini akan direset ke Dunia 1.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetProgress();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-sm"
              >
                Reset Progres
              </button>
            </div>
          </div>
        </div>
      )}
      {showCustomizer && onAvatarChange && (
        <AvatarCustomizerModal
          avatarId={avatarId}
          onAvatarChange={onAvatarChange}
          onClose={() => setShowCustomizer(false)}
        />
      )}
      {showAdaptiveReview && reviewCandidates.length > 0 && (
        <AdaptiveReviewModal
          gameId={game.id}
          candidates={reviewCandidates}
          title="Pos Review Adaptif Kampanye"
          subtitle="Ulas soal yang sempat keliru di peta petualangan untuk meraih XP Pengetahuan dan status Dikuasai."
          onComplete={() => setShowAdaptiveReview(false)}
          onSkip={() => setShowAdaptiveReview(false)}
        />
      )}
    </div>
  );
}
