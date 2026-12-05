import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/levels';
import {World,Level,EV,PH,TILE,type LevelDef} from '../src/sim';
import {saveEncounterEvidence} from './encounter-evidence';
import {solveLevel,replaySolution,type Act} from './solver';
import {driveGround,waitLaserWindow} from './ground-witness';
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};

test('61-70 use the intended reactions/flights and defeat 90 simple policies',()=>{
 for(const {w,evidence:e}of saveEncounterEvidence(61,70)){
  assert.equal(e.events[EV.KEY],w.lv.keys.length);
  if(e.id<=64)assert((e.events[EV.CRUMBLE_START]??0)>0,`${e.id}: pickup warning`);
  if(e.id===61)assert.equal(e.events[EV.REVEAL],3);
  if(e.id===62)assert.equal(e.events[EV.REVEAL],7);
  if(e.id===63||e.id>=66)assert((e.events[EV.SPRING]??0)>=(e.id>=67?2:1),`${e.id}: spring launches`);
  if(e.id===64)assert.equal(w.lv.keys.length,3);
  if(e.id===69)assert.equal(e.events[EV.RUN],1);
  if(e.id===70)assert(e.eventTicks.some(ev=>ev.event===EV.TELEPORT&&ev.data===5*32+12),'use the high return portal');
  for(const d of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=new World(w.lv);run.emit=false;for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:d<0,right:d>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
   assert(!run.won,`${e.id}: ${d}/${jump} bypass`);
  }
 }
});

test('66-70 flight windows actually constrain their winning tapes',()=>{
 const tapes=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
 for(let id=66;id<=70;id++){
  const def=structuredClone(LEVELS[id-1].def);def.lasers=def.lasers!.map(l=>({...l,safeTicks:2,warningTicks:1}));
  assert(!replaySolution(def,tapes[id]).won,`${id}: near-always-active flight barrier`);
  const noSpring=structuredClone(LEVELS[id-1].def);noSpring.rows=noSpring.rows.map(r=>r.replace(/B/g,'#'));
  assert(!replaySolution(noSpring,tapes[id]).won,`${id}: spring removal changes the route`);
 }
});

test('61-64 pickup queues reset; revealed home routes persist only across retries',()=>{
 for(const [id,column,reveals]of [[61,28,3],[62,11,7],[63,16,0],[64,27,0]]){
  const w=new World(new Level(LEVELS[id-1].def)),k=w.lv.keys.find(k=>k.col===column)!;
  w.x=column*TILE+7;w.y=(k.row+1)*TILE-PH;w.onGround=true;w.step(idle);assert(w.stage.active.some(Boolean));
  const reset=w.clone();reset.reset();for(let t=0;t<65;t++)reset.step(idle);
  assert(!reset.stage.active.some(Boolean));assert(!reset.stage.fires.some(Boolean));assert(!reset.crumble.some(n=>n>=0));
  for(let t=0;t<50;t++)w.step(idle);assert(w.crumble.some(n=>n>=9999));assert.equal(w.revealed.reduce((a,b)=>a+b,0),reveals);
  w.reset();assert(!w.crumble.some(n=>n>=0));assert.equal(w.revealed.reduce((a,b)=>a+b,0),reveals);assert(!new World(w.lv).revealed.some(Boolean));
 }
});

test('64 three keys unlock consecutive dividers; the final exit still requires all three',()=>{
 const w=new World(new Level(LEVELS[63].def));const bit=(c:number)=>1<<w.lv.keys.findIndex(k=>k.col===c);
 w.keyMask=bit(8);assert(!w.solid(11,14));assert(w.solid(21,14));
 w.keyMask|=bit(16);assert(!w.solid(21,14));w.x=w.lv.exit.x;w.y=w.lv.exit.y;w.step(idle);assert(!w.won);
 w.keyMask|=bit(27);w.step(idle);assert(w.won);
});

test('65 each pickup reverses resistance and reset restores the authored current',()=>{
 const w=new World(new Level(LEVELS[64].def));
 for(const [column,direction]of [[10,-1],[28,1]]){w.x=column*TILE+7;w.y=15*TILE-PH;w.step(idle);w.step(idle);assert(w.stage.belts.some(v=>v===direction));}
 w.reset();assert(!w.stage.belts.some(Boolean));assert.equal(w.keyMask,0);
});

test('61/62 remain recoverable after their warning floors have disappeared',()=>{
 for(const id of [61,62]){
  const meta=LEVELS[id-1],def:LevelDef=structuredClone(meta.def);def.rows=def.rows.map(r=>r.replace(/F/g,'.'));
  def.bindings=def.bindings!.filter(b=>b.type!=='crumble');def.triggers=def.triggers!.map(t=>({...t,actions:t.actions.filter(a=>a.cmd!=='startCrumble')}));
  let route:[number,number][]=id===61?[[3,14],[28,14],[23,12],[16,10]]:[[11,14],[13,14],[23,12],[28,10],[20,10],[3,10]];
  if(id===62){def.rows=def.rows.map(r=>r.replace('P','.'));def.rows[16]=def.rows[16].slice(0,11)+'P'+def.rows[16].slice(12);}
  const solved=solveLevel({def,route},30000);assert(solved.ok,`${id}: permanent recovery corners`);assert(replaySolution(def,solved.actions).won);
 }
});

test('70 can relaunch from the far-room bank after a missed upper key at a later phase',()=>{
 const w=new World(new Level(LEVELS[69].def)),actions:Act[]=[];w.x=21*TILE+7;w.y=15*TILE-PH;w.t=120;w.emit=false;
 w.keyMask=1<<w.lv.keys.findIndex(k=>k.col===5);const laser=w.lv.lasers.findIndex(l=>l.col===25);
 waitLaserWindow(w,actions,laser);driveGround(w,actions,27,w=>w.onGround&&w.y<450&&w.keyMask===w.lv.allKeys);
 assert(!w.dead&&w.keyMask===w.lv.allKeys);
});
