import type { KartInput, KartPhysicsState } from '../kart/kartPhysics';
import type { KartHandling } from '../config/vehicles';
import type { Track } from '../track/trackPath';

const jepit = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const sudut = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export function lajuTikungan(track: Track, s: number, laju: number, steer: number): number {
  let aman = Infinity;
  const jauh = 60 + laju * 0.55;
  for (let d = 0; d <= jauh; d += 40) {
    const a = track.pointAt(s + d);
    const b = track.pointAt(s + d + 60);
    const belok = Math.abs(sudut(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx)));
    if (belok > 0.02) aman = Math.min(aman, (60 / belok) * steer * 0.86 + d * 0.55);
  }
  return aman;
}

export function bantuKemudi(input: KartInput, k: KartPhysicsState, cfg: KartHandling, track: Track, lvl: number): KartInput {
  if (lvl <= 0 || !k.grounded || k.drifting) return input;
  const q = track.query(k.x, k.y);
  const tepi = Math.max(1, track.limit(q.s, Math.sign(q.d) || 1));
  let ramp = false;
  for (let d = 0; d <= 240; d += 60) ramp = ramp || track.rampAt(q.s + d);
  const depan = track.pointAt(q.s + (ramp ? 330 : 90 + k.speed * 0.25));
  const jalur = ramp ? 0 : q.d * 0.2;
  const err = sudut(Math.atan2(depan.y + depan.ny * jalur - k.y, depan.x + depan.nx * jalur - k.x) - k.heading);
  const help = jepit(err * 3.5, -1, 1) * lvl;
  const dekat = jepit((Math.abs(q.d) / tepi - 0.4) / 0.35, 0, 1);
  const keluar = input.steer * q.d > 0;
  const kuat = Math.min(1, Math.abs(input.steer));
  const miring = sudut(k.heading - Math.atan2(q.ty, q.tx));
  const lebihan = input.steer * miring > 0 ? jepit((Math.abs(miring) - 0.15) / 0.35, 0, 1) * lvl : 0;
  const pemain = (1 - lebihan) * (keluar ? input.steer * (1 - 0.85 * dekat * lvl) : input.steer);
  const steer = jepit(pemain + help * (1 - kuat * (1 - lebihan) * (keluar ? 1 - 0.8 * dekat : 0.9)), -1, 1);
  if (input.brake > 0 || k.boostTimer > 0) return { ...input, steer };
  const lebih = k.speed / lajuTikungan(track, q.s, k.speed, cfg.steer);
  return { ...input, steer, throttle: lebih > 1 ? 0 : input.throttle, brake: lebih > 1.12 ? jepit((lebih - 1.12) * 3, 0, 0.6) * lvl : 0 };
}
