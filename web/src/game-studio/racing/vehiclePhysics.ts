import type { VehicleHandling } from './vehicleHandling';

export const LATERAL_MIN = -0.2;
export const LATERAL_MAX = 2.2;
export const PHYSICS_STEP = 1 / 120;
export const MAX_FRAME_DT = 0.05;

export const DRIFT_CAP_REDUCTION = 0.72;
const STEER_SMOOTH_TAU = 0.05;
const WALL_BOUNCE = 0.25;
const ASSIST_STIFFNESS = 150;

export interface VehicleState {
  x: number;
  v: number;
  steer: number;
  wall: -1 | 0 | 1;
  wallImpact: number;
}

export interface StepContext {
  handling: VehicleHandling;
  surfaceGrip: number;
  speedFactor: number;
  lateralForce?: number;
  slide?: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function createVehicleState(x = 1): VehicleState {
  return { x, v: 0, steer: 0, wall: 0, wallImpact: 0 };
}

export function resetVehicleState(s: VehicleState, x = 1): void {
  s.x = x;
  s.v = 0;
  s.steer = 0;
  s.wall = 0;
  s.wallImpact = 0;
}

export function speedSteerFactor(speed: number, cruise: number, handling: VehicleHandling): number {
  const n = clamp(speed / Math.max(1, cruise), 0, 1);
  return handling.idleSteer + (1 - handling.idleSteer) * n;
}

function applyBounds(s: VehicleState): void {
  if (s.x < LATERAL_MIN) {
    s.x = LATERAL_MIN;
    if (s.v < 0) {
      s.wallImpact = Math.max(s.wallImpact, -s.v);
      s.v = -s.v * WALL_BOUNCE;
    }
    s.wall = -1;
  } else if (s.x > LATERAL_MAX) {
    s.x = LATERAL_MAX;
    if (s.v > 0) {
      s.wallImpact = Math.max(s.wallImpact, s.v);
      s.v = -s.v * WALL_BOUNCE;
    }
    s.wall = 1;
  }
}

export function stepAnalog(s: VehicleState, input: number, ctx: StepContext, dt: number): void {
  const h = ctx.handling;
  const surface = clamp(ctx.surfaceGrip, 0.2, 1);
  const power = h.steerPower * ctx.speedFactor * h.grip * surface;
  const damping = h.damping * (0.5 + 0.5 * surface) * (1 - 0.3 * clamp(ctx.slide ?? 0, 0, 1));
  const target = clamp(input, -1, 1);
  const force = ctx.lateralForce ?? 0;
  const cap = h.maxLateralSpeed * (1 - DRIFT_CAP_REDUCTION * clamp(ctx.slide ?? 0, 0, 1));
  let rem = clamp(dt, 0, MAX_FRAME_DT);
  s.wall = 0;
  s.wallImpact = 0;
  while (rem > 1e-9) {
    const step = Math.min(PHYSICS_STEP, rem);
    rem -= step;
    s.steer += (target - s.steer) * (1 - Math.exp(-step / STEER_SMOOTH_TAU));
    s.v += (power * s.steer + force - damping * s.v) * step;
    s.v = clamp(s.v, -cap, cap);
    s.x += s.v * step;
    applyBounds(s);
  }
}

export function stepAssist(s: VehicleState, targetLane: number, ctx: StepContext, dt: number): void {
  const h = ctx.handling;
  const surface = clamp(ctx.surfaceGrip, 0.2, 1);
  const k = ASSIST_STIFFNESS * h.assistStiffness * (0.55 + 0.45 * surface);
  const c = 2 * Math.sqrt(k) * h.assistDamping;
  let rem = clamp(dt, 0, MAX_FRAME_DT);
  s.wall = 0;
  s.wallImpact = 0;
  while (rem > 1e-9) {
    const step = Math.min(PHYSICS_STEP, rem);
    rem -= step;
    s.steer *= Math.exp(-step / STEER_SMOOTH_TAU);
    s.v += (k * (targetLane - s.x) - c * s.v) * step;
    s.x += s.v * step;
    applyBounds(s);
  }
  if (Math.abs(targetLane - s.x) < 0.002 && Math.abs(s.v) < 0.02) {
    s.x = targetLane;
    s.v = 0;
  }
}
