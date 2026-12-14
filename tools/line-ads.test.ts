import test from 'node:test';
import assert from 'node:assert/strict';
import { LineAds, type LineAdKind } from '../src/distribution/line-ads';
function fixture() {
  const slots: { id: string; events: EventTarget; removed: boolean }[] = [];
  const requests: string[] = [];
  let now = 1000000, last: number | undefined;
  let consent = true, foreground = true, failLoad = false, starts = 0, ends = 0;
  const ads = new LineAds({ ids: { interstitial: 'int', trap_preview: 'peek', skip_level: 'skip' },
    foreground: () => foreground, consent: () => consent,
    load: async () => { if (failLoad) throw Error('offline'); },
    createSlot: id => { const slot = { id, events: new EventTarget(), removed: false }; slots.push(slot);
      return { ...slot, remove: () => { slot.removed = true; } }; },
    request: ds => { requests.push(ds); }, now: () => now,
    lastExposure: () => last, recordExposure: value => { last = value; } });
  return { ads, slots, requests, start: () => { starts++; }, end: () => { ends++; },
    counts: () => [starts, ends], tick: () => { now += 90000; },
    cancel: () => { consent = false; }, offline: () => { foreground = false; },
    fail: () => { failLoad = true; },
    emit: (name: string, index = slots.length - 1) => slots[index].events.dispatchEvent(new Event(name)) };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
test('all rewarded placements require grant AND dismissal; duplicate/stale callbacks cannot reward next request', async () => {
  const f = fixture();
  for (const kind of ['trap_preview', 'skip_level'] as const) {
    const p = f.ads.rewarded(kind, f.start, f.end); await flush();
    assert.equal(f.ads.active, true);
    f.emit('rewardAdGranted'); f.emit('rewardAdGranted');
    assert.equal(f.ads.active, true); assert.equal(f.counts()[1], f.slots.length - 1);
    f.emit('adClosed'); assert.equal(await p, true); assert.equal(f.ads.active, false);
  }
  const p = f.ads.rewarded('skip_level', f.start, f.end); await flush();
  f.emit('rewardAdGranted', 0); f.emit('adClosed'); assert.equal(await p, false);
  assert.deepEqual(f.requests, ['peek', 'skip', 'skip']);
  assert.ok(f.slots.every(slot => slot.removed));
});
test('noFill/noAd double failure resolves once and grants nothing even after reward signal', async () => {
  const f = fixture(); const p = f.ads.rewarded('skip_level', f.start, f.end); await flush();
  f.emit('rewardAdGranted'); f.emit('noAd'); f.emit('noFill'); f.emit('adClosed');
  assert.equal(await p, false); assert.deepEqual(f.counts(), [1, 1]);
});
test('consent cancellation, offline and script failure enqueue no requests and release lock', async () => {
  for (const scenario of ['cancel', 'offline', 'fail'] as const) {
    const f = fixture(); f[scenario]();
    assert.equal(await f.ads.rewarded('trap_preview', f.start, f.end), false);
    assert.equal(f.ads.active, false); assert.deepEqual(f.requests, []);
    assert.equal(f.counts()[0], f.counts()[1]);
  }
});
test('concurrent taps are rejected and fullscreen remains locked through foreground changes', async () => {
  const f = fixture(); const p = f.ads.rewarded('skip_level', f.start, f.end); await flush();
  assert.equal(await f.ads.rewarded('trap_preview', f.start, f.end), false);
  f.offline(); assert.equal(f.ads.active, true); f.emit('adClosed');
  assert.equal(await p, false); assert.deepEqual(f.counts(), [1, 1]);
});
test('interstitial obeys level six and shared rewarded cooldown', async () => {
  const f = fixture(); await f.ads.interstitial(5, f.start, f.end); assert.deepEqual(f.requests, []);
  const p = f.ads.interstitial(6, f.start, f.end); await flush(); f.emit('adClosed'); await p;
  await f.ads.interstitial(8, f.start, f.end); assert.equal(f.requests.length, 1);
  f.tick(); const reward = f.ads.rewarded('trap_preview', f.start, f.end); await flush();
  f.emit('rewardAdGranted'); f.emit('adClosed'); assert.equal(await reward, true);
  await f.ads.interstitial(10, f.start, f.end); assert.equal(f.requests.length, 2);
});

test('async consent waits for an explicit choice and rechecks foreground before requesting', async () => {
  let choose!: (ok: boolean) => void;
  let foreground = true, requested = 0, ended = 0;
  const ads = new LineAds({ids:{interstitial:'i',trap_preview:'p',skip_level:'s'},
    consent: () => new Promise(resolve => { choose = resolve; }), foreground: () => foreground,
    load: async () => {}, createSlot: () => { throw Error('must not create slot'); },
    request: () => { requested++; },lastExposure: () => undefined,recordExposure: () => {}});
  const p = ads.rewarded('trap_preview', () => {}, () => { ended++; });
  await flush(); assert.equal(ads.active,true); assert.equal(requested,0);
  foreground = false; choose(true);
  assert.equal(await p,false);assert.equal(ads.failureReason,'offline_or_background');assert.equal(ended,1);
});
test('failures distinguish cancelled consent, script load and provider noAd codes', async () => {
  const cancelled=fixture();cancelled.cancel();await cancelled.ads.rewarded('trap_preview',cancelled.start,cancelled.end);
  assert.equal(cancelled.ads.failureReason,'consent_cancelled');
  const failed=fixture();failed.fail();await failed.ads.rewarded('trap_preview',failed.start,failed.end);
  assert.equal(failed.ads.failureReason,'sdk_load_failed');
  const noAd=fixture();const p=noAd.ads.rewarded('skip_level',noAd.start,noAd.end);await flush();
  noAd.slots[0].events.dispatchEvent(new CustomEvent('noAd',{detail:{code:1}}));
  assert.equal(await p,false);assert.equal(noAd.ads.failureReason,'noAd:1');
});
