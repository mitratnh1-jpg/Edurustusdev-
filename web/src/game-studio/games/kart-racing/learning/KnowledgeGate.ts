export interface GateTrigger {
  lap: number;
  index: number;
  id: string;
}

export class GateTracker {
  private lap = 0;
  private next = 0;

  constructor(private readonly fractions: number[], private readonly length: number, private readonly laps: number) {}

  reset(): void {
    this.lap = 0;
    this.next = 0;
  }

  update(progress: number): GateTrigger | null {
    if (this.fractions.length === 0) return null;
    while (this.lap < this.laps) {
      if (this.next >= this.fractions.length) {
        if (progress >= (this.lap + 1) * this.length) {
          this.lap++;
          this.next = 0;
          continue;
        }
        return null;
      }
      const threshold = this.lap * this.length + this.fractions[this.next] * this.length;
      if (progress >= threshold) {
        const trigger = { lap: this.lap, index: this.next, id: `g${this.lap}-${this.next}` };
        this.next++;
        return trigger;
      }
      return null;
    }
    return null;
  }

  get total(): number {
    return this.fractions.length * this.laps;
  }
}
