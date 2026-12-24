import { ringkasAturan } from '../aturanGuru';
import { AturanGuruEditor } from './AturanGuruEditor';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Link2, Play, Plus, Save, Trash2 } from 'lucide-react';
import { RancangMateri } from './RancangMateri';
import { BIOMES, buildAutoStars, GAME_TEMPLATES, GENRE_CATALOG, VEHICLE_OPTIONS } from '../templates';
import { missionsToSortDraft, resolveGenre } from '../contentAdapter';
import { rapikanMisiRemedial, remedialBelumLengkap } from '../remedial';
import { BantuanBelajarEditor } from './BantuanBelajarEditor';
import { makeId, sanitizeText } from '../storage';
import { bisaNusantara } from '../access';
import { bisaMandiri } from '../kirimNilai';
import { JUDUL_EKSPEDISI, PETUNJUK_EKSPEDISI } from '../greenway3d';
import type { GameGenre, GameRecord, GameTheme, Mission, MissionKind, RaceVehicle, SortItem, SortMode } from '../types';

interface EditorViewProps {
  initialGame: GameRecord | null;
  onSave: (game: GameRecord, bagikan?: boolean) => void;
  onPreview: (game: GameRecord) => void;
  onDelete?: (gameId: string) => void;
  onCancel: () => void;
  draf?: GameRecord | null;
  onDraf: (rec: GameRecord) => void;
  allowedGenres: GameGenre[];
  mode?: 'manual' | 'prompt';
}

const MAKS_POS = 20;

function daftarNama(names: string[]): string {
  if (names.length <= 1) return names[0] || '';
  if (names.length === 2) return `${names[0]} atau ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, atau ${names[names.length - 1]}`;
}

function makeBlankMission(index: number, worldWidth: number): Mission {
  return {
    id: makeId('m'),
    title: `Pos Tantangan ${index + 1}`,
    kind: 'mcq',
    prompt: 'Tuliskan pertanyaan atau tantangan untuk murid di sini.',
    options: ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'],
    correctIndex: 0,
    points: 100,
    explanation: '',
    x: Math.min(worldWidth - 260, 500 + index * 440),
    y: 520,
  };
}

export function EditorView({ initialGame: gameAwal, draf, onDraf, onSave, onPreview, onDelete, onCancel, allowedGenres, mode = 'manual' }: EditorViewProps) {
  const [initialGame] = useState(draf || gameAwal);
  const genreList = GENRE_CATALOG.filter(gc => allowedGenres.includes(gc.id));
  const bolehNusantara = bisaNusantara(allowedGenres);
  const [nusantara, setNusantara] = useState(bolehNusantara && Boolean(initialGame?.config.nusantara));
  const hanyaBalap = nusantara || allowedGenres.every(g => g === 'quiz-racing');
  const tplList = GAME_TEMPLATES.filter(t => allowedGenres.includes(t.genre));
  const baseTpl = tplList[0] || GAME_TEMPLATES[0];
  const [id] = useState(initialGame?.id || makeId('g'));
  const [templateId] = useState(initialGame?.templateId || baseTpl.id);
  const [genre, setGenre] = useState<GameGenre>(() => {
    const g = resolveGenre(initialGame?.config, initialGame?.genre);
    return allowedGenres.includes(g) ? g : (allowedGenres[0] || g);
  });
  const [title, setTitle] = useState(initialGame?.title || '');
  const [subject, setSubject] = useState(initialGame?.subject || 'Matematika');
  const [className, setClassName] = useState(initialGame?.className || '');
  const [instructions, setInstructions] = useState(
    initialGame?.instructions || 'Gerakkan karakter, kumpulkan bintang, dan jawab semua pos misi.',
  );
  const [theme, setTheme] = useState<GameTheme>(initialGame?.theme || 'hutan');
  const [durationMin, setDurationMin] = useState(initialGame?.durationMin || 20);
  const [sortMode, setSortMode] = useState<SortMode>(initialGame?.config.sortMode || 'classic');
  const [sortCategories, setSortCategories] = useState<string[]>(() => (
    initialGame?.config.sortCategories?.length
      ? [...initialGame.config.sortCategories]
      : ['Kelompok A', 'Kelompok B']
  ));
  const [sortItems, setSortItems] = useState<SortItem[]>(() => (
    initialGame?.config.sortItems?.length
      ? structuredClone(initialGame.config.sortItems)
      : []
  ));
  const [escapeLives, setEscapeLives] = useState<number>(initialGame?.config.escapeLives || 3);
  const [raceVehicle, setRaceVehicle] = useState<RaceVehicle>(initialGame?.config.raceVehicle || 'mobil');
  const [aturan, setAturan] = useState(initialGame?.config.aturan);
  const [islandQuality, setIslandQuality] = useState<'ringan' | 'seimbang'>(initialGame?.config.islandQuality || 'seimbang');
  const [missions, setMissions] = useState<Mission[]>(
    initialGame?.config.missions
      ? structuredClone(initialGame.config.missions)
      : structuredClone(baseTpl.config.missions.slice(0, 2)),
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    onDraf({
      id, templateId, genre, title, subject, className, instructions, theme, durationMin, status: 'published',
      config: {
        ...(initialGame?.config || baseTpl.config), genre, theme, missions, sortMode, sortCategories, sortItems, escapeLives, raceVehicle, islandQuality, aturan, nusantara: nusantara || undefined,
      },
      createdAt: initialGame?.createdAt || '',
      updatedAt: initialGame?.updatedAt || '',
    });
  }, [genre, title, subject, className, instructions, theme, durationMin, missions, sortMode, sortCategories, sortItems, escapeLives, raceVehicle, islandQuality, aturan, nusantara]);

  function pilihNusantara() {
    setNusantara(true);
    setGenre('quiz-racing');
    setInstructions(PETUNJUK_EKSPEDISI);
  }

  function switchGenre(nextGenre: GameGenre) {
    setNusantara(false);
    setGenre(nextGenre);
    if (instructions === PETUNJUK_EKSPEDISI) setInstructions('Jawab semua soal dengan teliti.');
    if (nextGenre === 'sort-match' && sortItems.length === 0 && missions.length > 0) {
      const draft = missionsToSortDraft(missions);
      setSortCategories(draft.categories);
      setSortItems(draft.items);
    }
    if (nextGenre === 'sort-match' && instructions.startsWith('Gerakkan karakter')) {
      setInstructions('Seret atau ketuk setiap kartu konsep ke kategori yang paling tepat.');
    } else if (nextGenre === 'mystery-escape' && instructions.startsWith('Gerakkan karakter')) {
      setInstructions('Jelajahi ruangan, temukan petunjuk, dan pecahkan kode untuk mengambil kunci keluar.');
    } else if (nextGenre === 'quiz-racing' && instructions.startsWith('Gerakkan karakter')) {
      setInstructions('Pindah jalur untuk menghindari rintangan dan jawab kuis checkpoint agar mendapat turbo boost.');
    } else if (nextGenre === 'mystery-island-3d' && instructions.startsWith('Gerakkan karakter')) {
      setInstructions('Jelajahi lima kawasan pulau Nusantara 3D, selesaikan pos misi dan teka-teki untuk membuka gerbang, lalu capai peti harta di puncak mercusuar.');
    }
  }

  const maksTanya = nusantara ? 300 : 320;

  function buildRecord(): GameRecord | null {
    const cleanTitle = sanitizeText(title, 80);
    if (cleanTitle.length < 3) {
      setError('Judul permainan minimal 3 karakter.');
      return null;
    }
    const cleanCategories = sortCategories.map(c => sanitizeText(c, 40)).filter(Boolean).slice(0, 6);
    const cleanSortItems: SortItem[] = sortItems
      .map((it, idx) => ({
        id: sanitizeText(it.id, 32) || `si-${idx + 1}`,
        label: sanitizeText(it.label, 80),
        categoryIndex: Math.max(0, Math.min(Math.max(0, cleanCategories.length - 1), Math.round(Number(it.categoryIndex) || 0))),
        points: Math.max(10, Math.min(500, Math.round(Number(it.points) || 100))),
        explanation: sanitizeText(it.explanation || '', 240),
      }))
      .filter(it => it.label.length >= 2)
      .slice(0, 24);

    if (genre === 'sort-match') {
      if (cleanCategories.length < 2) {
        setError('Mode Sort & Match membutuhkan minimal 2 kategori.');
        return null;
      }
      if (cleanSortItems.length < 2 && missions.length < 1) {
        setError('Tambahkan minimal 2 kartu sortir atau 1 pos misi.');
        return null;
      }
    } else if (missions.length < 1) {
      setError('Tambahkan minimal 1 pos misi.');
      return null;
    }

    const worldWidth = Math.max(1950, 700 + missions.length * 460);
    for (let i = 0; i < missions.length; i++) {
      const kurang = remedialBelumLengkap(missions[i]);
      if (kurang) {
        setError(`${kurang} di Pos ${i + 1} belum lengkap. Isi pertanyaan, minimal 2 pilihan, dan jawaban benarnya, atau kosongkan semuanya.`);
        return null;
      }
    }
    const placedMissions = missions.map((m, i) => ({
      ...rapikanMisiRemedial(m),
      title: sanitizeText(m.title, 60) || `Pos ${i + 1}`,
      prompt: sanitizeText(m.prompt, maksTanya),
      options: m.kind === 'tf'
        ? ['Benar', 'Salah']
        : m.options.map(o => sanitizeText(o, 120)).filter(Boolean).slice(0, 4),
      explanation: sanitizeText(m.explanation || '', 280),
      hint: sanitizeText(m.hint || '', 180),
      category: sanitizeText(m.category || '', 40),
      points: Math.max(10, Math.min(500, Math.round(Number(m.points) || 100))),
      x: 480 + i * 440,
      y: 520,
    }));
    if (genre !== 'sort-match' || placedMissions.length > 0) {
      for (let i = 0; i < placedMissions.length; i++) {
        if (placedMissions[i].prompt.length < 4) {
          setError(`Pertanyaan di Pos ${i + 1} terlalu pendek.`);
          return null;
        }
        if (placedMissions[i].options.length < 2) {
          setError(`Pos ${i + 1} minimal membutuhkan 2 pilihan jawaban.`);
          return null;
        }
        if ((placedMissions[i].correctIndex ?? 0) >= placedMissions[i].options.length) {
          placedMissions[i].correctIndex = 0;
        }
      }
    }
    setError('');
    const now = new Date().toISOString();
    const safeLives = Math.max(1, Math.min(5, Math.round(Number(escapeLives) || 3)));
    return {
      id,
      templateId,
      genre,
      title: cleanTitle,
      subject: sanitizeText(subject, 50) || 'Umum',
      className: sanitizeText(className, 30),
      instructions: sanitizeText(instructions, 300),
      theme,
      durationMin: Math.max(5, Math.min(90, Math.round(Number(durationMin) || 20))),
      status: 'published',
      config: {
        genre,
        theme,
        worldWidth,
        missions: placedMissions,
        stars: buildAutoStars(worldWidth, placedMissions),
        sortMode,
        sortCategories: cleanCategories.length >= 2 ? cleanCategories : undefined,
        sortItems: cleanSortItems.length > 0 ? cleanSortItems : undefined,
        escapeLives: safeLives,
        raceVehicle,
        islandQuality,
        ...(nusantara ? { nusantara: true } : {}),
        ...(ringkasAturan(aturan) ? { aturan: ringkasAturan(aturan) } : {}),
      },
      createdAt: initialGame?.createdAt || now,
      updatedAt: now,
    };
  }

  function updateMission(mid: string, patch: Partial<Mission>) {
    setMissions(prev => prev.map(m => (m.id === mid ? { ...m, ...patch } : m)));
  }

  function changeKind(mid: string, kind: MissionKind) {
    setMissions(prev => prev.map(m => {
      if (m.id !== mid) return m;
      if (kind === 'tf') return { ...m, kind, options: ['Benar', 'Salah'], correctIndex: 0 };
      const opts = m.options.length === 4 ? m.options : ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'];
      return { ...m, kind, options: opts, correctIndex: 0 };
    }));
  }

  function moveMission(idx: number, delta: number) {
    const next = [...missions];
    const target = idx + delta;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setMissions(next);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#080b14]">
            {nusantara ? `Editor ${JUDUL_EKSPEDISI}` : gameAwal ? 'Ubah Permainan' : 'Buat Permainan Baru'}
          </h2>
          <p className="text-sm text-zinc-600">
            {nusantara
              ? 'Soal Anda menggantikan kuis bawaan di kedelapan bab game 3D.'
              : genreList.length > 1
              ? `Satu bank materi dapat dimainkan sebagai ${daftarNama(genreList.map(gc => gc.name))}.`
              : `Isi bank materi, lalu mainkan sebagai ${genreList[0]?.name || 'Quiz Racing'}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onCancel} className="gs-btn-secondary px-4 py-2 text-sm">
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              const rec = buildRecord();
              if (rec) onPreview(rec);
            }}
            className="gs-btn-secondary px-4 py-2 text-sm inline-flex items-center gap-1.5"
          >
            <Play className="w-4 h-4" />
            <span>{nusantara ? 'Coba di game 3D' : 'Pratinjau'}</span>
          </button>
          {(nusantara || bisaMandiri(genre)) && (
            <button
              type="button"
              onClick={() => {
                const rec = buildRecord();
                if (rec) onSave(rec, true);
              }}
              className="gs-btn-secondary px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              <Link2 className="w-4 h-4" />
              <span>Simpan dan bagikan ke murid</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const rec = buildRecord();
              if (rec) onSave(rec);
            }}
            className="gs-btn-primary px-4 py-2 text-sm inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Game</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {mode === 'prompt' && <RancangMateri
        terbuka
        genre={nusantara ? 'nusantara' : genre}
        subject={subject}
        className={className}
        onSubject={setSubject}
        onClassName={setClassName}
        onApply={r => {
          if (r.title) setTitle(r.title);
          if (r.subject) setSubject(r.subject);
          if (r.className) setClassName(r.className);
          if (r.missions.length) {
            setMissions(r.missions);
            setExpandedId(null);
          }
          if (r.categories.length >= 2 && r.items.length >= 2) {
            setSortCategories(r.categories);
            setSortItems(r.items);
          } else if (genre === 'sort-match' && r.missions.length) {
            const draft = missionsToSortDraft(r.missions);
            setSortCategories(draft.categories);
            setSortItems(draft.items);
          }
        }}
      />}

      <div className="gs-kartu-biru p-5 space-y-3">
        <div>
          <h3 className="text-base font-bold">Jenis Permainan</h3>
          <p className="text-xs text-zinc-600">Pilih genre permainan. Mengganti genre tidak menghapus bank soal yang sudah Anda tulis.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {genreList.map(gc => {
            const active = !nusantara && genre === gc.id;
            return (
              <button
                key={gc.id}
                type="button"
                onClick={() => switchGenre(gc.id)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-[#080b14] bg-[#080b14] text-white'
                    : 'border-[#e5e0da] bg-[#fcfbfa] text-[#080b14] hover:border-[#0369a1]'
                }`}
              >
                <span className="block w-8 h-1 rounded-full mb-2" style={{ background: active ? '#38bdf8' : gc.accent }} />
                <span className="block text-sm font-extrabold">{gc.name}</span>
                <span className={`block text-xs mt-1 ${active ? 'text-zinc-300' : 'text-zinc-600'}`}>
                  {gc.controlsHint}
                </span>
              </button>
            );
          })}
          {bolehNusantara && (
            <button
              type="button"
              onClick={pilihNusantara}
              className={`rounded-xl border p-3 text-left transition-colors ${
                nusantara
                  ? 'border-[#080b14] bg-[#080b14] text-white'
                  : 'border-[#e5e0da] bg-[#fcfbfa] text-[#080b14] hover:border-[#0369a1]'
              }`}
            >
              <span className="block w-8 h-1 rounded-full mb-2" style={{ background: nusantara ? '#38bdf8' : '#1b216a' }} />
              <span className="block text-sm font-extrabold">{JUDUL_EKSPEDISI} 3D</span>
              <span className={`block text-xs mt-1 ${nusantara ? 'text-zinc-300' : 'text-zinc-600'}`}>
                Petualangan delapan bab: kart, candi, sungai, kapal, dan pulau
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="gs-kartu-biru p-5 space-y-4">
        <h3 className="text-base font-bold">Informasi Permainan</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-title">Judul Permainan</label>
            <input
              id="gs-title"
              className="gs-input"
              maxLength={80}
              placeholder="Contoh: Latihan Pecahan Kelas VII"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-subject">Mata Pelajaran</label>
            <input
              id="gs-subject"
              className="gs-input"
              value={subject}
              onChange={e => setSubject(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-class">Kelas / Rombel</label>
            <input
              id="gs-class"
              className="gs-input"
              placeholder="VII-A"
              value={className}
              onChange={e => setClassName(e.target.value)}
            />
          </div>
          {!nusantara && <>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-theme">Latar Dunia</label>
            <select
              id="gs-theme"
              className="gs-input"
              value={theme}
              onChange={e => setTheme(e.target.value as GameTheme)}
            >
              {Object.values(BIOMES).map(b => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-dur">Durasi (menit)</label>
            <input
              id="gs-dur"
              type="number"
              min={5}
              max={90}
              className="gs-input tabular-nums"
              value={durationMin}
              onChange={e => setDurationMin(Number(e.target.value))}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-inst">Petunjuk untuk Murid</label>
            <input
              id="gs-inst"
              className="gs-input"
              value={instructions}
              onChange={e => setInstructions(e.target.value)}
            />
          </div>
          </>}
          {genre === 'mystery-escape' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-lives">Energi Penyelidikan (berkurang saat salah, pulih setelah memperkuat konsep)</label>
              <input
                id="gs-lives"
                type="number"
                min={1}
                max={5}
                className="gs-input tabular-nums"
                value={escapeLives}
                onChange={e => setEscapeLives(Number(e.target.value))}
              />
            </div>
          )}
          {genre === 'quiz-racing' && !nusantara && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-vehicle">Kendaraan Default</label>
              <select
                id="gs-vehicle"
                className="gs-input"
                value={raceVehicle}
                onChange={e => setRaceVehicle(e.target.value as RaceVehicle)}
              >
                {VEHICLE_OPTIONS.map(v => (
                  <option key={v.id} value={v.id}>{v.label}</option>
                ))}
              </select>
            </div>
          )}
          {genre === 'mystery-island-3d' && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="gs-3d-q">Kualitas Grafis 3D Default</label>
              <select
                id="gs-3d-q"
                className="gs-input"
                value={islandQuality}
                onChange={e => setIslandQuality(e.target.value === 'ringan' ? 'ringan' : 'seimbang')}
              >
                <option value="seimbang">Seimbang (bayangan aktif di GPU)</option>
                <option value="ringan">Ringan (hemat daya HP / tablet)</option>
              </select>
            </div>
          )}
        </div>
      </div>

      <AturanGuruEditor nilai={aturan} onUbah={setAturan} />

      {genre === 'sort-match' && (
        <div className="gs-kartu-biru p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">Pengaturan Sort &amp; Match</h3>
              <p className="text-xs text-zinc-600">Atur kategori dan kartu konsep yang harus dikelompokkan murid.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={missions.length === 0}
                onClick={() => {
                  const draft = missionsToSortDraft(missions);
                  setSortCategories(draft.categories);
                  setSortItems(draft.items);
                }}
                className="gs-btn-secondary px-3 py-1.5 text-xs disabled:opacity-40"
              >
                Impor dari Pos Misi
              </button>
              <select
                aria-label="Mode Sort & Match"
                className="gs-input !w-auto !py-1.5 text-xs"
                value={sortMode}
                onChange={e => setSortMode(e.target.value as SortMode)}
              >
                <option value="classic">Mode Classic</option>
                <option value="timed">Mode Timed (90 dtk)</option>
                <option value="challenge">Mode Challenge (energi terbatas)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-700">Daftar Kategori ({sortCategories.length}/6)</span>
              <button
                type="button"
                disabled={sortCategories.length >= 6}
                onClick={() => setSortCategories(prev => [...prev, `Kategori ${prev.length + 1}`])}
                className="gs-btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kategori</span>
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {sortCategories.map((cat, cIdx) => (
                <div key={`cat-${cIdx}`} className="flex items-center gap-1.5">
                  <input
                    className="gs-input !py-1.5 text-sm"
                    value={cat}
                    aria-label={`Nama kategori ${cIdx + 1}`}
                    onChange={e => {
                      const next = [...sortCategories];
                      next[cIdx] = e.target.value;
                      setSortCategories(next);
                    }}
                  />
                  <button
                    type="button"
                    disabled={sortCategories.length <= 2}
                    onClick={() => {
                      setSortCategories(prev => prev.filter((_, i) => i !== cIdx));
                      setSortItems(prev => prev.map(it => ({
                        ...it,
                        categoryIndex: (it.categoryIndex ?? 0) === cIdx
                          ? 0
                          : (it.categoryIndex ?? 0) > cIdx
                            ? (it.categoryIndex ?? 0) - 1
                            : (it.categoryIndex ?? 0),
                      })));
                    }}
                    className="gs-btn-danger p-1.5 disabled:opacity-35"
                    aria-label="Hapus kategori"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#e5e0da]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-700">Kartu Sortir ({sortItems.length}/24)</span>
              <button
                type="button"
                disabled={sortItems.length >= 24}
                onClick={() => setSortItems(prev => [
                  ...prev,
                  { id: makeId('si'), label: '', categoryIndex: 0, points: 100, explanation: '' },
                ])}
                className="gs-btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kartu</span>
              </button>
            </div>
            {sortItems.length === 0 ? (
              <p className="text-xs text-zinc-600 py-2">
                Belum ada kartu sortir. Klik &ldquo;Tambah Kartu&rdquo; atau &ldquo;Impor dari Pos Misi&rdquo;.
              </p>
            ) : (
              <div className="space-y-2">
                {sortItems.map((it, idx) => (
                  <div key={it.id} className="gs-kartu-biru p-3 grid sm:grid-cols-12 gap-2 items-center">
                    <input
                      className="gs-input !py-1.5 text-sm sm:col-span-4"
                      placeholder={`Label kartu ${idx + 1}`}
                      value={it.label}
                      onChange={e => setSortItems(prev => prev.map(x => (x.id === it.id ? { ...x, label: e.target.value } : x)))}
                    />
                    <select
                      className="gs-input !py-1.5 text-sm sm:col-span-3"
                      value={it.categoryIndex ?? 0}
                      aria-label="Kategori benar"
                      onChange={e => setSortItems(prev => prev.map(x => (x.id === it.id ? { ...x, categoryIndex: Number(e.target.value) } : x)))}
                    >
                      {sortCategories.map((cat, cIdx) => (
                        <option key={`opt-${cIdx}`} value={cIdx}>{cat || `Kategori ${cIdx + 1}`}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={10}
                      max={500}
                      className="gs-input !py-1.5 text-sm tabular-nums sm:col-span-2"
                      value={it.points}
                      aria-label="Poin kartu"
                      onChange={e => setSortItems(prev => prev.map(x => (x.id === it.id ? { ...x, points: Number(e.target.value) } : x)))}
                    />
                    <input
                      className="gs-input !py-1.5 text-sm sm:col-span-2"
                      placeholder="Pembahasan"
                      value={it.explanation || ''}
                      onChange={e => setSortItems(prev => prev.map(x => (x.id === it.id ? { ...x, explanation: e.target.value } : x)))}
                    />
                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => setSortItems(prev => prev.filter(x => x.id !== it.id))}
                        className="gs-btn-danger p-1.5"
                        aria-label="Hapus kartu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="gs-kartu-biru p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">Bank Materi / Pos Misi ({missions.length}/{MAKS_POS})</h3>
            <p className="text-xs text-zinc-600">
              {nusantara
                ? 'Soal muncul acak di sepanjang perjalanan dan diulang setelah semuanya terpakai.'
                : genre === 'sort-match'
                ? 'Opsional: simpan soal cadangan agar game ini juga bisa langsung dimainkan dalam genre Adventure, Escape Room, atau Quiz Racing.'
                : 'Klik pos misi untuk membuka atau menutup editor soal. Isi kategori dan petunjuk bila ingin dipakai lintas genre.'}
            </p>
          </div>
          <button
            type="button"
            disabled={missions.length >= MAKS_POS}
            onClick={() => {
              const nm = makeBlankMission(missions.length, 2400);
              setMissions(prev => [...prev, nm]);
              setExpandedId(nm.id);
            }}
            className="gs-btn-secondary px-3.5 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pos</span>
          </button>
        </div>

        <div className="space-y-3">
          {missions.map((m, idx) => {
            const isOpen = expandedId === m.id;
            return (
              <div key={m.id} className="gs-kartu-biru overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : m.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <span className="text-sm font-bold text-[#080b14] block truncate">
                      Pos {idx + 1}: {m.title || 'Tanpa judul'}
                    </span>
                    <span className="text-xs text-zinc-600 block truncate">
                      {m.kind === 'tf' ? 'Benar / Salah' : 'Pilihan Ganda'} · {m.points} poin · {m.prompt}
                    </span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveMission(idx, -1)}
                      disabled={idx === 0}
                      className="gs-btn-secondary p-1.5 disabled:opacity-35"
                      aria-label="Naikkan urutan"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveMission(idx, 1)}
                      disabled={idx === missions.length - 1}
                      className="gs-btn-secondary p-1.5 disabled:opacity-35"
                      aria-label="Turunkan urutan"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={missions.length <= 1}
                      onClick={() => setMissions(prev => prev.filter(x => x.id !== m.id))}
                      className="gs-btn-danger p-1.5 disabled:opacity-35"
                      aria-label="Hapus pos"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[#38BDF8]/55 bg-white p-4 space-y-3">
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Nama Pos</label>
                        <input
                          className="gs-input"
                          value={m.title}
                          onChange={e => updateMission(m.id, { title: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Jenis Soal</label>
                        <select
                          className="gs-input"
                          value={m.kind}
                          onChange={e => changeKind(m.id, e.target.value as MissionKind)}
                        >
                          <option value="mcq">Pilihan Ganda</option>
                          <option value="tf">Benar / Salah</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Poin</label>
                        <input
                          type="number"
                          min={10}
                          max={500}
                          className="gs-input tabular-nums"
                          value={m.points}
                          onChange={e => updateMission(m.id, { points: Number(e.target.value) })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Pertanyaan / Tantangan</label>
                      <textarea
                        rows={2}
                        className="gs-input"
                        maxLength={maksTanya}
                        value={m.prompt}
                        onChange={e => updateMission(m.id, { prompt: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-zinc-700">Pilihan Jawaban (tandai yang benar)</span>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {m.options.map((opt, oIdx) => (
                          <div key={`${m.id}-o-${oIdx}`} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`ans-${m.id}`}
                              checked={m.correctIndex === oIdx}
                              onChange={() => updateMission(m.id, { correctIndex: oIdx })}
                              className="w-4 h-4 accent-[#0369a1]"
                              aria-label={`Tandai pilihan ${oIdx + 1} benar`}
                            />
                            <input
                              className="gs-input !py-1.5 text-sm"
                              maxLength={120}
                              aria-label={`Pilihan ${oIdx + 1}`}
                              disabled={m.kind === 'tf'}
                              value={opt}
                              onChange={e => {
                                const nextOpts = [...m.options];
                                nextOpts[oIdx] = e.target.value;
                                updateMission(m.id, { options: nextOpts });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {!hanyaBalap && (
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">Petunjuk / Hint (Escape Room)</label>
                          <input
                            className="gs-input"
                            placeholder="Muncul saat murid membuka petunjuk."
                            value={m.hint || ''}
                            onChange={e => updateMission(m.id, { hint: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">Kategori Konsep (Sort &amp; Match)</label>
                          <input
                            className="gs-input"
                            placeholder="Contoh: Hardware, Software"
                            value={m.category || ''}
                            onChange={e => updateMission(m.id, { category: e.target.value })}
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Pembahasan Singkat</label>
                      <input
                        className="gs-input"
                        maxLength={280}
                        placeholder="Muncul setelah murid menjawab."
                        value={m.explanation || ''}
                        onChange={e => updateMission(m.id, { explanation: e.target.value })}
                      />
                    </div>
                    <BantuanBelajarEditor misi={m} onUbah={patch => updateMission(m.id, patch)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {initialGame && onDelete && (
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#e5e0da]">
          {!confirmDelete ? (
            <button type="button" onClick={() => setConfirmDelete(true)} className="gs-btn-danger px-4 py-2 text-sm inline-flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" />
              <span>Hapus Permainan</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-red-800 font-medium">Yakin ingin menghapus permainan ini?</span>
              <button type="button" onClick={() => onDelete(initialGame.id)} className="gs-btn-danger px-3.5 py-1.5 text-sm">
                Ya, hapus
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="gs-btn-secondary px-3.5 py-1.5 text-sm">
                Batal
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
