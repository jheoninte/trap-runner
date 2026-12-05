/** Structural boredom/bypass probes; oracle tapes are not human difficulty ratings. */
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS,CONTENT_SOURCES,CONTENT_VERSION} from '../src/levels';
import {Level,World,EV} from '../src/sim';
import {replayInput} from '../src/stages/replay-input';
import type {Act} from './solver';
const tag=process.argv[2]??'before',out=process.argv[3]??'artifacts/balance-pass';mkdirSync(`${out}/${tag}`,{recursive:true});
if(tag==='before'&&existsSync(`${out}/before/metrics.json`))throw Error('Preserve original baseline');
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const results=[];
for(const meta of [...LEVELS,...UPCOMING_LEVELS]){
 const w=new World(new Level(meta.def));let held=false,lastDir=0,reversals=0,frames=0,wait=0,longest=0,streak=0,last='',travel=0;
 const events:Record<number,number>={},positions:{x:number;y:number}[]=[];
 for(const a of tapes[meta.id])for(let f=0;f<5&&!w.won&&!w.dead;f++){
  const inp=replayInput(a,f,held);held=inp.jumpHeld;const d=Number(inp.right)-Number(inp.left);
  if(d&&lastDir&&d!==lastDir)reversals++;if(d)lastDir=d;
  const input=`${d}:${held}`;streak=input===last?streak+1:1;longest=Math.max(longest,streak);last=input;
  if(!d)wait++;const x=w.x;w.step(inp);travel+=Math.abs(w.x-x);frames++;
  for(let i=0;i<w.ev.length;i+=2)events[w.ev[i]]=(events[w.ev[i]]??0)+1;w.ev.length=0;
  if(frames%15===0)positions.push({x:w.x,y:w.y});
 }
 const simpleWins=[];
 for(const dir of [-1,0,1])for(const period of [0,24,48]){
  const run=new World(w.lv);run.emit=false;
  for(let tick=0;tick<1800&&!run.dead&&!run.won;tick++)run.step({left:dir<0,right:dir>0,jumpDown:period>0&&tick%period===0,jumpHeld:period>0&&tick%period<12});
  if(run.won)simpleWins.push({dir,period,ticks:run.t});
 }
 results.push({id:meta.id,won:w.won,frames,reversals,longestSameInputTicks:longest,waitTicks:wait,travel:Math.round(travel),jumps:events[EV.JUMP]??0,keys:events[EV.KEY]??0,events,simpleWins,positions,signature:CONTENT_SOURCES.find(m=>m.id===meta.id)?.design?.signature});
}
writeFileSync(`${out}/${tag}/metrics.json`,JSON.stringify({contentVersion:CONTENT_VERSION,profile:'oracle winning tapes and 9 fixed-input baselines; structure/timing evidence only, not human-calibrated difficulty',maxTicks:1800,results},null,2));
if(tag==='before'){writeFileSync(`${out}/before/sources.json`,JSON.stringify(CONTENT_SOURCES));writeFileSync(`${out}/before/tapes.json`,JSON.stringify(tapes));}
console.log(JSON.stringify(results.filter(r=>r.id>20).sort((a,b)=>a.reversals-b.reversals||a.jumps-b.jumps||a.frames-b.frames).slice(0,35).map(({id,frames,jumps,reversals,longestSameInputTicks,simpleWins})=>({id,frames,jumps,reversals,longestSameInputTicks,simpleWins})),null,2));
