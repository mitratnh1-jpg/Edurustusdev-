import { readPrefs } from './controls';

export function buzz(pattern: number | number[]): void {
  try {
    if (!readPrefs().haptic) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    return;
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(m: boolean) {
    this.muted = m;
  }

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, gainPeak: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  jump() {
    this.tone(240, 520, 0.14, 'triangle', 0.12);
  }

  spring() {
    this.tone(220, 760, 0.24, 'sine', 0.14);
  }

  star() {
    this.tone(740, 990, 0.09, 'sine', 0.1);
    this.tone(1120, 1480, 0.12, 'triangle', 0.08, 0.055);
  }

  open() {
    this.tone(440, 587, 0.12, 'triangle', 0.09);
  }

  correct() {
    buzz([20, 40, 30]);
    this.tone(523.25, 523.25, 0.11, 'triangle', 0.12, 0);
    this.tone(659.25, 659.25, 0.12, 'triangle', 0.12, 0.08);
    this.tone(783.99, 1046.5, 0.22, 'sine', 0.12, 0.16);
  }

  wrong() {
    buzz(70);
    this.tone(240, 185, 0.18, 'sawtooth', 0.06, 0);
    this.tone(190, 140, 0.2, 'sawtooth', 0.06, 0.11);
  }

  win() {
    buzz([40, 60, 40, 60, 120]);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.tone(n, n, 0.24, 'triangle', 0.12, idx * 0.095));
  }

  pick() {
    this.tone(480, 620, 0.07, 'sine', 0.07);
  }

  unlock() {
    buzz(30);
    this.tone(392, 523.25, 0.14, 'triangle', 0.11, 0);
    this.tone(587.33, 783.99, 0.22, 'sine', 0.12, 0.1);
  }

  boost() {
    this.tone(260, 740, 0.2, 'sawtooth', 0.06, 0);
    this.tone(520, 980, 0.18, 'triangle', 0.08, 0.05);
  }
}

export const sound = new SoundEngine();
