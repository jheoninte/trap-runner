import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS,UPDATE_PACK} from '../src/levels';
import {World,Level,EV,TILE,PH} from '../src/sim';
import {saveEncounterEvidence} from './encounter-evidence';
import {driveGround,jumpToLanding,waitBlinkWindow} from './ground-witness';
import {replaySolution,type Act} from './solver';
const all=[...LEVELS,...UPCOMING_LEVELS],meta=(id:number)=>all.find(m=>m.id===id)!;
const world=(id:number)=>new World(new Level(meta(id).def));
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));

test('92-110 all objectives and decision events; 171 simple-input policies cannot bypass them',()=>{
 for(const {w,evidence:e}of saveEncounterEvidence(92,110)){
  assert.equal(e.events[EV.KEY],w.lv.keys.length,`all keys on ${e.id}`);
  if([93,97,100].includes(e.id))assert(e.events[EV.SPRING]>=2,`flights on ${e.id}`);
  if([94,98,99,100].includes(e.id))assert.equal(e.events[EV.TELEPORT],2,`room transfers on ${e.id}`);
  if([96,100,103,108].includes(e.id))assert.equal(e.events[EV.RUN],1,`goal moves on ${e.id}`);
  if([95,97].includes(e.id))assert(e.events[EV.FLIP]>=1);
  if([102,108,110].includes(e.id))assert(e.events[EV.REVEAL]>0);
  if(e.id===110)assert(e.events[EV.REVERSE]>0);
  for(const d of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=world(e.id);run.emit=false;
   for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:d<0,right:d>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
   assert(!run.won,`${e.id}: ${d}/${jump} bypass`);
  }
 }
 assert.equal(LEVELS.length,100);assert.equal(UPCOMING_LEVELS.filter(l=>l.id<=110).length,10);assert.equal(UPDATE_PACK.status,'preview');assert.equal(UPDATE_PACK.version,3);
});

test('new ceiling and reversed-return rules affect the published input paths',()=>{
 for(const id of [95,97,110]){
  const def=structuredClone(meta(id).def);def.zones=[];
  assert(!replaySolution(def,tapes[id]).won,`zone ablation ${id}`);
 }
 for(const id of [93,94,97,102,109,110]){
  const def=structuredClone(meta(id).def);
  def.lasers=def.lasers!.map(l=>({...l,safeTicks:1,warningTicks:1}));
  assert(!replaySolution(def,tapes[id]).won,`beam constrains this path on ${id}`);
 }
});

test('100 final return can land on its permanent bank and jump the reacted middle',()=>{
 for(const gone of [false,true]){
  const w=world(100),a:Act[]=[];w.x=427;w.y=6*TILE-PH;w.onGround=true;w.keyMask=w.lv.allKeys;w.runStage=1;w.runT=24;
  if(gone)for(const c of [4,5])w.crumble[6*32+c]=9999;
  jumpToLanding(w,a,267,w=>w.onGround&&w.x<300);jumpToLanding(w,a,140,w=>w.won);assert(w.won&&!w.dead);
 }
});

test('102 collapsed pickup retains a usable three-cell lower recovery opening',()=>{
 const w=world(102),a:Act[]=[];w.x=11*TILE+7;w.y=17*TILE-PH;w.onGround=true;
 for(const c of [10,11,12])w.crumble[15*32+c]=9999;
 jumpToLanding(w,a,575,w=>w.onGround&&w.y<600);assert(!w.dead);assert(w.y<15*TILE);
});

test('108 lower catch spring reaches the surviving near-island corner after its middle is gone',()=>{
 for(const col of [8,15,25]){
  const w=world(108),a:Act[]=[];w.x=col*TILE+7;w.y=17*TILE-PH;w.onGround=true;
  for(const c of [10,11])w.crumble[14*32+c]=9999;
  driveGround(w,a,15,w=>w.vy< -700,300,0);driveGround(w,a,12.5,w=>w.onGround&&w.y<560,300,0);
  assert(!w.dead);assert(w.x>=12*TILE&&w.x<14*TILE);
 }
});

test('109 the entry key wakes its distant beam once; retry cancels the action and restores phase',()=>{
 const w=world(109);assert(!w.laserEnabledAt(0));w.x=5*TILE+7;w.y=15*TILE-PH;w.onGround=true;w.step(idle);
 assert(w.stage.active.some(Boolean));const reset=w.clone();reset.reset();w.step(idle);assert(w.laserEnabledAt(0));
 for(let t=0;t<220;t++)reset.step(idle);
 assert(!reset.laserEnabledAt(0));assert(!reset.stage.active.some(Boolean));assert.equal(reset.keyMask,0);
});

test('109 the permanent middle refuge permits a joint floor/beam window after rushing would die',()=>{
 const setup=()=>{const w=world(109);w.x=18*TILE+7;w.y=15*TILE-PH;w.onGround=true;w.keyMask=w.lv.allKeys;w.stage.enabled.fill(1);w.t=20;return w;};
 const rushed=setup();for(let t=0;t<150&&!rushed.dead&&!rushed.won;t++)rushed.step({...idle,right:true});
 assert(rushed.dead);assert.equal(rushed.deathCause,'void','the second span vanishes before the rushed crossing finishes');
 const read=setup(),a:Act[]=[];waitBlinkWindow(read,a,15*32+21);driveGround(read,a,28,w=>w.won,300,0);
 assert(read.won&&!read.dead);
});

test('110 a missed reacting pickup can return from its catch spring before the upper portal route',()=>{
 const w=world(110),a:Act[]=[];w.x=11*TILE+7;w.y=17*TILE-PH;w.onGround=true;
 for(const c of [10,11,12])w.crumble[15*32+c]=9999;
 driveGround(w,a,14,w=>w.onGround&&w.y<600,300,0);assert(!w.dead);assert(w.x>13*TILE);
});

test('key reactions reset queues, currents, doors and temporary floors across this batch',()=>{
 for(const id of [92,96,99,100,102,103,107,108,110]){
  const w=replaySolution(meta(id).def,tapes[id]);assert(w.won);const revealed=w.revealed.slice();w.reset();
  assert.equal(w.keyMask,0);assert.equal(w.runStage,0);assert(!w.stage.active.some(Boolean));assert(!w.stage.fires.some(Boolean));
  assert(!w.stage.belts.some(Boolean));assert(!w.crumble.some(v=>v>=0));assert.deepEqual(w.revealed,revealed);
 }
});
