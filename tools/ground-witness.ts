/** Reusable deterministic witness authoring for flat timed crossings; not a difficulty model. */
import { World, PW, PH, TILE, DISAP_PERIOD } from '../src/sim';
import { applyAct, type Act } from './solver';

export function waitBlinkWindow(w:World,actions:Act[],cell:number,maxPhase=5){
  for(let n=0;(w.t+w.lv.disapPhase[cell])%DISAP_PERIOD>maxPhase;n++){
    if(n>100||w.dead)throw Error('Blink observation budget');
    const a:Act={l:false,r:false,mode:'n'};actions.push(a);applyAct(w,a,false);
  }
}

export function waitLaserWindow(w:World,actions:Act[],index:number,maxPhase=5){
  for(let n=0;w.laserPhaseAt(index)>maxPhase;n++){
    if(n>100||w.dead)throw Error('Laser observation budget');
    const a:Act={l:false,r:false,mode:'n'};actions.push(a);applyAct(w,a,false);
  }
}

/** Precise witness authoring: release, jump, then brake toward a known landing. */
export function jumpToLanding(w:World,actions:Act[],targetX:number,landed:(w:World)=>boolean){
  const release:Act={l:false,r:false,mode:'n'};actions.push(release);applyAct(w,release,false);
  let held=false;
  for(let n=0;n<100&&!w.dead&&!w.won;n++){
    const projected=w.x+PW/2+w.vx*Math.abs(w.vx)/3000,dx=targetX-projected;
    const a:Act={l:dx < -12,r:dx > 12,mode:n===0?'f':'h'};
    actions.push(a);held=applyAct(w,a,held);
    if(w.won||landed(w))return;
  }
  throw Error(`Jump witness failed at ${w.x/TILE},${w.y/TILE}: ${w.deathCause||'budget'}`);
}

export function driveGround(w:World, actions:Act[], targetColumn:number, stop:(w:World)=>boolean, maxMacros=600,observationDistance=100){
  for(let n=0;n<maxMacros&&!stop(w)&&!w.dead&&!w.won;n++){
    const delta=(targetColumn+.5)*TILE-(w.x+PW/2),direction=Math.sign(delta);
    let wait=Math.abs(delta)<5;
    for(let i=0;i<w.lv.lasers.length;i++){
      const l=w.lv.lasers[i];if(!w.laserEnabledAt(i)||l.row*TILE>w.y+PH||l.row*TILE+TILE<w.y)continue;
      const distance=direction>0?l.col*TILE-w.x-PW:w.x-(l.col+1)*TILE;
      if(distance>0&&distance<observationDistance&&(w.laserActiveAt(i)||w.laserSafeAt(i)-w.laserPhaseAt(i)<40))wait=true;
    }
    const a:Act={l:!wait&&direction<0,r:!wait&&direction>0,mode:'n'};
    actions.push(a);applyAct(w,a,false);
  }
  if(w.dead||!stop(w))throw Error(`Ground witness stopped at ${w.x/TILE}, tick ${w.t}: ${w.deathCause||'budget'}`);
}

/** Offline precise authoring only: test a complete crossing on a clone before
 * committing, and wait on the current permanent bank when clocks disagree.
 * This is an oracle witness builder, never a human difficulty estimate. */
export function crossGroundWindow(w:World,actions:Act[],targetColumn:number,maxWaitMacros=120){
  const target=(targetColumn+.5)*TILE,direction=Math.sign(target-(w.x+PW/2));
  const arrived=(q:World)=>q.onGround&&(direction>0?q.x+PW/2>=target:q.x+PW/2<=target);
  if(arrived(w))return;
  for(let wait=0;wait<=maxWaitMacros;wait++){
    const trial=w.clone(),crossing:Act[]=[];
    for(let n=0;n<100&&!trial.dead&&!trial.won&&!arrived(trial);n++){
      const a:Act={l:direction<0,r:direction>0,mode:'n'};crossing.push(a);applyAct(trial,a,false);
    }
    if(!trial.dead&&(arrived(trial)||trial.won)){
      for(const a of crossing){actions.push(a);applyAct(w,a,false);if(w.dead||w.won)break;}
      if(w.dead)throw Error('Window replay diverged');return;
    }
    const idle:Act={l:false,r:false,mode:'n'};actions.push(idle);applyAct(w,idle,false);
    if(w.dead)throw Error('Observation bank is not safe');
  }
  throw Error('No complete ground crossing in bounded observation window');
}
