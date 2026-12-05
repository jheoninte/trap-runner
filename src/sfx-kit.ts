/** Neon Trickster one-shots. Music transport and simulation never depend on this kit. */
export type SfxName = 'jump' | 'land' | 'die' | 'win' | 'pop' | 'crumble' | 'crumbleBreak'
  | 'reveal' | 'teleport' | 'flip' | 'click' | 'fall' | 'thud' | 'spring' | 'key' | 'laserWarn' | 'laserFire';
type Voice = {kind: 'tone' | 'noise'; wave: OscillatorType; hz: number; endHz: number; duration: number; gain: number; delay: number};
type Program = {role: 'se' | 'jingle'; pitch: 'tonal' | 'gesture' | 'noise'; priority: number; cooldown: number; duck: number; voices: readonly Voice[]};
const tone = (wave: OscillatorType, hz: number, endHz: number, duration: number, gain: number, delay = 0): Voice =>
  ({kind: 'tone', wave, hz, endHz, duration, gain, delay});
const noise = (hz: number, duration: number, gain: number, delay = 0): Voice =>
  ({kind: 'noise', wave: 'sine', hz, endHz: hz, duration, gain, delay});

export const SFX_TUNING = Object.freeze({
  enabled: true, variation: true, musicDucking: true,
  maxGroups: 8, maxVoices: 24, attack: 0.004, floor: 0.0001,
  bodyTimeRatio: 0.35, bodyGain: 0.35, laserRangeX: 420, laserRangeY: 240,
  gainVariation: 0.04, pitchVariants: [0.975, 1.015, 0.99, 1.03] as readonly number[],
  stealFade: 0.006, duckAttack: 0.012, duckHold: 0.1, duckRelease: 0.22,
  maxSeSeconds: 0.6, maxJingleSeconds: 1.6, maxSteps: 24,
});

export const SFX_KIT: Readonly<Record<SfxName, Program>> = {
  // Jump: an elastic lift with a glassy upper edge that clears the music's low/mid bed.
  jump: {role:'se',pitch:'gesture',priority:3,cooldown:.045,duck:1,
    voices:[tone('triangle',320,780,.115,.3),tone('square',640,1160,.045,.065),tone('sine',1568,2093,.07,.12,.005)]},
  // Landing: a rounded foot tap and grit, scaled by the actual landing strength.
  land: {role:'se',pitch:'gesture',priority:2,cooldown:.04,duck:1,
    voices:[tone('triangle',155,62,.095,.34),noise(1200,.038,.12)]},
  // Spring: compressed low coil, bright rising overtone and a short mechanical snap.
  spring: {role:'se',pitch:'gesture',priority:4,cooldown:.07,duck:.84,
    voices:[tone('triangle',175,1180,.2,.34),tone('sine',350,1760,.13,.15,.012),noise(2000,.03,.1)]},
  // Death: a sharp electric fracture over a falling body; done before automatic retry.
  die: {role:'se',pitch:'gesture',priority:6,cooldown:.12,duck:.72,
    voices:[tone('square',440,65,.22,.22),tone('triangle',220,38,.3,.3),noise(1400,.13,.3),noise(420,.18,.18,.04)]},
  // Clear: the existing C-major rising phrase, with a short glassy final harmonic.
  win: {role:'jingle',pitch:'tonal',priority:5,cooldown:.25,duck:.8,
    voices:[tone('triangle',523.251,523.251,.24,.22),tone('triangle',659.255,659.255,.24,.22,.085),
      tone('triangle',783.991,783.991,.24,.22,.17),tone('triangle',1046.502,1046.502,.26,.22,.255),
      tone('sine',1318.51,1318.51,.28,.24,.34)]},
  // Pop: a dry pin-release tick; shared by hidden spikes and the fleeing door.
  pop: {role:'se',pitch:'gesture',priority:3,cooldown:.065,duck:1,
    voices:[tone('square',880,1500,.065,.16),noise(2800,.025,.09)]},
  // Crumble warning: two grainy cracks, deliberately smaller than the final break.
  crumble: {role:'se',pitch:'noise',priority:1,cooldown:.07,duck:1,
    voices:[noise(1050,.065,.26),noise(640,.07,.16,.035)]},
  // Crumble gone: descending rubble and a muted low knock, once per collapsing batch.
  crumbleBreak: {role:'se',pitch:'noise',priority:2,cooldown:.075,duck:1,
    voices:[noise(650,.16,.38),noise(1850,.065,.18),tone('triangle',115,55,.11,.16)]},
  // Reveal: a tiny C/G circuit chime, below the collected-key reward.
  reveal: {role:'se',pitch:'tonal',priority:2,cooldown:.065,duck:1,
    voices:[tone('sine',1046.502,1046.502,.11,.2),tone('sine',1567.982,1567.982,.12,.11,.035)]},
  // Portal: opposing sweeps converge into a soft high glint.
  teleport: {role:'se',pitch:'gesture',priority:4,cooldown:.1,duck:.84,
    voices:[tone('sine',220,1400,.25,.26),tone('sine',1400,300,.24,.17,.035),noise(2400,.055,.08)]},
  // Gravity/control reversal: a short hollow upward scan, separate from a portal.
  flip: {role:'se',pitch:'gesture',priority:3,cooldown:.08,duck:1,
    voices:[tone('triangle',180,540,.23,.24),tone('sine',540,270,.14,.1,.045)]},
  // UI: quiet, immediate confirmation; no melodic tail or music duck.
  click: {role:'se',pitch:'tonal',priority:2,cooldown:.03,duck:1,
    voices:[tone('triangle',659.255,659.255,.045,.18)]},
  // Falling block: a low descending motor cue, not a death sound.
  fall: {role:'se',pitch:'gesture',priority:2,cooldown:.1,duck:1,
    voices:[tone('sawtooth',160,80,.23,.12),noise(450,.13,.14)]},
  // Block impact: low body and debris; stronger than an ordinary foot landing.
  thud: {role:'se',pitch:'gesture',priority:4,cooldown:.08,duck:.82,
    voices:[tone('triangle',95,38,.17,.4),noise(430,.13,.32),noise(1600,.04,.1)]},
  // Key: three fixed C/E/G glass notes; tonal rewards never receive random detuning.
  key: {role:'se',pitch:'tonal',priority:4,cooldown:.025,duck:.82,
    voices:[tone('sine',1046.502,1046.502,.14,.28),tone('sine',1318.51,1318.51,.15,.22,.045),tone('sine',1567.982,1567.982,.19,.19,.09)]},
  // Laser warning: a short two-part charge cue at the actual warning boundary, never a loop.
  laserWarn: {role:'se',pitch:'gesture',priority:4,cooldown:.24,duck:.8,
    voices:[tone('triangle',740,980,.085,.22),tone('triangle',980,1230,.075,.16,.1)]},
  // Laser active: a tight electrical discharge, shorter and sharper than the charge.
  laserFire: {role:'se',pitch:'gesture',priority:4,cooldown:.09,duck:.85,
    voices:[tone('sawtooth',1650,360,.085,.17),noise(2600,.065,.27)]},
};

type Group = {name: SfxName; priority: number; until: number; sources: AudioScheduledSourceNode[]; nodes: AudioNode[]; gain: GainNode};

/** Audio-clock arbitration. No JS timers, game clocks, delayed callbacks or asset fetches. */
export class SfxPlayer {
  private groups = new Set<Group>();
  private fading = new Set<Group>();
  private last = new Map<SfxName, number>();
  private variants = new Map<SfxName, number>();
  constructor(private ctx: BaseAudioContext, private bus: AudioNode, private noise: AudioBuffer) {}

  get activeGroups(): number {return this.groups.size;}
  get activeVoices(): number {let n=0;for(const g of this.groups)n+=g.sources.length;return n;}

  play(name: SfxName, strength = 1): boolean {
    const p=SFX_KIT[name],now=this.ctx.currentTime;
    if(now-(this.last.get(name)??-Infinity)<p.cooldown)return false;
    // Bookkeeping expiry must not disconnect already-scheduled offline audio history.
    for(const g of this.groups)if(g.until<=now)this.groups.delete(g);
    for(const g of this.fading)if(g.until<=now)this.fading.delete(g);
    while(this.groups.size>=SFX_TUNING.maxGroups||this.activeVoices+p.voices.length>SFX_TUNING.maxVoices){
      let victim:Group|undefined;
      for(const g of this.groups)if(g.priority<p.priority&&(!victim||g.priority<victim.priority))victim=g;
      if(!victim)return false;
      this.stop(victim,true);
    }
    this.last.set(name,now);
    const previous=this.variants.get(name)??-1;
    const variant=(previous+1+Math.floor(Math.random()*(SFX_TUNING.pitchVariants.length-1)))%SFX_TUNING.pitchVariants.length;
    this.variants.set(name,variant);
    const pitch=SFX_TUNING.variation&&p.pitch!=='tonal'?SFX_TUNING.pitchVariants[variant]:1;
    const gainVariation=SFX_TUNING.variation?1+(Math.random()*2-1)*SFX_TUNING.gainVariation:1;
    const impact=name==='land'?.45+.55*Math.max(0,Math.min(1,strength)):1;
    const gain=this.ctx.createGain();gain.gain.value=gainVariation*impact;gain.connect(this.bus);
    const group:Group={name,priority:p.priority,until:now,sources:[],nodes:[gain],gain};
    this.groups.add(group);
    let remaining=p.voices.length;
    for(const voice of p.voices){
      const start=now+voice.delay,end=start+voice.duration;
      let source:OscillatorNode|AudioBufferSourceNode;
      const envelope=this.ctx.createGain();
      if(voice.kind==='tone'){
        const oscillator=this.ctx.createOscillator();oscillator.type=voice.wave;
        oscillator.frequency.setValueAtTime(voice.hz*pitch,start);
        oscillator.frequency.exponentialRampToValueAtTime(voice.endHz*pitch,end);
        source=oscillator;source.connect(envelope);
      }else{
        const buffer=this.ctx.createBufferSource();buffer.buffer=this.noise;
        const filter=this.ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=voice.hz*pitch;filter.Q.value=.7;
        source=buffer;source.connect(filter);filter.connect(envelope);group.nodes.push(filter);
      }
      envelope.gain.setValueAtTime(SFX_TUNING.floor,start);
      envelope.gain.exponentialRampToValueAtTime(voice.gain,start+SFX_TUNING.attack);
      envelope.gain.exponentialRampToValueAtTime(voice.gain*SFX_TUNING.bodyGain,start+voice.duration*SFX_TUNING.bodyTimeRatio);
      envelope.gain.exponentialRampToValueAtTime(SFX_TUNING.floor,end);
      envelope.connect(gain);group.nodes.push(envelope);group.sources.push(source);
      source.onended=()=>{
        source.disconnect();
        if(--remaining===0){for(const node of group.nodes)node.disconnect();this.groups.delete(group);this.fading.delete(group);}
      };
      if(voice.kind==='noise') (source as AudioBufferSourceNode).start(start,(variant*.173)%Math.max(.001,this.noise.duration-voice.duration));
      else source.start(start);
      source.stop(end);group.until=Math.max(group.until,end);
    }
    return true;
  }

  private stop(group:Group,fade:boolean){
    const now=this.ctx.currentTime,end=now+(fade?SFX_TUNING.stealFade:0);
    group.gain.gain.cancelScheduledValues(now);
    group.gain.gain.setValueAtTime(group.gain.gain.value,now);
    group.gain.gain.linearRampToValueAtTime(0,end);
    for(const source of group.sources){try{source.stop(end);}catch{/* already ended */}}
    this.groups.delete(group);
    if(fade){group.until=end;this.fading.add(group);}else this.fading.delete(group);
  }

  reset(){
    for(const group of this.groups)this.stop(group,false);
    for(const group of this.fading)this.stop(group,false);
    this.last.clear();
  }
}
