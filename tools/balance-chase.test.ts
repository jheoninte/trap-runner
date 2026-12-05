import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS} from '../src/levels';
import {World,Level,PH,TILE,EV} from '../src/sim';
import {replaySolution,solveLevel,applyAct,type Act} from './solver';
import {replayInput} from '../src/stages/replay-input';
import {encounterEvidence} from './encounter-evidence';
import {measureJump,MIN_TAKEOFF_WINDOW_PX} from './traversal-safety';
const all=[...LEVELS,...UPCOMING_LEVELS],meta=(id:number)=>all.find(m=>m.id===id)!;
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));

test('published chase routes and the optional search profile support deliberate jump presses',()=>{
 const searched=solveLevel(meta(72),1200,undefined,{minJumpTicks:6});assert(searched.ok);
 for(const tape of [searched.actions,...[72,113,141].map(id=>tapes[id])]){
  let held=false,age=0;
  for(const action of tape)for(let f=0;f<5;f++){
   const input=replayInput(action,f,held);
   if(held&&!input.jumpHeld)assert(age>=6,`short press ${age} ticks`);
   age=input.jumpHeld?(held?age+1:1):0;held=input.jumpHeld;
  }
 }
});

test('chase beams affect the winning routes rather than merely decorating them',()=>{
 for(const id of [72,113,141]){
  const {w,evidence}=encounterEvidence(id);assert(w.won);assert.equal(evidence.events[EV.KEY],w.lv.keys.length);assert(w.t<900);
  const blocked=structuredClone(meta(id).def);blocked.lasers=blocked.lasers!.map(l=>({...l,initiallyEnabled:true,safeTicks:1,warningTicks:1}));
  // Far-key activation can change a group; retain activation and make every safe window negligible.
  const denied=replaySolution(blocked,tapes[id]);assert(denied.dead&&!denied.won,`${id}: crossing must depend on the beam`);
  const open=structuredClone(meta(id).def);open.lasers=open.lasers!.map(l=>({...l,initiallyEnabled:false}));
  open.triggers=open.triggers?.map(t=>({...t,actions:t.actions.filter(a=>a.cmd!=='setLaserEnabled')}));
  assert(replaySolution(open,tapes[id]).won,`${id}: removing the beam preserves other rules`);
  assert.equal(evidence.events[EV.RUN],id===113?3:2);
 }
});

test('113 far key changes only the return and roof key restores the final current',()=>{
 const w=new World(new Level(meta(113).def));assert(!w.laserEnabledAt(0));
 w.x=29*TILE+7;w.y=14*TILE-PH-.01;w.onGround=true;w.step(idle);
 assert(w.keyMask);assert(w.stage.active.some(Boolean));
 const reset=w.clone();reset.reset();
 for(let t=0;t<60;t++){w.step(idle);reset.step(idle);}
 assert(w.laserEnabledAt(0));assert(w.crumble[11*32+22]>=9999&&w.crumble[11*32+23]>=9999);
 assert(!reset.laserEnabledAt(0));assert(reset.crumble[11*32+22]<0);assert(!reset.stage.active.some(Boolean));
 // Every beam has a permanent, untrapped observation approach on the lower return.
 assert.equal(w.lv.rows[15][20],'#');assert.equal(w.lv.rows[15][21],'#');
 const {w:finished,evidence}=encounterEvidence(113);
 assert.equal(evidence.events[EV.CRUMBLE_GONE],2);assert.equal(finished.lv.keys.length,3);
 const home=finished.lv.stage.bindings.findIndex(b=>b.type==='belt'&&b.cells.includes(15*32+18));
 assert.equal(finished.stage.belts[home],1);
});

test('113 upper return is a real alternative when the lower beam stays active',()=>{
 const fixture=JSON.parse(readFileSync('tools/fixtures/chase-upper113.json','utf8'));
 const alwaysActive=(actions:Act[])=>{const w=new World(new Level(meta(113).def));w.laserActiveAt=()=>true;let held=false;for(const a of actions){held=applyAct(w,a,held);if(w.dead||w.won)break;}return w;};
 assert(!alwaysActive(tapes[113]).won,'lower-route control');
 assert(alwaysActive(fixture.actions).won,'upper route clears despite continuously active lower beam');
 assert(replaySolution(meta(113).def,fixture.actions).won,'upper route clears ordinary map');
 assert(measureJump(meta(113).def,{from:{left:26,right:31,row:14},to:{left:24,right:26,row:11},direction:-1}).windowPx>=MIN_TAKEOFF_WINDOW_PX);
});

test('72 return current reacts to the far objective and its lower stop remains accessible',()=>{
 const w=new World(new Level(meta(72).def));w.x=29*TILE+7;w.y=15*TILE-PH-.01;w.onGround=true;w.step(idle);w.step(idle);
 const flow=w.lv.stage.bindings.findIndex(b=>b.type==='belt');assert.equal(w.stage.belts[flow],-1);
 assert.equal(w.lv.runDest[1].x,12*TILE);assert.equal(w.lv.runDest[1].y,15*TILE);
 w.reset();assert(!w.stage.belts.some(Boolean));assert(!w.stage.active.some(Boolean));
});

test('72 and 113 observation banks do not drift the player into an active beam',()=>{
 for(const [id,row,tick]of [[72,16,110],[113,15,100]]){
  const w=new World(new Level(meta(id).def));w.x=20*TILE+7;w.y=row*TILE-PH;w.onGround=true;w.t=tick;
  w.stage.enabled.fill(1);assert(w.laserActiveAt(0));const x=w.x;
  for(let t=0;t<30;t++)w.step(idle);
  assert(!w.dead);assert(Math.abs(w.x-x)<.01);assert(w.onGround);
 }
});

test('141 first destination goes west and the last descent goes east',()=>{
 const w=new World(new Level(meta(141).def));assert.equal(w.lv.runDest[0].x,4*TILE);assert.equal(w.lv.runDest[1].x,28*TILE);
 for(const c of [8,9])assert(!/[\^SL]/.test(w.lv.rows[12][c]),'west ascent takeoff remains clear');
});
