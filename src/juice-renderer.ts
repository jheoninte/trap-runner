import Phaser from 'phaser';
import {World,TILE,PW,PH,W,H,COLS,KIND} from './sim';
import {VISUAL} from './visuals';
import {stepVisualSpring,type VisualSpring} from './visual-spring';
import {BounceSparks} from './bounce-sparks';

export const CRAFTED_FEEL=Object.freeze({
  elasticPose:true,physicalSparks:true,lightmap:true,antenna:true,attention:true,impactFrames:true,
  lightWidth:320,lightHeight:180,lightInterval:1000/30,lightAlpha:.14,laserLights:6,
  flashMs:33,flashGap:334,attentionMs:260,attentionRange:260,
});

/** Render-only spring, expression, collision VFX and low-resolution additive illumination. */
export class JuiceRenderer {
  readonly stretchX:VisualSpring={value:1,velocity:0};
  readonly stretchY:VisualSpring={value:1,velocity:0};
  readonly antennaSpring:VisualSpring={value:0,velocity:0};
  readonly sparks=new BounceSparks();
  lookX=0;lookY=0;surprised=false;
  private now=0;
  private realNow=0;
  private dt=0;
  private attentionUntil=-1;
  private attentionTarget?:Phaser.GameObjects.Image;
  private flashStart=-Infinity;
  private sparkArt:Phaser.GameObjects.Graphics;
  private flash:Phaser.GameObjects.Image;
  private map?:Phaser.GameObjects.RenderTexture;
  private stamp?:Phaser.GameObjects.Image;
  private lastLight=-Infinity;
  private laserColumns=new Int16Array(CRAFTED_FEEL.laserLights);
  private laserIndices=new Int16Array(CRAFTED_FEEL.laserLights);
  private laserDistances=new Float64Array(CRAFTED_FEEL.laserLights);

  constructor(private scene:Phaser.Scene,private world:World,private goal:Phaser.GameObjects.Image,
    private player:Phaser.GameObjects.Container,private antenna:Phaser.GameObjects.Image,private reduced:boolean){
    this.sparkArt=scene.add.graphics().setDepth(9).setBlendMode(Phaser.BlendModes.ADD).setName('terrain-sparks');
    this.flash=scene.add.image(0,0,'player-shell').setOrigin(.5,27/48).setDepth(10.2).setTintFill(0xffffff).setVisible(false).setName('local-impact-frame');
    if(CRAFTED_FEEL.lightmap&&scene.game.renderer.type===Phaser.WEBGL){
      this.map=scene.add.renderTexture(0,0,CRAFTED_FEEL.lightWidth,CRAFTED_FEEL.lightHeight).setOrigin(0)
        .setScale(W/CRAFTED_FEEL.lightWidth,H/CRAFTED_FEEL.lightHeight).setDepth(5.5)
        .setBlendMode(Phaser.BlendModes.ADD).setAlpha(CRAFTED_FEEL.lightAlpha).setName('quarter-lightmap');
      this.map.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.stamp=scene.make.image({key:'light_halo',add:false}).setBlendMode(Phaser.BlendModes.ADD);
    }
  }
  private solid=(c:number,r:number)=>{
    const i=r*COLS+c;
    // Invisible blocks may be solid for the player, but VFX must not disclose them early.
    if(c>=0&&c<COLS&&r>=0&&r<18&&this.world.lv.kind[i]===KIND.HIDDEN&&!this.world.revealed[i])return false;
    return this.world.solid(c,r);
  };
  beginFrame(delta:number){
    const ms=this.scene.time.paused?0:Math.max(0,Number.isFinite(delta)?delta:0);
    this.realNow+=ms;this.dt=ms/1000*this.scene.time.timeScale;this.now+=this.dt*1000;
  }
  pose(sx:number,sy:number){
    this.stretchX.value=sx;this.stretchY.value=sy;
    if(CRAFTED_FEEL.elasticPose&&!this.reduced){
      stepVisualSpring(this.stretchX,1,this.dt);stepVisualSpring(this.stretchY,1,this.dt);
    }else{
      const p=Math.min(1,this.dt*1000/90);this.stretchX.value+=(1-sx)*p;this.stretchY.value+=(1-sy)*p;
    }
  }
  get hasPhysicalSparks(){return CRAFTED_FEEL.physicalSparks&&!this.reduced;}
  kickPose(){this.stretchX.velocity=0;this.stretchY.velocity=0;}
  kickAntenna(power:number){if(CRAFTED_FEEL.antenna&&!this.reduced)this.antennaSpring.velocity+=Math.max(-4,Math.min(4,power));}
  attend(target:Phaser.GameObjects.Image|undefined){
    if(!CRAFTED_FEEL.attention||!target)return;
    const w=this.world,dx=target.x-(w.x+PW/2),dy=target.y-(w.y+PH/2);
    if(Math.hypot(dx,dy)>CRAFTED_FEEL.attentionRange)return;
    this.attentionTarget=target;this.attentionUntil=this.now+CRAFTED_FEEL.attentionMs;
  }
  robot(){
    const w=this.world;
    const target=CRAFTED_FEEL.antenna&&!this.reduced?Math.max(-.3,Math.min(.3,-w.vx/1400-w.vy*w.gdir*.0001*w.face)):0;
    stepVisualSpring(this.antennaSpring,target,this.dt,380,14);
    this.antenna.setRotation(this.reduced?0:Math.max(-.35,Math.min(.35,this.antennaSpring.value)));
    this.surprised=!!this.attentionTarget?.visible&&this.now<this.attentionUntil;
    if(this.surprised){
      const dx=this.attentionTarget!.x-(w.x+PW/2),dy=this.attentionTarget!.y-(w.y+PH/2),length=Math.max(1,Math.hypot(dx,dy));
      this.lookX=dx/length*2;this.lookY=dy/length*2*w.gdir;
    }else{
      this.lookX=Math.abs(w.vx)>20?Math.max(-1.8,Math.min(1.8,w.vx/170)):w.face*1.2;
      this.lookY=Math.max(-1.5,Math.min(1.5,w.vy*w.gdir/330));
    }
  }
  impact(){
    if(!CRAFTED_FEEL.impactFrames||this.reduced||this.realNow-this.flashStart<CRAFTED_FEEL.flashGap)return;
    this.flashStart=this.realNow;
  }
  emit(x:number,y:number,tint:number,count:number,kind:'land'|'spring'|'impact'){
    if(CRAFTED_FEEL.physicalSparks&&!this.reduced)this.sparks.emit(x,y,tint,count,kind,this.world.face,this.world.gdir);
  }
  private light(x:number,y:number,radius:number,tint:number,power:number){
    if(!this.map||!this.stamp)return;
    this.stamp.setTint(tint).setAlpha(power).setScale(radius*2/256/4);
    this.map.draw(this.stamp,x/4,y/4);
  }
  private illumination(){
    if(!this.map||this.now-this.lastLight<CRAFTED_FEEL.lightInterval)return;
    this.lastLight=this.now;this.map.clear();const w=this.world,cx=w.x+PW/2,cy=w.y+PH/2;
    if(!w.dead)this.light(cx,cy,92,VISUAL.surface,.8);
    if(this.goal.visible)this.light(this.goal.x,this.goal.y+12,112,VISUAL.goal,this.reduced?.5:.46+.06*Math.sin(this.now/320));
    this.laserColumns.fill(-1);this.laserIndices.fill(-1);this.laserDistances.fill(Infinity);
    for(let i=0;i<w.lv.lasers.length;i++){
      const l=w.lv.lasers[i],distance=(l.col*TILE+20-cx)**2+(l.row*TILE+20-cy)**2;
      if(distance>350**2||!w.laserEnabledAt(i)||w.laserPhaseAt(i)<w.laserSafeAt(i)-w.laserWarningAt(i))continue;
      let slot=this.laserColumns.indexOf(l.col);
      if(slot<0){slot=0;for(let n=1;n<this.laserDistances.length;n++)if(this.laserDistances[n]>this.laserDistances[slot])slot=n;}
      if(distance>=this.laserDistances[slot])continue;
      this.laserColumns[slot]=l.col;this.laserIndices[slot]=i;this.laserDistances[slot]=distance;
    }
    for(const i of this.laserIndices){
      if(i<0)continue;const l=w.lv.lasers[i],active=w.laserActiveAt(i);
      const progress=active?1:Math.max(0,Math.min(1,(w.laserPhaseAt(i)-w.laserSafeAt(i)+w.laserWarningAt(i))/Math.max(1,w.laserWarningAt(i))));
      this.light(l.col*TILE+20,l.row*TILE+24,active?90:74,active?0xff526e:0xffca7b,.2+.55*progress);
    }
  }
  render(){
    this.sparks.update(this.dt,this.solid);this.sparkArt.clear();
    for(const p of this.sparks.particles){
      if(p.life<=0)continue;const alpha=Math.min(.8,p.life/p.ttl);
      const length=Math.min(.025,12/Math.max(1,Math.hypot(p.vx,p.vy))),tx=p.x-p.vx*length,ty=p.y-p.vy*length;
      this.sparkArt.lineStyle(2,p.tint,alpha);
      if(this.solid(Math.floor(tx/TILE),Math.floor(ty/TILE)))this.sparkArt.lineBetween(p.x,p.y,p.x+1,p.y);
      else this.sparkArt.lineBetween(p.x,p.y,tx,ty);
    }
    const visible=this.realNow-this.flashStart<CRAFTED_FEEL.flashMs;
    this.flash.setVisible(visible).setPosition(this.player.x,this.player.y).setScale(this.player.scaleX,this.player.scaleY).setRotation(this.player.rotation);
    this.illumination();
  }
  reset(){
    this.now=0;this.realNow=0;this.dt=0;this.lastLight=-Infinity;this.flashStart=-Infinity;this.attentionUntil=-1;this.attentionTarget=undefined;
    this.stretchX.value=this.stretchY.value=1;this.stretchX.velocity=this.stretchY.velocity=0;
    this.antennaSpring.value=0;this.antennaSpring.velocity=0;this.lookX=0;this.lookY=0;this.surprised=false;
    this.sparks.reset();if(this.sparkArt.scene)this.sparkArt.clear();if(this.flash.scene)this.flash.setVisible(false);
    if(this.antenna.scene)this.antenna.setRotation(0);if(this.map?.scene)this.map.clear();
  }
  destroy(){this.reset();this.stamp?.destroy();}
}
