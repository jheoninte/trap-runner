/** Local landing probes. Planned landing comes from a winning replay, not from a human session. */
import {World,Level,PW,PH,TILE,COLS,EV,type Input} from '../src/sim';
import {decodeInputs} from './trap-difficulty';
import type {Act} from './solver';
interface Frame {x:number;y:number;ground:boolean;gdir:number;keys:number;run:number;events:number[];supportRow:number;supportLeft:number;supportRight:number}
export interface LandingGoal {row:number;left:number;right:number;gdir:number;keys:number;run:number}
const neutral:Input={left:false,right:false,jumpDown:false,jumpHeld:false};
function frame(w:World):Frame{
 const row=Math.floor((w.gdir===1?w.y+PH+.01:w.y-.01)/TILE),center=w.x+PW/2;
 const supported=[];for(let c=Math.floor(w.x/TILE);c<=Math.floor((w.x+PW-.01)/TILE);c++)if(w.solid(c,row))supported.push(c);
 let left=supported[0]??Math.floor(center/TILE),right=(supported[supported.length-1]??left)+1;
 while(left>0&&w.solid(left-1,row))left--;while(right<COLS&&w.solid(right,row))right++;
 return{x:w.x,y:w.y,ground:w.onGround,gdir:w.gdir,keys:w.keyMask,run:w.runStage,events:w.ev.filter((_,i)=>i%2===0),supportRow:row,
  supportLeft:Math.max(left*TILE-PW/2+2,center-TILE),supportRight:Math.min(right*TILE+PW/2-2,center+TILE)};
}
function atGoal(w:World,g:LandingGoal){const center=w.x+PW/2,row=Math.floor((w.gdir===1?w.y+PH+.01:w.y-.01)/TILE);
 return w.onGround&&w.gdir===g.gdir&&row===g.row&&center>=g.left&&center<g.right&&(w.keyMask&g.keys)===g.keys&&w.runStage>=g.run;}
export interface LocalOptions {radius?:number;holdTicks?:readonly number[];decisionTicks?:number;reactionTicks?:number;settleTicks?:number}
/** No continuation after landing is claimed. Each offset starts from the same reachable prefix. */
export function localLandingMargins(lv:Level,actions:Act[],options:LocalOptions={}){
 const radius=options.radius??16,holds=options.holdTicks??[6,9,12,18,30],decision=options.decisionTicks??6,reaction=options.reactionTicks??9,settle=options.settleTicks??6;
 if(!Number.isInteger(radius)||radius<1||radius>60||!holds.length||holds.some(h=>!Number.isInteger(h)||h<1||h>90)||decision<1||reaction<0||settle<1)throw Error('Invalid local probe options');
 const tape=decodeInputs(actions),presses=tape.flatMap((i,t)=>i.jumpDown?[t]:[]),needed=new Set(presses.map(t=>Math.max(0,t-radius))),snapshots=new Map<number,World>(),frames:Frame[]=[];
 const releases=new Map(presses.map(p=>{let end=p+1;while(end<tape.length&&tape[end].jumpHeld)end++;return[p,end];}));
 const baseline=new World(lv);let lastPress=-1;const fired=new Map<number,number>();
 for(let t=0;t<tape.length;t++){
  if(needed.has(t))snapshots.set(t,baseline.clone());if(tape[t].jumpDown)lastPress=t;
  baseline.step(tape[t]);if(baseline.ev.some((ev,i)=>i%2===0&&ev===EV.JUMP)&&lastPress>=0)fired.set(lastPress,t);
  frames.push(frame(baseline));baseline.ev.length=0;if(baseline.dead||baseline.won)break;
 }
 if(!baseline.won||baseline.dead)throw Error('Local margin requires a current winning witness');
 const cases=presses.filter(t=>t<frames.length).map((press,pressIndex)=>{
  const jump=fired.get(press);if(jump===undefined)return{press,status:'noActualJump' as const};
  let land=-1,unsupported:string|undefined;
  for(let t=jump;t<Math.min(frames.length,jump+181);t++){
   if(frames[t].events.some(ev=>ev===EV.TELEPORT||ev===EV.FLIP||ev===EV.SPRING)){unsupported='transfer-or-assisted-flight';break;}
   if(t>jump&&frames[t].ground){land=t;break;}
   if(frames[t].events.includes(EV.WIN)){unsupported='exit-before-landing';break;}
  }
  if(unsupported||land<0)return{press,jump,status:'unmeasured' as const,reason:unsupported??'no-landing-within-180-ticks'};
  const target=frames[land],goal:LandingGoal={row:target.supportRow,left:target.supportLeft,right:target.supportRight,gdir:target.gdir,keys:target.keys,run:target.run};
  if(goal.right<=goal.left)return{press,jump,status:'unmeasured' as const,reason:'no-supported-target'};
  const snapTick=Math.max(0,press-radius),snapshot=snapshots.get(snapTick)!;
  const profiles=holds.map(hold=>{
   const samples=Array.from({length:radius*2+1},(_,k)=>{
    const offset=k-radius,start=press+offset,previousRelease=pressIndex>0?releases.get(presses[pressIndex-1])!:-1;
    if(start<snapTick||start<=previousRelease)return{offset,status:'invalid' as const};
    const w=snapshot.clone();w.emit=true;let axis=Number(tape[snapTick].right)-Number(tape[snapTick].left),nextDecision=start+reaction,seenJump=false;
    const end=Math.min(tape.length+radius+60,Math.max(land+radius+45,start+hold+45));
    for(let t=snapTick;t<=end&&!w.dead&&!w.won;t++){
     const base=tape[t]??neutral;
     // Earlier presses remain intact. From the measured original press onward,
     // later mash pulses are replaced by this one deliberate press and recovery.
     let input=t<Math.min(press,start)?{...base}:{...base,jumpDown:t===start,jumpHeld:t>=start&&t<start+hold};
     // Preserve steering before takeoff. After a reaction interval, aim for the known landing
     // with decisions no more frequent than decision ticks. This is bounded recovery, not tape replay.
     if(t>=start+reaction){
      if(t>=nextDecision){const cx=w.x+PW/2,aim=(goal.left+goal.right)/2,stop=cx+w.vx*Math.abs(w.vx)/(2*1500),dx=aim-stop,worldDir=Math.abs(dx)<10?0:Math.sign(dx);axis=w.inZone('c')?-worldDir:worldDir;nextDecision=t+decision;}
      input={...input,left:axis<0,right:axis>0};
     }
     w.step(input);if(t>=start&&w.ev.some((ev,i)=>i%2===0&&ev===EV.JUMP))seenJump=true;w.ev.length=0;
     if(seenJump&&atGoal(w,goal)){
      let stable=true;for(let f=0;f<settle;f++){w.step(neutral);if(w.dead||!atGoal(w,goal)){stable=false;break;}}
      if(stable)return{offset,status:'landed' as const,ticks:w.t};
      return{offset,status:'failed' as const,cause:'unstable-landing'};
     }
    }
    return{offset,status:'failed' as const,cause:w.dead?w.deathCause:w.won?'exit-outside-local-goal':'local-budget'};
   });
   let early=0,late=0;const zero=samples[radius].status==='landed';
   if(zero){while(early<radius&&samples[radius-early-1].status==='landed')early++;while(late<radius&&samples[radius+late+1].status==='landed')late++;}
   return{holdTicks:hold,zeroLanded:zero,early,late,startCount:zero?early+late+1:0,censoredEarly:early===radius,censoredLate:late===radius,samples};
  });
  const best=[...profiles].sort((a,b)=>b.startCount-a.startCount||Math.abs(a.holdTicks-9)-Math.abs(b.holdTicks-9))[0];
  return{press,jump,baselineLandingTick:land+1,status:best.zeroLanded?'measured' as const:'needsReview' as const,goal,profiles,bestHoldTicks:best.holdTicks,startCount:best.startCount};
 });
 return{profile:'Known replay landing plan, default 9-tick feedback delay and 6-tick decisions, 6/9/12/18/30-tick holds; local landing + 6 neutral ticks only. Earlier input history is preserved, future jump spam is suppressed. Uncalibrated; not whole-level solvability or a human success rate.',options:{radius,holds,decision,reaction,settle},cases};
}
