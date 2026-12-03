// Capture the current 1-20 implementation before changing shared physics; never overwrite implicitly.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { LEVELS } from '../src/levels';
import { Level, World } from '../src/sim';
import { applyAct, type Act } from './solver';
const dir='artifacts/campaign/baseline'; mkdirSync(dir,{recursive:true});
const cache:Record<string,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const fingerprint=(w:World)=>createHash('sha256').update(JSON.stringify([
  w.x,w.y,w.vx,w.vy,w.gdir,w.onGround,w.coyote,w.jbuf,w.jumping,w.face,w.rev,w.cool,w.t,w.dead,w.won,
  w.runStage,w.runT,w.tripped,...[w.crumble,w.revealed,w.dpass,w.hspike,w.fstate,w.fy,w.fvy,w.trapT,w.zt].map(a=>Array.from(a)),
])).digest('hex');
const capture=process.argv.includes('--capture');
const baselines=capture?undefined:JSON.parse(readFileSync('tools/fixtures/legacy-traces.json','utf8'));
for(const level of LEVELS.slice(0,20)) {
  const file=`${dir}/level${level.id}.json`;
  if(capture && existsSync(file)) throw Error(`Refusing to replace ${file}`);
  const expected=baselines?.[level.id];
  const actions:Act[]=expected?.actions??cache[level.id];
  if(!actions)throw Error(`Missing witness ${level.id}`);
  const world=new World(new Level(level.def));world.emit=false;
  const trace:string[]=[];let held=false;
  for(const action of actions){held=applyAct(world,action,held);trace.push(fingerprint(world));}
  if(!world.won||world.dead)throw Error(`Replay failed ${level.id}`);
  if(capture)writeFileSync(file,JSON.stringify({id:level.id,def:level.def,actions,trace})+'\n');
  else if(JSON.stringify(trace)!==JSON.stringify(expected.trace))throw Error(`State regression ${level.id}`);
}
console.log(`${capture?'Captured':'Matched'} 20 legacy input/state traces at every 5-tick macro boundary.`);
