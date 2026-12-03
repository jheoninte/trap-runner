import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Level, World, TILE, PW, PH, EV, type LevelDef } from '../src/sim';
import type { StageDefinitionV1 } from '../src/stages/contracts';
import { reconcileProgress } from '../src/progression';
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
function fixture(cells:[number,number,string][]=[],overlay:Partial<Omit<StageDefinitionV1,'rows'|'zones'>>={},zones:LevelDef['zones']=[]):LevelDef {
  const rows:string[][]=Array.from({length:18},(_,r)=>Array.from({length:32},(_,c)=>r===0||r===16||r===17||c===0||c===31?'#':'.'));
  rows[15][3]='P';rows[15][29]='E';for(const [c,r,t]of cells)rows[r][c]=t;
  return {rows:rows.map(r=>r.join('')),zones,...overlay};
}
const step=(w:World,n=1)=>{for(let i=0;i<n;i++)w.step(idle);};
const entered={event:'enterZone' as const,region:{c0:2,r0:12,c1:5,r1:15}};

test('spring activates on a one-pixel foot contact, once, without held jump',()=>{
  const w=new World(new Level(fixture([[8,12,'B']])));w.x=8*TILE-PW+1;w.y=12*TILE-PH-1;w.vy=100;
  step(w);assert.equal(w.vy,-1000);assert.equal(w.onGround,false);assert.equal(w.ev.filter((_,i)=>i%2===0).filter(v=>v===EV.SPRING).length,1);
});
test('spring underside is inert in normal gravity, launches down in inverted gravity',()=>{
  for(const inverted of [false,true]){
    const w=new World(new Level(fixture([[8,12,'B']],{},inverted?[{type:'g',c0:1,r0:1,c1:30,r1:17}]:[])));
    w.x=8*TILE+4;w.y=13*TILE+1;w.vy=-100;step(w);
    assert.equal(w.ev.filter((_,i)=>i%2===0).includes(EV.SPRING),inverted);
    if(inverted)assert.equal(w.vy,1000);
  }
});
test('opposing belts cancel at equal support width and do not push airborne actors',()=>{
  const w=new World(new Level(fixture([[8,16,'>'],[9,16,'<']])));w.x=9*TILE-PW/2;w.y=16*TILE-PH;w.onGround=true;step(w);assert.equal(w.vx,0);
  w.x=8*TILE+2;w.y=12*TILE;w.onGround=false;w.vx=0;step(w);assert.equal(w.vx,0);
});
test('gate requirements are independent subsets; reset clears inventory and direction',()=>{
  const d=fixture([[8,15,'K'],[18,15,'K'],[10,15,'G'],[20,15,'G']],{schemaVersion:1,bindings:[
    {id:'a',type:'key',cell:[8,15]},{id:'b',type:'key',cell:[18,15]},
    {id:'ga',type:'gate',cells:[[10,15]],requiredKeys:['a']},{id:'gb',type:'gate',cells:[[20,15]],requiredKeys:['b']},
  ]});
  const w=new World(new Level(d));w.keyMask=1;w.face=-1;assert(!w.solid(10,15));assert(w.solid(20,15));w.reset();assert.equal(w.keyMask,0);assert.equal(w.face,1);assert(w.solid(10,15));
});
test('laser group synchronizes a column at both safe/lethal boundary ticks',()=>{
  const w=new World(new Level(fixture([[20,13,'L'],[20,14,'L'],[20,15,'L']],{schemaVersion:1,lasers:[{id:'column',cells:[[20,13],[20,14],[20,15]],periodTicks:180,safeTicks:110,warningTicks:30,phaseOffsetTicks:0,initiallyEnabled:true}]})));
  for(const t of [79,80,109,110,179,180]){w.t=t;assert.deepEqual(w.lv.lasers.map((_,i)=>w.laserActiveAt(i)),[t>=110&&t<180,t>=110&&t<180,t>=110&&t<180]);}
});
test('scheduler priority wins over reverse declaration order; no zero-delay execution',()=>{
  const w=new World(new Level(fixture([[8,16,'>']],{schemaVersion:1,bindings:[{id:'belt',type:'belt',cells:[[8,16]]}],triggers:[
    {id:'later',condition:entered,priority:10,maxFires:1,cooldownTicks:0,actions:[{cmd:'setBeltDirection',target:'belt',direction:1,delayTicks:1}]},
    {id:'earlier',condition:entered,priority:-10,maxFires:1,cooldownTicks:0,actions:[{cmd:'setBeltDirection',target:'belt',direction:-1,delayTicks:1}]},
  ]})));step(w);assert.equal(w.stage.belts[0],0);step(w);assert.equal(w.stage.belts[0],1);
});
test('signal chaining crosses the next evaluation boundary and preserves depth',()=>{
  const w=new World(new Level(fixture([[20,15,'L']],{schemaVersion:1,signals:['go'],lasers:[{id:'l',cells:[[20,15]],periodTicks:180,safeTicks:110,warningTicks:30,phaseOffsetTicks:0,initiallyEnabled:false}],triggers:[
    {id:'origin',condition:entered,priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'emitSignal',signal:'go',delayTicks:1}]},
    {id:'relay',condition:{event:'signal',signal:'go'},priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'setLaserEnabled',target:'l',enabled:true,delayTicks:1}]},
  ]})));step(w,3);assert.equal(w.stage.enabled[0],0);step(w);assert.equal(w.stage.enabled[0],1);assert.equal(w.laserPhaseAt(0),0);
});
test('laser re-enable restarts safe interval; repeated true does not restart it',()=>{
  const w=new World(new Level(fixture([[20,15,'L']],{schemaVersion:1,lasers:[{id:'l',cells:[[20,15]],periodTicks:180,safeTicks:110,warningTicks:30,phaseOffsetTicks:90,initiallyEnabled:true}],triggers:[
    {id:'sequence',condition:entered,priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'setLaserEnabled',target:'l',enabled:false,delayTicks:1},{cmd:'setLaserEnabled',target:'l',enabled:true,delayTicks:2},{cmd:'setLaserEnabled',target:'l',enabled:true,delayTicks:3}]},
  ]})));step(w,2);assert.equal(w.stage.enabled[0],0);step(w);assert.equal(w.laserPhaseAt(0),0);step(w);assert.equal(w.laserPhaseAt(0),1);
});
test('reset cancels pending actions and signals; clone owns its mutable arrays',()=>{
  const w=new World(new Level(fixture([[8,16,'>']],{schemaVersion:1,bindings:[{id:'belt',type:'belt',cells:[[8,16]]}],triggers:[
    {id:'delay',condition:entered,priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'setBeltDirection',target:'belt',direction:-1,delayTicks:2}]},
  ]})));step(w);const clone=w.clone();assert.equal(w.stage.active[0],1);clone.reset();clone.x=25*TILE;step(clone,4);assert.equal(clone.stage.belts[0],0);assert.equal(w.stage.active[0],1);step(w,2);assert.equal(w.stage.belts[0],-1);
});
test('trigger-owned hidden spikes do not auto-arm; explicit reveal preserves warning',()=>{
  const w=new World(new Level(fixture([[5,15,'S']],{schemaVersion:1,bindings:[{id:'spike',type:'hiddenSpike',cells:[[5,15]],activation:'trigger'}],triggers:[
    {id:'arm',condition:entered,priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'reveal',target:'spike',delayTicks:20}]},
  ]})));step(w,20);assert.equal(w.hspike[0],-1);step(w);assert.equal(w.hspike[0],0);assert(!w.dead);
});
test('tomb policy protects keys, portals, spawn and author-marked approach cells',()=>{
  const w=new World(new Level(fixture([[7,15,'K'],[12,15,'a'],[14,15,'b'],[9,15,'^']],{schemaVersion:1,noTombCells:[[10,15]]})));
  for(const c of [3,7,12,14,10,9]){w.x=c*TILE+(TILE-PW)/2;w.y=16*TILE-PH;w.deathCause='spike';assert.equal(w.tombCell(),c===9?15*32+9:-1);}
});
test('schema rejects unsupported versions, missing IDs, wrong targets, cycles and delay zero',()=>{
  assert.throws(()=>new Level(fixture([], {schemaVersion:2 as 1})),/unsupported/);
  assert.throws(()=>new Level(fixture([], {noTombCells:[]})),/schemaVersion/);
  assert.throws(()=>new Level(fixture([],{schemaVersion:1,triggers:[{id:'bad',condition:entered,priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'startCrumble',target:'missing',delayTicks:1}]}]})),/missing target/);
  assert.throws(()=>new Level(fixture([],{schemaVersion:1,signals:['loop'],triggers:[{id:'cycle',condition:{event:'signal',signal:'loop'},priority:0,maxFires:0,cooldownTicks:0,actions:[{cmd:'emitSignal',signal:'loop',delayTicks:1}]}]})),/cycle/);
  assert.throws(()=>new Level(fixture([],{schemaVersion:1,signals:['s'],triggers:[{id:'zero',condition:entered,priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'emitSignal',signal:'s',delayTicks:0}]}]})),/delay/);
});

test('appended content unlocks after a cleared former finale without resetting records',()=>{
  const data={unlocked:99,bestDeaths:{99:3},bestTime:{99:18.4},muted:false};
  assert.equal(reconcileProgress(data,100),false);assert.equal(data.unlocked,99);
  assert.equal(reconcileProgress(data,110),true);assert.equal(data.unlocked,100);
  assert.deepEqual(data.bestDeaths,{99:3});assert.equal(data.bestTime[99],18.4);
  assert.equal(reconcileProgress(data,110),false);
  const notCleared={unlocked:99,bestDeaths:{},bestTime:{},muted:false};
  assert.equal(reconcileProgress(notCleared,110),false);
});
