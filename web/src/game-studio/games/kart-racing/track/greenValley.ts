import type { TrackDefinition } from './trackPath';

export const GREEN_VALLEY: TrackDefinition = {
  id: 'green-valley',
  name: 'Green Valley Circuit',
  laps: 3,
  halfWidth: 95,
  samplesPerSegment: 22,
  startOffset: 140,
  checkpoints: [0.2, 0.4, 0.6, 0.8],
  ramps: [{ s: 1500, length: 110 }, { s: 9900, length: 110 }],
  shortcuts: [{ s: 7100, length: 1300, side: 1, depth: 200 }],
  itemBoxes: [
    { s: 900, offsets: [-50, 0, 50] },
    { s: 3300, offsets: [-50, 0, 50] },
    { s: 5600, offsets: [-50, 0, 50] },
    { s: 8200, offsets: [-50, 0, 50] },
    { s: 11000, offsets: [-50, 0, 50] },
  ],
  knowledgeGates: [0.3, 0.55, 0.85],
  control: [
    [0, 0], [1200, -120], [2400, 0], [3150, 520], [3050, 1350], [2250, 1750], [1750, 1250],
    [1150, 1550], [950, 2350], [100, 2550], [-650, 1950], [-550, 1100], [-950, 500], [-520, -250],
  ],
};
