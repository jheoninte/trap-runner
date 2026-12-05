import Phaser from 'phaser';
import {TILE} from './sim';
import {VISUAL} from './visuals';
import {stepVisualSpring,type VisualSpring} from './visual-spring';

export const STUDIO_VISUAL = Object.freeze({
  portalAnimation:true,springRecoil:true,localGoalGlow:true,
  portalFrames:8,portalFps:12,portalLimit:8,springSlots:4,
  springLife:420,springCompression:.28,glowLife:260,glowPower:.65,glowPadding:8,
});
const PORTAL_KEY='studio-portal-circuit',PORTAL_ANIM='studio-portal-circulation';
type Recoil={art?:Phaser.GameObjects.Graphics;start:number;y:number;scaleY:number;anchor:number;motion:VisualSpring};
export type PortalAccent={x:number;y:number;tint:number;reverse:boolean};

function ensurePortalAnimation(scene:Phaser.Scene){
  if(!scene.textures.exists(PORTAL_KEY)){
    const texture=scene.textures.createCanvas(PORTAL_KEY,64*STUDIO_VISUAL.portalFrames,64);
    if(!texture)return;
    const c=texture.getContext();
    for(let f=0;f<STUDIO_VISUAL.portalFrames;f++){
      c.save();c.translate(f*64+32,32);c.strokeStyle='#ffffff';c.lineWidth=2;
      // A flowing broken circuit, not another solid ring that could look like terrain.
      for(let k=0;k<4;k++){
        const angle=k*Math.PI/2+f*Math.PI/8;
        c.globalAlpha=k%2?.35:.8;c.beginPath();c.arc(0,0,24,angle,angle+.58);c.stroke();
        const x=Math.cos(angle+.7)*24,y=Math.sin(angle+.7)*24;
        c.fillStyle='#fff';c.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);
      }
      c.restore();texture.add(f,0,f*64,0,64,64);
    }
    texture.refresh();texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  // The global manager survives retries and scene restarts, as the official animation guide requires.
  if(!scene.anims.exists(PORTAL_ANIM))scene.anims.create({key:PORTAL_ANIM,
    frames:scene.anims.generateFrameNumbers(PORTAL_KEY,{start:0,end:STUDIO_VISUAL.portalFrames-1}),
    frameRate:STUDIO_VISUAL.portalFps,repeat:-1});
}

/** Local sprite animation and a single small preFX target, never a camera-wide shader. */
export class StudioEffects {
  private now=0;
  private glowStart=-1;
  private glow?:Phaser.FX.Glow;
  private halo?:Phaser.GameObjects.Image;
  private portals:Phaser.GameObjects.Sprite[]=[];
  private recoils:Recoil[]=Array.from({length:STUDIO_VISUAL.springSlots},()=>({start:-1,y:0,scaleY:1,anchor:0,motion:{value:0,velocity:0}}));
  constructor(private scene:Phaser.Scene,private goal:Phaser.GameObjects.Image,portals:PortalAccent[],private reduced:boolean){
    if(STUDIO_VISUAL.portalAnimation&&portals.length){
      ensurePortalAnimation(scene);
      for(const p of portals.slice(0,STUDIO_VISUAL.portalLimit)){
        const sprite=scene.add.sprite(p.x,p.y,PORTAL_KEY,0).setDepth(6).setTint(p.tint)
          .setAlpha(reduced?.25:.5).setBlendMode(Phaser.BlendModes.ADD).setName('portal-circuit');
        if(!reduced){if(p.reverse)sprite.playReverse(PORTAL_ANIM);else sprite.play(PORTAL_ANIM);}
        this.portals.push(sprite);
      }
    }
    // Phaser 4 filters.internal maps to Phaser 3 preFX, with different signatures/padding.
    if(STUDIO_VISUAL.localGoalGlow&&!reduced&&scene.game.renderer.type===Phaser.WEBGL&&goal.preFX){
      // Keep the authoritative door silhouette above the shader, including dark pixels.
      this.halo=scene.add.image(goal.x,goal.y,goal.texture.key,goal.frame.name).setDepth(goal.depth-.1)
        .setTint(VISUAL.goal).setAlpha(.5).setBlendMode(Phaser.BlendModes.ADD).setVisible(false).setName('goal-glow-underlay');
      this.glow=this.halo.preFX!.addGlow(VISUAL.goal,0,0,false);
      this.halo.preFX!.disable();
    }
  }
  pulseGoal(){
    if(!this.glow||!this.goal.visible)return;
    this.glowStart=this.now;this.glow.outerStrength=STUDIO_VISUAL.glowPower;
    this.halo?.setPosition(this.goal.x,this.goal.y).setVisible(true);
    this.halo?.preFX?.enable(STUDIO_VISUAL.glowPadding);
  }
  spring(art:Phaser.GameObjects.Graphics,gdir=1){
    if(this.reduced||!STUDIO_VISUAL.springRecoil)return;
    const old=this.recoils.find(s=>s.art===art&&s.start>=0);
    if(old)this.restore(old);
    const slot=old??this.recoils.find(s=>s.start<0);if(!slot)return;
    slot.art=art;slot.start=this.now;slot.y=art.y;slot.scaleY=art.scaleY;
    slot.anchor=gdir*art.scaleY>0?TILE:0;
    slot.motion.value=STUDIO_VISUAL.springCompression;slot.motion.velocity=0;
    this.applyRecoil(slot,STUDIO_VISUAL.springCompression);
  }
  private applyRecoil(slot:Recoil,compression:number){
    slot.art?.setScale(1,slot.scaleY*(1-compression)).setY(slot.y+slot.anchor*slot.scaleY*compression);
  }
  private restore(slot:Recoil){
    if(slot.art?.scene)slot.art.setY(slot.y).setScale(1,slot.scaleY);
    slot.start=-1;slot.art=undefined;
  }
  update(delta:number){
    for(const sprite of this.portals)sprite.anims.timeScale=this.scene.time.paused?0:this.scene.time.timeScale;
    if(this.scene.time.paused)return;
    this.now+=Math.max(0,delta)*this.scene.time.timeScale;
    for(const slot of this.recoils){
      if(slot.start<0)continue;const t=Math.min(1,(this.now-slot.start)/STUDIO_VISUAL.springLife);
      if(t===1)this.restore(slot);else{
        stepVisualSpring(slot.motion,0,Math.max(0,delta)/1000*this.scene.time.timeScale,480,18);
        this.applyRecoil(slot,Math.max(-.06,Math.min(STUDIO_VISUAL.springCompression,slot.motion.value)));
      }
    }
    if(this.glow&&this.glowStart>=0){
      this.halo?.setPosition(this.goal.x,this.goal.y).setScale(this.goal.scaleX,this.goal.scaleY).setRotation(this.goal.rotation).setVisible(this.goal.visible);
      const t=Math.min(1,(this.now-this.glowStart)/STUDIO_VISUAL.glowLife);
      this.glow.outerStrength=STUDIO_VISUAL.glowPower*(1-t)**2;
      if(t===1){this.glowStart=-1;this.halo?.preFX?.disable();this.halo?.setVisible(false);}
    }
  }
  reset(){
    for(const slot of this.recoils)this.restore(slot);
    this.now=0;this.glowStart=-1;
    if(this.glow&&this.halo?.scene){this.glow.outerStrength=0;this.halo.preFX?.disable();this.halo.setVisible(false);}
    for(const sprite of this.portals)if(sprite.scene&&!this.reduced)sprite.anims.restart();
  }
}
