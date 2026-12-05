import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS} from '../src/levels';
import {Level,World,EV,TILE,PH} from '../src/sim';
import {replaySolution,type Act} from './solver';
import {encounterEvidence} from './encounter-evidence';
const ids=[73,74,75,76,77,78,79,84,115],all=[...LEVELS,...UPCOMING_LEVELS];
const meta=(id:number)=>all.find(l=>l.id===id)!;
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
test('nine final encounters collect objectives, reject fixed policies, and reset attempt state',()=>{
 const evidence=[];
 for(const id of ids){const{w,evidence:e}=encounterEvidence(id);assert(w.won&&!w.dead);assert.equal(e.events[EV.KEY],w.lv.keys.length);evidence.push(e);
  for(const direction of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=new World(w.lv);run.emit=false;for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:direction<0,right:direction>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});assert(!run.won,`${id}: ${direction}/${jump}`);
  }
  const reveal=w.revealed.slice();w.reset();assert.deepEqual(w.revealed,reveal);assert(!w.dead&&!w.won);assert.equal(w.keyMask,0);assert(!w.stage.active.some(Boolean));assert(!w.stage.fires.some(Boolean));assert(!w.stage.belts.some(Boolean));
 }
 mkdirSync('artifacts/polish-41-150',{recursive:true});writeFileSync('artifacts/polish-41-150/encounters.json',JSON.stringify(evidence,null,2));
});
test('gravity lessons require four different objective routes',()=>{
 assert.equal(new Level(meta(76).def).rows[15][27],'K');
 const vault=new Level(meta(77).def);assert.equal(vault.stage.lasers[0].id,'inverted-vault-clock');assert(vault.keys.every(k=>k.row>=7),'ceiling objectives stay below the mobile HUD');
 const w=new World(new Level(meta(78).def));assert(!w.gateOpenAt(15*32+15));assert(w.lv.zones[0].r1===13);assert.equal(w.lv.rows[16][6],'B');assert.equal(w.lv.exit.x,7*TILE,'home goal remains within the magnified camera edge');
 w.keyMask=1<<w.lv.keys.findIndex(k=>k.col===28&&k.row===15);assert(w.gateOpenAt(15*32+15));
 const e79=encounterEvidence(79);assert.equal(e79.w.lv.exit.x,11*TILE);assert(e79.evidence.reversals>=1);assert.equal(e79.w.lv.belt[5*32+15],1);
});
test('new columns constrain crossing and their activation cancels on retry',()=>{
 for(const id of [77,84]){
  const denied=structuredClone(meta(id).def);denied.lasers=denied.lasers!.map(l=>({...l,initiallyEnabled:true,safeTicks:1,warningTicks:1}));assert(!replaySolution(denied,tapes[id]).won,`${id}: beam affects crossing`);
 }
 const w=new World(new Level(meta(84).def));assert(!w.laserEnabledAt(0));w.x=28*TILE+7;w.y=15*TILE-PH;w.onGround=true;w.step(idle);w.step(idle);assert(w.laserEnabledAt(0));w.reset();assert(!w.laserEnabledAt(0));assert(!w.stage.active.some(Boolean));
});
test('115 far key changes the return floor, with permanent banks on both sides',()=>{
 const w=new World(new Level(meta(115).def));w.x=27*TILE+7;w.y=15*TILE-PH;w.onGround=true;w.step(idle);const reset=w.clone();reset.reset();
 for(let t=0;t<40;t++){w.step(idle);reset.step(idle);}
 for(const c of [22,23,24]){assert(w.crumble[15*32+c]>=9999);assert(reset.crumble[15*32+c]<0);}
 for(const c of [20,21,25,26]){assert.equal(w.lv.rows[15][c],'#');assert(w.lv.stage.noTomb[14*32+c]);}
});
test('75 key reveals its final home landing before the approach',()=>{
 const w=new World(new Level(meta(75).def));assert(!w.revealed[4*32+6]);assert(w.solid(6,4),'hidden blocks already collide; this reaction changes visibility');w.x=26*TILE+7;w.y=10*TILE-PH;w.onGround=true;w.step(idle);w.step(idle);assert(w.revealed[4*32+6]);
});

test('115 old walking return fails on the reaction and passes its inactive inverse',()=>{
 const before=JSON.parse(readFileSync('tools/fixtures/trap-final-controls.json','utf8')).tapes[115];
 assert(!replaySolution(meta(115).def,before).won);
 const inactive=structuredClone(meta(115).def);inactive.triggers=inactive.triggers!.filter(t=>t.id!=='far-key-breaks-learned-walk');
 assert(replaySolution(inactive,before).won,'same old inputs and current rules except for the changed return reaction');
 assert(replaySolution(meta(115).def,tapes[115]).won,'new input resolves the active reaction');
});

test('chase turnbacks and the inverted current change observable decisions',()=>{
 for(const id of [73,74])assert.equal(encounterEvidence(id).evidence.events[EV.RUN],2);
 const plain=structuredClone(meta(79).def);
 plain.rows=plain.rows.map(row=>row.replace(/[<>]/g,'#'));plain.bindings=plain.bindings!.filter(b=>b.type!=='belt');plain.triggers=[];
 const returnRun=(def:typeof plain)=>{const w=new World(new Level(def));w.x=19*TILE+7;w.y=6*TILE;w.gdir=-1;w.onGround=true;w.keyMask=w.lv.allKeys;
  for(let t=0;t<400&&!w.dead&&!w.won;t++)w.step({...idle,left:true});return w;};
 const current=returnRun(meta(79).def),faster=returnRun(plain);assert(current.won&&faster.won);assert(faster.t<current.t,'same attached ceiling return is slower against the visible current');
});

test('84 return clock changes the old walk rather than remaining decorative',()=>{
 const before=JSON.parse(readFileSync('tools/fixtures/trap-final-controls.json','utf8')).tapes[84];
 const failed=replaySolution(meta(84).def,before);assert(failed.dead&&!failed.won);
 const inactive=structuredClone(meta(84).def);inactive.triggers=inactive.triggers!.filter(t=>t.id!=='far-mirror-wakes-return');
 assert(replaySolution(inactive,before).won);assert(replaySolution(meta(84).def,tapes[84]).won);
 const bank=new World(new Level(meta(84).def));bank.x=24*TILE+7;bank.y=15*TILE-PH;bank.onGround=true;bank.keyMask=bank.lv.allKeys;bank.stage.enabled.fill(1);
 for(let t=0;t<300;t++){bank.step(idle);assert(!bank.dead&&bank.onGround,'the return observation bank survives two full cycles');}
});
