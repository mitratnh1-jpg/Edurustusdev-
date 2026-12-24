import { bolehMainUlang, pembahasanTampil } from '../aturanGuru';
import { BantuSoal } from './BantuSoal';
import { RingkasanPemain } from './RingkasanPemain';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHideAssistant } from '../hideAssistant';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  BookOpen,
  Compass,
  Lightbulb,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { sound } from '../audio';
import { flickDir, useControlPrefs } from '../controls';
import { ControlModeSwitch } from './ControlModeSwitch';
import { buildIslandZones } from '../contentAdapter';
import { getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { AVATAR_OPTIONS } from '../templates';
import { getAvatarProfile } from '../avatarProfile';
import { maxScoreOfGame } from '../storage';
import {
  buildIslandTerrain,
  type CheckpointRig,
  createCheckpointBeacon,
  createCloud,
  createExplorerModel,
  createLighthouse,
  createPierAndBoat,
  createCrate,
  geometriBatu,
  petaTinggiBatu,
  createSkyDome,
  createKunangKunang,
  createTreasureChest,
  createWaterDepthTexture,
  createZoneGate,
  type GateRig,
  resetPalmGeometryCache,
} from '../engine3d/islandAssets';
import {
  CERMIN,
  GUA,
  KAWASAN,
  PECAHAN_PETA,
  PELAT,
  PRASASTI,
  ARCA,
  TUAS,
  WARGA,
  WATER_LEVEL,
  babPadaZ,
  buildIslandLayout,
  type IslandCheckpoint,
} from '../engine3d/islandWorld';
import { buatAdegan, type AdeganPulau, type Aksi, type Peristiwa } from '../engine3d/adeganPulau';
import {
  ARTEFAK,
  HARTA_RAHASIA,
  JUDUL_TEKA,
  LENCANA,
  SATWA,
  URUTAN_ARAH,
  acakPilihan,
  arcaTepat,
  babTerbuka,
  bacaKoleksi,
  catatKeliru,
  dialogWarga,
  isiPrasasti,
  jejakCahaya,
  keadaanAwal,
  kemajuanTeka,
  pulihkanTeka,
  putarArca,
  putarCermin,
  simpanKoleksi,
  tarikTuas,
  tuntaskanTeka,
  ulasanUntukBab,
  type KeadaanPetualangan,
  type KoleksiPulau,
} from '../engine3d/petualanganPulau';
import { JurnalPulau } from './JurnalPulau';
import {
  LANGKAH_FISIKA,
  buatDunia,
  buatPenjelajah,
  jarakKamera,
  keluarkanKamera,
  langkahPenjelajah,
  mintaLompat,
} from '../engine3d/fisikaPulau';
import { buatAnimator } from '../engine3d/animasiPenjelajah';
import { SENSITIVITAS, bacaPengaturanKamera, simpanPengaturanKamera, type PengaturanKamera } from '../engine3d/pengaturanKamera';
import { awardXpOnce, computeLevelInfo, getMasteryState, recordQuestionAttempt, XP_RULES } from '../masteryEngine';
import { useMasteryState } from './MasteryBadges';
import { bacaRemedial } from '../remedial';
import { RecoveryChallengePanel } from './RecoveryChallengePanel';
import type { AnswerFeedback, AvatarId, DifficultyLevel, EngineSnapshot, GameRecord, Mission } from '../types';

interface MysteryIsland3DProps {
  game: GameRecord;
  playerName: string;
  avatarId: AvatarId;
  mode: 'solo' | 'class';
  roomCode?: string;
  difficulty?: DifficultyLevel;
  muted: boolean;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
  onToggleMute: () => void;
  onAvatarChange?: (avatar: AvatarId) => void;
  onSubmitAnswer?: (missionId: string, answerIndex: number, ulang?: boolean) => Promise<AnswerFeedback>;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete: (snap: EngineSnapshot, maxScore: number) => void;
  onExit: () => void;
  holdPause?: boolean;
}

const _camDesired = new THREE.Vector3();
const _fokus = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2') || cv.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface Dialog { judul: string; sub: string; isi: string[]; halaman: number; }
interface Ulasan { mission: Mission; urut: number[]; pilih: number | null; benar: boolean; }
interface Tujuan { teks: string; x: number; z: number; }

function keadaanMasuk(idGame: string, zones: ReturnType<typeof buildIslandZones>, selesai: Record<string, boolean>, koleksi: KoleksiPulau): KeadaanPetualangan {
  const k = keadaanAwal(idGame);
  if (Object.keys(selesai).length === 0) return k;
  pulihkanTeka(zones, selesai, koleksi.sesi?.game === idGame ? koleksi.sesi.teka : []).forEach((sudah, i) => { if (sudah) tuntaskanTeka(k, i); });
  const buka = babTerbuka(zones, selesai, k.teka);
  k.masuk = k.masuk.map((_, i) => i < buka - 1);
  return k;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function MysteryIsland3D({
  game,
  playerName,
  avatarId,
  mode,
  roomCode,
  difficulty = 'medium',
  muted,
  initialProgress,
  onToggleMute,
  onAvatarChange,
  onSubmitAnswer,
  onProgress,
  onComplete,
  onExit,
  holdPause = false,
}: MysteryIsland3DProps) {
  useHideAssistant();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const zones = useMemo(() => buildIslandZones(game.config.missions), [game.config.missions]);
  const layout = useMemo(() => buildIslandLayout(zones), [zones]);
  const maxScore = useMemo(() => maxScoreOfGame(game.config), [game.config]);
  const allowRestart = !onSubmitAnswer;
  const diffProfile = getDifficultyProfile(difficulty).island3d;
  const diffOption = getDifficultyOption(difficulty);

  const [quality, setQuality] = useState<'ringan' | 'seimbang'>(game.config.islandQuality || 'seimbang');
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const id of initialProgress?.answeredIds || []) map[id] = true;
    return map;
  });
  const [score, setScore] = useState(initialProgress?.score || 0);
  const [correctCount, setCorrectCount] = useState(initialProgress?.correctCount || 0);
  const [wrongCount, setWrongCount] = useState(initialProgress?.wrongCount || 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ctrl] = useControlPrefs();
  const flick = ctrl.mode === 'flick';
  const [floatJoy, setFloatJoy] = useState<{ x: number; y: number } | null>(null);
  const orbitStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  useEffect(() => {
    setPaused(holdPause);
  }, [holdPause]);
  const [finished, setFinished] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [babKini, setBabKini] = useState(0);
  const [koleksi, setKoleksi] = useState<KoleksiPulau>(bacaKoleksi);
  const koleksiRef = useRef(koleksi);
  const [versi, setVersi] = useState(0);
  const petRef = useRef<KeadaanPetualangan | null>(null);
  if (!petRef.current) petRef.current = keadaanMasuk(game.id, zones, solvedMap, koleksi);
  const pet = petRef.current;
  const adeganRef = useRef<AdeganPulau | null>(null);
  const pindahRef = useRef<(bab: number) => void>(() => undefined);
  const pemainRef = useRef({ x: 0, z: 0, arah: Math.PI });
  const peristiwaRef = useRef<(p: Peristiwa) => void>(() => undefined);
  const bacaPrasastiRef = useRef([false, false]);
  const kunciUlasRef = useRef<Record<string, number>>({});
  const [aksi, setAksi] = useState<Aksi | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [jurnal, setJurnal] = useState(false);
  const [ulasan, setUlasan] = useState<Ulasan | null>(null);
  const [intro, setIntro] = useState<number | null>(null);
  const jarumRef = useRef<HTMLSpanElement | null>(null);
  const panahRef = useRef<HTMLSpanElement | null>(null);
  const tujuanTeksRef = useRef<HTMLSpanElement | null>(null);
  const jarakRef = useRef<HTMLSpanElement | null>(null);
  const [nearbyCp, setNearbyCp] = useState<IslandCheckpoint | null>(null);
  const [nearChest, setNearChest] = useState(false);
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [perkuat, setPerkuat] = useState<Mission | null>(null);
  const mastery = useMasteryState();
  const tingkat = computeLevelInfo(mastery.knowledgeXp + mastery.skillXp);
  const [submitErr, setSubmitErr] = useState('');
  const [retryCounts, setRetryCounts] = useState<Record<string, number>>({});
  const [bannerMsg, setBannerMsg] = useState('');
  const [webglError, setWebglError] = useState('');
  const [restartKey, setRestartKey] = useState(0);

  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyInputRef = useRef({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyCenterRef = useRef({ x: 0, y: 0 });
  const orbitPointerId = useRef<number | null>(null);
  const orbitLastX = useRef(0);
  const yawTargetRef = useRef(0);
  const jumpQueuedRef = useRef(false);
  const [kamera, setKamera] = useState<PengaturanKamera>(bacaPengaturanKamera);
  const kameraRef = useRef(kamera);
  kameraRef.current = kamera;
  const ubahKamera = (p: Partial<PengaturanKamera>) => {
    const baru = { ...kamera, ...p };
    setKamera(baru);
    simpanPengaturanKamera(baru);
  };

  const keysRef = useRef<Record<string, boolean>>({});
  const solvedRef = useRef(solvedMap);
  const pausedRef = useRef(paused);
  const finishedRef = useRef(finished);
  const modalOpenRef = useRef(false);
  const qualityRef = useRef(quality);
  const avatarRef = useRef(avatarId);
  const diffProfileRef = useRef(diffProfile);
  const completedSentRef = useRef(false);
  const reactionRef = useRef<{ kind: 'celebrate' | 'hurt'; until: number }>({ kind: 'celebrate', until: 0 });
  const elapsedRef = useRef(0);
  const scoreRef = useRef(score);
  const correctRef = useRef(correctCount);
  const wrongRef = useRef(wrongCount);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  const bannerTimerRef = useRef(0);

  solvedRef.current = solvedMap;
  pausedRef.current = paused;
  finishedRef.current = finished;
  const tertutup = Boolean(activeMission || perkuat || dialog || jurnal || ulasan);
  modalOpenRef.current = tertutup;
  qualityRef.current = quality;
  avatarRef.current = avatarId;
  diffProfileRef.current = diffProfile;
  scoreRef.current = score;
  correctRef.current = correctCount;
  wrongRef.current = wrongCount;
  onProgressRef.current = onProgress;
  onCompleteRef.current = onComplete;

  const missionsTotal = game.config.missions.length;
  const missionsDone = Object.keys(solvedMap).length;

  const unlockedZones = useMemo(() => babTerbuka(zones, solvedMap, pet.teka), [zones, solvedMap, pet, versi]);
  const unlockedZonesRef = useRef(unlockedZones);
  unlockedZonesRef.current = unlockedZones;

  function showBanner(msg: string) {
    setBannerMsg(msg);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBannerMsg(''), 1800 + msg.length * 32);
  }

  function catat(xp: number, pesan: string, ubah?: (k: KoleksiPulau) => void, hadiah?: { id: string; xp: number }) {
    const dapat = hadiah ? awardXpOnce(`s:pulau-${hadiah.id}:${game.id}`, 'skill', hadiah.xp) : null;
    const k = petRef.current as KeadaanPetualangan;
    const lama = koleksiRef.current;
    const baru: KoleksiPulau = { ...lama, xp: lama.xp + xp, lencana: [...lama.lencana], satwa: [...lama.satwa], rahasia: [...lama.rahasia], artefak: [...lama.artefak], sesi: { game: game.id, teka: [...k.teka] } };
    k.xp += xp;
    ubah?.(baru);
    const punya: Record<string, boolean> = {
      peta: k.teka[0], mekanik: k.teka.every(Boolean), satwa: baru.satwa.every(Boolean), rahasia: baru.rahasia.every(Boolean), ulas: k.ulasan.some(u => u.tuntas), tuntas: completedSentRef.current,
    };
    const lencanaBaru = LENCANA.filter(l => punya[l.id] && !baru.lencana.includes(l.id));
    baru.lencana.push(...lencanaBaru.map(l => l.id));
    koleksiRef.current = baru;
    setKoleksi(baru);
    simpanKoleksi(baru);
    setVersi(v => v + 1);
    const teks = [
      pesan,
      dapat && dapat.totalDelta > 0 ? `+${dapat.totalDelta} XP` : '',
      dapat?.leveledUp ? `Naik ke level ${dapat.newLevel}` : '',
      lencanaBaru.length ? `Lencana ${lencanaBaru.map(l => l.nama).join(', ')}` : '',
    ].filter(Boolean).join(' · ');
    if (teks) showBanner(teks);
  }

  function bukaDialog(judul: string, sub: string, isi: string[]) {
    setDialog({ judul, sub, isi, halaman: 0 });
  }

  function lanjutDialog() {
    setDialog(d => (d && d.halaman < d.isi.length - 1 ? { ...d, halaman: d.halaman + 1 } : null));
  }

  function selesaikanTeka(bab: number) {
    const k = petRef.current as KeadaanPetualangan;
    if (k.teka[bab]) return;
    tuntaskanTeka(k, bab);
    sound.unlock();
    reactionRef.current = { kind: 'celebrate', until: performance.now() + 1650 };
    const sisa = zones[bab].missions.filter(m => !solvedRef.current[m.id]).length;
    const berikut = KAWASAN[bab + 1];
    catat(60, `${JUDUL_TEKA[bab]}: berhasil`, b => { b.artefak[bab] = true; }, { id: `teka-${bab}`, xp: XP_RULES.tantanganBonus });
    bukaDialog(ARTEFAK[bab].nama, 'Artefak ditemukan', [
      ARTEFAK[bab].cerita,
      sisa > 0
        ? `Masih ada ${sisa} pos misi di kawasan ini. Selesaikan untuk melanjutkan.`
        : berikut
          ? `Gerbang menuju ${berikut.tempat} terbuka.`
          : 'Mercusuar menyala. Buka peti harta di depannya.',
    ]);
  }

  peristiwaRef.current = p => {
    const k = petRef.current as KeadaanPetualangan;
    if (p.jenis === 'pecahan') {
      if (k.pecahan[p.indeks]) return;
      k.pecahan = k.pecahan.map((v, i) => v || i === p.indeks);
      sound.collect();
      if (k.pecahan.every(Boolean)) selesaikanTeka(0);
      else catat(10, `Pecahan peta ${k.pecahan.filter(Boolean).length} dari 3`);
    } else if (p.jenis === 'pelat') {
      if (p.indeks < 0) {
        showBanner('Batu pijak naik lagi. Petinya bergeser.');
      } else if (k.pelat.every(Boolean)) selesaikanTeka(1);
      else {
        sound.checkpoint();
        showBanner(`Batu pijak tertekan: ${k.pelat.filter(Boolean).length} dari 2`);
      }
      setVersi(v => v + 1);
    } else {
      sound.mendarat('pasir', 9);
      showBanner('Sungainya dalam. Kamu kembali ke tepian.');
    }
  };

  function jalankanAksi(a: Aksi) {
    const k = petRef.current as KeadaanPetualangan;
    const { jenis, indeks: i } = a;
    if (jenis === 'bicara') {
      sound.pick();
      bukaDialog(WARGA[i].nama, `Warga ${KAWASAN[i].tempat}`, dialogWarga(k, i));
      if (!k.bicara[i]) {
        k.bicara[i] = true;
        catat(10, '');
      }
    } else if (jenis === 'prasasti') {
      sound.pick();
      bacaPrasastiRef.current[i] = true;
      const [sub, ...isi] = isiPrasasti(k, i);
      bukaDialog('Prasasti Batu', sub.replace(':', ''), isi);
    } else if (jenis === 'tuas') {
      const hasil = tarikTuas(k, i);
      if (hasil === 'terbuka') selesaikanTeka(2);
      else if (hasil === 'salah') {
        sound.oops();
        showBanner('Urutannya belum tepat. Semua tuas kembali ke awal.');
      } else if (hasil === 'maju') {
        sound.checkpoint();
        showBanner(`Tuas terkunci: ${k.tarikan.length} dari 3`);
      }
      setVersi(v => v + 1);
    } else if (jenis === 'arca') {
      sound.flip();
      if (putarArca(k, i)) selesaikanTeka(3);
      else showBanner(`Arca menghadap ${URUTAN_ARAH[k.arca[i]]}`);
      setVersi(v => v + 1);
    } else if (jenis === 'cermin') {
      sound.flip();
      if (putarCermin(k, i, layout.lighthousePos)) selesaikanTeka(4);
      else showBanner(`Cahaya mengenai ${kemajuanTeka(k, 4).replace(' tersinari', '')}`);
      setVersi(v => v + 1);
    } else if (jenis === 'rahasia') {
      k.rahasia = k.rahasia.map((v, n) => v || n === i);
      sound.star();
      catat(40, 'Tempat rahasia ditemukan', b => { b.rahasia[i] = true; }, { id: `rahasia-${i}`, xp: XP_RULES.rahasiaEdukatif });
      bukaDialog(HARTA_RAHASIA[i].nama, 'Tempat rahasia', [HARTA_RAHASIA[i].cerita]);
    } else if (jenis === 'amati') {
      k.satwa = k.satwa.map((v, n) => v || n === i);
      sound.collect();
      catat(20, `${SATWA[i].nama} tercatat di jurnal`, b => { b.satwa[i] = true; }, { id: `satwa-${i}`, xp: XP_RULES.rahasiaEdukatif });
      bukaDialog(SATWA[i].nama, 'Satwa Nusantara', [SATWA[i].cerita]);
    } else if (jenis === 'peti') {
      adeganRef.current?.kembalikanPeti();
      sound.pick();
      showBanner('Peti kembali ke tempat semula.');
    } else {
      const id = ulasanUntukBab(k, i);
      const mission = game.config.missions.find(m => m.id === id);
      if (!mission) return;
      sound.pick();
      setUlasan({ mission, urut: acakPilihan(mission.options.length, k.benih + i * 97 + mission.id.length), pilih: null, benar: false });
    }
  }

  function jawabUlasan(idx: number) {
    if (!ulasan || ulasan.benar) return;
    const kunci = kunciUlasRef.current[ulasan.mission.id] ?? ulasan.mission.correctIndex;
    const benar = idx === kunci;
    setUlasan({ ...ulasan, pilih: idx, benar });
    if (!benar) {
      sound.wrong();
      return;
    }
    const k = petRef.current as KeadaanPetualangan;
    k.ulasan = k.ulasan.map(u => (u.id === ulasan.mission.id ? { ...u, tuntas: true } : u));
    sound.correct();
    catat(30, 'Materi berhasil dikuasai lagi');
  }

  function cariTujuan(px: number, pz: number): Tujuan | null {
    const k = petRef.current as KeadaanPetualangan;
    const bab = unlockedZonesRef.current - 1;
    const calon: Tujuan[] = layout.checkpoints
      .filter(c => c.zoneIndex <= bab && !solvedRef.current[c.mission.id])
      .map(c => ({ teks: 'Pos misi', x: c.x, z: c.z }));
    if (!k.teka[bab]) {
      if (bab === 0) PECAHAN_PETA.forEach((p, i) => { if (!k.pecahan[i]) calon.push({ teks: 'Pecahan peta', x: p.x, z: p.z }); });
      if (bab === 1) PELAT.forEach((p, i) => { if (!k.pelat[i]) calon.push({ teks: 'Dorong peti ke batu pijak', x: p.x, z: p.z }); });
      if (bab === 2) calon.push(bacaPrasastiRef.current[0] ? { teks: 'Tarik tiga tuas', x: TUAS[1].x, z: TUAS[1].z } : { teks: 'Baca prasasti', x: PRASASTI[0].x, z: PRASASTI[0].z });
      if (bab === 3) {
        if (!bacaPrasastiRef.current[1]) calon.push({ teks: 'Baca prasasti', x: PRASASTI[1].x, z: PRASASTI[1].z });
        else ARCA.forEach((p, i) => { if (!arcaTepat(k, i)) calon.push({ teks: 'Putar arca', x: p.x, z: p.z }); });
      }
      if (bab === 4) {
        const c = CERMIN[Math.max(0, Math.min(CERMIN.length - 1, jejakCahaya(k.cermin, layout.lighthousePos).titik.length - 3))];
        calon.push({ teks: 'Belokkan cahaya', x: c.x, z: c.z });
      }
    }
    if (!calon.length) return finishedRef.current ? null : { teks: 'Peti harta', ...layout.chestPos };
    return calon.reduce((a, b) => (Math.hypot(b.x - px, b.z - pz) < Math.hypot(a.x - px, a.z - pz) ? b : a));
  }
  const tujuanRef = useRef(cariTujuan);
  tujuanRef.current = cariTujuan;

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    sound.musikPulau(paused || finished || muted ? null : babKini);
  }, [paused, finished, muted, babKini]);
  useEffect(() => () => sound.musikPulau(null), []);

  useEffect(() => {
    if (!tertutup && !paused && !finished) return;
    joyInputRef.current = { x: 0, y: 0 };
    joyPointerId.current = null;
    orbitPointerId.current = null;
    keysRef.current = {};
    setJoyKnob({ x: 0, y: 0 });
    setFloatJoy(null);
  }, [tertutup, paused, finished]);

  useEffect(() => {
    const k = petRef.current as KeadaanPetualangan;
    if (k.masuk[babKini]) return;
    k.masuk[babKini] = true;
    setIntro(babKini);
  }, [babKini, restartKey]);
  useEffect(() => {
    if (intro === null || tertutup || paused || bannerMsg) return;
    const id = window.setTimeout(() => setIntro(null), 5200);
    return () => window.clearTimeout(id);
  }, [intro, tertutup, paused, bannerMsg]);

  useEffect(() => {
    if (paused || finished || tertutup) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSec(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, finished, tertutup]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const kunci = e.key.toLowerCase();
      if (dialog) {
        if ([' ', 'Enter', 'Escape'].includes(e.key) || kunci === 'e') {
          e.preventDefault();
          if (!e.repeat) lanjutDialog();
        }
        return;
      }
      if (jurnal || ulasan) {
        if (e.key === 'Escape' || (jurnal && kunci === 'j')) {
          setJurnal(false);
          setUlasan(null);
        }
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (!activeMission) e.preventDefault();
      }
      if (e.key === 'Escape' || kunci === 'p') {
        if (!activeMission && !finished) setPaused(p => !p);
        return;
      }
      if (kunci === 'h' && !activeMission) {
        setDockOpen(v => !v);
        return;
      }
      if (activeMission || paused || finished) return;
      if (kunci === 'j') {
        setJurnal(true);
        return;
      }
      if (e.key === ' ' && !e.repeat) jumpQueuedRef.current = true;
      if ((kunci === 'e' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        if (nearbyCp && !solvedRef.current[nearbyCp.mission.id]) openCheckpoint(nearbyCp.mission);
        else if (nearChest) finishIsland();
        else if (aksi) jalankanAksi(aksi);
      }
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeMission, paused, finished, nearbyCp, nearChest, aksi, dialog, jurnal, ulasan]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareGl();

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Peramban ini belum mendukung tampilan 3D WebGL. Anda tetap bisa memainkan mode 2D.');
      return;
    }

    let skalaGambar = 1;
    let berat = false;
    const applyPixelRatio = () => {
      const cap = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, qualityRef.current === 'ringan' ? 1 : 1.75);
      renderer.setPixelRatio(Math.max(0.7, cap * skalaGambar));
    };
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !isSoftwareGl && qualityRef.current === 'seimbang';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    applyPixelRatio();
    renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#bfe8f8');
    const kabut = new THREE.FogExp2('#d3f0fb', 0.0175);
    scene.fog = kabut;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      54,
      Math.max(0.5, (mount.clientWidth || 800) / Math.max(1, mount.clientHeight || 500)),
      0.2,
      190,
    );

    const hemi = new THREE.HemisphereLight('#d6f1ff', '#f0cf9e', 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffe8bd', 2.0);
    sun.position.set(22, 34, 24);
    const langit = createSkyDome(sun.position);
    scene.add(langit, sun.target);
    sun.castShadow = renderer.shadowMap.enabled;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 96;
    sun.shadow.camera.left = -24;
    sun.shadow.camera.right = 24;
    sun.shadow.camera.top = 26;
    sun.shadow.camera.bottom = -24;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const rim = new THREE.DirectionalLight('#9bdcff', 0.5);
    rim.position.set(-18, 12, -26);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const terrain = buildIslandTerrain(maxAniso);
    scene.add(terrain.grup);

    const waterGeo = new THREE.PlaneGeometry(340, 340, 48, 48);
    waterGeo.rotateX(-Math.PI / 2);
    const waterDepthTex = createWaterDepthTexture(512, 340);
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: waterDepthTex,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.93,
      flatShading: false,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = WATER_LEVEL;
    water.receiveShadow = true;
    scene.add(water);

    const clouds: THREE.Group[] = [];
    const awan = new THREE.Group();
    scene.add(awan);
    for (let i = 0; i < 7; i++) {
      const cg = createCloud(i * 3 + 1);
      cg.position.set(-40 + i * 13, 15 + (i % 3) * 2.5, -30 + (i % 2) * 26);
      awan.add(cg);
      clouds.push(cg);
    }

    const { pier, boat } = createPierAndBoat();
    scene.add(pier, boat);

    const batuGeo = geometriBatu();
    const dunia = buatDunia(layout, petaTinggiBatu(batuGeo));
    const petiMesh = dunia.peti.map(p => {
      const m = createCrate(p.sisi);
      scene.add(m);
      return m;
    });
    const adegan = buatAdegan(scene, layout, dunia, batuGeo, () => petRef.current as KeadaanPetualangan);
    adeganRef.current = adegan;
    const kunang = createKunangKunang(70);
    scene.add(kunang.points);

    const lighthouse = createLighthouse(layout.lighthousePos.x, layout.lighthousePos.z);
    scene.add(lighthouse.group);

    const chest = createTreasureChest(layout.chestPos.x, layout.chestPos.z);
    scene.add(chest.group);

    const gateRigs: GateRig[] = layout.gates.map(def => {
      const rig = createZoneGate(def);
      rig.openProgress = def.zoneIndex + 1 < unlockedZonesRef.current ? 1 : 0;
      scene.add(rig.group);
      return rig;
    });

    const checkpointRigs: CheckpointRig[] = layout.checkpoints.map(cp => {
      const rig = createCheckpointBeacon(cp.mission.id, cp.zoneIndex, cp.x, cp.z, cp.accent);
      scene.add(rig.group);
      return rig;
    });

    const avMeta = AVATAR_OPTIONS.find(a => a.id === avatarRef.current) || AVATAR_OPTIONS[0];
    const avatarProfile = getAvatarProfile();
    const explorer = createExplorerModel(avMeta.coat, avMeta.scarf, avMeta.hat, {
      skinTone: avatarProfile.skinTone, ageGroup: avatarProfile.ageGroup, gender: avatarProfile.gender, karakter: avatarProfile.karakter,
    });
    const mulai = KAWASAN[Math.min(KAWASAN.length, unlockedZonesRef.current) - 1].mulai;
    const tubuh = buatPenjelajah(dunia, mulai.x, mulai.z);
    const kendali = { x: 0, z: 0, laju: 0, tenagaLompat: 7 };
    let px = tubuh.x;
    let py = tubuh.y;
    let pz = tubuh.z;
    let lamaX = px;
    let lamaY = py;
    let lamaZ = pz;
    let sisaWaktu = 0;
    const animasikan = buatAnimator(explorer, dunia, (bahan, laju) => sound.langkah(bahan, 0.5 + laju / 10));
    let facingYaw = Math.PI;
    explorer.group.position.set(px, py, pz);
    explorer.group.rotation.y = facingYaw;
    scene.add(explorer.group);

    let camYaw = 0;
    _fokus.set(px, py + 1.45, pz);
    let panjangLengan = Math.hypot(11.4, 5.45);
    let rentang = panjangLengan;
    let teduh = 0;
    let angkat = 0;
    let perluAngkat = 0;
    const warnaKabut = new THREE.Color('#d3f0fb');
    const warnaGua = new THREE.Color('#40545e');
    camera.position.set(px, py + 6.9, pz + 11.4);
    camera.lookAt(_fokus);
    pindahRef.current = bab => {
      const tuju = KAWASAN[bab].mulai;
      Object.assign(tubuh, buatPenjelajah(dunia, tuju.x, tuju.z));
      lamaX = tubuh.x;
      lamaY = tubuh.y;
      lamaZ = tubuh.z;
      facingYaw = Math.PI;
      camYaw = 0;
      yawTargetRef.current = 0;
      _fokus.set(tubuh.x, tubuh.y + 1.45, tubuh.z);
      explorer.group.position.y = tubuh.y;
    };
    if (import.meta.env.DEV) (window as unknown as { __pulau?: unknown }).__pulau = { dunia, tubuh, explorer, camera, renderer, scene, THREE, layout, pet: () => petRef.current, yaw: yawTargetRef };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let babLama = -1;
    let aksiLama = '';
    let jedaHud = 0;
    let rataBingkai = 16;
    let jumlahBingkai = 0;
    let lastNearId = '';
    let lastNearChest = false;
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = waterGeo.attributes.position.getY(i);
    }

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = Math.max(1, mount.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applyPixelRatio();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const jeda = clock.getDelta();
      const dt = Math.min(0.05, jeda);
      const elapsed = clock.elapsedTime;

      if (!isSoftwareGl && jeda < 0.2 && !document.hidden) {
        rataBingkai += (jeda * 1000 - rataBingkai) * 0.03;
        if (++jumlahBingkai > 150 && rataBingkai > 26 && (skalaGambar > 0.6 || !berat)) {
          if (skalaGambar < 0.9 && !berat) berat = true;
          else skalaGambar *= 0.85;
          jumlahBingkai = 0;
          applyPixelRatio();
          renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
        }
      }

      const wantShadow = !isSoftwareGl && !berat && qualityRef.current === 'seimbang';
      if (renderer.shadowMap.enabled !== wantShadow) {
        sun.castShadow = wantShadow;
        renderer.shadowMap.enabled = wantShadow;
        applyPixelRatio();
        renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
      }

      const curAv = AVATAR_OPTIONS.find(a => a.id === avatarRef.current) || AVATAR_OPTIONS[0];
      explorer.coatMat.color.set(curAv.coat);
      explorer.scarfMat.color.set(curAv.scarf);
      explorer.hatMat.color.set(curAv.hat);

      const canMove = !pausedRef.current && !finishedRef.current && !modalOpenRef.current;
      let moveInputX = joyInputRef.current.x;
      let moveInputZ = joyInputRef.current.y;
      if (keysRef.current['a'] || keysRef.current['arrowleft']) moveInputX -= 1;
      if (keysRef.current['d'] || keysRef.current['arrowright']) moveInputX += 1;
      if (keysRef.current['w'] || keysRef.current['arrowup']) moveInputZ -= 1;
      if (keysRef.current['s'] || keysRef.current['arrowdown']) moveInputZ += 1;

      const setelan = kameraRef.current;
      if (keysRef.current['q']) yawTargetRef.current += dt * 1.6;
      if (keysRef.current['r']) yawTargetRef.current -= dt * 1.6;
      const besarInput = Math.hypot(moveInputX, moveInputZ);
      if (canMove && setelan.ikut && besarInput > 0.25 && orbitPointerId.current === null) {
        yawTargetRef.current -= (moveInputX / Math.max(1, besarInput)) * 0.85 * dt;
      }
      camYaw = THREE.MathUtils.damp(camYaw, yawTargetRef.current, 6, dt);

      kendali.laju = 0;
      kendali.tenagaLompat = diffProfileRef.current.jumpVel;
      if (canMove && besarInput > 0.12) {
        const mag = Math.min(1, besarInput) * (keysRef.current['shift'] ? 0.4 : 1);
        _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
        _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
        _move.copy(_forward).multiplyScalar(-moveInputZ / besarInput).addScaledVector(_right, moveInputX / besarInput).normalize();
        kendali.x = _move.x;
        kendali.z = _move.z;
        kendali.laju = diffProfileRef.current.moveSpeed * mag;
        const targetYaw = Math.atan2(_move.x, _move.z);
        let diff = targetYaw - facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        facingYaw += diff * (1 - Math.exp(-12 * dt));
      }
      if (jumpQueuedRef.current && canMove) mintaLompat(tubuh);
      jumpQueuedRef.current = false;

      sisaWaktu += Math.min(0.1, jeda);
      while (sisaWaktu >= LANGKAH_FISIKA) {
        const faseLama = tubuh.fase;
        lamaX = tubuh.x;
        lamaY = tubuh.y;
        lamaZ = tubuh.z;
        langkahPenjelajah(dunia, tubuh, kendali, unlockedZonesRef.current);
        if (tubuh.fase === 'naik' && faseLama !== 'naik') sound.jump();
        if (tubuh.fase === 'mendarat' && faseLama !== 'mendarat') sound.mendarat(tubuh.permukaan, tubuh.hentakan);
        sisaWaktu -= LANGKAH_FISIKA;
      }
      const alfa = sisaWaktu / LANGKAH_FISIKA;
      px = lamaX + (tubuh.x - lamaX) * alfa;
      py = lamaY + (tubuh.y - lamaY) * alfa;
      pz = lamaZ + (tubuh.z - lamaZ) * alfa;
      const grounded = tubuh.pijak;
      const lajuNyata = Math.hypot(tubuh.vx, tubuh.vz);
      const movingSpeed = Math.min(1, lajuNyata / 7);
      dunia.peti.forEach((p, i) => petiMesh[i].position.set(p.x, p.y, p.z));
      for (const p of adegan.perbarui(dt, elapsed, tubuh, unlockedZonesRef.current, canMove)) peristiwaRef.current(p);
      pemainRef.current.x = px;
      pemainRef.current.z = pz;
      pemainRef.current.arah = facingYaw;

      const nowMs = performance.now();
      const cheering = finishedRef.current || (reactionRef.current.kind === 'celebrate' && reactionRef.current.until > nowMs);
      const hurting = reactionRef.current.kind === 'hurt' && reactionRef.current.until > nowMs;

      explorer.group.position.set(px, THREE.MathUtils.damp(explorer.group.position.y, py, grounded ? 28 : 400, dt), pz);
      explorer.group.rotation.y = facingYaw;
      animasikan({
        x: px, y: explorer.group.position.y, z: pz, yaw: facingYaw, laju: lajuNyata, fase: tubuh.fase, vy: tubuh.vy,
        pulih: tubuh.pulih, hentakan: tubuh.hentakan, dorong: tubuh.dorong, sorak: cheering && grounded, sakit: hurting && grounded,
      }, elapsed, dt);

      const blinkMod = elapsed % 4.3;
      const faceExpression = cheering ? 'gembira' : hurting ? 'sedih' : !grounded ? 'surprised' : movingSpeed > 0.2 ? 'focused' : 'happy';
      const blink = blinkMod > 4.14 && faceExpression !== 'gembira';
      const eyeTargetY = blink ? 0.1 : faceExpression === 'surprised' ? 1.15 : faceExpression === 'gembira' ? 0.7 : faceExpression === 'sedih' ? 0.82 : 1;
      const mouthTargetY = faceExpression === 'surprised' ? 1.65 : faceExpression === 'gembira' ? 1.35 : faceExpression === 'sedih' ? -0.8 : faceExpression === 'focused' ? 0.72 : 1;
      const mouthTargetX = faceExpression === 'gembira' ? 1.3 : faceExpression === 'sedih' ? 0.8 : faceExpression === 'surprised' ? 0.95 : 1;
      const mouthLift = faceExpression === 'sedih' ? 0.15 : 0.18;
      const browLift = faceExpression === 'surprised' ? 0.045 : faceExpression === 'gembira' ? 0.025 : faceExpression === 'sedih' ? 0.012 : faceExpression === 'focused' ? -0.012 : 0;
      const browTilt = faceExpression === 'sedih' ? 0.32 : faceExpression === 'focused' ? -0.18 : 0.08;
      const cheekTarget = faceExpression === 'gembira' ? 1.35 : faceExpression === 'sedih' ? 0.8 : 1;
      explorer.eyeGroup.scale.y = THREE.MathUtils.damp(explorer.eyeGroup.scale.y, eyeTargetY, blink ? 26 : 10, dt);
      explorer.mouth.scale.y = THREE.MathUtils.damp(explorer.mouth.scale.y, mouthTargetY, 9, dt);
      explorer.mouth.scale.x = THREE.MathUtils.damp(explorer.mouth.scale.x, mouthTargetX, 9, dt);
      explorer.mouth.position.y = THREE.MathUtils.damp(explorer.mouth.position.y, mouthLift, 10, dt);
      explorer.browL.position.y = THREE.MathUtils.damp(explorer.browL.position.y, 0.375 + browLift, 8, dt);
      explorer.browR.position.y = explorer.browL.position.y;
      explorer.browL.rotation.z = THREE.MathUtils.damp(explorer.browL.rotation.z, -browTilt, 8, dt);
      explorer.browR.rotation.z = -explorer.browL.rotation.z;
      const pipi = THREE.MathUtils.damp(explorer.cheekL.scale.x, cheekTarget, 6, dt);
      explorer.cheekL.scale.setScalar(pipi);
      explorer.cheekR.scale.setScalar(pipi);

      const windSpeed = 4.2 + movingSpeed * 8.5 + (grounded ? 0 : 4);
      explorer.scarfTailPivot.rotation.x = 0.22 + movingSpeed * 0.55 + Math.sin(elapsed * windSpeed) * (0.14 + movingSpeed * 0.18);
      explorer.scarfTailPivot.rotation.z = Math.cos(elapsed * windSpeed * 0.8) * (0.1 + movingSpeed * 0.12);
      explorer.scarfTipPivot.rotation.x = 0.2 + movingSpeed * 0.35 + Math.sin(elapsed * windSpeed - 1.1) * (0.2 + movingSpeed * 0.2);

      _fokus.x = THREE.MathUtils.damp(_fokus.x, px, 11, dt);
      _fokus.z = THREE.MathUtils.damp(_fokus.z, pz, 11, dt);
      _fokus.y = THREE.MathUtils.damp(_fokus.y, py + 1.45, 6, dt);
      const diGua = pz < GUA.zMax + 1 && pz > GUA.zMin - 0.4 && Math.abs(px) < GUA.dalam + 1;
      teduh = THREE.MathUtils.damp(teduh, diGua ? 1 : 0, 2.2, dt);
      const biasa = jarakKamera(dunia, _fokus.x, _fokus.y, _fokus.z, _fokus.x + Math.sin(camYaw) * 11.4, _fokus.y + 5.45, _fokus.z + Math.cos(camYaw) * 11.4);
      if (diGua || biasa > 6.2) perluAngkat = 0;
      else if (biasa < 4.6) {
        perluAngkat = 0;
        for (const a of [1, 1.6, 1.72]) {
          const datar = 11.4 - a * 6.4;
          if (jarakKamera(dunia, _fokus.x, _fokus.y, _fokus.z, _fokus.x + Math.sin(camYaw) * datar, _fokus.y + 5.45 + a * 3.95, _fokus.z + Math.cos(camYaw) * datar) < Math.max(5, biasa + 1.5)) continue;
          perluAngkat = a;
          break;
        }
      }
      angkat = THREE.MathUtils.damp(angkat, perluAngkat, perluAngkat > angkat ? 9 : 3.5, dt);
      const datarKamera = 11.4 - angkat * 6.4;
      const naikKamera = 5.45 - teduh * 3.1 + angkat * 3.95;
      panjangLengan = Math.hypot(datarKamera, naikKamera);
      kabut.color.lerpColors(warnaKabut, warnaGua, teduh * 0.55);
      hemi.intensity = 0.95 - teduh * 0.5;
      sun.intensity = 2.3 - teduh * 1.5;
      _camDesired.set(_fokus.x + Math.sin(camYaw) * datarKamera, _fokus.y + naikKamera, _fokus.z + Math.cos(camYaw) * datarKamera);
      const bebas = jarakKamera(dunia, _fokus.x, _fokus.y, _fokus.z, _camDesired.x, _camDesired.y, _camDesired.z);
      if (bebas < 3.6 && perluAngkat !== 1 && orbitPointerId.current === null) {
        for (const geser of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
          const arah = camYaw + geser;
          const lega = jarakKamera(dunia, _fokus.x, _fokus.y, _fokus.z, _fokus.x + Math.sin(arah) * 11.4, _camDesired.y, _fokus.z + Math.cos(arah) * 11.4);
          if (lega < 6) continue;
          yawTargetRef.current = camYaw + Math.sign(geser) * 0.35;
          break;
        }
      }
      rentang = Math.min(bebas + 0.2, THREE.MathUtils.damp(rentang, bebas, bebas < rentang ? 20 : 2.6, dt));
      camera.position.lerpVectors(_fokus, _camDesired, Math.max(0.02, rentang / panjangLengan));
      explorer.group.visible = rentang > 1.3;
      keluarkanKamera(dunia, camera.position);
      camera.lookAt(_fokus);

      const hemat = berat || qualityRef.current === 'ringan';
      kabut.density = hemat ? 0.023 : 0.0175;
      const pandang = hemat ? 46 : 58;
      adegan.aturPandang(camera.position.z, pandang, hemat ? 22 : 34);
      langit.position.set(camera.position.x, 0, camera.position.z);
      awan.position.z = pz;
      const petak = 1.5;
      sun.target.position.set(Math.round(px / petak) * petak, 0, Math.round((pz - 6) / petak) * petak);
      sun.position.set(sun.target.position.x + 22, 34, sun.target.position.z + 24);

      lighthouse.beamPivot.visible = adegan.mercusuarNyala > 0.02;
      lighthouse.beamPivot.scale.setScalar(Math.max(0.01, adegan.mercusuarNyala));
      lighthouse.beamPivot.rotation.y = elapsed * 0.72;
      boat.position.y = -0.12 + Math.sin(elapsed * 1.4) * 0.14;
      boat.rotation.z = Math.sin(elapsed * 1.1) * 0.045;
      clouds.forEach((c, idx) => {
        c.position.x += dt * (0.35 + (idx % 3) * 0.15);
        if (c.position.x > 46) c.position.x = -46;
      });

      kunang.update(dt, elapsed, px, py, pz);

      const wPos = waterGeo.attributes.position;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        wPos.setY(i, waterBaseY[i] + Math.sin(wx * 0.12 + elapsed * 1.3) * 0.08 + Math.cos(wz * 0.11 + elapsed * 1.1) * 0.08);
      }
      wPos.needsUpdate = true;

      for (let gi = 0; gi < gateRigs.length; gi++) {
        const gate = gateRigs[gi];
        const shouldOpen = gate.def.zoneIndex + 1 < unlockedZonesRef.current;
        const target = shouldOpen ? 1 : 0;
        gate.openProgress = THREE.MathUtils.damp(gate.openProgress, target, 3.2, dt);
        dunia.pintu[gi].buka = gate.openProgress;
        const slide = gate.openProgress * (gate.def.halfWidth + 0.3);
        const doorW = gate.def.halfWidth - 0.1;
        gate.leftDoor.position.x = -doorW / 2 - slide;
        gate.rightDoor.position.x = doorW / 2 + slide;
        gate.runeMat.color.set(shouldOpen ? '#10b981' : '#f59e0b');
        gate.runeMat.emissive.set(shouldOpen ? '#10b981' : '#f59e0b');
        gate.group.visible = Math.abs(gate.def.z - camera.position.z) < pandang;
      }

      let foundNear: IslandCheckpoint | null = null;
      let bestDist = diffProfileRef.current.interactDist;
      for (let i = 0; i < checkpointRigs.length; i++) {
        const rig = checkpointRigs[i];
        const cp = layout.checkpoints[i];
        rig.group.visible = Math.abs(cp.z - camera.position.z) < pandang;
        const isSolved = Boolean(solvedRef.current[rig.missionId]);
        rig.solved = isSolved;
        rig.gem.rotation.y = elapsed * (isSolved ? 0.6 : 1.6);
        rig.gem.position.y = 1.95 + Math.sin(elapsed * 2.4 + i) * 0.16;
        if (isSolved) {
          rig.gemMat.color.set('#10b981');
          rig.gemMat.emissive.set('#10b981');
          rig.gemMat.emissiveIntensity = 0.45;
          rig.ringMat.color.set('#10b981');
          rig.ringMat.opacity = 0.28;
          rig.glowMat.color.set('#10b981');
          rig.glowMat.opacity = 0.3;
        } else {
          rig.gemMat.color.set(cp.accent);
          rig.gemMat.emissive.set(cp.accent);
          rig.gemMat.emissiveIntensity = 0.8;
          rig.ringMat.opacity = 0.48 + Math.sin(elapsed * 3.1 + i) * 0.18;
          rig.glowMat.color.set(cp.accent);
          rig.glowMat.opacity = 0.5 + Math.sin(elapsed * 2.4 + i) * 0.15;
          const d = Math.hypot(px - cp.x, pz - cp.z);
          if (d < bestDist && cp.zoneIndex < unlockedZonesRef.current) {
            bestDist = d;
            foundNear = cp;
          }
        }
      }

      const chestReady = Object.keys(solvedRef.current).length >= game.config.missions.length && (petRef.current as KeadaanPetualangan).teka[4];
      const chestDist = Math.hypot(px - layout.chestPos.x, pz - layout.chestPos.z);
      chest.openProgress = THREE.MathUtils.damp(chest.openProgress, chestReady && finishedRef.current ? 1 : chestReady ? 0.28 : 0, 4, dt);
      chest.lidPivot.rotation.x = -chest.openProgress * 1.65;
      chest.glowLight.intensity = chestReady ? 3.5 + Math.sin(elapsed * 3.2) * 0.8 : 0;

      const babIni = babPadaZ(pz);
      if (babIni !== babLama) {
        babLama = babIni;
        setBabKini(babIni);
      }
      const aksiBaru = adegan.cariAksi(px, py, pz, unlockedZonesRef.current);
      if ((aksiBaru?.id || '') !== aksiLama) {
        aksiLama = aksiBaru?.id || '';
        setAksi(aksiBaru);
      }
      if (jarumRef.current) jarumRef.current.style.transform = `rotate(${THREE.MathUtils.radToDeg(camYaw).toFixed(1)}deg)`;
      jedaHud -= dt;
      if (jedaHud <= 0) {
        jedaHud = 0.12;
        const tuju = tujuanRef.current(px, pz);
        if (tujuanTeksRef.current) tujuanTeksRef.current.textContent = tuju ? tuju.teks : 'Ekspedisi selesai';
        if (jarakRef.current) jarakRef.current.textContent = tuju ? `${Math.max(1, Math.round(Math.hypot(tuju.x - px, tuju.z - pz)))} m` : '';
        if (panahRef.current && tuju) {
          const kanan = (tuju.x - px) * Math.cos(camYaw) - (tuju.z - pz) * Math.sin(camYaw);
          const depan = -(tuju.x - px) * Math.sin(camYaw) - (tuju.z - pz) * Math.cos(camYaw);
          panahRef.current.style.transform = `rotate(${THREE.MathUtils.radToDeg(Math.atan2(kanan, depan)).toFixed(0)}deg)`;
        }
      }
      const nId = foundNear ? foundNear.mission.id : '';
      if (nId !== lastNearId) {
        lastNearId = nId;
        setNearbyCp(foundNear);
      }
      const nChest = chestReady && chestDist < 3.6;
      if (nChest !== lastNearChest) {
        lastNearChest = nChest;
        setNearChest(nChest);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      adeganRef.current = null;
      pindahRef.current = () => undefined;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      const texs = new Set<THREE.Texture>();
      texs.add(terrain.texture);
      texs.add(waterDepthTex);
      scene.traverse(obj => {
        const withGeo = obj as { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
        if (withGeo.geometry) geos.add(withGeo.geometry);
        const list = Array.isArray(withGeo.material)
          ? withGeo.material
          : withGeo.material
            ? [withGeo.material]
            : [];
        for (const m of list) {
          mats.add(m);
          const withMap = m as { map?: THREE.Texture | null };
          if (withMap.map) texs.add(withMap.map);
        }
      });
      geos.forEach(g => g.dispose());
      texs.forEach(t => t.dispose());
      mats.forEach(m => m.dispose());
      resetPalmGeometryCache();
      envTarget.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [layout, zones, restartKey, game.config.missions.length]);

  function openCheckpoint(m: Mission) {
    if (!getMasteryState().practiceMode && bacaRemedial(game.id, m.id)) {
      setPerkuat(m);
      return;
    }
    setActiveMission(m);
    setPickedIndex(null);
    setShowHint(false);
    setFeedback(null);
    setSubmitErr('');
    sound.pick();
  }

  function makeSnap(status: EngineSnapshot['status'], nextScore = scoreRef.current, nextCorrect = correctRef.current, nextWrong = wrongRef.current, nextDone = Object.keys(solvedRef.current).length): EngineSnapshot {
    return {
      score: nextScore,
      stars: nextCorrect,
      starsTotal: missionsTotal,
      missionsDone: nextDone,
      missionsTotal,
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      elapsedSec: elapsedRef.current,
      nearbyMissionId: nearbyCp?.mission.id || null,
      status,
    };
  }

  function finishIsland() {
    if (completedSentRef.current) return;
    completedSentRef.current = true;
    setFinished(true);
    setActiveMission(null);
    sound.win();
    catat(120, 'Misi selesai', undefined, { id: 'tuntas', xp: XP_RULES.misiSelesai });
    onCompleteRef.current(makeSnap('finished'), maxScore);
  }

  function simpanUlasan(id: string, kunci: number) {
    kunciUlasRef.current[id] = kunci;
    const cp = layout.checkpoints.find(c => c.mission.id === id);
    if (cp) catatKeliru(pet, id, cp.z);
  }

  function bukaPos(id: string, nextScore: number, nextCorrect: number, nextWrong: number, poin: number) {
    const nextSolved = { ...solvedRef.current, [id]: true };
    const nextUnlocked = babTerbuka(zones, nextSolved, pet.teka);
    const terbuka = nextUnlocked > unlockedZones ? `Gerbang menuju ${KAWASAN[nextUnlocked - 1].tempat} terbuka!` : '';
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setSolvedMap(nextSolved);
    if (terbuka) {
      sound.unlock();
      showBanner(terbuka);
    }
    onProgressRef.current?.(makeSnap('mission', nextScore, nextCorrect, nextWrong, Object.keys(nextSolved).length));
    if (poin > 0) catat(poin, terbuka);
  }

  function mulaiPerkuat() {
    const m = activeMission;
    setActiveMission(null);
    setFeedback(null);
    setPickedIndex(null);
    setPerkuat(m);
  }

  function selesaiPerkuat(m: Mission, kunci: number) {
    setPerkuat(null);
    simpanUlasan(m.id, kunci);
    reactionRef.current = { kind: 'celebrate', until: performance.now() + 1650 };
    const poin = onSubmitAnswer ? 0 : Math.max(40, Math.round(m.points * diffProfile.retryMultiplier));
    bukaPos(m.id, scoreRef.current + poin, correctRef.current + (onSubmitAnswer ? 0 : 1), wrongRef.current, 15);
  }

  async function handleAnswer(idx: number) {
    if (!activeMission || submitting || feedback) return;
    setPickedIndex(idx);
    setSubmitErr('');
    setSubmitting(true);
    try {
      let fb: AnswerFeedback;
      if (onSubmitAnswer) {
        fb = await onSubmitAnswer(activeMission.id, idx);
      } else {
        const correctIdx = activeMission.correctIndex ?? 0;
        const ok = idx === correctIdx;
        const prevTries = retryCounts[activeMission.id] || 0;
        const awarded = ok
          ? prevTries === 0
            ? activeMission.points
            : Math.max(40, Math.round(activeMission.points * diffProfile.retryMultiplier))
          : 0;
        fb = {
          missionId: activeMission.id,
          correct: ok,
          correctIndex: correctIdx,
          explanation: activeMission.explanation || '',
          pointsEarned: awarded,
        };
      }
      setFeedback(fb);
      recordQuestionAttempt({
        gameId: game.id,
        questionId: activeMission.id,
        category: activeMission.category || activeMission.title,
        correct: fb.correct,
        remedial: fb.remedial || activeMission,
        pilihan: idx,
      });
      if (!fb.correct && fb.correctIndex >= 0) simpanUlasan(activeMission.id, fb.correctIndex);

      if (!fb.correct && (allowRestart || !getMasteryState().practiceMode)) {
        const nextWrong = wrongRef.current + 1;
        setRetryCounts(prev => ({ ...prev, [activeMission.id]: (prev[activeMission.id] || 0) + 1 }));
        setWrongCount(nextWrong);
        reactionRef.current = { kind: 'hurt', until: performance.now() + 900 };
        sound.wrong();
        if (typeof fb.serverScore === 'number') setScore(fb.serverScore);
        onProgressRef.current?.(makeSnap('mission', fb.serverScore ?? scoreRef.current, correctRef.current, nextWrong, Object.keys(solvedRef.current).length));
        return;
      }

      const nextScore = typeof fb.serverScore === 'number' ? fb.serverScore : scoreRef.current + fb.pointsEarned;
      const nextCorrect = fb.correct ? correctRef.current + 1 : correctRef.current;
      const nextWrong = fb.correct ? wrongRef.current : wrongRef.current + 1;
      setWrongCount(nextWrong);
      reactionRef.current = { kind: fb.correct ? 'celebrate' : 'hurt', until: performance.now() + (fb.correct ? 1650 : 900) };
      if (fb.correct) sound.correct();
      else sound.wrong();
      bukaPos(activeMission.id, nextScore, nextCorrect, nextWrong, fb.correct ? 15 : 0);
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : 'Gagal memeriksa jawaban.');
      setPickedIndex(null);
    } finally {
      setSubmitting(false);
    }
  }

  function retryMissionLocal() {
    setPickedIndex(null);
    setFeedback(null);
    setSubmitErr('');
  }

  function closeMissionModal() {
    setActiveMission(null);
    setFeedback(null);
    setPickedIndex(null);
    if (missionsTotal > 0 && Object.keys(solvedRef.current).length >= missionsTotal) {
      showBanner(pet.teka[4] ? 'Semua pos misi selesai! Buka peti harta di depan mercusuar.' : 'Semua pos misi selesai! Lanjutkan teka-teki pulau sampai mercusuar menyala.');
    }
  }

  function handleJoystickDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystick(e.clientX, e.clientY);
  }

  function updateJoystick(clientX: number, clientY: number) {
    const maxR = 38;
    const dx = clientX - joyCenterRef.current.x;
    const dy = clientY - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0.1 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0.1 ? Math.sin(ang) * clamped : 0;
    joyInputRef.current = { x: kx / maxR, y: ky / maxR };
    setJoyKnob({ x: kx, y: ky });
  }

  function handleJoystickMove(e: React.PointerEvent<HTMLDivElement>) {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoystick(e.clientX, e.clientY);
  }

  function handleJoystickUp(e: React.PointerEvent<HTMLDivElement>) {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    joyInputRef.current = { x: 0, y: 0 };
    setJoyKnob({ x: 0, y: 0 });
  }

  function handleOrbitDown(e: React.PointerEvent<HTMLDivElement>) {
    if (tertutup || paused || finished) return;
    if (flick) {
      const rect = e.currentTarget.getBoundingClientRect();
      if (e.clientX - rect.left < rect.width / 2 && joyPointerId.current === null) {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        joyPointerId.current = e.pointerId;
        joyCenterRef.current = { x: e.clientX, y: e.clientY };
        setFloatJoy({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        updateJoystick(e.clientX, e.clientY);
        return;
      }
      orbitStartRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    }
    orbitPointerId.current = e.pointerId;
    orbitLastX.current = e.clientX;
  }

  function handleOrbitMove(e: React.PointerEvent<HTMLDivElement>) {
    if (flick && joyPointerId.current === e.pointerId) {
      updateJoystick(e.clientX, e.clientY);
      return;
    }
    if (orbitPointerId.current !== e.pointerId) return;
    const dx = e.clientX - orbitLastX.current;
    orbitLastX.current = e.clientX;
    yawTargetRef.current -= dx * 0.008 * SENSITIVITAS[kamera.sensitivitas].nilai;
  }

  function handleOrbitUp(e: React.PointerEvent<HTMLDivElement>) {
    if (flick && joyPointerId.current === e.pointerId) {
      joyPointerId.current = null;
      joyInputRef.current = { x: 0, y: 0 };
      setJoyKnob({ x: 0, y: 0 });
      setFloatJoy(null);
      return;
    }
    if (orbitPointerId.current === e.pointerId) {
      orbitPointerId.current = null;
      const st = orbitStartRef.current;
      orbitStartRef.current = null;
      if (flick && st) {
        const dx = e.clientX - st.x;
        const dy = e.clientY - st.y;
        if (flickDir(dx, dy, performance.now() - st.t, 36) && dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.4) jumpQueuedRef.current = true;
      }
    }
  }

  function handleRestart() {
    completedSentRef.current = false;
    elapsedRef.current = 0;
    petRef.current = keadaanAwal(game.id);
    bacaPrasastiRef.current = [false, false];
    kunciUlasRef.current = {};
    unlockedZonesRef.current = 1;
    solvedRef.current = {};
    yawTargetRef.current = 0;
    setBabKini(0);
    setNearChest(false);
    setNearbyCp(null);
    setAksi(null);
    setDialog(null);
    setUlasan(null);
    setSolvedMap({});
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setElapsedSec(0);
    setFinished(false);
    setPaused(false);
    setActiveMission(null);
    setPerkuat(null);
    setRetryCounts({});
    setBannerMsg('');
    setRestartKey(k => k + 1);
  }

  const bahas = feedback?.correct ? pembahasanTampil(game.id, feedback.missionId, feedback.explanation) : '';
  const bolehUlang = Boolean(feedback && !feedback.correct && allowRestart && mastery.practiceMode);
  const perluPerkuat = Boolean(feedback && !feedback.correct && !mastery.practiceMode);
  const totalAttempts = correctCount + wrongCount;
  const perluDipelajari = game.config.missions.filter(m => pet.ulasan.some(u => u.id === m.id && !u.tuntas)).slice(0, 5);
  const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;

  if (webglError) {
    return (
      <div className="fixed inset-0 bg-[#080b14] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-center space-y-4">
          <h2 className="text-lg font-extrabold">Mode 3D Tidak Tersedia</h2>
          <p className="text-sm text-zinc-300">{webglError}</p>
          <button type="button" onClick={onExit} className="gs-btn-primary px-5 py-2.5 text-sm">
            Kembali ke Studio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#bfe8f8] select-none">
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full touch-none"
        onPointerDown={handleOrbitDown}
        onPointerMove={handleOrbitMove}
        onPointerUp={handleOrbitUp}
        onPointerCancel={handleOrbitUp}
      />

      <div className="absolute top-0 inset-x-0 z-20 p-2.5 sm:p-3.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Keluar"
            className="h-11 min-w-[44px] px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-bold inline-flex items-center justify-center gap-1 border border-white/15 hover:bg-[#080b14] shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
          <div className="h-11 px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-semibold inline-flex items-center gap-1.5 border border-white/15 min-w-0">
            <Compass className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="truncate max-w-[26vw] sm:max-w-none">{KAWASAN[babKini].tempat}</span>
            {mode === 'class' && roomCode && (
              <span className="text-zinc-300 font-mono hidden sm:inline">· {roomCode}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto tabular-nums shrink-0">
          <div className="h-11 px-2.5 sm:px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-bold inline-flex items-center gap-1.5 sm:gap-2 border border-white/15">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Star className="w-3.5 h-3.5" />
              {score}
            </span>
            <span className="text-white/40">·</span>
            <span>{missionsDone}/{missionsTotal}</span>
            <span className="hidden md:inline text-white/40">·</span>
            <span className="hidden md:inline text-sky-200 font-semibold">{diffOption.label}</span>
            <span className="hidden sm:inline text-white/40">·</span>
            <span className="hidden sm:inline font-mono text-zinc-200">{formatClock(elapsedSec)}</span>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className="h-11 w-11 rounded-xl bg-[#080b14]/82 text-white inline-flex items-center justify-center border border-white/15 hover:bg-[#080b14]"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setPaused(p => !p)}
            aria-label="Pengaturan & Jeda"
            className="h-11 w-11 rounded-xl bg-[#080b14]/82 text-white inline-flex items-center justify-center border border-white/15 hover:bg-[#080b14]"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!paused && !finished && !activeMission && (
        <div className="absolute top-[4.1rem] sm:top-[4.6rem] inset-x-0 z-20 px-2.5 sm:px-3.5 flex items-center gap-2 pointer-events-none">
          <div className="relative w-11 h-11 rounded-full bg-[#080b14]/82 border border-white/15 shrink-0" role="img" aria-label="Kompas">
            <span ref={jarumRef} className="absolute inset-0">
              <span className="absolute top-0.5 inset-x-0 text-center text-[11px] leading-none font-black text-rose-300">U</span>
              <span className="absolute left-1/2 top-3.5 -ml-[3px] border-x-[3px] border-x-transparent border-b-[9px] border-b-rose-400" />
              <span className="absolute left-1/2 top-[23px] -ml-[3px] border-x-[3px] border-x-transparent border-t-[9px] border-t-white" />
            </span>
          </div>
          <div className="h-11 px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-bold inline-flex items-center gap-2 border border-white/15 min-w-0">
            <span ref={panahRef} className="inline-flex shrink-0"><Navigation className="w-4 h-4 -rotate-45 text-amber-300" /></span>
            <span ref={tujuanTeksRef} className="truncate" />
            <span ref={jarakRef} className="font-mono text-zinc-300 shrink-0" />
          </div>
          <button
            type="button"
            onClick={() => setJurnal(true)}
            aria-label="Buka jurnal dan peta"
            className="ml-auto h-11 min-w-[44px] px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 border border-white/15 hover:bg-[#080b14] pointer-events-auto shrink-0"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden min-[400px]:inline">Jurnal</span>
          </button>
        </div>
      )}

      {intro !== null && !bannerMsg && !tertutup && !paused && !finished && (
        <div className="absolute top-[7.6rem] md:top-[4.6rem] inset-x-0 z-10 px-4 text-center pointer-events-none">
          <div className="inline-block max-w-md md:max-w-[min(28rem,calc(100vw-30rem))] rounded-2xl bg-[#080b14]/82 text-white px-4 py-2.5 border border-white/15">
            <p className="text-xs font-bold text-amber-300">Bab {intro + 1}</p>
            <p className="text-base sm:text-lg font-extrabold leading-tight">{KAWASAN[intro].judul}</p>
            <p className="text-xs text-zinc-200 mt-0.5">{KAWASAN[intro].cerita}</p>
          </div>
        </div>
      )}

      {bannerMsg && !activeMission && !jurnal && (
        <div role="status" className="absolute top-[7.6rem] sm:top-[8.2rem] sm:[@media(max-height:480px)]:top-[4.4rem] sm:[@media(max-height:480px)]:max-w-[22rem] left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl bg-[#0f766e] text-white text-xs sm:text-sm font-bold shadow-lg border border-white/20 max-w-[92vw] text-center pointer-events-none">
          {bannerMsg}
        </div>
      )}

      {!tertutup && !paused && !finished && (
        <>
          {flick && floatJoy && (
            <div className="pointer-events-none absolute z-20 w-24 h-24 -ml-12 -mt-12 rounded-full bg-[#080b14]/40 border-2 border-white/50 flex items-center justify-center" style={{ left: floatJoy.x, top: floatJoy.y }}>
              <div className="w-11 h-11 rounded-full bg-white/90 border border-[#0f766e] shadow-md" style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }} />
            </div>
          )}
          {flick && !floatJoy && (
            <p className="pointer-events-none absolute bottom-5 left-4 z-20 max-w-[45vw] text-[11px] font-semibold text-[#080b14] bg-white/85 px-2 py-1 rounded-md">Sentuh kiri untuk berjalan · geser kanan memutar kamera · jentik ke atas untuk lompat</p>
          )}
          <div className={`absolute bottom-5 left-4 z-20 flex-col items-center gap-1.5 ${flick ? 'hidden' : 'flex'}`}>
            <div
              onPointerDown={handleJoystickDown}
              onPointerMove={handleJoystickMove}
              onPointerUp={handleJoystickUp}
              onPointerCancel={handleJoystickUp}
              aria-label="Joystick gerak karakter"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#080b14]/55 border-2 border-white/35 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
            >
              <div
                className="w-11 h-11 rounded-full bg-white/90 border border-[#0f766e] shadow-md pointer-events-none"
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#080b14] bg-white/80 px-2 py-0.5 rounded-md">
              Geser / WASD
            </span>
          </div>

          <div className="absolute bottom-5 right-4 z-20 flex flex-col items-end gap-2">
            {nearbyCp && (
              <button
                type="button"
                onClick={() => openCheckpoint(nearbyCp.mission)}
                className="max-w-[60vw] px-4 py-3 rounded-2xl bg-[#0369a1] text-white text-sm font-extrabold border-2 border-white/50 shadow-lg hover:bg-[#075985] active:scale-95 transition-transform"
              >
                Periksa Pos: {nearbyCp.mission.title}
              </button>
            )}
            {nearChest && (
              <button
                type="button"
                onClick={finishIsland}
                className="px-4 py-3 rounded-2xl bg-[#d97706] text-white text-sm font-extrabold border-2 border-white/50 shadow-lg hover:bg-[#b45309] active:scale-95 transition-transform"
              >
                Buka Peti Harta
              </button>
            )}
            {!nearbyCp && !nearChest && aksi && (
              <button
                type="button"
                onClick={() => jalankanAksi(aksi)}
                className="max-w-[60vw] min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#6d28d9] text-white text-sm font-extrabold border-2 border-white/50 shadow-lg hover:bg-[#5b21b6] active:scale-95 transition-transform"
              >
                {aksi.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => { jumpQueuedRef.current = true; }}
              className={`${flick ? 'hidden' : ''} w-16 h-16 rounded-full bg-[#0f766e]/90 text-white text-xs font-extrabold border-2 border-white/45 shadow-lg active:scale-95 transition-transform`}
            >
              Lompat
            </button>
          </div>

          <div className="hidden min-[900px]:flex [@media(pointer:coarse)]:hidden flex-col items-center absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-max">
            <button
              type="button"
              onClick={() => setDockOpen(v => !v)}
              className="px-3 py-0.5 rounded-t-lg bg-[#080b14]/82 text-white text-[11px] font-semibold inline-flex items-center gap-1 border border-b-0 border-white/15"
            >
              {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              <span>{dockOpen ? 'Sembunyikan' : 'Panduan'}</span>
            </button>
            {dockOpen && (
              <div className="px-4 py-2 rounded-xl bg-[#080b14]/82 text-white text-xs flex items-center gap-2 min-[1100px]:gap-3 border border-white/15 whitespace-nowrap">
                <span>Gerak: WASD<span className="hidden min-[1100px]:inline"> / Panah (Shift pelan)</span></span>
                <span className="text-white/35">·</span>
                <span>Lompat: Spasi</span>
                <span className="text-white/35">·</span>
                <span>Aksi: E</span>
                <span className="text-white/35">·</span>
                <span>Jurnal: J</span>
                <span className="text-white/35">·</span>
                <span>Kamera: seret / Q·R</span>
              </div>
            )}
          </div>
        </>
      )}

      {dialog && (
        <div className="fixed inset-x-0 bottom-0 z-30 p-3 sm:p-5 flex justify-center" role="dialog" aria-modal="true" aria-label={dialog.judul}>
          <div className="w-full max-w-xl rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] shadow-xl p-4 sm:p-5">
            <p className="text-xs font-bold text-[#6d28d9]">{dialog.sub}</p>
            <h3 className="text-base sm:text-lg font-extrabold text-[#080b14]">{dialog.judul}</h3>
            <p className="mt-1.5 text-sm sm:text-base text-[#080b14] leading-relaxed min-h-[3.2rem]" aria-live="polite">{dialog.isi[dialog.halaman]}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-zinc-600 tabular-nums">{dialog.isi.length > 1 ? `${dialog.halaman + 1} dari ${dialog.isi.length}` : ''}</span>
              <button type="button" onClick={lanjutDialog} className="gs-btn-primary min-h-[44px] px-6 py-2.5 text-sm">
                {dialog.halaman < dialog.isi.length - 1 ? 'Lanjut' : 'Kembali menjelajah'}
              </button>
            </div>
          </div>
        </div>
      )}

      {jurnal && (
        <JurnalPulau
          keadaan={pet}
          koleksi={koleksi}
          zona={zones}
          pos={layout.checkpoints}
          selesai={solvedMap}
          babBuka={unlockedZones}
          pemain={pemainRef.current}
          onPergi={bab => { pindahRef.current(bab); setJurnal(false); }}
          onTutup={() => setJurnal(false)}
        />
      )}

      {ulasan && (
        <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/70 flex items-center justify-center p-3 sm:p-6 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Batu Ulasan">
          <div className="gs-scroll-panel w-full max-w-lg rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 space-y-3 max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-xl">
            <div>
              <p className="text-xs font-bold text-[#6d28d9]">Batu Ulasan · tidak mengubah nilai</p>
              <h3 className="text-lg font-extrabold text-[#080b14] mt-0.5">{ulasan.mission.title}</h3>
            </div>
            <p className="text-sm sm:text-base font-medium text-[#080b14] leading-relaxed">{ulasan.mission.prompt}</p>
            <div className="grid gap-2">
              {ulasan.urut.map(idx => {
                const dipilih = ulasan.pilih === idx;
                const cls = dipilih ? (ulasan.benar ? 'border-emerald-600 bg-emerald-50 text-emerald-950' : 'border-red-500 bg-red-50 text-red-950') : 'border-[#e5e0da] bg-white text-[#080b14] hover:border-[#6d28d9]';
                return (
                  <button key={idx} type="button" disabled={ulasan.benar} onClick={() => jawabUlasan(idx)} className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between gap-2 ${cls}`}>
                    <span>{ulasan.mission.options[idx]}</span>
                    {dipilih && (ulasan.benar ? <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" /> : <XCircle className="w-4 h-4 text-red-600 shrink-0" />)}
                  </button>
                );
              })}
            </div>
            {ulasan.pilih !== null && (
              <p className={`text-sm font-semibold ${ulasan.benar ? 'text-emerald-800' : 'text-amber-800'}`} aria-live="polite">
                {ulasan.benar
                  ? ['Benar, materi ini sudah kamu kuasai.', ulasan.mission.explanation].filter(Boolean).join(' ')
                  : ulasan.mission.hint ? `Belum tepat. Petunjuk: ${ulasan.mission.hint}` : 'Belum tepat. Baca lagi soalnya, lalu coba pilihan lain.'}
              </p>
            )}
            <button type="button" onClick={() => setUlasan(null)} className={`${ulasan.benar ? 'gs-btn-primary' : 'gs-btn-secondary'} w-full min-h-[44px] py-2.5 text-sm`}>
              {ulasan.benar ? 'Kembali menjelajah' : 'Nanti saja'}
            </button>
          </div>
        </div>
      )}

      {perkuat && (
        <div className="fixed inset-0 z-30">
          <RecoveryChallengePanel
            gameId={game.id}
            missedMission={perkuat}
            allMissions={game.config.missions}
            contextLabel="Pos misi ditahan sebentar"
            periksaUlang={onSubmitAnswer ? (id, i) => onSubmitAnswer(id, i, true) : undefined}
            onRecovered={({ pilihan }) => selesaiPerkuat(perkuat, pilihan)}
            onCancel={() => setPerkuat(null)}
          />
        </div>
      )}

      {activeMission && (
        <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/70 flex items-center justify-center p-3 sm:p-6 overflow-y-auto" role="dialog" aria-modal="true" aria-label={activeMission.title}>
          <div className="gs-scroll-panel w-full max-w-lg rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#0f766e]">
                  Checkpoint · {activeMission.points} poin
                </p>
                <h3 className="text-lg font-extrabold text-[#080b14] mt-0.5">
                  {activeMission.title}
                </h3>
              </div>
              {diffProfile.showHints && activeMission.hint && !feedback && (
                <button
                  type="button"
                  onClick={() => setShowHint(v => !v)}
                  className="gs-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1 shrink-0"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Petunjuk</span>
                </button>
              )}
            </div>

            {diffProfile.showHints && showHint && activeMission.hint && (
              <p className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {activeMission.hint}
              </p>
            )}

            <p className="text-sm sm:text-base font-medium text-[#080b14] leading-relaxed">
              {activeMission.prompt}
            </p>
            <BantuSoal misi={activeMission} terjawab={Boolean(feedback)} />

            {submitErr && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {submitErr}
              </p>
            )}

            <div className="grid gap-2">
              {activeMission.options.map((opt, idx) => {
                const isPicked = pickedIndex === idx;
                const isRight = feedback?.correct && idx === feedback.correctIndex;
                const isWrong = feedback && isPicked && !feedback.correct;
                const cls = isRight
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950 gs-shine'
                  : isWrong
                    ? 'border-red-500 bg-red-50 text-red-950'
                    : isPicked
                      ? 'border-[#0369a1] bg-sky-50 text-[#080b14]'
                      : 'border-[#e5e0da] bg-white text-[#080b14] hover:border-[#0369a1]';
                return (
                  <button
                    key={`${activeMission.id}-${idx}`}
                    type="button"
                    disabled={Boolean(feedback) || submitting}
                    onClick={() => handleAnswer(idx)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-semibold transition-colors flex items-center justify-between gap-2 ${cls}`}
                  >
                    <span>{opt}</span>
                    {isRight && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                    {isWrong && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div className="space-y-3 pt-2 border-t border-[#e5e0da]">
                <p className={`text-sm font-bold ${feedback.correct ? 'text-emerald-800' : 'text-amber-800'}`}>
                  {feedback.correct
                    ? `Benar! +${feedback.pointsEarned} poin. Checkpoint aktif!`
                    : perluPerkuat
                      ? 'Belum tepat. Mari periksa konsep dasarnya.'
                      : 'Belum tepat. Baca lagi soalnya, lalu coba pilihan lain.'}
                </p>
                {(feedback.correct ? bahas : diffProfile.showHints && activeMission.hint) && (
                  <p className="text-xs sm:text-sm text-zinc-700">{feedback.correct ? bahas : `Petunjuk: ${activeMission.hint}`}</p>
                )}
                {bolehUlang || perluPerkuat ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={closeMissionModal}
                      className="gs-btn-secondary flex-1 py-2.5 text-sm"
                    >
                      Tutup &amp; Jelajahi
                    </button>
                    <button
                      type="button"
                      onClick={perluPerkuat ? mulaiPerkuat : retryMissionLocal}
                      className="gs-btn-primary flex-1 py-2.5 text-sm"
                    >
                      {perluPerkuat ? 'Periksa konsep dasar' : 'Coba lagi'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={closeMissionModal}
                    className="gs-btn-primary w-full py-2.5 text-sm"
                  >
                    Lanjutkan Penjelajahan
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {paused && !finished && (
        <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Jeda dan pengaturan">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 space-y-4 shadow-xl">
            <div>
              <h3 className="text-lg font-extrabold text-[#080b14]">Jeda &amp; Pengaturan 3D</h3>
              <p className="text-xs text-zinc-600">{playerName} · {game.title}</p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-zinc-700">Kualitas Grafis 3D (HP / Tablet)</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQuality('ringan')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                    quality === 'ringan' ? 'bg-[#080b14] text-white border-[#080b14]' : 'bg-white text-zinc-700 border-[#e5e0da]'
                  }`}
                >
                  Ringan (Hemat)
                </button>
                <button
                  type="button"
                  onClick={() => setQuality('seimbang')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                    quality === 'seimbang' ? 'bg-[#080b14] text-white border-[#080b14]' : 'bg-white text-zinc-700 border-[#e5e0da]'
                  }`}
                >
                  Seimbang
                </button>
              </div>
            </div>

            <ControlModeSwitch flickHint="Sentuh di separuh kiri layar untuk joystick, geser di kanan untuk memutar kamera, jentik ke atas untuk lompat." buttonsHint="Joystick kiri bawah, tombol Lompat kanan bawah, geser layar untuk memutar kamera." joystickHint="Joystick bulat di kiri bawah menggerakkan karakter, seret layar untuk memutar kamera." />

            <div className="space-y-2">
              <span className="block text-xs font-bold text-zinc-700">Kecepatan putar kamera</span>
              <div className="grid grid-cols-3 gap-2">
                {(['pelan', 'sedang', 'cepat'] as const).map(k => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={kamera.sensitivitas === k}
                    onClick={() => ubahKamera({ sensitivitas: k })}
                    className={`min-h-[44px] px-2 rounded-xl border text-xs font-bold ${
                      kamera.sensitivitas === k ? 'bg-[#080b14] text-white border-[#080b14]' : 'bg-white text-zinc-700 border-[#e5e0da]'
                    }`}
                  >
                    {SENSITIVITAS[k].label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2.5 min-h-[44px] text-xs font-semibold text-zinc-700">
                <input type="checkbox" checked={kamera.ikut} onChange={e => ubahKamera({ ikut: e.target.checked })} className="w-5 h-5 shrink-0 accent-[#0f766e]" />
                <span className="min-w-0">Bantuan gerak: kamera ikut berputar saat berbelok</span>
              </label>
            </div>

            {onAvatarChange && (
              <div className="space-y-2">
                <span className="block text-xs font-bold text-zinc-700">Kostum Penjelajah</span>
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_OPTIONS.map(av => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => onAvatarChange(av.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                        avatarId === av.id ? 'bg-[#080b14] text-white border-[#080b14]' : 'bg-white text-zinc-700 border-[#e5e0da]'
                      }`}
                    >
                      {av.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-2 pt-2 border-t border-[#e5e0da]">
              <button type="button" onClick={() => setPaused(false)} className="gs-btn-primary py-2.5 text-sm">
                Lanjut Bermain
              </button>
              {allowRestart && bolehMainUlang() && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary py-2 text-sm inline-flex items-center justify-center gap-1.5">
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi dari Dermaga</span>
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-danger py-2 text-sm">
                Keluar ke Studio
              </button>
            </div>
          </div>
        </div>
      )}

      {finished && (
        <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Ekspedisi selesai">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-5 sm:p-6 text-center space-y-4 shadow-xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#0f766e]">Ekspedisi Pulau Misteri 3D Selesai</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-1">{playerName}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="gs-sand p-3">
                <span className="block text-[11px] text-zinc-600">Skor</span>
                <span className="block text-xl font-extrabold text-[#0369a1]">{score}</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-[11px] text-zinc-600">Akurasi</span>
                <span className="block text-xl font-extrabold text-emerald-700">{accuracy}%</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-[11px] text-zinc-600">Waktu</span>
                <span className="block text-xl font-extrabold font-mono text-[#080b14]">{formatClock(elapsedSec)}</span>
              </div>
            </div>
            <p className="text-xs text-zinc-600">
              {correctCount} benar · {wrongCount} perlu latihan · {missionsDone}/{missionsTotal} checkpoint
            </p>
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-left text-xs text-amber-950">
              <p className="font-extrabold">Level {tingkat.level} · {tingkat.title}</p>
              <p className="mt-0.5">
                {pet.xp} poin jelajah · {pet.satwa.filter(Boolean).length} dari {SATWA.length} satwa · {pet.rahasia.filter(Boolean).length} dari {HARTA_RAHASIA.length} tempat rahasia · {koleksi.lencana.length} dari {LENCANA.length} lencana
              </p>
            </div>
            <RingkasanPemain gameId={game.id} misi={game.config.missions} benda={{ jumlah: pet.rahasia.filter(Boolean).length, dari: HARTA_RAHASIA.length, nama: 'Benda rahasia ditemukan' }} level />
            {perluDipelajari.length > 0 && (
              <div className="rounded-xl bg-white border border-[#e5e0da] px-3 py-2.5 text-left text-xs text-[#080b14]">
                <p className="font-extrabold">Pelajari lagi</p>
                <ul className="mt-1 list-disc pl-4 space-y-0.5">
                  {perluDipelajari.map(m => <li key={m.id}>{m.title}</li>)}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              {allowRestart && bolehMainUlang() && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary flex-1 py-2.5 text-sm">
                  Main Lagi
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-primary flex-1 py-2.5 text-sm">
                Kembali ke Studio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
