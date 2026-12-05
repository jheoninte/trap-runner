import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Level,World,type Input} from '../src/sim';
import {LEVELS} from '../src/levels';
import {decodeInputs,replayInputs,activeHazardDistance,jumpWindows,analyzeTape,auditTombs,reachableTombs} from './trap-difficulty';
const tapes=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const inputs=(id:number)=>decodeInputs(tapes[id]);
test('macro decoding retains release edges rather than inventing repeated presses',()=>{
 const t=decodeInputs([{l:false,r:true,mode:'f'},{l:false,r:true,mode:'f'},{l:false,r:true,mode:'n'},{l:false,r:true,mode:'t'}]);
 assert.deepEqual(t.flatMap((i,t)=>i.jumpDown?[t]:[]),[0,15]);assert.equal(t.filter(i=>i.jumpHeld).length,12);
});
test('a dead or incomplete witness is not reported as solvable',()=>{
 const lv=new Level(LEVELS[45].def);assert.throws(()=>analyzeTape(lv,[{left:false,right:false,jumpDown:false,jumpHeld:false}]),/Witness does not win/);
});
test('laser distance respects group enable state instead of the legacy phase',()=>{
 const w=new World(new Level(LEVELS[83].def));w.x=22*40+7;w.y=15*40-34;w.t=40;
 assert.equal(activeHazardDistance(w),Infinity);w.stage.enabled.fill(1);assert(w.laserActiveAt(0));assert.equal(activeHazardDistance(w),0);
});
test('conditional windows use connected zero-offset success and mark radius censoring',()=>{
 const lv=new Level(LEVELS[45].def),windows=jumpWindows(lv,inputs(46),20);
 assert(windows.length>0);for(const w of windows){assert.equal(w.samples.find(s=>s.offset===0)!.status,'win');assert.equal(w.startCount,w.early+w.late+1);}
 assert(windows.some(w=>w.censoredLate||w.censoredEarly));
 const noJump=analyzeTape(new Level(LEVELS[55].def),inputs(56));assert.equal(noJump.jumpCount,0);assert.equal(noJump.minimumConditionalStartCount,null);
});
test('tomb samples come from actual legal deaths; solver exhaustion or losing tapes are unresolved',()=>{
 const lv=new Level(LEVELS[45].def),tape=inputs(46),contexts=reachableTombs(lv,tape);assert(contexts.length>0);
 for(const c of contexts){const w=replayInputs(lv,tape.slice(0,c.prefixTicks));for(let t=0;t<c.branchTicks;t++)w.step({...c.input,jumpDown:t===0&&c.input.jumpDown});assert(w.dead);assert.equal(w.tombCell(),c.cell);assert.equal(lv.stage.noTomb[c.cell],0);}
 const noWin:Input[]=[{left:false,right:false,jumpDown:false,jumpHeld:false}];
 const reports=auditTombs(lv,noWin,()=>({status:'searchExhausted',expanded:1}));
 // Independently check the nonempty real-death branches with a deliberately losing callback.
 const actual=auditTombs(lv,tape,()=>({status:'solved',inputs:noWin}),Object.fromEntries(contexts.map(c=>[c.cell,noWin])));
 assert(actual.every(c=>c.status==='invalidWitness'));assert(actual.every(c=>c.clearTicks===null));assert(Array.isArray(reports));
});
