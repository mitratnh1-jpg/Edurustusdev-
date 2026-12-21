import type { KartInput } from '../kart/kartPhysics';

export type DriveMode = 'manual' | 'autogas' | 'cruise';
export const DRIVE_LABEL: Record<DriveMode, string> = { manual: 'Manual', autogas: 'Auto Gas', cruise: 'Cruise' };
export const DRIVE_HINT: Record<DriveMode, string> = {
  manual: 'Kamu mengatur gas, rem, dan arah. Tantangan penuh.',
  autogas: 'Kart melaju sendiri. Cukup atur arah, lalu pakai turbo, drift, dan item. Paling nyaman di HP.',
  cruise: 'Kart mengikuti lintasan dengan kemudi otomatis dan kecepatan dibatasi. Kamu tetap bisa menggeser arah, memakai item, dan menjawab soal.',
};
const DRIVE_KEY = 'rutusdev.game-studio.kart-drive.v1';

export function readDriveMode(): DriveMode {
  try {
    const v = localStorage.getItem(DRIVE_KEY);
    return v === 'manual' || v === 'cruise' ? v : 'autogas';
  } catch {
    return 'autogas';
  }
}

export function saveDriveMode(m: DriveMode): void {
  try {
    localStorage.setItem(DRIVE_KEY, m);
  } catch {
    void 0;
  }
}

export class InputState {
  touchSteer = 0;
  /** Cara berkendara: manual, gas otomatis (bawaan), atau cruise (kemudi otomatis). */
  drive: DriveMode = 'autogas';
  /** Bantuan jalur 0..1: menjaga kart sejajar jalan saat tidak menyetir. */
  assist = 0.6;
  private flickDir = 0;
  private flickAt = 0;
  private flickDur = 0.5;
  touchGas = false;
  touchLeft = false;
  touchRight = false;
  touchBrake = false;
  touchDrift = false;
  touchTurbo = false;
  touchItem = false;
  private keys = new Set<string>();

  setKey(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  /** Jentikan: dorongan belok yang meluruh dalam sekitar setengah detik. */
  flick(dir: number, strength: number): void {
    this.flickDir = Math.sign(dir) * Math.max(0.5, Math.min(1, strength));
    this.flickAt = performance.now();
  }

  private flickValue(): number {
    if (!this.flickDir) return 0;
    const t = (performance.now() - this.flickAt) / 1000 / this.flickDur;
    if (t >= 1) {
      this.flickDir = 0;
      return 0;
    }
    return this.flickDir * (1 - t * t);
  }

  releaseAll(): void {
    this.flickDir = 0;
    this.touchLeft = false;
    this.touchRight = false;
    this.touchSteer = 0;
    this.touchGas = false;
    this.touchBrake = false;
    this.touchDrift = false;
    this.touchTurbo = false;
    this.touchItem = false;
    this.keys.clear();
  }

  read(): KartInput {
    const k = this.keys;
    const kl = k.has('ArrowLeft') || k.has('KeyA');
    const kr = k.has('ArrowRight') || k.has('KeyD');
    const keySteer = (kr ? 1 : 0) - (kl ? 1 : 0);
    const btnSteer = (this.touchRight ? 1 : 0) - (this.touchLeft ? 1 : 0);
    const fl = this.flickValue();
    const steer = Math.abs(this.touchSteer) > 0.001 ? this.touchSteer : btnSteer !== 0 ? btnSteer : Math.abs(fl) > 0.001 ? fl : keySteer;
    const gas = this.drive !== 'manual' || this.touchGas || k.has('ArrowUp') || k.has('KeyW');
    const brake = (this.drive !== 'cruise' && (this.touchBrake || k.has('ArrowDown') || k.has('KeyS')));
    return {
      steer,
      throttle: gas ? 1 : 0,
      brake: brake ? 1 : 0,
      drift: this.touchDrift || k.has('Space'),
      turbo: this.touchTurbo || k.has('ShiftLeft') || k.has('ShiftRight'),
      item: this.touchItem || k.has('KeyE') || k.has('KeyF'),
    };
  }
}

const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF']);

export function attachKeyboard(input: InputState): () => void {
  const down = (e: KeyboardEvent) => {
    if (!KEYS.has(e.code)) return;
    e.preventDefault();
    input.setKey(e.code, true);
  };
  const up = (e: KeyboardEvent) => {
    if (!KEYS.has(e.code)) return;
    input.setKey(e.code, false);
  };
  const reset = () => input.releaseAll();
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', reset);
    document.removeEventListener('visibilitychange', reset);
  };
}
