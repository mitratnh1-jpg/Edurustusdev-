import type { TrackDefinition } from './trackPath';

export const GREEN_VALLEY: TrackDefinition = {
  id: 'green-valley',
  name: 'Nusantara Greenway',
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
  // Rintangan ditempatkan di jalur, tetapi selalu menyisakan ruang aman untuk dilewati.
  obstacles: [
    { id: 'log-east-1', kind: 'log', s: 2850, d: -28, radius: 42 },
    { id: 'river-rock-1', kind: 'rock', s: 4550, d: 42, radius: 34 },
    { id: 'log-village-1', kind: 'log', s: 7850, d: 24, radius: 40 },
    { id: 'rock-field-1', kind: 'rock', s: 10450, d: -44, radius: 36 },
  ],
  control: [
    [0, 0], [1200, -120], [2400, 0], [3150, 520], [3050, 1350], [2250, 1750], [1750, 1250],
    [1150, 1550], [950, 2350], [100, 2550], [-650, 1950], [-550, 1100], [-950, 500], [-520, -250],
  ],
};
