import { useCallback, useEffect, useState } from 'react';

export type CtrlMode = 'buttons' | 'flick' | 'joystick';

export const CTRL_MODE_LABEL: Record<CtrlMode, string> = { buttons: 'Tombol', flick: 'Jentik', joystick: 'Joystick' };

export function nextCtrlMode(m: CtrlMode): CtrlMode {
  return m === 'buttons' ? 'flick' : m === 'flick' ? 'joystick' : 'buttons';
}
export type CtrlSize = 'sm' | 'md' | 'lg';

export interface ControlPrefs {
  mode: CtrlMode;
  size: CtrlSize;
  haptic: boolean;
}

export const CTRL_SIZE: Record<CtrlSize, { move: string; jump: string; label: string }> = {
  sm: { move: 'w-14 h-14', jump: 'w-16 h-16', label: 'Kecil' },
  md: { move: 'w-16 h-16', jump: 'w-[4.75rem] h-[4.75rem]', label: 'Normal' },
  lg: { move: 'w-[4.5rem] h-[4.5rem]', jump: 'w-[5.25rem] h-[5.25rem]', label: 'Besar' },
};

export const PREFS_KEY = 'rutusdev.game-studio.prefs.v1';
const EVENT = 'gs-prefs';

export function readPrefs(): ControlPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    const mode: CtrlMode = raw?.mode === 'flick' || raw?.mode === 'joystick' ? raw.mode : 'buttons';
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

const TUTORIAL_KEY = 'rutusdev.game-studio.tutorial.v1';
const FLICK_TUTORIAL_KEY = 'rutusdev.game-studio.flick-tutorial.v1';
const JOYSTICK_TUTORIAL_KEY = 'rutusdev.game-studio.joystick-tutorial.v1';

export function readTutorialSeen(mode: CtrlMode): boolean {
  try {
    return localStorage.getItem(mode === 'flick' ? FLICK_TUTORIAL_KEY : mode === 'joystick' ? JOYSTICK_TUTORIAL_KEY : TUTORIAL_KEY) === '1';
  } catch {
    return true;
  }
}

export function markTutorialSeen(mode: CtrlMode) {
  try {
    localStorage.setItem(mode === 'flick' ? FLICK_TUTORIAL_KEY : mode === 'joystick' ? JOYSTICK_TUTORIAL_KEY : TUTORIAL_KEY, '1');
  } catch {
    return;
  }
}
