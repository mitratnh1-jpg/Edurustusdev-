export type GfxLevel = 'low' | 'medium' | 'high';
export type GfxPref = 'auto' | GfxLevel;

export interface GfxProfile {
  dprCap: number;
  particleCap: number;
  cameraTilt: boolean;
  surfaceDecor: boolean;
  rainDrops: number;
  speedLines: number;
  vignette: boolean;
  tireSmoke: boolean;
  propStep: number;
}

export const GFX_PROFILES: Record<GfxLevel, GfxProfile> = {
  low: { dprCap: 1.25, particleCap: 28, cameraTilt: false, surfaceDecor: false, rainDrops: 8, speedLines: 6, vignette: false, tireSmoke: false, propStep: 340 },
  medium: { dprCap: 1.75, particleCap: 56, cameraTilt: true, surfaceDecor: true, rainDrops: 18, speedLines: 12, vignette: true, tireSmoke: true, propStep: 230 },
  high: { dprCap: 2, particleCap: 76, cameraTilt: true, surfaceDecor: true, rainDrops: 26, speedLines: 18, vignette: true, tireSmoke: true, propStep: 190 },
};

export const GFX_ORDER: GfxLevel[] = ['low', 'medium', 'high'];
export const GFX_PREF_KEY = 'rutusdev.game-studio.gfx.v1';
export const GFX_LABEL: Record<GfxPref, string> = { auto: 'Otomatis', low: 'Rendah', medium: 'Sedang', high: 'Tinggi' };

export function recommendLevel(cores: number | undefined, memoryGb: number | undefined, saveData = false): GfxLevel {
  if (saveData) return 'low';
  const c = cores && cores > 0 ? cores : 4;
  const m = memoryGb && memoryGb > 0 ? memoryGb : 4;
  if (c <= 4 || m <= 2) return 'low';
  if (c >= 8 && m >= 6) return 'high';
  return 'medium';
}

export function deviceRecommendation(): GfxLevel {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    return recommendLevel(nav.hardwareConcurrency, nav.deviceMemory, !!nav.connection?.saveData);
  } catch {
    return 'medium';
  }
}

export function readGfxPref(): GfxPref {
  try {
    const v = localStorage.getItem(GFX_PREF_KEY);
    return v === 'low' || v === 'medium' || v === 'high' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveGfxPref(p: GfxPref): void {
  try {
    localStorage.setItem(GFX_PREF_KEY, p);
  } catch {
    return;
  }
}

export function lowerLevel(l: GfxLevel): GfxLevel {
  return GFX_ORDER[Math.max(0, GFX_ORDER.indexOf(l) - 1)];
}

export interface FrameMeter {
  sum: number;
  count: number;
  window: number;
  slowLimit: number;
}

export function createFrameMeter(windowFrames = 120, slowFps = 38): FrameMeter {
  return { sum: 0, count: 0, window: windowFrames, slowLimit: 1 / slowFps };
}

export function pushFrame(m: FrameMeter, dt: number): 'slow' | 'ok' | null {
  if (dt <= 0 || dt > 0.5) return null;
  m.sum += dt;
  m.count++;
  if (m.count < m.window) return null;
  const avg = m.sum / m.count;
  m.sum = 0;
  m.count = 0;
  return avg > m.slowLimit ? 'slow' : 'ok';
}
