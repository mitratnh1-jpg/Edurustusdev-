import type { KartInput } from '../kart/kartPhysics';

export class InputState {
  touchSteer = 0;
  touchGas = false;
  touchBrake = false;
  touchDrift = false;
  touchTurbo = false;
  touchItem = false;
  private keys = new Set<string>();

  setKey(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  releaseAll(): void {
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
    const steer = Math.abs(this.touchSteer) > 0.001 ? this.touchSteer : keySteer;
    const gas = this.touchGas || k.has('ArrowUp') || k.has('KeyW');
    const brake = this.touchBrake || k.has('ArrowDown') || k.has('KeyS');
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
