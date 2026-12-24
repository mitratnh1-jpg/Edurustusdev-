import { ringkasAturan } from '../aturanGuru';
import { AturanGuruEditor } from './AturanGuruEditor';
import { bisaMandiri } from '../kirimNilai';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Eye,
  FileSpreadsheet,
  Link2,
  Plus,
  Save,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import {
  ADVENTURE_PACKS,
  buildAutoCampaign,
  createEmptyCampaignProgress,
  DEFAULT_PACK_ID,
  findDuplicateQuestionIds,
  fitGenre,
  packById,
  recommendGenreForMission,
  recommendWorldCount,
  UMUM_STARTER_MISSIONS,
  WORLD_THEME_LIST,
  WORLD_THEMES,
} from '../campaign';
import { makeId } from '../storage';
import { GENRE_CATALOG, VEHICLE_OPTIONS } from '../templates';
import { rapikanMisiRemedial } from '../remedial';
import { BantuanBelajarEditor } from './BantuanBelajarEditor';
import type {
  CampaignConfig,
  CampaignWorld,
  DifficultyLevel,
  GameGenre,
  GameRecord,
  Mission,
  RaceVehicle,
  UnlockRule,
  WorldThemeId,
} from '../types';
import { WorldMapView } from './WorldMapView';
import { RancangMateri } from './RancangMateri';

interface AdventureBuilderProps {
  initialGame?: GameRecord | null;
  allowedGenres?: GameGenre[];
  onSave: (game: GameRecord, bagikan?: boolean) => void;
  onCancel: () => void;
  onIsi: (isi: string) => void;
}

function makeEmptyQuestion(idx: number): Mission {
  return {
    id: makeId('q'),
    title: `Soal ${idx + 1}`,
    kind: 'mcq',
    prompt: '',
    options: ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'],
    correctIndex: 0,
    points: 100,
    explanation: '',
    category: 'Umum',
    x: 480,
    y: 520,
  };
}

export function AdventureBuilder({ initialGame, allowedGenres, onSave, onCancel, onIsi }: AdventureBuilderProps) {
  const starterMissions = useMemo(
    () =>
      initialGame?.config.missions?.length
        ? structuredClone(initialGame.config.missions)
        : structuredClone(UMUM_STARTER_MISSIONS),
    [initialGame],
  );

  const [dipilih, setDipilih] = useState(Boolean(initialGame?.config.campaign));
  const [pack, setPack] = useState(initialGame?.config.campaign?.pack || DEFAULT_PACK_ID);
  const [story, setStory] = useState(initialGame?.instructions || '');
  const [title, setTitle] = useState(initialGame?.title || packById(DEFAULT_PACK_ID).adventure);
  const [subject, setSubject] = useState(initialGame?.subject || 'Umum');
  const [className, setClassName] = useState(initialGame?.className || '');
  const [durationMin, setDurationMin] = useState(initialGame?.durationMin || 40);
  const [aturan, setAturan] = useState(initialGame?.config.aturan);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialGame?.config.difficulty || 'medium');
  const [missions, setMissions] = useState<Mission[]>(starterMissions);
  const [includeFinal, setIncludeFinal] = useState(
    initialGame?.config.campaign?.includeFinalMission ?? true,
  );
  const rec = recommendWorldCount(missions.length);
  const [worldCount, setWorldCount] = useState<number>(
    initialGame?.config.campaign
      ? initialGame.config.campaign.worlds.filter(w => !w.levels.some(l => l.isFinalMission)).length
      : rec.recommended,
  );
  const [builderMode, setBuilderMode] = useState<'auto' | 'custom'>(
    initialGame?.config.campaign?.mode || 'auto',
  );
  const [campaign, setCampaign] = useState<CampaignConfig>(() => {
    if (initialGame?.config.campaign) return structuredClone(initialGame.config.campaign);
    return buildAutoCampaign({
      campaignId: makeId('cmp'),
      missions: starterMissions,
      worldCount: recommendWorldCount(starterMissions.length).recommended,
      difficulty: 'medium',
      includeFinalMission: true,
      allowedGenres,
      pack: DEFAULT_PACK_ID,
    });
  });

  const [bankOpen, setBankOpen] = useState(false);
  const [openWorldId, setOpenWorldId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    onIsi(dipilih ? JSON.stringify([pack, story, title, subject, className, durationMin, aturan, difficulty, missions, includeFinal, worldCount, campaign.worlds]) : '');
  }, [dipilih, pack, story, title, subject, className, durationMin, aturan, difficulty, missions, includeFinal, worldCount, campaign]);

  const duplicates = useMemo(() => findDuplicateQuestionIds(campaign), [campaign]);

  function buildDraftRecord(): GameRecord {
    const now = new Date().toISOString();
    const firstWorld = campaign.worlds[0];
    return {
      id: initialGame?.id || makeId('g'),
      templateId: initialGame?.templateId || 'tpl-sort-jaringan',
      genre: firstWorld?.levels[0]?.genre || 'platform',
      title: title.trim() || 'Kampanye Petualangan',
      subject: subject.trim() || 'Umum',
      className: className.trim(),
      instructions: ((builderMode === 'custom' && story.trim()) || packById(pack).story).slice(0, 300) || `Jelajahi ${campaign.worlds.length} dunia petualangan untuk menyelesaikan seluruh misi ${subject.trim() || 'materi ini'}.`,
      theme: firstWorld?.gameTheme || 'hutan',
      durationMin: Math.max(10, Math.min(90, Math.round(durationMin) || 40)),
      status: 'published',
      config: {
        genre: firstWorld?.levels[0]?.genre || 'platform',
        theme: firstWorld?.gameTheme || 'hutan',
        worldWidth: 2400,
        missions: missions.map((m, i) => ({
          ...rapikanMisiRemedial(m),
          id: m.id || `q${i + 1}`,
          title: m.title.trim() || `Soal ${i + 1}`,
          prompt: m.prompt.trim() || `Pertanyaan ${i + 1}`,
        })),
        stars: [],
        difficulty,
        ...(ringkasAturan(aturan) ? { aturan: ringkasAturan(aturan) } : {}),
        campaign: {
          ...campaign,
          mode: builderMode,
          pack,
          allowQuestionReuse: false,
          includeFinalMission: includeFinal,
        },
      },
      createdAt: initialGame?.createdAt || now,
      updatedAt: now,
    };
  }

  function handleGenerateAuto() {
    if (missions.length < 1) {
      setError('Tambahkan minimal 1 soal pada Bank Soal terlebih dahulu.');
      return;
    }
    setError('');
    const next = buildAutoCampaign({
      campaignId: campaign.campaignId,
      missions,
      worldCount,
      difficulty,
      includeFinalMission: includeFinal,
      allowedGenres,
      pack,
    });
    setCampaign(next);
    setBuilderMode('auto');
    setOpenWorldId(next.worlds[0]?.worldId || null);
  }

  function choosePath(path: 'universal' | 'sendiri') {
    setDipilih(true);
    if (path === 'sendiri') {
      setBuilderMode('custom');
      setCampaign(prev => ({ ...prev, mode: 'custom' }));
    }
  }

  function choosePack(id: string) {
    const prev = packById(pack);
    const next = packById(id);
    const subjectOf = (p: { id: string; label: string }) => (p.id === DEFAULT_PACK_ID ? 'Umum' : p.label);
    setPack(next.id);
    if (!title.trim() || title === prev.adventure) setTitle(next.adventure);
    if (!subject.trim() || subject === subjectOf(prev)) setSubject(subjectOf(next));
    const rebuilt = buildAutoCampaign({
      campaignId: campaign.campaignId,
      missions,
      worldCount,
      difficulty,
      includeFinalMission: includeFinal,
      allowedGenres,
      pack: next.id,
    });
    setCampaign(rebuilt);
    setBuilderMode('auto');
    setOpenWorldId(rebuilt.worlds[0]?.worldId || null);
  }

  function patchWorld(worldId: string, updater: (w: CampaignWorld) => CampaignWorld) {
    setCampaign(prev => ({
      ...prev,
      mode: 'custom',
      worlds: prev.worlds.map(w => (w.worldId === worldId ? updater(w) : w)),
    }));
    setBuilderMode('custom');
  }

  function moveWorld(idx: number, dir: -1 | 1) {
    setCampaign(prev => {
      const target = idx + dir;
      if (target < 0 || target >= prev.worlds.length) return prev;
      const arr = [...prev.worlds];
      const [item] = arr.splice(idx, 1);
      arr.splice(target, 0, item);
      return {
        ...prev,
        mode: 'custom',
        worlds: arr.map((w, i) => ({
          ...w,
          order: i + 1,
          unlockRule: i === 0 && w.unlockRule.type === 'complete-prev' ? { type: 'start' } : w.unlockRule,
        })),
      };
    });
    setBuilderMode('custom');
  }

  function addWorld() {
    if (campaign.worlds.length >= 8) {
      setError('Maksimal 8 dunia dalam satu kampanye.');
      return;
    }
    setError('');
    const nextIdx = campaign.worlds.length;
    const preset = WORLD_THEME_LIST[nextIdx % WORLD_THEME_LIST.length];
    const startIds = missions.slice(0, Math.min(3, missions.length));
    const genre = fitGenre(preset.defaultGenre, startIds, allowedGenres);
    const id = makeId('w');
    const newWorld: CampaignWorld = {
      worldId: id,
      order: nextIdx + 1,
      title: `${preset.label} ${nextIdx + 1}`,
      description: `Jelajahi ${preset.label} dan tuntaskan seluruh tantangannya.`,
      themeId: preset.id,
      gameTheme: preset.gameTheme,
      accent: preset.accent,
      missionGoal: 'Selesaikan semua soal di dunia ini',
      unlockRule: nextIdx === 0 ? { type: 'start' } : { type: 'complete-prev' },
      reward: { badgeTitle: `Lencana ${preset.shortLabel}`, bonusStars: 3, icon: preset.icon },
      levels: [
        {
          levelId: `${id}-l1`,
          title: `Misi ${preset.shortLabel}`,
          missionBrief: 'Selesaikan tantangan untuk membuka dunia berikutnya.',
          genre,
          questionIds: startIds.map(m => m.id),
          difficulty,
          rewardStars: 3,
          ...(genre === 'quiz-racing' ? { raceVehicle: 'mobil' as RaceVehicle } : {}),
          ...(genre === 'mystery-escape' ? { escapeLives: 3 } : {}),
          ...(genre === 'sort-match' ? { sortMode: 'classic' as const } : {}),
        },
      ],
    };
    setCampaign(prev => ({ ...prev, mode: 'custom', worlds: [...prev.worlds, newWorld] }));
    setBuilderMode('custom');
    setOpenWorldId(id);
  }

  function removeWorld(worldId: string) {
    if (campaign.worlds.length <= 1) {
      setError('Kampanye minimal memiliki 1 dunia.');
      return;
    }
    setError('');
    setCampaign(prev => ({
      ...prev,
      mode: 'custom',
      worlds: prev.worlds.filter(w => w.worldId !== worldId).map((w, i) => ({ ...w, order: i + 1 })),
    }));
    setBuilderMode('custom');
  }

  function toggleQuestionInLevel(worldId: string, qId: string) {
    patchWorld(worldId, w => {
      const lv = w.levels[0];
      if (!lv) return w;
      const exists = lv.questionIds.includes(qId);
      const nextIds = exists
        ? lv.questionIds.filter(id => id !== qId)
        : [...lv.questionIds, qId];
      return {
        ...w,
        levels: [{ ...lv, questionIds: nextIds }, ...w.levels.slice(1)],
      };
    });
  }

  const bisaDibagikan = campaign.worlds.every(w => w.levels.every(l => bisaMandiri(l.genre)));

  function handleSave(bagikan = false) {
    if (title.trim().length < 3) {
      setError('Judul kampanye minimal 3 karakter.');
      return;
    }
    if (missions.length < 1) {
      setError('Tambahkan minimal 1 soal.');
      return;
    }
    if (campaign.worlds.length < 1) {
      setError('Buat minimal 1 dunia.');
      return;
    }
    const emptyWorld = campaign.worlds.find(w => !w.levels[0]?.questionIds.length);
    if (emptyWorld) {
      setError(`Dunia "${emptyWorld.title}" belum memiliki soal yang ditugaskan.`);
      return;
    }
    setError('');
    onSave(buildDraftRecord(), bagikan);
  }

  if (!dipilih) {
    const tersedia = GENRE_CATALOG.filter(gc => !allowedGenres || allowedGenres.includes(gc.id)).map(gc => gc.shortName || gc.name);
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={onCancel} className="gs-btn-secondary min-h-[44px] px-3 text-sm inline-flex items-center gap-1.5 shrink-0">
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#080b14] leading-tight">Buat Petualangan Belajarmu</h1>
            <p className="text-xs sm:text-sm text-zinc-600">Satu mesin petualangan untuk semua mapel dan jenjang. Pilih cara membangunnya.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => choosePath('universal')} className="gs-kartu-biru p-4 sm:p-5 text-left hover:border-[#0369a1] transition-colors space-y-1.5 min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Cepat dan praktis</span>
            <span className="block text-base font-extrabold text-[#080b14]">Gunakan Dunia Universal</span>
            <span className="block text-sm text-zinc-700 break-words">Dunia dan cerita sudah disediakan. Pilih tema mapel, isi materi lewat prompt AI, peta tersusun otomatis dari mudah ke sulit.</span>
          </button>
          <button type="button" onClick={() => choosePath('sendiri')} className="gs-kartu-biru p-4 sm:p-5 text-left hover:border-[#0369a1] transition-colors space-y-1.5 min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Kreativitas penuh</span>
            <span className="block text-base font-extrabold text-[#080b14]">Buat Petualangan Sendiri</span>
            <span className="block text-sm text-zinc-700 break-words">Tentukan judul, cerita, nama dan urutan dunia, tema visual, serta game untuk tiap dunia.</span>
          </button>
        </div>
        <p className="text-xs text-zinc-600 break-words">
          Game yang bisa dipakai di paketmu: {tersedia.join(', ')}. Keduanya memakai mesin yang sama, jadi mengubah nama atau urutan dunia pada Dunia Universal otomatis menjadi petualangan sendiri.
        </p>
      </div>
    );
  }

  if (previewOpen) {
    const draft = buildDraftRecord();
    const previewProgress = createEmptyCampaignProgress(draft.config.campaign!, 'preview');
    return (
      <WorldMapView
        game={draft}
        progress={previewProgress}
        playerName="Pratinjau Guru"
        previewMode
        onPlayLevel={() => setPreviewOpen(false)}
        onExit={() => setPreviewOpen(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="gs-btn-secondary min-h-[44px] px-3 text-sm inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#080b14] leading-tight">
              Petualangan Dunia
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600">
              Satu mesin petualangan untuk semua mapel dan jenjang.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="gs-btn-secondary min-h-[44px] px-3.5 text-sm inline-flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" />
            <span>Pratinjau Peta</span>
          </button>
          {bisaDibagikan && (
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="gs-btn-secondary min-h-[44px] px-3.5 text-sm inline-flex items-center gap-1.5"
            >
              <Link2 className="w-4 h-4" />
              <span>Simpan dan bagikan ke murid</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave()}
            className="gs-btn-primary min-h-[44px] px-4 text-sm inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Kampanye</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-900">
          {error}
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-amber-950">
          Perhatian: {duplicates.length} soal dipakai di lebih dari satu dunia. Setiap soal hanya dinilai sekali, jadi hapus duplikat di pengaturan dunia atau tekan Buat Peta Otomatis.
        </div>
      )}

      <section className="space-y-3" aria-labelledby="gs-isi-soal">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 id="gs-isi-soal" className="text-base font-extrabold text-[#080b14]">Isi Soal dari Materi</h2>
            <p className="text-xs text-zinc-600">Isi materi, salin prompt ke AI, tempel jawabannya. Judul, mapel, kelas, dan peta dunia tersusun otomatis dari mudah ke sulit.</p>
          </div>
        </div>
          {(
            <RancangMateri
              genre="petualangan"
              subject={subject}
              className={className}
              onSubject={setSubject}
              onClassName={setClassName}
              onApply={r => {
                const nextMissions = r.missions.slice(0, 20);
                if (!nextMissions.length) return;
                if (r.title) setTitle(r.title);
                if (r.subject) setSubject(r.subject);
                if (r.className) setClassName(r.className);
                setMissions(nextMissions);
                const targetWc = Math.min(8, Math.max(1, recommendWorldCount(nextMissions.length).recommended));
                setWorldCount(targetWc);
                const nextCamp = buildAutoCampaign({
                  campaignId: campaign.campaignId,
                  missions: nextMissions,
                  worldCount: targetWc,
                  difficulty,
                  includeFinalMission: includeFinal,
                  allowedGenres,
                  pack,
                });
                setCampaign(nextCamp);
                setBuilderMode('auto');
                setOpenWorldId(nextCamp.worlds[0]?.worldId || null);
              }}
            />
          )}
      </section>

      <AturanGuruEditor nilai={aturan} onUbah={setAturan} />

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#080b14]">Peta Dunia</h2>
            <p className="text-xs text-zinc-600 tabular-nums">
              {missions.length} soal · {campaign.worlds.length} dunia. Setiap dunia memakai game yang sudah ada dengan latar berbeda.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <label htmlFor="ab-title" className="sr-only">Judul kampanye</label>
            <input id="ab-title" className="gs-input flex-1 min-w-[10rem] sm:w-56" value={title} onChange={e => setTitle(e.target.value)} maxLength={80} placeholder="Judul kampanye" />
            <button type="button" onClick={handleGenerateAuto} className="gs-btn-secondary min-h-[44px] px-3 text-xs inline-flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4" />
              <span>Susun Ulang Otomatis</span>
            </button>
          </div>
          <button
            type="button"
            onClick={addWorld}
            className="gs-btn-secondary min-h-[40px] px-3 text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Dunia</span>
          </button>
        </div>

        {builderMode === 'auto' ? (
          <div className="gs-kartu-biru p-3 sm:p-4 space-y-2">
            <label htmlFor="ab-pack" className="block text-xs font-semibold text-zinc-700">Tema petualangan (Dunia Universal)</label>
            <select id="ab-pack" className="gs-input sm:max-w-xs" value={pack} onChange={e => choosePack(e.target.value)}>
              {ADVENTURE_PACKS.map(pk => (
                <option key={pk.id} value={pk.id}>{pk.label}</option>
              ))}
            </select>
            <p className="text-xs text-zinc-700 break-words">{packById(pack).story}</p>
          </div>
        ) : (
          <div className="gs-kartu-biru p-3 sm:p-4 space-y-2">
            <label htmlFor="ab-story" className="block text-xs font-semibold text-zinc-700">Cerita petualangan</label>
            <textarea id="ab-story" className="gs-input min-h-[72px]" value={story} maxLength={300} onChange={e => setStory(e.target.value)} placeholder="Tulis latar cerita singkat yang tampil di peta, misalnya: Kerajaan Angka kehilangan rumusnya..." />
            <p className="text-xs text-zinc-600">Ubah nama dunia, tema visual, urutan, dan game tiap dunia di daftar bawah.</p>
          </div>
        )}

        <div className="space-y-3">
          {campaign.worlds.map((world, idx) => {
            const level = world.levels[0];
            const theme = WORLD_THEMES[world.themeId] || WORLD_THEMES['kamp-pelatihan'];
            const isOpen = openWorldId === world.worldId;
            const gMeta = GENRE_CATALOG.find(g => g.id === level?.genre);
            return (
              <div key={world.worldId} className="gs-kartu-biru overflow-hidden">
                <div className="p-4 flex flex-wrap items-center gap-3 justify-between">
                  <button
                    type="button"
                    onClick={() => setOpenWorldId(isOpen ? null : world.worldId)}
                    className="flex items-center gap-3 text-left min-w-0 flex-[1_1_10rem]"
                  >
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white shrink-0 tabular-nums"
                      style={{ background: theme.accent }}
                    >
                      {world.order}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-sm sm:text-base text-[#080b14] truncate">{world.title}</span>
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg"
                          style={{ background: theme.chipBg, color: theme.chipText }}
                        >
                          {gMeta?.shortName || level?.genre}
                        </span>
                        {level?.isFinalMission && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900">
                            Misi Terakhir
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-600 truncate">
                        {theme.label} · {level?.questionIds.length || 0} soal · {world.unlockRule.type === 'start' ? 'Terbuka di awal' : world.unlockRule.type === 'open' ? 'Bebas dipilih' : world.unlockRule.type === 'score-pct' ? `Skor min. ${world.unlockRule.minPct ?? 60}%` : 'Buka setelah dunia sebelumnya'}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWorld(idx, -1)}
                      className="gs-btn-secondary p-2 disabled:opacity-40"
                      aria-label={`Naikkan ${world.title}`}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === campaign.worlds.length - 1}
                      onClick={() => moveWorld(idx, 1)}
                      className="gs-btn-secondary p-2 disabled:opacity-40"
                      aria-label={`Turunkan ${world.title}`}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeWorld(world.worldId)}
                      className="gs-btn-danger p-2"
                      aria-label={`Hapus ${world.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenWorldId(isOpen ? null : world.worldId)}
                      className="gs-btn-secondary p-2"
                      aria-label={isOpen ? 'Tutup detail dunia' : 'Buka detail dunia'}
                    >
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isOpen && level && (
                  <div className="px-4 pb-4 pt-3 border-t border-[#e5e0da] bg-[#fcfbfa] space-y-4">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Nama Dunia</label>
                        <input
                          className="gs-input"
                          value={world.title}
                          maxLength={60}
                          onChange={e => patchWorld(world.worldId, w => ({ ...w, title: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Tema Visual</label>
                        <select
                          className="gs-input"
                          value={world.themeId}
                          onChange={e => {
                            const tid = e.target.value as WorldThemeId;
                            const td = WORLD_THEMES[tid];
                            patchWorld(world.worldId, w => ({
                              ...w,
                              themeId: tid,
                              gameTheme: td.gameTheme,
                              accent: td.accent,
                            }));
                          }}
                        >
                          {WORLD_THEME_LIST.map(td => (
                            <option key={td.id} value={td.id}>{td.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Game yang Digunakan</label>
                        <select
                          className="gs-input"
                          value={level.genre}
                          onChange={e => {
                            const g = e.target.value as GameGenre;
                            patchWorld(world.worldId, w => ({
                              ...w,
                              levels: [{ ...level, genre: g }, ...w.levels.slice(1)],
                            }));
                          }}
                        >
                          {GENRE_CATALOG.filter(gc => !allowedGenres || allowedGenres.includes(gc.id) || gc.id === level.genre).map(gc => (
                            <option key={gc.id} value={gc.id}>{gc.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Aturan Pembukaan</label>
                        <select
                          className="gs-input"
                          value={world.unlockRule.type}
                          onChange={e => {
                            const t = e.target.value as UnlockRule['type'];
                            patchWorld(world.worldId, w => ({
                              ...w,
                              unlockRule: t === 'score-pct' ? { type: t, minPct: 60 } : { type: t },
                            }));
                          }}
                        >
                          <option value="start">Terbuka di awal</option>
                          <option value="complete-prev">Selesaikan dunia sebelumnya</option>
                          <option value="score-pct">Skor minimum dunia sebelumnya</option>
                          <option value="open">Bebas dimainkan kapan saja</option>
                        </select>
                      </div>
                      {world.unlockRule.type === 'score-pct' && (
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">Skor Minimum (%)</label>
                          <input
                            type="number"
                            min={10}
                            max={100}
                            className="gs-input tabular-nums"
                            value={world.unlockRule.minPct ?? 60}
                            onChange={e =>
                              patchWorld(world.worldId, w => ({
                                ...w,
                                unlockRule: { type: 'score-pct', minPct: Math.max(10, Math.min(100, Number(e.target.value) || 60)) },
                              }))
                            }
                          />
                        </div>
                      )}
                      {level.genre === 'quiz-racing' && (
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">Kendaraan Balap</label>
                          <select
                            className="gs-input"
                            value={level.raceVehicle || 'mobil'}
                            onChange={e =>
                              patchWorld(world.worldId, w => ({
                                ...w,
                                levels: [{ ...level, raceVehicle: e.target.value as RaceVehicle }, ...w.levels.slice(1)],
                              }))
                            }
                          >
                            {VEHICLE_OPTIONS.map(v => (
                              <option key={v.id} value={v.id}>{v.label}</option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Lencana Hadiah</label>
                        <input
                          className="gs-input"
                          value={world.reward.badgeTitle}
                          maxLength={40}
                          onChange={e =>
                            patchWorld(world.worldId, w => ({
                              ...w,
                              reward: { ...w.reward, badgeTitle: e.target.value },
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Tujuan Misi Dunia</label>
                      <input
                        className="gs-input"
                        value={world.missionGoal}
                        maxLength={160}
                        onChange={e => patchWorld(world.worldId, w => ({ ...w, missionGoal: e.target.value }))}
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-zinc-700">
                        Soal yang Ditugaskan ({level.questionIds.length} dipilih):
                      </p>
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto gs-scroll-panel pr-1">
                        {missions.map((m, mi) => {
                          const checked = level.questionIds.includes(m.id);
                          const recRaw = recommendGenreForMission(m).genre;
                          const recGenre = { genre: !allowedGenres || allowedGenres.includes(recRaw) ? recRaw : allowedGenres[0] };
                          return (
                            <label
                              key={m.id}
                              className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs cursor-pointer transition-colors ${
                                checked ? 'bg-sky-50 border-sky-300' : 'bg-white border-[#e5e0da] hover:border-zinc-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="mt-0.5 shrink-0"
                                checked={checked}
                                onChange={() => toggleQuestionInLevel(world.worldId, m.id)}
                              />
                              <span className="min-w-0">
                                <span className="block font-bold text-[#080b14] truncate">
                                  {mi + 1}. {m.title || 'Soal'}
                                </span>
                                <span className="block text-[11px] text-zinc-600 truncate">
                                  Saran: {GENRE_CATALOG.find(g => g.id === recGenre.genre)?.shortName || recGenre.genre}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="gs-kartu-biru overflow-hidden">
        <button
          type="button"
          onClick={() => setBankOpen(v => !v)}
          className="w-full p-4 flex items-center justify-between gap-2 text-left"
        >
          <div>
            <h2 className="text-base font-extrabold text-[#080b14]">
              Bank Soal Kampanye ({missions.length} soal)
            </h2>
            <p className="text-xs text-zinc-600">
              Ketuk untuk membuka atau menambah soal. Satu bank soal dibagikan ke seluruh dunia.
            </p>
          </div>
          {bankOpen ? <ChevronUp className="w-5 h-5 text-zinc-600" /> : <ChevronDown className="w-5 h-5 text-zinc-600" />}
        </button>

        {bankOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-[#e5e0da] space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={missions.length >= 20}
                onClick={() => setMissions(prev => [...prev, makeEmptyQuestion(prev.length)])}
                className="gs-btn-secondary min-h-[40px] px-3 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Soal (maks. 20)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.requestAnimationFrame(() => document.getElementById('gs-isi-soal')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                }}
                className="gs-btn-secondary min-h-[40px] px-3 text-xs inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Isi dari Prompt AI / Markdown</span>
              </button>
              <button
                type="button"
                onClick={() => setMissions(structuredClone(UMUM_STARTER_MISSIONS))}
                className="gs-btn-danger min-h-[40px] px-3 text-xs"
              >
                Muat Ulang Contoh Soal
              </button>
            </div>


            <div className="space-y-2.5 max-h-[420px] overflow-y-auto gs-scroll-panel pr-1">
              {missions.map((m, i) => (
                <div key={m.id} className="rounded-xl border border-[#e5e0da] bg-[#fcfbfa] p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-zinc-500 tabular-nums w-6">{i + 1}.</span>
                    <input
                      className="gs-input flex-1 text-xs"
                      value={m.title}
                      placeholder="Judul singkat konsep"
                      maxLength={60}
                      onChange={e =>
                        setMissions(prev => prev.map((x, xi) => (xi === i ? { ...x, title: e.target.value } : x)))
                      }
                    />
                    <input
                      className="gs-input w-36 text-xs"
                      value={m.category || ''}
                      placeholder="Kategori"
                      maxLength={40}
                      onChange={e =>
                        setMissions(prev => prev.map((x, xi) => (xi === i ? { ...x, category: e.target.value } : x)))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setMissions(prev => prev.filter((_, xi) => xi !== i))}
                      className="gs-btn-danger p-2 shrink-0"
                      aria-label={`Hapus soal ${i + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    className="gs-input text-xs"
                    value={m.prompt}
                    placeholder="Tuliskan pertanyaan..."
                    maxLength={320}
                    onChange={e =>
                      setMissions(prev => prev.map((x, xi) => (xi === i ? { ...x, prompt: e.target.value } : x)))
                    }
                  />
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {m.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name={`ans-${m.id}`}
                          checked={(m.correctIndex ?? 0) === oi}
                          onChange={() =>
                            setMissions(prev => prev.map((x, xi) => (xi === i ? { ...x, correctIndex: oi } : x)))
                          }
                          aria-label={`Pilihan ${oi + 1} benar`}
                        />
                        <input
                          className="gs-input py-1 text-xs"
                          value={opt}
                          onChange={e =>
                            setMissions(prev =>
                              prev.map((x, xi) =>
                                xi === i
                                  ? { ...x, options: x.options.map((o, oxi) => (oxi === oi ? e.target.value : o)) }
                                  : x,
                              ),
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <BantuanBelajarEditor misi={m} onUbah={patch => setMissions(prev => prev.map((x, xi) => (xi === i ? { ...x, ...patch } : x)))} />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

    </div>
  );
}
