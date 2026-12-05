import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS, UPCOMING_LEVELS } from '../src/levels';
import { buildStage, buildUpdate, buildEncore, withOverlays } from './generate-campaign';
import { CAMPAIGN_ORDER } from '../src/campaign';
import { replayInput, type ReplayAction } from '../src/stages/replay-input';
import { padViolations, uphillJumps, measureJump, reserveUphillPads, MIN_TAKEOFF_WINDOW_PX } from './traversal-safety';
import type { LevelDef } from '../src/sim';
const old: {id:number;rows:string[];zones:LevelDef['zones'];route:number[][]}[]=JSON.parse(readFileSync('tools/fixtures/blocked-uphill.json','utf8').replace(/^\uFEFF/,''));

test('reported 32/34 uphill traps and obstructed launch arcs fail before, pass after authoring repair',()=>{
  for(const before of old){
    const bad=uphillJumps(before,before.route).find(j=>j.from.left===15&&j.to.left===22)!;
    assert(bad);assert(padViolations(before,before.route).some(v=>v.role==='takeoff'));
    assert.equal(measureJump(before,bad).windowPx,0,`original ${before.id} must reproduce blocked climb`);
    const current=LEVELS[before.id-1];
    assert.equal(padViolations(current.def,current.route).length,0);
    const repaired=uphillJumps(current.def,current.route).find(j=>j.from.row===bad.from.row&&j.to.row===bad.to.row&&j.direction===1&&j.from.left>=14)!;
    assert(repaired);assert(measureJump(current.def,repaired).windowPx>=MIN_TAKEOFF_WINDOW_PX);
  }
});

test('all launch and prepared expansion uphill pads and input windows satisfy the same rule',()=>{
  let checked=0;
  for(const meta of [...LEVELS,...UPCOMING_LEVELS].filter(m=>m.id>20)){
    assert.deepEqual(padViolations(meta.def,meta.route),[],`stage ${meta.id} reserves departure and arrival pads`);
    for(const jump of uphillJumps(meta.def,meta.route)){
      assert(measureJump(meta.def,jump).windowPx>=MIN_TAKEOFF_WINDOW_PX,`stage ${meta.id}: ${JSON.stringify(jump)}`);checked++;
    }
  }
  // Track each route explicitly: authored timing rooms replace some old jumping
  // corridors. A fixed total minimum would punish that intentional variation.
  const inventory=JSON.parse(readFileSync('tools/fixtures/uphill-inventory.json','utf8'));
  assert.deepEqual(Object.fromEntries([...LEVELS,...UPCOMING_LEVELS].filter(m=>m.id>20).map(m=>[m.id,uphillJumps(m.def,m.route).length])),inventory,'review any changed ordinary-jump inventory');
  assert.equal(checked,Object.values(inventory).reduce<number>((n,v)=>n+Number(v),0));
});

test('generator and delayed crumble overlays cannot reintroduce protected-edge traps',()=>{
  for(let i=0;i<80;i++){
    const group=CAMPAIGN_ORDER[Math.floor(i/5)],base=buildStage(group,i%5,21+i);
    const level=group===3||group>=9?withOverlays(base,group===10):base;
    assert.deepEqual(padViolations(level,level.route),[],`generated ${level.id}`);
    const stored=JSON.parse(readFileSync(`src/levels/level${level.id}.json`,'utf8'));
    assert.deepEqual(level,stored,`stage ${level.id} differs from authoring source`);
    if(level.design.signature.primaryMechanic==='laser')assert(level.rows.some(row=>row.includes('L')),'retain the laser lesson away from protected pads');
    if(level.design.signature.primaryMechanic==='crumble')assert(level.rows.some(row=>row.includes('F')),'retain temporary floor between safe pads');
  }
  for(let slot=0;slot<10;slot++){const level=buildUpdate(slot);assert.deepEqual(padViolations(level,level.route),[]);}
  for(let slot=0;slot<40;slot++){const level=buildEncore(slot);assert.deepEqual(padViolations(level,level.route),[]);}
});

test('flat-route hazards are retained and mirrored uphill directions receive matching protection',()=>{
  const right=old[0],cleared=reserveUphillPads(right,right.route);
  const mirror=(rows:string[])=>rows.map(row=>[...row].reverse().join(''));
  const left={rows:mirror(right.rows),zones:[]};
  const reversed=reserveUphillPads(left,right.route.map(([c,r])=>[31-c,r]));
  assert.deepEqual(reversed,mirror(cleared));
  const rows=Array.from({length:18},(_,r)=>r===16?'#'.repeat(32):'.'.repeat(32));
  rows[15]='..P.......^.................E...';
  assert.deepEqual(reserveUphillPads({rows,zones:[]},[[28,15]]),rows,'flat-route hazard must not be blanket-removed');
});

test('replay macros never fabricate a new jump press while the button remains held',()=>{
  const modes:ReplayAction['mode'][]=['n','p','h','t','f'];
  for(const first of modes)for(const second of modes){let held=false;for(const mode of [first,second])for(let frame=0;frame<5;frame++){
    const input=replayInput({l:false,r:true,mode},frame,held);assert.equal(input.jumpDown,input.jumpHeld&&!held,`${first}/${second} frame ${frame}`);held=input.jumpHeld;
  }}
  assert.equal(replayInput({l:false,r:true,mode:'f'},0,true).jumpDown,false);
  assert.equal(replayInput({l:false,r:true,mode:'f'},0,false).jumpDown,true);
});

test('mandatory keys are never placed on auto-launch springs in generated content',()=>{
  for(const meta of [...LEVELS,...UPCOMING_LEVELS].filter(m=>m.id>20)){
    meta.def.rows.forEach((row,r)=>[...row].forEach((tile,c)=>{
      if(tile==='K')assert.notEqual(meta.def.rows[r+1]?.[c],'B',`stage ${meta.id} key must precede the spring`);
    }));
  }
});

test('spring departure pads also reject floor spikes even though they bypass ordinary jump timing',()=>{
  const rows=Array.from({length:18},(_,r)=>r===16?'#'.repeat(32):'.'.repeat(32));
  rows[15]='..P....S....................E...';rows[16]='#######B########################';
  assert.equal(padViolations({rows,zones:[]},[]).length,1);
  assert.equal(reserveUphillPads({rows,zones:[]},[])[15][7],'.');
});
