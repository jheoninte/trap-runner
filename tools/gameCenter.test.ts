import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS, ACHIEVEMENT_PREFIX, achievementProgress, recordClear, type ClearFacts } from '../src/gameCenter/achievements';
import { GameCenterService, type GameCenterPort } from '../src/gameCenter/service';

const facts: ClearFacts = { stageId: 10, previewContent: false, deaths: 0, previewUsed: false, spring: false, key: false, gravity: false, portal: false, laserStage: false };
test('catalogue is stable, non-repeating, bilingual and within Game Center limits', () => {
  assert.equal(ACHIEVEMENTS.length, 12); assert.equal(new Set(ACHIEVEMENTS.map(a => a.key)).size, 12);
  assert(ACHIEVEMENTS.reduce((n,a) => n+a.points,0) <= 1000);
  for (const a of ACHIEVEMENTS) {
    assert(a.points > 0 && a.points <= 100); assert((ACHIEVEMENT_PREFIX + a.key).length <= 100);
    for (const locale of ['en', 'ko'] as const) { assert([...a[locale].name].length <= 30); for(const text of [a[locale].before,a[locale].after]) assert([...text].length <= 120); }
  }
});
test('legacy backfill counts actual unique clears, not unlocks/skips or preview stages', () => {
  const deaths = Object.fromEntries(Array.from({length:100},(_,i) => [i,0]));
  const progress = achievementProgress(deaths,{});
  for(const key of ['first_clear','clear_20','clear_50','clear_100']) assert.equal(progress.find(a=>a.id.endsWith('.'+key))!.percent,100);
  assert.equal(achievementProgress({0:0,100:0,101:0,'01':0,2:-1} as Record<number,number>,{}).find(a=>a.id.endsWith('.clear_20'))!.percent,5);
  assert.equal(progress.find(a=>a.id.endsWith('.clean_10'))!.percent,0);
  assert.equal(progress.find(a=>a.id.endsWith('.spring_clear'))!.percent,0);
});
test('discovery requires a successful real launch clear; clean challenges exclude preview and deaths', () => {
  const memory = {earned:[] as string[]};
  recordClear(memory,{...facts,previewContent:true,spring:true}); assert.equal(memory.earned.length,0);
  recordClear(memory,{...facts,stageId:101,spring:true}); assert.equal(memory.earned.length,0);
  recordClear(memory,{...facts,previewUsed:true,spring:true}); assert(memory.earned.includes('spring_clear')); assert(!memory.earned.includes('clean_10'));
  recordClear(memory,{...facts,deaths:1}); assert(!memory.earned.includes('clean_10'));
  recordClear(memory,facts); assert(memory.earned.includes('clean_10'));
  recordClear(memory,facts); assert.equal(memory.earned.filter(k=>k==='clean_10').length,1);
});
test('web and failed/cancelled login never prevent play or call native reports', async () => {
  let calls=0;
  const port: GameCenterPort = {authenticate:async()=>{calls++;return{authenticated:false};},report:async()=>{throw Error('must not report');},showAchievements:async()=>{throw Error('must not show');}};
  const web=new GameCenterService(false,port,()=>[]);await web.sync();assert.equal(await web.open(),false);assert.equal(calls,0);
  const ios=new GameCenterService(true,port,()=>[]);await ios.sync();assert.equal(await ios.open(),false);
});
test('offline reports remain eligible and retry from local facts, with fresh progress after authentication', async () => {
  let tries=0,percent=5;const sent:number[]=[];
  const port:GameCenterPort={authenticate:async()=>({authenticated:true}),report:async({achievements})=>{sent.push(achievements[0].percent);if(++tries===1)throw Error('offline');},showAchievements:async()=>{}};
  const ios=new GameCenterService(true,port,()=>[{id:'a',percent}]);
  await ios.sync();percent=100;await ios.sync();assert.deepEqual(sent,[5,100]);
  assert.equal(await ios.open(),true);
});
test('duplicate dashboard taps produce one presentation and recover after dismissal', async () => {
  let presented=0,finish!:()=>void;
  const port:GameCenterPort={authenticate:async()=>({authenticated:true}),report:async()=>{},showAchievements:async()=>{presented++;await new Promise<void>(r=>finish=r);}};
  const ios=new GameCenterService(true,port,()=>[]),first=ios.open();
  await new Promise(r=>setTimeout(r,0));assert.equal(await ios.open(),false);assert.equal(presented,1);finish();assert.equal(await first,true);
});
test('a clear arriving during an in-flight report is drained without losing the new fact', async () => {
  let percent=5,release!:()=>void;const reports:number[]=[];
  const port:GameCenterPort={authenticate:async()=>({authenticated:true}),report:async({achievements})=>{reports.push(achievements[0].percent);if(reports.length===1)await new Promise<void>(r=>release=r);},showAchievements:async()=>{}};
  const ios=new GameCenterService(true,port,()=>[{id:'a',percent}]);
  const first=ios.sync();await new Promise(r=>setTimeout(r,0));percent=100;const second=ios.sync();release();await Promise.all([first,second]);assert.deepEqual(reports,[5,100]);
});
