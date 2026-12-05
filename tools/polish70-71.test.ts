import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS} from '../src/levels';
import {World,Level,EV,TILE,PH} from '../src/sim';
import {saveEncounterEvidence} from './encounter-evidence';
import {jumpToLanding} from './ground-witness';
import {measureJump,MIN_TAKEOFF_WINDOW_PX} from './traversal-safety';
import type {Act} from './solver';
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};

test('70-71 decision events and eighteen constant-input bypass checks',()=>{
 for(const {w,evidence:e}of saveEncounterEvidence(70,71)){
  assert.equal(e.events[EV.KEY],w.lv.keys.length);
  if(e.id===70){
   assert(e.events[EV.SPRING]>=2);assert(e.events[EV.TELEPORT]>=2);assert.equal(e.events[EV.CRUMBLE_GONE],2);
   assert(e.eventTicks.find(ev=>ev.event===EV.CRUMBLE_GONE)!.tick<e.eventTicks.find(ev=>ev.event===EV.WIN)!.tick);
  }else{assert.equal(e.events[EV.RUN],2);assert(e.reversals>=1);assert.equal(w.runStage,2);assert(w.stage.belts.filter(v=>v===-1).length>=3);}
  for(const d of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=new World(w.lv);run.emit=false;for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:d<0,right:d>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
   assert(!run.won,`${e.id}: ${d}/${jump} bypass`);
  }
 }
});

test('70 independent beam periods and final-arrival warning reset correctly',()=>{
 const w=new World(new Level(LEVELS[69].def));assert.deepEqual(w.lv.stage.lasers.map(l=>l.periodTicks),[180,150]);
 for(const [index,l]of w.lv.lasers.entries()){
  const g=w.lv.stage.lasers[w.lv.stage.laserAt[l.row*32+l.col]],origin=(g.periodTicks-g.phaseOffsetTicks)%g.periodTicks;
  for(const [offset,active]of [[0,false],[g.safeTicks-1,false],[g.safeTicks,true],[g.periodTicks,false]] as const){w.t=origin+offset;assert.equal(w.laserActiveAt(index),active);}
 }
 w.reset();w.x=12*TILE+7;w.y=6*TILE-PH;w.onGround=true;w.cool=40;w.step(idle);assert(w.stage.active.some(Boolean));
 const reset=w.clone();reset.reset();for(let t=0;t<70;t++)reset.step(idle);assert(!reset.stage.active.some(Boolean));assert(!reset.crumble.some(v=>v>=0));
 for(let t=0;t<42;t++)w.step(idle);assert(w.crumble[8*32+4]>=9999&&w.crumble[8*32+5]>=9999);
 assert.equal(w.lv.rows[8][6],'#');assert.equal(w.lv.rows[8][7],'#');assert.equal(w.lv.rows[8][2],'#');assert.equal(w.lv.rows[8][3],'#');
 w.reset();assert(!w.crumble.some(v=>v>=0));
});

test('70 final gap has a controllable landing from both sides of its warning',()=>{
 for(const gone of [false,true]){
  const w=new World(new Level(LEVELS[69].def)),a:Act[]=[];w.x=267;w.y=8*TILE-PH;w.onGround=true;w.keyMask=w.lv.allKeys;
  if(gone)w.crumble[8*32+4]=w.crumble[8*32+5]=9999;
  jumpToLanding(w,a,140,w=>w.won);assert(w.won&&!w.dead);
 }
});

test('71 far-bank cue changes the return current once and retry clears both goal hops',()=>{
 const w=new World(new Level(LEVELS[70].def));w.x=28*TILE+7;w.y=14*TILE-PH;w.onGround=true;w.step(idle);w.step(idle);
 assert.equal(w.stage.fires[1],1);assert(w.stage.belts.filter(v=>v===-1).length>=3);for(let t=0;t<20;t++)w.step(idle);assert.equal(w.stage.fires[1],1);
 w.runStage=2;w.runT=24;w.reset();assert.equal(w.runStage,0);assert.equal(w.runT,0);assert(!w.stage.fires.some(Boolean));assert(!w.stage.belts.some(Boolean));
});

test('71 an early turn as the second door flees still receives the return cue',()=>{
 const w=new World(new Level(LEVELS[70].def));w.x=26*TILE+7;w.y=12*TILE-PH;w.vy=200;w.runStage=1;w.runT=24;
 w.step(idle);assert.equal(w.runStage,2);w.step({...idle,left:true});assert.equal(w.stage.fires[1],1);assert(w.stage.belts.filter(v=>v===-1).length>=3);
});

test('71 the low return can be run without a tiny jump beneath the stair ceiling',()=>{
 const current=LEVELS[70].def,old=structuredClone(current);old.rows[15]=old.rows[15].slice(0,11)+'.'+old.rows[15].slice(12);
 const attempt=(def:typeof current)=>{
  const w=new World(new Level(def));w.x=14*TILE+7;w.y=15*TILE-PH;w.onGround=true;w.keyMask=w.lv.allKeys;w.runStage=2;w.runT=24;w.stage.fires.fill(1);
  w.lv.stage.bindings.forEach((b,i)=>{if(b.type==='belt')w.stage.belts[i]=-1;});
  for(let t=0;t<180&&!w.dead&&!w.won;t++)w.step({...idle,left:true});return w;
 };
 assert(!attempt(old).won,'reproduce the low-ceiling gap obstruction');assert(attempt(current).won,'continuous lower return requires no precision hop');
});

test('71 first climb retains a broad launch window above the continuous return floor',()=>{
 const measured=measureJump(LEVELS[70].def,{from:{left:1,right:12,row:15},to:{left:12,right:18,row:13},direction:1});
 assert(measured.windowPx>=MIN_TAKEOFF_WINDOW_PX);
});
