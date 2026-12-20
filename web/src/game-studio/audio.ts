import { readPrefs } from './controls';

export function buzz(pattern: number | number[]): void {
  try {
    if (!readPrefs().haptic) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    return;
  }
}

const VOLUME_KEY = 'rutusdev.game-studio.volume.v1';

function readStoredVolume(): number {
  try {
    const saved = localStorage.getItem(VOLUME_KEY);
    if (saved === null || saved.trim() === '') return 0.75;
    const raw = Number(saved);
    if (Number.isFinite(raw) && raw >= 0 && raw <= 1) return raw;
  } catch {
    return 0.75;
  }
  return 0.75;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private volume = readStoredVolume();

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0.0001 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(v: number) {
    const next = Math.max(0, Math.min(1, v));
    this.volume = next;
    try {
      localStorage.setItem(VOLUME_KEY, String(next));
    } catch {
      void 0;
    }
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(Math.max(0.0001, next), this.ctx.currentTime, 0.02);
    }
  }

  private ensure(): AudioContext | null {
    if (this.muted || this.volume <= 0.001 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private ensureNoise(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) return this.noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, gainPeak: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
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
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.025);
  }

  private noiseBurst(
    dur: number,
    startFreq: number,
    endFreq: number,
    q: number,
    gainPeak: number,
    delay = 0,
    filterType: BiquadFilterType = 'bandpass',
  ) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, t);
    filter.frequency.setValueAtTime(startFreq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.02, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  jump() {
    this.tone(240, 520, 0.14, 'triangle', 0.14);
  }

  spring() {
    this.tone(220, 760, 0.24, 'sine', 0.16);
  }

  star() {
    this.tone(740, 990, 0.09, 'sine', 0.12);
    this.tone(1120, 1480, 0.12, 'triangle', 0.1, 0.055);
  }

  open() {
    this.tone(440, 587, 0.12, 'triangle', 0.11);
  }

  correct() {
    buzz([20, 40, 30]);
    this.tone(523.25, 523.25, 0.12, 'triangle', 0.13, 0);
    this.tone(659.25, 659.25, 0.13, 'triangle', 0.13, 0.07);
    this.tone(783.99, 783.99, 0.14, 'sine', 0.12, 0.14);
    this.tone(1046.5, 1174.66, 0.22, 'sine', 0.11, 0.2);
  }

  wrong() {
    buzz(70);
    this.tone(220, 165, 0.16, 'triangle', 0.12, 0);
    this.tone(175, 128, 0.22, 'sawtooth', 0.055, 0.1);
    this.noiseBurst(0.09, 420, 180, 1.4, 0.04, 0, 'lowpass');
  }

  win() {
    buzz([40, 60, 40, 60, 120]);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.tone(n, n, 0.24, 'triangle', 0.14, idx * 0.095));
    this.noiseBurst(0.28, 1800, 3600, 2.2, 0.035, 0.28, 'bandpass');
  }

  pick() {
    this.tone(480, 620, 0.065, 'sine', 0.08);
  }

  unlock() {
    buzz(30);
    this.tone(392, 523.25, 0.14, 'triangle', 0.12, 0);
    this.tone(587.33, 783.99, 0.22, 'sine', 0.13, 0.1);
  }

  boost() {
    this.noiseBurst(0.38, 480, 2800, 1.6, 0.12, 0, 'bandpass');
    this.tone(185, 680, 0.28, 'sawtooth', 0.065, 0);
    this.tone(370, 1120, 0.26, 'triangle', 0.1, 0.04);
    this.tone(740, 1380, 0.16, 'sine', 0.08, 0.12);
  }

  flip() {
    this.noiseBurst(0.085, 950, 2600, 1.9, 0.09, 0, 'bandpass');
    this.tone(540, 280, 0.055, 'triangle', 0.075, 0);
  }

  snap() {
    this.tone(290, 460, 0.075, 'sine', 0.1);
    this.noiseBurst(0.045, 1600, 700, 2.5, 0.05, 0, 'highpass');
  }

  combo(level = 2) {
    const base = Math.min(920, 520 + level * 65);
    this.tone(base, base * 1.12, 0.09, 'triangle', 0.12, 0);
    this.tone(base * 1.25, base * 1.5, 0.16, 'sine', 0.13, 0.065);
    this.tone(base * 1.5, base * 2, 0.18, 'sine', 0.09, 0.13);
  }

  checkpoint() {
    this.tone(587.33, 587.33, 0.09, 'triangle', 0.11, 0);
    this.tone(880, 1046.5, 0.18, 'sine', 0.12, 0.08);
  }

  collect() {
    this.tone(880, 1240, 0.07, 'sine', 0.1, 0);
    this.tone(1320, 1580, 0.1, 'triangle', 0.085, 0.04);
  }

  countdown(go = false) {
    if (go) {
      this.tone(659.25, 880, 0.16, 'triangle', 0.14, 0);
      this.tone(1046.5, 1174.66, 0.22, 'sine', 0.13, 0.06);
      this.noiseBurst(0.22, 700, 2400, 1.5, 0.07, 0.02, 'bandpass');
      return;
    }
    this.tone(440, 415, 0.1, 'triangle', 0.11, 0);
  }
}

export const sound = new SoundEngine();
