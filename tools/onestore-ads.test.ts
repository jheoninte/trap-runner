import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OneStoreAds, type OneStoreAdDependencies } from '../src/distribution/onestore-ads';

function fixture() {
  let time = 100_000, last: number | undefined, starts = 0, ends = 0, calls = 0, serial = 0;
  const ids: string[] = [];
  const deps: OneStoreAdDependencies = {
    sdk: { isSupported: () => true,
      showInterstitialAsync: async () => { calls++; return { status: 'completed' }; },
      showRewardedAsync: async ({ requestId }) => { calls++; ids.push(requestId); return { status: 'rewarded', requestId }; },
      getRewardStatusAsync: async requestId => ({ status: 'received', requestId }) },
    ids: { interstitial: 'interstitial', rewarded: 'rewarded' }, foreground: () => true,
    lastExposure: () => last, recordExposure: now => { last = now; },
    requestId: () => `fresh-${++serial}`, now: () => time, pollMs: 1, rewardWaitMs: 30,
  };
  const ads = new OneStoreAds(deps);
  return { ads, deps, ids, start: () => { starts++; }, end: () => { ends++; },
    advance: (ms: number) => { time += ms; }, state: () => ({ starts, ends, calls, last }) };
}

test('ONE store stays disabled without issued IDs, supported receipt lookup or foreground', async () => {
  for (const reason of ['id', 'support', 'background']) {
    const f = fixture();
    if (reason === 'id') f.deps.ids.rewarded = '';
    if (reason === 'support') f.deps.sdk.isSupported = k => k !== 'getRewardStatus';
    if (reason === 'background') f.deps.foreground = () => false;
    assert.equal(await f.ads.rewarded('trap_preview', f.start, f.end), false);
    assert.equal(f.state().calls, 0); assert.equal(f.state().starts, 0);
  }
});

test('reward holds the fullscreen lock until the SDK closes and receipt matches', async () => {
  const f = fixture();
  let close!: (result: any) => void;
  f.deps.sdk.showRewardedAsync = ({ requestId }) => new Promise(resolve => { close = r => resolve({ requestId, ...r }); });
  const pending = f.ads.rewarded('trap_preview', f.start, f.end);
  assert.equal(f.ads.active, true); assert.equal(f.state().ends, 0);
  assert.equal(await f.ads.rewarded('skip_level', f.start, f.end), false);
  close({ status: 'rewarded' }); assert.equal(await pending, true);
  assert.equal(f.ads.active, false); assert.equal(f.state().ends, 1);
});

test('dismissal, SDK failure, mismatched request and missing receipt never grant assistance', async () => {
  for (const reason of ['dismissed', 'failed', 'wrongAdId', 'wrongReceiptId', 'receiptFailed']) {
    const f = fixture();
    if (reason === 'dismissed' || reason === 'failed') f.deps.sdk.showRewardedAsync = async ({ requestId }) => ({ status: reason, requestId });
    if (reason === 'wrongAdId') f.deps.sdk.showRewardedAsync = async () => ({ status: 'rewarded', requestId: 'old' });
    if (reason === 'wrongReceiptId') f.deps.sdk.getRewardStatusAsync = async () => ({ status: 'received', requestId: 'old' });
    if (reason === 'receiptFailed') f.deps.sdk.getRewardStatusAsync = async requestId => ({ status: 'failed', requestId });
    assert.equal(await f.ads.rewarded('skip_level', f.start, f.end), false, reason);
    assert.equal(f.ads.active, false); assert.equal(f.state().ends, 1);
  }
});

test('each reward gets a fresh request and delayed receipt is polled before granting', async () => {
  const f = fixture(); let polls = 0;
  f.deps.sdk.getRewardStatusAsync = async requestId => {
    f.advance(2); return { status: ++polls % 2 ? 'not_received' : 'received', requestId };
  };
  assert.equal(await f.ads.rewarded('trap_preview', f.start, f.end), true);
  assert.equal(await f.ads.rewarded('skip_level', f.start, f.end), true);
  assert.deepEqual(f.ids, ['fresh-1', 'fresh-2']); assert.equal(polls, 4);
});

test('pending receipts expire and bridge rejection restores game state', async () => {
  for (const reason of ['pending', 'rejected']) {
    const f = fixture();
    f.deps.sdk.getRewardStatusAsync = async requestId => {
      if (reason === 'rejected') throw new Error('bridge unavailable');
      f.advance(31); return { status: 'not_received', requestId };
    };
    assert.equal(await f.ads.rewarded('trap_preview', f.start, f.end), false);
    assert.equal(f.state().ends, 1); assert.equal(f.ads.active, false);
  }
});

test('stages 1–5 and persisted shared cooldown stay protected after reward exposure', async () => {
  const f = fixture(); await f.ads.interstitial(5, f.start, f.end);
  assert.equal(f.state().calls, 0);
  await f.ads.rewarded('trap_preview', f.start, f.end);
  await f.ads.interstitial(6, f.start, f.end); assert.equal(f.state().calls, 1);
  f.advance(90_000); await f.ads.interstitial(6, f.start, f.end);
  assert.equal(f.state().calls, 2); assert.equal(f.state().last, 190_000);
});
