import type { KartHandling } from '../config/vehicles';
import type { Track } from '../track/trackPath';

export type KartState = 'idle' | 'accelerating' | 'braking' | 'turning' | 'drifting' | 'boosting' | 'airborne' | 'colliding' | 'recovering';

export interface KartInput {
  steer: number;
  throttle: number;
  brake: number;
  drift: boolean;
  turbo: boolean;
  item?: boolean;
}

export interface KartPhysicsState {
  x: number;
  y: number;
  heading: number;
  vx: number;
  vy: number;
  angularVelocity: number;
  speed: number;
  forwardSpeed: number;
  lateralVelocity: number;
  drifting: boolean;
  driftDir: number;
  driftCharge: number;
  driftTier: number;
  driftCombo: number;
  sinceDrift: number;
  turboEnergy: number;
  boostTimer: number;
  collideTimer: number;
  lastImpact: number;
  grounded: boolean;
  z: number;
  vz: number;
  onDirt: boolean;
  s: number;
  d: number;
  stuckTimer: number;
  needsRespawn: boolean;
  recoverTimer: number;
  slowTimer: number;
  shield: boolean;
  state: KartState;
}

export const DRIFT_TIERS = [0.8, 1.8, 3.2];
export const DRIFT_ENERGY = [0, 0.25, 0.5, 0.9];
export const DRIFT_MIN_SPEED = 0.35;
export const NEUTRAL_INPUT: KartInput = { steer: 0, throttle: 0, brake: 0, drift: false, turbo: false };
export const FIXED_DT = 1 / 60;
export const MAX_FRAME = 0.1;
export const GRAVITY = 900;
export const JUMP_MIN_SPEED = 180;
export const DIRT_SPEED = 0.62;
export const STUCK_SECONDS = 2.5;

export function createKart(x: number, y: number, heading: number): KartPhysicsState {
  return {
    x, y, heading, vx: 0, vy: 0, angularVelocity: 0, speed: 0, forwardSpeed: 0, lateralVelocity: 0,
    drifting: false, driftDir: 0, driftCharge: 0, driftTier: 0, driftCombo: 0, sinceDrift: 99,
    turboEnergy: 0, boostTimer: 0, collideTimer: 0, lastImpact: 0, grounded: true, z: 0, vz: 0, onDirt: false,
    s: 0, d: 0, stuckTimer: 0, needsRespawn: false, recoverTimer: 0, slowTimer: 0, shield: false, state: 'idle',
  };
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

function endDrift(k: KartPhysicsState, success: boolean): void {
  if (!k.drifting) return;
  const tier = k.driftTier;
  if (success && tier > 0) {
    const combo = k.sinceDrift < 2.5 ? Math.min(3, k.driftCombo + 1) : 0;
    k.driftCombo = combo;
    k.turboEnergy = Math.min(1, k.turboEnergy + DRIFT_ENERGY[tier] * (1 + 0.15 * combo));
    k.sinceDrift = 0;
  } else {
    k.driftCombo = 0;
  }
  k.drifting = false;
  k.driftDir = 0;
  k.driftCharge = 0;
  k.driftTier = 0;
}

export function stepKart(k: KartPhysicsState, input: KartInput, cfg: KartHandling, track: Track, dtIn: number): void {
  const dt = clamp(dtIn, 0, MAX_FRAME);
  if (dt === 0) return;
  const steerIn = clamp(input.steer, -1, 1);
  const throttle = clamp(input.throttle, 0, 1);
  const brake = clamp(input.brake, 0, 1);

  k.sinceDrift += dt;
  k.collideTimer = Math.max(0, k.collideTimer - dt);

  if (input.turbo && k.turboEnergy > 0.05 && k.boostTimer <= 0 && !k.drifting) {
    k.boostTimer = k.turboEnergy * cfg.boostDuration;
    k.turboEnergy = 0;
  }
  const boosting = k.boostTimer > 0;
  if (boosting) k.boostTimer = Math.max(0, k.boostTimer - dt);
  let top = cfg.topSpeed * (boosting ? cfg.boostMult : 1);
  if (k.slowTimer > 0) {
    k.slowTimer = Math.max(0, k.slowTimer - dt);
    top *= 0.45;
  }
  if (k.onDirt && !boosting && k.grounded) top = Math.min(top, cfg.topSpeed * DIRT_SPEED);
  k.recoverTimer = Math.max(0, k.recoverTimer - dt);

  let fx = Math.cos(k.heading);
  let fy = Math.sin(k.heading);
  let vF = k.vx * fx + k.vy * fy;

  if (!k.grounded) {
    vF -= vF * 0.05 * dt;
  } else if (throttle > 0) {
    const room = clamp(1 - vF / top, 0, 1);
    vF += cfg.accel * (boosting ? 2.4 : 1) * throttle * room * dt;
  } else {
    vF -= vF * cfg.drag * dt;
  }
  if (boosting && throttle === 0) vF = Math.min(top, vF + cfg.accel * 1.2 * dt);
  if (brake > 0 && k.grounded) {
    if (vF > 4) vF = Math.max(0, vF - cfg.brake * brake * dt);
    else vF = Math.max(-cfg.topSpeed * 0.3, vF - cfg.accel * 0.6 * brake * dt);
  }
  if (vF > top) vF -= (vF - top) * Math.min(1, 1.6 * dt);

  const rx0 = -fy;
  const ry0 = fx;
  const vL0 = k.vx * rx0 + k.vy * ry0;
  k.vx = fx * vF + rx0 * vL0;
  k.vy = fy * vF + ry0 * vL0;

  const canStart = k.grounded && input.drift && !k.drifting && vF > cfg.topSpeed * DRIFT_MIN_SPEED && Math.abs(steerIn) > 0.25 && k.collideTimer === 0;
  if (canStart) {
    k.drifting = true;
    k.driftDir = steerIn > 0 ? 1 : -1;
    k.driftCharge = 0;
    k.driftTier = 0;
  }
  if (k.drifting) {
    const keep = input.drift && vF > cfg.topSpeed * (DRIFT_MIN_SPEED - 0.1) && k.collideTimer === 0;
    if (keep) {
      const align = 0.7 + 0.6 * clamp(steerIn * k.driftDir, 0, 1);
      k.driftCharge += dt * align;
      let tier = 0;
      for (let i = 0; i < DRIFT_TIERS.length; i++) if (k.driftCharge >= DRIFT_TIERS[i]) tier = i + 1;
      k.driftTier = tier;
    } else {
      endDrift(k, input.drift === false && k.collideTimer === 0);
    }
  }

  const speedFrac = clamp(Math.abs(vF) / top, 0, 1);
  const lowSpeed = clamp(Math.abs(vF) / (cfg.topSpeed * 0.3), 0, 1);
  const authority = lowSpeed * (1 - 0.3 * speedFrac);
  const dir = vF >= 0 ? 1 : -1;
  let yawTarget: number;
  if (k.drifting) {
    // Masuk drift bertahap (tidak langsung membanting); counter-steer melawan arah drift meluruskan kart.
    const masuk = 0.4 + 0.6 * clamp(k.driftCharge / 0.3, 0, 1);
    yawTarget = k.driftDir * cfg.steer * authority * (0.95 + 0.6 * clamp(steerIn * k.driftDir, -1, 1)) * 0.7 * masuk;
  } else {
    yawTarget = steerIn * cfg.steer * authority * dir * (k.grounded ? 1 : cfg.airControl);
  }
  k.angularVelocity += (yawTarget - k.angularVelocity) * (1 - Math.exp(-cfg.steerResponse * dt));
  k.heading += k.angularVelocity * dt;

  fx = Math.cos(k.heading);
  fy = Math.sin(k.heading);
  const rx = -fy;
  const ry = fx;
  vF = k.vx * fx + k.vy * fy;
  let vL = k.vx * rx + k.vy * ry;
  const vL1 = k.grounded ? vL * Math.exp(-(k.drifting ? cfg.driftGrip : cfg.grip) * dt) : vL;
  vF += Math.sign(vF || 1) * Math.abs(vL - vL1) * (k.drifting ? 0.7 : 0.6);
  vL = vL1;
  k.vx = fx * vF + rx * vL;
  k.vy = fy * vF + ry * vL;

  const sp = Math.hypot(k.vx, k.vy);
  if (sp > top) {
    const f = 1 - Math.min(1, 4 * dt) * (1 - top / sp);
    k.vx *= f;
    k.vy *= f;
  }

  k.x += k.vx * dt;
  k.y += k.vy * dt;

  if (k.grounded && vF > JUMP_MIN_SPEED && Math.abs(k.d) < track.def.halfWidth && track.rampAt(k.s)) {
    k.grounded = false;
    k.vz = 300 + vF * 0.2;
    k.z = 0.01;
    if (k.drifting) endDrift(k, false);
  }
  if (!k.grounded) {
    k.z += k.vz * dt;
    k.vz -= GRAVITY * dt;
    if (k.z <= 0) {
      k.z = 0;
      k.vz = 0;
      k.grounded = true;
    }
  }

  const q = track.query(k.x, k.y);
  k.s = q.s;
  k.d = q.d;
  const sideNow = q.d > 0 ? 1 : -1;
  const limit = track.limit(q.s, sideNow) - cfg.radius;
  k.onDirt = Math.abs(q.d) > q.half - 4;
  k.lastImpact = 0;
  if (Math.abs(q.d) > limit) {
    const side = sideNow;
    k.x = q.cx + q.nx * side * limit;
    k.y = q.cy + q.ny * side * limit;
    const inx = -q.nx * side;
    const iny = -q.ny * side;
    const vn = k.vx * inx + k.vy * iny;
    if (vn < 0) {
      const e = 0.3;
      k.vx -= (1 + e) * vn * inx;
      k.vy -= (1 + e) * vn * iny;
      const hit = -vn;
      const loss = clamp((hit / cfg.topSpeed) * 0.5 / cfg.weight, 0, 0.4);
      k.vx *= 1 - loss;
      k.vy *= 1 - loss;
      k.lastImpact = hit;
      if (hit > 40) k.collideTimer = 0.25;
      if (k.drifting) endDrift(k, false);
    }
  }

  k.speed = Math.hypot(k.vx, k.vy);
  k.forwardSpeed = k.vx * Math.cos(k.heading) + k.vy * Math.sin(k.heading);
  k.lateralVelocity = k.vx * -Math.sin(k.heading) + k.vy * Math.cos(k.heading);

  const wrong = k.grounded && k.speed < 90 && Math.cos(k.heading) * q.tx + Math.sin(k.heading) * q.ty < -0.5;
  const stalled = k.grounded && throttle > 0.5 && k.speed < 25;
  if (stalled || wrong) k.stuckTimer += dt;
  else k.stuckTimer = Math.max(0, k.stuckTimer - dt * 2);
  if (k.stuckTimer > STUCK_SECONDS) k.needsRespawn = true;

  if (!k.grounded) k.state = 'airborne';
  else if (k.recoverTimer > 0) k.state = 'recovering';
  else if (k.collideTimer > 0) k.state = 'colliding';
  else if (k.drifting) k.state = 'drifting';
  else if (k.boostTimer > 0) k.state = 'boosting';
  else if (brake > 0 && k.forwardSpeed > 4) k.state = 'braking';
  else if (Math.abs(steerIn) > 0.2 && k.speed > 30) k.state = 'turning';
  else if (throttle > 0) k.state = 'accelerating';
  else k.state = 'idle';
}

export function respawnKart(k: KartPhysicsState, track: Track): void {
  const p = track.pointAt(k.s);
  k.x = p.x;
  k.y = p.y;
  k.heading = Math.atan2(p.ty, p.tx);
  k.vx = 0;
  k.vy = 0;
  k.angularVelocity = 0;
  k.speed = 0;
  k.forwardSpeed = 0;
  k.lateralVelocity = 0;
  k.drifting = false;
  k.driftDir = 0;
  k.driftCharge = 0;
  k.driftTier = 0;
  k.boostTimer = 0;
  k.collideTimer = 0;
  k.z = 0;
  k.vz = 0;
  k.grounded = true;
  k.onDirt = false;
  k.slowTimer = 0;
  k.stuckTimer = 0;
  k.needsRespawn = false;
  k.recoverTimer = 1.2;
  k.d = 0;
}

export class FixedStepper {
  private acc = 0;
  alpha = 0;
  constructor(private readonly step = FIXED_DT, private readonly maxSteps = 6) {}

  advance(frameDt: number, run: (dt: number) => void): number {
    this.acc += clamp(frameDt, 0, MAX_FRAME);
    let n = 0;
    while (this.acc >= this.step && n < this.maxSteps) {
      run(this.step);
      this.acc -= this.step;
      n++;
    }
    if (n === this.maxSteps) this.acc = 0;
    this.alpha = this.acc / this.step;
    return n;
  }

  reset(): void {
    this.acc = 0;
    this.alpha = 0;
  }
}
