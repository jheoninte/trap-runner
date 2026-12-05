import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,UPCOMING_LEVELS} from '../src/levels';
import {World,Level,TILE,PH} from '../src/sim';
import {decodeInputs,analyzeTape} from './trap-difficulty';
import {localLandingMargins} from './local-input-margin';
import {replaySolution,type Act} from './solver';
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const controls=JSON.parse(readFileSync('tools/fixtures/pace-margin-before.json','utf8'));
const all=[...LEVELS,...UPCOMING_LEVELS],meta=(id:number)=>all.find(m=>m.id===id)!;
const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};
test('91/120 witnesses no longer wait an unnecessary full cycle on unchanged maps',()=>{
 for(const id of [91,120]){
  const lv=new Level(meta(id).def),before=analyzeTape(lv,decodeInputs(controls.tapes[id])),after=analyzeTape(lv,decodeInputs(tapes[id]));
  assert(before.longestIdleTicks>=170);assert(after.longestIdleTicks<=45);assert(after.clearTicks<before.clearTicks-300);
  assert.equal(after.events[19],before.events[19],'same spring launches');assert.equal(after.events[20],before.events[20],'same objectives');
 }
});
test('75 stone corners hold a player still while the old moving corners do not',()=>{
 for(const [c,r]of [[12,14],[19,12],[24,10],[16,8],[11,6]]){
  const run=(lv:Level)=>{const w=new World(lv);w.x=c*TILE+7;w.y=r*TILE-PH;w.onGround=true;const x=w.x;
   for(let t=0;t<90&&!w.dead;t++)w.step(neutral);return{w,stationary:Math.abs(w.x-x)<.01&&w.onGround&&!w.dead};};
  assert(!run(new Level(controls.def75)).stationary,`old ${c},${r}`);assert(run(new Level(meta(75).def)).stationary,`new ${c},${r}`);
  assert.equal(meta(75).def.rows[r][c],'#');
 }
 assert(meta(75).def.rows.some(row=>row.includes('<'))&&meta(75).def.rows.some(row=>row.includes('>')),'currents remain part of the room');
 assert(replaySolution(meta(75).def,tapes[75]).won);
});
test('75 deliberate holds and bounded landing feedback reach stable landing checkpoints',()=>{
 const report=localLandingMargins(new Level(meta(75).def),tapes[75]);
 const cases=report.cases.filter(c=>c.status==='measured');assert(cases.length>=6);assert(!report.cases.some(c=>c.status==='needsReview'));
 for(const c of cases){assert(c.profiles!.some(p=>p.holdTicks>=6&&p.zeroLanded));assert(c.startCount!>0);}
});
test('local feedback can recover timing changes rejected by a fixed full tape',()=>{
 const lv=new Level(meta(41).def),full=analyzeTape(lv,decodeInputs(tapes[41])),local=localLandingMargins(lv,tapes[41]);
 assert(full.minimumConditionalStartCount!==null&&full.minimumConditionalStartCount<4);
 assert(local.cases.some(c=>c.status==='measured'&&c.startCount>=8));
 assert.throws(()=>localLandingMargins(lv,tapes[41],{radius:0}),/Invalid/);
 assert.throws(()=>localLandingMargins(lv,tapes[41],{holdTicks:[0]}),/Invalid/);
});
test('local probe keeps prior press history and does not mutate a replay',()=>{
 const tape=structuredClone(tapes[136]),before=JSON.stringify(tape),r=localLandingMargins(new Level(meta(136).def),tape,{radius:8});
 assert.equal(JSON.stringify(tape),before);assert(r.cases.some(c=>c.status==='measured'));
 const inputs=decodeInputs(tape);
 for(const c of r.cases){if(c.status!=='measured'&&c.status!=='needsReview')continue;
  const prior=inputs.slice(0,c.press).map((i,t)=>i.jumpDown?t:-1).filter(t=>t>=0).pop();if(prior===undefined)continue;
  let release=prior+1;while(release<inputs.length&&inputs[release].jumpHeld)release++;
  for(const p of c.profiles)for(const s of p.samples)if(c.press+s.offset<=release)assert.equal(s.status,'invalid');
 }
});

test('80 a reachable death leaves a real step that replaces the last spike jump',()=>{
 const proof=JSON.parse(readFileSync('tools/fixtures/tomb-step80.json','utf8')),lv=new Level(meta(80).def),death=new World(lv);
 for(const i of proof.deathReplay)death.step(i);
 for(let t=0;t<proof.branchTicks;t++)death.step({...proof.branchInput,jumpDown:t===0&&proof.branchInput.jumpDown});
 assert(death.dead);assert.equal(death.tombCell(),proof.cell);assert(!lv.stage.noTomb[proof.cell]);
 const tomb=new Uint8Array(576);tomb[proof.cell]=1;
 const retry=replaySolution(meta(80).def,proof.retryActions,{tomb,revealed:death.revealed});
 assert(retry.won&&!retry.dead);assert(!replaySolution(meta(80).def,proof.retryActions).won,'same omitted-jump inputs fail without the grave');
 assert(replaySolution(meta(80).def,tapes[80]).won,'clean first-attempt solution remains possible');
});
