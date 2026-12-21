export interface DriftState {
  active: boolean;
  dir: -1 | 0 | 1;
  time: number;
  charge: number;
  angle: number;
  lockout: number;
}

export interface DriftInput {
  steer: number;
  lateralVelocity: number;
  maxLateral: number;
  speedRatio: number;
  wall: boolean;
}

export type DriftEvent =
  | { type: 'start'; dir: -1 | 1 }
  | { type: 'release'; charge: number; perfect: boolean }
  | { type: 'spin'; dir: -1 | 1 }
  | null;

export const DRIFT_MIN_STEER = 0.78;
export const DRIFT_MIN_LATERAL = 0.55;
export const DRIFT_MIN_SPEED = 0.62;
export const DRIFT_HOLD_STEER = 0.6;
export const DRIFT_HOLD_SPEED = 0.55;
export const DRIFT_LATERAL_CAP = 0.28;
export const DRIFT_CHARGE_RATE = 0.42;
export const DRIFT_MAX_TIME = 2.6;
export const DRIFT_PERFECT_CHARGE = 0.6;
export const DRIFT_MIN_REWARD = 0.2;
export const DRIFT_LOCKOUT = 1.1;
export const DRIFT_MAX_ANGLE = 0.24;

export function createDriftState(): DriftState {
  return { active: false, dir: 0, time: 0, charge: 0, angle: 0, lockout: 0 };
}

export function resetDriftState(s: DriftState): void {
  s.active = false;
  s.dir = 0;
  s.time = 0;
  s.charge = 0;
  s.angle = 0;
  s.lockout = 0;
}

export function driftSlide(s: DriftState): number {
  return s.active ? Math.min(1, s.time * 3) : 0;
}

export function driftRisk(s: DriftState): number {
  return s.active ? Math.min(1, s.time / DRIFT_MAX_TIME) : 0;
}

export function stepDrift(s: DriftState, input: DriftInput, dt: number): DriftEvent {
  const step = Math.max(0, Math.min(0.05, dt));
  s.lockout = Math.max(0, s.lockout - step);
  const dir: -1 | 0 | 1 = input.lateralVelocity > 0 ? 1 : input.lateralVelocity < 0 ? -1 : 0;
  const steerSign: -1 | 0 | 1 = input.steer > 0 ? 1 : input.steer < 0 ? -1 : 0;
  const canEnter =
    Math.abs(input.steer) >= DRIFT_MIN_STEER &&
    steerSign === dir &&
    Math.abs(input.lateralVelocity) >= DRIFT_MIN_LATERAL * Math.max(0.01, input.maxLateral) &&
    input.speedRatio >= DRIFT_MIN_SPEED &&
    !input.wall &&
    s.lockout <= 0;
  const canHold =
    Math.abs(input.steer) >= DRIFT_HOLD_STEER &&
    steerSign === s.dir &&
    input.speedRatio >= DRIFT_HOLD_SPEED &&
    !input.wall;
  let event: DriftEvent = null;

  if (!s.active && canEnter && dir !== 0) {
    s.active = true;
    s.dir = dir;
    s.time = 0;
    s.charge = 0;
    event = { type: 'start', dir };
  } else if (s.active) {
    if (canHold) {
      s.time += step;
      s.charge = Math.min(1, s.charge + step * DRIFT_CHARGE_RATE);
      if (s.time >= DRIFT_MAX_TIME) {
        const d = s.dir as -1 | 1;
        s.active = false;
        s.charge = 0;
        s.time = 0;
        s.lockout = DRIFT_LOCKOUT;
        event = { type: 'spin', dir: d };
      }
    } else {
      const charge = s.charge;
      s.active = false;
      s.time = 0;
      s.charge = 0;
      if (charge >= DRIFT_MIN_REWARD) event = { type: 'release', charge, perfect: charge >= DRIFT_PERFECT_CHARGE };
    }
  }

  const target = s.active ? s.dir * DRIFT_MAX_ANGLE * Math.min(1, s.time * 4) : 0;
  s.angle += (target - s.angle) * (1 - Math.exp(-step / 0.07));
  if (!s.active && Math.abs(s.angle) < 1e-4) s.angle = 0;
  return event;
}
