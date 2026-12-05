import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/levels';
import { Level, World, EV, PW, PH, TILE, type LevelDef } from '../src/sim';
import { applyAct, replaySolution, solveLevel, type Act } from './solver';

const cache:Record<string,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const idle={left:false,right:false,jumpDown:false,jumpHeld:false};
const meta=(id:number)=>LEVELS[id-1];
function record(id:number){
  const w=new World(new Level(meta(id).def));let held=false,lastDirection=0,reversals=0;
  const events:Record<number,number>={},eventTicks:{tick:number;event:number}[]=[];
  for(const a of cache[id]){
    const dir=Number(a.r)-Number(a.l);if(dir&&lastDirection&&dir!==lastDirection)reversals++;if(dir)lastDirection=dir;
    held=applyAct(w,a,held,()=>{for(let i=0;i<w.ev.length;i+=2){const e=w.ev[i];events[e]=(events[e]??0)+1;eventTicks.push({tick:w.t,event:e});}w.ev.length=0;});
    if(w.dead||w.won)break;
  }
  return {w,events,eventTicks,reversals};
}

test('30-40 witnesses use their authored encounters, with no constant-direction bypass',()=>{
  const report=[];
  for(let id=30;id<=40;id++){
    const r=record(id);assert(r.w.won&&!r.w.dead,`stage ${id}`);assert(r.reversals>=1,`stage ${id} must require a change of direction`);
    assert.equal(r.events[EV.KEY],r.w.lv.keys.length,`stage ${id} objectives`);
    for(const direction of [-1,0,1])for(const jump of ['none','held','mash']){
      const w=new World(new Level(meta(id).def));w.emit=false;
      for(let t=0;t<1800&&!w.dead&&!w.won;t++)w.step({left:direction<0,right:direction>0,jumpDown:jump==='held'?t===0:jump==='mash'&&t%24===0,jumpHeld:jump==='held'||jump==='mash'&&t%24<12});
      assert(!w.won,`stage ${id}: constant ${direction}/${jump} bypass`);
    }
    if(id===35){assert((r.events[EV.SPRING]??0)>=2);assert.equal(r.events[EV.RUN],1);}
    if(id>=36)assert((r.events[EV.TELEPORT]??0)>=(id===37||id===38||id===40?2:1),`stage ${id} portal loop`);
    if(id===40)assert.equal(r.events[EV.RUN],1);
    if(id===32)assert.equal(r.events[EV.REVEAL],6);
    if(id===34)assert.equal(r.events[EV.CRUMBLE_START],2);
    report.push({id,frames:r.w.t,reversals:r.reversals,events:r.events,eventTicks:r.eventTicks});
  }
  mkdirSync('artifacts/polish-30-40',{recursive:true});
  writeFileSync('artifacts/polish-30-40/encounters.json',JSON.stringify(report,null,2));
});

test('key reactions execute at their delay; resetting cancels pending work and restores belts/floors',()=>{
  for(const id of [30,32,34,40]){
    const w=new World(new Level(meta(id).def));const key=w.lv.keys[w.lv.keys.length-1];
    w.x=key.col*TILE+(TILE-PW)/2;w.y=key.row*TILE+(TILE-PH);w.onGround=true;
    w.step(idle);assert.equal(w.stage.fires[0],1);assert(w.stage.active.some(Boolean));
    const pending=w.clone();pending.reset();for(let i=0;i<70;i++)pending.step(idle);
    assert(!pending.stage.active.some(Boolean));assert(!pending.stage.fires.some(Boolean));assert(!pending.stage.belts.some(Boolean));
    assert(!pending.crumble.some(t=>t>=0));
    for(let i=0;i<50;i++)w.step(idle);
    if(id===30)assert(w.stage.belts.some(n=>n===-1));
    if(id===32||id===40){
      const hidden=w.lv.stage.bindings.find(b=>b.type==='hiddenBlock')!;
      assert(hidden.cells.every(c=>w.revealed[c]===1));
      w.reset();assert(hidden.cells.every(c=>w.revealed[c]===1),'reveals intentionally persist across retries');
      assert(!new World(w.lv).revealed.some(Boolean),'a fresh level clears reveal memory');
    }
    if(id===34){assert(w.crumble[12*32+23]>=9999);w.reset();assert.equal(w.crumble[12*32+23],-1);}
  }
});

test('first-key gate subsets and final all-key exits cannot be confused',()=>{
  for(const [id,c,r]of [[33,15,14],[39,23,14]]){
    const w=new World(new Level(meta(id).def));const first=w.lv.keys.findIndex(k=>k.col<16);
    w.keyMask=1<<first;assert(!w.solid(c,r));assert.notEqual(w.keyMask,w.lv.allKeys);
    const e=w.lv.exit;w.x=e.x;w.y=e.y;w.vx=0;w.step(idle);assert(!w.won);
    w.keyMask=w.lv.allKeys;w.step(idle);assert(w.won);
  }
});

test('helpful false-floor fall is recoverable even after missing the key balcony',()=>{
  const def:LevelDef=structuredClone(meta(31).def);
  def.rows=def.rows.map(row=>row.replace('P','.'));def.rows[16]=def.rows[16].slice(0,20)+'P'+def.rows[16].slice(21);
  const solved=solveLevel({def,route:[[12,12],[3,14]]},20000);
  assert(solved.ok,'bottom spring must recover a missed key landing');assert(replaySolution(def,solved.actions).won);
});

test('portal detour can recover the basin key even from the second-room floor after a missed detour',()=>{
  const def:LevelDef=structuredClone(meta(39).def);
  def.rows=def.rows.map(row=>row.replace('P','.'));def.rows[14]=def.rows[14].slice(0,20)+'P'+def.rows[14].slice(21);
  const solved=solveLevel({def,route:[[12,14],[8,16],[12,14],[19,14],[28,14],[21,14]]},30000);
  assert(solved.ok);assert(replaySolution(def,solved.actions).won);
});

test('arrival balcony permits a brake but continuing outward really reaches the marked spikes',()=>{
  const make=()=>{const w=new World(new Level(meta(36).def));w.x=25*TILE;w.y=8*TILE-PH;w.vx=300;w.onGround=true;w.cool=40;w.keyMask=w.lv.allKeys;return w;};
  const wrong=make();for(let t=0;t<180&&!wrong.dead;t++)wrong.step({...idle,right:true});assert(wrong.dead);assert.equal(wrong.deathCause,'spike');
  const right=make();for(let t=0;t<90&&!right.won&&!right.dead;t++)right.step({...idle,left:right.x>20*TILE});assert(right.won&&!right.dead);
});

test('removing the primary traversal mechanic invalidates its existing input tape',()=>{
  for(const [id,pattern]of [[31,/N/g],[35,/B/g],[37,/B/g],[38,/[ab12]/g],[39,/[ab]/g],[40,/[ab12]/g]] as const){
    const def=structuredClone(meta(id).def);
    // Strip references along with deleted entities; surviving gates retain their normal all-key default.
    def.bindings=[];def.triggers=[];
    def.rows=def.rows.map(row=>row.replace(pattern,id===31?'#':'.'));
    assert(!replaySolution(def,cache[id]).won,`stage ${id}: primary traversal should affect the tape`);
  }
});
