import * as Phaser from 'phaser';
import { KART_CLASSES, type KartClass } from '../config/vehicles';
import { FixedStepper, createKart, stepKart, type KartPhysicsState } from '../kart/kartPhysics';
import { LapSystem, buildTrack, type Track, type TrackDefinition } from '../track/trackPath';
import { worldToScreen } from '../core/isoProjection';
import type { InputState } from '../controls/inputState';
import type { HudSnapshot, KartGameCallbacks, RaceResult } from '../core/GameEvents';

export interface RaceSceneData {
  track: TrackDefinition;
  kartClass: KartClass;
  input: InputState;
  callbacks: KartGameCallbacks;
  reducedMotion: boolean;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  color: number;
  size: number;
}

const COUNTDOWN = 3;
const MAX_PARTICLES = 70;
const TIER_COLORS = [0xe5e7eb, 0x38bdf8, 0xfb923c, 0xc084fc];

function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RaceScene extends Phaser.Scene {
  private data0!: RaceSceneData;
  private track!: Track;
  private kart!: KartPhysicsState;
  private prev!: KartPhysicsState;
  private lap!: LapSystem;
  private stepper = new FixedStepper();
  private kartGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private particles: Particle[] = [];
  private raceTime = 0;
  private countdown = COUNTDOWN;
  private phase: HudSnapshot['phase'] = 'countdown';
  private paused = false;
  private hudAcc = 0;
  private camX = 0;
  private camY = 0;
  private topSpeed = 0;
  private collisions = 0;
  private drifts = 0;
  private wasDrifting = false;
  private lastTier = 0;
  private lapStartTime = 0;
  private result: RaceResult | null = null;
  private shakeCool = 0;

  constructor() {
    super('RaceScene');
  }

  init(data: RaceSceneData): void {
    this.data0 = data;
  }

  create(): void {
    this.track = buildTrack(this.data0.track);
    this.cameras.main.setBackgroundColor(0x7cc36a);
    const g = this.add.graphics().setDepth(0);
    this.drawTrack(g);
    this.kartGfx = this.add.graphics().setDepth(5);
    this.fxGfx = this.add.graphics().setDepth(6);
    this.resetRace();
    this.scale.on('resize', this.onResize, this);
    this.onResize();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', this.onResize, this));
  }

  private onResize(): void {
    const cam = this.cameras.main;
    const base = Math.min(cam.width, cam.height) / 620;
    cam.setZoom(Math.max(0.45, Math.min(1.3, base)));
  }

  resetRace(): void {
    const t = this.track;
    const start = t.pointAt(t.length - t.def.startOffset);
    this.kart = createKart(start.x, start.y, Math.atan2(start.ty, start.tx));
    this.prev = { ...this.kart };
    this.lap = new LapSystem(t, start.s);
    this.stepper.reset();
    this.raceTime = 0;
    this.countdown = COUNTDOWN;
    this.phase = 'countdown';
    this.topSpeed = 0;
    this.collisions = 0;
    this.drifts = 0;
    this.wasDrifting = false;
    this.lastTier = 0;
    this.lapStartTime = 0;
    this.result = null;
    this.particles.length = 0;
    const s = worldToScreen(this.kart.x, this.kart.y);
    this.camX = s.sx;
    this.camY = s.sy;
    this.cameras.main.centerOn(this.camX, this.camY);
  }

  setPaused(p: boolean): void {
    this.paused = p;
    if (p) this.data0.input.releaseAll();
  }

  private poly(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, color: number, alpha = 1): void {
    g.fillStyle(color, alpha);
    g.beginPath();
    pts.forEach((p, i) => {
      const s = worldToScreen(p[0], p[1]);
      if (i === 0) g.moveTo(s.sx, s.sy);
      else g.lineTo(s.sx, s.sy);
    });
    g.closePath();
    g.fillPath();
  }

  private face(g: Phaser.GameObjects.Graphics, pts: Array<{ sx: number; sy: number }>): void {
    g.beginPath();
    pts.forEach((p, i) => (i === 0 ? g.moveTo(p.sx, p.sy) : g.lineTo(p.sx, p.sy)));
    g.closePath();
    g.fillPath();
  }

  private drawTrack(g: Phaser.GameObjects.Graphics): void {
    const t = this.track;
    const pts = t.points;
    const m = pts.length;
    const half = t.def.halfWidth;
    const curb = 16;
    const rnd = mulberry(7);

    const trees: Array<{ x: number; y: number; h: number; c: number }> = [];
    for (let i = 0; i < 520 && trees.length < 260; i++) {
      const p = pts[Math.floor(rnd() * m)];
      const side = rnd() < 0.5 ? -1 : 1;
      const off = half + 90 + rnd() * 700;
      const x = p.x + p.nx * side * off + (rnd() - 0.5) * 120;
      const y = p.y + p.ny * side * off + (rnd() - 0.5) * 120;
      const q = t.query(x, y);
      if (Math.abs(q.d) < half + 70) continue;
      trees.push({ x, y, h: 50 + rnd() * 50, c: rnd() < 0.5 ? 0x2f8f46 : 0x3aa655 });
    }

    for (let i = 0; i < m; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % m];
      const road: Array<[number, number]> = [
        [a.x + a.nx * half, a.y + a.ny * half],
        [b.x + b.nx * half, b.y + b.ny * half],
        [b.x - b.nx * half, b.y - b.ny * half],
        [a.x - a.nx * half, a.y - a.ny * half],
      ];
      this.poly(g, road, i % 2 ? 0x4b5563 : 0x475160);
      const red = Math.floor(i / 3) % 2 === 0;
      for (const side of [1, -1]) {
        const c: Array<[number, number]> = [
          [a.x + a.nx * side * half, a.y + a.ny * side * half],
          [b.x + b.nx * side * half, b.y + b.ny * side * half],
          [b.x + b.nx * side * (half + curb), b.y + b.ny * side * (half + curb)],
          [a.x + a.nx * side * (half + curb), a.y + a.ny * side * (half + curb)],
        ];
        this.poly(g, c, red ? 0xdc2626 : 0xf8fafc);
      }
      if (i % 4 < 2) {
        const w = 4;
        const dash: Array<[number, number]> = [
          [a.x + a.nx * w, a.y + a.ny * w], [b.x + b.nx * w, b.y + b.ny * w],
          [b.x - b.nx * w, b.y - b.ny * w], [a.x - a.nx * w, a.y - a.ny * w],
        ];
        this.poly(g, dash, 0xf8fafc, 0.85);
      }
    }

    const s0 = t.pointAt(0);
    const cols = 10;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        const u0 = -half + (2 * half * c) / cols;
        const u1 = -half + (2 * half * (c + 1)) / cols;
        const l0 = r * 14;
        const l1 = l0 + 14;
        const q: Array<[number, number]> = [
          [s0.x + s0.nx * u0 + s0.tx * l0, s0.y + s0.ny * u0 + s0.ty * l0],
          [s0.x + s0.nx * u1 + s0.tx * l0, s0.y + s0.ny * u1 + s0.ty * l0],
          [s0.x + s0.nx * u1 + s0.tx * l1, s0.y + s0.ny * u1 + s0.ty * l1],
          [s0.x + s0.nx * u0 + s0.tx * l1, s0.y + s0.ny * u0 + s0.ty * l1],
        ];
        this.poly(g, q, (c + r) % 2 ? 0x111827 : 0xf8fafc);
      }
    }

    trees.sort((p, q) => worldToScreen(p.x, p.y).sy - worldToScreen(q.x, q.y).sy);
    for (const tr of trees) {
      const s = worldToScreen(tr.x, tr.y);
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(s.sx, s.sy, 46, 22);
      g.fillStyle(0x7c4a2b, 1);
      g.fillRect(s.sx - 4, s.sy - 18, 8, 18);
      g.fillStyle(tr.c, 1);
      g.fillTriangle(s.sx - 26, s.sy - 14, s.sx + 26, s.sy - 14, s.sx, s.sy - 14 - tr.h * 0.8);
      g.fillTriangle(s.sx - 20, s.sy - 14 - tr.h * 0.4, s.sx + 20, s.sy - 14 - tr.h * 0.4, s.sx, s.sy - 14 - tr.h);
    }
  }

  private spawn(p: Omit<Particle, 'life'> & { life?: number }): void {
    if (this.data0.reducedMotion) return;
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push({ ...p, life: p.max });
  }

  private emit(k: KartPhysicsState, dt: number): void {
    const rx = k.x - Math.cos(k.heading) * 20;
    const ry = k.y - Math.sin(k.heading) * 20;
    if (k.drifting && Math.random() < 0.7) {
      const side = k.driftDir;
      const px = rx + -Math.sin(k.heading) * side * -10;
      const py = ry + Math.cos(k.heading) * side * -10;
      this.spawn({ x: px, y: py, z: 4, vx: -k.vx * 0.1 + (Math.random() - 0.5) * 30, vy: -k.vy * 0.1 + (Math.random() - 0.5) * 30, vz: 20 + Math.random() * 20, max: 0.5, color: k.driftTier > 0 ? TIER_COLORS[k.driftTier] : 0xd1d5db, size: k.driftTier > 0 ? 4 : 7 });
    }
    if (k.boostTimer > 0) {
      this.spawn({ x: rx, y: ry, z: 6, vx: -Math.cos(k.heading) * 160 + (Math.random() - 0.5) * 40, vy: -Math.sin(k.heading) * 160 + (Math.random() - 0.5) * 40, vz: 10, max: 0.35, color: Math.random() < 0.5 ? 0xfb923c : 0xfde047, size: 6 });
    }
    void dt;
  }

  private snapshot(): HudSnapshot {
    const k = this.kart;
    const best = this.lap.lapTimes.length ? Math.min(...this.lap.lapTimes) : 0;
    return {
      phase: this.phase,
      countdown: Math.max(0, Math.ceil(this.countdown)),
      speed: k.speed,
      topSpeed: KART_CLASSES[this.data0.kartClass].topSpeed,
      lap: Math.min(this.lap.lap + 1, this.lap.laps),
      laps: this.lap.laps,
      time: this.raceTime,
      lapTime: this.raceTime - this.lapStartTime,
      turboEnergy: k.turboEnergy,
      boosting: k.boostTimer > 0,
      drifting: k.drifting,
      driftTier: k.driftTier,
      checkpoint: this.lap.nextCheckpoint,
      checkpoints: this.lap.checkpoints.length,
      bestLap: best,
    };
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    const cb = this.data0.callbacks;
    if (!this.paused) {
      const cfg = KART_CLASSES[this.data0.kartClass];
      if (this.phase === 'countdown') {
        this.countdown -= dt;
        if (this.countdown <= 0) {
          this.phase = 'racing';
          cb.onEvent({ type: 'race:started', sessionId: String(Date.now()) });
        }
      }
      const live = this.phase !== 'countdown';
      this.stepper.advance(dt, step => {
        this.prev = { ...this.kart };
        const input = this.phase === 'racing' ? this.data0.input.read() : { steer: 0, throttle: 0, brake: this.phase === 'finished' ? 0.4 : 0, drift: false, turbo: false };
        const before = this.kart.collideTimer;
        stepKart(this.kart, input, cfg, this.track, step);
        if (this.kart.collideTimer > before && before === 0) this.collisions++;
        if (this.wasDrifting && !this.kart.drifting && this.lastTier > 0 && this.kart.turboEnergy > 0) this.drifts++;
        this.wasDrifting = this.kart.drifting;
        this.lastTier = this.kart.driftTier;
        this.topSpeed = Math.max(this.topSpeed, this.kart.speed);
        if (live && this.phase === 'racing') {
          this.raceTime += step;
          const q = this.track.query(this.kart.x, this.kart.y);
          for (const e of this.lap.update(q.s, this.raceTime)) {
            if (e.type === 'checkpoint') cb.onEvent({ type: 'race:checkpoint', checkpointId: `${e.lap}-${e.index}` });
            else if (e.type === 'lap') {
              this.lapStartTime = this.raceTime;
              cb.onEvent({ type: 'race:lap', lap: e.lap });
            } else if (e.type === 'finish') {
              this.phase = 'finished';
              const times = this.lap.lapTimes;
              this.result = { totalTime: this.raceTime, lapTimes: [...times], bestLap: Math.min(...times), topSpeed: this.topSpeed, collisions: this.collisions, driftsCompleted: this.drifts, kartClass: this.data0.kartClass };
              cb.onEvent({ type: 'race:finished', result: this.result });
            }
          }
        }
      });
      this.emit(this.kart, dt);
      for (const p of this.particles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      this.particles = this.particles.filter(p => p.life > 0);
      if (this.shakeCool > 0) this.shakeCool -= dt;
      if (this.kart.lastImpact > 160 && this.shakeCool <= 0 && !this.data0.reducedMotion) {
        this.cameras.main.shake(110, 0.004);
        this.shakeCool = 0.5;
      }
    }
    this.render(dt);
    this.hudAcc += dt;
    if (this.hudAcc >= 0.1) {
      this.hudAcc = 0;
      cb.onHud(this.snapshot());
    }
  }

  private lerpState(): { x: number; y: number; h: number } {
    const a = this.stepper.alpha;
    let dh = this.kart.heading - this.prev.heading;
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    return { x: this.prev.x + (this.kart.x - this.prev.x) * a, y: this.prev.y + (this.kart.y - this.prev.y) * a, h: this.prev.heading + dh * a };
  }

  private render(dt: number): void {
    const cam = this.cameras.main;
    const st = this.lerpState();
    const k = this.kart;
    const look = this.data0.reducedMotion ? 0 : 0.28;
    const target = worldToScreen(st.x + k.vx * look, st.y + k.vy * look);
    const f = 1 - Math.exp(-6 * dt);
    this.camX += (target.sx - this.camX) * f;
    this.camY += (target.sy - this.camY) * f;
    cam.centerOn(this.camX, this.camY);

    const g = this.kartGfx;
    g.clear();
    const cfg = KART_CLASSES[this.data0.kartClass];
    const L = cfg.radius * 1.35;
    const W = cfg.radius * 0.9;
    const cos = Math.cos(st.h);
    const sin = Math.sin(st.h);
    const corner = (u: number, v: number, z: number) => worldToScreen(st.x + cos * u - sin * v, st.y + sin * u + cos * v, z);
    const shadow = worldToScreen(st.x, st.y);
    g.fillStyle(0x000000, 0.28);
    g.fillEllipse(shadow.sx, shadow.sy + 2, L * 2.4, W * 1.9);

    const body = this.data0.kartClass === 'speed' ? 0xef4444 : this.data0.kartClass === 'heavy' ? 0x2563eb : 0xf59e0b;
    const dark = Phaser.Display.Color.ValueToColor(body).darken(30).color;
    const mid = Phaser.Display.Color.ValueToColor(body).darken(14).color;
    const H = 12;
    const base = [corner(L, -W, 0), corner(L, W, 0), corner(-L, W, 0), corner(-L, -W, 0)];
    const top = [corner(L, -W, H), corner(L, W, H), corner(-L, W, H), corner(-L, -W, H)];
    const faces: Array<{ pts: Array<{ sx: number; sy: number }>; color: number; y: number }> = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const p = [base[i], base[j], top[j], top[i]];
      faces.push({ pts: p, color: i % 2 ? dark : mid, y: (base[i].sy + base[j].sy) / 2 });
    }
    faces.sort((a, b) => a.y - b.y);
    for (const fc of faces) {
      g.fillStyle(fc.color, 1);
      this.face(g, fc.pts);
    }
    g.fillStyle(body, 1);
    this.face(g, top);
    const stripe = [corner(L, -W * 0.18, H + 0.5), corner(L, W * 0.18, H + 0.5), corner(-L, W * 0.18, H + 0.5), corner(-L, -W * 0.18, H + 0.5)];
    g.fillStyle(0xf8fafc, 1);
    this.face(g, stripe);
    for (const [u, v] of [[L * 0.7, -W - 3], [L * 0.7, W + 3], [-L * 0.7, -W - 3], [-L * 0.7, W + 3]] as Array<[number, number]>) {
      const w0 = corner(u - 5, v, 0);
      const w1 = corner(u + 5, v, 0);
      const w2 = corner(u + 5, v, 9);
      const w3 = corner(u - 5, v, 9);
      g.fillStyle(0x111827, 1);
      this.face(g, [w0, w1, w2, w3]);
    }
    const head = corner(-L * 0.1, 0, H + 9);
    g.fillStyle(0xe2e8f0, 1);
    g.fillCircle(head.sx, head.sy, 7);
    g.fillStyle(0x0f172a, 1);
    const visor = corner(L * 0.15, 0, H + 9);
    g.fillCircle(visor.sx, visor.sy, 3.2);

    const fx = this.fxGfx;
    fx.clear();
    for (const p of this.particles) {
      const s = worldToScreen(p.x, p.y, p.z);
      fx.fillStyle(p.color, Math.max(0, p.life / p.max) * 0.75);
      fx.fillCircle(s.sx, s.sy, p.size * (1.4 - p.life / p.max * 0.6));
    }

    const targetZoom = Math.max(0.45, Math.min(1.3, Math.min(cam.width, cam.height) / 620)) * (k.boostTimer > 0 && !this.data0.reducedMotion ? 0.93 : 1);
    cam.setZoom(cam.zoom + (targetZoom - cam.zoom) * (1 - Math.exp(-4 * dt)));
  }
}
