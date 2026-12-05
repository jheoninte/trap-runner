import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { LEVELS,UPCOMING_LEVELS,CONTENT_VERSION } from '../src/levels';
import { Level,World } from '../src/sim';
import { traceWorld } from '../src/stages/trace';
import { applyAct,type Act } from './solver';
const witnesses:Record<string,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const replays=[...LEVELS,...UPCOMING_LEVELS].map(meta=>{
  const w=new World(new Level(meta.def));w.emit=false;let held=false;const trace:string[]=[];
  const actions=witnesses[meta.id];if(!actions)throw Error(`Missing witness ${meta.id}`);
  for(const a of actions){held=applyAct(w,a,held,()=>trace.push(traceWorld(w)));if(w.dead||w.won)break;}
  if(!w.won||w.dead)throw Error(`Invalid witness ${meta.id}`);
  return {id:meta.id,def:meta.def,actions,trace};
});
mkdirSync('artifacts/campaign',{recursive:true});writeFileSync('artifacts/campaign/replays.json',JSON.stringify({version:CONTENT_VERSION,replays}));
console.log(`Exported ${replays.length} verified per-tick replays for browser comparison.`);
