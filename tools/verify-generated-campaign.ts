import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {buildStage,withOverlays,buildUpdate} from './generate-campaign';
import {CAMPAIGN_ORDER} from '../src/campaign';
const definitions=[];
for(let id=21;id<=110;id++){
 const raw=id<=100?JSON.parse(readFileSync(`src/levels/level${id}.json`,'utf8')):JSON.parse(readFileSync('src/updates/afterhours.json','utf8')).levels.find((m:{id:number})=>m.id===id);
 const group=CAMPAIGN_ORDER[Math.floor((id-21)/5)];
 const base=id<=100?buildStage(group,(id-21)%5,id):buildUpdate(id-101);
 const generated=id<=100&&(group===3||group>=9)?withOverlays(base,group===10):base;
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
