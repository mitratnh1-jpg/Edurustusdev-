import { AturanAktif } from './components/AturanAktif';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Car, Link2, Pencil, Play, Plus } from 'lucide-react';
import { bukaGreenway, HASH_EKSPEDISI, JUDUL_EKSPEDISI, mulaiTugasGreenway, pasangSoalGreenway, PETUNJUK_EKSPEDISI, POLA_TUGAS, riwayatTugasGreenway, soalGreenway } from './greenway3d';
import { GameCanvas } from './components/GameCanvas';
import { SessionSetupModal } from './components/SessionSetupModal';
import { MulaiEditor, type JalurEditor } from './components/MulaiEditor';
import { GenreArt } from './components/GenreArt';
import { AppFooter } from './components/AppFooter';
import { TutorialFree, TutorialPro } from './components/TutorialPro';
import { GulirPanah } from '../perangkat-ajar/workflow/GulirPanah';
import { FullscreenGuard } from './components/FullscreenGuard';
import { readStoredDifficulty, saveStoredDifficulty } from './difficulty';
import { BIOMES, GAME_TEMPLATES, GENRE_CATALOG } from './templates';
import { resolveGenre } from './contentAdapter';
import { bisaNusantara, genresForTier, minTierLabel, TIER_LABEL } from './access';
import { bisaMandiri, HASH_MURID } from './kirimNilai';
import {
  buildLevelGameRecord,
  campaignGenres,
  getCampaignSummary,
  isCampaignGame,
  loadCampaignProgress,
  recordLevelCompletion,
  resetCampaignProgress,
  sanitizePlayerKey,
  syncAnsweredProgress,
  type CampaignProgressState,
} from './campaign';
import {
  clearResults,
  createRoom,
  kickParticipant,
  loadStore,
  makeId,
  recordResult,
  sanitizeText,
  removeGame,
  saveStore,
  setRoomStatus,
  subscribeStore,
  updateParticipantProgress,
  upsertGame,
} from './storage';
import {
  ApiError,
  createGameApi,
  createRoomApi,
  hapusKodeRuang,
  kodeRuangTersimpan,
  simpanKodeRuang,
  deleteGameApi,
  fetchGamesApi,
  fetchResultsApi,
  fetchRoomsApi,
  fetchRoomSnapshotApi,
  fetchTeacherQuota,
  linkProgressApi,
  type LinkResult,
  finishRoomApi,
  heartbeatRoomApi,
  lastRoomActivity,
  kickParticipantApi,
  probeGameApi,
  readTeacherToken,
  sendRoomProgressApi,
  sendSoloProgressApi,
  startRoomApi,
  startSoloApi,
  updateGameApi,
  type ProgressPayload,
  type ProgressResponse,
} from './api';
import { bacaRemedial, sesiDenganRemedial } from './remedial';
import { startPolling } from './polling';
import type { JoinedSessionPayload } from './components/JoinView';
import type {
  CampaignWorld,
  GameTier,
  AnswerFeedback,
  AppMode,
  AvatarId,
  DifficultyLevel,
  EngineSnapshot,
  GameGenre,
  GameRecord,
  GameResult,
  GameTemplate,
  RoomRecord,
  StudioStore,
  TeacherQuota,
} from './types';

const EditorView = lazy(() => import('./components/EditorView').then(m => ({ default: m.EditorView })));
const RoomView = lazy(() => import('./components/RoomView').then(m => ({ default: m.RoomView })));
const PlansView = lazy(() => import('./components/PlansView').then(m => ({ default: m.PlansView })));
const JoinView = lazy(() => import('./components/JoinView').then(m => ({ default: m.JoinView })));
const SharePanel = lazy(() => import('./components/SharePanel').then(m => ({ default: m.SharePanel })));
const StudentLinkView = lazy(() => import('./components/StudentLinkView').then(m => ({ default: m.StudentLinkView })));
const EkspedisiMuridView = lazy(() => import('./components/EkspedisiMuridView').then(m => ({ default: m.EkspedisiMuridView })));
const LinkPanel = lazy(() => import('./components/LinkPanel').then(m => ({ default: m.LinkPanel })));
const TugasView = lazy(() => import('./components/TugasView').then(m => ({ default: m.TugasView })));
const WorldMapView = lazy(() => import('./components/WorldMapView').then(m => ({ default: m.WorldMapView })));
const AdventureBuilder = lazy(() => import('./components/AdventureBuilder').then(m => ({ default: m.AdventureBuilder })));

function proHint(): boolean {
  try {
    const h = JSON.parse(localStorage.getItem('edu.ruang') || 'null') as { apps?: unknown; at?: unknown } | null;
    return Boolean(h && Array.isArray(h.apps) && h.apps.includes('game-studio') && Date.now() - Number(h.at || 0) <= 2592e6);
  } catch {
    return false;
  }
}
const SortMatchGame = lazy(() => import('./components/SortMatchGame').then(m => ({ default: m.SortMatchGame })));
const MysteryEscapeGame = lazy(() => import('./components/MysteryEscapeGame').then(m => ({ default: m.MysteryEscapeGame })));
const HEARTBEAT_MS = 120_000;
const STAR_FLUSH_MS = 15_000;
const KreditView = lazy(() => import('./components/KreditView').then(m => ({ default: m.KreditView })));
const KartRacingGame = lazy(() => import('./games/kart-racing').then(m => ({ default: m.KartRacingGame })));
const QuizRacingGame = lazy(() => import('./components/QuizRacingGame').then(m => ({ default: m.QuizRacingGame })));
const MysteryIsland3D = lazy(() => import('./components/MysteryIsland3D').then(m => ({ default: m.MysteryIsland3D })));

type TabId = 'library' | 'editor' | 'rooms' | 'plans' | 'join';

interface PlaySession {
  game: GameRecord;
  mode: 'solo' | 'class';
  playerName: string;
  avatarId: AvatarId;
  roomCode?: string;
  participantId?: string;
  apiSessionId?: string;
  studentToken?: string;
  linkToken?: string;
  difficulty: DifficultyLevel;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
  campaignRef?: { worldId: string; levelId: string };
}

interface CampaignSession {
  base: PlaySession;
  progress: CampaignProgressState;
  banner: CampaignWorld | null;
  answered: string[];
}

function PanelSkeleton() {
  return (
    <div className="space-y-4">
      <div className="gs-skeleton h-10 w-64" />
      <div className="gs-skeleton h-40 w-full" />
      <div className="gs-skeleton h-40 w-full" />
    </div>
  );
}

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'library', label: 'Permainan' },
  { id: 'editor', label: 'Editor' },
  { id: 'rooms', label: 'Ruang Kelas' },
  { id: 'plans', label: 'Paket' },
];

export function App() {
  const [showKredit] = useState(() => new URLSearchParams(window.location.search).get('kredit') === '1');
  const [kartPrototype] = useState(() => new URLSearchParams(window.location.search).get('kart') === 'prototipe');
  const [studentHash] = useState(() => ([HASH_MURID, HASH_EKSPEDISI].some(h => window.location.hash.startsWith(h)) ? window.location.hash : ''));
  const [{ tugasToken, tugas3d }] = useState(() => {
    const m = POLA_TUGAS.exec(window.location.hash);
    return { tugasToken: m ? m[1] : '', tugas3d: Boolean(m?.[2]) };
  });
  const [riwayat3d] = useState(() => riwayatTugasGreenway(tugasToken));
  const [tugasHasil, setTugasHasil] = useState<(LinkResult & { nama: string }) | null>(riwayat3d.hasil ? { ...riwayat3d.hasil, nama: riwayat3d.nama } : null);
  const [linkGame, setLinkGame] = useState<GameRecord | null>(null);
  const [appMode, setAppMode] = useState<AppMode>('checking');
  const [freeOnly, setFreeOnly] = useState(false);
  const [shareGame, setShareGame] = useState<GameRecord | 'ekspedisi' | null>(null);
  const [teacherAuthed, setTeacherAuthed] = useState(false);
  const [quota, setQuota] = useState<TeacherQuota | null>(null);
  const [apiGames, setApiGames] = useState<GameRecord[]>([]);
  const [apiRooms, setApiRooms] = useState<RoomRecord[]>([]);
  const [apiResults, setApiResults] = useState<GameResult[]>([]);
  const [activePlayersCount, setActivePlayersCount] = useState<number | undefined>(undefined);
  const [apiError, setApiError] = useState('');

  const [store, setStore] = useState<StudioStore>(() => loadStore());
  const [tab, setTab] = useState<TabId>(() => {
    const q = new URLSearchParams(window.location.search);
    return q.get('kode') ? 'join' : 'library';
  });
  const [joinCode, setJoinCode] = useState(() => (new URLSearchParams(window.location.search).get('kode') || '').toUpperCase());
  const [editingGame, setEditingGame] = useState<GameRecord | null>(null);
  const [playSession, setPlaySession] = useState<PlaySession | null>(null);
  const [campaign, setCampaign] = useState<CampaignSession | null>(null);
  const [editorKind, setEditorKind] = useState<'game' | 'campaign'>('game');
  const [editorMode, setEditorMode] = useState<'manual' | 'prompt'>('manual');
  const [mulai, setMulai] = useState<{ genre: GameGenre | 'nusantara' | null } | null>(null);
  const [pendingGame, setPendingGame] = useState<GameRecord | null>(null);
  const [startingSession, setStartingSession] = useState(false);
  const [difficultyPref, setDifficultyPref] = useState<DifficultyLevel>(() => readStoredDifficulty());
  const [avatarPref, setAvatarPref] = useState<AvatarId>('penjelajah');
  const [genreFilter, setGenreFilter] = useState<'all' | 'petualangan' | GameGenre>('all');
  const [toast, setToast] = useState('');

  const dataMode: AppMode = freeOnly
    ? 'local'
    : appMode === 'api'
      ? (teacherAuthed && quota?.tier !== 'free' ? 'api' : 'local')
      : appMode;
  const tier: GameTier = freeOnly ? 'free' : appMode === 'local' ? 'pro' : appMode === 'api' && teacherAuthed && quota ? quota.tier : 'free';
  const allowedGenres = genresForTier(tier, quota?.limits.genres);
  const canNusantara = bisaNusantara(allowedGenres);
  const gameAllowed = (g: GameRecord) => {
    if (g.config.nusantara && !canNusantara) return false;
    if (!allowedGenres.includes(resolveGenre(g.config, g.genre))) return false;
    return !isCampaignGame(g) || campaignGenres(g).every(x => allowedGenres.includes(x));
  };
  const joinMode: AppMode = freeOnly || (joinCode !== '' && !store.rooms.some(r => r.code === joinCode)) ? 'api' : appMode;
  const canCampaign = allowedGenres.length > 0;
  const canRooms = (appMode === 'local' && !freeOnly) || (dataMode === 'api' && Boolean(quota?.limits.multiplayer));
  const navItems = NAV_ITEMS.filter(item => (item.id !== 'rooms' || tier !== 'free') && (item.id !== 'plans' || tier !== 'free'));

  const drafRef = useRef<{ kunci: string; awal: string; kini: string; rec: GameRecord | null } | null>(null);
  const catatDraf = (kunci: string, kini: string, rec: GameRecord | null) => {
    const lama = drafRef.current;
    drafRef.current = { kunci, awal: lama?.kunci === kunci && lama.awal ? lama.awal : kini, kini, rec };
  };
  const adaSuntingan = () => Boolean(drafRef.current && drafRef.current.kini !== drafRef.current.awal);
  const bolehTinggalkan = () => {
    if (adaSuntingan() && !window.confirm('Game ini punya perubahan yang belum disimpan.\n\nTinggalkan editor dan buang perubahannya?')) return false;
    drafRef.current = null;
    return true;
  };
  const kunciEditor = editorKind === 'campaign' ? `petualangan-${editingGame?.id || 'baru'}` : `${editingGame?.id || 'baru'}-${editorMode}`;

  useEffect(() => {
    const tahan = (e: BeforeUnloadEvent) => {
      if (!adaSuntingan()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', tahan);
    return () => window.removeEventListener('beforeunload', tahan);
  }, []);

  const navRef = useRef({ play: false, map: false, tab: 'library' as TabId });
  const starQueue = useRef({ latest: 0, sent: 0, timer: 0 });
  const flushStarsRef = useRef<() => void>(() => undefined);
  navRef.current = { play: Boolean(playSession), map: Boolean(campaign), tab };
  const playDepth = playSession ? (campaign ? 2 : 1) : campaign ? 1 : 0;

  useEffect(() => {
    const gs = (window.history.state as { gs?: string } | null)?.gs;
    if (playDepth === 1 && gs !== 'play') window.history.pushState({ gs: 'play' }, '');
    if (playDepth === 2 && gs !== 'level') window.history.pushState({ gs: 'level' }, '');
  }, [playDepth]);

  useEffect(() => {
    const gs = (window.history.state as { gs?: string } | null)?.gs;
    if (tab !== 'library' && !playSession && !gs) window.history.pushState({ gs: 'tab' }, '');
    if (tab === 'library' && !playSession && gs === 'tab') window.history.back();
  }, [tab]);

  useEffect(() => {
    const onPop = () => {
      if (navRef.current.play) {
        setPlaySession(null);
        return;
      }
      if (navRef.current.map) {
        setCampaign(null);
        return;
      }
      if (navRef.current.tab !== 'library') {
        if (!bolehTinggalkan()) {
          window.history.pushState({ gs: 'tab' }, '');
          return;
        }
        setEditingGame(null);
        setTab('library');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const closePlay = () => {
    const gs = (window.history.state as { gs?: string } | null)?.gs;
    if (gs === 'play' || gs === 'level') window.history.back();
    else setPlaySession(null);
  };

  const closeMap = () => {
    if ((window.history.state as { gs?: string } | null)?.gs === 'play') window.history.back();
    else setCampaign(null);
  };

  function siapkanRemedial(ps: PlaySession): PlaySession {
    if (!useServerGradingFor(ps)) return ps;
    const sisa = sesiDenganRemedial(ps.game.id, ps.initialProgress?.answeredIds || []);
    return ps.initialProgress ? { ...ps, initialProgress: { ...ps.initialProgress, answeredIds: sisa } } : ps;
  }

  function startPlay(ps: PlaySession) {
    const camp = ps.game.config.campaign;
    if (!camp || !isCampaignGame(ps.game)) {
      setPlaySession(siapkanRemedial(ps));
      return;
    }
    const answered = ps.initialProgress?.answeredIds || [];
    const playerKey = sanitizePlayerKey(ps.linkToken ? `t${ps.linkToken.slice(0, 10)}` : ps.playerName, ps.roomCode);
    const progress = syncAnsweredProgress(camp, loadCampaignProgress(camp, playerKey), answered);
    setCampaign({ base: ps, progress, banner: null, answered });
  }

  function playLevel(world: CampaignWorld, level: CampaignWorld['levels'][number]) {
    if (!campaign) return;
    const base = campaign.base;
    const rec = buildLevelGameRecord(base.game, world, level, base.difficulty);
    const ids = new Set(rec.config.missions.map(m => m.id));
    const done = campaign.answered.filter(id => ids.has(id));
    setPlaySession(siapkanRemedial({
      ...base,
      game: { ...rec, config: { ...rec.config, difficulty: base.difficulty } },
      campaignRef: { worldId: world.worldId, levelId: level.levelId },
      initialProgress: done.length ? { score: 0, correctCount: 0, wrongCount: 0, answeredIds: done } : undefined,
    }));
  }

  function noteAnswered(id: string) {
    setCampaign(prev => (prev && !prev.answered.includes(id) ? { ...prev, answered: [...prev.answered, id] } : prev));
  }

  const handleSelectDifficulty = useCallback((level: DifficultyLevel) => {
    setDifficultyPref(level);
    saveStoredDifficulty(level);
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 3000);
  }, []);

  const loadApiTeacherData = useCallback(async () => {
    const hasToken = readTeacherToken().length > 20;
    setTeacherAuthed(hasToken);
    if (!hasToken) {
      setQuota(null);
      setApiGames([]);
      setApiRooms([]);
      setApiResults([]);
      return;
    }
    try {
      const [q, g, r, rm] = await Promise.all([
        fetchTeacherQuota(),
        fetchGamesApi(),
        fetchResultsApi(),
        fetchRoomsApi(),
      ]);
      setQuota(q);
      setApiGames(g);
      setApiResults(r);
      setApiRooms(prev => {
        const fullCodes = new Map(prev.filter(x => /^[A-HJ-NP-Z2-9]{8}$/.test(x.code)).map(x => [x.id, x]));
        return rm.map(row => {
          const kept = fullCodes.get(row.id);
          const selesai = row.status === 'closed' || row.status === 'finished';
          if (selesai) hapusKodeRuang(row.id);
          return kept ? { ...kept, status: row.status, expiresAt: row.expires_at } : {
            id: row.id,
            code: (!selesai && kodeRuangTersimpan(row.id)) || row.code_hint,
            gameId: row.game_id,
            title: row.title,
            status: row.status,
            maxPlayers: row.max_players,
            durationMin: row.duration_min,
            createdAt: row.created_at,
            startedAt: null,
            endedAt: null,
            expiresAt: row.expires_at,
            configSnapshot: { theme: 'hutan', worldWidth: 2200, missions: [], stars: [] },
            participants: [],
          };
        });
      });
      setApiError('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setTeacherAuthed(false);
      setApiError(err instanceof Error ? err.message : 'Gagal memuat data server.');
    }
  }, []);

  useEffect(() => {
    const ganti = () => { if (/^#(main|ekspedisi|tugas)\b/.test(window.location.hash)) window.location.reload(); };
    window.addEventListener('hashchange', ganti);
    return () => window.removeEventListener('hashchange', ganti);
  }, []);

  useEffect(() => {
    if (studentHash || tugasToken) return;
    if (!import.meta.env.DEV && !(readTeacherToken().length > 20 && proHint())) {
      setFreeOnly(true);
      setAppMode('local');
      return;
    }
    let alive = true;
    probeGameApi().then(ok => {
      if (!alive) return;
      if (ok) {
        setAppMode('api');
        loadApiTeacherData();
      } else {
        setAppMode('local');
      }
    });
    return () => { alive = false; };
  }, [loadApiTeacherData, studentHash, tugasToken]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushStarsRef.current();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  useEffect(() => {
    if (!playSession) starQueue.current = { latest: 0, sent: 0, timer: 0 };
  }, [playSession]);

  useEffect(() => {
    if (dataMode !== 'local') return;
    return subscribeStore(() => setStore(loadStore()));
  }, [dataMode]);

  useEffect(() => {
    if (dataMode !== 'api' || tab !== 'rooms') return;
    const target = apiRooms.find(r => /^[A-HJ-NP-Z2-9]{8}$/.test(r.code));
    if (!target) return;
    return startPolling(async () => {
      const snap = await fetchRoomSnapshotApi(target.code);
      setActivePlayersCount(snap.active_players);
      setApiRooms(prev => prev.map(r => (
        r.code === target.code
          ? { ...r, status: snap.status, participants: snap.leaderboard }
          : r
      )));
    }, 10_000, { immediate: true });
  }, [dataMode, tab, apiRooms[0]?.code]);

  useEffect(() => {
    if (playSession?.mode !== 'class' || !playSession.roomCode || !playSession.studentToken) return;
    const code = playSession.roomCode;
    const token = playSession.studentToken;
    let lastBeat = Date.now();
    const beat = () => {
      if (Date.now() - Math.max(lastBeat, lastRoomActivity()) < HEARTBEAT_MS) return;
      lastBeat = Date.now();
      heartbeatRoomApi(code, token).catch(err => {
        flash(err instanceof Error ? err.message : 'Koneksi ke ruang terputus.');
      });
    };
    const timer = window.setInterval(beat, 15_000);
    return () => window.clearInterval(timer);
  }, [playSession, flash]);

  const allGames = dataMode === 'api' ? apiGames : store.games;
  const games = allGames.filter(gameAllowed);
  const rooms = dataMode === 'api' ? apiRooms : store.rooms;
  const results = dataMode === 'api' ? apiResults : store.results;
  const genreCatalog = GENRE_CATALOG.filter(gc => allowedGenres.includes(gc.id));
  const templateList = GAME_TEMPLATES.filter(t => allowedGenres.includes(t.genre));
  useEffect(() => {
    let d: { app?: string; id?: string; at?: number; tpl?: GameTemplate; subject?: string; kelas?: string } | null = null;
    try { d = JSON.parse(localStorage.getItem('edu.template.impor') || 'null'); } catch { d = null; }
    if (!d || d.app !== 'game-studio' || typeof d.id !== 'string' || Date.now() - (d.at || 0) > 900_000) return;
    const id: string = d.id, tpl = d.tpl;
    const kur = /^tpl-sort-kur-\d{1,4}$/.test(id) && tpl && tpl.id === id && tpl.genre === 'sort-match' && allowedGenres.includes('sort-match')
      && Array.isArray(tpl.config?.missions) && Array.isArray(tpl.config?.sortItems) && Array.isArray(tpl.config?.sortCategories);
    if (!kur && !templateList.some(t => t.id === id)) return;
    try { localStorage.removeItem('edu.template.impor'); } catch { return; }
    if (kur && tpl) pakaiTemplate({ ...tpl, name: sanitizeText(tpl.name, 80) }, sanitizeText(d.subject || '', 60) || 'Umum', sanitizeText(d.kelas || '', 20));
    else handleUseTemplate(id);
  }, [templateList.length]);
  const activeRoomsCount = rooms.filter(r => r.status === 'waiting' || r.status === 'running').length;

  async function handleSaveGame(game: GameRecord, bagikan = false) {
    if (dataMode === 'api') {
      try {
        const exists = apiGames.some(g => g.id === game.id);
        if (exists) await updateGameApi(game);
        else await createGameApi(game);
        await loadApiTeacherData();
        drafRef.current = null;
        setEditingGame(null);
        setTab('library');
        flash('Permainan disimpan ke server.');
        if (bagikan) setShareGame(game);
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal menyimpan permainan.');
      }
      return;
    }
    const isNew = !store.games.some(g => g.id === game.id);
    const contohFree = tier === 'free' && isNew ? games.filter(g => g.id.startsWith('demo-')) : [];
    if (tier === 'free' && isNew && games.length - contohFree.length >= 1) {
      flash('Paket Free menyimpan 1 game di peramban ini (game 2D apa saja atau Petualangan Dunia 2D). Ubah game yang ada, atau masuk akun PRO untuk menambah game dan membuka game 3D.');
      return;
    }
    if (!gameAllowed(game)) {
      flash(`Jenis game ini tidak termasuk ${TIER_LABEL[tier]}.`);
      return;
    }
    const dasar = contohFree.reduce((acc, g) => removeGame(acc, g.id), store);
    const next = upsertGame(dasar, game);
    setStore(next);
    drafRef.current = null;
    setEditingGame(null);
    setTab('library');
    flash('Permainan disimpan di peramban lokal.');
    if (bagikan) setShareGame(game);
  }

  async function handleDeleteGame(gameId: string) {
    if (dataMode === 'api') {
      try {
        await deleteGameApi(gameId);
        await loadApiTeacherData();
        drafRef.current = null;
        setEditingGame(null);
        setTab('library');
        flash('Permainan diarsipkan di server.');
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal menghapus permainan.');
      }
      return;
    }
    const next = removeGame(store, gameId);
    setStore(next);
    drafRef.current = null;
    setEditingGame(null);
    setTab('library');
    flash('Permainan dihapus.');
  }

  async function handleCreateRoom(game: GameRecord, durationMin: number, maxPlayers: number) {
    if (dataMode === 'api') {
      try {
        const created = await createRoomApi(game.id, durationMin);
        simpanKodeRuang(created.id, created.code, created.expiresAt);
        setApiRooms(prev => [created, ...prev.filter(r => r.id !== created.id)]);
        setActivePlayersCount(0);
        flash(`Ruang ${created.code} siap dibagikan.`);
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal membuat ruang kelas.');
      }
      return;
    }
    const { store: next } = createRoom(store, game, durationMin, maxPlayers);
    setStore(next);
    flash('Ruang lokal baru berhasil dibuat (sinkron antar tab).');
  }

  async function handleSetRoomStatus(room: RoomRecord, status: RoomRecord['status']) {
    if (dataMode === 'api') {
      try {
        if (status === 'running') await startRoomApi(room.id);
        else if (status === 'closed' || status === 'finished') {
          await finishRoomApi(room.id);
          hapusKodeRuang(room.id);
        }
        setApiRooms(prev => prev.map(r => (r.id === room.id ? { ...r, status } : r)));
        fetchTeacherQuota().then(setQuota).catch(() => undefined);
        flash(status === 'running' ? 'Sesi kelas dimulai.' : 'Ruang kelas ditutup.');
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal mengubah status ruang.');
      }
      return;
    }
    setStore(setRoomStatus(store, room.code, status));
  }

  async function handleKick(room: RoomRecord, participantId: string) {
    if (dataMode === 'api') {
      try {
        await kickParticipantApi(room.id, participantId);
        setApiRooms(prev => prev.map(r => (
          r.id === room.id
            ? { ...r, participants: r.participants.filter(p => p.id !== participantId) }
            : r
        )));
        flash('Murid dikeluarkan dari ruang.');
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal mengeluarkan murid.');
      }
      return;
    }
    setStore(kickParticipant(store, room.code, participantId));
  }

  function openSessionSetup(game: GameRecord) {
    if (game.config.difficulty) {
      handleSelectDifficulty(game.config.difficulty);
    }
    setPendingGame(game);
  }

  async function handlePlaySolo(game: GameRecord, chosenDifficulty: DifficultyLevel = difficultyPref) {
    if (!gameAllowed(game)) {
      flash(`Jenis game ini tidak termasuk ${TIER_LABEL[tier]}.`);
      return;
    }
    if (dataMode === 'api') {
      setStartingSession(true);
      try {
        const res = await startSoloApi(game.id, 'Latihan Mandiri');
        setPendingGame(null);
        startPlay({
          game: { ...game, config: { ...res.config, difficulty: chosenDifficulty } },
          mode: 'solo',
          playerName: 'Latihan Mandiri',
          avatarId: avatarPref,
          difficulty: chosenDifficulty,
          apiSessionId: res.sessionId,
        });
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal memulai sesi solo.');
      } finally {
        setStartingSession(false);
      }
      return;
    }
    setPendingGame(null);
    startPlay({
      game: { ...game, config: { ...game.config, difficulty: chosenDifficulty } },
      mode: 'solo',
      playerName: 'Latihan Mandiri',
      avatarId: avatarPref,
      difficulty: chosenDifficulty,
    });
  }

  function handleJoinedRoom(payload: JoinedSessionPayload) {
    const { room, participant, studentToken, initialProgress, difficulty } = payload;
    const chosenDifficulty = difficulty || difficultyPref;
    const game: GameRecord = {
      id: room.gameId,
      templateId: 'tpl-room',
      genre: room.configSnapshot.genre,
      title: room.title,
      subject: 'Sesi Kelas',
      className: '',
      instructions: '',
      theme: room.configSnapshot.theme,
      durationMin: room.durationMin,
      status: 'published',
      config: { ...room.configSnapshot, difficulty: chosenDifficulty },
      createdAt: room.createdAt,
      updatedAt: room.createdAt,
    };
    startPlay({
      game,
      mode: 'class',
      playerName: participant.nickname,
      avatarId: participant.avatar,
      roomCode: room.code,
      participantId: participant.id,
      studentToken,
      difficulty: chosenDifficulty,
      initialProgress,
    });
  }

  function handleToggleMute() {
    const next = { ...store, muted: !store.muted };
    saveStore(next, false);
    setStore(next);
  }

  flushStarsRef.current = flushStars;

  async function kirimJawaban(id: string, payload: ProgressPayload): Promise<AnswerFeedback> {
    flushStars();
    const ps = playSession;
    let res: ProgressResponse;
    if (ps?.linkToken) res = await linkProgressApi(ps.linkToken, payload);
    else if (ps?.mode === 'class' && ps.roomCode && ps.studentToken) res = await sendRoomProgressApi(ps.roomCode, ps.studentToken, payload);
    else if (ps?.mode === 'solo' && ps.apiSessionId) res = await sendSoloProgressApi(ps.apiSessionId, payload);
    else throw new Error('Sesi server tidak aktif.');
    if (!res.feedback) throw new Error('Respon server tidak lengkap.');
    noteAnswered(id);
    return { ...res.feedback, serverScore: res.score };
  }

  const perluUlang = (id: string) => Boolean(playSession && bacaRemedial(playSession.game.id, id));

  function handleSubmitAnswer(missionId: string, answerIndex: number, ulang = perluUlang(missionId)): Promise<AnswerFeedback> {
    return kirimJawaban(missionId, { type: 'answer', missionId, answerIndex, ...(ulang ? { ulang: true as const } : {}) });
  }

  function handleSubmitSort(itemId: string, categoryIndex: number, ulang = perluUlang(itemId)): Promise<AnswerFeedback> {
    return kirimJawaban(itemId, { type: 'sort', itemId, categoryIndex, ...(ulang ? { ulang: true as const } : {}) });
  }

  function sendStars(starsCount: number) {
    if (playSession?.linkToken) {
      linkProgressApi(playSession.linkToken, { type: 'star', starsCount }).catch(() => undefined);
      return;
    }
    if (playSession?.mode === 'class' && playSession.roomCode && playSession.studentToken) {
      sendRoomProgressApi(playSession.roomCode, playSession.studentToken, { type: 'star', starsCount }).catch(() => undefined);
    } else if (playSession?.mode === 'solo' && playSession.apiSessionId) {
      sendSoloProgressApi(playSession.apiSessionId, { type: 'star', starsCount }).catch(() => undefined);
    }
  }

  function flushStars() {
    const q = starQueue.current;
    if (q.timer) {
      window.clearTimeout(q.timer);
      q.timer = 0;
    }
    if (q.latest > q.sent) {
      q.sent = q.latest;
      sendStars(q.latest);
    }
  }

  function handleStarCollect(starsCount: number) {
    const q = starQueue.current;
    if (starsCount <= q.latest) return;
    q.latest = starsCount;
    if (!q.timer) q.timer = window.setTimeout(flushStars, STAR_FLUSH_MS);
  }

  function handleProgress(snap: EngineSnapshot) {
    if (!playSession?.studentToken && playSession?.mode === 'class' && playSession.roomCode && playSession.participantId) {
      updateParticipantProgress(playSession.roomCode, playSession.participantId, {
        score: snap.score,
        missionsDone: snap.missionsDone,
        correctCount: snap.correctCount,
        wrongCount: snap.wrongCount,
        starsCollected: snap.stars,
        finished: snap.status === 'finished',
      });
    }
  }

  async function handleComplete(snap: EngineSnapshot, maxScore: number) {
    if (!playSession) return;
    flushStars();
    let total = { score: snap.score, maxScore, correct: snap.correctCount, wrong: snap.wrongCount, done: snap.missionsDone, all: snap.missionsTotal, title: playSession.game.title, gameId: playSession.game.id };
    if (playSession.campaignRef && campaign?.base.game.config.campaign) {
      const camp = campaign.base.game.config.campaign;
      const { state, newlyUnlockedWorld } = recordLevelCompletion(camp, campaign.progress, playSession.campaignRef.worldId, playSession.campaignRef.levelId, {
        score: snap.score,
        maxScore,
        correctCount: snap.correctCount,
        wrongCount: snap.wrongCount,
      });
      setCampaign(prev => (prev ? { ...prev, progress: state, banner: newlyUnlockedWorld || prev.banner } : prev));
      const summary = getCampaignSummary(camp, state);
      if (!summary.allDone) {
        flash(newlyUnlockedWorld ? `Level selesai! Dunia ${newlyUnlockedWorld.title} terbuka.` : 'Level selesai! Kembali ke peta untuk misi berikutnya.');
        return;
      }
      const lv = Object.values(state.levels);
      total = {
        score: lv.reduce((a, x) => a + x.bestScore, 0),
        maxScore: lv.reduce((a, x) => a + x.maxScore, 0),
        correct: lv.reduce((a, x) => a + x.correctCount, 0),
        wrong: lv.reduce((a, x) => a + x.wrongCount, 0),
        done: campaign.base.game.config.missions.length,
        all: campaign.base.game.config.missions.length,
        title: campaign.base.game.title,
        gameId: campaign.base.game.id,
      };
    }
    const racePayload = snap.racePlace && playSession.game.config.genre === 'kart-racing' ? { type: 'race' as const, place: snap.racePlace } : null;
    if (playSession.linkToken) {
      try {
        if (racePayload) await linkProgressApi(playSession.linkToken, racePayload);
        const res = await linkProgressApi(playSession.linkToken, { type: 'finish' });
        setTugasHasil({
          score: res.score,
          max_score: Number(res.max_score ?? total.maxScore),
          correct_count: res.correct_count,
          wrong_count: res.wrong_count,
          missions_done: res.missions_done,
          missions_total: res.missions_total,
          duration_sec: Number(res.duration_sec ?? snap.elapsedSec),
          finished_at: res.finished_at ?? null,
          nama: playSession.playerName,
        });
        flash('Nilai tersimpan di server guru.');
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal menyimpan nilai. Buka ulang tautan untuk mencoba lagi.');
      }
      return;
    }
    if (playSession.apiSessionId || playSession.studentToken) {
      try {
        if (playSession.mode === 'class' && playSession.roomCode && playSession.studentToken) {
          if (racePayload) await sendRoomProgressApi(playSession.roomCode, playSession.studentToken, racePayload);
          await sendRoomProgressApi(playSession.roomCode, playSession.studentToken, { type: 'finish' });
        } else if (playSession.mode === 'solo' && playSession.apiSessionId) {
          if (racePayload) await sendSoloProgressApi(playSession.apiSessionId, racePayload);
          await sendSoloProgressApi(playSession.apiSessionId, { type: 'finish' });
          await loadApiTeacherData();
        }
        flash('Hasil permainan divalidasi dan disimpan di server.');
      } catch (err) {
        flash(err instanceof Error ? err.message : 'Gagal menyimpan hasil akhir.');
      }
      return;
    }
    const next = recordResult(store, {
      gameId: total.gameId,
      gameTitle: total.title,
      genre: resolveGenre(playSession.game.config, playSession.game.genre),
      roomCode: playSession.roomCode || null,
      mode: playSession.mode,
      playerName: playSession.playerName,
      score: total.score,
      maxScore: total.maxScore,
      correctCount: total.correct,
      wrongCount: total.wrong,
      missionsDone: total.done,
      missionsTotal: total.all,
      starsCollected: snap.stars,
      durationSec: snap.elapsedSec,
      difficulty: playSession.difficulty,
    });
    setStore(next);
    flash('Hasil permainan tercatat.');
  }

  function defaultInstructionsForGenre(g: GameGenre): string {
    if (g === 'sort-match') return 'Seret atau ketuk setiap kartu konsep ke kategori yang paling tepat.';
    if (g === 'mystery-escape') return 'Jelajahi ruangan, temukan petunjuk, dan pecahkan kode untuk mengambil kunci keluar.';
    if (g === 'quiz-racing') return 'Pindah jalur untuk menghindari rintangan dan jawab kuis checkpoint agar mendapat turbo boost.';
    if (g === 'mystery-island-3d') return 'Jelajahi lima kawasan pulau Nusantara 3D, selesaikan pos misi dan teka-teki untuk membuka gerbang, lalu capai peti harta di puncak mercusuar.';
    return 'Gerakkan karakter, kumpulkan bintang, dan jawab semua pos misi.';
  }

  function defaultSubjectForTemplate(tplId: string): string {
    if (tplId === 'tpl-hutan') return 'Matematika';
    if (tplId === 'tpl-sort-jaringan') return 'Informatika / TKJ';
    if (tplId === 'tpl-escape-lab') return 'IPA';
    if (tplId === 'tpl-race-english' || tplId === 'tpl-sekolah') return 'Bahasa Inggris';
    if (tplId === 'tpl-bengkel') return 'Produktif SMK';
    if (tplId === 'tpl-lab') return 'IPA';
    if (tplId === 'tpl-island-3d') return 'IPA & IPS Terpadu';
    return 'IPS';
  }

  function handleUseTemplate(tplId: string) {
    const tpl = GAME_TEMPLATES.find(t => t.id === tplId);
    if (tpl) pakaiTemplate(tpl, defaultSubjectForTemplate(tpl.id));
  }

  function pakaiTemplate(tpl: GameTemplate, subject: string, className = '') {
    const now = new Date().toISOString();
    const cloned = structuredClone(tpl.config);
    cloned.genre = tpl.genre;
    setEditingGame({
      id: makeId('g'),
      templateId: tpl.id,
      genre: tpl.genre,
      title: `${tpl.name}`,
      subject,
      className,
      instructions: tpl.config.nusantara ? PETUNJUK_EKSPEDISI : defaultInstructionsForGenre(tpl.genre),
      theme: tpl.theme,
      durationMin: 20,
      status: 'published',
      config: cloned,
      createdAt: now,
      updatedAt: now,
    });
    setEditorKind('game');
    setEditorMode('manual');
    setTab('editor');
  }

  function mulaiNusantara() {
    const tpl = GAME_TEMPLATES.find(t => t.id === 'tpl-nusantara');
    if (tpl) pakaiTemplate({ ...tpl, id: 'tpl-race-english', name: 'Soal Nusantara', genre: 'quiz-racing', config: { ...tpl.config, nusantara: true } }, 'IPS');
  }

  function pilihJalur(jalur: JalurEditor) {
    const g = mulai?.genre || null;
    setMulai(null);
    if (jalur === 'template') {
      if (appMode === 'api') { window.top!.location.href = '/akun/#pustaka'; return; }
      setTab('library');
      window.setTimeout(() => document.getElementById('gs-katalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      return;
    }
    if (g === 'nusantara') mulaiNusantara();
    else if (g) handleStartGenre(g);
    else {
      setEditingGame(null);
      setEditorKind('game');
      setTab('editor');
    }
    setEditorMode(jalur);
  }

  function handleStartGenre(genreId: GameGenre) {
    const tpl = GAME_TEMPLATES.find(t => t.genre === genreId) || GAME_TEMPLATES[0];
    if (tpl) handleUseTemplate(tpl.id);
  }

  const useServerGradingFor = (ps?: PlaySession | null) => Boolean(ps?.linkToken) || Boolean(ps?.apiSessionId || ps?.studentToken);
  const useServerGrading = useServerGradingFor(playSession);
  const filteredGames = genreFilter === 'all'
    ? games
    : genreFilter === 'petualangan'
      ? games.filter(g => isCampaignGame(g))
      : games.filter(g => !isCampaignGame(g) && resolveGenre(g.config, g.genre) === genreFilter);

  if (tugasToken && !playSession && !campaign) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
        <TugasView
          token={tugasToken}
          hasil={tugasHasil}
          tawarkan3d={tugas3d}
          namaAwal={riwayat3d.nama}
          kelasAwal={riwayat3d.kelas}
          onStart={t => {
            if (t.versi3d && mulaiTugasGreenway({ linkToken: tugasToken, sessionToken: t.sessionToken, title: t.title, nama: t.nama, kelas: t.kelas, missions: t.config.missions, answeredIds: t.progress.answered_ids, aturan: t.config.aturan })) return;
            const now = new Date().toISOString();
            const genre = resolveGenre(t.config, t.config.genre);
            startPlay({
              game: { id: 'tugas', templateId: '', genre, title: t.title, subject: '', className: t.kelas, instructions: '', theme: t.config.theme, durationMin: 30, status: 'published', config: t.config, createdAt: now, updatedAt: now },
              mode: 'solo',
              playerName: t.nama,
              avatarId: avatarPref,
              difficulty: t.config.difficulty || 'medium',
              linkToken: t.sessionToken,
              initialProgress: { score: t.progress.score, correctCount: t.progress.correct_count, wrongCount: t.progress.wrong_count, answeredIds: t.progress.answered_ids },
            });
          }}
        />
      </Suspense>
    );
  }

  if (showKredit) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
        <KreditView onClose={() => { window.location.search = ''; }} />
      </Suspense>
    );
  }

  if (kartPrototype) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
        <KartRacingGame onExit={() => { window.location.search = ''; }} />
      </Suspense>
    );
  }

  if (studentHash) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
        {studentHash.startsWith(HASH_MURID) ? <StudentLinkView hash={studentHash} /> : <EkspedisiMuridView hash={studentHash} />}
      </Suspense>
    );
  }

  if (campaign && !playSession) {
    const cs = campaign;
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
        <WorldMapView
          game={cs.base.game}
          progress={cs.progress}
          playerName={cs.base.playerName}
          mode={cs.base.mode}
          roomCode={cs.base.roomCode}
          appMode={appMode}
          avatarId={cs.base.avatarId}
          onAvatarChange={a => {
            setAvatarPref(a);
            setCampaign(prev => (prev ? { ...prev, base: { ...prev.base, avatarId: a } } : prev));
          }}
          unlockedBannerWorld={cs.banner}
          onDismissUnlockBanner={() => setCampaign(prev => (prev ? { ...prev, banner: null } : prev))}
          onPlayLevel={playLevel}
          onResetProgress={
            useServerGradingFor(cs.base)
              ? undefined
              : () => {
                  const camp = cs.base.game.config.campaign;
                  if (camp) setCampaign(prev => (prev ? { ...prev, progress: resetCampaignProgress(camp, prev.progress.playerKey) } : prev));
                }
          }
          onExit={closeMap}
        />
      </Suspense>
    );
  }

  if (playSession) {
    const ps = playSession;
    const renderGame = (held: boolean) => {
      const activeGenre = resolveGenre(ps.game.config, ps.game.genre);
      if (activeGenre === 'sort-match') {
        return (
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
            <SortMatchGame
              game={ps.game}
              playerName={ps.playerName}
              avatarId={ps.avatarId}
              mode={ps.mode}
              roomCode={ps.roomCode}
              muted={store.muted}
              difficulty={ps.difficulty}
              initialProgress={ps.initialProgress}
              onToggleMute={handleToggleMute}
              onSubmitSort={useServerGrading ? handleSubmitSort : undefined}
              onProgress={handleProgress}
              onComplete={handleComplete}
              onExit={closePlay}
              holdPause={held}
            />
          </Suspense>
        );
      }
      if (activeGenre === 'mystery-escape') {
        return (
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
            <MysteryEscapeGame
              game={ps.game}
              playerName={ps.playerName}
              avatarId={ps.avatarId}
              mode={ps.mode}
              roomCode={ps.roomCode}
              muted={store.muted}
              difficulty={ps.difficulty}
              initialProgress={ps.initialProgress}
              onToggleMute={handleToggleMute}
              onAvatarChange={a => {
                setAvatarPref(a);
                setPlaySession(prev => (prev ? { ...prev, avatarId: a } : prev));
              }}
              onSubmitAnswer={useServerGrading ? handleSubmitAnswer : undefined}
              onProgress={handleProgress}
              onComplete={handleComplete}
              onExit={closePlay}
              holdPause={held}
            />
          </Suspense>
        );
      }
      if (activeGenre === 'kart-racing') {
        return (
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
            <KartRacingGame
              game={ps.game}
              difficulty={ps.difficulty}
              onSubmitAnswer={useServerGrading ? handleSubmitAnswer : undefined}
              onProgress={handleProgress}
              onComplete={handleComplete}
              onExit={closePlay}
              holdPause={held}
            />
          </Suspense>
        );
      }
      if (activeGenre === 'quiz-racing') {
        return (
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><PanelSkeleton /></div>}>
            <QuizRacingGame
              game={ps.game}
              playerName={ps.playerName}
              avatarId={ps.avatarId}
              mode={ps.mode}
              roomCode={ps.roomCode}
              muted={store.muted}
              difficulty={ps.difficulty}
              onDifficultyChange={d => {
                handleSelectDifficulty(d);
                setPlaySession(prev => (prev ? { ...prev, difficulty: d } : prev));
              }}
              initialProgress={ps.initialProgress}
              onToggleMute={handleToggleMute}
              onSubmitAnswer={useServerGrading ? handleSubmitAnswer : undefined}
              onProgress={handleProgress}
              onComplete={handleComplete}
              onExit={closePlay}
              holdPause={held}
            />
          </Suspense>
        );
      }
      if (activeGenre === 'mystery-island-3d') {
        return (
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#080b14] text-white p-6 text-sm font-semibold">Memuat dunia 3D Pulau Misteri...</div>}>
            <MysteryIsland3D
              game={ps.game}
              playerName={ps.playerName}
              avatarId={ps.avatarId}
              mode={ps.mode}
              roomCode={ps.roomCode}
              muted={store.muted}
              difficulty={ps.difficulty}
              initialProgress={ps.initialProgress}
              onToggleMute={handleToggleMute}
              onAvatarChange={a => {
                setAvatarPref(a);
                setPlaySession(prev => (prev ? { ...prev, avatarId: a } : prev));
              }}
              onSubmitAnswer={useServerGrading ? handleSubmitAnswer : undefined}
              onProgress={handleProgress}
              onComplete={handleComplete}
              onExit={closePlay}
              holdPause={held}
            />
          </Suspense>
        );
      }
      return (
        <GameCanvas
          game={ps.game}
          playerName={ps.playerName}
          avatarId={ps.avatarId}
          mode={ps.mode}
          roomCode={ps.roomCode}
          muted={store.muted}
          difficulty={ps.difficulty}
          onDifficultyChange={d => {
            handleSelectDifficulty(d);
            setPlaySession(prev => (prev ? { ...prev, difficulty: d } : prev));
          }}
          initialProgress={ps.initialProgress}
          onToggleMute={handleToggleMute}
          onAvatarChange={a => {
            setAvatarPref(a);
            setPlaySession(prev => (prev ? { ...prev, avatarId: a } : prev));
          }}
          onSubmitAnswer={useServerGrading ? handleSubmitAnswer : undefined}
          onStarCollect={useServerGrading ? handleStarCollect : undefined}
          onProgress={handleProgress}
          onComplete={handleComplete}
          onExit={closePlay}
              holdPause={held}
        />
      );
    };
    return (
      <AturanAktif aturan={ps.game.config.aturan}>
        {ps.studentToken || ps.linkToken
          ? <FullscreenGuard>{held => renderGame(held)}</FullscreenGuard>
          : renderGame(false)}
      </AturanAktif>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fcfbfa] text-[#080b14]">
      <header className="eh-top print:hidden">
        <div className="eh-nav">
          <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
            <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
            <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
          </a>
          <span className="eh-app text-left">
            <b>Game Studio</b>
            <small>Game belajar untuk murid</small>
          </span>
          <span className="eh-sp" aria-hidden="true" />
          <div className="eh-acts">
            <a className="eh-btn eh-free eh-hide-sm" href="/apps/">Semua aplikasi</a>
          </div>
        </div>
      </header>

      <nav className="max-w-6xl w-full mx-auto px-3 sm:px-6 pt-3" aria-label="Navigasi Game Studio">
        <div className={`grid ${navItems.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 pb-1 sm:flex sm:items-center sm:gap-2`}>
          {navItems.map(item => (
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => {
                if (item.id === 'editor') {
                  if (tab !== 'editor') setMulai({ genre: null });
                  return;
                }
                if (!bolehTinggalkan()) return;
                setTab(item.id);
              }}
              className={`min-w-0 truncate text-center px-2 sm:px-4 py-2 rounded-lg border text-sm font-semibold whitespace-nowrap sm:shrink-0 transition-colors ${
                tab === item.id ? 'bg-[#080b14] border-[#080b14] text-white' : 'bg-white border-[#d3cdc5] text-neutral-800 hover:bg-[#f4f1ee]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-6">
        {appMode === 'local' && !freeOnly && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-950">
            <b>Mode Pratinjau Lokal</b> — API server belum aktif di alamat ini. Game, hasil, dan kode ruang disimpan di peramban ini saja (sinkron antar tab via BroadcastChannel, belum lintas HP/laptop).
          </div>
        )}
        {appMode === 'api' && apiError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900">
            {apiError}
          </div>
        )}
        {mulai && (
          <MulaiEditor
            judul={mulai.genre === 'nusantara' ? `Edit soal ${JUDUL_EKSPEDISI}` : mulai.genre ? `Buat ${GENRE_CATALOG.find(x => x.id === mulai.genre)?.name || 'game'}` : 'Buat Game Baru'}
            templateKeterangan={mulai.genre === 'nusantara' ? undefined : appMode === 'api'
              ? 'Buka Library Template di Akun: template per mapel dan kelas, termasuk Sort & Match untuk semua mapel.'
              : 'Pilih dari katalog template siap pakai di halaman Permainan.'}
            onPilih={pilihJalur}
            onTutup={() => setMulai(null)}
          />
        )}
        {toast && (
          <div role="status" className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-950">
            {toast}
          </div>
        )}

        {appMode === 'checking' ? (
          <div className="min-h-screen"><PanelSkeleton /></div>
        ) : tab === 'library' ? (
          <div className="space-y-8">
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#080b14]">Game Studio</h1>
                <p className="mt-1 text-sm text-zinc-700">Pilih jenis game, isi materi, lalu mainkan bersama murid.</p>
              </div>
              <button
                type="button"
                onClick={() => setMulai({ genre: null })}
                className="gs-btn-primary px-4 py-2.5 text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Game Baru</span>
              </button>
            </section>
            <section className="space-y-3" aria-labelledby="gs-pilih-game">
              <h2 id="gs-pilih-game" className="text-lg font-extrabold">Pilih Game</h2>
              <div className={`grid grid-cols-2 sm:grid-cols-3 ${canCampaign ? 'lg:grid-cols-7' : 'lg:grid-cols-6'} gap-3`}>
                {canCampaign && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGame(null);
                      setEditorKind('campaign');
                      setTab('editor');
                    }}
                    className="gs-card p-3 text-left hover:border-[#0369a1] transition-colors flex flex-col gap-2 min-w-0 relative"
                  >
                    <span className="absolute top-2 right-2 rounded-full bg-[#fde047] border border-[#1b216a] px-1.5 py-0.5 text-[9px] font-black text-[#1b216a]">BARU</span>
                    <GenreArt genre="petualangan" />
                    <span className="font-extrabold text-sm text-[#080b14] break-words">Petualangan Dunia</span>
                    <span className="text-xs text-zinc-600 line-clamp-2">Satu petualangan untuk semua mapel: dunia universal atau buatan sendiri, dengan lencana dan ujian akhir.</span>
                  </button>
                )}
                {genreCatalog.map(gc => (
                  <button
                    key={gc.id}
                    type="button"
                    onClick={() => setMulai({ genre: gc.id })}
                    className="gs-card p-3 text-left hover:border-[#0369a1] transition-colors flex flex-col gap-2 min-w-0"
                  >
                    <GenreArt genre={gc.id} />
                    <span className="font-extrabold text-sm text-[#080b14] break-words">{gc.name}</span>
                    <span className="text-xs text-zinc-600 line-clamp-2">{gc.description}</span>
                  </button>
                ))}
                <div className="gs-card p-3 hover:border-[#0369a1] transition-colors flex flex-col gap-2 min-w-0 relative">
                  <a href="/game/greenway-3d/" target="_blank" rel="noopener" onClick={() => pasangSoalGreenway(null)} className="flex flex-1 flex-col gap-2 min-w-0 text-left">
                    <span className="absolute top-2 right-2 rounded-full bg-[#fde047] border border-[#1b216a] px-1.5 py-0.5 text-[9px] font-black text-[#1b216a]">BARU 3D</span>
                    <GenreArt genre="kart-racing" />
                    <span className="font-extrabold text-sm text-[#080b14] break-words">Ekspedisi Nusantara</span>
                    <span className="text-xs text-zinc-600 line-clamp-2">Petualangan 3D delapan bab: balap kart, candi, sungai, kapal, dan pulau, dengan 159 soal bawaan. {canNusantara ? 'Soalnya bisa Anda ganti lewat editor.' : 'Editor soalnya ada di Paket PRO.'}</span>
                  </a>
                  {canNusantara && (
                    <button type="button" onClick={() => setMulai({ genre: 'nusantara' })} className="gs-btn-primary w-full px-2 py-2 text-xs inline-flex items-center justify-center gap-1.5">
                      <Pencil className="w-4 h-4 shrink-0" />
                      <span>Edit soal</span>
                    </button>
                  )}
                  <button type="button" onClick={() => setShareGame('ekspedisi')} className="gs-btn-secondary w-full px-2 py-2 text-xs inline-flex items-center justify-center gap-1.5">
                    <Link2 className="w-4 h-4 shrink-0" />
                    <span>{canNusantara ? 'Bagikan versi bawaan' : 'Bagikan ke murid'}</span>
                  </button>
                </div>
              </div>
            </section>

            <div className="gs-sand p-4 text-sm">
              <p className="min-w-0 break-words">
                <b>{TIER_LABEL[tier]}</b>
                {tier === 'free'
                  ? ': versi mandiri tanpa akun dan tanpa server. Semua game 2D terbuka: Adventure Quest, Sort & Match, Mystery Escape, dan Quiz Racing, juga Petualangan Dunia dengan level 2D. 1 game tersimpan di peramban ini. Bagikan game lewat satu tautan; nilai dikirim murid ke Spreadsheet (Apps Script), WhatsApp, atau email. Ekspedisi Nusantara bisa dimainkan dan dibagikan dengan soal bawaan. Game 3D (Mystery Island 3D dan Kart Racing) dan editor soal Ekspedisi Nusantara khusus paket PRO.'
                  : tier === 'terbatas'
                    ? ': kuota coba dari PRO Gratis. Empat game 2D dan Petualangan Dunia terbuka dengan tautan tugas di server, tanpa game 3D dan ruang kelas.'
                    : tier === 'pro'
                      ? (appMode === 'local' ? ': pratinjau lokal menampilkan semua game.' : ': semua game terbuka, termasuk game 3D Mystery Island 3D dan Kart Racing, editor soal Ekspedisi Nusantara, serta ruang kelas.')
                      : tier === 'solo'
                        ? ': paket khusus game, semua game untuk permainan mandiri.'
                        : ': paket khusus game, semua game dan ruang kelas bersama.'}
              </p>
            </div>

            {tier === 'free' && <TutorialFree />}
            {tier !== 'free' && appMode === 'api' && <TutorialPro />}

            <section className="space-y-4">
              <div className="flex flex-col gap-3 min-w-0">
                <div>
                  <h2 className="text-lg font-extrabold">Koleksi Permainan Anda</h2>
                  <p className="text-xs text-zinc-600 tabular-nums">{filteredGames.length} dari {games.length} game ditampilkan</p>
                </div>
                <GulirPanah varian="lembut" label="filter game" role="tablist" ariaLabel="Filter jenis permainan" className="flex items-center gap-1.5 py-0.5">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={genreFilter === 'all'}
                    onClick={() => setGenreFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      genreFilter === 'all' ? 'bg-[#0369a1] text-white border border-[#0369a1]' : 'bg-white border border-[#e5e0da] text-zinc-700 hover:bg-[#e0f2fe]'
                    }`}
                  >
                    Semua
                  </button>
                  {canCampaign && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={genreFilter === 'petualangan'}
                      onClick={() => setGenreFilter('petualangan')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        genreFilter === 'petualangan' ? 'bg-[#0369a1] text-white border border-[#0369a1]' : 'bg-white border border-[#e5e0da] text-zinc-700 hover:bg-[#e0f2fe]'
                      }`}
                    >
                      Petualangan
                    </button>
                  )}
                  {genreCatalog.map(gc => (
                    <button
                      key={gc.id}
                      type="button"
                      role="tab"
                      aria-selected={genreFilter === gc.id}
                      onClick={() => setGenreFilter(gc.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        genreFilter === gc.id ? 'bg-[#0369a1] text-white border border-[#0369a1]' : 'bg-white border border-[#e5e0da] text-zinc-700 hover:bg-[#e0f2fe]'
                      }`}
                    >
                      {gc.shortName}
                    </button>
                  ))}
                </GulirPanah>
              </div>
              {filteredGames.length === 0 ? (
                <div className="gs-card p-8 text-center text-sm text-zinc-600">
                  {games.length === 0
                    ? 'Belum ada game tersimpan. Pilih salah satu jenis permainan atau template di bawah.'
                    : 'Belum ada game untuk genre ini. Pilih dari Katalog Genre atau ubah filter.'}
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredGames.map(g => {
                    const biome = BIOMES[g.theme] || BIOMES.hutan;
                    const gGenre = resolveGenre(g.config, g.genre);
                    const gMeta = GENRE_CATALOG.find(x => x.id === gGenre) || GENRE_CATALOG[0];
                    const worlds = g.config.campaign?.worlds.length || 0;
                    const isCamp = isCampaignGame(g);
                    const taskCount = !isCamp && gGenre === 'sort-match' && g.config.sortItems?.length
                      ? g.config.sortItems.length
                      : g.config.missions.length;
                    const taskLabel = !isCamp && gGenre === 'sort-match' ? 'kartu' : isCamp ? `soal · ${worlds} dunia` : 'misi';
                    return (
                      <article key={g.id} className="gs-card overflow-hidden flex flex-col">
                        <div
                          className="relative h-32 p-4 flex flex-col justify-between text-white overflow-hidden"
                          style={{ background: isCamp ? 'linear-gradient(135deg, #2e49d9, #1b216a)' : `linear-gradient(135deg, ${gGenre === 'platform' ? biome.accent : gMeta.accent}, #0f172a)` }}
                        >
                          <span className="pointer-events-none absolute -right-3 -bottom-4 rotate-[-5deg] drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]">
                            <GenreArt genre={isCamp ? 'petualangan' : g.config.nusantara ? 'kart-racing' : gGenre} className="w-32 h-24 opacity-95" />
                          </span>
                          <span className="relative text-[11px] font-semibold opacity-95 max-w-[68%] break-words">
                            {g.config.nusantara ? `${JUDUL_EKSPEDISI} 3D` : isCamp ? `Petualangan Dunia · ${worlds} dunia` : `${gMeta.name} · ${biome.label}`}
                          </span>
                          <h3 className="relative text-base font-extrabold leading-tight line-clamp-2 max-w-[68%] break-words">{g.title}</h3>
                        </div>
                        <div className="p-4 flex-1 flex flex-col gap-3">
                          <p className="text-xs font-medium text-zinc-600 tabular-nums">
                            {g.subject}{g.className ? ` · ${g.className}` : ''} · {taskCount} {taskLabel} · {g.durationMin} menit
                          </p>
                          <p className="text-sm text-zinc-700 line-clamp-2 flex-1">{g.instructions}</p>
                          <div className="flex items-center gap-2 pt-2 border-t border-[#e5e0da]/80">
                            <button
                              type="button"
                              onClick={() => (g.config.nusantara ? bukaGreenway(g.title, g.config.missions, g.config.aturan) : openSessionSetup(g))}
                              className="gs-btn-primary flex-1 py-2 text-sm inline-flex items-center justify-center gap-1.5"
                            >
                              <Play className="w-4 h-4" />
                              <span>Mainkan</span>
                            </button>
                            {canNusantara && !g.config.nusantara && !isCamp && (gGenre === 'kart-racing' || gGenre === 'quiz-racing') && soalGreenway(g.config.missions).length > 0 && (
                              <button
                                type="button"
                                onClick={() => bukaGreenway(g.title, g.config.missions, g.config.aturan)}
                                className="gs-btn-secondary p-2"
                                aria-label={`Main ${g.title} di Ekspedisi Nusantara`}
                                title="Main versi 3D (Ekspedisi Nusantara) dengan soal game ini"
                              >
                                <Car className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGame(g);
                                setEditorKind(isCamp ? 'campaign' : 'game');
                                setEditorMode('manual');
                                setTab('editor');
                              }}
                              className="gs-btn-secondary p-2"
                              aria-label={`Ubah ${g.title}`}
                              title="Ubah permainan"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {(g.config.nusantara || (isCamp ? campaignGenres(g).every(bisaMandiri) : bisaMandiri(gGenre))) && (
                              <button
                                type="button"
                                onClick={() => setShareGame(g)}
                                className="gs-btn-secondary flex-1 basis-36 px-2 py-2 text-xs inline-flex items-center justify-center gap-1.5"
                                aria-label={`Bagikan ke murid: ${g.title}`}
                                title="Bagikan tautan ke murid"
                              >
                                <Link2 className="w-4 h-4 shrink-0" />
                                <span>Bagikan ke murid</span>
                              </button>
                            )}
                            {dataMode === 'api' && (quota?.limits.links || 0) > 0 && (
                              <button
                                type="button"
                                onClick={() => setLinkGame(g)}
                                className="gs-btn-secondary flex-1 basis-36 px-2 py-2 text-xs inline-flex items-center justify-center gap-1.5"
                                aria-label={`Tugas dinilai server: ${g.title}`}
                                title="Tautan tugas bertoken, nilai masuk ke laporan"
                              >
                                <BookOpenCheck className="w-4 h-4 shrink-0" />
                                <span>Tugas dinilai server</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>


            {appMode === 'api' ? (
              <section className="gs-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" aria-labelledby="gs-tpl-pustaka">
                <div className="min-w-0">
                  <h2 id="gs-tpl-pustaka" className="text-lg font-extrabold">Template Siap Pakai</h2>
                  <p className="text-sm text-zinc-600">Semua contoh template game ada di Pustaka, bersama template LKPD dan karya guru lain.</p>
                </div>
                <a href="/akun/#pustaka" target="_top" className="gs-btn-primary px-4 py-2.5 text-sm text-center shrink-0">Buka Pustaka Template</a>
              </section>
            ) : (
            <section id="gs-katalog" className="space-y-4 scroll-mt-4">
              <div>
                <h2 className="text-lg font-extrabold">Katalog Template Siap Pakai</h2>
                <p className="text-sm text-zinc-600">Pilih template lintas genre dan latar tematik lalu sesuaikan soal dengan mata pelajaran Anda.</p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {templateList.map(t => {
                  const gMeta = GENRE_CATALOG.find(x => x.id === t.genre) || GENRE_CATALOG[0];
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleUseTemplate(t.id)}
                      className="gs-card p-4 text-left hover:border-[#0369a1] transition-colors flex flex-col gap-2"
                    >
                      <GenreArt genre={t.genre} className="w-12 h-9" />
                      <span className="text-[11px] font-medium text-zinc-500">{gMeta.name}</span>
                      <span className="font-bold text-sm text-[#080b14]">{t.name}</span>
                      <span className="text-xs text-zinc-600 line-clamp-3 flex-1">{t.description}</span>
                      <span className="text-[11px] font-semibold text-[#0369a1]">
                        {minTierLabel(t.genre)} · Pakai template
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
            )}
          </div>
        ) : (
          <Suspense fallback={<PanelSkeleton />}>
            {tab === 'editor' && editorKind === 'campaign' && (
              <AdventureBuilder
                key={editingGame?.id || 'baru'}
                initialGame={editingGame}
                allowedGenres={allowedGenres.filter(x => x !== 'mystery-island-3d')}
                onSave={handleSaveGame}
                onIsi={isi => catatDraf(kunciEditor, isi, null)}
                onCancel={() => {
                  if (!bolehTinggalkan()) return;
                  setEditingGame(null);
                  setEditorKind('game');
                  setTab('library');
                }}
              />
            )}
            {tab === 'editor' && editorKind !== 'campaign' && (
              <EditorView
                key={kunciEditor}
                mode={editorMode}
                initialGame={editingGame}
                onSave={handleSaveGame}
                onPreview={rec => {
                  if (rec.config.nusantara) bukaGreenway(rec.title, rec.config.missions, rec.config.aturan);
                  else if (dataMode === 'api') {
                    setPlaySession({
                      game: { ...rec, config: { ...rec.config, difficulty: difficultyPref } },
                      mode: 'solo',
                      playerName: 'Pratinjau Editor',
                      avatarId: avatarPref,
                      difficulty: difficultyPref,
                    });
                  } else {
                    openSessionSetup(rec);
                  }
                }}
                onDelete={editingGame ? handleDeleteGame : undefined}
                draf={drafRef.current?.kunci === kunciEditor ? drafRef.current.rec : null}
                onDraf={rec => catatDraf(kunciEditor, JSON.stringify(rec), rec)}
                onCancel={() => {
                  if (!bolehTinggalkan()) return;
                  setEditingGame(null);
                  setTab('library');
                }}
                allowedGenres={allowedGenres}
              />
            )}
            {tab === 'rooms' && !canRooms && (
              <section className="gs-sand p-5 space-y-2">
                <h2 className="text-lg font-extrabold">Ruang Kelas belum terbuka di paket Anda</h2>
                <p className="text-sm text-zinc-700">Ruang Kelas dipakai guru untuk mengatur sesi bersama satu kelas dan membuka kode ruang. Fitur ini tersedia di paket PRO dan paket khusus game kelas.</p>
                <a href="/akun/" className="gs-btn-primary inline-flex px-4 py-2 text-sm">Lihat paket di Akun</a>
              </section>
            )}
            {tab === 'rooms' && canRooms && (
              <RoomView
                mode={dataMode}
                games={games}
                rooms={rooms}
                activePlayersCount={activePlayersCount}
                classQuota={quota?.classQuota}
                teacherAuthed={teacherAuthed}
                onCreateRoom={handleCreateRoom}
                onSetStatus={handleSetRoomStatus}
                onKick={handleKick}
                onOpenJoinDemo={code => {
                  setJoinCode(code);
                  setTab('join');
                }}
              />
            )}
            {tab === 'plans' && tier !== 'free' && (
              <PlansView
                mode={dataMode}
                tier={tier}
                quota={quota}
                gamesCount={games.length}
                usage={store.usage}
                activeRooms={activeRoomsCount}
              />
            )}
            {tab === 'join' && (
              <JoinView
                mode={joinMode}
                initialCode={joinCode}
                onJoined={handleJoinedRoom}
                onBack={() => setTab('library')}
              />
            )}
          </Suspense>
        )}
      </main>

      <AppFooter />

      {linkGame && (
        <Suspense fallback={null}>
          <LinkPanel game={linkGame} boleh3d={canNusantara} onClose={() => setLinkGame(null)} />
        </Suspense>
      )}

      {shareGame && (
        <Suspense fallback={null}>
          <SharePanel game={shareGame} onClose={() => setShareGame(null)} />
        </Suspense>
      )}

      {pendingGame && (
        <SessionSetupModal
          game={pendingGame}
          difficulty={difficultyPref}
          avatarId={avatarPref}
          busy={startingSession}
          onDifficultyChange={handleSelectDifficulty}
          onAvatarChange={setAvatarPref}
          onStart={() => handlePlaySolo(pendingGame, difficultyPref)}
          onCancel={() => {
            if (!startingSession) setPendingGame(null);
          }}
        />
      )}
    </div>
  );
}
