import type { KartClass } from '../config/vehicles';
import type { KartDifficulty } from '../config/difficulty';
import type { ItemKind } from '../items/ItemSystem';
import type { Emotion } from './Emotion';

export type RaceMode = 'free' | 'knowledge';
export type ChallengeOutcome = 'correct' | 'wrong' | 'recovered' | 'skipped';

export interface Standing {
  name: string;
  isPlayer: boolean;
  place: number;
  finished: boolean;
  time: number;
}

export interface RaceResult {
  totalTime: number;
  lapTimes: number[];
  bestLap: number;
  topSpeed: number;
  collisions: number;
  driftsCompleted: number;
  jumps: number;
  itemsUsed: number;
  shortcutsUsed: number;
  respawns: number;
  place: number;
  standings: Standing[];
  kartClass: KartClass;
  mode: RaceMode;
}

export interface HudSnapshot {
  phase: 'countdown' | 'racing' | 'question' | 'finished';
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
  place: number;
  racers: number;
  item: ItemKind | null;
  shield: boolean;
  slowed: boolean;
  onDirt: boolean;
  airborne: boolean;
  recovering: boolean;
  emotion: Emotion;
}

export type KartGameEvent =
  | { type: 'race:started'; sessionId: string }
  | { type: 'race:checkpoint'; checkpointId: string }
  | { type: 'race:lap'; lap: number }
  | { type: 'learning:challenge'; challengeId: string; lap: number; index: number }
  | { type: 'learning:result'; challengeId: string; outcome: ChallengeOutcome }
  | { type: 'race:finished'; result: RaceResult }
  | { type: 'race:paused' }
  | { type: 'race:resumed' };

export interface KartGameBridge {
  start(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  resolveChallenge(outcome: ChallengeOutcome): void;
  destroy(): void;
}

export interface KartGameCallbacks {
  onHud: (s: HudSnapshot) => void;
  onEvent: (e: KartGameEvent) => void;
}

export type { KartDifficulty };
