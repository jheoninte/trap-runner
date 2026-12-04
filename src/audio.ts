// Sound effects are synthesised (zero asset bytes). Music: short mp3 loops in public/audio/ are lazy-loaded after the first gesture;
// until a loop is ready (or if loading fails) a tiny synthesised arpeggio plays instead. Starts only after a user gesture.
import { save, persist } from './save';

type Wave = OscillatorType;
export type TrackName = 'menu';
const TRACK_FILE: Record<TrackName, string> = { menu: 'bgm_menu.mp3' };
/** Sampled music is only used on the menu; gameplay uses the tiny synthesised loop. */
const TRACK_GAIN_MENU = 0.3;
const TRACK_LOWPASS_HZ = 1800;
const FADE = 0.9;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private trackBus!: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Set<string>();
  private wanted: TrackName | null = null;
  private current: { name: TrackName; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private synthActive = true;
  private noise!: AudioBuffer;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private suspended = false;
  private background = false;
  private recovering = false;
  private recoveryPending = false;
  muted = save.muted;
  private effects=new Set<AudioScheduledSourceNode>();
  stopEffects():void {for(const source of this.effects){try{source.stop();}catch{/* already ended */}}this.effects.clear();}
  private effect(source:AudioScheduledSourceNode):void {this.effects.add(source);source.onended=()=>this.effects.delete(source);}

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
      // sampled music sits behind the game: darkened (low-pass) and quiet so the simple gameplay stays in front
      this.trackBus = this.ctx.createGain();
      this.trackBus.gain.value = TRACK_GAIN_MENU;
      const dark = this.ctx.createBiquadFilter();
      dark.type = 'lowpass';
      dark.frequency.value = TRACK_LOWPASS_HZ;
      dark.Q.value = 0.5;
      this.trackBus.connect(dark);
      dark.connect(this.master);
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyMute();
      this.startMusic();
      if (this.wanted) void this.startTrack(this.wanted);
    }
    this.recover();
  }

  /** WebKit can report `interrupted` after an audio-session interruption. Retry on gestures too. */
  private recover(): void {
    if (!this.ctx || this.suspended || this.background) return;
    if (this.recovering) { this.recoveryPending = true; return; }
    if (this.ctx.state === 'running' || this.ctx.state === 'closed') return;
    this.recovering = true;
    void this.ctx.resume().then(() => {
      // Never replay notes missed while JS timers were throttled in the background.
      if (this.ctx && this.nextTime < this.ctx.currentTime) this.nextTime = this.ctx.currentTime + 0.04;
    }).catch(() => { /* A later foreground gesture retries WebKit's autoplay restriction. */ })
      .finally(() => {
        this.recovering = false;
        if (this.recoveryPending) { this.recoveryPending = false; this.recover(); }
      });
  }

  setBackground(background: boolean): void {
    this.background = background;
    this.syncSuspension();
  }

  private applyMute(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.muted || this.suspended || this.background ? 0 : 1;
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
    this.syncSuspension();
  }

  private syncSuspension(): void {
    this.applyMute();
    if (this.ctx) {
      if (this.suspended || this.background) {
        void this.ctx.suspend().catch(() => {}).then(() => this.recover());
      } else this.recover();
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
    if(!bus||bus===this.sfxBus)this.effect(o);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  private burst(dur: number, vol: number, freq: number, when = 0, bus?: GainNode): void {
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
    s.connect(f); f.connect(g); g.connect(bus ?? this.sfxBus);
    if (!bus) this.effect(s);
    s.start(t0);
    s.stop(t0 + dur + 0.02);
  }

  sfx(name: 'jump' | 'land' | 'die' | 'win' | 'pop' | 'crumble' | 'reveal' | 'teleport' | 'flip' | 'click' | 'fall' | 'thud' | 'spring' | 'key'): void {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'spring': this.tone(170, 0.22, 'triangle', 0.22, 0, 1100); break;
      case 'key': this.tone(1047, 0.14, 'sine', 0.18); this.tone(1568, 0.2, 'sine', 0.15, 0.07); break;
      case 'jump': this.tone(300, 0.14, 'square', 0.2, 0, 640); break;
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

  // ---- music: sampled loops
  /** Ask for a loop to play (safe before the first gesture; it starts as soon as audio is unlocked). */
  playTrack(name: TrackName): void {
    this.wanted = name;
    if (this.ctx) void this.startTrack(name);
  }

  /** Gameplay music: fade the sampled loop out and bring the synthesised arpeggio back. */
  playSynth(): void {
    this.wanted = null;
    if (!this.ctx) return;
    const old = this.current;
    if (old) {
      const now = this.ctx.currentTime;
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + FADE);
      old.src.stop(now + FADE + 0.05);
      this.current = null;
    }
    if (!this.synthActive) { this.synthActive = true; this.nextTime = this.ctx.currentTime + 0.1; }
  }

  private async startTrack(name: TrackName): Promise<void> {
    if (!this.ctx) return;
    if (this.current?.name === name) return;
    let buf = this.buffers.get(name);
    if (!buf) {
      if (this.loading.has(name)) return;
      this.loading.add(name);
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}audio/${TRACK_FILE[name]}`);
        if (!res.ok) throw new Error(String(res.status));
        buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.buffers.set(name, buf);
      } catch {
        this.loading.delete(name);
        return; // keep the synthesised music
      }
      this.loading.delete(name);
    }
    if (!this.ctx || this.wanted !== name || this.current?.name === name) return; // the player moved on meanwhile
    const now = this.ctx.currentTime;
    const old = this.current;
    if (old) {
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + FADE);
      old.src.stop(now + FADE + 0.05);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE);
    src.connect(gain); gain.connect(this.trackBus);
    src.start(now);
    this.current = { name, src, gain };
    this.synthActive = false; // a real track is playing: silence the placeholder arpeggio
  }

  // ---- fallback music: Am - F - C - G arpeggio loop
  private startMusic(): void {
    if (!this.ctx || this.timer !== null) return;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  private schedule(): void {
    if (!this.ctx || this.suspended || this.background || !this.synthActive) return;
    if (this.nextTime < this.ctx.currentTime - 0.25) this.nextTime = this.ctx.currentTime + 0.04;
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
      if (i % 2 === 1) this.burst(0.03, 0.05, 7000, when, this.musicBus);
      this.nextTime += spb;
      this.step++;
    }
  }
}

export const audio = new AudioEngine();
