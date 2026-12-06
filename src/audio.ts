// Sound effects are synthesised. Music uses only the supplied MP3 loops in public/audio/.
// Loading or failed music stays silent; the next gesture can retry a failed request.
import { save, persist } from './save';
import {SfxPlayer,SFX_KIT,SFX_TUNING,type SfxName} from './sfx-kit';

type Wave = OscillatorType;
const STAGE_TRACKS = ['stage1', 'stage2', 'stage3', 'stage4'] as const;
type StageTrack = typeof STAGE_TRACKS[number];
export type TrackName = 'menu' | StageTrack;
const TRACK_FILE: Record<TrackName, string> = { menu: 'bgm_menu.mp3', stage1: 'bgm_stage_1.mp3', stage2: 'bgm_stage_2.mp3', stage3: 'bgm_stage_3.mp3', stage4: 'bgm_stage_4.mp3' };
// A single audio transport survives retries; each different stage draws a new song.
const TRACK_GAIN_MENU = 0.3;
const TRACK_LOWPASS_HZ = 1800;
const FADE = 0.9;
const MODE_EXIT_FADE = 0.025;
type PlayingTrack = { name: TrackName; src: AudioBufferSourceNode; gain: GainNode; started: number; duration: number; modeStopped?: boolean };

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private trackBus!: GainNode;
  private trackFilter!: BiquadFilterNode;
  private musicFocus?: GainNode;
  private focusUntil = 0;
  private focusDepth = 1;
  private kit?: SfxPlayer;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<TrackName, Promise<AudioBuffer | undefined>>();
  private gameplay = false;
  private stageIndex: number | null = null;
  private bag: StageTrack[] = [];
  private wanted: TrackName | null = null;
  private current: PlayingTrack | null = null;
  private activeTracks = new Set<PlayingTrack>();
  private noise!: AudioBuffer;
  private suspended = false;
  private background = false;
  private recovering = false;
  private recoveryPending = false;
  muted = save.muted;
  private effects=new Set<AudioScheduledSourceNode>();
  stopEffects():void {
    for(const source of this.effects){try{source.stop();}catch{/* already ended */}}this.effects.clear();
    this.kit?.reset();
    this.focusUntil=0;this.focusDepth=1;
    if(this.ctx&&this.musicFocus){this.musicFocus.gain.cancelScheduledValues(this.ctx.currentTime);this.musicFocus.gain.setValueAtTime(1,this.ctx.currentTime);}
  }
  private effect(source:AudioScheduledSourceNode):void {this.effects.add(source);source.onended=()=>this.effects.delete(source);}

  /** Must be called from a user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.buildGraph();
      this.applyMute();
    }
    // Retry failed loads on a real gesture; pending/playing requests are idempotent.
    if (this.wanted && !this.loading.has(this.wanted)) void this.startTrack(this.wanted);
    this.recover(true);
  }

  /** The same output chain can be exercised with an offline Web Audio context. */
  private buildGraph(): void {
    const ctx=this.ctx;if(!ctx)return;
    this.master=ctx.createGain();this.sfxBus=ctx.createGain();
    this.sfxBus.gain.value=.55;
    this.trackBus=ctx.createGain();this.trackBus.gain.value=TRACK_GAIN_MENU;
    this.trackFilter=ctx.createBiquadFilter();this.trackFilter.type='lowpass';
    this.trackFilter.frequency.value=TRACK_LOWPASS_HZ;this.trackFilter.Q.value=.5;
    this.musicFocus=ctx.createGain();this.musicFocus.connect(this.master);
    this.trackBus.connect(this.trackFilter);this.trackFilter.connect(this.musicFocus);
    this.sfxBus.connect(this.master);this.master.connect(ctx.destination);
    this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }

  /** WebKit can report `interrupted` after an audio-session interruption. Retry on gestures too. */
  private recover(fromGesture = false): void {
    if (!this.ctx || this.suspended || this.background) return;
    // A resume started outside a gesture may remain pending across a suspend/resume
    // race. Do not let that promise swallow the next real gesture's resume call.
    if (this.recovering && !fromGesture) { this.recoveryPending = true; return; }
    if (this.ctx.state === 'running' || this.ctx.state === 'closed') return;
    this.recovering = true;
    void this.ctx.resume().catch(() => { /* A later foreground gesture retries WebKit's autoplay restriction. */ })
      .finally(() => {
        this.recovering = false;
        if (this.recoveryPending) { this.recoveryPending = false; this.recover(); }
      });
  }

  setBackground(background: boolean): void {
    this.background = background;
    if(background)this.stopEffects();
    this.syncSuspension();
  }

  private applyMute(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.muted || this.suspended || this.background ? 0 : 1;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if(m)this.stopEffects();
    save.muted = m;
    persist();
    this.applyMute();
  }

  /** Used while an ad is playing. */
  setSuspended(s: boolean): void {
    this.suspended = s;
    if(s)this.stopEffects();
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

  sfx(name: SfxName, strength = 1): void {
    if (!this.ctx || this.muted || this.suspended || this.background) return;
    if(SFX_TUNING.enabled){
      this.kit??=new SfxPlayer(this.ctx,this.sfxBus,this.noise);
      if(this.kit.play(name,strength)&&SFX_TUNING.musicDucking&&SFX_KIT[name].duck<1&&this.musicFocus){
        const now=this.ctx.currentTime,param=this.musicFocus.gain;
        this.focusDepth=now<this.focusUntil?Math.min(this.focusDepth,SFX_KIT[name].duck):SFX_KIT[name].duck;
        this.focusUntil=now+SFX_TUNING.duckHold;
        param.cancelAndHoldAtTime(now);
        param.linearRampToValueAtTime(this.focusDepth,now+SFX_TUNING.duckAttack);
        param.setValueAtTime(this.focusDepth,this.focusUntil);
        param.linearRampToValueAtTime(1,now+SFX_TUNING.duckHold+SFX_TUNING.duckRelease);
      }
      return;
    }
    // The pre-polish recipes remain available behind SFX_TUNING.enabled.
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
      case 'crumble': case 'crumbleBreak': this.burst(0.18, 0.35, 420); break;
      case 'laserWarn': case 'laserFire': this.tone(880, 0.07, 'square', 0.12, 0, 1500); break;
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
    if (name === 'menu') {
      this.gameplay = false;
      this.stageIndex = null;
      for (const key of this.buffers.keys()) if (key !== 'menu' && key !== this.current?.name) this.buffers.delete(key);
    }
    this.wanted = name;
    this.stopOtherModeTracks(name);
    if (this.ctx) void this.startTrack(name);
  }

  private stopOtherModeTracks(wanted: TrackName): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Include fading sources: fast menu/game changes must not leave an old tail behind.
    for (const track of this.activeTracks) {
      if ((track.name === 'menu') === (wanted === 'menu') || track.modeStopped) continue;
      track.modeStopped = true;
      const gain = track.gain.gain;
      gain.cancelScheduledValues(now); gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(0, now + MODE_EXIT_FADE);
      track.src.stop(now + MODE_EXIT_FADE);
      if (this.current === track) this.current = null;
    }
  }

  /** Keep retries seamless; draw once when entering a different stage. */
  playGameplay(stageIndex: number): void {
    if (this.gameplay && this.stageIndex === stageIndex) return;
    this.gameplay = true;
    this.stageIndex = stageIndex;
    this.playTrack(this.drawStage());
  }

  private drawStage(): StageTrack {
    if (!this.bag.length) {
      this.bag = [...STAGE_TRACKS];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
      const previous = this.wanted !== 'menu' ? this.wanted : this.current?.name;
      if (this.bag[this.bag.length - 1] === previous) {
        [this.bag[0], this.bag[this.bag.length - 1]] = [this.bag[this.bag.length - 1], this.bag[0]];
      }
    }
    return this.bag.pop()!;
  }

  private loadTrack(name: TrackName): Promise<AudioBuffer | undefined> {
    const cached = this.buffers.get(name);
    if (cached) return Promise.resolve(cached);
    const pending = this.loading.get(name);
    if (pending) return pending;
    const context = this.ctx;
    if (!context) return Promise.resolve(undefined);
    const request = (async () => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}audio/${TRACK_FILE[name]}`);
        // Capacitor serves bundled MP3s with URLResponse, so WKWebView reports
        // status 0 / ok false even when the media bytes were delivered successfully.
        // Network failures still reject fetch; empty/invalid bodies fail decoding.
        if (!res.ok && res.status !== 0) throw new Error(String(res.status));
        const buffer = await context.decodeAudioData(await res.arrayBuffer());
        // A completed request from a departed mode must not retain a large unused buffer.
        if (this.wanted === name) this.buffers.set(name, buffer);
        return buffer;
      } catch { return undefined; }
      finally { this.loading.delete(name); }
    })();
    this.loading.set(name, request);
    return request;
  }

  private async startTrack(name: TrackName, at?: number): Promise<void> {
    if (!this.ctx || this.current?.name === name) return;
    const buf = await this.loadTrack(name);
    if (!buf || !this.ctx || this.wanted !== name || this.current?.name === name) return;
    const now = Math.max(this.ctx.currentTime, at ?? 0);
    const old = this.current;
    if (old) {
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + FADE);
      old.src.stop(now + FADE + 0.05);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    // Keep this stage's song looping; a stage change crossfades once its song is ready.
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE);
    src.connect(gain); gain.connect(this.trackBus);
    const track: PlayingTrack = { name, src, gain, started: now, duration: buf.duration };
    src.onended = () => {
      this.activeTracks.delete(track);
      src.disconnect(); gain.disconnect();
      if (this.current?.name !== name && this.wanted !== name) this.buffers.delete(name);
    };
    src.start(now);
    this.activeTracks.add(track);
    this.current = track;
    for (const key of this.buffers.keys()) if (key !== 'menu' && key !== name) this.buffers.delete(key);
    this.trackFilter?.frequency.setTargetAtTime(this.gameplay ? 12000 : TRACK_LOWPASS_HZ, now, 0.3);
  }

}

export const audio = new AudioEngine();
