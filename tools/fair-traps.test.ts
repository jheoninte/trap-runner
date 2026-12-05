import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {LEVELS} from '../src/levels';
import {World,Level,EV,TILE,PH,HS_ARM} from '../src/sim';
import {applyAct,replaySolution,type Act} from './solver';
import {encounterEvidence} from './encounter-evidence';
const ids=[46,47,48,49,50,56,97,98];
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));

test('old successful 46/47 inputs fail on their new reactions and pass the inactive inverse',()=>{
 const controls=JSON.parse(readFileSync('tools/fixtures/fair-trap-controls.json','utf8')).tapes;
 for(const [id,trigger]of [[46,'return-is-not-the-outbound'],[47,'middle-key-moves-danger-down']] as const){
  const current=LEVELS[id-1].def,failed=replaySolution(current,controls[id]);assert(failed.dead&&!failed.won);
  const inverse=structuredClone(current);inverse.triggers=inverse.triggers!.filter(t=>t.id!==trigger);
  assert(replaySolution(inverse,controls[id]).won,`${id}: changed reaction, not coincidental input failure`);
 }
});

test('all eight maps use their new decision events and reject the same nine simple policies',()=>{
 const evidence=[];
 for(const id of ids){
  const {w,evidence:e}=encounterEvidence(id);assert(w.won&&!w.dead);assert.equal(e.events[EV.KEY],w.lv.keys.length);assert(w.t<1000);
  if([46,47,48,49,50,98].includes(id))assert((e.events[EV.CRUMBLE_GONE]??0)>=2,`${id}: seam changes before clear`);
  if([46,47,50,97].includes(id))assert((e.events[EV.POP]??0)>0,`${id}: visible spike warning`);
  if(id===97)assert((e.events[EV.JUMP]??0)>0,'ceiling return uses a deliberate jump');
  for(const direction of [-1,0,1])for(const period of [0,24,48]){
   const run=new World(w.lv);run.emit=false;
   for(let t=0;t<1800&&!run.dead&&!run.won;t++)run.step({left:direction<0,right:direction>0,jumpDown:period>0&&t%period===0,jumpHeld:period>0&&t%period<12});
   assert(!run.won,`${id}: simple ${direction}/${period}`);
  }
  const memory=w.revealed.slice();w.reset();assert(!w.dead&&!w.won&&w.keyMask===0);assert(!w.stage.active.some(Boolean));assert(!w.stage.fires.some(Boolean));
  assert(w.hspike.every(v=>v<0));assert(w.crumble.every(v=>v<0));assert.deepEqual(w.revealed,memory);evidence.push(e);
 }
 mkdirSync('artifacts/fair-traps',{recursive:true});writeFileSync('artifacts/fair-traps/encounters.json',JSON.stringify(evidence,null,2));
});

test('46 reactions have distinct warning and collapse delays and cancel on retry',()=>{
 const w=new World(new Level(LEVELS[45].def));w.x=27*TILE+7;w.y=15*TILE-PH;w.onGround=true;w.step(idle);
 const start=w.t,reset=w.clone();reset.reset();let warning=-1,collapse=-1;
 for(let t=0;t<65;t++){w.step(idle);reset.step(idle);if(warning<0&&w.hspike[0]>=0)warning=w.t-start;if(collapse<0&&w.crumble[15*32+20]>=0)collapse=w.t-start;}
 assert(warning>=18&&collapse>=36);assert(w.crumble[15*32+20]>=9999);assert(!w.dead);
 assert(reset.hspike.every(v=>v<0)&&reset.crumble.every(v=>v<0));assert(!reset.stage.active.some(Boolean));
 const boundary=new World(w.lv);boundary.x=9*TILE+7;boundary.y=15*TILE-PH;boundary.onGround=true;boundary.hspike[0]=0;
 for(let t=0;t<HS_ARM-1;t++){boundary.step(idle);assert(!boundary.dead,'popped teeth warn before damage');}
 boundary.step(idle);assert(boundary.dead&&boundary.deathCause==='spike');
});

test('47 keys clear their own terrace while the new lower clock is armed',()=>{
 const w=new World(new Level(LEVELS[46].def)),group=(id:string)=>w.lv.stage.lasers.findIndex(l=>l.id===id);
 w.x=8*TILE+7;w.y=6*TILE-PH;w.onGround=true;w.step(idle);w.step(idle);assert.equal(w.stage.enabled[group('upper')],0);
 w.x=20*TILE+7;w.y=10*TILE-PH;w.vx=w.vy=0;w.onGround=true;w.step(idle);
 for(let t=0;t<65;t++)w.step(idle);
 assert.equal(w.stage.enabled[group('lower')],0);assert.equal(w.stage.enabled[group('basin-return')],1);
 assert(w.crumble[10*32+16]>=9999);w.reset();assert.equal(w.stage.enabled[group('basin-return')],0);assert.equal(w.stage.enabled[group('upper')],1);
});

test('new basin/island clocks and the ceiling jump change actual survival',()=>{
 for(const [id,target]of [[47,'basin-return'],[56,'second-span-clock']] as const){
  const run=(active:boolean)=>{
   const w=new World(new Level(LEVELS[id-1].def)),normal=w.laserActiveAt.bind(w);let held=false;
   w.laserActiveAt=index=>{const l=w.lv.lasers[index],g=w.lv.stage.laserAt[l.row*32+l.col];return w.lv.stage.lasers[g]?.id===target?active&&w.laserEnabledAt(index):normal(index);};
   for(const a of tapes[id]){held=applyAct(w,a,held);if(w.dead||w.won)break;}return w;
  };
  assert(run(true).dead,`${id}: this new clock constrains the route`);assert(run(false).won,`${id}: inactive inverse`);
 }
 const roof=new World(new Level(LEVELS[96].def));
 for(const a of tapes[97]){applyAct(roof,{...a,mode:'n'},false);if(roof.dead||roof.won)break;}
 assert(roof.dead&&roof.deathCause==='spike'&&roof.x>22*TILE&&roof.x<24*TILE,'walking the learned ceiling return reaches the armed teeth');
});

test('surviving observation islands remain stable in floor-off and beam-active phases',()=>{
 const w=new World(new Level(LEVELS[55].def));w.x=13*TILE+7;w.y=15*TILE-PH;w.onGround=true;const x=w.x;
 for(let t=0;t<384;t++){w.step(idle);assert(!w.dead&&Math.abs(w.x-x)<.01&&w.onGround);assert(w.solid(13,15)&&w.solid(14,15));}
 const roof=new World(new Level(LEVELS[96].def));roof.x=25*TILE+7;roof.y=4*TILE;roof.onGround=true;roof.gdir=-1;roof.hspike.fill(HS_ARM);roof.t=30;
 for(let t=0;t<30;t++){roof.step(idle);assert(!roof.dead&&roof.onGround&&roof.gdir===-1);}
});

test('50 protects the immediate portal approach without disabling graves on ordinary adjacent floor',()=>{
 const w=new World(new Level(LEVELS[49].def));w.y=15*TILE-PH;w.deathCause='spike';
 w.x=21*TILE+7;assert.equal(w.tombCell(),-1,'leave arrival and return approach readable');
 w.x=22*TILE+7;assert.equal(w.tombCell(),14*32+22,'ordinary floor remains available');
});

test('new return gaps retain at least 30px of actual jump input range, including low-ceiling home return',()=>{
 const results=[];
 for(const [id,right,targetLeft,targetRight]of [[46,22,15,20],[48,19,14,17],[49,13,8,11],[50,7,1,5],[98,22,18,20]]){
  let best=0,bestHold=0;
  for(const hold of [6,9,12,18]){let streak=0;
  for(let x=right*TILE;x<=right*TILE+50;x+=5){
   const w=new World(new Level(LEVELS[id-1].def));w.emit=false;w.x=x;w.y=15*TILE-PH;w.vx=-300;w.onGround=true;w.keyMask=w.lv.allKeys;
   w.crumble.fill(9999);w.laserActiveAt=()=>false;let landed=false;
   for(let t=0;t<90&&!w.dead&&!w.won;t++){
    w.step({left:true,right:false,jumpDown:t===0,jumpHeld:t<hold});
    if(w.onGround&&w.x+13>=targetLeft*TILE&&w.x+13<targetRight*TILE||id===98&&w.x<15*TILE){landed=true;break;}
   }
   if(w.won)landed=true;streak=landed?streak+1:0;if(streak>best){best=streak;bestHold=hold;}
  }}
  const windowPx=(best-1)*5;assert(windowPx>=30,`${id}: ${windowPx}px`);results.push({id,windowPx,heldTicks:bestHold});
 }
 writeFileSync('artifacts/fair-traps/return-jump-windows.json',JSON.stringify(results,null,2));
});
