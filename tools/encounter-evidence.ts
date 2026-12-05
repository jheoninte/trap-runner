import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS} from '../src/levels';
import {World,Level,PH,PW,TILE,KIND} from '../src/sim';
import {applyAct,type Act} from './solver';
export function encounterEvidence(id:number){
 const tape:Act[]=JSON.parse(readFileSync('tools/level-solutions.json','utf8'))[id];
 const meta=[...LEVELS,...UPCOMING_LEVELS].find(m=>m.id===id);if(!meta)throw Error(`Unknown encounter ${id}`);
 const w=new World(new Level(meta.def)),events:Record<number,number>={},eventTicks:{tick:number;event:number;data:number}[]=[];
 let held=false,reversals=0,last=0;
 const supportFrames={crumble:0,blinkingFloor:0};
 for(const a of tape){const dir=Number(a.r)-Number(a.l);if(dir&&last&&dir!==last)reversals++;if(dir)last=dir;
  held=applyAct(w,a,held,()=>{for(let i=0;i<w.ev.length;i+=2){const event=w.ev[i];events[event]=(events[event]??0)+1;eventTicks.push({tick:w.t,event,data:w.ev[i+1]});}w.ev.length=0;
   if(w.onGround){const row=Math.floor((w.y+PH+.01)/TILE),kinds=new Set<number>();for(let c=Math.floor(w.x/TILE);c<=Math.floor((w.x+PW-.01)/TILE);c++)kinds.add(w.lv.kind[row*32+c]);if(kinds.has(KIND.CRUMBLE))supportFrames.crumble++;if(kinds.has(KIND.DISAP))supportFrames.blinkingFloor++;}
  });if(w.won||w.dead)break;
 }
 return {w,evidence:{id,frames:w.t,reversals,events,eventTicks,supportFrames}};
}
export function saveEncounterEvidence(from:number,to:number){
 const results=Array.from({length:to-from+1},(_,i)=>encounterEvidence(from+i));
 if(results.some(r=>!r.w.won||r.w.dead))throw Error('Invalid batch witness');
 const out=`artifacts/polish-${from}-${to}`;mkdirSync(out,{recursive:true});writeFileSync(`${out}/encounters.json`,JSON.stringify(results.map(r=>r.evidence),null,2));
 return results;
}
