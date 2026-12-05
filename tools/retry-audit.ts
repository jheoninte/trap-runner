// Sample reachable deaths; never manufacture a tomb on a forbidden interaction cell.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS} from '../src/levels';
import {World,Level} from '../src/sim';
import {applyAct,replaySolution,solveLevel,type Act} from './solver';
const cache:Record<string,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
let alternatives:Record<string,Act[]>={};try{alternatives=JSON.parse(readFileSync('tools/retry-solutions.json','utf8'));}catch{/* initial audit */}
const results=[];let failures=0;
const from=Number(process.argv[2]||1),to=Number(process.argv[3]||Math.max(...[...LEVELS,...UPCOMING_LEVELS].map(m=>m.id)));
for(const meta of [...LEVELS,...UPCOMING_LEVELS].filter(m=>m.id>=from&&m.id<=to)){
  const lv=new Level(meta.def),contexts=new Map<number,Uint8Array>();
  const good=cache[meta.id];let base=new World(lv),held=false;
  for(const [index,a] of good.entries()){
    held=applyAct(base,a,held);
    if(index%6!==0)continue;
    for(const direction of [-1,0,1]){
      const bad=base.clone();for(let f=0;f<90&&!bad.dead&&!bad.won;f++)bad.step({left:direction<0,right:direction>0,jumpDown:false,jumpHeld:false});
      if(!bad.dead)continue;const cell=bad.tombCell();
      if(cell<0||!meta.tombs||contexts.has(cell))continue;
      const tomb=new Uint8Array(576);tomb[cell]=1;contexts.set(cell,tomb);
      if(contexts.size>=2)break;
    }
    if(contexts.size>=2)break;
  }
  const checked=[];
  for(const [cell,tomb]of contexts){
    const key=`${meta.id}:${cell}`;
    let won=replaySolution(meta.def,alternatives[key]??good,{tomb}).won;let searched=false;
    if(!won){searched=true;const alternative=solveLevel(meta,12000,{tomb});won=alternative.ok&&replaySolution(meta.def,alternative.actions,{tomb}).won;if(won){alternatives[key]=alternative.actions;writeFileSync('tools/retry-solutions.json',JSON.stringify(alternatives)+'\n');}}
    checked.push({cell,won,searched});if(!won)failures++;
  }
  results.push({id:meta.id,contexts:checked});
  mkdirSync('artifacts/campaign',{recursive:true});writeFileSync(`artifacts/campaign/retry-${from}-${to}.json`,JSON.stringify({scope:'up to two distinct reachable single-tomb contexts per level; not exhaustive combinations',failures,results},null,2));
  console.log(`${meta.id}: ${checked.length} reachable contexts, ${checked.filter(c=>!c.won).length} unresolved`);
}
console.log(`Retry contexts: ${results.reduce((n,r)=>n+r.contexts.length,0)} sampled, ${failures} unresolved; ${results.filter(r=>!r.contexts.length).length} levels produced no legal tomb in this sample.`);process.exitCode=failures?1:0;
