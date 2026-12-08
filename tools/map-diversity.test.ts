import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/levels';
import {Level,World,EV} from '../src/sim';
import {decodeInputs} from './trap-difficulty';
import {replaySolution,type Act} from './solver';
const tapes:Record<number,Act[]>=JSON.parse(readFileSync('tools/level-solutions.json','utf8'));
const ids=[23,25,27,29,36,39,64,67,87,90,94,95,99,100];
const neutral={left:false,right:false,jumpDown:false,jumpHeld:false};

test('varied launch, counterflow and return routes retain clean first-attempt solutions',()=>{
 for(const id of ids){const w=replaySolution(LEVELS[id-1].def,tapes[id]);assert(w.won&&!w.dead,`stage ${id}`);assert.equal(w.keyMask,w.lv.allKeys);}
 for(const id of [23,25,27,29,67]){
  const w=new World(new Level(LEVELS[id-1].def));let last=0,turns=0,springs=0;
  for(const i of decodeInputs(tapes[id])){const d=+i.right-+i.left;if(d&&last&&d!==last)turns++;if(d)last=d;w.step(i);springs+=w.ev.filter((e,k)=>k%2===0&&e===EV.SPRING).length;w.ev.length=0;if(w.won||w.dead)break;}
  assert(turns>=1,`${id} requires a deliberate return in the witness`);
  if(id!==27)assert(springs>=2,`${id} uses both outward launch stages`);
 }
 const noJump=tapes[67].map(a=>({...a,mode:'n' as const}));
 assert(!replaySolution(LEVELS[66].def,noJump).won,'67 summit return cannot reuse its old no-jump approach');
 const roof=replaySolution(LEVELS[98].def,tapes[99]);assert(roof.y<7*40,'99 finishes on the roof return, above the old lower exit');
});

test('87 departure beam changes the old route, while a high departure remains available',()=>{
 const old=JSON.parse(readFileSync('tools/fixtures/diversity-ridge-before.json','utf8'));
 const def=LEVELS[86].def,unlit=structuredClone(def);unlit.triggers=unlit.triggers?.map(t=>({...t,actions:t.actions.filter(a=>a.cmd!=='setLaserEnabled')})).filter(t=>t.actions.length);
 assert(!replaySolution(def,old.actions).won,'previous departure encounters the new beam');
 assert(replaySolution(unlit,old.actions).won,'beam-only inverse restores the old route');
 assert(replaySolution(def,tapes[87]).won,'new high departure clears with beam enabled');
});

test('late fixed inputs fail because of the named return clock while the original phase clears',()=>{
 // Reach every checkpoint from spawn. Only add neutral waiting, then replay the
 // same suffix; disabling just the named clock isolates the failure cause.
 for(const [id,prefix,delay,group]of [
  [39,175,55,'return-step'],[64,205,35,'home-stair-clock'],
  [94,75,40,'far-flight'],[95,150,55,'normal-world-return'],
  [100,210,25,'home-finale-clock'],
 ] as const){
  const lv=new Level(LEVELS[id-1].def),tape=decodeInputs(tapes[id]);
  const run=(off:boolean)=>{const w=new World(lv),g=lv.stage.lasers.findIndex(l=>l.id===group);assert(g>=0);
   for(const i of tape.slice(0,prefix))w.step(i);assert(w.onGround&&!w.dead&&!w.won);
   for(const i of [...Array.from({length:delay},()=>neutral),...tape.slice(prefix)]){
    if(off)w.stage.enabled[g]=0;w.step(i);if(w.dead||w.won)break;
   }return w;
  };
  const late=run(false);assert(late.dead,`${id}: late fixed suffix must encounter clock`);
  assert.equal(late.deathCause,'spike');const inverse=run(true);assert(inverse.won&&!inverse.dead,`${id}: named clock causes failure`);
  assert(replaySolution(LEVELS[id-1].def,tapes[id]).won,`${id}: clean phase remains possible`);
 }
});
