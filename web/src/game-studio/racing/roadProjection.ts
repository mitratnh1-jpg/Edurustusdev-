import { sampleRoad, createRoadSample, HILL_AMP, type RoadTrack } from './roadTrack';

export { HILL_AMP };

export const VIEW_SAMPLES = 52;
export const VIEW_MAX_NORM = 1.3;
export const DEPTH_EXP = 0.62;
export const BEHIND_SCALE = 1.18;

export interface RoadView {
  curve: Float32Array;
  hill: Float32Array;
  step: number;
}

export function createRoadView(): RoadView {
  return {
    curve: new Float32Array(VIEW_SAMPLES + 1),
    hill: new Float32Array(VIEW_SAMPLES + 1),
    step: VIEW_MAX_NORM / VIEW_SAMPLES,
  };
}

const scratch = createRoadSample();

export function updateRoadView(view: RoadView, track: RoadTrack, z: number, ahead: number): void {
  const base = sampleRoad(track, z, scratch).height;
  const dn = view.step;
  let x = 0;
  let v = 0;
  for (let i = 0; i <= VIEW_SAMPLES; i++) {
    const s = sampleRoad(track, z + i * dn * ahead, scratch);
    view.curve[i] = x;
    view.hill[i] = s.height - base;
    x += v * dn;
    v += s.curve * dn;
  }
}

function lerpArr(arr: Float32Array, step: number, norm: number): number {
  if (norm <= 0) return 0;
  const f = Math.min(VIEW_SAMPLES - 1e-6, norm / step);
  const i = Math.floor(f);
  const t = f - i;
  return arr[i] + (arr[i + 1] - arr[i]) * t;
}

export function curveOffsetAt(view: RoadView, norm: number): number {
  return lerpArr(view.curve, view.step, norm);
}

export function hillAt(view: RoadView, norm: number): number {
  return lerpArr(view.hill, view.step, norm);
}

export function flatDepth(norm: number): number {
  return norm >= 0 ? Math.pow(Math.min(VIEW_MAX_NORM, norm), DEPTH_EXP) : norm * BEHIND_SCALE;
}

export function screenDepth(view: RoadView, norm: number, hillScale: number): number {
  const d = flatDepth(norm);
  return norm > 0 ? d + hillAt(view, norm) * HILL_AMP * hillScale : d;
}

export function normFromDepth(view: RoadView, depth: number, hillScale: number): number {
  if (depth <= 0) return depth / BEHIND_SCALE;
  let lo = 0;
  let hi = VIEW_MAX_NORM + 0.1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    if (screenDepth(view, mid, hillScale) < depth) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}
