import * as Phaser from 'phaser';
import { RivalController, RIVALS, type RivalPersonality } from '../ai/RivalController';
import { KART_CLASSES, type KartClass, type KartHandling } from '../config/vehicles';
import { DIFFICULTY_PROFILES, type KartDifficulty } from '../config/difficulty';
import { FixedStepper, createKart, respawnKart, stepKart, type KartInput, type KartPhysicsState } from '../kart/kartPhysics';
import { resolveKartCollision } from '../kart/kartCollision';
import { ItemSystem, rollItem, type ItemKind } from '../items/ItemSystem';
import { GateTracker } from '../learning/KnowledgeGate';
import { LapSystem, buildTrack, type Track, type TrackDefinition } from '../track/trackPath';
import { worldToScreen } from '../core/isoProjection';
import { drawNusantaraBridge, drawNusantaraLandmarks, drawNusantaraWaterCrossing } from '../track/NusantaraEnvironment';
import { SPRITE_BASE, SPRITE_FRAME, spriteFrame } from '../config/sprites';
import { KARAKTER, sheetRival, type KarakterId } from '../config/karakter';
import type { InputState } from '../controls/inputState';
import type { ChallengeOutcome, HudSnapshot, KartGameCallbacks, RaceMode, RaceResult, Standing } from '../core/GameEvents';

export interface RaceSceneData {
  track: TrackDefinition;
  karakter: KarakterId;
  dpr?: number;
  input: InputState;
  callbacks: KartGameCallbacks;
  reducedMotion: boolean;
  mode: RaceMode;
  difficulty: KartDifficulty;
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

interface Racer {
  id: number;
  name: string;
  isPlayer: boolean;
  color: number;
  sheet: string;
  sprite: Phaser.GameObjects.Image | null;
  shade: Phaser.GameObjects.Image | null;
  baseCfg: KartHandling;
  cfg: KartHandling;
  k: KartPhysicsState;
  prev: KartPhysicsState;
  lap: LapSystem;
  ctl: RivalController | null;
  item: ItemKind | null;
  finishTime: number;
  lastInShortcut: boolean;
  obstacleCooldown: number;
}

const COUNTDOWN = 3;
const MAX_PARTICLES = 80;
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
  private racers: Racer[] = [];
  private player!: Racer;
  private items!: ItemSystem;
  private gates!: GateTracker;
  private stepper = new FixedStepper();
  private kartGfx!: Phaser.GameObjects.Graphics;
  private propGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private ambienceGfx!: Phaser.GameObjects.Graphics;
  private boxLabels: Phaser.GameObjects.Text[] = [];
  private particles: Particle[] = [];
  private rng: () => number = Math.random;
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
  private jumps = 0;
  private itemsUsed = 0;
  private shortcutsUsed = 0;
  private respawns = 0;
  private wasDrifting = false;
  private lastTier = 0;
  private lapStartTime = 0;
  private shakeCool = 0;
  private itemHeld = false;
  private pendingGate = '';
  private clock = 0;
  private result: RaceResult | null = null;

  constructor() {
    super('RaceScene');
  }

  init(data: RaceSceneData): void {
    this.data0 = data;
  }

  preload(): void {
    const sheets = new Set<string>([this.data0.karakter, ...sheetRival(this.data0.karakter)]);
    for (const name of sheets) this.load.spritesheet(`kart-${name}`, `${SPRITE_BASE}${name}.webp`, { frameWidth: SPRITE_FRAME, frameHeight: SPRITE_FRAME });
    this.load.image('kart-bayangan', `${SPRITE_BASE}bayangan.webp`);
  }

  create(): void {
    this.track = buildTrack(this.data0.track);
    this.items = new ItemSystem(this.track);
    this.cameras.main.setBackgroundColor(0x8bd8c2);
    const g = this.add.graphics().setDepth(0);
    this.propGfx = this.add.graphics().setDepth(3);
    this.drawTrack(g);
    this.kartGfx = this.add.graphics().setDepth(5.9);
    this.fxGfx = this.add.graphics().setDepth(6);
    this.ambienceGfx = this.add.graphics().setDepth(4.5);
    for (let i = 0; i < this.items.boxes.length; i++) {
      this.boxLabels.push(this.add.text(0, 0, '?', { fontFamily: 'sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#f97316' }).setOrigin(0.5).setDepth(4));
    }
    this.gates = new GateTracker(this.data0.mode === 'knowledge' ? this.track.def.knowledgeGates : [], this.track.length, this.track.def.laps);
    this.resetRace();
    this.scale.on('resize', this.onResize, this);
    this.onResize();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', this.onResize, this));
  }

  private onResize(): void {
    const cam = this.cameras.main;
    const dpr = this.data0.dpr || 1;
    const base = Math.min(cam.width, cam.height) / dpr / 620;
    cam.setZoom(Math.max(0.45, Math.min(1.3, base)) * dpr);
  }

  private makeRacer(id: number, name: string, isPlayer: boolean, kartClass: KartClass, color: number, sheet: string, sBehind: number, lateral: number, pers?: RivalPersonality): Racer {
    const t = this.track;
    const base = KART_CLASSES[kartClass];
    const sStart = t.length - sBehind;
    const p = t.pointAt(sStart);
    const k = createKart(p.x + p.nx * lateral, p.y + p.ny * lateral, Math.atan2(p.ty, p.tx));
    k.s = sStart;
    return {
      id, name, isPlayer, color, sheet, sprite: null, shade: null, baseCfg: base, cfg: { ...base }, k, prev: { ...k },
      lap: new LapSystem(t, sStart),
      ctl: pers ? new RivalController(pers, t, this.data0.difficulty, 1000 + id * 31) : null,
      item: null, finishTime: 0, lastInShortcut: false, obstacleCooldown: 0,
    };
  }

  resetRace(): void {
    for (const r of this.racers ?? []) {
      r.sprite?.destroy();
      r.shade?.destroy();
    }
    const t = this.track;
    const off = t.def.startOffset;
    this.racers = [this.makeRacer(0, 'Kamu', true, KARAKTER[this.data0.karakter].kartClass, this.playerColor(), this.data0.karakter, off, 38)];
    const cast = sheetRival(this.data0.karakter);
    RIVALS.forEach((r, i) => this.racers.push(this.makeRacer(i + 1, r.name, false, r.kartClass, r.color, cast[i], off + 70 * (i + 1), i % 2 === 0 ? -38 : 38, r)));
    this.player = this.racers[0];
    this.items.reset();
    this.gates.reset();
    this.stepper.reset();
    this.rng = mulberry(Date.now() & 0xffff);
    this.raceTime = 0;
    this.countdown = COUNTDOWN;
    this.phase = 'countdown';
    this.topSpeed = 0;
    this.collisions = 0;
    this.drifts = 0;
    this.jumps = 0;
    this.itemsUsed = 0;
    this.shortcutsUsed = 0;
    this.respawns = 0;
    this.wasDrifting = false;
    this.lastTier = 0;
    this.lapStartTime = 0;
    this.itemHeld = false;
    this.pendingGate = '';
    this.result = null;
    this.particles.length = 0;
    const s = worldToScreen(this.player.k.x, this.player.k.y);
    this.camX = s.sx;
    this.camY = s.sy;
    this.cameras.main.centerOn(this.camX, this.camY);
  }

  private playerColor(): number {
    return KARAKTER[this.data0.karakter].kartClass === 'speed' ? 0xf97316 : KARAKTER[this.data0.karakter].kartClass === 'heavy' ? 0x22c55e : 0xf59e0b;
  }

  setPaused(p: boolean): void {
    this.paused = p;
    if (p) this.data0.input.releaseAll();
  }

  resolveChallenge(outcome: ChallengeOutcome): void {
    if (this.phase !== 'question') return;
    const k = this.player.k;
    if (outcome === 'correct') {
      k.turboEnergy = Math.min(1, k.turboEnergy + 0.5);
      k.boostTimer = Math.max(k.boostTimer, 1);
    } else if (outcome === 'recovered') {
      k.boostTimer = Math.max(k.boostTimer, 1.2);
    } else if (outcome === 'wrong') {
      k.slowTimer = 1.2;
      k.shield = false;
    }
    this.data0.callbacks.onEvent({ type: 'learning:result', challengeId: this.pendingGate, outcome });
    this.phase = 'racing';
    this.pendingGate = '';
  }

  private poly(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, color: number, alpha = 1, z = 0): void {
    g.fillStyle(color, alpha);
    g.beginPath();
    pts.forEach((p, i) => {
      const s = worldToScreen(p[0], p[1], z);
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
    for (let i = 0; i < 620 && trees.length < 260; i++) {
      const p = pts[Math.floor(rnd() * m)];
      const side = rnd() < 0.5 ? -1 : 1;
      const off = half + 90 + rnd() * 700;
      const x = p.x + p.nx * side * off + (rnd() - 0.5) * 120;
      const y = p.y + p.ny * side * off + (rnd() - 0.5) * 120;
      const q = t.query(x, y);
      if (Math.abs(q.d) < t.limit(q.s, q.d > 0 ? 1 : -1) + 80) continue;
      const palette = [0x247a45, 0x319b52, 0x46ad62, 0x1f6b50, 0x5ab85b];
      trees.push({ x, y, h: 55 + rnd() * 65, c: palette[Math.floor(rnd() * palette.length)] });
    }

    for (const sc of t.def.shortcuts) {
      const steps = 40;
      for (let i = 0; i < steps; i++) {
        const u0 = i / steps;
        const u1 = (i + 1) / steps;
        const e = (u: number) => sc.depth * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
        const a = t.pointAt(sc.s + sc.length * u0);
        const b = t.pointAt(sc.s + sc.length * u1);
        const w = sc.side;
        this.poly(g, [
          [a.x + a.nx * w * half, a.y + a.ny * w * half],
          [b.x + b.nx * w * half, b.y + b.ny * w * half],
          [b.x + b.nx * w * (half + e(u1)), b.y + b.ny * w * (half + e(u1))],
          [a.x + a.nx * w * (half + e(u0)), a.y + a.ny * w * (half + e(u0))],
        ], i % 2 ? 0xd6b36a : 0xcfa95e);
      }
    }

    const bridgeS = drawNusantaraWaterCrossing(g, t);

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
        const open = t.limit(a.s, side) > half + 1;
        if (open) continue;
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

    for (const r of t.def.ramps) {
      const stripes = 6;
      for (let i = 0; i < stripes; i++) {
        const a = t.pointAt(r.s + (r.length * i) / stripes);
        const b = t.pointAt(r.s + (r.length * (i + 1)) / stripes);
        const w = half - 14;
        this.poly(g, [
          [a.x + a.nx * w, a.y + a.ny * w], [b.x + b.nx * w, b.y + b.ny * w],
          [b.x - b.nx * w, b.y - b.ny * w], [a.x - a.nx * w, a.y - a.ny * w],
        ], i % 2 ? 0xfacc15 : 0x1f2937, 0.92);
      }
    }

    // Rintangan lintasan: batang kayu dan batu sungai. Dekorasi ini punya collision gameplay.
    for (const obstacle of t.def.obstacles ?? []) {
      const p = t.pointAt(obstacle.s);
      const x = p.x + p.nx * obstacle.d;
      const y = p.y + p.ny * obstacle.d;
      const a = worldToScreen(x, y);
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(a.sx, a.sy + 8, obstacle.kind === 'log' ? 48 : 36, 17);
      if (obstacle.kind === 'log') {
        g.fillStyle(0x8b5a2b, 1);
        g.fillRoundedRect(a.sx - 25, a.sy - 5, 50, 13, 6);
        g.lineStyle(3, 0xd6a66b, 1);
        g.strokeRoundedRect(a.sx - 25, a.sy - 5, 50, 13, 6);
      } else {
        g.fillStyle(0x64748b, 1);
        g.fillTriangle(a.sx - 18, a.sy + 5, a.sx + 17, a.sy + 5, a.sx + 1, a.sy - 19);
        g.fillStyle(0x94a3b8, 1);
        g.fillTriangle(a.sx - 7, a.sy - 1, a.sx + 1, a.sy - 19, a.sx + 8, a.sy - 1);
      }
    }

    drawNusantaraBridge(g, t, bridgeS);

    const s0 = t.pointAt(0);
    const cols = 10;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        const u0 = -half + (2 * half * c) / cols;
        const u1 = -half + (2 * half * (c + 1)) / cols;
        const l0 = r * 14;
        const l1 = l0 + 14;
        this.poly(g, [
          [s0.x + s0.nx * u0 + s0.tx * l0, s0.y + s0.ny * u0 + s0.ty * l0],
          [s0.x + s0.nx * u1 + s0.tx * l0, s0.y + s0.ny * u1 + s0.ty * l0],
          [s0.x + s0.nx * u1 + s0.tx * l1, s0.y + s0.ny * u1 + s0.ty * l1],
          [s0.x + s0.nx * u0 + s0.tx * l1, s0.y + s0.ny * u0 + s0.ty * l1],
        ], (c + r) % 2 ? 0x111827 : 0xf8fafc);
      }
    }

    if (this.data0.mode === 'knowledge') {
      for (const f of t.def.knowledgeGates) {
        const p = t.pointAt(f * t.length);
        for (let i = 0; i < 6; i++) {
          const u0 = -half + (2 * half * i) / 6;
          const u1 = -half + (2 * half * (i + 1)) / 6;
          this.poly(g, [
            [p.x + p.nx * u0, p.y + p.ny * u0], [p.x + p.nx * u1, p.y + p.ny * u1],
            [p.x + p.nx * u1 + p.tx * 10, p.y + p.ny * u1 + p.ty * 10], [p.x + p.nx * u0 + p.tx * 10, p.y + p.ny * u0 + p.ty * 10],
          ], i % 2 ? 0x38bdf8 : 0xf8fafc, 0.9);
        }
        for (const side of [1, -1]) {
          const a = worldToScreen(p.x + p.nx * side * (half + 4), p.y + p.ny * side * (half + 4));
          g.fillStyle(0x0369a1, 1);
          g.fillRect(a.sx - 5, a.sy - 70, 10, 70);
        }
        const l = worldToScreen(p.x + p.nx * (half + 4), p.y + p.ny * (half + 4));
        const r = worldToScreen(p.x - p.nx * (half + 4), p.y - p.ny * (half + 4));
        g.fillStyle(0x38bdf8, 1);
        g.beginPath();
        g.moveTo(l.sx, l.sy - 70);
        g.lineTo(r.sx, r.sy - 70);
        g.lineTo(r.sx, r.sy - 48);
        g.lineTo(l.sx, l.sy - 48);
        g.closePath();
        g.fillPath();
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

    drawNusantaraLandmarks(this.propGfx, t);
  }

  private spawn(p: Omit<Particle, 'life'>): void {
    if (this.data0.reducedMotion) return;
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push({ ...p, life: p.max });
  }

  private emit(r: Racer): void {
    const k = r.k;
    const rate = r.isPlayer ? 0.7 : 0.25;
    const rx = k.x - Math.cos(k.heading) * 20;
    const ry = k.y - Math.sin(k.heading) * 20;
    if (k.drifting && Math.random() < rate) {
      this.spawn({ x: rx - Math.sin(k.heading) * k.driftDir * -10, y: ry + Math.cos(k.heading) * k.driftDir * -10, z: 4, vx: -k.vx * 0.1 + (Math.random() - 0.5) * 30, vy: -k.vy * 0.1 + (Math.random() - 0.5) * 30, vz: 20 + Math.random() * 20, max: 0.5, color: k.driftTier > 0 ? TIER_COLORS[k.driftTier] : 0xd1d5db, size: k.driftTier > 0 ? 4 : 7 });
    }
    if (k.boostTimer > 0 && Math.random() < rate + 0.2) {
      this.spawn({ x: rx, y: ry, z: 6 + k.z, vx: -Math.cos(k.heading) * 160 + (Math.random() - 0.5) * 40, vy: -Math.sin(k.heading) * 160 + (Math.random() - 0.5) * 40, vz: 10, max: 0.35, color: Math.random() < 0.5 ? 0xfb923c : 0xfde047, size: 6 });
    }
    if (k.onDirt && k.speed > 120 && Math.random() < rate * 0.6) {
      this.spawn({ x: rx, y: ry, z: 2, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, vz: 25, max: 0.45, color: 0xb89256, size: 5 });
    }
  }

  private order(): Racer[] {
    return [...this.racers].sort((a, b) => {
      if (a.finishTime && b.finishTime) return a.finishTime - b.finishTime;
      if (a.finishTime) return -1;
      if (b.finishTime) return 1;
      return b.lap.progress - a.lap.progress;
    });
  }

  /** Bantuan kemudi: bila pemain tidak menyetir, kart pelan-pelan disejajarkan dengan jalan dan ditarik ke tengah. */
  private assistSteer(input: KartInput, k: KartPhysicsState): KartInput {
    const lvl = this.data0.input.assist;
    if (lvl <= 0 || !k.grounded || k.drifting) return input;
    const q = this.track.query(k.x, k.y);
    const want = Math.atan2(q.ty, q.tx) - Math.max(-1, Math.min(1, q.d / q.half)) * 0.4;
    let err = want - k.heading;
    while (err > Math.PI) err -= Math.PI * 2;
    while (err < -Math.PI) err += Math.PI * 2;
    const help = Math.max(-1, Math.min(1, err * 1.8)) * lvl;
    const free = 1 - Math.min(1, Math.abs(input.steer) * 1.4);
    return { ...input, steer: Math.max(-1, Math.min(1, input.steer + help * free)) };
  }

  private snapshot(): HudSnapshot {
    const p = this.player;
    const k = p.k;
    const best = p.lap.lapTimes.length ? Math.min(...p.lap.lapTimes) : 0;
    return {
      phase: this.phase,
      countdown: Math.max(0, Math.ceil(this.countdown)),
      speed: k.speed,
      topSpeed: p.baseCfg.topSpeed,
      lap: Math.min(p.lap.lap + 1, p.lap.laps),
      laps: p.lap.laps,
      time: this.raceTime,
      lapTime: this.raceTime - this.lapStartTime,
      turboEnergy: k.turboEnergy,
      boosting: k.boostTimer > 0,
      drifting: k.drifting,
      driftTier: k.driftTier,
      checkpoint: p.lap.nextCheckpoint,
      checkpoints: p.lap.checkpoints.length,
      bestLap: best,
      place: this.order().indexOf(p) + 1,
      racers: this.racers.length,
      item: p.item,
      shield: k.shield,
      slowed: k.slowTimer > 0,
      onDirt: k.onDirt && k.grounded,
      airborne: !k.grounded,
      recovering: k.recoverTimer > 0,
    };
  }

  private buildResult(): RaceResult {
    const p = this.player;
    const ord = this.order();
    const standings: Standing[] = ord.map((r, i) => ({ name: r.name, isPlayer: r.isPlayer, place: i + 1, finished: r.finishTime > 0, time: r.finishTime }));
    const times = p.lap.lapTimes;
    return {
      totalTime: this.raceTime,
      lapTimes: [...times],
      bestLap: Math.min(...times),
      topSpeed: this.topSpeed,
      collisions: this.collisions,
      driftsCompleted: this.drifts,
      jumps: this.jumps,
      itemsUsed: this.itemsUsed,
      shortcutsUsed: this.shortcutsUsed,
      respawns: this.respawns,
      place: ord.indexOf(p) + 1,
      standings,
      kartClass: KARAKTER[this.data0.karakter].kartClass,
      mode: this.data0.mode,
    };
  }

  private stepRacers(step: number): void {
    const cb = this.data0.callbacks;
    const t = this.track;
    this.items.update(step);
    const playerProg = this.player.lap.progress;
    const ord = this.order();
    const itemEdge = !!this.data0.input.read().item;

    for (const r of this.racers) {
      r.prev = { ...r.k };
      const k = r.k;
      let input: KartInput;
      let wantsItem = false;
      if (r.isPlayer) {
        input = this.phase === 'racing' ? this.assistSteer(this.data0.input.read(), k) : { steer: 0, throttle: 0, brake: this.phase === 'finished' ? 0.4 : 0, drift: false, turbo: false };
        wantsItem = this.phase === 'racing' && itemEdge && !this.itemHeld;
        this.itemHeld = itemEdge;
      } else if (this.phase === 'countdown') {
        input = { steer: 0, throttle: 0, brake: 0, drift: false, turbo: false };
      } else {
        const neigh = this.racers.filter(o => o !== r).map(o => ({ s: o.k.s, d: o.k.d, speed: o.k.speed }));
        const out = r.ctl!.update(k, r.cfg, neigh, r.item, step);
        input = r.finishTime ? { steer: out.input.steer, throttle: 0.4, brake: 0, drift: false, turbo: false } : out.input;
        wantsItem = out.useItem;
        const rubber = Math.max(-0.05, Math.min(0.05, (playerProg - r.lap.progress) / 6000));
        r.cfg.topSpeed = r.baseCfg.topSpeed * DIFFICULTY_PROFILES[this.data0.difficulty].speed * (1 + rubber);
        r.cfg.accel = r.baseCfg.accel * (1 + rubber);
      }

      if (wantsItem && r.item && this.items.canUse(r.id)) {
        this.items.use(r.item, k, r.id);
        r.item = null;
        if (r.isPlayer) this.itemsUsed++;
      }

      const beforeCollide = k.collideTimer;
      const wasAir = k.grounded;
      stepKart(k, input, r.cfg, t, step);
      r.obstacleCooldown = Math.max(0, r.obstacleCooldown - step);
      if (r.obstacleCooldown <= 0 && k.grounded && !k.shield) {
        for (const obstacle of t.def.obstacles ?? []) {
          let ds = Math.abs(k.s - obstacle.s);
          ds = Math.min(ds, t.length - ds);
          const dd = Math.abs(k.d - obstacle.d);
          if (ds < obstacle.radius + 20 && dd < obstacle.radius + 22) {
            k.slowTimer = Math.max(k.slowTimer, obstacle.kind === 'log' ? 0.85 : 0.6);
            k.collideTimer = Math.max(k.collideTimer, 0.28);
            k.lateralVelocity += (k.d >= obstacle.d ? 1 : -1) * 95;
            r.obstacleCooldown = 0.65;
            break;
          }
        }
      }
      if (r.isPlayer) {
        if (k.collideTimer > beforeCollide && beforeCollide === 0) this.collisions++;
        if (wasAir && !k.grounded) this.jumps++;
        if (this.wasDrifting && !k.drifting && this.lastTier > 0 && k.turboEnergy > 0) this.drifts++;
        this.wasDrifting = k.drifting;
        this.lastTier = k.driftTier;
        this.topSpeed = Math.max(this.topSpeed, k.speed);
        const inSc = k.onDirt && t.def.shortcuts.some(sc => ((k.s - sc.s + t.length) % t.length) < sc.length);
        if (inSc && !r.lastInShortcut) this.shortcutsUsed++;
        r.lastInShortcut = inSc;
      }
      if (k.needsRespawn) {
        respawnKart(k, t);
        if (r.isPlayer) this.respawns++;
      }
      if (!r.item && this.items.tryPickup(k)) r.item = rollItem(ord.indexOf(r) < 0 ? 0 : ord.indexOf(r), this.racers.length, this.rng);
      this.items.hitTrap(k, r.id);

      if (this.phase !== 'countdown' && !r.finishTime) {
        const events = r.lap.update(k.s, this.raceTime);
        if (r.isPlayer) {
          for (const e of events) {
            if (e.type === 'checkpoint') cb.onEvent({ type: 'race:checkpoint', checkpointId: `${e.lap}-${e.index}` });
            else if (e.type === 'lap') {
              this.lapStartTime = this.raceTime;
              cb.onEvent({ type: 'race:lap', lap: e.lap });
            } else if (e.type === 'finish') {
              r.finishTime = this.raceTime;
              this.phase = 'finished';
              this.result = this.buildResult();
              cb.onEvent({ type: 'race:finished', result: this.result });
            }
          }
        } else if (r.lap.finished) {
          r.finishTime = this.raceTime;
        }
      }
    }

    for (let a = 0; a < this.racers.length; a++) {
      for (let b = a + 1; b < this.racers.length; b++) {
        const A = this.racers[a];
        const B = this.racers[b];
        const imp = resolveKartCollision({ k: A.k, radius: A.cfg.radius, weight: A.cfg.weight }, { k: B.k, radius: B.cfg.radius, weight: B.cfg.weight });
        if (imp > 120) {
          for (const r of [A, B]) {
            if (r.k.shield) r.k.shield = false;
            else if (r.k.collideTimer === 0) r.k.collideTimer = 0.2;
          }
          if ((A.isPlayer || B.isPlayer) && this.shakeCool <= 0 && !this.data0.reducedMotion) {
            this.cameras.main.shake(90, 0.003);
            this.shakeCool = 0.5;
          }
        }
      }
    }

    if (this.phase === 'racing') {
      this.raceTime += step;
      const trig = this.gates.update(this.player.lap.progress);
      if (trig) {
        this.phase = 'question';
        this.pendingGate = trig.id;
        this.data0.input.releaseAll();
        cb.onEvent({ type: 'learning:challenge', challengeId: trig.id, lap: trig.lap, index: trig.index });
      }
    } else if (this.phase === 'finished') {
      this.raceTime += 0;
    }
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    const cb = this.data0.callbacks;
    this.clock += dt;
    if (!this.paused) {
      if (this.phase === 'countdown') {
        this.countdown -= dt;
        if (this.countdown <= 0) {
          this.phase = 'racing';
          cb.onEvent({ type: 'race:started', sessionId: String(Date.now()) });
        }
      }
      if (this.phase !== 'question') {
        this.stepper.advance(dt, step => this.stepRacers(step));
        for (const r of this.racers) this.emit(r);
        for (const p of this.particles) {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        }
        this.particles = this.particles.filter(p => p.life > 0);
        if (this.shakeCool > 0) this.shakeCool -= dt;
        if (this.player.k.lastImpact > 160 && this.shakeCool <= 0 && !this.data0.reducedMotion) {
          this.cameras.main.shake(110, 0.004);
          this.shakeCool = 0.5;
        }
      }
    }
    this.render(dt);
    this.renderAmbientWorld();
    this.hudAcc += dt;
    if (this.hudAcc >= 0.1 || this.phase === 'question') {
      this.hudAcc = 0;
      cb.onHud(this.snapshot());
    }
  }


  /** Lightweight deterministic ambience; decorative only and disabled for reduced-motion users. */
  private renderAmbientWorld(): void {
    const g = this.ambienceGfx;
    g.clear();
    if (this.data0.reducedMotion || this.paused) return;
    const t = this.track;
    // Wind-blown leaves follow repeatable paths around the course, avoiding per-frame allocations.
    for (let i = 0; i < 18; i++) {
      const phase = this.clock * (0.22 + (i % 5) * 0.035) + i * 2.17;
      const along = ((i / 18) * t.length + this.clock * (22 + (i % 4) * 8)) % t.length;
      const p = t.pointAt(along);
      const side = i % 2 ? 1 : -1;
      const offset = t.def.halfWidth + 170 + (i % 4) * 65;
      const sway = Math.sin(phase) * 34;
      const x = p.x + p.nx * side * (offset + sway) + Math.cos(phase * 0.7) * 24;
      const y = p.y + p.ny * side * (offset + sway) + Math.sin(phase) * 20;
      const q = worldToScreen(x, y, 12 + Math.sin(phase * 1.4) * 5);
      const color = [0x65a30d, 0x84cc16, 0xfacc15][i % 3];
      g.fillStyle(color, 0.68);
      g.fillEllipse(q.sx, q.sy, 8 + (i % 3), 4);
      g.lineStyle(1, 0x365314, 0.35);
      g.lineBetween(q.sx - 3, q.sy, q.sx + 3, q.sy - 1);
    }
    // Floating glints near the river crossing add motion without affecting gameplay.
    const river = t.pointAt(t.length * 0.43);
    for (let i = 0; i < 9; i++) {
      const phase = this.clock * 1.3 + i * 1.91;
      const x = river.x + river.tx * (Math.sin(phase) * 205) + river.nx * Math.cos(phase * 0.8) * 62;
      const y = river.y + river.ty * (Math.sin(phase) * 205) + river.ny * Math.cos(phase * 0.8) * 62;
      const q = worldToScreen(x, y, 4);
      const alpha = 0.18 + (Math.sin(phase * 2) + 1) * 0.2;
      g.fillStyle(0xd9fbff, alpha);
      g.fillEllipse(q.sx, q.sy, 12, 3);
    }
    // Small fireflies around the village/waterfall area, with restrained particle count.
    const village = t.pointAt(t.length * 0.78);
    for (let i = 0; i < 7; i++) {
      const phase = this.clock * 0.8 + i * 2.4;
      const q = worldToScreen(
        village.x + Math.cos(phase) * (180 + i * 9),
        village.y + Math.sin(phase * 1.2) * (100 + i * 5),
        30 + Math.sin(phase * 2) * 8,
      );
      g.fillStyle(0xfef08a, 0.25 + (Math.sin(phase * 2) + 1) * 0.25);
      g.fillCircle(q.sx, q.sy, 2.2);
    }
  }

  private lerpState(r: Racer): { x: number; y: number; h: number; z: number } {
    const a = this.stepper.alpha;
    let dh = r.k.heading - r.prev.heading;
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    return { x: r.prev.x + (r.k.x - r.prev.x) * a, y: r.prev.y + (r.k.y - r.prev.y) * a, h: r.prev.heading + dh * a, z: r.prev.z + (r.k.z - r.prev.z) * a };
  }

  private drawKart(g: Phaser.GameObjects.Graphics, r: Racer, st: { x: number; y: number; h: number; z: number }): void {
    const cfg = r.baseCfg;
    const L = cfg.radius * 1.35;
    const W = cfg.radius * 0.9;
    const textureKey = `kart-${r.sheet}`;
    if (this.textures.exists(textureKey) && this.textures.exists('kart-bayangan')) {
      this.drawSprite(g, r, st, textureKey);
      return;
    }
    const cos = Math.cos(st.h);
    const sin = Math.sin(st.h);
    const corner = (u: number, v: number, z: number) => worldToScreen(st.x + cos * u - sin * v, st.y + sin * u + cos * v, z + st.z);
    const shadow = worldToScreen(st.x, st.y);
    g.fillStyle(0x000000, Math.max(0.1, 0.28 - st.z / 300));
    g.fillEllipse(shadow.sx, shadow.sy + 2, L * 2.4, W * 1.9);
    if (r.k.recoverTimer > 0 && Math.floor(this.clock * 10) % 2 === 0) return;

    const body = r.color;
    const dark = Phaser.Display.Color.ValueToColor(body).darken(30).color;
    const mid = Phaser.Display.Color.ValueToColor(body).darken(14).color;
    const H = 12;
    const base = [corner(L, -W, 0), corner(L, W, 0), corner(-L, W, 0), corner(-L, -W, 0)];
    const top = [corner(L, -W, H), corner(L, W, H), corner(-L, W, H), corner(-L, -W, H)];
    const faces: Array<{ pts: Array<{ sx: number; sy: number }>; color: number; y: number }> = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      faces.push({ pts: [base[i], base[j], top[j], top[i]], color: i % 2 ? dark : mid, y: (base[i].sy + base[j].sy) / 2 });
    }
    faces.sort((a, b) => a.y - b.y);
    for (const fc of faces) {
      g.fillStyle(fc.color, 1);
      this.face(g, fc.pts);
    }
    g.fillStyle(body, 1);
    this.face(g, top);
    g.fillStyle(0xf8fafc, 1);
    this.face(g, [corner(L, -W * 0.18, H + 0.5), corner(L, W * 0.18, H + 0.5), corner(-L, W * 0.18, H + 0.5), corner(-L, -W * 0.18, H + 0.5)]);
    for (const [u, v] of [[L * 0.7, -W - 3], [L * 0.7, W + 3], [-L * 0.7, -W - 3], [-L * 0.7, W + 3]] as Array<[number, number]>) {
      g.fillStyle(0x111827, 1);
      this.face(g, [corner(u - 5, v, 0), corner(u + 5, v, 0), corner(u + 5, v, 9), corner(u - 5, v, 9)]);
    }
    const head = corner(-L * 0.1, 0, H + 9);
    g.fillStyle(0xe2e8f0, 1);
    g.fillCircle(head.sx, head.sy, 7);
    g.fillStyle(0x0f172a, 1);
    const visor = corner(L * 0.15, 0, H + 9);
    g.fillCircle(visor.sx, visor.sy, 3.2);
    if (r.k.shield) {
      const c = corner(0, 0, 14);
      g.lineStyle(3, 0x38bdf8, 0.9);
      g.strokeEllipse(c.sx, c.sy, L * 3.2, W * 3.4);
      g.fillStyle(0x38bdf8, 0.15);
      g.fillEllipse(c.sx, c.sy, L * 3.2, W * 3.4);
    }
    if (r.isPlayer) {
      const m = corner(0, 0, H + 34);
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(m.sx - 7, m.sy - 8, m.sx + 7, m.sy - 8, m.sx, m.sy + 2);
    }
  }

  private drawSprite(g: Phaser.GameObjects.Graphics, r: Racer, st: { x: number; y: number; h: number; z: number }, textureKey: string): void {
    if (!r.sprite) {
      r.shade = this.add.image(0, 0, 'kart-bayangan').setDepth(4.5);
      r.sprite = this.add.image(0, 0, textureKey, 0).setOrigin(0.5, 0.84);
    }
    const ground = worldToScreen(st.x, st.y);
    const lifted = worldToScreen(st.x, st.y, st.z);
    const scale = (r.baseCfg.radius / 16) * 0.7;
    r.shade!.setPosition(ground.sx, ground.sy + 2).setScale((r.baseCfg.radius / 16) * 0.72).setAlpha(Math.max(0.35, 1 - st.z / 160));
    r.sprite.setFrame(spriteFrame(st.h));
    r.sprite.setPosition(lifted.sx, lifted.sy).setScale(scale).setDepth(5 + ground.sy * 0.00001);
    r.sprite.setVisible(!(r.k.recoverTimer > 0 && Math.floor(this.clock * 10) % 2 === 0));
    const cx = lifted.sx;
    const cy = lifted.sy - 14;
    if (r.k.shield) {
      const w = r.baseCfg.radius * 4.3;
      g.lineStyle(3, 0x38bdf8, 0.9);
      g.strokeEllipse(cx, cy, w, w * 0.8);
      g.fillStyle(0x38bdf8, 0.15);
      g.fillEllipse(cx, cy, w, w * 0.8);
    }
    if (r.isPlayer) {
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(cx - 7, cy - 74, cx + 7, cy - 74, cx, cy - 64);
    }
  }

  private render(dt: number): void {
    const cam = this.cameras.main;
    const pst = this.lerpState(this.player);
    const k = this.player.k;
    const look = this.data0.reducedMotion ? 0 : 0.28;
    const target = worldToScreen(pst.x + k.vx * look, pst.y + k.vy * look, pst.z * 0.5);
    const f = 1 - Math.exp(-6 * dt);
    this.camX += (target.sx - this.camX) * f;
    this.camY += (target.sy - this.camY) * f;
    cam.centerOn(this.camX, this.camY);

    const pg = this.propGfx;
    pg.clear();
    this.items.boxes.forEach((b, i) => {
      const label = this.boxLabels[i];
      if (b.cooldown > 0) {
        label.setVisible(false);
        return;
      }
      const bob = Math.sin(this.clock * 3 + i) * 4;
      const c = worldToScreen(b.x, b.y, 24 + bob);
      const sz = 15;
      pg.fillStyle(0x000000, 0.2);
      const sh = worldToScreen(b.x, b.y);
      pg.fillEllipse(sh.sx, sh.sy, 30, 14);
      pg.fillStyle(0x7dd3fc, 0.95);
      pg.fillRect(c.sx - sz, c.sy - sz, sz * 2, sz * 2);
      pg.lineStyle(2, 0xffffff, 0.9);
      pg.strokeRect(c.sx - sz, c.sy - sz, sz * 2, sz * 2);
      label.setVisible(true).setPosition(c.sx, c.sy);
    });
    for (const tr of this.items.traps) {
      const s = worldToScreen(tr.x, tr.y);
      pg.fillStyle(0x22c55e, 0.85);
      pg.fillEllipse(s.sx, s.sy, 46, 22);
      pg.fillStyle(0x86efac, 0.9);
      pg.fillEllipse(s.sx - 6, s.sy - 2, 16, 8);
      pg.fillCircle(s.sx + 10, s.sy + 1, 4);
    }

    const g = this.kartGfx;
    g.clear();
    const draws = this.racers.map(r => ({ r, st: this.lerpState(r) })).sort((a, b) => worldToScreen(a.st.x, a.st.y).sy - worldToScreen(b.st.x, b.st.y).sy);
    for (const d of draws) this.drawKart(g, d.r, d.st);

    const fx = this.fxGfx;
    fx.clear();
    for (const p of this.particles) {
      const s = worldToScreen(p.x, p.y, p.z);
      fx.fillStyle(p.color, Math.max(0, p.life / p.max) * 0.75);
      fx.fillCircle(s.sx, s.sy, p.size * (1.4 - (p.life / p.max) * 0.6));
    }

    const dpr = this.data0.dpr || 1;
    const targetZoom = Math.max(0.45, Math.min(1.3, Math.min(cam.width, cam.height) / dpr / 620)) * dpr * (k.boostTimer > 0 && !this.data0.reducedMotion ? 0.93 : 1);
    cam.setZoom(cam.zoom + (targetZoom - cam.zoom) * (1 - Math.exp(-4 * dt)));
  }
}
