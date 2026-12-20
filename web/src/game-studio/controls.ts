import { useCallback, useEffect, useState } from 'react';

export type CtrlMode = 'buttons' | 'flick';
export type CtrlSize = 'sm' | 'md' | 'lg';

export interface ControlPrefs {
  mode: CtrlMode;
  size: CtrlSize;
  haptic: boolean;
}

export const PREFS_KEY = 'rutusdev.game-studio.prefs.v1';
const EVENT = 'gs-prefs';

export function readPrefs(): ControlPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    const mode: CtrlMode = raw?.mode === 'flick' ? 'flick' : 'buttons';
    const size: CtrlSize = raw?.size === 'sm' || raw?.size === 'lg' ? raw.size : 'md';
    return { mode, size, haptic: raw?.haptic !== false };
  } catch {
    return { mode: 'buttons', size: 'md', haptic: true };
  }
}

export function savePrefs(p: ControlPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    return;
  }
  try {
    window.dispatchEvent(new Event(EVENT));
  } catch {
    return;
  }
}

export function useControlPrefs(): [ControlPrefs, (patch: Partial<ControlPrefs>) => void] {
  const [prefs, setPrefs] = useState<ControlPrefs>(() => readPrefs());
  useEffect(() => {
    const sync = () => setPrefs(readPrefs());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const update = useCallback((patch: Partial<ControlPrefs>) => {
    const next = { ...readPrefs(), ...patch };
    savePrefs(next);
    setPrefs(next);
  }, []);
  return [prefs, update];
}

export function flickDir(dx: number, dy: number, dt: number, minDist = 28): { angle: number; dist: number } | null {
  const dist = Math.hypot(dx, dy);
  if (dist < minDist || dt > 450) return null;
  return { angle: Math.atan2(dy, dx), dist };
}

export function angleDiff(a: number, b: number): number {
  let d = Math.abs(a - b) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}
