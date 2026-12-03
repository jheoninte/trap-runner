import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LEVELS,UPCOMING_LEVELS,CONTENT_VERSION} from '../src/levels';
import {LANGS} from '../src/langs';
import {Level} from '../src/sim';
import {replaySolution,type Act} from './solver';
import type {StageSignature} from '../src/stages/contracts';
import manifest from '../src/content-manifest.json';
const all=[...LEVELS,...UPCOMING_LEVELS];assert.equal(LEVELS.length,manifest.expectedActiveLevels);assert(LEVELS.length>=100);
const witnesses:Record<string,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const hashes=new Set<string>(),signatures:{id:number;signature:StageSignature}[]=[],warnings:string[]=[];
for(const [index,meta] of all.entries()){
  assert.equal(meta.id,index+1);new Level(meta.def);
  assert(LANGS.every(l=>meta.name[l]?.trim()),`missing locale ${meta.id}`);
  assert(witnesses[meta.id]&&replaySolution(meta.def,witnesses[meta.id]).won,`stale/missing witness ${meta.id}`);
  hashes.add(createHash('sha256').update(JSON.stringify(meta.def)).digest('hex'));
  if(meta.id>20){
    const raw=meta.id<=100?JSON.parse(readFileSync(`src/levels/level${meta.id}.json`,'utf8')):JSON.parse(readFileSync('src/updates/afterhours.json','utf8')).levels.find((l:{id:number})=>l.id===meta.id);
    const signature=raw.design?.signature as StageSignature;assert(signature&&signature.retryChange&&signature.decision,`missing decision signature ${meta.id}`);
    signatures.push({id:meta.id,signature});
  }
}
assert.equal(hashes.size,all.length,'duplicate complete level definitions');
for(let i=0;i<signatures.length;i++)for(let j=0;j<i;j++){
  const a=signatures[i],b=signatures[j];
  const same=+(a.signature.route===b.signature.route)+ +(JSON.stringify([a.signature.primaryMechanic,a.signature.secondaryMechanics])===JSON.stringify([b.signature.primaryMechanic,b.signature.secondaryMechanics]))+ +(a.signature.trick===b.signature.trick)+ +(a.signature.decision===b.signature.decision);
  if(same>=3&&a.signature.retryChange===b.signature.retryChange)warnings.push(`${b.id}/${a.id}: review similar decision signatures`);
}
mkdirSync('artifacts/campaign',{recursive:true});
writeFileSync('artifacts/campaign/content-check.json',JSON.stringify({version:CONTENT_VERSION,launch:LEVELS.length,preview:UPCOMING_LEVELS.length,uniqueDefinitions:hashes.size,witnesses:all.length,languages:LANGS.length,warnings},null,2));
console.log(`PASS ${LEVELS.length} launch + ${UPCOMING_LEVELS.length} isolated preview levels; ${all.length} schemas/witnesses, 19 locales. ${warnings.length} signature review warnings.`);
