import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS} from '../src/levels';
import {uphillJumps,padViolations,measureJump,MIN_TAKEOFF_WINDOW_PX} from './traversal-safety';
const tag=process.argv[2]??'current';
let levels=[...LEVELS,...UPCOMING_LEVELS];
if(process.argv.includes('--baseline')){
 const originals=JSON.parse(readFileSync('artifacts/traversal/before/levels.json','utf8'));
 levels=levels.map(meta=>{const raw=originals.find((r:{id:number})=>r.id===meta.id);if(!raw)return meta;return {...meta,route:raw.route,def:Object.fromEntries(['rows','zones','schemaVersion','bindings','lasers','signals','triggers','noTombCells'].filter(k=>raw[k]!==undefined).map(k=>[k,raw[k]])) as typeof meta.def};});
}
const results=levels.filter(m=>m.id>20).map(meta=>({
  id:meta.id,violations:padViolations(meta.def,meta.route),
  jumps:uphillJumps(meta.def,meta.route).map(j=>measureJump(meta.def,j)),
}));
const blocked=results.filter(r=>r.violations.length),narrow=results.filter(r=>r.jumps.some(j=>j.windowPx<MIN_TAKEOFF_WINDOW_PX));
mkdirSync('artifacts/traversal',{recursive:true});
writeFileSync(`artifacts/traversal/${tag}.json`,JSON.stringify({profile:'precise local geometry probe; not human calibrated',minimumWindowPx:MIN_TAKEOFF_WINDOW_PX,results},null,2));
console.log(JSON.stringify({levels:results.length,jumps:results.reduce((n,r)=>n+r.jumps.length,0),blocked:blocked.map(r=>r.id),narrow:narrow.map(r=>({id:r.id,windows:r.jumps.map(j=>j.windowPx)})),reported:results.filter(r=>[32,34].includes(r.id)).map(r=>({id:r.id,windows:r.jumps.map(j=>j.windowPx),holds:r.jumps.map(j=>j.heldTicks)}))},null,2));
if(process.argv.includes('--check')&&(blocked.length||narrow.length))process.exitCode=1;
