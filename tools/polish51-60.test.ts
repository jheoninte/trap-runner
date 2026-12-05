import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/levels';
import {World,Level,EV,PH,TILE,DISAP_PERIOD,DISAP_VISIBLE,type LevelDef} from '../src/sim';
import {saveEncounterEvidence} from './encounter-evidence';
import {applyAct,solveLevel,replaySolution,type Act} from './solver';
import {driveGround,waitBlinkWindow,crossGroundWindow} from './ground-witness';
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};

test('51-60 use their temporary floors and defeat 90 constant-input policies',()=>{
 for(const {w,evidence:e}of saveEncounterEvidence(51,60)){
  assert(e.reversals>=1);assert.equal(e.events[EV.KEY],w.lv.keys.length);
  if(e.id<=55)assert((e.events[EV.CRUMBLE_START]??0)>0,`${e.id}: floor reaction must occur`);
  else assert(e.supportFrames.blinkingFloor>0,`${e.id}: blinking support must actually be used`);
  if(e.id===55)assert.equal(e.events[EV.RUN],1);
  for(const d of [-1,0,1])for(const jump of ['none','held','mash']){
   const run=new World(w.lv);run.emit=false;for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:d<0,right:d>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
   assert(!run.won,`${e.id}: ${d}/${jump} bypass`);
  }
 }
});

test('52 pickup reaction and 55 staggered wave cancel completely on retry',()=>{
 for(const id of [52,55]){
  const w=new World(new Level(LEVELS[id-1].def));w.x=(id===52?15:18)*TILE+7;w.y=(id===52?12:10)*TILE-PH;w.onGround=true;w.step(idle);
  assert(w.stage.active.some(Boolean));const clone=w.clone();clone.reset();for(let t=0;t<65;t++)clone.step(idle);
  assert(!clone.stage.active.some(Boolean));assert(!clone.stage.fires.some(Boolean));assert(!clone.crumble.some(n=>n>=0));
  for(let t=0;t<34;t++)w.step(idle);
  if(id===55){assert(w.crumble[10*32+14]>=9999);assert(w.crumble[10*32+15]>0&&w.crumble[10*32+15]<9999);assert(w.crumble[10*32+16]>0&&w.crumble[10*32+16]<9999);}
  w.reset();assert(!w.crumble.some(n=>n>=0));
 }
});

test('all blink groups have exact visible/off boundaries and permanent waiting banks',()=>{
 for(let id=56;id<=60;id++){
  const w=new World(new Level(LEVELS[id-1].def));
  for(const i of w.lv.disapCells){
   const c=i%32,r=Math.floor(i/32),start=(DISAP_PERIOD-w.lv.disapPhase[i])%DISAP_PERIOD;
   for(const [offset,solid]of [[0,true],[DISAP_VISIBLE-1,true],[DISAP_VISIBLE,false],[DISAP_PERIOD-1,false],[DISAP_PERIOD,true]] as const){w.t=start+offset;assert.equal(w.solid(c,r),solid,`${id} cell ${i} boundary ${offset}`);}
   if(w.lv.rows[r][c-1]==='#'){w.t=start+DISAP_VISIBLE;assert(w.solid(c-1,r),'the approach remains permanent during the off phase');}
  }
 }
});

test('removing blinking support invalidates each existing winning tape',()=>{
 const tapes=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
 for(let id=56;id<=60;id++){const def=structuredClone(LEVELS[id-1].def);def.rows=def.rows.map(r=>r.replace(/D/g,'.'));assert(!replaySolution(def,tapes[id]).won,`${id}: blinking floors must affect the route`);}
});

test('lower catch routes recover missed crossings in 51/54',()=>{
 for(const id of [51,54]){
  const def:LevelDef=structuredClone(LEVELS[id-1].def);def.rows=def.rows.map(r=>r.replace('P','.'));
  const c=id===51?14:id===54?22:12,r=id===51?14:16;def.rows[r]=def.rows[r].slice(0,c)+'P'+def.rows[r].slice(c+1);
  if(id===54)def.rows=def.rows.map(r=>r.replace(/F/g,'.')); // reachable after walking the outward strips
  const route:[number,number][]=id===51?[[18,12],[26,10],[19,12],[3,14]]:id===54?[[25,16],[28,14],[2,16],[4,14],[3,14]]:[[18,16],[27,14],[18,16],[7,14],[2,14]];
  const s=solveLevel({def,route},30000);assert(s.ok,`${id}: lower recovery`);assert(replaySolution(def,s.actions).won);
 }
});

test('56 lower catch portal returns a missed crossing to a solvable upper route',()=>{
 const w=new World(new Level(LEVELS[55].def)),actions:Act[]=[];w.x=12*TILE+7;w.y=17*TILE-PH;w.t=80;w.emit=false;
 driveGround(w,actions,11,w=>w.x<200&&w.y<550);
 driveGround(w,actions,8,w=>w.onGround&&w.y>550&&w.x>284);
 crossGroundWindow(w,actions,13);crossGroundWindow(w,actions,20);driveGround(w,actions,23,w=>w.keyMask===w.lv.allKeys);
 crossGroundWindow(w,actions,14);crossGroundWindow(w,actions,7);
 driveGround(w,actions,2,w=>w.won);assert(w.won&&!w.dead);
});

test('60 missed upper key can be recovered through the lower portal at a later clock phase',()=>{
 const w=new World(new Level(LEVELS[59].def)),actions:Act[]=[];w.x=28*TILE+7;w.y=16*TILE-PH;w.t=120;w.emit=false;
 driveGround(w,actions,29,w=>w.x<400,600,40);
 driveGround(w,actions,10,w=>w.onGround&&w.y>=360&&w.x<480,600,40);
 const i=10*32+12;for(let n=0;(w.t+w.lv.disapPhase[i])%DISAP_PERIOD>15;n++){assert(n<100);const a:Act={l:false,r:false,mode:'n'};actions.push(a);applyAct(w,a,false);}
 driveGround(w,actions,20,w=>w.x>764,600,40);driveGround(w,actions,26,w=>w.keyMask===w.lv.allKeys,600,40);
 driveGround(w,actions,29,w=>w.x<400,600,40);driveGround(w,actions,9,w=>w.y>240,600,40);driveGround(w,actions,3,w=>w.won,600,40);
 assert(w.won&&!w.dead);
});
