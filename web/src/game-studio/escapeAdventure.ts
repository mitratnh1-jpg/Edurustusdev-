import type { EscapeRoomStage, EscapeRoomThemeKind } from './contentAdapter';
import type { Mission } from './types';

export type EscapePuzzleKind =
  | 'investigasi'
  | 'klasifikasi'
  | 'urutan'
  | 'deduksi'
  | 'eksperimen'
  | 'kode';

export type EscapePropVisual =
  | 'rack'
  | 'microscope'
  | 'console'
  | 'notebook'
  | 'cabinet'
  | 'vault';

export type EscapeContextVerb = 'Periksa' | 'Ambil' | 'Gunakan' | 'Gabungkan' | 'Aktifkan';

export interface EscapeInventoryItem {
  id: string;
  name: string;
  shortTag: string;
  clueNote: string;
  chainCode: string;
  chainClue: string;
  icon: 'note' | 'keycard' | 'lens' | 'wire' | 'crystal';
  roomIndex: number;
}

export interface EscapeHiddenProp {
  id: string;
  roomIndex: number;
  kind: 'collectible' | 'secret-panel';
  normX: number;
  title: string;
  verb: EscapeContextVerb;
  requiresItemId?: string;
  requiresPrevRoomIndex?: number;
  rewardItem?: EscapeInventoryItem;
  clueText: string;
  bonusXp: number;
}

export interface EscapeMissionProfile {
  puzzleKind: EscapePuzzleKind;
  puzzleBadge: string;
  visual: EscapePropVisual;
  verb: EscapeContextVerb;
  requiresItemId?: string;
  requiresPrevRoomIndex?: number;
  chainHintText?: string;
  investigationPrompt: string;
  actionInstruction: string;
  sequenceSteps?: string[];
  experimentDialTarget?: number;
  experimentUnit?: string;
  isFinalChallenge?: boolean;
}

export interface EscapeRoomPalette {
  wallTop: string;
  wallBottom: string;
  trim: string;
  floorTop: string;
  floorBottom: string;
  floorAccent: string;
  windowTint: string;
  lightGlow: string;
  doorLocked: string;
  doorUnlocked: string;
  wallSymbol: string;
}

const PALETTES: Record<EscapeRoomThemeKind, EscapeRoomPalette> = {
  lab: {
    wallTop: '#24465c',
    wallBottom: '#162d3d',
    trim: '#38bdf8',
    floorTop: '#475569',
    floorBottom: '#334155',
    floorAccent: '#22d3ee',
    windowTint: '#bae6fd',
    lightGlow: 'rgba(254, 240, 138, 0.3)',
    doorLocked: '#64748b',
    doorUnlocked: '#10b981',
    wallSymbol: 'H₂O · LAB-01',
  },
  experiment: {
    wallTop: '#165e63',
    wallBottom: '#0f3c42',
    trim: '#2dd4bf',
    floorTop: '#3f5662',
    floorBottom: '#293a44',
    floorAccent: '#34d399',
    windowTint: '#a7f3d0',
    lightGlow: 'rgba(110, 231, 183, 0.28)',
    doorLocked: '#5b6c77',
    doorUnlocked: '#059669',
    wallSymbol: 'ΔE · UJI-02',
  },
  archive: {
    wallTop: '#43386b',
    wallBottom: '#282047',
    trim: '#a78bfa',
    floorTop: '#52496f',
    floorBottom: '#352f4d',
    floorAccent: '#c4b5fd',
    windowTint: '#fde68a',
    lightGlow: 'rgba(253, 230, 138, 0.26)',
    doorLocked: '#686085',
    doorUnlocked: '#10b981',
    wallSymbol: 'ARSIP · 03',
  },
  control: {
    wallTop: '#1e3a6e',
    wallBottom: '#132447',
    trim: '#60a5fa',
    floorTop: '#3b4e6d',
    floorBottom: '#27354d',
    floorAccent: '#38bdf8',
    windowTint: '#93c5fd',
    lightGlow: 'rgba(147, 197, 253, 0.3)',
    doorLocked: '#586985',
    doorUnlocked: '#0ea5e9',
    wallSymbol: 'CTRL · 04',
  },
  core: {
    wallTop: '#2b524a',
    wallBottom: '#16302c',
    trim: '#fbbf24',
    floorTop: '#425954',
    floorBottom: '#2b3b38',
    floorAccent: '#facc15',
    windowTint: '#fef08a',
    lightGlow: 'rgba(250, 204, 21, 0.32)',
    doorLocked: '#637571',
    doorUnlocked: '#10b981',
    wallSymbol: 'INTI · FINAL',
  },
};

export function getRoomPalette(kind?: EscapeRoomThemeKind): EscapeRoomPalette {
  return PALETTES[kind || 'lab'] || PALETTES.lab;
}

const PUZZLE_CYCLE: EscapePuzzleKind[] = [
  'investigasi',
  'eksperimen',
  'urutan',
  'klasifikasi',
  'deduksi',
  'kode',
];

const PUZZLE_BADGES: Record<EscapePuzzleKind, string> = {
  investigasi: 'Investigasi Petunjuk',
  klasifikasi: 'Klasifikasi Konsep',
  urutan: 'Urutan Rangkaian',
  deduksi: 'Analisis Deduksi',
  eksperimen: 'Simulasi Eksperimen',
  kode: 'Sandi Keamanan',
};

const PUZZLE_VERBS: Record<EscapePuzzleKind, EscapeContextVerb> = {
  investigasi: 'Periksa',
  klasifikasi: 'Periksa',
  urutan: 'Aktifkan',
  deduksi: 'Gabungkan',
  eksperimen: 'Gunakan',
  kode: 'Aktifkan',
};

export function inferPropVisual(title: string, idx: number): EscapePropVisual {
  const low = title.toLowerCase();
  if (/rak|tabung|kimia|reaksi|gelas|larutan/.test(low)) return 'rack';
  if (/mikroskop|lensa|sel|biologi|amati/.test(low)) return 'microscope';
  if (/panel|kendali|surya|listrik|daya|server|jaringan|router/.test(low)) return 'console';
  if (/catatan|buku|arsip|jurnal|termometer|prasasti/.test(low)) return 'notebook';
  if (/brankas|kunci|inti|kode|pintu|gerbang/.test(low)) return 'vault';
  const fallback: EscapePropVisual[] = ['rack', 'microscope', 'console', 'notebook', 'cabinet', 'vault'];
  return fallback[idx % fallback.length];
}

export function buildRoomChainCode(roomIdx: number, themeKind?: EscapeRoomThemeKind): string {
  const prefixes: Record<EscapeRoomThemeKind, string> = {
    lab: 'L',
    experiment: 'E',
    archive: 'A',
    control: 'K',
    core: 'I',
  };
  const prefix = prefixes[themeKind || 'lab'] || 'R';
  return `${prefix}${roomIdx + 1}-${(roomIdx + 1) * 3 + 1}`;
}

export function buildRoomInventoryItem(roomIdx: number, themeKind?: EscapeRoomThemeKind): EscapeInventoryItem {
  const chainCode = buildRoomChainCode(roomIdx, themeKind);
  const templates: Record<EscapeRoomThemeKind, Omit<EscapeInventoryItem, 'roomIndex' | 'chainCode'>> = {
    lab: {
      id: `inv-room-${roomIdx}`,
      name: 'Catatan Peneliti',
      shortTag: 'Catatan',
      clueNote: 'Bagian awal catatan menyebut perubahan sifat dan fungsi dasar instrumen lab.',
      chainClue: `Kode ${chainCode}: nilai awal dari Ruang ${roomIdx + 1} membuka kalibrasi ruang berikutnya.`,
      icon: 'note',
    },
    experiment: {
      id: `inv-room-${roomIdx}`,
      name: 'Lensa Kalibrasi',
      shortTag: 'Lensa',
      clueNote: 'Membantu membaca hasil pengamatan dan membedakan karakteristik tiap konsep.',
      chainClue: `Kode ${chainCode}: pola uji dari Ruang ${roomIdx + 1} menyelaraskan segel ruang berikutnya.`,
      icon: 'lens',
    },
    archive: {
      id: `inv-room-${roomIdx}`,
      name: 'Kartu Arsip',
      shortTag: 'Kartu',
      clueNote: 'Berisi penanda hubungan antara catatan arsip dan kunci gerbang.',
      chainClue: `Kode ${chainCode}: indeks arsip Ruang ${roomIdx + 1} memverifikasi panel kendali.`,
      icon: 'keycard',
    },
    control: {
      id: `inv-room-${roomIdx}`,
      name: 'Kabel Penghubung',
      shortTag: 'Kabel',
      clueNote: 'Digunakan untuk menstabilkan urutan rangkaian pada konsol kendali.',
      chainClue: `Kode ${chainCode}: jalur daya Ruang ${roomIdx + 1} mengaktifkan konsol inti.`,
      icon: 'wire',
    },
    core: {
      id: `inv-room-${roomIdx}`,
      name: 'Kunci Inti',
      shortTag: 'Kristal Inti',
      clueNote: 'Menyatukan seluruh pemahaman ruangan sebelumnya untuk membuka pintu utama.',
      chainClue: `Kode ${chainCode}: segel final yang menggabungkan seluruh rantai ruangan.`,
      icon: 'crystal',
    },
  };
  const chosen = templates[themeKind || 'lab'] || templates.lab;
  return { ...chosen, chainCode, roomIndex: roomIdx };
}

export function buildRoomHiddenProps(room: EscapeRoomStage): EscapeHiddenProp[] {
  const reward = buildRoomInventoryItem(room.roomIndex, room.themeKind);
  const hasPrev = room.roomIndex > 0;
  const collectible: EscapeHiddenProp = {
    id: `prop-collect-${room.roomIndex}`,
    roomIndex: room.roomIndex,
    kind: 'collectible',
    normX: 0.19,
    title: reward.name,
    verb: 'Ambil',
    rewardItem: reward,
    clueText: `${reward.name} (${reward.chainCode}) ditemukan! ${reward.chainClue}`,
    bonusXp: 20,
  };

  const secret: EscapeHiddenProp = {
    id: `prop-secret-${room.roomIndex}`,
    roomIndex: room.roomIndex,
    kind: 'secret-panel',
    normX: 0.78,
    title: room.isFinalRoom
      ? 'Terminal Resonansi Inti'
      : hasPrev
        ? `Panel Penghubung R${room.roomIndex}→R${room.roomIndex + 1}`
        : 'Laci Petunjuk Samping',
    verb: 'Gabungkan',
    requiresItemId: reward.id,
    requiresPrevRoomIndex: hasPrev ? room.roomIndex - 1 : undefined,
    clueText: room.isFinalRoom
      ? `Terminal aktif! Seluruh segel berantai hingga ${reward.chainCode} terhubung pada sistem pintu akhir.`
      : hasPrev
        ? `Rantai Ruang ${room.roomIndex} → Ruang ${room.roomIndex + 1} sinkron dengan ${reward.name} (${reward.chainCode})!`
        : `Kombinasi berhasil dengan ${reward.name} (${reward.chainCode})! Petunjuk diteruskan ke ruang berikutnya.`,
    bonusXp: hasPrev ? 30 : 25,
  };

  return [collectible, secret];
}

export function buildMissionProfile(
  mission: Mission,
  globalIndex: number,
  isFinalRoom: boolean,
  isLastInRoom: boolean,
  roomItemId: string,
  roomIndex = 0,
): EscapeMissionProfile {
  const isFinalChallenge = isFinalRoom && isLastInRoom;
  let puzzleKind = PUZZLE_CYCLE[globalIndex % PUZZLE_CYCLE.length];
  if (isFinalChallenge) puzzleKind = 'kode';

  const visual = inferPropVisual(mission.title, globalIndex);
  const verb: EscapeContextVerb = isFinalChallenge ? 'Aktifkan' : PUZZLE_VERBS[puzzleKind];
  const seed = Math.abs(mission.id.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0)) + globalIndex;

  let actionInstruction = 'Amati petunjuk pada objek, lalu selesaikan pertanyaan konsepnya.';
  let sequenceSteps: string[] | undefined;
  let experimentDialTarget: number | undefined;
  let experimentUnit: string | undefined;
  const requiresPrevRoomIndex =
    roomIndex > 0 && (puzzleKind === 'deduksi' || puzzleKind === 'kode' || isFinalChallenge)
      ? roomIndex - 1
      : undefined;
  let chainHintText: string | undefined;

  if (requiresPrevRoomIndex !== undefined) {
    chainHintText = isFinalChallenge
      ? `Terhubung dengan rantai petunjuk dari Ruang 1 s.d. Ruang ${roomIndex + 1}.`
      : `Memanfaatkan petunjuk berantai dari Ruang ${requiresPrevRoomIndex + 1} dan temuan di ruang ini.`;
  }

  if (puzzleKind === 'urutan') {
    actionInstruction = 'Aktifkan 3 simpul daya secara berurutan (1 → 2 → 3) untuk menyalakan panel.';
    sequenceSteps = ['1. Sensor Masuk', '2. Proses Logika', '3. Kunci Keluaran'];
  } else if (puzzleKind === 'eksperimen') {
    const target = 2 + (seed % 3);
    experimentDialTarget = target;
    experimentUnit = 'Skala';
    actionInstruction = `Atur tuas eksperimen tepat ke Skala ${target} untuk membaca sampel sebelum menjawab.`;
  } else if (puzzleKind === 'klasifikasi') {
    actionInstruction = 'Kelompokkan ciri konsep dengan cermat sebelum menentukan jawaban yang tepat.';
  } else if (puzzleKind === 'deduksi') {
    actionInstruction =
      requiresPrevRoomIndex !== undefined
        ? `Gabungkan petunjuk berantai dari Ruang ${requiresPrevRoomIndex + 1} dan inventori ruang ini untuk menyimpulkan.`
        : 'Gabungkan informasi dari benda inventori dan catatan dinding untuk menyimpulkan.';
  } else if (puzzleKind === 'kode') {
    actionInstruction = isFinalChallenge
      ? 'Tantangan Inti Akhir: hubungkan rantai kode seluruh ruangan sebelumnya dan buka segel utama.'
      : 'Gunakan deduksi berantai untuk membuka kombinasi kunci konsol.';
  }

  const investigationPrompt =
    mission.hint && mission.hint.trim().length > 0
      ? `Catatan objek: baca kata kunci tentang "${mission.title}" sebelum menentukan pilihan.`
      : `Hasil pemindaian objek "${mission.title}" menunjukkan konsep penting perlu diverifikasi.`;

  return {
    puzzleKind,
    puzzleBadge: isFinalChallenge ? 'Tantangan Inti Akhir' : PUZZLE_BADGES[puzzleKind],
    visual,
    verb,
    requiresItemId: puzzleKind === 'deduksi' ? roomItemId : undefined,
    requiresPrevRoomIndex,
    chainHintText,
    investigationPrompt,
    actionInstruction,
    sequenceSteps,
    experimentDialTarget,
    experimentUnit,
    isFinalChallenge,
  };
}
