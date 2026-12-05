import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS} from '../src/levels';
import {World,Level,EV,PH,TILE,type LevelDef} from '../src/sim';
import {saveEncounterEvidence} from './encounter-evidence';
import {solveLevel,replaySolution} from './solver';
import {readFileSync} from 'node:fs';
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};

test('41-50 encounter use and 90 constant-direction bypass policies',()=>{
 for(const {w,evidence:e}of saveEncounterEvidence(41,50)){
  assert(e.reversals>=1,`stage ${e.id} needs a route decision`);assert.equal(e.events[EV.KEY],w.lv.keys.length);
  if(e.id===44)assert(e.events[EV.TELEPORT]>=1);if(e.id===50)assert(e.events[EV.TELEPORT]>=2);if(e.id===45)assert.equal(e.events[EV.REVEAL],4);
  for(const d of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=new World(w.lv);run.emit=false;for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:d<0,right:d>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
   assert(!run.won,`${e.id}: ${d}/${jump} bypass`);
  }
 }
});

test('tall laser crossings actually constrain the winning tapes',()=>{
 const tapes=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
 for(let id=46;id<=50;id++){
  const def=structuredClone(LEVELS[id-1].def);def.lasers=def.lasers!.map(l=>({...l,safeTicks:2,warningTicks:1}));
  assert(!replaySolution(def,tapes[id]).won,`${id}: near-always-active beams must defeat the tape`);
 }
});

test('key reactions reset belt/beam state; revealed bridge persists only across retries',()=>{
 for(const id of [43,45,49]){
  const w=new World(new Level(LEVELS[id-1].def));const k=id===43?w.lv.keys.find(k=>k.col>20)!:w.lv.keys.find(k=>k.col<10)??w.lv.keys[0];
  w.x=k.col*TILE+7;w.y=(k.row+1)*TILE-PH;w.step(idle);assert(w.stage.active.some(Boolean));
  const reset=w.clone();reset.reset();for(let t=0;t<60;t++)reset.step(idle);assert(!reset.stage.active.some(Boolean));assert(!reset.stage.fires.some(Boolean));
  for(let t=0;t<3;t++)w.step(idle);
  if(id===43)assert(w.stage.belts.some(v=>v===-1));
  if(id===45){assert.equal(w.revealed.reduce((a,b)=>a+b,0),4);w.reset();assert.equal(w.revealed.reduce((a,b)=>a+b,0),4);assert(!new World(w.lv).revealed.some(Boolean));}
  if(id===49){assert.equal(w.stage.enabled[0],0);w.reset();assert.equal(w.stage.enabled[0],1);assert.equal(w.stage.phase(0,w.t),0);}
 }
});

test('falling past upper keys in 42/47 still permits recovery from the basin floor',()=>{
 for(const id of [42,47]){
  const def:LevelDef=structuredClone(LEVELS[id-1].def);def.rows=def.rows.map(r=>r.replace('P','.'));
  const c=id===42?12:27;def.rows[14]=def.rows[14].slice(0,c)+'P'+def.rows[14].slice(c+1);
  const route:[number,number][]=id===42?[[5,14],[18,12],[24,10],[28,14]]:[[28,14],[2,5],[8,5],[13,9],[20,9],[3,14]];
  const solved=solveLevel({def,route},30000);assert(solved.ok,`stage ${id} recovery`);assert(replaySolution(def,solved.actions).won);
 }
});

test('41 opens consecutive gates with different keys, not the entire gate family at once',()=>{
 const w=new World(new Level(LEVELS[40].def));const near=w.lv.keys.findIndex(k=>k.col===8);w.keyMask=1<<near;
 assert(!w.solid(11,14));assert(w.solid(23,14));w.keyMask=w.lv.allKeys;assert(!w.solid(23,14));
});

test('retained graves cannot obscure a laser emitter; adjacent ordinary floor remains available',()=>{
 for(const [id,c]of [[48,13],[50,9]]){
  const w=new World(new Level(LEVELS[id-1].def));w.x=c*TILE+7;w.y=15*TILE-PH;w.t=120;w.step(idle);
  assert(w.dead);assert.equal(w.tombCell(),-1);w.x=(c-1)*TILE+7;assert(w.tombCell()>=0);
 }
});
