import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/levels';
import {World,Level,EV,TILE,PH} from '../src/sim';
import {saveEncounterEvidence} from './encounter-evidence';
import {driveGround,jumpToLanding} from './ground-witness';
import {replaySolution,type Act} from './solver';
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const world=(id:number)=>new World(new Level(LEVELS[id-1].def));

test('80-91 collect every objective; 108 constant-input policies cannot bypass the decisions',()=>{
 for(const {w,evidence:e}of saveEncounterEvidence(80,91)){
  assert.equal(e.events[EV.KEY],w.lv.keys.length);
  if(e.id>=81&&e.id<=85)assert(e.events[EV.REVERSE]>=2);
  if(e.id===84)assert.equal(e.events[EV.TELEPORT],2);
  if([83,86,87,89].includes(e.id))assert(e.events[EV.REVEAL]>0);
  if(e.id===88)assert.equal(e.events[EV.CRUMBLE_GONE],3);
  if(e.id===90){assert.equal(e.events[EV.SPRING],1);assert.equal(e.events[EV.TELEPORT],1);}
  if(e.id===91){assert.equal(e.events[EV.SPRING],3);assert(e.reversals>=1);}
  for(const d of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=world(e.id);run.emit=false;
   for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:d<0,right:d>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
   assert(!run.won,`${e.id}: ${d}/${jump} bypass`);
  }
 }
});

test('80 near ceiling objective opens only its divider, and inversion fields change 81-85 tapes',()=>{
 const w=world(80),cell=4*32+18;
 assert(!w.gateOpenAt(cell));w.keyMask=1<<w.lv.keys.findIndex(k=>k.col===10);assert(w.gateOpenAt(cell));assert.notEqual(w.keyMask,w.lv.allKeys);
 for(let id=81;id<=85;id++){
  const def=structuredClone(LEVELS[id-1].def);def.zones=def.zones.filter(z=>z.type!=='c');
  assert(!replaySolution(def,tapes[id]).won,`inversion is consequential on ${id}`);
 }
});

test('87 apparent low bridge drops the walker; catch spring recovers from both banks',()=>{
 const def=LEVELS[86].def,solid=structuredClone(def);solid.rows=solid.rows.map(row=>row.replace(/N/g,'#'));
 const walk=(def:typeof solid)=>{const w=new World(new Level(def));let deepest=0;for(let t=0;t<95;t++){w.step({...idle,right:true});deepest=Math.max(deepest,w.y);}return deepest;};
 assert(walk(def)>15*TILE);assert(walk(solid)<15*TILE);
 for(const col of [14,15,16,23]){
  const w=world(87),a:Act[]=[];w.x=col*TILE+7;w.y=17*TILE-PH;w.onGround=true;
  driveGround(w,a,15,w=>w.vy< -700,300,0);driveGround(w,a,10,w=>w.onGround&&w.y<520,300,0);
  assert(w.keyMask!==0&&!w.dead,'catch reaches the permanent near key step');
 }
});

test('88 key schedules a visible three-cell opening; retry cancels the reservation',()=>{
 const w=world(88);w.x=27*TILE+7;w.y=11*TILE-PH;w.onGround=true;w.step(idle);
 assert(w.stage.active.some(Boolean));const reset=w.clone();reset.reset();
 for(let t=0;t<60;t++){w.step(idle);reset.step(idle);}
 for(const c of [23,24,25]){assert(w.crumble[13*32+c]>=9999);assert(reset.crumble[13*32+c]<0);}
 assert(!reset.stage.active.some(Boolean));assert.equal(reset.keyMask,0);
});

test('89 revealed return survives retry but its objective and trigger state reset',()=>{
 const w=replaySolution(LEVELS[88].def,tapes[89]);assert(w.won);const revealed=w.revealed.slice();w.reset();
 assert.deepEqual(w.revealed,revealed);assert.equal(w.keyMask,0);assert(!w.stage.fires.some(Boolean));assert(!w.won);
});

test('90 missing the key basin has a permanent lower stair recovery before the locked divider',()=>{
 const w=world(90),a:Act[]=[];w.x=13*TILE+7;w.y=15*TILE-PH;w.onGround=true;
 driveGround(w,a,10,w=>w.x<390,100,0);
 jumpToLanding(w,a,290,w=>w.onGround&&w.y<550);driveGround(w,a,6.5,w=>w.x<290,100,0);
 jumpToLanding(w,a,440,w=>w.keyMask!==0&&w.onGround);
 assert(w.gateOpenAt(11*32+18));assert(!w.dead);assert(w.y<12*TILE);
});

test('91 all three phase groups constrain the published route and reset to their original phase',()=>{
 for(let i=0;i<3;i++){
  const def=structuredClone(LEVELS[90].def),laser=def.lasers![i];laser.safeTicks=1;laser.warningTicks=1;
  assert(!replaySolution(def,tapes[91]).won,`beam group ${i} constrains timing`);
 }
 const w=world(91),phases=w.lv.lasers.map((_,i)=>w.laserPhaseAt(i));w.t=331;w.reset();assert.deepEqual(w.lv.lasers.map((_,i)=>w.laserPhaseAt(i)),phases);
});
