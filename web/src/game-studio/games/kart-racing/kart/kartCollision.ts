import type { KartPhysicsState } from './kartPhysics';

export interface CollisionBody {
  k: KartPhysicsState;
  radius: number;
  weight: number;
}

export function resolveKartCollision(a: CollisionBody, b: CollisionBody): number {
  if (a.k.z > 10 || b.k.z > 10) return 0;
  let dx = b.k.x - a.k.x;
  let dy = b.k.y - a.k.y;
  const dist = Math.hypot(dx, dy);
  const min = a.radius + b.radius;
  if (dist >= min) return 0;
  if (dist < 1e-6) {
    dx = 1;
    dy = 0;
  } else {
    dx /= dist;
    dy /= dist;
  }
  const nx = dx;
  const ny = dy;
  const overlap = min - dist;
  const total = a.weight + b.weight;
  a.k.x -= nx * overlap * (b.weight / total);
  a.k.y -= ny * overlap * (b.weight / total);
  b.k.x += nx * overlap * (a.weight / total);
  b.k.y += ny * overlap * (a.weight / total);
  const rvx = b.k.vx - a.k.vx;
  const rvy = b.k.vy - a.k.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const e = 0.45;
  const j = (-(1 + e) * vn) / (1 / a.weight + 1 / b.weight);
  a.k.vx -= (j * nx) / a.weight;
  a.k.vy -= (j * ny) / a.weight;
  b.k.vx += (j * nx) / b.weight;
  b.k.vy += (j * ny) / b.weight;
  return -vn;
}
