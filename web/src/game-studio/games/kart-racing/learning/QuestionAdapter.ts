import type { Mission } from '../../../types';

function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class QuestionQueue {
  private pool: Mission[] = [];
  private rnd: () => number;
  private last = '';

  constructor(private readonly missions: Mission[], seed = 1) {
    this.rnd = mulberry(seed);
  }

  get size(): number {
    return this.missions.length;
  }

  next(): Mission | null {
    if (this.missions.length === 0) return null;
    if (this.pool.length === 0) {
      this.pool = [...this.missions];
      for (let i = this.pool.length - 1; i > 0; i--) {
        const j = Math.floor(this.rnd() * (i + 1));
        [this.pool[i], this.pool[j]] = [this.pool[j], this.pool[i]];
      }
      if (this.pool.length > 1 && this.pool[this.pool.length - 1].id === this.last) {
        const t = this.pool[0];
        this.pool[0] = this.pool[this.pool.length - 1];
        this.pool[this.pool.length - 1] = t;
      }
    }
    const m = this.pool.pop()!;
    this.last = m.id;
    return m;
  }
}

export function gradeLocal(m: Mission, idx: number): { correct: boolean; correctIndex: number } {
  const expected = typeof m.correctIndex === 'number' ? m.correctIndex : 0;
  return { correct: idx === expected, correctIndex: expected };
}
