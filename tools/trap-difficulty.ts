/** Offline diagnostics on real physics. No human difficulty score and no runtime mutations. */
import { World, Level, TILE, PW, PH, HS_ARM, Z_WARN, KIND, EV, moverX, zX, qDelay, type Input, type Rect } from '../src/sim';
import { replayInput } from '../src/stages/replay-input';
import type { Act } from './solver';
export type SolveFn = (memory: { tomb: Uint8Array; revealed: Uint8Array }) =>
  { status: 'solved'; inputs: Input[] } | { status: 'searchExhausted'; expanded: number };
export function decodeInputs(actions: Act[]): Input[] {
  const tape:Input[]=[];let held=false;
  for(const a of actions)for(let f=0;f<5;f++){const i=replayInput(a,f,held);held=i.jumpHeld;tape.push(i);}return tape;
}
export function replayInputs(lv:Level,inputs:Input[],memory?:{tomb:Uint8Array;revealed?:Uint8Array}){
  const w=new World(lv,memory?.revealed?.slice(),memory?.tomb.slice());w.emit=false;
  for(const input of inputs){w.step(input);if(w.dead||w.won)break;}return w;
}
function rectDistance(a:Rect,b:Rect){return Math.hypot(Math.max(0,b.x-a.x-a.w,a.x-b.x-b.w),Math.max(0,b.y-a.y-a.h,a.y-b.y-b.h));}
/** Mirrors checkHazards extents. Uses current group state, not legacy laserActive(). */
export function activeHazardDistance(w:World){
  const lv=w.lv,player={x:w.x+5,y:w.y+5,w:PW-10,h:PH-10};let best=Infinity;
  const add=(r:Rect)=>{best=Math.min(best,rectDistance(player,r));};
  for(const s of lv.spikes)add(s);
  for(let k=0;k<lv.hspikes.length;k++){if(w.hspike[k]<HS_ARM)continue;const s=lv.hspikes[k];add({x:s.col*TILE+6,y:s.row*TILE+(s.flip?0:18),w:28,h:22});}
  for(let k=0;k<lv.lasers.length;k++){const l=lv.lasers[k];if(w.laserActiveAt(k))add({x:l.col*TILE+16,y:l.row*TILE+4,w:8,h:TILE-8});}
  for(const m of lv.movers)add({x:moverX(m.col,w.t)+2,y:m.row*TILE+14,w:24,h:24});
  for(let k=0;k<lv.fallers.length;k++){if(w.fstate[k]!==1)continue;const f=lv.fallers[k];add({x:f.col*TILE+3,y:f.row*TILE+w.fy[k]+4,w:TILE-6,h:TILE-4});}
  for(let k=0;k<lv.zspikes.length;k++){if(w.zt[k]<Z_WARN)continue;const z=lv.zspikes[k],x=zX(z.dir,w.zt[k]);add(z.dir<0?{x,y:z.row*TILE+16,w:36,h:22}:{x,y:z.row*TILE+2,w:28,h:36});}
  for(const f of lv.fakes)add({x:f.x+8,y:f.y+4,w:f.w-16,h:f.h-4});return best;
}
export function jumpWindows(lv:Level,tape:Input[],radius=16){
  const baseline=replayInputs(lv,tape);if(!baseline.won||baseline.dead)throw Error('Invalid baseline witness');
  const pulses:{start:number;end:number}[]=[];
  for(let start=0;start<Math.min(tape.length,baseline.t);start++){
    if(!tape[start].jumpHeld||start>0&&tape[start-1].jumpHeld)continue;
    let end=start+1;while(end<tape.length&&tape[end].jumpHeld)end++;pulses.push({start,end});start=end-1;
  }
  return pulses.map((p,index)=>{
    const samples=Array.from({length:radius*2+1},(_,i)=>{
      const offset=i-radius,start=p.start+offset,end=p.end+offset;
      if(start<0||end>tape.length||pulses.some((q,j)=>j!==index&&start<=q.end&&end>=q.start))return{offset,status:'invalid'};
      const moved=tape.map((v,t)=>({...v,jumpDown:false,jumpHeld:(t>=p.start&&t<p.end?false:v.jumpHeld)||t>=start&&t<end}));
      for(let t=0;t<moved.length;t++)moved[t].jumpDown=moved[t].jumpHeld&&(t===0||!moved[t-1].jumpHeld);
      const w=replayInputs(lv,moved);return{offset,status:w.won&&!w.dead?'win':'fail',cause:w.deathCause||'tape-end'};
    });
    if(samples[radius].status!=='win')throw Error('Zero-offset jump changed baseline');
    let early=0,late=0;while(early<radius&&samples[radius-early-1].status==='win')early++;while(late<radius&&samples[radius+late+1].status==='win')late++;
    return{tick:p.start,heldTicks:p.end-p.start,early,late,startCount:early+late+1,censoredEarly:early===radius,censoredLate:late===radius,samples};
  });
}
export function analyzeTape(lv:Level,tape:Input[],radius=16){
  const w=new World(lv),events:Record<number,number>={},eventTicks:{tick:number;event:number;data:number}[]=[];
  let lastDir=0,dirChanges=0,near=false,collapse=false,closeCalls=0,collapseCloseCalls=0,firstDangerTick:number|null=null,minClearance=Infinity,longestIdle=0,idleRun=0;
  for(const input of tape){
    const d=Number(input.right)-Number(input.left);if(d&&lastDir&&d!==lastDir)dirChanges++;if(d)lastDir=d;
    idleRun=!d&&!input.jumpHeld?idleRun+1:0;longestIdle=Math.max(longestIdle,idleRun);w.step(input);
    for(let i=0;i<w.ev.length;i+=2){events[w.ev[i]]=(events[w.ev[i]]??0)+1;eventTicks.push({tick:w.t,event:w.ev[i],data:w.ev[i+1]});}w.ev.length=0;
    const dist=activeHazardDistance(w);minClearance=Math.min(minClearance,dist);
    if(dist<=24){if(firstDangerTick===null)firstDangerTick=w.t;if(!near)closeCalls++;near=true;}else if(dist>38)near=false;
    const c=Math.floor((w.x+PW/2)/TILE),r=Math.floor((w.gdir===1?w.y+PH+.01:w.y-.01)/TILE),cell=r*32+c;
    const elapsed=w.tripElapsedAt(cell),remaining=w.lv.kind[cell]===KIND.CRUMBLE?(w.crumble[cell]<0?Infinity:20-w.crumble[cell]):w.lv.kind[cell]===KIND.TRAP?(w.trapT[cell]<0?Infinity:w.lv.trapDelay[cell]-w.trapT[cell]):w.lv.kind[cell]===KIND.QDROP?(elapsed<0?Infinity:qDelay(w.lv.qMode[cell],c)-elapsed):Infinity;
    const onClosing=w.onGround&&!w.tomb[cell]&&remaining>0&&remaining<=6;
    if(onClosing){if(firstDangerTick===null)firstDangerTick=w.t;if(!collapse)collapseCloseCalls++;}collapse=onClosing;
    if(w.dead||w.won)break;
  }
  if(!w.won||w.dead)throw Error(`Witness does not win: tick ${w.t}, ${w.deathCause}`);
  const windows=jumpWindows(lv,tape,radius),minimum=windows.length?Math.min(...windows.map(j=>j.startCount)):null;
  const meaningful=eventTicks.find(e=>e.event!==EV.LAND&&e.event!==EV.WIN);
  const flags:string[]=[];
  if(minimum!==null&&minimum<4)flags.push('CONDITIONAL_TIMING_REVIEW');
  if(!closeCalls&&!collapseCloseCalls)flags.push('NO_CLOSE_CALL_ON_WITNESS');
  if((meaningful?.tick??w.t)>120)flags.push('LATE_FIRST_EVENT');
  if(w.t<360)flags.push('BELOW_DURATION_TARGET');if(w.t>1320)flags.push('ABOVE_DURATION_TARGET');
  return{won:true,clearTicks:w.t,clearSec:w.t/60,jumpCount:events[EV.JUMP]??0,dirChanges,longestIdleTicks:longestIdle,
    firstMeaningfulTick:meaningful?.tick??null,firstDangerTick,minClearancePx:Number.isFinite(minClearance)?minClearance:null,
    closeCalls,collapseCloseCalls,minimumConditionalStartCount:minimum,windows,events,eventTicks,flags};
}
/** Reachable death branches, then legal placement. Does not inject into protected objects. */
export function reachableTombs(lv:Level,tape:Input[],limit=3){
  const w=new World(lv);w.emit=false;const contexts=new Map<number,{cell:number;prefixTicks:number;branchTicks:number;input:Input;revealed:Uint8Array}>();
  for(let t=0;t<tape.length&&!w.dead&&!w.won;t++){
    w.step(tape[t]);if(t%20!==0)continue;
    for(const d of [-1,0,1])for(const jump of [false,true]){
      const branch=w.clone();let branchTicks=0;const input={left:d<0,right:d>0,jumpDown:false,jumpHeld:jump};
      for(;branchTicks<120&&!branch.dead&&!branch.won;branchTicks++)branch.step({...input,jumpDown:jump&&branchTicks===0});
      if(!branch.dead)continue;const cell=branch.tombCell();if(cell<0||contexts.has(cell))continue;
      contexts.set(cell,{cell,prefixTicks:t+1,branchTicks,input:{...input,jumpDown:jump},revealed:branch.revealed.slice()});
      if(contexts.size>=limit)return[...contexts.values()];
    }
  }return[...contexts.values()];
}
export function auditTombs(lv:Level,tape:Input[],solveFn:SolveFn,alternatives:Record<number,Input[]>={},limit=3){
  return reachableTombs(lv,tape,limit).map(({cell, ...context})=>{
    const tomb=new Uint8Array(576);tomb[cell]=1;const memory={tomb,revealed:context.revealed};
    let candidate=alternatives[cell]??tape,w=replayInputs(lv,candidate,memory);let searched=false,expanded:number|undefined,invalidWitness=false;
    if(!w.won||w.dead){searched=true;const result=solveFn(memory);if(result.status==='solved'){candidate=result.inputs;w=replayInputs(lv,candidate,memory);invalidWitness=!w.won||w.dead;}else expanded=result.expanded;}
    const solved=w.won&&!w.dead;
    return{cell,col:cell%32,row:Math.floor(cell/32),prefixTicks:context.prefixTicks,branchTicks:context.branchTicks,branchInput:context.input,
      status:solved?'solved':invalidWitness?'invalidWitness':'searchExhausted',searched,expanded,clearTicks:solved?w.t:null,inputs:solved?candidate:undefined};
  });
}
