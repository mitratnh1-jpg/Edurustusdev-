import type { GameConfig, GameGenre, Mission, SortItem } from './types';

export type EscapeRoomThemeKind = 'lab' | 'experiment' | 'archive' | 'control' | 'core';

export interface EscapeRoomStage {
  roomIndex: number;
  roomTitle: string;
  subtitle?: string;
  themeKind?: EscapeRoomThemeKind;
  introStory?: string;
  objective?: string;
  unlockSurprise?: string;
  chainClueLabel?: string;
  chainNextHint?: string;
  isFinalRoom?: boolean;
  missions: Mission[];
}

export interface IslandZoneStage {
  zoneIndex: number;
  zoneTitle: string;
  missions: Mission[];
}

export function resolveGenre(cfg?: GameConfig | null, explicit?: GameGenre): GameGenre {
  const raw = explicit || cfg?.genre;
  if (raw === 'sort-match' || raw === 'mystery-escape' || raw === 'quiz-racing' || raw === 'mystery-island-3d' || raw === 'kart-racing') return raw;
  return 'platform';
}

export function deriveSortDeck(cfg: GameConfig): { categories: string[]; items: SortItem[] } {
  const explicitCats = Array.isArray(cfg.sortCategories)
    ? cfg.sortCategories.map(c => c.trim()).filter(Boolean)
    : [];
  const explicitItems = Array.isArray(cfg.sortItems)
    ? cfg.sortItems.filter(it => it && it.label.trim().length > 0)
    : [];
  if (explicitCats.length >= 2 && explicitItems.length >= 1) {
    return { categories: explicitCats, items: explicitItems };
  }

  const missionCats = Array.from(
    new Set(
      cfg.missions
        .map(m => (m.category || '').trim())
        .filter(Boolean),
    ),
  );
  if (missionCats.length >= 2) {
    const items: SortItem[] = cfg.missions.map(m => {
      const idx = missionCats.indexOf((m.category || '').trim());
      return {
        id: m.id,
        label: m.title || m.prompt.slice(0, 48),
        categoryIndex: idx >= 0 ? idx : 0,
        points: m.points || 100,
        explanation: m.explanation || '',
      };
    });
    return { categories: missionCats, items };
  }

  const fallbackCats = ['Benar / Tepat', 'Perlu Dikoreksi'];
  const items: SortItem[] = cfg.missions.map(m => {
    const correct = m.options[m.correctIndex ?? 0] || 'Tepat';
    return {
      id: m.id,
      label: `${m.title}: ${correct}`.slice(0, 64),
      categoryIndex: m.kind === 'tf' && m.correctIndex === 1 ? 1 : 0,
      points: m.points || 100,
      explanation: m.explanation || '',
    };
  });
  return { categories: fallbackCats, items };
}

const ESCAPE_STAGE_BLUEPRINTS: {
  roomTitle: string;
  subtitle: string;
  themeKind: EscapeRoomThemeKind;
  introStory: string;
  objective: string;
  unlockSurprise: string;
  chainClueLabel: string;
  chainNextHint: string;
}[] = [
  {
    roomTitle: 'Laboratorium Awal',
    subtitle: 'Fase Eksplorasi & Catatan',
    themeKind: 'lab',
    introStory: 'Lampu darurat baru saja menyala. Peneliti meninggalkan catatan yang belum selesai di meja eksperimen.',
    objective: 'Cari petunjuk tersembunyi, kumpulkan benda penting, dan aktifkan seluruh instrumen awal.',
    unlockSurprise: 'Arus cadangan menyala! Pintu menuju ruang berikutnya terbuka perlahan.',
    chainClueLabel: 'Segel I · LAB',
    chainNextHint: 'Catatan peneliti di sini menjadi dasar kalibrasi instrumen di ruang berikutnya.',
  },
  {
    roomTitle: 'Ruang Eksperimen',
    subtitle: 'Fase Uji & Pengamatan',
    themeKind: 'experiment',
    introStory: 'Sensor ruang eksperimen mendeteksi data tersembunyi. Hubungkan pengamatan dari benda di sekitar ruangan.',
    objective: 'Uji perangkat eksperimen, padukan petunjuk, dan buka kunci panel pengaman.',
    unlockSurprise: 'Layar diagnostik menampilkan koordinat rahasia ke ruang berikutnya!',
    chainClueLabel: 'Segel II · UJI',
    chainNextHint: 'Lensa kalibrasi menyelaraskan pola pengamatan untuk membaca arsip atau panel lanjut.',
  },
  {
    roomTitle: 'Arsip Tersembunyi',
    subtitle: 'Fase Deduksi & Sandi',
    themeKind: 'archive',
    introStory: 'Di balik rak arsip terdapat catatan berantai dan dokumen sandi yang hanya terbaca dengan konsep yang tepat.',
    objective: 'Telusuri buku sandi, susun keterkaitan petunjuk, dan pecahkan mekanisme kunci.',
    unlockSurprise: 'Segel arsip terlepas! Jalur menuju ruang kendali kini aktif.',
    chainClueLabel: 'Segel III · ARSIP',
    chainNextHint: 'Kartu arsip memuat indeks kunci yang dibutuhkan panel ruang kendali.',
  },
  {
    roomTitle: 'Ruang Kendali',
    subtitle: 'Fase Logika & Rangkaian',
    themeKind: 'control',
    introStory: 'Konsol kendali utama membutuhkan urutan koneksi dan ketelitian tinggi agar sistem keamanan pulih.',
    objective: 'Hubungkan jalur kendali secara tepat dan stabilkan panel utama.',
    unlockSurprise: 'Generator utama aktif! Gerbang Inti Terakhir terbuka dengan cahaya penuh.',
    chainClueLabel: 'Segel IV · CTRL',
    chainNextHint: 'Kabel penghubung menyalurkan energi gabungan menuju konsol inti terakhir.',
  },
  {
    roomTitle: 'Inti Laboratorium',
    subtitle: 'Ujian Penguasaan Akhir',
    themeKind: 'core',
    introStory: 'Ini ruang terakhir. Semua konsep dan petunjuk dari ruangan sebelumnya terhubung pada konsol inti.',
    objective: 'Pecahkan tantangan gabungan akhir untuk membuka gerbang keluar utama!',
    unlockSurprise: 'Seluruh misteri terpecahkan! Gerbang utama terbuka dan ekspedisi berhasil!',
    chainClueLabel: 'Inti V · FINAL',
    chainNextHint: 'Seluruh rantai petunjuk dari ruang sebelumnya bersatu membuka gerbang keluar.',
  },
];

export function buildEscapeRooms(missions: Mission[]): EscapeRoomStage[] {
  if (missions.length === 0) return [];
  const count =
    missions.length >= 15
      ? 5
      : missions.length >= 10
        ? 4
        : missions.length >= 3
          ? 3
          : Math.min(2, missions.length);
  const perRoom = Math.ceil(missions.length / count);
  const indices =
    count === 2 ? [0, 4] : count === 3 ? [0, 1, 4] : count === 4 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4];

  const rooms: EscapeRoomStage[] = [];
  for (let i = 0; i < count; i++) {
    const slice = missions.slice(i * perRoom, (i + 1) * perRoom);
    if (slice.length > 0) {
      const bp = ESCAPE_STAGE_BLUEPRINTS[indices[i]] || ESCAPE_STAGE_BLUEPRINTS[0];
      rooms.push({
        roomIndex: i,
        roomTitle: bp.roomTitle,
        subtitle: bp.subtitle,
        themeKind: bp.themeKind,
        introStory: bp.introStory,
        objective: bp.objective,
        unlockSurprise: bp.unlockSurprise,
        chainClueLabel: bp.chainClueLabel,
        chainNextHint: bp.chainNextHint,
        isFinalRoom: i === count - 1,
        missions: slice,
      });
    }
  }
  return rooms;
}

export function buildIslandZones(missions: Mission[]): IslandZoneStage[] {
  const zoneNames = ['Pantai Dermaga', 'Hutan Reruntuhan', 'Puncak Mercusuar'];
  if (missions.length === 0) return [];
  if (missions.length === 1) {
    return [{ zoneIndex: 0, zoneTitle: zoneNames[0], missions: [missions[0]] }];
  }
  if (missions.length === 2) {
    return [
      { zoneIndex: 0, zoneTitle: zoneNames[0], missions: [missions[0]] },
      { zoneIndex: 1, zoneTitle: zoneNames[1], missions: [missions[1]] },
    ];
  }
  if (missions.length === 5) {
    return [
      { zoneIndex: 0, zoneTitle: zoneNames[0], missions: missions.slice(0, 2) },
      { zoneIndex: 1, zoneTitle: zoneNames[1], missions: missions.slice(2, 4) },
      { zoneIndex: 2, zoneTitle: zoneNames[2], missions: missions.slice(4, 5) },
    ];
  }
  const perZone = Math.ceil(missions.length / 3);
  const zones: IslandZoneStage[] = [];
  for (let i = 0; i < 3; i++) {
    const slice = missions.slice(i * perZone, (i + 1) * perZone);
    if (slice.length > 0) {
      zones.push({
        zoneIndex: i,
        zoneTitle: zoneNames[i],
        missions: slice,
      });
    }
  }
  return zones;
}

export function missionsToSortDraft(missions: Mission[]): { categories: string[]; items: SortItem[] } {
  const cats = Array.from(
    new Set(
      missions
        .map(m => (m.category || '').trim())
        .filter(Boolean),
    ),
  );
  if (cats.length >= 2) {
    return {
      categories: cats.slice(0, 6),
      items: missions.map((m, idx) => ({
        id: m.id || `si-${idx + 1}`,
        label: (m.title || m.prompt).slice(0, 60),
        categoryIndex: Math.max(0, cats.indexOf((m.category || '').trim())),
        points: m.points || 100,
        explanation: m.explanation || '',
      })),
    };
  }
  const defaults = ['Kelompok A', 'Kelompok B'];
  return {
    categories: defaults,
    items: missions.slice(0, 8).map((m, idx) => ({
      id: m.id || `si-${idx + 1}`,
      label: (m.options[m.correctIndex ?? 0] || m.title || m.prompt).slice(0, 60),
      categoryIndex: idx % 2,
      points: m.points || 100,
      explanation: m.explanation || '',
    })),
  };
}

export function shuffleItems<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
