export const STICK_DEAD_ZONE = 0.12;
export const STICK_CURVE = 1.35;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function applyDeadZone(raw: number, deadZone = STICK_DEAD_ZONE): number {
  const v = clamp(Number.isFinite(raw) ? raw : 0, -1, 1);
  const a = Math.abs(v);
  if (a <= deadZone) return 0;
  return Math.sign(v) * ((a - deadZone) / (1 - deadZone));
}

export function analogSteer(raw: number, sensitivity = 1): number {
  const v = applyDeadZone(raw);
  if (v === 0) return 0;
  return clamp(Math.sign(v) * Math.pow(Math.abs(v), STICK_CURVE) * sensitivity, -1, 1);
}
