import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {buildStage,withOverlays,buildUpdate,buildEncore} from './generate-campaign';
import {CONTENT_SOURCES} from '../src/levels';
import {CAMPAIGN_ORDER} from '../src/campaign';
const definitions=[];
for(const raw of CONTENT_SOURCES.filter(l=>l.id>20)){
 const id=raw.id;
 const group=CAMPAIGN_ORDER[Math.floor((id-21)/5)];
 const base=id<=100?buildStage(group,(id-21)%5,id):undefined;
 const generated=base?(group===3||group>=9?withOverlays(base,group===10):base):id<=110?buildUpdate(id-101):buildEncore(id-111);
 if(JSON.stringify(raw)!==JSON.stringify(generated))throw Error(`Stage ${id} differs from generator; preserve manual changes before regenerating.`);
 definitions.push(raw);
}
if(process.argv.includes('--snapshot')){
 mkdirSync('artifacts/traversal/before',{recursive:true});
 const file='artifacts/traversal/before/levels.json';
 if(existsSync(file))throw Error('Refusing to overwrite the pre-repair snapshot');
 writeFileSync(file,JSON.stringify(definitions,null,2));
}
console.log(`Verified ${definitions.length} definitions match the authoring source.`);
