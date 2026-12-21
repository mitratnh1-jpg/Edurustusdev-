import type { KartClass } from '../config/vehicles';

export interface RaceResult {
  totalTime: number;
  lapTimes: number[];
  bestLap: number;
  topSpeed: number;
  collisions: number;
  driftsCompleted: number;
  kartClass: KartClass;
}

export interface HudSnapshot {
  phase: 'countdown' | 'racing' | 'finished';
  countdown: number;
  speed: number;
  topSpeed: number;
  lap: number;
  laps: number;
  time: number;
  lapTime: number;
  turboEnergy: number;
  boosting: boolean;
  drifting: boolean;
  driftTier: number;
  checkpoint: number;
  checkpoints: number;
  bestLap: number;
}

export type KartGameEvent =
  | { type: 'race:started'; sessionId: string }
  | { type: 'race:checkpoint'; checkpointId: string }
  | { type: 'race:lap'; lap: number }
  | { type: 'race:finished'; result: RaceResult }
  | { type: 'race:paused' }
  | { type: 'race:resumed' };

export interface KartGameBridge {
  start(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  destroy(): void;
}

export interface KartGameCallbacks {
  onHud: (s: HudSnapshot) => void;
  onEvent: (e: KartGameEvent) => void;
}
