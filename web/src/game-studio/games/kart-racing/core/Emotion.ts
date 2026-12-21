export type Emotion = 'santai' | 'fokus' | 'semangat' | 'terkejut' | 'antusias' | 'tegang' | 'gembira' | 'kecewa';

export const EMOTION_LABEL: Record<Emotion, string> = {
  santai: 'Santai',
  fokus: 'Fokus',
  semangat: 'Bersemangat',
  terkejut: 'Terkejut!',
  antusias: 'Antusias',
  tegang: 'Tegang',
  gembira: 'Gembira!',
  kecewa: 'Kecewa',
};

export const EMOTION_COLOR: Record<Emotion, string> = {
  santai: '#86efac',
  fokus: '#7dd3fc',
  semangat: '#c4b5fd',
  terkejut: '#fca5a5',
  antusias: '#fdba74',
  tegang: '#fde68a',
  gembira: '#fde047',
  kecewa: '#cbd5e1',
};

/** Seberapa lama satu emosi bertahan sebelum boleh diganti (detik), agar tidak berkedip. */
export const EMOTION_HOLD: Record<Emotion, number> = {
  santai: 0.5,
  fokus: 0.6,
  semangat: 0.5,
  terkejut: 1.3,
  antusias: 0.9,
  tegang: 0.8,
  gembira: 99,
  kecewa: 99,
};

const PRIORITY: Record<Emotion, number> = { santai: 0, fokus: 1, tegang: 2, semangat: 3, antusias: 4, terkejut: 5, gembira: 6, kecewa: 6 };

export interface EmotionContext {
  finished: boolean;
  place: number;
  racers: number;
  crashed: boolean;
  boosting: boolean;
  drifting: boolean;
  nearFinish: boolean;
  speedFrac: number;
}

/** Emosi yang cocok untuk situasi saat ini. Prioritas: hasil akhir, tabrakan, turbo, drift, hampir finis, ngebut. */
export function pickEmotion(c: EmotionContext): Emotion {
  if (c.finished) return c.place <= Math.ceil(c.racers / 2) ? 'gembira' : 'kecewa';
  if (c.crashed) return 'terkejut';
  if (c.boosting) return 'antusias';
  if (c.drifting) return 'semangat';
  if (c.nearFinish) return 'tegang';
  if (c.speedFrac > 0.85) return 'fokus';
  return 'santai';
}

/** Mengganti emosi hanya bila yang lama sudah cukup lama tampil atau yang baru lebih penting. */
export function settleEmotion(cur: Emotion, heldFor: number, next: Emotion): Emotion {
  if (next === cur) return cur;
  if (PRIORITY[next] > PRIORITY[cur] || heldFor >= EMOTION_HOLD[cur]) return next;
  return cur;
}
