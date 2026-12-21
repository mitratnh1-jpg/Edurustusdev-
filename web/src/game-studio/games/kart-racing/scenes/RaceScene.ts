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
import { pickEmotion, settleEmotion, type Emotion } from '../core/Emotion';
import { drawEmote } from './emotes';
import { buildNusantaraProps, drawNusantaraBridge, drawNusantaraGround, drawNusantaraLandmarks, drawNusantaraProps, drawNusantaraWaterCrossing } from '../track/NusantaraEnvironment';
import { RODA_ANCHOR, RODA_DIAMETER, RODA_FRAMES, RODA_UKURAN, rodaAnchorId } from '../config/roda';
import { SPRITE_BASE, SPRITE_FRAME, spriteBlend } from '../config/sprites';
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

interface WajahPeta { ekspresi: string[]; cellW: number; cellH: number; frame: number; frames: Record<string, { view: number; flip: boolean; x: number; y: number }>; }
/** DINA memakai wajah KIRA. */
const wajahId = (sheet: string): string => (sheet === 'dina' ? 'kira' : sheet);
/** Indeks ekspresi di atlas; santai memakai wajah asli. */
const EXPR_INDEX: Partial<Record<Emotion, number>> = { fokus: 1, semangat: 2, terkejut: 3, antusias: 4, tegang: 5, gembira: 6, kecewa: 7 };

interface Racer {
  emotion: Emotion;
  emoAge: number;
  lean: number;
  sprite2: Phaser.GameObjects.Image | null;
  face: Phaser.GameObjects.Image | null;
  wheels: Phaser.GameObjects.Image[];
  wheelPhase: number;
  blinkIn: number;
  blinkFor: number;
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
  wasInPuddle: boolean;
  wasNearBridge: boolean;
  wasInGust: boolean;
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
  private decorGfx!: Phaser.GameObjects.Graphics;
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
  private steerSm = 0;
  private camX = 0;
  private camY = 0;
  private topSpeed = 0;
  private collisions = 0;
  private drifts = 0;
  private jumps = 0;
  private itemsUsed = 0;
  private shortcutsUsed = 0;
  private bridgeS = 0;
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
    for (const name of sheets) this.load.spritesheet(`roda-${name}`, `${SPRITE_BASE}${name}-roda.png`, { frameWidth: RODA_UKURAN, frameHeight: RODA_UKURAN });
    for (const name of sheets) {
      const w = wajahId(name);
      if (!this.textures.exists(`wajah-${w}`)) {
        this.load.image(`wajah-${w}`, `${SPRITE_BASE}${w}-wajah.webp`);
        this.load.json(`wajah-${w}-peta`, `${SPRITE_BASE}${w}-wajah.json`);
      }
    }
    this.load.image('kart-bayangan', `${SPRITE_BASE}bayangan.webp`);
  }

  create(): void {
    this.track = buildTrack(this.data0.track);
    this.items = new ItemSystem(this.track);
    this.cameras.main.setBackgroundColor(0x86c765);
    const g = this.add.graphics().setDepth(0);
    this.propGfx = this.add.graphics().setDepth(3);
    this.decorGfx = this.add.graphics().setDepth(2.5);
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
      id, name, isPlayer, color, sheet, emotion: 'santai', emoAge: 0, lean: 0, sprite2: null, face: null, wheels: [], wheelPhase: 0, blinkIn: 1.5 + id * 0.9, blinkFor: 0, sprite: null, shade: null, baseCfg: base, cfg: { ...base }, k, prev: { ...k },
      lap: new LapSystem(t, sStart),
      ctl: pers ? new RivalController(pers, t, this.data0.difficulty, 1000 + id * 31) : null,
      item: null, finishTime: 0, lastInShortcut: false, obstacleCooldown: 0, wasInPuddle: false, wasNearBridge: false, wasInGust: false,
    };
  }

  resetRace(): void {
    for (const r of this.racers ?? []) {
      r.sprite?.destroy();
      r.sprite2?.destroy();
      r.face?.destroy();
      r.wheels.forEach(w => w.destroy());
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
    this.steerSm = 0;
    this.particles.length = 0;
    for (const r of this.racers) r.emotion = 'santai';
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

    const fields = drawNusantaraGround(g, t);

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
    this.bridgeS = bridgeS;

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
      if (obstacle.id === 'log-village-1') continue; // Rendered dynamically in the race loop.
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

    drawNusantaraProps(this.decorGfx, t, buildNusantaraProps(t, fields));
    drawNusantaraLandmarks(this.decorGfx, t);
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

  /** Bantuan kemudi: manual ringan, auto gas sedang, cruise penuh (mengikuti lintasan). */
  private assistSteer(input: KartInput, k: KartPhysicsState): KartInput {
    const drive = this.data0.input.drive;
    const lvl = drive === 'cruise' ? 1 : drive === 'autogas' ? this.data0.input.assist : this.data0.input.assist * 0.4;
    if (lvl <= 0 || !k.grounded || k.drifting) return input;
    const q = this.track.query(k.x, k.y);
    const want = Math.atan2(q.ty, q.tx) - Math.max(-1, Math.min(1, q.d / q.half)) * 0.4;
    let err = want - k.heading;
    while (err > Math.PI) err -= Math.PI * 2;
    while (err < -Math.PI) err += Math.PI * 2;
    const help = Math.max(-1, Math.min(1, err * (drive === 'cruise' ? 2.4 : 1.8))) * lvl;
    const free = drive === 'cruise' ? 0.6 : 1 - Math.min(1, Math.abs(input.steer) * 1.4);
    const steer = drive === 'cruise' ? input.steer * 0.35 + help * free : input.steer + help * free;
    return { ...input, steer: Math.max(-1, Math.min(1, steer)) };
  }

  /** Emosi pengemudi mengikuti situasi balapan; ditahan sebentar agar tidak berkedip. */
  private updateEmotion(r: Racer, dt: number): void {
    const k = r.k;
    const t = this.track;
    const finished = r.finishTime > 0;
    const place = this.order().indexOf(r) + 1;
    const next = pickEmotion({
      finished,
      place,
      racers: this.racers.length,
      crashed: k.collideTimer > 0 || k.slowTimer > 0 || k.recoverTimer > 0,
      boosting: k.boostTimer > 0,
      drifting: k.drifting,
      nearFinish: !finished && r.lap.progress / t.length >= t.def.laps - 0.1,
      speedFrac: k.speed / r.baseCfg.topSpeed,
    });
    r.emoAge += dt;
    const settled = settleEmotion(r.emotion, r.emoAge, next);
    if (settled !== r.emotion) {
      r.emotion = settled;
      r.emoAge = 0;
    }
  }

  /** Kemudi dihaluskan: arah berubah bertahap, tidak mengikuti posisi jari secara instan. */
  private smoothSteer(input: KartInput, dt: number): KartInput {
    const rate = Math.abs(input.steer) < Math.abs(this.steerSm) ? 16 : 11;
    this.steerSm += (input.steer - this.steerSm) * (1 - Math.exp(-rate * dt));
    return { ...input, steer: this.steerSm };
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
      emotion: p.emotion,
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
        input = this.phase === 'racing' ? this.smoothSteer(this.assistSteer(this.data0.input.read(), k), step) : { steer: 0, throttle: 0, brake: this.phase === 'finished' ? 0.4 : 0, drift: false, turbo: false };
        wantsItem = this.phase === 'racing' && itemEdge && !this.itemHeld;
        this.itemHeld = itemEdge;
        // Cruise: kecepatan dibatasi, jadi mode otomatis tidak otomatis menang.
        r.cfg.topSpeed = r.baseCfg.topSpeed * (this.data0.input.drive === 'cruise' ? 0.8 : 1);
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
      const inPuddle = this.isPuddle(k.s, k.d);
      const wetRoad = this.isRainActive();
      const inGust = this.isWindGustActive() && this.isInGustZone(k.s, k.d);
      const handling = wetRoad || inPuddle || inGust ? {
        ...r.cfg,
        topSpeed: r.cfg.topSpeed * (inPuddle ? 0.92 : wetRoad ? 0.98 : 1),
        grip: r.cfg.grip * (inPuddle ? 0.66 : inGust ? 0.9 : 0.86),
        driftGrip: r.cfg.driftGrip * (inPuddle ? 0.72 : inGust ? 0.94 : 0.88),
        steerResponse: r.cfg.steerResponse * (inPuddle ? 0.9 : inGust ? 0.94 : 0.96),
      } : r.cfg;
      stepKart(k, input, handling, t, step);
      if (inGust) {
        // A mild lateral push makes the gust noticeable without overpowering touch steering.
        k.lateralVelocity += Math.sin(this.clock * 2.4) * 11 * step;
      }
      if (inGust && !r.wasInGust) {
        for (let leaf = 0; leaf < 4; leaf++) {
          this.spawn({ x: k.x, y: k.y, z: 12 + this.rng() * 12, vx: 35 + this.rng() * 48, vy: (this.rng() - 0.5) * 42, vz: 8, max: 0.5, color: leaf % 2 ? 0x84cc16 : 0xfacc15, size: 4 + this.rng() * 2 });
        }
      }
      r.wasInGust = inGust;
      if (inPuddle && !r.wasInPuddle) {
        for (let splash = 0; splash < 5; splash++) {
          this.spawn({ x: k.x, y: k.y, z: 3, vx: (this.rng() - 0.5) * 115, vy: (this.rng() - 0.5) * 115, vz: 18 + this.rng() * 26, max: 0.34, color: 0x9be7f5, size: 3 + this.rng() * 2 });
        }
      }
      r.wasInPuddle = inPuddle;
      const nearBridge = this.isNearBridge(k.s, k.d);
      if (nearBridge && !r.wasNearBridge) {
        for (let spark = 0; spark < 4; spark++) {
          this.spawn({ x: k.x, y: k.y, z: 5, vx: (this.rng() - 0.5) * 72, vy: (this.rng() - 0.5) * 72, vz: 12 + this.rng() * 18, max: 0.42, color: 0xfcd58a, size: 3 + this.rng() * 2 });
        }
      }
      r.wasNearBridge = nearBridge;
      r.obstacleCooldown = Math.max(0, r.obstacleCooldown - step);
      if (r.obstacleCooldown <= 0 && k.grounded && !k.shield) {
        for (const obstacle of t.def.obstacles ?? []) {
          let ds = Math.abs(k.s - obstacle.s);
          ds = Math.min(ds, t.length - ds);
          const obstacleD = this.obstacleLateralPosition(obstacle.id, obstacle.d);
          const dd = Math.abs(k.d - obstacleD);
          if (ds < obstacle.radius + 20 && dd < obstacle.radius + 22) {
            k.slowTimer = Math.max(k.slowTimer, obstacle.kind === 'log' ? 0.85 : 0.6);
            k.collideTimer = Math.max(k.collideTimer, 0.28);
            k.lateralVelocity += (k.d >= obstacleD ? 1 : -1) * 95;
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
      }
      const inSc = k.onDirt && t.def.shortcuts.some(sc => ((k.s - sc.s + t.length) % t.length) < sc.length);
      if (inSc && !r.lastInShortcut) {
        if (r.isPlayer) this.shortcutsUsed++;
        // A shortcut is a deliberate risk: reward entry once, not every frame.
        k.boostTimer = Math.max(k.boostTimer, 0.42);
        k.turboEnergy = Math.min(1, k.turboEnergy + 0.12);
      }
      r.lastInShortcut = inSc;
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
    // A few directional leaves announce the active valley gust without flooding the screen.
    if (this.isWindGustActive()) {
      const gust = t.pointAt(t.length * 0.68);
      for (let i = 0; i < 8; i++) {
        const phase = this.clock * 3.2 + i * 1.7;
        const along = Math.sin(phase) * 150;
        const side = Math.cos(phase * 0.7) * 58;
        const x = gust.x + gust.tx * along + gust.nx * side;
        const y = gust.y + gust.ty * along + gust.ny * side;
        const q = worldToScreen(x, y, 24 + (i % 3) * 7);
        g.fillStyle(i % 2 ? 0xa3e635 : 0xfacc15, 0.72);
        g.fillEllipse(q.sx, q.sy, 9, 4);
      }
    }
    // Screen-near rain streaks keep the effect readable without filling the whole world with particles.
    if (this.isRainActive()) {
      const center = worldToScreen(this.player.k.x, this.player.k.y, 90);
      for (let i = 0; i < 24; i++) {
        const phase = this.clock * 145 + i * 73.7;
        const x = center.sx + Math.sin(phase * 0.013) * 420 + ((i * 67) % 360) - 180;
        const y = center.sy + Math.cos(phase * 0.009) * 260 + ((i * 43) % 260) - 130;
        g.lineStyle(2, 0xdff7ff, 0.34);
        g.lineBetween(x, y, x - 7, y + 15);
      }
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
    if (!r.sprite2) r.sprite2 = this.add.image(0, 0, textureKey, 0).setOrigin(0.5, 0.84);
    const ground = worldToScreen(st.x, st.y);
    const dt = this.game.loop.delta / 1000;
    // Badan miring mengikuti belokan, lebih miring saat drift; dihaluskan agar tidak menyentak.
    const speedFrac = Math.min(1, r.k.speed / r.baseCfg.topSpeed);
    const driftLean = r.k.drifting ? r.k.driftDir * 0.07 : 0;
    const targetLean = this.data0.reducedMotion ? 0 : Math.max(-0.12, Math.min(0.12, r.k.angularVelocity * 0.045 * (0.4 + speedFrac) + driftLean));
    r.lean += (targetLean - r.lean) * (1 - Math.exp(-9 * dt));
    // Suspensi: pantulan halus, lebih kuat di tanah liat dan saat ngebut.
    const bump = this.data0.reducedMotion || r.k.z > 1 ? 0 : Math.sin(this.clock * 22 + r.id * 1.7) * (0.6 + speedFrac * 1.1) * (r.k.onDirt ? 2.2 : 1);
    const lifted = worldToScreen(st.x, st.y, st.z);
    lifted.sy += bump;
    const scale = (r.baseCfg.radius / 16) * 0.7;
    const sh = (r.baseCfg.radius / 16) * 0.72;
    r.shade!.setPosition(ground.sx, ground.sy + 2).setScale(sh * (1 - Math.min(0.35, st.z / 260)), sh * (1 - Math.min(0.35, st.z / 260))).setAlpha(Math.max(0.3, 0.95 - st.z / 140)).setRotation(r.lean * 0.6);
    this.updateEmotion(r, dt);
    const em = r.emotion;
    const excite = this.data0.reducedMotion ? 0 : em === 'antusias' || em === 'gembira' ? 1 : em === 'semangat' ? 0.6 : 0;
    const shake = this.data0.reducedMotion || em !== 'terkejut' ? 0 : Math.sin(this.clock * 55) * 1.6;
    lifted.sx += shake;
    lifted.sy -= excite * Math.abs(Math.sin(this.clock * 9)) * 2.5;
    const sway = excite * Math.sin(this.clock * 8 + r.id) * 0.025;
    let blend = spriteBlend(st.h);
    // Saat wajah ekspresi tampil, pakai satu frame saja agar tidak ada wajah ganda dari crossfade.
    if (blend.alpha > 0 && (r.emotion !== 'santai' || r.blinkFor > 0)) blend = { base: blend.alpha > 0.25 ? blend.other : blend.base, other: blend.base, alpha: 0 };
    const depth = 5 + ground.sy * 0.00001;
    const visible = !(r.k.recoverTimer > 0 && Math.floor(this.clock * 10) % 2 === 0);
    r.sprite.setFrame(blend.base).setPosition(lifted.sx, lifted.sy).setScale(scale * (1 + excite * 0.03 * Math.sin(this.clock * 10))).setRotation(r.lean + sway).setDepth(depth).setVisible(visible);
    r.sprite2.setFrame(blend.other).setPosition(lifted.sx, lifted.sy).setScale(scale * (1 + excite * 0.03 * Math.sin(this.clock * 10))).setRotation(r.lean + sway).setDepth(depth + 0.000001).setAlpha(blend.alpha).setVisible(visible && blend.alpha > 0.04);
    this.drawWheels(r, blend, lifted.sx, lifted.sy, scale * (1 + excite * 0.03 * Math.sin(this.clock * 10)), r.lean + sway, depth, visible, dt);
    this.drawFace(r, blend, lifted.sx, lifted.sy, scale * (1 + excite * 0.03 * Math.sin(this.clock * 10)), r.lean + sway, depth, visible, dt);
    const cx = lifted.sx;
    const cy = lifted.sy - 14;
    if (r.k.shield) {
      const w = r.baseCfg.radius * 4.3;
      g.lineStyle(3, 0x38bdf8, 0.9);
      g.strokeEllipse(cx, cy, w, w * 0.8);
      g.fillStyle(0x38bdf8, 0.15);
      g.fillEllipse(cx, cy, w, w * 0.8);
    }
    if (visible && (r.isPlayer || em !== 'santai' && em !== 'fokus')) drawEmote(g, em, cx, cy - 92, this.clock, r.isPlayer ? 1 : 0.8);
    if (r.isPlayer) {
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(cx - 7, cy - 74, cx + 7, cy - 74, cx, cy - 64);
    }
  }

  /** Roda berputar mandiri: dipasang di atas roda gambar pada pose samping; putarannya mengikuti kecepatan di tanah. */
  private drawWheels(r: Racer, blend: { base: number; other: number; alpha: number }, sx: number, sy: number, scale: number, rot: number, depth: number, visible: boolean, dt: number): void {
    const anchors = RODA_ANCHOR[rodaAnchorId(r.sheet)]?.[blend.base];
    const show = !!anchors && blend.alpha < 0.2 && visible;
    if (!show) { r.wheels.forEach(w => w.setVisible(false)); return; }
    while (r.wheels.length < anchors.length) r.wheels.push(this.add.image(0, 0, `roda-${r.sheet}`, 0));
    // Frame 0 menghadap kanan (maju = searah jarum jam), frame 4 menghadap kiri (kebalikannya).
    const arah = blend.base === 0 ? 1 : -1;
    if (!this.data0.reducedMotion) r.wheelPhase += arah * (r.k.grounded ? r.k.forwardSpeed : 0) * dt * 0.09;
    const fr = ((Math.floor(r.wheelPhase) % RODA_FRAMES) + RODA_FRAMES) % RODA_FRAMES;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    anchors.forEach(([ax, ay], i) => {
      const ox = (ax - 96) * scale, oy = (ay - 192 * 0.84) * scale;
      r.wheels[i].setFrame(fr).setDisplaySize(RODA_DIAMETER * scale, RODA_DIAMETER * scale)
        .setPosition(sx + ox * cs - oy * sn, sy + ox * sn + oy * cs).setRotation(rot).setDepth(depth + 0.0000015).setVisible(true);
    });
  }

  /** Wajah ekspresi: tambalan wajah asli yang dilukis ulang, dipasang di atas sprite pada pose yang punya wajah. */
  private drawFace(r: Racer, blend: { base: number; other: number; alpha: number }, sx: number, sy: number, scale: number, rot: number, depth: number, visible: boolean, dt: number): void {
    const w = wajahId(r.sheet);
    const peta = this.cache.json.get(`wajah-${w}-peta`) as WajahPeta | undefined;
    if (!peta) return;
    if (!r.face) {
      r.face = this.add.image(0, 0, `wajah-${w}`);
      const tex = this.textures.get(`wajah-${w}`);
      for (let v = 0; v < 3; v++) for (let e = 0; e < peta.ekspresi.length; e++) {
        if (!tex.has(`${v}-${e}`)) tex.add(`${v}-${e}`, 0, e * peta.cellW, v * peta.cellH, peta.cellW, peta.cellH);
      }
    }
    // Kedip: sebentar menutup mata saat santai atau fokus.
    r.blinkIn -= dt;
    if (r.blinkIn <= 0) { r.blinkFor = 0.13; r.blinkIn = 2.2 + Math.random() * 3; }
    if (r.blinkFor > 0) r.blinkFor -= dt;
    const em = r.emotion;
    let idx = EXPR_INDEX[em];
    if (idx === undefined && r.blinkFor > 0) idx = 0;
    const f = blend.alpha > 0.25 ? blend.other : blend.base;
    const pos = peta.frames[String(f)];
    if (idx === undefined || !pos || !visible) { r.face.setVisible(false); return; }
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const ox = (pos.x - peta.frame / 2) * scale;
    const oy = (pos.y - peta.frame * 0.84) * scale;
    r.face.setFrame(`${pos.view}-${idx}`).setFlipX(pos.flip).setScale(scale)
      .setPosition(sx + ox * cs - oy * sn, sy + ox * sn + oy * cs).setRotation(rot)
      .setDepth(depth + 0.000002).setAlpha(1 - Math.min(0.5, blend.alpha)).setVisible(true);
  }

  /** The crossing zone wraps safely across the start/finish seam. */
  private isNearBridge(s: number, d: number): boolean {
    const delta = Math.abs(s - this.bridgeS);
    const wrapped = Math.min(delta, this.track.length - delta);
    return wrapped < 132 && Math.abs(d) < this.track.def.halfWidth + 36;
  }

  /** Rain is a deterministic light weather cycle; no timers or network state are required. */
  private isRainActive(): boolean {
    const cycle = this.clock % 42;
    return cycle >= 20 && cycle < 32;
  }

  /** A short, repeatable valley gust window; its force is deliberately mild for touch controls. */
  private isWindGustActive(): boolean {
    const cycle = this.clock % 56;
    return cycle >= 34 && cycle < 42;
  }

  /** Gust corridor is placed on the open hillside section, away from the bridge and puddles. */
  private isInGustZone(s: number, d: number): boolean {
    const center = this.track.length * 0.68;
    const delta = Math.abs(s - center);
    const wrapped = Math.min(delta, this.track.length - delta);
    return wrapped < 118 && Math.abs(d) < this.track.def.halfWidth + 8;
  }

  /** Two shallow puddles sit just beyond the river bridge, one on each side of the racing line. */
  private isPuddle(s: number, d: number): boolean {
    const center = (this.track.length * 0.43 + 185) % this.track.length;
    const delta = Math.abs(s - center);
    const wrapped = Math.min(delta, this.track.length - delta);
    return wrapped < 74 && (Math.abs(d - 48) < 54 || Math.abs(d + 48) < 54);
  }

  /** A single village log sweeps slowly across a bounded lane; physics and visuals share this position. */
  private obstacleLateralPosition(id: string, baseD: number): number {
    if (id !== 'log-village-1' || this.data0.reducedMotion) return baseD;
    return baseD + Math.sin(this.clock * 0.72) * 28;
  }

  private render(dt: number): void {
    const cam = this.cameras.main;
    const pst = this.lerpState(this.player);
    const k = this.player.k;
    const look = this.data0.reducedMotion ? 0 : 0.28;
    // Look-ahead ganda: arah gerak kart dan titik di lintasan depan, sehingga kamera 'melihat' tikungan lebih dulu.
    let aheadX = pst.x + k.vx * look, aheadY = pst.y + k.vy * look;
    if (look > 0 && k.speed > 40) {
      const pt = this.track.pointAt(k.s + Math.min(260, k.speed * 0.5));
      aheadX += (pt.x - aheadX) * 0.3;
      aheadY += (pt.y - aheadY) * 0.3;
    }
    const target = worldToScreen(aheadX, aheadY, pst.z * 0.5);
    const f = 1 - Math.exp(-4.6 * dt);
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
    for (const obstacle of this.track.def.obstacles ?? []) {
      if (obstacle.id !== 'log-village-1') continue;
      const p = this.track.pointAt(obstacle.s);
      const d = this.obstacleLateralPosition(obstacle.id, obstacle.d);
      const a = worldToScreen(p.x + p.nx * d, p.y + p.ny * d);
      const pulse = 0.75 + (Math.sin(this.clock * 3) + 1) * 0.12;
      pg.fillStyle(0x000000, 0.2);
      pg.fillEllipse(a.sx, a.sy + 8, 54, 18);
      pg.fillStyle(0x8b5a2b, 1);
      pg.fillRoundedRect(a.sx - 27, a.sy - 6, 54, 14, 6);
      pg.lineStyle(3, 0xd6a66b, pulse);
      pg.strokeRoundedRect(a.sx - 27, a.sy - 6, 54, 14, 6);
      pg.fillStyle(0xfef3c7, pulse);
      pg.fillCircle(a.sx, a.sy - 12, 3);
    }

    // Shallow puddles are aligned to the road and remain visible in dry weather.
    const puddleS = (this.track.length * 0.43 + 185) % this.track.length;
    const puddlePoint = this.track.pointAt(puddleS);
    for (const lane of [-48, 48]) {
      const wp = worldToScreen(puddlePoint.x + puddlePoint.nx * lane, puddlePoint.y + puddlePoint.ny * lane, 1);
      const ripple = 0.88 + Math.sin(this.clock * 2.2 + lane) * 0.08;
      pg.fillStyle(0x38bdf8, this.isRainActive() ? 0.56 : 0.38);
      pg.fillEllipse(wp.sx, wp.sy, 76 * ripple, 25 * ripple);
      pg.lineStyle(2, 0xdaf8ff, this.isRainActive() ? 0.72 : 0.42);
      pg.strokeEllipse(wp.sx, wp.sy, 76 * ripple, 25 * ripple);
    }

    // Bridge approach beacons blink in alternating rhythm to make the crossing readable.
    for (const side of [-1, 1]) {
      const approach = this.track.pointAt(this.bridgeS + side * 142);
      const lateral = this.track.def.halfWidth + 28;
      const worldX = approach.x + approach.nx * lateral;
      const worldY = approach.y + approach.ny * lateral;
      const beacon = worldToScreen(worldX, worldY);
      const active = Math.sin(this.clock * 4 + (side > 0 ? Math.PI : 0)) > 0;
      pg.fillStyle(0x70452e, 1);
      pg.fillRect(beacon.sx - 4, beacon.sy - 34, 8, 36);
      pg.fillStyle(active ? 0xfbbf24 : 0x64748b, active ? 1 : 0.72);
      pg.fillCircle(beacon.sx, beacon.sy - 38, 7);
      if (active) {
        pg.lineStyle(2, 0xfef3c7, 0.55);
        pg.strokeCircle(beacon.sx, beacon.sy - 38, 12);
      }
    }

    // Valley gust markers: visible only while the event is active, with no extra scene objects.
    if (this.isWindGustActive()) {
      const gustCenter = this.track.pointAt(this.track.length * 0.68);
      for (let i = 0; i < 7; i++) {
        const along = (i - 3) * 48;
        const x = gustCenter.x + gustCenter.tx * along;
        const y = gustCenter.y + gustCenter.ty * along;
        const q = worldToScreen(x, y, 3);
        const wave = Math.sin(this.clock * 5 + i * 0.8) * 8;
        pg.lineStyle(2, 0xd9f99d, 0.58);
        pg.lineBetween(q.sx - 16 + wave, q.sy - 7, q.sx + 16 + wave, q.sy + 7);
        pg.lineBetween(q.sx - 12 + wave, q.sy + 9, q.sx + 12 + wave, q.sy + 17);
      }
    }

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
    cam.setZoom(cam.zoom + (targetZoom - cam.zoom) * (1 - Math.exp(-2.6 * dt)));
  }
}
