import Phaser from 'phaser';
import {H,W} from './sim';
import {VISUAL} from './visuals';

export interface EffectCounts {bursts:number;puffs:number;rings:number}
type EmitterSlot={emitter:Phaser.GameObjects.Particles.ParticleEmitter;until:number;speedConfig:{speed:{min:number;max:number}}};
type RingSlot={image:Phaser.GameObjects.Image;start:number;duration:number;size:number;flat:boolean};

/** Stage-owned, bounded sprite/emitter pools. Only presentation reads the scene clock. */
export class RunEffects {
  private puffs:EmitterSlot[]=[];
  private bursts:EmitterSlot[]=[];
  private rings:RingSlot[]=[];
  private edge:Phaser.GameObjects.Graphics;
  private edgeStart=-1;
  private edgePower=0;
  private now=0;
  private puffAngles={floor:{angle:{min:200,max:340}},ceiling:{angle:{min:20,max:160}}};
  constructor(private scene:Phaser.Scene,private counts:EffectCounts){
    for(let i=0;i<VISUAL.budget.puffs;i++){
      // maxParticles counts reserved dead particles too in Phaser 3.90. Limit
      // live particles instead; reserve exactly that many and reuse them.
      const emitter=scene.add.particles(0,0,'spark',{lifespan:360,speed:{min:30,max:110},angle:{min:200,max:340},scale:{start:.7,end:0},alpha:{start:.7,end:0},emitting:false,maxAliveParticles:10}).setDepth(9).setActive(false).setVisible(false);
      emitter.reserve(10);this.puffs.push({emitter,until:-1,speedConfig:{speed:{min:30,max:110}}});
    }
    for(let i=0;i<VISUAL.budget.bursts;i++){
      const emitter=scene.add.particles(0,0,'spark',{lifespan:{min:350,max:800},speed:{min:72,max:240},scale:{start:1,end:0},alpha:{start:1,end:0},blendMode:'ADD',gravityY:200,emitting:false,maxAliveParticles:VISUAL.budget.burstParticles}).setDepth(11).setActive(false).setVisible(false);
      emitter.reserve(VISUAL.budget.burstParticles);this.bursts.push({emitter,until:-1,speedConfig:{speed:{min:72,max:240}}});
    }
    for(let i=0;i<VISUAL.budget.rings;i++)this.rings.push({image:scene.add.image(0,0,'ripple').setDepth(11).setBlendMode(Phaser.BlendModes.ADD).setActive(false).setVisible(false),start:-1,duration:0,size:0,flat:false});
    // HUD camera owns this border; world-space rings/particles remain below depth 29.
    this.edge=scene.add.graphics().setDepth(33).setVisible(false).setName('event-edge-pulse');
  }
  private release(slot:EmitterSlot,kind:'puffs'|'bursts'){
    if(slot.until<0)return;slot.until=-1;this.counts[kind]--;
    if(slot.emitter.scene)slot.emitter.killAll().setActive(false).setVisible(false);
  }
  private acquire(slots:EmitterSlot[],kind:'puffs'|'bursts'){
    const now=this.now,slot=slots.find(s=>s.until<0||s.until<=now);
    if(slot&&slot.until>=0)this.release(slot,kind);return slot;
  }
  puff(x:number,y:number,n:number,tint:number,gdir=1){
    const slot=this.acquire(this.puffs,'puffs');if(!slot)return;
    slot.until=this.now+500;this.counts.puffs++;
    slot.emitter.ops.angle.loadConfig(gdir===-1?this.puffAngles.ceiling:this.puffAngles.floor);
    slot.emitter.setActive(true).setVisible(true).setPosition(x,y).setParticleTint(tint);slot.emitter.explode(Math.min(n,10));
  }
  burst(x:number,y:number,tint:number,n:number,speed:number){
    const slot=this.acquire(this.bursts,'bursts');if(!slot)return;
    slot.until=this.now+900;this.counts.bursts++;
    slot.speedConfig.speed.min=speed*.3;slot.speedConfig.speed.max=speed;
    // setParticleSpeed only changes a numeric value; reload this one radial
    // range op so a reused slot keeps the requested min/max without resetting other ops.
    slot.emitter.ops.speedX.loadConfig(slot.speedConfig,'speed');
    slot.emitter.setParticleTint(tint).setPosition(x,y).setActive(true).setVisible(true);
    slot.emitter.explode(Math.min(n,VISUAL.budget.burstParticles));
  }
  ripple(x:number,y:number,tint:number,size:number,flat=false){
    const now=this.now,slot=this.rings.find(s=>s.start<0||now-s.start>=s.duration);if(!slot)return;
    if(slot.start<0)this.counts.rings++;
    slot.start=now;slot.duration=flat?260:420;slot.size=size;slot.flat=flat;
    slot.image.setPosition(x,y).setTint(tint).setScale(.16,flat?.05:.16).setAlpha(.65).setActive(true).setVisible(true);
  }
  pulse(tint:number,power=.16){
    this.edgePower=Math.min(.22,Math.max(this.edge.visible?this.edge.alpha:0,power));this.edgeStart=this.now;
    this.edge.clear().fillStyle(tint,1).fillRect(0,0,12,H).fillRect(W-12,0,12,H).fillRect(12,0,W-24,8).fillRect(12,H-8,W-24,8);
    this.edge.setAlpha(this.edgePower).setVisible(true);
  }
  update(delta:number){
    // Clock.now is unscaled wall time in Phaser. Accumulate delta instead so
    // death slow motion and a suspended scene do not fast-forward pooled effects.
    if(!this.scene.time.paused)this.now+=Math.max(0,delta)*this.scene.time.timeScale;
    const now=this.now;
    for(const s of this.puffs)if(s.until>=0&&now>=s.until)this.release(s,'puffs');
    for(const s of this.bursts)if(s.until>=0&&now>=s.until)this.release(s,'bursts');
    for(const s of this.rings){
      if(s.start<0)continue;const t=Math.min(1,Math.max(0,(now-s.start)/s.duration));
      if(t===1){s.start=-1;this.counts.rings--;s.image.setActive(false).setVisible(false);continue;}
      const p=1-(1-t)**3;
      s.image.setScale(.16+(s.size-.16)*p,(s.flat?.05:.16)+((s.flat?s.size*.22:s.size)-(s.flat?.05:.16))*p).setAlpha(.65*(1-p));
    }
    if(this.edgeStart>=0){const t=Math.min(1,Math.max(0,(now-this.edgeStart)/180));this.edge.setAlpha(this.edgePower*(1-t)**2);if(t===1){this.edgeStart=-1;this.edge.setVisible(false);}}
  }
  reset(){
    for(const s of this.puffs)this.release(s,'puffs');for(const s of this.bursts)this.release(s,'bursts');
    for(const s of this.rings){s.start=-1;if(s.image.scene)s.image.setVisible(false).setActive(false);}
    this.counts.bursts=0;this.counts.puffs=0;this.counts.rings=0;this.edgeStart=-1;this.now=0;
    if(this.edge.scene)this.edge.setVisible(false).setAlpha(0);
  }
}
