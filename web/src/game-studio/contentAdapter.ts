import type { GameConfig, GameGenre, Mission, SortItem } from './types';

export interface EscapeRoomStage {
  roomIndex: number;
  roomTitle: string;
  missions: Mission[];
}

export interface IslandZoneStage {
  zoneIndex: number;
  zoneTitle: string;
  missions: Mission[];
}

export function resolveGenre(cfg?: GameConfig | null, explicit?: GameGenre): GameGenre {
  const raw = explicit || cfg?.genre;
  if (raw === 'sort-match' || raw === 'mystery-escape' || raw === 'quiz-racing' || raw === 'mystery-island-3d') return raw;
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

export function buildEscapeRooms(missions: Mission[]): EscapeRoomStage[] {
  const roomNames = ['Ruang Pertama', 'Ruang Kedua', 'Ruang Ketiga'];
  if (missions.length === 0) return [];
  const count = missions.length >= 6 ? 3 : missions.length >= 3 ? 3 : Math.min(2, missions.length);
  const perRoom = Math.ceil(missions.length / count);
  const rooms: EscapeRoomStage[] = [];
  for (let i = 0; i < count; i++) {
    const slice = missions.slice(i * perRoom, (i + 1) * perRoom);
    if (slice.length > 0) {
      rooms.push({
        roomIndex: i,
        roomTitle: roomNames[i] || `Ruang ${i + 1}`,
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
