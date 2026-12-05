import { readFileSync, mkdirSync } from 'node:fs';
import { writeContent as writeFileSync } from './write-content';
import { LEVELS, UPCOMING_LEVELS } from '../src/levels';
import { World, Level, type Input } from '../src/sim';
import { replaySolution, solveLevel, type Act } from './solver';

const cacheFile='tools/level-solutions.json';
let cache: Record<string,Act[]>={};
try {cache=JSON.parse(readFileSync(cacheFile,'utf8'));} catch { /* first run */ }
const report: unknown[]=[];
const from=Number(process.argv[2]||21),to=Number(process.argv[3]||100);
const maxNodes=Number(process.argv[4]||60000);
mkdirSync('artifacts/campaign',{recursive:true});
let failed=0;
let cacheChanged=false;
for(const meta of [...LEVELS,...UPCOMING_LEVELS].filter(l=>l.id>=from && l.id<=to)) {
  const cached=cache[meta.id];
  const solved=cached && replaySolution(meta.def,cached).won
    ? {ok:true,frames:cached.length*5,expanded:0,seconds:0,actions:cached}
    : solveLevel(meta,maxNodes);
  if(solved.ok) {
    const replay=replaySolution(meta.def,solved.actions);
    if(!replay.won || replay.dead || replay.keyMask!==replay.lv.allKeys) throw Error(`Invalid witness ${meta.id}`);
    if(JSON.stringify(cache[meta.id])!==JSON.stringify(solved.actions)){
      cache[meta.id]=solved.actions;
      cacheChanged=true;
    }
  } else failed++;
  const policies: Record<string,Input | ((t:number)=>Input)>={
    idle:{left:false,right:false,jumpDown:false,jumpHeld:false},
    right:{left:false,right:true,jumpDown:false,jumpHeld:false},
    rightHoldJump:(t)=>({left:false,right:true,jumpDown:t===0,jumpHeld:true}),
    rightMash:(t)=>({left:false,right:true,jumpDown:t%24===0,jumpHeld:t%24<12}),
  };
  const trivialWins:string[]=[];
  for(const [name,policy] of Object.entries(policies)) {
    const world=new World(new Level(meta.def));world.emit=false;
    for(let t=0;t<1800 && !world.dead && !world.won;t++) world.step(typeof policy==='function'?policy(t):policy);
    if(world.won) trivialWins.push(name);
  }
  report.push({id:meta.id,solved:solved.ok,frames:solved.frames,nodes:solved.expanded,seconds:solved.seconds,trivialWins});
  writeFileSync(`artifacts/campaign/validation-${from}-${to}.json`,JSON.stringify(report,null,2)+'\n');
  console.log(`${meta.id} ${solved.ok?'PASS':'FAIL'} ${(solved.frames/60).toFixed(1)}s ${solved.expanded} nodes trivial=${trivialWins.join(',')||'none'}`);
}
// One save per batch avoids unnecessary watcher reloads and Windows file-lock races.
if(cacheChanged)writeFileSync(cacheFile,JSON.stringify(cache)+'\n');
process.exitCode=failed?1:0;
