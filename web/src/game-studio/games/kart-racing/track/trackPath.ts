export interface TrackPoint {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  s: number;
  half: number;
}

export interface TrackDefinition {
  id: string;
  name: string;
  laps: number;
  halfWidth: number;
  control: Array<[number, number]>;
  checkpoints: number[];
  startOffset: number;
  samplesPerSegment: number;
  ramps: RampDefinition[];
  shortcuts: ShortcutDefinition[];
  itemBoxes: ItemBoxDefinition[];
  knowledgeGates: number[];
  obstacles?: TrackObstacleDefinition[];
}

export interface RampDefinition {
  s: number;
  length: number;
}

export interface ShortcutDefinition {
  s: number;
  length: number;
  side: 1 | -1;
  depth: number;
}

export interface ItemBoxDefinition {
  s: number;
  offsets: number[];
}

export interface TrackObstacleDefinition {
  id: string;
  kind: 'log' | 'rock';
  s: number;
  d: number;
  radius: number;
}

export interface TrackQuery {
  s: number;
  d: number;
  half: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
}

export interface Track {
  def: TrackDefinition;
  points: TrackPoint[];
  length: number;
  query(x: number, y: number): TrackQuery;
  pointAt(s: number): TrackPoint;
  limit(s: number, side: number): number;
  rampAt(s: number): boolean;
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildTrack(def: TrackDefinition): Track {
  const c = def.control;
  const n = c.length;
  const raw: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const p0 = c[(i - 1 + n) % n];
    const p1 = c[i];
    const p2 = c[(i + 1) % n];
    const p3 = c[(i + 2) % n];
    for (let k = 0; k < def.samplesPerSegment; k++) {
      const t = k / def.samplesPerSegment;
      raw.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  const m = raw.length;
  const points: TrackPoint[] = [];
  let acc = 0;
  for (let i = 0; i < m; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % m];
    const prev = raw[(i - 1 + m) % m];
    let tx = b[0] - prev[0];
    let ty = b[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    points.push({ x: a[0], y: a[1], tx, ty, nx: -ty, ny: tx, s: acc, half: def.halfWidth });
    acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const length = acc;

  const pointAt = (sIn: number): TrackPoint => {
    let s = sIn % length;
    if (s < 0) s += length;
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (points[mid].s <= s) lo = mid;
      else hi = mid - 1;
    }
    const a = points[lo];
    const b = points[(lo + 1) % m];
    const segLen = lo === m - 1 ? length - a.s : b.s - a.s;
    const f = segLen > 0 ? (s - a.s) / segLen : 0;
    const tx = a.tx + (b.tx - a.tx) * f;
    const ty = a.ty + (b.ty - a.ty) * f;
    const tl = Math.hypot(tx, ty) || 1;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, tx: tx / tl, ty: ty / tl, nx: -ty / tl, ny: tx / tl, s, half: a.half };
  };

  const query = (x: number, y: number): TrackQuery => {
    let best = Infinity;
    let bi = 0;
    let bf = 0;
    for (let i = 0; i < m; i++) {
      const a = points[i];
      const b = points[(i + 1) % m];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const l2 = abx * abx + aby * aby;
      let f = l2 > 0 ? ((x - a.x) * abx + (y - a.y) * aby) / l2 : 0;
      f = f < 0 ? 0 : f > 1 ? 1 : f;
      const px = a.x + abx * f;
      const py = a.y + aby * f;
      const d2 = (x - px) * (x - px) + (y - py) * (y - py);
      if (d2 < best) {
        best = d2;
        bi = i;
        bf = f;
      }
    }
    const a = points[bi];
    const b = points[(bi + 1) % m];
    const segLen = bi === m - 1 ? length - a.s : b.s - a.s;
    const s = (a.s + segLen * bf) % length;
    const cx = a.x + (b.x - a.x) * bf;
    const cy = a.y + (b.y - a.y) * bf;
    const tx0 = a.tx + (b.tx - a.tx) * bf;
    const ty0 = a.ty + (b.ty - a.ty) * bf;
    const tl = Math.hypot(tx0, ty0) || 1;
    const tx = tx0 / tl;
    const ty = ty0 / tl;
    const nx = -ty;
    const ny = tx;
    return { s, d: (x - cx) * nx + (y - cy) * ny, half: a.half, cx, cy, tx, ty, nx, ny };
  };

  const wrapS = (s: number) => ((s % length) + length) % length;

  const limit = (sIn: number, side: number): number => {
    let ext = 0;
    const s = wrapS(sIn);
    for (const sc of def.shortcuts) {
      if (sc.side !== side) continue;
      let u = (s - sc.s) / sc.length;
      if (u < 0) u += length / sc.length;
      if (u >= 0 && u <= 1) ext = Math.max(ext, sc.depth * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)));
    }
    return def.halfWidth + ext;
  };

  const rampAt = (sIn: number): boolean => {
    const s = wrapS(sIn);
    for (const r of def.ramps) {
      let u = s - r.s;
      if (u < 0) u += length;
      if (u >= 0 && u <= r.length) return true;
    }
    return false;
  };

  return { def, points, length, query, pointAt, limit, rampAt };
}

export interface LapEvent {
  type: 'checkpoint' | 'lap' | 'finish';
  index: number;
  lap: number;
  time: number;
  lapTime?: number;
}

export class LapSystem {
  readonly laps: number;
  readonly length: number;
  readonly checkpoints: number[];
  progress: number;
  lap = 0;
  nextCheckpoint = 0;
  finished = false;
  lapTimes: number[] = [];
  private lastS: number;
  private lapStart = 0;

  constructor(track: Track, startS: number) {
    this.laps = track.def.laps;
    this.length = track.length;
    this.checkpoints = track.def.checkpoints;
    this.lastS = startS;
    this.progress = startS > this.length / 2 ? startS - this.length : startS;
  }

  update(s: number, time: number): LapEvent[] {
    const events: LapEvent[] = [];
    if (this.finished) return events;
    let delta = s - this.lastS;
    if (delta > this.length / 2) delta -= this.length;
    else if (delta < -this.length / 2) delta += this.length;
    this.lastS = s;
    this.progress += delta;
    const base = this.lap * this.length;
    while (this.nextCheckpoint < this.checkpoints.length && this.progress >= base + this.checkpoints[this.nextCheckpoint] * this.length) {
      events.push({ type: 'checkpoint', index: this.nextCheckpoint, lap: this.lap, time });
      this.nextCheckpoint++;
    }
    if (this.nextCheckpoint >= this.checkpoints.length && this.progress >= base + this.length) {
      const lapTime = time - this.lapStart;
      this.lapTimes.push(lapTime);
      this.lapStart = time;
      this.lap++;
      this.nextCheckpoint = 0;
      if (this.lap >= this.laps) {
        this.finished = true;
        events.push({ type: 'finish', index: this.lap, lap: this.lap, time, lapTime });
      } else {
        events.push({ type: 'lap', index: this.lap, lap: this.lap, time, lapTime });
      }
    }
    return events;
  }

  fraction(): number {
    return Math.max(0, Math.min(1, this.progress / (this.laps * this.length)));
  }
}
