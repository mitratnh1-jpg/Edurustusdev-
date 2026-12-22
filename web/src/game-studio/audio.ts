import { readPrefs } from './controls';

export function buzz(pattern: number | number[]): void {
  try {
    if (!readPrefs().haptic) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    return;
  }
}

function silentWavUrl(): string {
  const n = 800;
  const b = new ArrayBuffer(44 + n);
  const v = new DataView(b);
  const put = (o: number, t: string) => {
    for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i));
  };
  put(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  put(8, 'WAVE');
  put(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  put(36, 'data');
  v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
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
  private reverbSend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private stepSide = false;
  private lastStep = 0;
  private eng: {
    kind: string;
    oscs: OscillatorNode[];
    lfo: OscillatorNode;
    noise: AudioBufferSourceNode;
    body: GainNode;
    lp: BiquadFilterNode;
    vol: GainNode;
    lfoDepth: GainNode;
    wind: GainNode;
    windBp: BiquadFilterNode;
    rumble: GainNode;
    rpm: number;
  } | null = null;
  private volume = readStoredVolume();
  private wakeInstalled = false;
  private keepAlive: HTMLAudioElement | null = null;

  /** Browser hanya mengizinkan suara setelah sentuhan atau tombol. Setiap interaksi menghidupkan lagi konteks yang tertidur. */
  private installWake() {
    if (this.wakeInstalled || typeof window === 'undefined') return;
    this.wakeInstalled = true;
    const wake = () => this.wake();
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
      window.addEventListener(ev, wake, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) wake();
    });
    window.addEventListener('pageshow', wake);
  }

  private wake() {
    if (this.muted || this.volume <= 0.001) return;
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'playback';
      else if (!this.keepAlive && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
        const a = new Audio(silentWavUrl());
        a.loop = true;
        a.setAttribute('playsinline', '');
        this.keepAlive = a;
      }
      if (this.keepAlive && this.keepAlive.paused) this.keepAlive.play().catch(() => undefined);
    } catch {
      void 0;
    }
    const ctx = this.ensure();
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => undefined);
  }

  constructor() {
    this.installWake();
  }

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
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.22;
      this.master.connect(comp);
      const makeup = this.ctx.createGain();
      makeup.gain.value = 1.7;
      comp.connect(makeup);
      makeup.connect(this.ctx.destination);
      const verb = this.ctx.createConvolver();
      verb.buffer = this.buildImpulse(this.ctx);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 1;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.34;
      this.reverbSend.connect(verb);
      verb.connect(wet);
      wet.connect(this.master);
    }
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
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

  private buildImpulse(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 1.7);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const k = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.6) * (k < 0.012 ? k / 0.012 : 1);
      }
    }
    return buf;
  }

  private route(node: AudioNode, ctx: AudioContext, wet: number) {
    node.connect(this.master as GainNode);
    if (wet > 0 && this.reverbSend) {
      const send = ctx.createGain();
      send.gain.value = wet;
      node.connect(send);
      send.connect(this.reverbSend);
    }
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, gainPeak: number, delay = 0, wet = 0.5) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const end = t + dur + 0.12;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
    bus.gain.exponentialRampToValueAtTime(gainPeak * 0.45, t + dur * 0.55);
    bus.gain.exponentialRampToValueAtTime(0.0001, end);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(Math.min(9000, Math.max(freq, endFreq) * 7), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(600, Math.max(freq, endFreq) * 2.2), end);
    lp.connect(bus);
    const layers: { type: OscillatorType; detune: number; mul: number; g: number }[] = [
      { type, detune: -9, mul: 1, g: 0.55 },
      { type, detune: 9, mul: 1, g: 0.55 },
      { type: 'sine', detune: 0, mul: 0.5, g: 0.5 },
      { type: 'sine', detune: 0, mul: 2, g: 0.16 },
    ];
    for (const l of layers) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = l.type;
      osc.detune.value = l.detune;
      osc.frequency.setValueAtTime(freq * l.mul, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq * l.mul), t + dur);
      g.gain.value = l.g;
      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(end + 0.02);
    }
    this.route(bus, ctx, wet);
  }

  private noiseBurst(
    dur: number,
    startFreq: number,
    endFreq: number,
    q: number,
    gainPeak: number,
    delay = 0,
    filterType: BiquadFilterType = 'bandpass',
    wet = 0.35,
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
    gain.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.03, dur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    this.route(gain, ctx, wet);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  private boom(power = 1, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.45);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.34 * power, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    osc.connect(g);
    this.route(g, ctx, 0.25);
    osc.start(t);
    osc.stop(t + 0.75);
    this.noiseBurst(0.35, 900, 120, 0.8, 0.11 * power, delay, 'lowpass', 0.5);
  }

  private chord(freqs: number[], dur: number, gain: number, delay = 0, type: OscillatorType = 'sawtooth') {
    freqs.forEach((f, i) => this.tone(f, f, dur, type, gain / Math.sqrt(freqs.length), delay + i * 0.018, 0.65));
  }

  private riser(dur: number, from: number, to: number, gain: number, delay = 0) {
    this.noiseBurst(dur, from, to, 1.2, gain, delay, 'bandpass', 0.5);
    this.tone(from / 4, to / 4, dur, 'sawtooth', gain * 0.55, delay, 0.4);
  }

  private voice(f0: number, f1: number, dur: number, gainPeak: number, delay = 0, formants: [number, number] = [800, 1250], vibrato = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const end = t + dur;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, f1), end);
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.05, dur * 0.25));
    bus.gain.setValueAtTime(gainPeak, t + dur * 0.6);
    bus.gain.exponentialRampToValueAtTime(0.0001, end);
    for (const fc of formants) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = fc;
      bp.Q.value = 5;
      const g = ctx.createGain();
      g.gain.value = fc === formants[0] ? 1 : 0.7;
      osc.connect(bp);
      bp.connect(g);
      g.connect(bus);
    }
    if (vibrato > 0) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 6.5;
      depth.gain.value = vibrato;
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(end + 0.02);
    }
    this.route(bus, ctx, 0.25);
    osc.start(t);
    osc.stop(end + 0.02);
  }

  engineUpdate(kind: string, speed: number, gas: boolean, nitro: boolean) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    if (!this.eng || this.eng.kind !== kind) {
      this.engineStop(true);
      const rocket = kind === 'roket';
      const bike = kind === 'motor' || kind === 'sepeda';
      const body = ctx.createGain();
      body.gain.value = 1;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.4;
      lp.frequency.value = 500;
      const vol = ctx.createGain();
      vol.gain.value = 0.0001;
      body.connect(lp);
      lp.connect(vol);
      const defs: { type: OscillatorType; mul: number; detune: number; g: number }[] = rocket
        ? [
            { type: 'sawtooth', mul: 1, detune: -12, g: 0.4 },
            { type: 'triangle', mul: 0.5, detune: 8, g: 0.6 },
          ]
        : bike
          ? [
              { type: 'sawtooth', mul: 1, detune: -7, g: 0.5 },
              { type: 'square', mul: 0.5, detune: 5, g: 0.35 },
              { type: 'sawtooth', mul: 2, detune: 9, g: 0.14 },
            ]
          : [
              { type: 'sawtooth', mul: 1, detune: -9, g: 0.45 },
              { type: 'square', mul: 0.5, detune: 6, g: 0.4 },
              { type: 'sine', mul: 0.25, detune: 0, g: 0.5 },
            ];
      const oscs = defs.map(d => {
        const o = ctx.createOscillator();
        o.type = d.type;
        o.detune.value = d.detune;
        o.frequency.value = 50 * d.mul;
        (o as OscillatorNode & { mul?: number }).mul = d.mul;
        const g = ctx.createGain();
        g.gain.value = d.g;
        o.connect(g);
        g.connect(body);
        o.start();
        return o;
      });
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 20;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0;
      lfo.connect(lfoDepth);
      lfoDepth.connect(vol.gain);
      lfo.start();
      const noise = ctx.createBufferSource();
      noise.buffer = this.ensureNoise(ctx);
      noise.loop = true;
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.Q.value = 0.7;
      windBp.frequency.value = 800;
      const wind = ctx.createGain();
      wind.gain.value = 0.0001;
      noise.connect(windBp);
      windBp.connect(wind);
      const rumbleLp = ctx.createBiquadFilter();
      rumbleLp.type = 'lowpass';
      rumbleLp.frequency.value = rocket ? 420 : 240;
      const rumble = ctx.createGain();
      rumble.gain.value = 0.0001;
      noise.connect(rumbleLp);
      rumbleLp.connect(rumble);
      noise.start();
      this.route(vol, ctx, 0.06);
      wind.connect(this.master);
      rumble.connect(this.master);
      this.eng = { kind, oscs, lfo, noise, body, lp, vol, lfoDepth, wind, windBp, rumble, rpm: 0.1 };
    }
    const e = this.eng;
    if (!e) return;
    const t = ctx.currentTime;
    const rocket = kind === 'roket';
    const bike = kind === 'motor' || kind === 'sepeda';
    const s = Math.max(0, Math.min(1.4, speed));
    const gears = bike ? 5 : rocket ? 3 : 4;
    const gp = (s / 1.4) * gears;
    const gear = Math.min(gears - 1, Math.floor(gp));
    const frac = gp - gear;
    const fromSpeed = 0.2 + frac * 0.8;
    const target = gas || nitro ? Math.max(fromSpeed, 0.34) : s > 0.02 ? Math.max(0.12, fromSpeed * 0.5) : 0.08;
    e.rpm += (target - e.rpm) * (target < e.rpm ? 0.22 : 0.14);
    const base = rocket ? 58 : bike ? 82 : 46;
    const f = base * (1 + e.rpm * (bike ? 3.6 : 3.2) + gear * 0.06) * (nitro ? 1.1 : 1);
    for (const o of e.oscs) {
      const mul = (o as OscillatorNode & { mul?: number }).mul || 1;
      o.frequency.setTargetAtTime(f * mul, t, 0.05);
    }
    e.lp.frequency.setTargetAtTime(380 + e.rpm * (nitro ? 3600 : 2400), t, 0.06);
    const loud = (0.045 + e.rpm * 0.075) * (gas || nitro ? 1 : 0.5) + (nitro ? 0.03 : 0);
    e.vol.gain.setTargetAtTime(loud, t, 0.07);
    e.lfo.frequency.setTargetAtTime(Math.max(9, f * (bike ? 0.34 : 0.25)), t, 0.08);
    e.lfoDepth.gain.setTargetAtTime(loud * (bike ? 0.5 : 0.36), t, 0.08);
    e.wind.gain.setTargetAtTime(Math.pow(s / 1.4, 1.4) * 0.09 + (nitro ? 0.04 : 0), t, 0.1);
    e.windBp.frequency.setTargetAtTime(500 + s * 1300, t, 0.1);
    e.rumble.gain.setTargetAtTime((rocket ? 0.11 : 0.035) * (0.3 + e.rpm) * (gas || nitro ? 1 : 0.4), t, 0.1);
  }

  engineStop(now = false) {
    const e = this.eng;
    if (!e) return;
    this.eng = null;
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const fade = now ? 0.04 : 0.25;
    try {
      e.vol.gain.cancelScheduledValues(t);
      e.vol.gain.setTargetAtTime(0.0001, t, fade / 3);
      e.wind.gain.setTargetAtTime(0.0001, t, fade / 3);
      e.rumble.gain.setTargetAtTime(0.0001, t, fade / 3);
      for (const o of e.oscs) o.stop(t + fade + 0.1);
      e.lfo.stop(t + fade + 0.1);
      e.noise.stop(t + fade + 0.1);
    } catch {
      void 0;
    }
  }

  footstep() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastStep < 110) return;
    this.lastStep = now;
    this.stepSide = !this.stepSide;
    const k = this.stepSide ? 1 : 0.88;
    this.noiseBurst(0.07, 520 * k, 170, 1.1, 0.07, 0, 'lowpass', 0.06);
    this.tone(96 * k, 52, 0.08, 'sine', 0.05, 0, 0.04);
  }

  langkah(bahan: 'pasir' | 'rumput' | 'tanah' | 'batu' | 'kayu', kuat = 1) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastStep < 110) return;
    this.lastStep = now;
    this.stepSide = !this.stepSide;
    const k = this.stepSide ? 1 : 0.9;
    const v = Math.max(0.3, Math.min(1.6, kuat));
    if (bahan === 'pasir') this.noiseBurst(0.12, 1500 * k, 420, 0.8, 0.05 * v, 0, 'bandpass', 0.03);
    else if (bahan === 'rumput') this.noiseBurst(0.1, 2600 * k, 900, 0.9, 0.045 * v, 0, 'bandpass', 0.04);
    else if (bahan === 'batu') {
      this.noiseBurst(0.045, 2900 * k, 1100, 1.6, 0.06 * v, 0, 'bandpass', 0.14);
      this.tone(190 * k, 120, 0.05, 'triangle', 0.05 * v, 0, 0.1);
    } else if (bahan === 'kayu') {
      this.tone(150 * k, 92, 0.1, 'triangle', 0.1 * v, 0, 0.12);
      this.noiseBurst(0.05, 900 * k, 300, 1.4, 0.05 * v, 0, 'bandpass', 0.08);
    } else {
      this.noiseBurst(0.07, 520 * k, 170, 1.1, 0.07 * v, 0, 'lowpass', 0.06);
      this.tone(96 * k, 52, 0.08, 'sine', 0.05 * v, 0, 0.04);
    }
  }

  mendarat(bahan: 'pasir' | 'rumput' | 'tanah' | 'batu' | 'kayu', hentakan: number) {
    this.lastStep = 0;
    this.langkah(bahan, 1 + hentakan * 0.6);
    this.tone(88, 44, 0.12 + hentakan * 0.08, 'sine', 0.06 + hentakan * 0.1, 0, 0.05);
    if (hentakan > 0.35) buzz(18);
  }

  scream(pitch = 1) {
    buzz([60, 30, 90]);
    this.voice(430 * pitch, 880 * pitch, 0.22, 0.34, 0, [850, 1300], 14);
    this.voice(880 * pitch, 340 * pitch, 0.62, 0.34, 0.2, [800, 1200], 22);
    this.noiseBurst(0.5, 3200, 1400, 1.2, 0.05, 0.1, 'bandpass', 0.3);
  }

  private musik: { bab: number; langkah: number; timer: number } | null = null;

  private petik(freq: number, dur: number, puncak: number, type: OscillatorType) {
    const ctx = this.ensure();
    if (!ctx || !this.master || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.02;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(puncak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [kali, bagian] of [[1, 1], [2.01, 0.22]]) {
      const o = ctx.createOscillator();
      const b = ctx.createGain();
      o.type = type;
      o.frequency.value = freq * kali;
      b.gain.value = bagian;
      o.connect(b);
      b.connect(g);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
    this.route(g, ctx, 0.8);
  }

  musikPulau(bab: number | null) {
    if (typeof window === 'undefined') return;
    if (bab === null) {
      if (this.musik) window.clearInterval(this.musik.timer);
      this.musik = null;
      return;
    }
    if (this.musik) {
      this.musik.bab = bab;
      return;
    }
    const dasar = [293.66, 261.63, 220, 246.94, 329.63];
    const tangga = [
      [1, 1.122, 1.26, 1.498, 1.682, 2],
      [1, 1.189, 1.335, 1.498, 1.782, 2],
      [1, 1.067, 1.26, 1.498, 1.587, 2],
      [1, 1.067, 1.189, 1.498, 1.587, 2],
      [1, 1.122, 1.335, 1.498, 1.682, 2],
    ];
    const pola = [
      [0, -1, 2, -1, 4, 3, -1, 2, 5, -1, 3, -1, 2, 0, -1, -1],
      [0, -1, -1, 3, -1, 2, -1, -1, 4, -1, 3, -1, 1, -1, -1, -1],
      [0, -1, 3, -1, -1, 4, -1, -1, 5, -1, -1, 3, -1, 1, -1, -1],
      [0, 1, -1, 3, 4, -1, 3, -1, 5, 4, -1, 3, 1, -1, 0, -1],
      [0, -1, 2, 3, -1, 5, -1, 4, 3, -1, 5, 4, -1, 2, -1, -1],
    ];
    const keadaan = { bab, langkah: 0, timer: 0 };
    keadaan.timer = window.setInterval(() => {
      if (this.muted || document.hidden) return;
      const b = keadaan.bab;
      const n = keadaan.langkah++;
      const nada = pola[b][n % 16];
      if (nada >= 0) this.petik(dasar[b] * tangga[b][nada] * (Math.floor(n / 16) % 2 && n % 4 === 0 ? 2 : 1), b === 2 ? 1.9 : 1.2, 0.034, b === 3 ? 'triangle' : 'sine');
      if (n % 8 === 0) this.petik(dasar[b] / 2, 2.6, 0.03, 'sine');
      if (b === 0 && n % 10 === 0) this.noiseBurst(0.42, 500, 1300, 0.7, 0.02, 0, 'bandpass', 0.6);
      if (b === 1 && (n * 7) % 13 === 0) { this.petik(2100, 0.09, 0.012, 'sine'); }
      if (b === 1 && (n * 7) % 13 === 1) this.petik(2600, 0.12, 0.012, 'sine');
      if (b === 2 && n % 3 === 0) this.noiseBurst(0.42, 1500, 900, 0.6, 0.011, 0, 'bandpass', 0.7);
    }, 430);
    this.musik = keadaan;
  }

  oops() {
    buzz([30, 30, 50]);
    this.voice(430, 320, 0.16, 0.26, 0, [650, 1050]);
    this.voice(360, 230, 0.26, 0.26, 0.2, [500, 900]);
  }

  cheer() {
    buzz([20, 30, 20, 30, 40]);
    this.voice(330, 560, 0.2, 0.28, 0, [720, 1150]);
    this.voice(480, 780, 0.34, 0.3, 0.17, [760, 1250], 8);
    this.chord([659.25, 783.99, 1046.5], 0.3, 0.12, 0.2, 'triangle');
    this.noiseBurst(0.3, 3000, 8000, 1.4, 0.05, 0.2, 'highpass', 0.6);
  }

  jump() {
    this.tone(260, 560, 0.16, 'triangle', 0.16, 0, 0.25);
    this.noiseBurst(0.08, 600, 2400, 1.2, 0.04, 0, 'bandpass', 0.2);
  }

  spring() {
    this.tone(220, 760, 0.24, 'sine', 0.16);
  }

  star() {
    this.tone(990, 1320, 0.16, 'sine', 0.12, 0, 0.8);
    this.tone(1480, 1980, 0.22, 'triangle', 0.09, 0.06, 0.85);
  }

  open() {
    this.tone(440, 587, 0.12, 'triangle', 0.11);
  }

  correct() {
    buzz([20, 40, 30]);
    this.chord([523.25, 659.25, 783.99], 0.34, 0.2, 0, 'triangle');
    this.tone(1046.5, 1174.66, 0.4, 'sine', 0.13, 0.16, 0.8);
    this.noiseBurst(0.18, 2400, 7000, 1.6, 0.045, 0.02, 'highpass', 0.6);
  }

  wrong() {
    buzz(70);
    this.boom(0.55);
    this.tone(196, 130, 0.34, 'sawtooth', 0.12, 0.02, 0.45);
    this.tone(185, 123, 0.34, 'sawtooth', 0.1, 0.02, 0.45);
  }

  win() {
    buzz([40, 60, 40, 60, 120]);
    this.boom(0.9);
    this.chord([523.25, 659.25, 783.99], 0.3, 0.2, 0.04, 'triangle');
    this.chord([587.33, 739.99, 880], 0.3, 0.2, 0.26, 'triangle');
    this.chord([659.25, 830.61, 987.77, 1318.5], 0.9, 0.26, 0.5, 'sawtooth');
    this.noiseBurst(0.7, 2000, 8000, 1.4, 0.06, 0.5, 'highpass', 0.7);
  }

  pick() {
    this.tone(480, 620, 0.065, 'sine', 0.08);
  }

  unlock() {
    buzz(30);
    this.boom(0.5);
    this.riser(0.3, 800, 4800, 0.08, 0.02);
    this.chord([392, 523.25, 783.99], 0.5, 0.2, 0.22, 'sawtooth');
  }

  boost() {
    this.riser(0.42, 500, 5200, 0.14);
    this.tone(150, 520, 0.34, 'sawtooth', 0.1, 0, 0.35);
    this.tone(740, 1480, 0.22, 'triangle', 0.09, 0.1, 0.6);
    this.boom(0.35, 0.05);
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
    this.chord([base, base * 1.25, base * 1.5], 0.22, 0.16, 0, 'triangle');
    this.tone(base * 2, base * 2.4, 0.28, 'sine', 0.11, 0.09, 0.8);
  }

  checkpoint() {
    this.chord([587.33, 880], 0.18, 0.16, 0, 'triangle');
    this.tone(1174.66, 1318.5, 0.3, 'sine', 0.13, 0.12, 0.8);
  }

  collect() {
    this.tone(1046.5, 1480, 0.14, 'sine', 0.12, 0, 0.7);
    this.tone(1568, 2093, 0.2, 'triangle', 0.08, 0.05, 0.8);
  }

  countdown(go = false) {
    if (go) {
      this.boom(0.8);
      this.chord([659.25, 987.77, 1318.5], 0.5, 0.2, 0, 'sawtooth');
      this.riser(0.32, 900, 6000, 0.07, 0.02);
      return;
    }
    this.tone(440, 430, 0.14, 'triangle', 0.14, 0, 0.3);
    this.tone(220, 215, 0.14, 'sine', 0.12, 0, 0.1);
  }
}

export const sound = new SoundEngine();
