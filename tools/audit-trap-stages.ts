import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LEVELS,UPCOMING_LEVELS,CONTENT_SOURCES,CONTENT_VERSION} from '../src/levels';
import {Level} from '../src/sim';
import {analyzeTape,decodeInputs,auditTombs} from './trap-difficulty';
import {solveLevel,type Act} from './solver';

const tag=process.argv[2]??'current';if(!/^[a-z0-9-]+$/i.test(tag))throw Error('Use a simple run tag');
const out=`artifacts/trap-designer/${tag}`;if(existsSync(out))throw Error(`Preserve existing audit ${out}`);mkdirSync(out,{recursive:true});
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const retries:Record<string,Act[]>=JSON.parse(readFileSync('tools/retry-solutions.json','utf8'));
const all=[...LEVELS,...UPCOMING_LEVELS],targets=all.filter(m=>m.id>40),results=[];
writeFileSync(`${out}/sources.json`,JSON.stringify(CONTENT_SOURCES,null,2));writeFileSync(`${out}/tapes.json`,JSON.stringify(tapes));
const duplicates=[],familyCandidates=[];
for(let i=0;i<all.length;i++)for(let j=0;j<i;j++){
 const a=CONTENT_SOURCES.find(s=>s.id===all[i].id)!,b=CONTENT_SOURCES.find(s=>s.id===all[j].id)!;
 const sa=a.design?.signature,sb=b.design?.signature;
 if(!sa||!sb)continue;
 const matches=[sa.route===sb.route,JSON.stringify([sa.primaryMechanic,...sa.secondaryMechanics].sort())===JSON.stringify([sb.primaryMechanic,...sb.secondaryMechanics].sort()),sa.trick===sb.trick,sa.decision===sb.decision];
 const sameGrid=JSON.stringify([a.rows,a.zones])===JSON.stringify([b.rows,b.zones]);
 if(sameGrid||matches.filter(Boolean).length>=3&&sa.decision===sb.decision)duplicates.push({a:a.id,b:b.id,sameGrid,matches});
 if(a.id>40&&sa.primaryMechanic===sb.primaryMechanic&&sa.trick===sb.trick)familyCandidates.push({a:a.id,b:b.id,reason:'same primary mechanic and trick; inspect geometry and actual solution rather than wording'});
}
for(const meta of targets){
 const tape=decodeInputs(tapes[meta.id]),lv=new Level(meta.def),metrics=analyzeTape(lv,tape);
 const tombs=process.argv.includes('--tombs')?auditTombs(lv,tape,memory=>{
   const result=solveLevel(meta,12000,memory);return result.ok?{status:'solved',inputs:decodeInputs(result.actions)}:{status:'searchExhausted',expanded:result.expanded};
 },Object.fromEntries(Object.entries(retries).filter(([k])=>k.startsWith(`${meta.id}:`)).map(([k,a])=>[Number(k.split(':')[1]),decodeInputs(a)]))):undefined;
 const source=CONTENT_SOURCES.find(s=>s.id===meta.id)!;
 const result={id:meta.id,name:{ko:meta.name.ko,en:meta.name.en,ja:meta.name.ja},signature:source.design?.signature,
   definitionHash:createHash('sha256').update(JSON.stringify(meta.def)).digest('hex'),...metrics,tombs};results.push(result);
 writeFileSync(`${out}/${meta.id}.json`,JSON.stringify(result,null,2));
 console.log(`${meta.id}: ${(metrics.clearTicks/60).toFixed(1)}s jump=${metrics.jumpCount} turn=${metrics.dirChanges} conditional=${metrics.minimumConditionalStartCount} ${metrics.flags.join(',')}${tombs?` tomb=${tombs.filter(t=>t.status==='solved').length}/${tombs.length}`:''}`);
}
writeFileSync(`${out}/report.json`,JSON.stringify({contentVersion:CONTENT_VERSION,scope:targets.map(m=>m.id),profile:'Precise current witnesses; full-tape conditional pulse shifts; not calibrated human difficulty. Reachable single tomb samples only when --tombs is specified.',duplicates,familyCandidates,results},null,2));
console.log(`Audited ${results.length} stages; ${duplicates.length} exact duplicate candidates.`);
