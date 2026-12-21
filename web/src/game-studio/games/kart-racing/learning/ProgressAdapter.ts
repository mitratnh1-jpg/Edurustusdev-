import type { EngineSnapshot } from '../../../types';

export interface LearningTally {
  correct: number;
  wrong: number;
  asked: number;
  planned: number;
  score: number;
  maxScore: number;
  elapsedSec: number;
}

export function buildSnapshot(t: LearningTally, status: EngineSnapshot['status']): EngineSnapshot {
  return {
    score: t.score,
    stars: t.correct,
    starsTotal: t.planned,
    missionsDone: t.asked,
    missionsTotal: t.planned,
    missionsSolved: t.correct,
    missionsAttempted: t.asked,
    correctCount: t.correct,
    wrongCount: t.wrong,
    elapsedSec: Math.round(t.elapsedSec),
    nearbyMissionId: null,
    status,
  };
}
