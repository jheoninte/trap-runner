// Fully synthesised audio (zero asset bytes). Starts only after a user gesture.
import { save, persist } from './save';

type Wave = OscillatorType;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noise!: AudioBuffer;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private suspended = false;
  muted = save.muted;

  /** Must be called from a user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.55;
      this.musicBus.gain.value = 0.22;
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyMute();
      this.startMusic();
    }
    if (this.ctx.state === 'suspended' && !this.suspended) void this.ctx.resume();
  }

  private applyMute(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.muted || this.suspended ? 0 : 1;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    save.muted = m;
    persist();
    this.applyMute();
  }

  /** Used while an ad is playing. */
  setSuspended(s: boolean): void {
    this.suspended = s;
    this.applyMute();
    if (this.ctx) {
      if (s) void this.ctx.suspend();
      else void this.ctx.resume();
    }
  }

  private tone(freq: number, dur: number, type: Wave, vol: number, when = 0, slideTo?: number, bus?: GainNode): void {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(bus ?? this.sfxBus);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  private burst(dur: number, vol: number, freq: number, when = 0): void {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus);
    s.start(t0);
    s.stop(t0 + dur + 0.02);
  }

  sfx(name: 'jump' | 'land' | 'die' | 'win' | 'pop' | 'crumble' | 'reveal' | 'teleport' | 'flip' | 'click' | 'fall' | 'thud'): void {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'jump': this.tone(300, 0.14, 'square', 0.12, 0, 640); break;
      case 'land': this.tone(140, 0.09, 'triangle', 0.2, 0, 60); break;
      case 'die':
        this.tone(420, 0.45, 'sawtooth', 0.2, 0, 50);
        this.burst(0.35, 0.5, 900);
        break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.22, i * 0.085)); break;
      case 'pop': this.tone(880, 0.07, 'square', 0.12, 0, 1500); break;
      case 'crumble': this.burst(0.18, 0.35, 420); break;
      case 'reveal': this.tone(1200, 0.18, 'sine', 0.16, 0, 1800); this.tone(1800, 0.18, 'sine', 0.1, 0.06); break;
      case 'teleport': this.tone(220, 0.35, 'sine', 0.22, 0, 1400); this.tone(1400, 0.3, 'sine', 0.16, 0.05, 300); break;
      case 'flip': this.tone(180, 0.4, 'sawtooth', 0.1, 0, 520); break;
      case 'click': this.tone(660, 0.05, 'square', 0.1); break;
      case 'fall': this.tone(160, 0.3, 'sawtooth', 0.12, 0, 80); break;
      case 'thud': this.tone(90, 0.25, 'triangle', 0.35, 0, 40); this.burst(0.2, 0.4, 300); break;
    }
  }

  // ---- music: Am - F - C - G arpeggio loop
  private startMusic(): void {
    if (!this.ctx || this.timer !== null) return;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  private schedule(): void {
    if (!this.ctx || this.suspended) return;
    const spb = 60 / 112 / 2; // eighth note
    while (this.nextTime < this.ctx.currentTime + 0.25) {
      const bar = Math.floor(this.step / 8) % 4;
      const roots = [57, 53, 48, 55];                   // A3 F3 C3 G3
      const minor = [true, false, false, false];
      const root = roots[bar];
      const i = this.step % 8;
      const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
      const chord = [0, minor[bar] ? 3 : 4, 7, 12];
      const arp = [0, 1, 2, 3, 2, 1, 2, 3][i];
      const when = this.nextTime - this.ctx.currentTime;
      this.tone(midi(root + 12 + chord[arp]), spb * 0.9, 'triangle', 0.5, when, undefined, this.musicBus);
      if (i % 4 === 0) this.tone(midi(root - 12), spb * 3.6, 'sine', 0.9, when, undefined, this.musicBus);
      if (i === 0 || i === 4) this.tone(60, 0.12, 'sine', 0.8, when, 38, this.musicBus);
      if (i % 2 === 1) this.burst(0.03, 0.05, 7000, when);
      this.nextTime += spb;
      this.step++;
    }
  }
}

export const audio = new AudioEngine();
