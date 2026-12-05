import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS,CONTENT_SOURCES} from '../src/levels';
import {World,Level,EV,TILE,PH} from '../src/sim';
import {saveEncounterEvidence} from './encounter-evidence';
import {measureJump,MIN_TAKEOFF_WINDOW_PX} from './traversal-safety';
import {solveLevel,replaySolution,type Act} from './solver';
import authored from '../src/levels/authored111-150.json';
import manifest from '../src/content-manifest.json';
const meta=(id:number)=>UPCOMING_LEVELS.find(m=>m.id===id)!;
const world=(id:number)=>new World(new Level(meta(id).def));
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));

test('forty new encounters complete their objectives; 360 constant-input policies do not bypass them',()=>{
 for(const {w,evidence:e}of saveEncounterEvidence(111,150)){
  assert.equal(e.events[EV.KEY],w.lv.keys.length,`all objectives ${e.id}`);assert(w.lv.keys.length>=2);
  if([117,121,122,123,124,125,127,130,134,139,146,147,149,150].includes(e.id))assert(e.events[EV.TELEPORT]>0,`transfers ${e.id}`);
  if([126,127,128,129,130,148].includes(e.id))assert(e.events[EV.FLIP]>0,`gravity ${e.id}`);
  if([115,130,131,132,133,134,135,147,148,149].includes(e.id))assert(e.events[EV.REVERSE]>0,`steering ${e.id}`);
  if(e.id===150){assert.equal(e.events[EV.KEY],4);assert.equal(e.events[EV.RUN],2);}
  for(const d of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=world(e.id);run.emit=false;
   for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:d<0,right:d>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
   assert(!run.won,`${e.id}: ${d}/${jump} bypass`);
  }
 }
});

test('150 sources are continuous and both prepared packs remain outside launch progression',()=>{
 assert.equal(LEVELS.length,100);assert.equal(UPCOMING_LEVELS.length,50);
 assert.deepEqual(CONTENT_SOURCES.map(l=>l.id),Array.from({length:150},(_,i)=>i+1));
 assert.deepEqual(manifest.activePacks,['launch']);assert.equal(manifest.packs.find(p=>p.id==='encore')!.status,'preview');
 for(const e of authored){
  const original=CONTENT_SOURCES.find(l=>l.id===e.origin)!;
  assert.notDeepEqual(meta(e.id).def.rows,original.rows,`new geometry/objectives ${e.id}`);
  assert.notEqual(e.signature.decision,original.design!.signature.decision);
 }
});

test('all forty retries clear run state while retaining only the reveal policy',()=>{
 for(let id=111;id<=150;id++){
  const w=replaySolution(meta(id).def,tapes[id]);assert(w.won);const revealed=w.revealed.slice();w.reset();
  assert(!w.won&&!w.dead);assert.equal(w.keyMask,0);assert.equal(w.runStage,0);
  assert(!w.stage.active.some(Boolean));assert(!w.stage.fires.some(Boolean));assert(!w.stage.belts.some(Boolean));assert(!w.crumble.some(v=>v>=0));
  assert.deepEqual(w.revealed,revealed);
 }
});

test('123 final reverse ascent has a real normal-jump departure window',()=>{
 const result=measureJump(meta(123).def,{from:{left:24,right:30,row:13},to:{left:18,right:21,row:11},direction:-1});
 assert(result.windowPx>=MIN_TAKEOFF_WINDOW_PX,JSON.stringify(result));
});

test('116 two permanent cells break the long floor/beam alignment wait',()=>{
 const w=world(116);assert.equal(w.lv.rows[15][24],'#');assert.equal(w.lv.rows[15][25],'#');
 assert(replaySolution(meta(116).def,tapes[116]).t<900,'published route uses the refuge instead of waiting many cycles');
});

test('122 an early return leaves the outward portal accessible on the lower home floor',()=>{
 const w=world(122);w.x=12*TILE+7;w.y=15*TILE-PH;w.onGround=true;w.cool=40;
 for(let t=0;t<20&&w.x<520;t++)w.step({...idle,right:true});
 for(let t=0;t<60&&w.x<1000;t++)w.step(idle);
 assert(w.x>1000&&!w.dead);assert(w.y<8*TILE,'outward transfer reaches the high far room again');
});

test('138 only the lower key opens the eight-cell west shaft and reset cancels it',()=>{
 const w=world(138);w.x=6*TILE+7;w.y=16*TILE-PH;w.onGround=true;w.step(idle);
 assert(w.stage.active.some(Boolean));const reset=w.clone();reset.reset();
 for(let t=0;t<40;t++){w.step(idle);reset.step(idle);}
 for(let c=7;c<=14;c++){assert(w.crumble[13*32+c]>=9999);assert(reset.crumble[13*32+c]<0);}
 for(let c=23;c<=25;c++)assert(w.crumble[13*32+c]<0,'far-key seal was not activated');
 assert(!reset.stage.active.some(Boolean));
});

test('139 shared portal cooldown can expire while waiting at the next transfer',()=>{
 const w=world(139);w.x=13*TILE+7;w.y=16*TILE-PH;w.onGround=true;w.cool=40;w.keyMask=w.lv.allKeys;
 for(let t=0;t<40;t++){w.step(idle);assert(w.y>550);}w.step(idle);
 assert(w.y<400&&w.x<250);assert.equal(w.cool,40);
 for(let t=0;t<80&&!w.won;t++)w.step({...idle,left:true});assert(w.won);
});

test('146 the home shortcut is behind the spawn, away from the first spring approach',()=>{
 const w=world(146);for(let t=0;t<10;t++)w.step({...idle,right:true});assert(w.x<400);
 assert.equal(w.ev.filter((_,i)=>i%2===0&&w.ev[i]===EV.TELEPORT).length,0);
});

test('exhausted search diagnostics never count a partial path as a winning witness',()=>{
 const result=solveLevel(meta(139),80);assert(!result.ok);assert.deepEqual(result.actions,[]);assert.equal(result.frames,0);
 assert(result.partialActions&&result.partialActions.length>0);const w=replaySolution(meta(139).def,result.partialActions);assert(!w.dead&&!w.won);
});
