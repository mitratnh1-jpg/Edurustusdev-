import { BIOMES } from './templates';
import { sound } from './audio';
import {
  type CharacterAnimState,
  type CharacterPose,
  createCharacterAnimState,
  drawCharacter2D,
  stepCharacterAnim,
} from './characterRenderer';
import { getDifficultyProfile } from './difficulty';
import type { AvatarId, DifficultyLevel, EngineSnapshot, GameConfig, Mission } from './types';

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  moving?: { baseX: number; range: number; speed: number; phase: number; dx: number };
}

interface SpringPad {
  x: number;
  y: number;
  w: number;
  bounce: number;
}

interface HazardZone {
  id: string;
  x: number;
  w: number;
}

interface PatrolObstacle {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
  stunTimer: number;
}

interface PuzzleGate {
  id: string;
  gateX: number;
  switchX: number;
  switchY: number;
  opened: boolean;
  openAnim: number;
}

interface SecretChest {
  id: string;
  x: number;
  y: number;
  opened: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onSnapshot: (snap: EngineSnapshot) => void;
  onOpenMission: (mission: Mission) => void;
  onStarCollect: (starsCollected: number, score: number) => void;
  onFinish: (snap: EngineSnapshot) => void;
  onStoryEvent?: (message: string, kind: 'clue' | 'portal' | 'retry') => void;
  onSkillEvent?: (kind: 'puzzle' | 'secret', id: string, message: string) => void;
}

const VW = 1280;
const VH = 720;
const GROUND_Y = 588;
const GRAVITY = 1850;
const MOVE_SPEED = 370;
const JUMP_VEL = -710;
const SPRING_VEL = -940;

export class PlatformGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: GameConfig;
  private avatarId: AvatarId;
  private cb: EngineCallbacks;

  private rafId = 0;
  private lastTs = 0;
  private time = 0;
  private elapsedSec = 0;
  private started = false;
  private paused = false;
  private finished = false;
  private activeMissionId: string | null = null;

  private px = 140;
  private py = GROUND_Y - 56;
  private pw = 38;
  private ph = 56;
  private vx = 0;
  private vy = 0;
  private facing = 1;
  private grounded = false;
  private coyote = 0;
  private jumpBuf = 0;
  private scaleX = 1;
  private scaleY = 1;
  private walkPhase = 0;
  private stepIdx = 0;
  private charAnim: CharacterAnimState = createCharacterAnimState();
  private cheerTimer = 0;
  private hurtTimer = 0;
  private hurtInvuln = 0;
  private dustTimer = 0;
  private camX = 0;
  private lastSnapTs = 0;

  private keys = new Set<string>();
  private touch = { left: false, right: false, jump: false };
  private prevJump = false;

  private platforms: Platform[] = [];
  private springs: SpringPad[] = [];
  private hazards: HazardZone[] = [];
  private patrols: PatrolObstacle[] = [];
  private puzzleGates: PuzzleGate[] = [];
  private secretChests: SecretChest[] = [];
  private collectedStars = new Set<string>();
  private missionResults = new Map<string, boolean>();
  private solvedMissions = new Set<string>();
  private attemptCounts = new Map<string, number>();
  private allowRetryOnWrong = true;
  private speedMult = 1;
  private movingPlatformMult = 1;
  private patrolSpeedMult = 1;
  private portalAnnounced = false;
  private particles: Particle[] = [];
  private score = 0;
  private correctCount = 0;
  private wrongCount = 0;
  private nearbyMissionId: string | null = null;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;

  constructor(canvas: HTMLCanvasElement, config: GameConfig, avatarId: AvatarId, cb: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D tidak tersedia.');
    this.ctx = context;
    this.config = structuredClone(config);
    this.avatarId = avatarId;
    this.cb = cb;

    this.buildWorld();
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundResize = this.resize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);
    this.resize();
    this.emitSnapshot(true);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private isSafeX(x: number, pad = 115): boolean {
    if (x < 240 || x > this.config.worldWidth - 260) return false;
    for (const m of this.config.missions) {
      if (Math.abs(x - m.x) < pad) return false;
    }
    return true;
  }

  private buildWorld() {
    const w = Math.max(1600, this.config.worldWidth);
    this.platforms = [];
    this.springs = [];
    this.hazards = [];
    this.patrols = [];
    this.puzzleGates = [];
    this.secretChests = [];

    const span = Math.max(3, Math.floor((w - 520) / 360));
    for (let i = 0; i < span; i++) {
      const bx = 260 + i * 360;
      const elev = i % 2 === 0 ? 452 : 368;
      const moving = i % 3 === 2
        ? { baseX: bx, range: 70, speed: 1.25, phase: i * 1.1, dx: 0 }
        : undefined;
      this.platforms.push({ x: bx, y: elev, w: i % 2 === 0 ? 185 : 155, h: 24, moving });
      if (i % 2 === 0) {
        this.springs.push({ x: bx - 78, y: GROUND_Y - 14, w: 46, bounce: 0 });
      }
    }

    const gateAnchors = w >= 2450 ? [Math.round(w * 0.42), Math.round(w * 0.72)] : [Math.round(w * 0.48)];
    gateAnchors.forEach((rawGateX, idx) => {
      let gateX = rawGateX;
      for (let shift = 0; shift < 5; shift++) {
        const cand = rawGateX + (shift % 2 === 0 ? shift * 65 : -shift * 65);
        if (this.isSafeX(cand, 105)) {
          gateX = cand;
          break;
        }
      }
      if (!this.isSafeX(gateX, 88)) return;
      const switchPlatX = Math.max(250, gateX - 245);
      const switchPlatY = 408;
      this.platforms.push({ x: switchPlatX, y: switchPlatY, w: 148, h: 22 });
      this.springs.push({ x: Math.max(195, switchPlatX - 56), y: GROUND_Y - 14, w: 44, bounce: 0 });
      this.puzzleGates.push({
        id: `pg-${idx + 1}`,
        gateX,
        switchX: switchPlatX + 74,
        switchY: switchPlatY,
        opened: false,
        openAnim: 0,
      });
    });

    const hazardCandidates = [
      Math.round(w * 0.25),
      Math.round(w * 0.59),
      Math.round(w * 0.81),
    ];
    hazardCandidates.forEach((rawHx, idx) => {
      let hx = rawHx;
      for (let shift = 0; shift < 5; shift++) {
        const cand = rawHx + (shift % 2 === 0 ? shift * 55 : -shift * 55);
        const nearGate = this.puzzleGates.some(g => Math.abs(cand - g.gateX) < 110);
        if (!nearGate && this.isSafeX(cand, 115)) {
          hx = cand;
          break;
        }
      }
      const nearGate = this.puzzleGates.some(g => Math.abs(hx - g.gateX) < 95);
      if (nearGate || !this.isSafeX(hx, 96)) return;
      this.hazards.push({ id: `hz-${idx + 1}`, x: hx - 36, w: 72 });
    });

    for (let i = 0; i < this.platforms.length; i++) {
      const pl = this.platforms[i];
      if (!pl.moving && pl.y <= 380 && this.secretChests.length < 2) {
        this.secretChests.push({
          id: `sc-${this.secretChests.length + 1}`,
          x: pl.x + pl.w / 2,
          y: pl.y,
          opened: false,
        });
      }
    }
    if (this.secretChests.length === 0 && this.platforms[0]) {
      this.secretChests.push({
        id: 'sc-1',
        x: this.platforms[0].x + this.platforms[0].w / 2,
        y: this.platforms[0].y,
        opened: false,
      });
    }

    const patrolSeeds = [Math.round(w * 0.34), Math.round(w * 0.66)];
    patrolSeeds.forEach((pxSeed, idx) => {
      let px = pxSeed;
      for (let shift = 0; shift < 4; shift++) {
        const cand = pxSeed + (shift % 2 === 0 ? shift * 60 : -shift * 60);
        if (this.isSafeX(cand, 110) && !this.puzzleGates.some(g => Math.abs(cand - g.gateX) < 100)) {
          px = cand;
          break;
        }
      }
      if (!this.isSafeX(px, 85)) return;
      this.patrols.push({
        id: `pt-${idx + 1}`,
        x: px,
        y: GROUND_Y - 18,
        minX: Math.max(220, px - 78),
        maxX: Math.min(w - 220, px + 78),
        speed: 78 + idx * 14,
        dir: idx % 2 === 0 ? 1 : -1,
        stunTimer: 0,
      });
    });
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.activeMissionId || this.paused) return;
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(code)) e.preventDefault();
    this.keys.add(code);
    if (code === 'KeyE' || code === 'Enter') {
      this.triggerInteract();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  setTouchInput(next: Partial<{ left: boolean; right: boolean; jump: boolean }>) {
    this.touch = { ...this.touch, ...next };
  }

  setAvatar(avatar: AvatarId) {
    this.avatarId = avatar;
  }

  setPaused(p: boolean) {
    this.paused = p;
  }

  setAllowRetry(allow: boolean) {
    this.allowRetryOnWrong = allow;
  }

  setDifficulty(level: DifficultyLevel) {
    const profile = getDifficultyProfile(level).platform;
    this.speedMult = profile.speedMult;
    this.movingPlatformMult = profile.movingPlatformMult;
    this.patrolSpeedMult = level === 'easy' ? 0.65 : level === 'hard' ? 1.3 : 1;
  }

  private isMissionLocked(missionId: string): boolean {
    if (this.allowRetryOnWrong) return this.solvedMissions.has(missionId);
    return this.missionResults.has(missionId);
  }

  private canOpenPortal(): boolean {
    const total = this.config.missions.length;
    if (total === 0) return false;
    return this.allowRetryOnWrong ? this.solvedMissions.size >= total : this.missionResults.size >= total;
  }

  getMissionStates(): Array<{ id: string; title: string; xNorm: number; state: 'pending' | 'retry' | 'solved' }> {
    const w = Math.max(1, this.config.worldWidth);
    return this.config.missions.map(m => {
      const solved = this.solvedMissions.has(m.id);
      const lockedWrong = !this.allowRetryOnWrong && this.missionResults.get(m.id) === false;
      const retried = (this.attemptCounts.get(m.id) || 0) > 0 && !solved;
      return {
        id: m.id,
        title: m.title,
        xNorm: Math.max(0.05, Math.min(0.92, m.x / w)),
        state: solved ? 'solved' : retried || lockedWrong ? 'retry' : 'pending',
      };
    });
  }

  getAttemptCount(missionId: string): number {
    return this.attemptCounts.get(missionId) || 0;
  }

  triggerInteract() {
    if (this.activeMissionId || this.finished || this.paused) return;
    if (!this.nearbyMissionId) return;
    const mission = this.config.missions.find(m => m.id === this.nearbyMissionId);
    if (!mission || this.isMissionLocked(mission.id)) return;
    this.activeMissionId = mission.id;
    this.vx = 0;
    this.keys.clear();
    sound.open();
    this.cb.onOpenMission(mission);
    this.emitSnapshot(true);
  }

  resolveMission(missionId: string, correct: boolean, pointsEarned: number, authoritativeScore?: number) {
    const prevAttempts = this.attemptCounts.get(missionId) || 0;
    const alreadySolved = this.solvedMissions.has(missionId);
    const alreadyLocked = this.isMissionLocked(missionId);
    const mIdx = this.config.missions.findIndex(m => m.id === missionId);
    const missionObj = mIdx >= 0 ? this.config.missions[mIdx] : null;

    if (!alreadySolved && !alreadyLocked) {
      this.attemptCounts.set(missionId, prevAttempts + 1);
      if (correct) {
        this.solvedMissions.add(missionId);
        this.missionResults.set(missionId, true);
        this.score = typeof authoritativeScore === 'number' ? authoritativeScore : this.score + pointsEarned;
        this.correctCount += 1;
        this.cheerTimer = 1.15;
        sound.correct();
        sound.cheer();
        const burstX = missionObj ? missionObj.x : this.px + this.pw / 2;
        this.spawnBurst(burstX, GROUND_Y - 64, '#10b981', 22);
        this.spawnBurst(burstX, GROUND_Y - 64, '#facc15', 16);

        if (this.canOpenPortal() && !this.portalAnnounced) {
          this.portalAnnounced = true;
          sound.unlock();
          this.cb.onStoryEvent?.('Semua pos aktif! Gerbang akhir kini terbuka di ujung jalur.', 'portal');
        } else {
          const nextIdx = this.config.missions.findIndex(m => !this.isMissionLocked(m.id));
          if (nextIdx >= 0) {
            this.cb.onStoryEvent?.(`Pos ${mIdx + 1} aktif & jalur cahaya menyala menuju Pos ${nextIdx + 1}!`, 'clue');
          }
        }
      } else {
        if (typeof authoritativeScore === 'number') this.score = authoritativeScore;
        this.wrongCount += 1;
        this.hurtTimer = 0.7;
        sound.wrong();
        sound.oops();
        this.spawnBurst(this.px + this.pw / 2, this.py + 12, '#f59e0b', 12);
        if (this.allowRetryOnWrong) {
          this.cb.onStoryEvent?.(`Pos ${mIdx + 1} belum terbuka. Pelajari pembahasannya lalu coba lagi.`, 'retry');
        } else {
          this.missionResults.set(missionId, false);
          if (this.canOpenPortal() && !this.portalAnnounced) {
            this.portalAnnounced = true;
            sound.unlock();
            this.cb.onStoryEvent?.('Semua pos telah diperiksa. Gerbang akhir terbuka!', 'portal');
          }
        }
      }
    }
    this.activeMissionId = null;
    this.emitSnapshot(true);
  }

  markRetryAttempt(missionId: string) {
    if (this.solvedMissions.has(missionId)) return;
    const prev = this.attemptCounts.get(missionId) || 0;
    this.attemptCounts.set(missionId, prev + 1);
    this.wrongCount += 1;
    this.hurtTimer = 0.7;
    sound.wrong();
    sound.oops();
    this.spawnBurst(this.px + this.pw / 2, this.py + 12, '#f59e0b', 10);
    this.emitSnapshot(true);
  }

  hydrateProgress(progress: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] }) {
    this.score = progress.score;
    this.correctCount = progress.correctCount;
    this.wrongCount = progress.wrongCount;
    for (const id of progress.answeredIds) {
      if (!this.missionResults.has(id)) this.missionResults.set(id, true);
      if (this.allowRetryOnWrong) this.solvedMissions.add(id);
      this.attemptCounts.set(id, Math.max(1, this.attemptCounts.get(id) || 0));
    }
    if (this.canOpenPortal()) this.portalAnnounced = true;
    this.emitSnapshot(true);
  }

  closeMissionWithoutAnswer() {
    this.activeMissionId = null;
    this.emitSnapshot(true);
  }

  restart() {
    this.px = 140;
    this.py = GROUND_Y - this.ph;
    this.vx = 0;
    this.vy = 0;
    this.camX = 0;
    this.facing = 1;
    this.walkPhase = 0;
    this.charAnim = createCharacterAnimState();
    this.elapsedSec = 0;
    this.started = false;
    this.finished = false;
    this.paused = false;
    this.activeMissionId = null;
    this.hurtInvuln = 0;
    this.hurtTimer = 0;
    this.cheerTimer = 0;
    this.score = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.collectedStars.clear();
    this.missionResults.clear();
    this.solvedMissions.clear();
    this.attemptCounts.clear();
    this.portalAnnounced = false;
    this.particles = [];
    this.buildWorld();
    this.emitSnapshot(true);
  }

  getSnapshot(): EngineSnapshot {
    const worldSpan = Math.max(1, this.config.worldWidth - 135);
    const doneCount = this.allowRetryOnWrong ? this.solvedMissions.size : this.missionResults.size;
    return {
      score: this.score,
      stars: this.collectedStars.size,
      starsTotal: this.config.stars.length,
      missionsDone: doneCount,
      missionsTotal: this.config.missions.length,
      missionsSolved: this.solvedMissions.size,
      missionsAttempted: this.attemptCounts.size,
      cluesCollected: this.solvedMissions.size,
      playerProgress: Math.max(0, Math.min(1, (this.px + this.pw / 2) / worldSpan)),
      portalOpen: this.canOpenPortal(),
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      elapsedSec: Math.round(this.elapsedSec),
      nearbyMissionId: this.nearbyMissionId,
      status: this.finished ? 'finished' : this.activeMissionId ? 'mission' : 'playing',
    };
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
  }

  private emitSnapshot(force = false) {
    const now = performance.now();
    if (!force && now - this.lastSnapTs < 120) return;
    this.lastSnapTs = now;
    this.cb.onSnapshot(this.getSnapshot());
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 90 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 3 + Math.random() * 4,
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  private spawnDust(x: number, y: number) {
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y - 2,
        vx: (Math.random() - 0.5) * 70,
        vy: -20 - Math.random() * 55,
        size: 4 + Math.random() * 3,
        color: 'rgba(255,255,255,0.65)',
        life: 0,
        maxLife: 0.28 + Math.random() * 0.14,
      });
    }
  }

  private loop = (ts: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.time += dt;

    if (!this.paused && !this.activeMissionId && !this.finished) {
      this.update(dt);
    } else {
      this.updateParticles(dt * 0.6);
    }

    this.render();
    this.emitSnapshot(false);
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    const moveLeft = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touch.left;
    const moveRight = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touch.right;
    const jumpDown = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.keys.has('Space') || this.touch.jump;
    const jumpJustPressed = jumpDown && !this.prevJump;
    this.prevJump = jumpDown;

    if (moveLeft || moveRight || jumpDown) this.started = true;
    if (this.started) this.elapsedSec += dt;

    for (const pl of this.platforms) {
      if (pl.moving) {
        const oldX = pl.x;
        pl.x = pl.moving.baseX + Math.sin(this.time * pl.moving.speed * this.movingPlatformMult + pl.moving.phase) * pl.moving.range;
        pl.moving.dx = pl.x - oldX;
      }
    }

    for (const sp of this.springs) {
      if (sp.bounce > 0) sp.bounce = Math.max(0, sp.bounce - dt * 4.5);
    }

    const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    if (dir !== 0) {
      this.vx = dir * MOVE_SPEED * this.speedMult;
      this.facing = dir;
    } else {
      this.vx *= Math.pow(0.0008, dt);
      if (Math.abs(this.vx) < 8) this.vx = 0;
    }

    if (this.grounded) this.coyote = 0.11;
    else this.coyote = Math.max(0, this.coyote - dt);

    if (jumpJustPressed) this.jumpBuf = 0.11;
    else this.jumpBuf = Math.max(0, this.jumpBuf - dt);

    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = JUMP_VEL;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.scaleX = 0.82;
      this.scaleY = 1.22;
      sound.jump();
      this.spawnDust(this.px + this.pw / 2, this.py + this.ph);
    }

    this.vy += GRAVITY * dt;
    if (this.vy > 1100) this.vy = 1100;

    if (this.hurtInvuln > 0) this.hurtInvuln = Math.max(0, this.hurtInvuln - dt);

    const prevBottom = this.py + this.ph;
    this.px += this.vx * dt;
    this.px = Math.max(24, Math.min(this.config.worldWidth - this.pw - 24, this.px));

    for (const pg of this.puzzleGates) {
      if (pg.opened) {
        pg.openAnim = Math.min(1, pg.openAnim + dt * 3.5);
        continue;
      }
      const blocksLower = this.py + this.ph > GROUND_Y - 126;
      if (blocksLower && this.px + this.pw > pg.gateX - 10 && this.px < pg.gateX + 10) {
        if (this.px + this.pw / 2 < pg.gateX) {
          this.px = pg.gateX - 10 - this.pw;
        } else {
          this.px = pg.gateX + 10;
        }
        this.vx = 0;
      }
    }

    this.py += this.vy * dt;
    const wasGrounded = this.grounded;
    this.grounded = false;

    if (this.vy >= 0) {
      for (const pl of this.platforms) {
        const horiz = this.px + this.pw - 6 > pl.x && this.px + 6 < pl.x + pl.w;
        const hitTop = prevBottom <= pl.y + 12 && this.py + this.ph >= pl.y;
        if (horiz && hitTop) {
          this.py = pl.y - this.ph;
          this.vy = 0;
          this.grounded = true;
          if (pl.moving) this.px += pl.moving.dx;
        }
      }
    }

    if (this.py + this.ph >= GROUND_Y) {
      this.py = GROUND_Y - this.ph;
      this.vy = 0;
      this.grounded = true;
    }

    if (this.grounded && !wasGrounded) {
      this.scaleX = 1.18;
      this.scaleY = 0.84;
      this.charAnim.landRecover = 1;
      this.spawnDust(this.px + this.pw / 2, this.py + this.ph);
    }

    this.scaleX += (1 - this.scaleX) * (1 - Math.exp(-15 * dt));
    this.scaleY += (1 - this.scaleY) * (1 - Math.exp(-15 * dt));

    for (const sp of this.springs) {
      const hit = this.vy >= 0
        && this.px + this.pw > sp.x
        && this.px < sp.x + sp.w
        && this.py + this.ph >= sp.y
        && this.py + this.ph <= sp.y + 26;
      if (hit) {
        this.vy = SPRING_VEL;
        this.grounded = false;
        sp.bounce = 1;
        this.scaleX = 0.78;
        this.scaleY = 1.28;
        sound.spring();
        this.spawnBurst(sp.x + sp.w / 2, sp.y, '#38bdf8', 10);
      }
    }

    const cx = this.px + this.pw / 2;
    const cy = this.py + this.ph / 2;

    for (const pg of this.puzzleGates) {
      if (pg.opened) continue;
      if (Math.abs(cx - pg.switchX) < 32 && Math.abs(this.py + this.ph - pg.switchY) < 28) {
        pg.opened = true;
        sound.unlock();
        this.cheerTimer = 0.85;
        this.spawnBurst(pg.switchX, pg.switchY - 14, '#38bdf8', 16);
        this.spawnBurst(pg.gateX, GROUND_Y - 70, '#34d399', 22);
        this.cb.onStoryEvent?.('Tuas energi aktif! Penghalang jalur terbuka.', 'clue');
        this.cb.onSkillEvent?.('puzzle', pg.id, 'Teka-teki gerbang selesai! +30 Skill XP');
      }
    }

    for (const sc of this.secretChests) {
      if (sc.opened) continue;
      if (Math.abs(cx - sc.x) < 34 && Math.abs(this.py + this.ph - sc.y) < 38) {
        sc.opened = true;
        this.score += 25;
        sound.star();
        this.cheerTimer = 0.75;
        this.spawnBurst(sc.x, sc.y - 18, '#facc15', 18);
        this.cb.onStoryEvent?.('Peti rahasia ditemukan! +25 poin & +20 Skill XP.', 'clue');
        this.cb.onSkillEvent?.('secret', sc.id, 'Peti rahasia ditemukan! +20 Skill XP');
      }
    }

    for (const pt of this.patrols) {
      if (pt.stunTimer > 0) {
        pt.stunTimer = Math.max(0, pt.stunTimer - dt);
        continue;
      }
      pt.x += pt.dir * pt.speed * this.patrolSpeedMult * dt;
      if (pt.x <= pt.minX) {
        pt.x = pt.minX;
        pt.dir = 1;
      } else if (pt.x >= pt.maxX) {
        pt.x = pt.maxX;
        pt.dir = -1;
      }
      const dx = Math.abs(cx - pt.x);
      const dy = Math.abs(cy - pt.y);
      if (dx < 26 && dy < 24) {
        const stomp = this.vy > 40 && prevBottom <= pt.y + 4;
        if (stomp) {
          pt.stunTimer = 4.5;
          this.vy = -510;
          this.score += 15;
          sound.spring();
          this.spawnBurst(pt.x, pt.y - 8, '#34d399', 14);
          this.cb.onStoryEvent?.('Rintangan patroli berhasil dilumpuhkan! +15 poin.', 'clue');
        } else if (this.hurtInvuln <= 0) {
          this.hurtInvuln = 1.25;
          this.hurtTimer = 0.65;
          this.vy = -300;
          this.vx = -this.facing * 240;
          this.score = Math.max(0, this.score - 10);
          sound.wrong();
          sound.scream();
          this.spawnBurst(cx, cy, '#f97316', 12);
          this.cb.onStoryEvent?.('Hati-hati penjaga lintasan! Lompat di atasnya untuk melumpuhkan.', 'retry');
        }
      }
    }

    if (this.hurtInvuln <= 0 && this.grounded) {
      for (const hz of this.hazards) {
        if (cx > hz.x + 6 && cx < hz.x + hz.w - 6 && Math.abs(this.py + this.ph - GROUND_Y) < 12) {
          this.hurtInvuln = 1.15;
          this.hurtTimer = 0.6;
          this.vy = -380;
          this.score = Math.max(0, this.score - 10);
          sound.wrong();
          sound.scream(1.1);
          this.spawnBurst(cx, GROUND_Y - 10, '#ef4444', 12);
          this.cb.onStoryEvent?.('Awas rintangan berduri! Gunakan lompatan atau jalur platform atas.', 'retry');
          break;
        }
      }
    }

    for (const st of this.config.stars) {
      if (this.collectedStars.has(st.id)) continue;
      if (Math.hypot(cx - st.x, cy - st.y) < 38) {
        this.collectedStars.add(st.id);
        this.score += st.value;
        sound.star();
        this.spawnBurst(st.x, st.y, '#facc15', 12);
        this.cb.onStarCollect(this.collectedStars.size, this.score);
      }
    }

    let nearest: string | null = null;
    let bestDist = 82;
    for (const m of this.config.missions) {
      if (this.isMissionLocked(m.id)) continue;
      const d = Math.abs(cx - m.x);
      const dy = Math.abs(this.py + this.ph - GROUND_Y);
      if (d < bestDist && dy < 150) {
        bestDist = d;
        nearest = m.id;
      }
    }
    this.nearbyMissionId = nearest;

    if (this.cheerTimer > 0) this.cheerTimer = Math.max(0, this.cheerTimer - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.grounded && Math.abs(this.vx) > 12) {
      const speedNorm = Math.min(1.25, Math.abs(this.vx) / MOVE_SPEED);
      this.walkPhase += dt * (9.5 + speedNorm * 6.2);
      const stepNow = Math.floor(this.walkPhase / Math.PI);
      if (stepNow !== this.stepIdx) {
        this.stepIdx = stepNow;
        if (Math.abs(this.vx) > 45) sound.footstep();
      }
      if (Math.abs(this.vx) > 45) {
        this.dustTimer -= dt;
        if (this.dustTimer <= 0) {
          this.dustTimer = 0.21;
          this.spawnDust(this.px + this.pw / 2 - this.facing * 8, this.py + this.ph);
        }
      }
    }

    const animSpeed = Math.min(1.25, Math.abs(this.vx) / MOVE_SPEED);
    const animRunning = this.grounded && Math.abs(this.vx) > 18;
    let animPose: CharacterPose = 'idle';
    if (this.finished || this.cheerTimer > 0) animPose = 'celebrate';
    else if (this.hurtTimer > 0) animPose = 'hurt';
    else if (!this.grounded) animPose = this.vy < 40 ? 'jump' : 'fall';
    else if (animRunning) animPose = 'walk';
    stepCharacterAnim(this.charAnim, dt, {
      pose: animPose,
      time: this.time,
      walkPhase: this.walkPhase,
      speedNorm: animSpeed,
      vyNorm: Math.max(-1, Math.min(1, this.vy / 560)),
      lean: animRunning ? 0.1 * animSpeed : 0,
    });

    const finishX = this.config.worldWidth - 135;
    if (Math.abs(cx - finishX) < 58 && this.canOpenPortal()) {
      this.finished = true;
      this.cheerTimer = 3;
      sound.win();
      sound.cheer();
      this.spawnBurst(finishX, GROUND_Y - 120, '#38bdf8', 24);
      this.spawnBurst(finishX, GROUND_Y - 120, '#facc15', 24);
      this.spawnBurst(finishX, GROUND_Y - 120, '#34d399', 20);
      const snap = this.getSnapshot();
      this.cb.onSnapshot(snap);
      this.cb.onFinish(snap);
    }

    this.updateCamera(dt);
    this.updateParticles(dt);
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
    }
  }

  private getViewportMetrics() {
    const cw = this.canvas.width || VW;
    const ch = this.canvas.height || VH;
    const scale = ch / VH;
    const visibleW = cw / scale;
    return { cw, ch, scale, visibleW };
  }

  private updateCamera(dt: number) {
    const { visibleW } = this.getViewportMetrics();
    const maxCam = Math.max(0, this.config.worldWidth - visibleW);
    const look = visibleW < 700 ? 0.42 : 0.36;
    const rawTarget = this.px + this.pw / 2 - visibleW * look + this.facing * (visibleW < 700 ? 28 : 56);
    const targetCam = Math.max(0, Math.min(maxCam, rawTarget));
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6.5);
  }

  private render() {
    const ctx = this.ctx;
    const { scale, visibleW } = this.getViewportMetrics();
    ctx.save();
    ctx.scale(scale, scale);

    const biome = BIOMES[this.config.theme] || BIOMES.hutan;
    this.drawBackground(ctx, biome, visibleW);

    ctx.save();
    ctx.translate(-Math.round(this.camX), 0);
    this.drawGround(ctx, biome);
    this.drawEnergyConduits(ctx, biome);
    this.drawHazards(ctx, biome);
    this.drawPlatforms(ctx, biome);
    this.drawPuzzleGates(ctx);
    this.drawSecretChests(ctx);
    this.drawSprings(ctx);
    this.drawPatrols(ctx, biome);
    this.drawMissions(ctx, biome);
    this.drawFinishPortal(ctx, biome);
    this.drawStars(ctx);
    this.drawPlayer(ctx);
    this.drawParticles(ctx);
    ctx.restore();

    this.drawDirectionIndicator(ctx, visibleW);
    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan'], visibleW: number) {
    const grad = ctx.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, biome.skyTop);
    grad.addColorStop(1, biome.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, visibleW, VH);

    const sunX = visibleW * 0.78 - this.camX * 0.04;
    ctx.save();
    ctx.translate(sunX, 130);
    ctx.rotate(this.time * 0.06);
    ctx.fillStyle = biome.sun;
    ctx.globalAlpha = 0.09;
    for (let r = 0; r < 8; r++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-22, -260);
      ctx.lineTo(22, -260);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = biome.sun;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(sunX, 130, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(sunX, 130, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = biome.cloud;
    const cloudSpan = Math.max(VW, visibleW) + 320;
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 290 - this.camX * 0.12 + this.time * 8) % cloudSpan) - 140;
      const cy = 85 + (i % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 56, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy - 10, 38, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 30, cy - 4, 30, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = biome.farHill;
    ctx.beginPath();
    ctx.moveTo(0, VH);
    for (let x = 0; x <= visibleW + 80; x += 80) {
      const wx = x + this.camX * 0.18;
      const y = 415 + Math.sin(wx * 0.0045) * 48 + Math.cos(wx * 0.009) * 20;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(visibleW, VH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = biome.midHill;
    ctx.beginPath();
    ctx.moveTo(0, VH);
    for (let x = 0; x <= visibleW + 60; x += 60) {
      const wx = x + this.camX * 0.34;
      const y = 492 + Math.sin(wx * 0.0068 + 1.4) * 32 + Math.cos(wx * 0.014) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(visibleW, VH);
    ctx.closePath();
    ctx.fill();

    if (biome.id === 'hutan' || biome.id === 'nusantara') {
      const treeSpan = Math.max(VW, visibleW) + 260;
      for (let i = 0; i < 12; i++) {
        const tx = ((i * 210 - this.camX * 0.45) % treeSpan) - 100;
        if (biome.id === 'hutan') {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tx - 6, 495, 12, 95);
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(tx, 480, 34, 0, Math.PI * 2);
          ctx.arc(tx - 20, 495, 22, 0, Math.PI * 2);
          ctx.arc(tx + 22, 495, 24, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(124, 45, 18, 0.38)';
          ctx.fillRect(tx - 24, 496, 48, 95);
          ctx.fillRect(tx - 32, 482, 64, 16);
          ctx.fillRect(tx - 18, 464, 36, 18);
        }
      }
    } else if (biome.id === 'sekolah') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      const bSpan = Math.max(VW, visibleW) + 360;
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 340 - this.camX * 0.28) % bSpan) - 140;
        ctx.fillRect(bx, 420, 190, 170);
        ctx.fillStyle = 'rgba(3,105,161,0.22)';
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 4; c++) {
            ctx.fillRect(bx + 18 + c * 42, 444 + r * 44, 28, 28);
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
      }
    } else if (biome.id === 'laboratorium') {
      ctx.strokeStyle = 'rgba(103,232,249,0.16)';
      ctx.lineWidth = 2;
      const dSpan = Math.max(VW, visibleW) + 240;
      for (let i = 0; i < 8; i++) {
        const dx = ((i * 220 - this.camX * 0.25) % dSpan) - 80;
        ctx.beginPath();
        ctx.arc(dx, 588, 95, Math.PI, 0);
        ctx.stroke();
      }
    }

    ctx.save();
    const moteColor = biome.id === 'laboratorium' ? '#67e8f9' : biome.id === 'bengkel' ? '#fde047' : biome.id === 'nusantara' ? '#fdba74' : '#ffffff';
    ctx.fillStyle = moteColor;
    for (let i = 0; i < 18; i++) {
      const mx = ((i * 137 + this.time * (14 + (i % 4) * 6) - this.camX * (0.2 + (i % 3) * 0.12)) % (visibleW + 60) + (visibleW + 60)) % (visibleW + 60) - 30;
      const my = 120 + ((i * 79) % 410) + Math.sin(this.time * 1.4 + i) * 18;
      ctx.globalAlpha = 0.2 + Math.sin(this.time * 2.2 + i * 1.7) * 0.14;
      ctx.beginPath();
      ctx.arc(mx, my, 2 + (i % 3) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawGround(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan']) {
    ctx.fillStyle = biome.groundBody;
    ctx.fillRect(0, GROUND_Y, this.config.worldWidth, VH - GROUND_Y);

    ctx.fillStyle = biome.groundTop;
    ctx.fillRect(0, GROUND_Y, this.config.worldWidth, 20);

    ctx.fillStyle = biome.groundDetail;
    for (let x = 20; x < this.config.worldWidth; x += 68) {
      ctx.fillRect(x, GROUND_Y + 34, 34, 14);
      ctx.fillRect(x + 28, GROUND_Y + 66, 26, 12);
    }

    ctx.fillStyle = biome.groundTop;
    for (let x = 0; x < this.config.worldWidth; x += 36) {
      ctx.beginPath();
      ctx.arc(x + 18, GROUND_Y + 18, 12, 0, Math.PI);
      ctx.fill();
    }

    ctx.strokeStyle = biome.groundTop;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let x = 24; x < this.config.worldWidth; x += 58) {
      const sway = Math.sin(this.time * 2.6 + x * 0.04) * 3;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 2);
      ctx.lineTo(x - 4 + sway, GROUND_Y - 10);
      ctx.moveTo(x + 6, GROUND_Y + 2);
      ctx.lineTo(x + 9 + sway, GROUND_Y - 8);
      ctx.stroke();
    }
  }

  private drawPlatforms(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan']) {
    for (const pl of this.platforms) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.roundRect(pl.x + 5, pl.y + 9, pl.w, pl.h, 10);
      ctx.fill();

      ctx.fillStyle = biome.platformBody;
      ctx.beginPath();
      ctx.roundRect(pl.x, pl.y, pl.w, pl.h, 8);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let rx = pl.x + 16; rx < pl.x + pl.w - 14; rx += 28) {
        ctx.beginPath();
        ctx.arc(rx, pl.y + pl.h - 7, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = biome.platformTop;
      ctx.beginPath();
      ctx.roundRect(pl.x, pl.y, pl.w, 10, [8, 8, 2, 2]);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.roundRect(pl.x + 6, pl.y + 2, pl.w - 12, 3, 2);
      ctx.fill();

      if (pl.moving) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(pl.x + 12, pl.y + pl.h / 2 + 2, 3.2, 0, Math.PI * 2);
        ctx.arc(pl.x + pl.w - 12, pl.y + pl.h / 2 + 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawHazards(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan']) {
    const spikeColor = biome.id === 'laboratorium' ? '#06b6d4' : biome.id === 'bengkel' ? '#f59e0b' : '#e11d48';
    for (const hz of this.hazards) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(hz.x, GROUND_Y - 5, hz.w, 8, 3);
      ctx.fill();

      const count = Math.max(4, Math.floor(hz.w / 14));
      const step = hz.w / count;
      ctx.fillStyle = spikeColor;
      for (let i = 0; i < count; i++) {
        const sx = hz.x + i * step;
        const pulse = Math.sin(this.time * 5 + i) * 1.6;
        ctx.beginPath();
        ctx.moveTo(sx + 1, GROUND_Y - 2);
        ctx.lineTo(sx + step / 2, GROUND_Y - 19 - pulse);
        ctx.lineTo(sx + step - 1, GROUND_Y - 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawPuzzleGates(ctx: CanvasRenderingContext2D) {
    for (const pg of this.puzzleGates) {
      ctx.save();
      ctx.strokeStyle = pg.opened ? '#34d399' : '#f59e0b';
      ctx.lineWidth = pg.opened ? 4 : 2.5;
      ctx.setLineDash(pg.opened ? [] : [6, 6]);
      ctx.beginPath();
      ctx.moveTo(pg.switchX, pg.switchY);
      ctx.lineTo(pg.switchX, GROUND_Y + 4);
      ctx.lineTo(pg.gateX, GROUND_Y + 4);
      ctx.stroke();
      ctx.restore();

      const pressDip = pg.opened ? 6 : 0;
      ctx.fillStyle = '#334155';
      ctx.fillRect(pg.switchX - 24, pg.switchY - 6, 48, 6);
      ctx.fillStyle = pg.opened ? '#10b981' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(pg.switchX - 18, pg.switchY - 14 + pressDip, 36, 10 - pressDip * 0.4, 4);
      ctx.fill();
      if (!pg.opened) {
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TUAS', pg.switchX, pg.switchY - 21);
      }

      const barrierH = Math.max(0, 128 * (1 - pg.openAnim));
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pg.gateX - 14, GROUND_Y - 140, 28, 14);
      if (barrierH > 2) {
        const pulse = 0.7 + Math.sin(this.time * 7) * 0.25;
        ctx.fillStyle = `rgba(245, 158, 11, ${pulse.toFixed(2)})`;
        ctx.fillRect(pg.gateX - 7, GROUND_Y - barrierH, 14, barrierH);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(pg.gateX - 2, GROUND_Y - barrierH + 4, 4, Math.max(0, barrierH - 8));
      } else {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
        ctx.fillRect(pg.gateX - 6, GROUND_Y - 126, 12, 126);
      }
    }
  }

  private drawSecretChests(ctx: CanvasRenderingContext2D) {
    for (const sc of this.secretChests) {
      const bob = sc.opened ? 0 : Math.sin(this.time * 3.8) * 3;
      ctx.save();
      ctx.translate(sc.x, sc.y + bob);
      if (!sc.opened) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
        ctx.beginPath();
        ctx.arc(0, -14, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = sc.opened ? '#64748b' : '#b45309';
      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 24, 5);
      ctx.fill();
      ctx.fillStyle = sc.opened ? '#94a3b8' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(-17, sc.opened ? -30 : -26, 34, 9, [5, 5, 2, 2]);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-3.5, -17, 7, 7);
      ctx.restore();
    }
  }

  private drawPatrols(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan']) {
    const bodyCol = biome.id === 'laboratorium' ? '#0284c7' : biome.id === 'bengkel' ? '#ea580c' : '#7c3aed';
    for (const pt of this.patrols) {
      const stunned = pt.stunTimer > 0;
      const bob = stunned ? 4 : Math.abs(Math.sin(this.time * 8)) * 4;
      ctx.save();
      ctx.translate(pt.x, pt.y + bob);
      ctx.scale(pt.dir, stunned ? 0.65 : 1);
      ctx.fillStyle = stunned ? '#64748b' : bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, -3, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(7.2, -3, 2, 0, Math.PI * 2);
      ctx.fill();
      if (!stunned) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(-4, -13);
        ctx.lineTo(0, -21);
        ctx.lineTo(4, -13);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawSprings(ctx: CanvasRenderingContext2D) {
    for (const sp of this.springs) {
      const lift = Math.sin(sp.bounce * Math.PI) * 14;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sp.x + 8, GROUND_Y);
      ctx.lineTo(sp.x + sp.w - 8, sp.y + 6 - lift);
      ctx.moveTo(sp.x + sp.w - 8, GROUND_Y);
      ctx.lineTo(sp.x + 8, sp.y + 6 - lift);
      ctx.stroke();

      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(sp.x, sp.y - lift, sp.w, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(sp.x + 8, sp.y + 3 - lift, sp.w - 16, 3);
    }
  }

  private drawStars(ctx: CanvasRenderingContext2D) {
    for (const st of this.config.stars) {
      if (this.collectedStars.has(st.id)) continue;
      const bob = Math.sin(this.time * 4 + st.x * 0.02) * 7;
      const sx = st.x;
      const sy = st.y + bob;

      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.arc(sx, sy, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.sin(this.time * 2.5 + st.x * 0.01) * 0.16);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 15 : 7;
        const a = (Math.PI * i) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawEnergyConduits(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan']) {
    if (this.config.missions.length === 0) return;
    const finishX = this.config.worldWidth - 135;
    const nodes = [
      ...this.config.missions.map(m => ({ x: m.x, active: this.solvedMissions.has(m.id) })),
      { x: finishX, active: this.canOpenPortal() },
    ];
    let prevX = 110;
    const conduitY = GROUND_Y + 6;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const lit = i === 0 ? this.solvedMissions.has(this.config.missions[0].id) : nodes[i - 1].active;
      ctx.save();
      ctx.lineWidth = lit ? 7 : 4;
      ctx.strokeStyle = lit ? '#34d399' : 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.moveTo(prevX, conduitY);
      ctx.lineTo(node.x, conduitY);
      ctx.stroke();

      if (lit) {
        const pulsePos = (this.time * 0.65 + i * 0.25) % 1;
        const px = prevX + (node.x - prevX) * pulsePos;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, conduitY, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = biome.beacon;
        ctx.globalAlpha = 0.25;
        ctx.setLineDash([10, 12]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(prevX, conduitY);
        ctx.lineTo(node.x, conduitY);
        ctx.stroke();
      }
      ctx.restore();
      prevX = node.x;
    }
  }

  private drawMissions(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan']) {
    const nextOpenIdx = this.config.missions.findIndex(m => !this.isMissionLocked(m.id));
    for (let i = 0; i < this.config.missions.length; i++) {
      const m = this.config.missions[i];
      const solved = this.solvedMissions.has(m.id);
      const lockedWrong = !this.allowRetryOnWrong && this.missionResults.get(m.id) === false;
      const retried = !solved && (this.attemptCounts.get(m.id) || 0) > 0;
      const isNext = i === nextOpenIdx;
      const near = this.nearbyMissionId === m.id && !solved && !lockedWrong;
      const bob = solved || lockedWrong ? 0 : Math.sin(this.time * 3.2 + i) * 5;

      if (solved) {
        const glow = ctx.createLinearGradient(m.x, GROUND_Y - 12, m.x, GROUND_Y - 220);
        glow.addColorStop(0, 'rgba(52, 211, 153, 0.34)');
        glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(m.x - 28, GROUND_Y - 220, 56, 208);
      } else if (isNext) {
        const haloR = 44 + Math.sin(this.time * 3.4) * 6;
        const halo = ctx.createRadialGradient(m.x, GROUND_Y - 60 + bob, 10, m.x, GROUND_Y - 60 + bob, haloR);
        halo.addColorStop(0, retried ? 'rgba(251, 191, 36, 0.42)' : 'rgba(56, 189, 248, 0.42)');
        halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(m.x, GROUND_Y - 60 + bob, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#334155';
      ctx.fillRect(m.x - 36, GROUND_Y - 12, 72, 12);

      const postColor = solved ? '#059669' : lockedWrong || retried ? '#d97706' : near ? '#0284c7' : biome.beacon;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = postColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(m.x - 24, GROUND_Y - 94 + bob, 48, 70, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = postColor;
      ctx.beginPath();
      ctx.arc(m.x, GROUND_Y - 60 + bob, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(solved ? '✓' : lockedWrong ? '×' : retried ? '↻' : '?', m.x, GROUND_Y - 59 + bob);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      const label = solved
        ? `Pos ${i + 1}: Aktif`
        : retried
          ? `Pos ${i + 1}: Coba lagi`
          : `Pos ${i + 1}: ${m.title}`;
      const lw = Math.max(92, ctx.measureText(label).width + 20);
      ctx.beginPath();
      ctx.roundRect(m.x - lw / 2, GROUND_Y - 130 + bob, lw, 24, 999);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, m.x, GROUND_Y - 118 + bob);

      if (near) {
        ctx.fillStyle = retried ? '#b45309' : '#0369a1';
        ctx.beginPath();
        ctx.roundRect(m.x - 68, GROUND_Y - 166 + bob, 136, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(retried ? 'E / Buka Ulang' : 'Tekan E / Buka', m.x, GROUND_Y - 152 + bob);
      }
    }
  }

  private drawFinishPortal(ctx: CanvasRenderingContext2D, biome: (typeof BIOMES)['hutan']) {
    const fx = this.config.worldWidth - 135;
    const allDone = this.canOpenPortal();
    const solvedOrLocked = this.allowRetryOnWrong ? this.solvedMissions.size : this.missionResults.size;
    const rem = Math.max(0, this.config.missions.length - solvedOrLocked);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fx - 54, GROUND_Y - 160, 18, 160);
    ctx.fillRect(fx + 36, GROUND_Y - 160, 18, 160);
    ctx.beginPath();
    ctx.roundRect(fx - 64, GROUND_Y - 178, 128, 28, 10);
    ctx.fill();

    if (allDone) {
      const grad = ctx.createRadialGradient(fx, GROUND_Y - 82, 8, fx, GROUND_Y - 82, 74);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.96)');
      grad.addColorStop(0.6, 'rgba(16, 185, 129, 0.65)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx - 46, GROUND_Y - 154, 92, 154);

      const swirlY = GROUND_Y - 76 + Math.sin(this.time * 4.2) * 26;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(fx, swirlY, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.fillRect(fx - 36, GROUND_Y - 150, 72, 150);
    }

    ctx.fillStyle = allDone ? '#34d399' : biome.beacon;
    ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(allDone ? 'GERBANG TERBUKA' : `SISA ${rem} POS`, fx, GROUND_Y - 164);
  }

  private drawDirectionIndicator(ctx: CanvasRenderingContext2D, visibleW: number) {
    if (this.finished || this.config.missions.length === 0) return;
    let targetX = this.config.worldWidth - 135;
    let targetLabel = 'Gerbang';
    let accent = '#10b981';

    if (!this.canOpenPortal()) {
      const nextIdx = this.config.missions.findIndex(m => !this.isMissionLocked(m.id));
      if (nextIdx < 0) return;
      const m = this.config.missions[nextIdx];
      targetX = m.x;
      const retried = (this.attemptCounts.get(m.id) || 0) > 0;
      targetLabel = retried ? `Pos ${nextIdx + 1} (Ulang)` : `Pos ${nextIdx + 1}`;
      accent = retried ? '#f59e0b' : '#0284c7';
    }

    const screenX = targetX - this.camX;
    if (screenX >= 48 && screenX <= visibleW - 48) return;

    const toRight = screenX > visibleW - 48;
    const distMeters = Math.max(1, Math.round(Math.abs(targetX - (this.px + this.pw / 2)) / 60));
    const text = toRight ? `${targetLabel} · ${distMeters}m ▶` : `◀ ${targetLabel} · ${distMeters}m`;

    ctx.save();
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    const padX = 14;
    const pillW = Math.max(108, ctx.measureText(text).width + padX * 2);
    const pillH = 34;
    const x = toRight ? visibleW - pillW - 14 : 14;
    const y = Math.round(VH * 0.34);

    ctx.fillStyle = 'rgba(8, 11, 20, 0.78)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + pillW / 2, y + pillH / 2 + 0.5);
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const footX = this.px + this.pw / 2;
    const footY = this.py + this.ph;
    const speedNorm = Math.min(1.25, Math.abs(this.vx) / MOVE_SPEED);
    const running = Math.abs(this.vx) > 25 && this.grounded;

    let pose: CharacterPose = 'idle';
    if (this.finished || this.cheerTimer > 0) pose = 'celebrate';
    else if (this.hurtTimer > 0) pose = 'hurt';
    else if (!this.grounded) pose = this.vy < 40 ? 'jump' : 'fall';
    else if (running) pose = speedNorm > 0.92 ? 'run' : 'walk';

    const heightAboveGround = Math.max(0, GROUND_Y - footY);
    const shScale = Math.max(0.42, 1 - heightAboveGround / 320);
    ctx.fillStyle = `rgba(0,0,0,${(0.22 * shScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(footX, GROUND_Y + 3, 22 * shScale, 5.5 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.hurtInvuln > 0 && Math.floor(this.time * 16) % 2 === 1) {
      ctx.globalAlpha = 0.52;
    }
    ctx.save();
    ctx.translate(footX, footY);
    drawCharacter2D(ctx, {
      avatarId: this.avatarId,
      time: this.time,
      pose,
      walkPhase: this.walkPhase,
      speedNorm,
      vyNorm: Math.max(-1, Math.min(1, this.vy / 560)),
      scaleX: this.scaleX,
      scaleY: this.scaleY,
      facing: this.facing,
      scale: 1.06,
      lean: running ? 0.1 * speedNorm : 0,
      animState: this.charAnim,
    });
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const a = 1 - p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
