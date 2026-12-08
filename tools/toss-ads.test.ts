import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TossAds, type TossAdsDependencies } from '../src/distribution/toss-ads';

function fixture(sync = false) {
  let loadEvent: any, showEvent: any, loadError: any;
  let foreground = true, cleanups = 0, starts = 0, ends = 0, exposures = 0, now = 100_000;
  let last: number | undefined;
  const load = Object.assign((arg: any) => { loadEvent = arg.onEvent; loadError = arg.onError;
    if (sync) arg.onEvent({ type: 'loaded' }); return () => { cleanups++; }; }, { isSupported: () => true });
  const show = Object.assign((arg: any) => { showEvent = arg.onEvent; return () => { cleanups++; }; }, { isSupported: () => true });
  const deps: TossAdsDependencies = { load, show, ids: { interstitial: 'i', trap_preview: 'p', skip_level: 's' },
    foreground: () => foreground, lastExposure: () => last, now: () => now,
    recordExposure: value => { last = value; exposures++; }, loadTimeoutMs: 15, showTimeoutMs: 15 };
  const ads = new TossAds(deps);
  return { ads, deps, load: (type = 'loaded') => loadEvent({ type }), failLoad: () => loadError(new Error()),
    event: (type: string) => showEvent({ type }), start: () => { starts++; }, end: () => { ends++; },
    background: () => { foreground = false; }, advance: () => { now += 90_000; },
    counts: () => ({ cleanups, starts, ends, exposures }) };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('reward requires earned plus dismissal; duplicates and late events cannot grant twice', async () => {
  const f = fixture(true); let settled = false;
  const reward = f.ads.rewarded('trap_preview', f.start, f.end).then(ok => { settled = true; return ok; });
  await tick(); f.event('show'); f.event('impression'); f.event('userEarnedReward');
  await tick(); assert.equal(settled, false); assert.equal(f.ads.active, true);
  f.event('dismissed'); assert.equal(await reward, true); f.event('userEarnedReward'); f.event('dismissed');
  assert.deepEqual(f.counts(), { cleanups: 3, starts: 1, ends: 1, exposures: 1 });
});
test('early close, failed show and request timeout never reward', async () => {
  for (const terminal of ['dismissed', 'failedToShow', 'timeout']) {
    const f = fixture(true); const result = f.ads.rewarded('skip_level', f.start, f.end); await tick();
    if (terminal !== 'timeout') f.event(terminal);
    assert.equal(await result, false); assert.equal(f.ads.active, false); assert.equal(f.counts().ends, 1);
  }
});
test('shown ad remains locked past request timeout until it closes', async () => {
  const f=fixture(true); const result=f.ads.rewarded('trap_preview',f.start,f.end); await tick(); f.event('show');
  await new Promise(r=>setTimeout(r,25)); assert.equal(f.ads.active,true); assert.equal(f.counts().ends,0);
  f.event('dismissed'); assert.equal(await result,false);
});
test('load failure, background during loading and concurrent attempts fail closed', async () => {
  for (const mode of ['error','background','timeout']) {
    const f=fixture(); const result=f.ads.rewarded('trap_preview',f.start,f.end);
    assert.equal(await f.ads.rewarded('skip_level',f.start,f.end),false);
    if(mode==='error') f.failLoad(); if(mode==='background') { f.background(); f.load(); }
    assert.equal(await result,false); assert.equal(f.counts().starts,0); assert.equal(f.ads.active,false);
  }
});
test('forced ads preserve first-six-level and persisted cooldown policy; reward exposure shares cooldown', async () => {
  const f=fixture(true); await f.ads.interstitial(5,f.start,f.end); assert.equal(f.counts().starts,0);
  const reward=f.ads.rewarded('trap_preview',f.start,f.end); await tick(); f.event('impression'); f.event('userEarnedReward'); f.event('dismissed'); await reward;
  await f.ads.interstitial(6,f.start,f.end); assert.equal(f.counts().starts,1);
  f.advance(); const ad=f.ads.interstitial(6,f.start,f.end); await tick(); f.event('show'); f.event('dismissed'); await ad;
  assert.equal(f.counts().starts,2);
});
test('missing ids and unsupported host never request ads', async () => {
  const f=fixture(true); f.deps.ids.interstitial=''; assert.equal(f.ads.available,false);
  assert.equal(await f.ads.rewarded('skip_level',f.start,f.end),false);
  f.deps.ids.interstitial='i'; f.deps.show.isSupported=()=>false;
  assert.equal(await f.ads.rewarded('skip_level',f.start,f.end),false); assert.equal(f.counts().cleanups,0);
});

test('preloads are serialized across groups and one failure cannot block the next group', async () => {
  const calls: any[] = [];
  const f = fixture();
  f.deps.load = Object.assign((args: any) => { calls.push(args); return () => {}; }, { isSupported: () => true });
  f.ads.preloadAll(); await tick();
  assert.deepEqual(calls.map(c => c.options.adGroupId), ['i']);
  calls[0].onError(new Error()); await tick();
  assert.deepEqual(calls.map(c => c.options.adGroupId), ['i', 'p']);
  calls[1].onEvent({ type: 'loaded' }); await tick();
  assert.deepEqual(calls.map(c => c.options.adGroupId), ['i', 'p', 's']);
  calls[2].onEvent({ type: 'loaded' }); await tick();
});

test('reward placements sharing a test group share its cache and reload after consumption', async () => {
  const calls: any[] = []; let event: any;
  const f = fixture();
  f.deps.ids.skip_level = 'p';
  f.deps.load = Object.assign((args: any) => { calls.push(args); queueMicrotask(() => args.onEvent({type:'loaded'}));
    return () => {}; }, { isSupported: () => true });
  f.deps.show = Object.assign((args: any) => { event = args.onEvent; return () => {}; }, { isSupported: () => true });
  f.ads.preloadAll(); await tick();
  assert.deepEqual(calls.map(c => c.options.adGroupId), ['i', 'p']);
  const first = f.ads.rewarded('trap_preview', f.start, f.end); await tick();
  event({type:'userEarnedReward'}); event({type:'dismissed'}); assert.equal(await first,true); await tick();
  assert.deepEqual(calls.map(c => c.options.adGroupId), ['i', 'p', 'p']);
  const second = f.ads.rewarded('skip_level', f.start, f.end); await tick();
  event({type:'dismissed'}); assert.equal(await second,false); await tick();
  assert.equal(calls.length,4);
});

test('skip waiting behind another preload returns control within the foreground budget; late load never shows', async () => {
  const f=fixture(); const calls:any[]=[]; let shows=0;
  f.deps.loadTimeoutMs=500; f.deps.requestTimeoutMs=10;
  f.deps.load=Object.assign((args:any)=>{calls.push(args);return ()=>{};},{isSupported:()=>true});
  f.deps.show=Object.assign(()=>{shows++;return ()=>{};},{isSupported:()=>true});
  f.ads.preloadAll(); await tick();
  const began=performance.now();
  const result=f.ads.rewarded('skip_level',f.start,f.end);
  assert.equal(await result,false); assert.equal(f.ads.active,false);
  assert.ok(performance.now()-began<250,'foreground request must not wait for queued SDK timeouts');
  assert.equal(f.counts().starts,0); assert.equal(shows,0);
  calls[0].onEvent({type:'loaded'});await tick();
  calls[1].onEvent({type:'loaded'});await tick();
  calls[2].onEvent({type:'loaded'});await tick();
  assert.equal(shows,0); assert.equal(f.ads.active,false);
});

test('skip retry uses a late shared reward load and still requires earned plus dismissal', async () => {
  const f=fixture(); let loadEvent:any,showEvent:any;
  f.deps.ids.skip_level='p';f.deps.loadTimeoutMs=200;f.deps.requestTimeoutMs=10;
  f.deps.load=Object.assign((args:any)=>{loadEvent=args.onEvent;return ()=>{};},{isSupported:()=>true});
  f.deps.show=Object.assign((args:any)=>{showEvent=args.onEvent;return ()=>{};},{isSupported:()=>true});
  assert.equal(await f.ads.rewarded('skip_level',f.start,f.end),false);
  loadEvent({type:'loaded'});await tick();
  const retry=f.ads.rewarded('skip_level',f.start,f.end);await tick();
  showEvent({type:'show'});showEvent({type:'userEarnedReward'});
  assert.equal(f.ads.active,true);showEvent({type:'dismissed'});
  assert.equal(await retry,true);assert.equal(f.counts().starts,1);assert.equal(f.counts().ends,1);
  loadEvent({type:'loaded'});await tick();
});

test('throwing SDK cleanup cannot strand loading or dismissal', async () => {
  const f=fixture();let loadEvent:any,showEvent:any;
  f.deps.load=Object.assign((args:any)=>{loadEvent=args.onEvent;return ()=>{throw new Error('host');};},{isSupported:()=>true});
  f.deps.show=Object.assign((args:any)=>{showEvent=args.onEvent;return ()=>{throw new Error('host');};},{isSupported:()=>true});
  const job=f.ads.rewarded('skip_level',f.start,f.end);await tick();
  loadEvent({type:'loaded'});await tick();showEvent({type:'userEarnedReward'});showEvent({type:'dismissed'});
  assert.equal(await job,true);assert.equal(f.ads.active,false);assert.equal(f.counts().ends,1);
  await tick();loadEvent({type:'loaded'});
});
