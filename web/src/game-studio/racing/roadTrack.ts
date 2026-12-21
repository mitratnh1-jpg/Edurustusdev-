export type RoadZoneId = 'valley' | 'neon' | 'bridge' | 'storm' | 'final';

export type RoadSegmentType =
  | 'straight'
  | 'curve-left'
  | 'curve-right'
  | 'hill-up'
  | 'hill-down'
  | 'bridge'
  | 'split'
  | 'jump';

export type RoadSurface = 'normal' | 'wet' | 'mud' | 'boost';

export interface RoadSegment {
  type: RoadSegmentType;
  length: number;
  curveStrength: number;
  elevation: number;
  surface: RoadSurface;
  biomeId: RoadZoneId;
  obstaclePattern?: string;
  start: number;
  end: number;
  startHeight: number;
  startCurve: number;
  ease: number;
}

export interface RoadTrack {
  segments: RoadSegment[];
  length: number;
}

export interface RoadSample {
  curve: number;
  slope: number;
  height: number;
  surface: RoadSurface;
  type: RoadSegmentType;
  index: number;
  biomeId: RoadZoneId;
}

interface SegmentSpec {
  type: RoadSegmentType;
  weight: number;
  curve?: number;
  elevation?: number;
  surface?: RoadSurface;
  obstaclePattern?: string;
}

export const ZONE_ORDER: RoadZoneId[] = ['valley', 'neon', 'bridge', 'storm', 'final'];

export const ZONE_ROAD_PLANS: Record<RoadZoneId, SegmentSpec[]> = {
  valley: [
    { type: 'straight', weight: 1 },
    { type: 'curve-left', weight: 1.4, curve: 0.5 },
    { type: 'hill-up', weight: 1.2, elevation: 0.7 },
    { type: 'bridge', weight: 1 },
    { type: 'curve-right', weight: 1.4, curve: 0.5 },
    { type: 'hill-down', weight: 1.2, elevation: -0.7 },
  ],
  neon: [
    { type: 'straight', weight: 0.8 },
    { type: 'curve-right', weight: 1.2, curve: 0.68 },
    { type: 'straight', weight: 0.7, surface: 'boost' },
    { type: 'curve-left', weight: 1.2, curve: 0.68 },
    { type: 'hill-up', weight: 1, elevation: 0.6 },
    { type: 'hill-down', weight: 1, elevation: -0.6 },
  ],
  bridge: [
    { type: 'bridge', weight: 0.9 },
    { type: 'curve-left', weight: 1, curve: 0.34 },
    { type: 'bridge', weight: 1.2 },
    { type: 'curve-right', weight: 1, curve: 0.34 },
    { type: 'jump', weight: 0.9, elevation: 0.55 },
    { type: 'bridge', weight: 0.8 },
  ],
  storm: [
    { type: 'straight', weight: 0.8 },
    { type: 'curve-right', weight: 1.2, curve: 0.62, surface: 'wet' },
    { type: 'straight', weight: 1, surface: 'wet' },
    { type: 'hill-down', weight: 1, elevation: -0.8, surface: 'wet' },
    { type: 'straight', weight: 0.7, surface: 'mud' },
    { type: 'curve-left', weight: 1.2, curve: 0.66, surface: 'wet' },
    { type: 'hill-up', weight: 1, elevation: 0.8 },
  ],
  final: [
    { type: 'straight', weight: 0.7 },
    { type: 'curve-left', weight: 1, curve: 0.6 },
    { type: 'curve-right', weight: 1, curve: 0.6 },
    { type: 'hill-up', weight: 1, elevation: 0.7 },
    { type: 'jump', weight: 0.8, elevation: 0.5 },
    { type: 'hill-down', weight: 1, elevation: -0.7 },
    { type: 'curve-right', weight: 0.8, curve: 0.72 },
    { type: 'straight', weight: 0.7, surface: 'boost' },
    { type: 'straight', weight: 1.1 },
  ],
};

export const SURFACE_TUNE: Record<RoadSurface, { grip: number; speed: number }> = {
  normal: { grip: 1, speed: 1 },
  wet: { grip: 0.78, speed: 0.98 },
  mud: { grip: 0.6, speed: 0.88 },
  boost: { grip: 1, speed: 1.1 },
};

export const HILL_AMP = 0.2;
export const HILL_DERIVATIVE_BUDGET = 0.4;
const MAX_UNIT = 700;
const MAX_EASE = 170;
const EASE_FRACTION = 0.4;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const smoothSlope = (t: number) => {
  const c = clamp01(t);
  return 6 * c * (1 - c);
};

function curveOf(spec: SegmentSpec): number {
  const m = spec.curve ?? 0;
  if (spec.type === 'curve-left') return -Math.abs(m);
  if (spec.type === 'curve-right') return Math.abs(m);
  return 0;
}

function elevationOf(spec: SegmentSpec): number {
  const e = spec.elevation ?? 0;
  if (spec.type === 'hill-up') return Math.abs(e);
  if (spec.type === 'hill-down') return -Math.abs(e);
  if (spec.type === 'jump') return Math.abs(e);
  return 0;
}

export function buildRoadTrack(trackLength: number, viewAhead = 1500): RoadTrack {
  const total = Math.max(1000, trackLength);
  const slopeCap = HILL_DERIVATIVE_BUDGET / (HILL_AMP * Math.max(400, viewAhead));
  const zoneLen = total / ZONE_ORDER.length;
  const segments: RoadSegment[] = [];
  let cursor = 0;
  let height = 0;
  let prevCurve = 0;
  ZONE_ORDER.forEach((zoneId, zi) => {
    const plan = ZONE_ROAD_PLANS[zoneId];
    const sumW = plan.reduce((a, s) => a + s.weight, 0);
    const cycles = Math.max(1, Math.round(zoneLen / (sumW * MAX_UNIT)));
    const unit = zoneLen / (sumW * cycles);
    const zoneEnd = zi === ZONE_ORDER.length - 1 ? total : zoneLen * (zi + 1);
    for (let c = 0; c < cycles; c++) {
      for (const spec of plan) {
        const length = unit * spec.weight;
        const start = cursor;
        const end = Math.min(zoneEnd, start + length);
        if (end - start < 1) continue;
        const curve = curveOf(spec);
        const rawElevation = elevationOf(spec);
        const reach = spec.type === 'jump' ? slopeCap * (end - start) / Math.PI : (slopeCap * (end - start)) / 1.5;
        const elevation = Math.sign(rawElevation) * Math.min(Math.abs(rawElevation), reach);
        segments.push({
          type: spec.type,
          length: end - start,
          curveStrength: curve,
          elevation,
          surface: spec.surface ?? 'normal',
          biomeId: zoneId,
          obstaclePattern: spec.obstaclePattern,
          start,
          end,
          startHeight: height,
          startCurve: prevCurve,
          ease: Math.min(MAX_EASE, (end - start) * EASE_FRACTION),
        });
        if (spec.type !== 'jump') height += elevation;
        prevCurve = curve;
        cursor = end;
      }
    }
    if (cursor < zoneEnd) {
      const last = segments[segments.length - 1];
      last.end = zoneEnd;
      last.length = zoneEnd - last.start;
      cursor = zoneEnd;
    }
  });
  return { segments, length: total };
}

function findSegment(track: RoadTrack, z: number): number {
  const segs = track.segments;
  let lo = 0;
  let hi = segs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (segs[mid].start <= z) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function createRoadSample(): RoadSample {
  return { curve: 0, slope: 0, height: 0, surface: 'normal', type: 'straight', index: 0, biomeId: 'valley' };
}

export function sampleRoad(track: RoadTrack, z: number, out: RoadSample = createRoadSample()): RoadSample {
  const clampedZ = Math.max(0, Math.min(track.length - 1e-6, z));
  const idx = findSegment(track, clampedZ);
  const seg = track.segments[idx];
  const local = clampedZ - seg.start;
  const curveT = seg.ease > 0 ? smooth(local / seg.ease) : 1;
  out.curve = seg.startCurve + (seg.curveStrength - seg.startCurve) * curveT;
  const t = seg.length > 0 ? local / seg.length : 0;
  if (seg.type === 'jump') {
    out.height = seg.startHeight + Math.sin(Math.PI * clamp01(t)) * seg.elevation;
    out.slope = seg.length > 0 ? (Math.PI * Math.cos(Math.PI * clamp01(t)) * seg.elevation) / seg.length : 0;
  } else {
    out.height = seg.startHeight + smooth(t) * seg.elevation;
    out.slope = seg.length > 0 ? (smoothSlope(t) * seg.elevation) / seg.length : 0;
  }
  out.surface = seg.surface;
  out.type = seg.type;
  out.index = idx;
  out.biomeId = seg.biomeId;
  return out;
}

const SLOPE_SPEED_K = 26;
const SLOPE_SPEED_LIMIT = 0.07;
export const CURVE_PUSH = 1.1;

export function slopeSpeedFactor(slope: number): number {
  const v = Math.max(-SLOPE_SPEED_LIMIT, Math.min(SLOPE_SPEED_LIMIT, slope * SLOPE_SPEED_K));
  return 1 - v;
}

export function curveLateralForce(curve: number, speedRatio: number): number {
  const r = Math.max(0, Math.min(1.4, speedRatio));
  return -curve * r * r * CURVE_PUSH;
}
