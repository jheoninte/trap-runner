import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LEVELS,UPCOMING_LEVELS,CONTENT_VERSION} from '../src/levels';
import {Level} from '../src/sim';
import {localLandingMargins} from './local-input-margin';
const tag=process.argv[2]??'current';if(!/^[a-z0-9-]+$/i.test(tag))throw Error('Use an ASCII run tag');
const out=`artifacts/local-margins/${tag}`;if(existsSync(out))throw Error('Preserve previous report');mkdirSync(out,{recursive:true});
const audit=JSON.parse(readFileSync('docs/campaign/TRAP_DESIGN_AUDIT.json','utf8'));
const ids=process.argv.slice(3).filter(a=>/^\d+$/.test(a)).map(Number);
const selected=ids.length?ids:audit.results.filter((r:any)=>r.conditionalStartCount!==null&&r.conditionalStartCount<4).map((r:any)=>r.id);
const tapes=JSON.parse(readFileSync('tools/level-solutions.json','utf8')),results=[];
const sha=(value:string)=>createHash('sha256').update(value).digest('hex');
for(const meta of [...LEVELS,...UPCOMING_LEVELS].filter(m=>selected.includes(m.id))){
 const report={id:meta.id,definitionHash:sha(JSON.stringify(meta.def)),witnessHash:sha(JSON.stringify(tapes[meta.id])),...localLandingMargins(new Level(meta.def),tapes[meta.id])};results.push(report);writeFileSync(`${out}/${meta.id}.json`,JSON.stringify(report));
 console.log(`${meta.id}: ${report.cases.filter(c=>c.status==='measured').length} measured, ${report.cases.filter(c=>c.status==='needsReview').length} need review, ${report.cases.filter(c=>c.status==='unmeasured').length} compound`);
}
writeFileSync(`${out}/report.json`,JSON.stringify({contentVersion:CONTENT_VERSION,methodHash:sha(readFileSync('tools/local-input-margin.ts','utf8')),profile:'Conditional candidates rechecked against a local landing goal with bounded steering feedback. Failed probes are candidates, never proof of impossibility.',results},null,2));
