import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NativeAdService } from '../src/mobile/adService';
import { AdmobConsentStatus, AppOpenAdPluginEvents as O, InterstitialAdPluginEvents as I,
  RewardAdPluginEvents as R, type AdMobPlugin } from '@capacitor-community/admob';

const noop = () => {};
const flush = () => new Promise<void>(resolve => setImmediate(resolve));
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

function fixture() {
  const state = { now: 1_000_000, last: undefined as number | undefined,
    highestUnlocked: 6, foreground: true, loading: true, starts: 0, ends: 0 };
  const purchases = { ready: true, owned: false, busy: false };
  const listeners = new Map<string, () => void>();
  const shows: string[] = [];
  const events: string[] = [];
  const emit = (name: string) => listeners.get(name)?.();
  const sdk = {
    requestConsentInfo: async () => ({ status: AdmobConsentStatus.NOT_REQUIRED,
      canRequestAds: true, isConsentFormAvailable: false }),
    showConsentForm: async () => ({ status: AdmobConsentStatus.OBTAINED, canRequestAds: true }),
    initialize: async () => {},
    prepareInterstitial: async () => {},
    prepareRewardVideoAd: async () => {},
    loadAppOpen: async () => ({ adUnitId: 'app-open-id' }),
    isAppOpenLoaded: async () => ({ value: true }),
    addListener: async (name: string, cb: () => void) => {
      listeners.set(name, cb);
      return { remove: async () => { listeners.delete(name); } };
    },
    showInterstitial: async () => { shows.push('interstitial'); emit(I.Showed); },
    showRewardVideoAd: async () => { shows.push('rewarded'); emit(R.Showed); },
    showAppOpen: async () => { shows.push('app_open'); emit(O.Opened); },
  };
  const dependencies = {
    sdk: sdk as unknown as AdMobPlugin, purchases,
    config: { interstitial: 'interstitial-id', appOpen: 'app-open-id',
      rewarded: { trap_preview: 'preview-id', skip_level: 'skip-id' } },
    liveAds: false, foreground: async () => state.foreground,
    highestUnlockedLevel: () => state.highestUnlocked, lastExposure: () => state.last,
    recordExposure: (now: number) => { state.last = now; },
    event: (name: string) => { events.push(name); }, now: () => state.now,
    loadTimeoutMs: 100,
  };
  const ads = new NativeAdService(dependencies);
  const start = () => { state.starts++; };
  const end = () => { state.ends++; };
  const appOpen = () => ads.appOpen(start, end, () => state.loading);
  const interstitial = (level = 6) => ads.interstitial(level, start, end);
  return { state, purchases, sdk, dependencies, ads, shows, events, listeners, emit, start, end, appOpen, interstitial };
}

test('interstitial waits for dismissal and measures 90 seconds from close, even after a long ad', async () => {
  const f = fixture();
  const pending = f.interstitial();
  await flush();
  assert.deepEqual(f.shows, ['interstitial']);
  assert.equal(f.ads.active, true);
  assert.equal(f.state.ends, 0);
  f.state.now += 120_000;
  f.emit(I.Dismissed);
  await pending;
  assert.equal(f.state.ends, 1);
  assert.equal(f.listeners.size, 0);
  f.state.now += 89_999;
  await f.interstitial(7);
  assert.equal(f.shows.length, 1);
  f.state.now++;
  const next = f.interstitial(8);
  await flush();
  assert.equal(f.shows.length, 2);
  f.emit(I.Dismissed);
  await next;
});

test('app-open runs on the loading cover once and suppresses the next interstitial', async () => {
  const f = fixture();
  const pending = f.appOpen();
  await flush();
  assert.deepEqual(f.shows, ['app_open']);
  assert.equal(f.state.ends, 0);
  f.state.now += 30_000;
  f.emit(O.Closed);
  await pending;
  assert.equal(f.ads.active, false);
  assert.equal(f.listeners.size, 0);
  await f.interstitial();
  assert.equal(f.shows.length, 1);
  f.state.now += 100_000;
  await f.appOpen();
  assert.equal(f.shows.length, 1, 'no second startup ad on resume/title re-entry');
});

test('persisted exposure protects rapid relaunches, including termination while an ad is open', async () => {
  const f = fixture();
  const pending = f.interstitial();
  await flush();
  const relaunched = new NativeAdService(f.dependencies);
  await relaunched.appOpen(noop, noop, () => true);
  assert.equal(f.shows.length, 1);
  f.emit(I.Dismissed);
  await pending;
});

test('owners, unknown entitlements, purchases and onboarding never request forced ads', async () => {
  for (const blocked of ['owner', 'unknown', 'purchase', 'onboarding'] as const) {
    const f = fixture();
    if (blocked === 'owner') f.purchases.owned = true;
    if (blocked === 'unknown') f.purchases.ready = false;
    if (blocked === 'purchase') f.purchases.busy = true;
    if (blocked === 'onboarding') f.state.highestUnlocked = 5;
    let requests = 0;
    f.sdk.requestConsentInfo = async () => { requests++; throw new Error('must not request'); };
    await f.appOpen();
    await f.interstitial(blocked === 'onboarding' ? 5 : 6);
    assert.equal(requests, 0, blocked);
    assert.equal(f.state.starts, 0, blocked);
  }
});

test('app-open with a missing live ID or no loading screen is skipped', async () => {
  for (const missing of ['id', 'cover']) {
    const f = fixture();
    if (missing === 'id') f.dependencies.config.appOpen = '';
    else f.state.loading = false;
    await f.appOpen();
    assert.equal(f.state.starts, 0);
    assert.deepEqual(f.shows, []);
  }
});

test('a slow startup load times out and a late load never shows over the menu', async () => {
  const f = fixture();
  const loaded = deferred<{ adUnitId: string }>();
  f.sdk.loadAppOpen = () => loaded.promise;
  await f.appOpen();
  assert.equal(f.state.ends, 1);
  assert.equal(f.ads.active, false);
  f.state.loading = false;
  loaded.resolve({ adUnitId: 'app-open-id' });
  await flush();
  assert.deepEqual(f.shows, []);
  assert.equal(f.state.last, undefined);
  assert.equal(f.listeners.size, 0);
});

test('a stalled native listener registration cannot hold startup or leak late callbacks', async () => {
  const f = fixture();
  const registered = deferred<{ remove: () => Promise<void> }>();
  let removed = false;
  let callback = noop;
  f.sdk.addListener = async (_name, cb) => { callback = cb; return registered.promise; };
  await f.appOpen();
  assert.equal(f.state.ends, 1);
  assert.equal(f.ads.active, false);
  registered.resolve({ remove: async () => { removed = true; } });
  await flush();
  callback();
  assert.equal(removed, true);
  assert.equal(f.state.last, undefined);
  assert.deepEqual(f.shows, []);
});

test('expiry, scene exit, backgrounding or changed ownership during startup load prevent display', async () => {
  for (const condition of ['unloaded', 'closed', 'background', 'purchased', 'unknown']) {
    const f = fixture();
    f.sdk.loadAppOpen = async () => {
      if (condition === 'closed') f.state.loading = false;
      if (condition === 'background') f.state.foreground = false;
      if (condition === 'purchased') f.purchases.owned = true;
      if (condition === 'unknown') f.purchases.ready = false;
      return { adUnitId: 'app-open-id' };
    };
    if (condition === 'unloaded') f.sdk.isAppOpenLoaded = async () => ({ value: false });
    await f.appOpen();
    assert.deepEqual(f.shows, [], condition);
    assert.equal(f.listeners.size, 0, condition);
    assert.equal(f.ads.active, false, condition);
  }
});

test('startup never opens a consent form or loads ads before permission', async () => {
  const f = fixture();
  f.sdk.requestConsentInfo = async () => ({ status: AdmobConsentStatus.REQUIRED,
    canRequestAds: false, isConsentFormAvailable: true });
  let forms = 0;
  f.sdk.showConsentForm = async () => { forms++; throw new Error('not at startup'); };
  await f.appOpen();
  assert.equal(forms, 0);
  assert.deepEqual(f.shows, []);
  assert.equal(f.state.last, undefined);
});

test('load/show failure advances without consuming cooldown or leaving listeners', async () => {
  for (const phase of ['load', 'show']) {
    const f = fixture();
    if (phase === 'load') f.sdk.prepareInterstitial = async () => { throw new Error('offline'); };
    else f.sdk.showInterstitial = async () => { throw new Error('no fill'); };
    await f.interstitial();
    assert.equal(f.state.ends, 1);
    assert.equal(f.state.last, undefined);
    assert.equal(f.ads.active, false);
    assert.equal(f.listeners.size, 0);
  }
});

test('purchase and background changes during interstitial load are rechecked before showing', async () => {
  for (const condition of ['purchase', 'background']) {
    const f = fixture();
    f.sdk.prepareInterstitial = async () => {
      if (condition === 'purchase') f.purchases.owned = true;
      else f.state.foreground = false;
    };
    await f.interstitial();
    assert.deepEqual(f.shows, []);
    assert.equal(f.listeners.size, 0);
  }
});

test('rewarded completion waits for close; incomplete viewed ads also protect the next transition', async () => {
  for (const earned of [false, true]) {
    const f = fixture();
    const pending = f.ads.rewarded('trap_preview', f.start, f.end);
    await flush();
    if (earned) f.emit(R.Rewarded);
    await flush();
    assert.equal(f.state.ends, 0);
    f.state.now += 50_000;
    f.emit(R.Dismissed);
    assert.equal(await pending, earned);
    await f.interstitial();
    await f.appOpen();
    assert.deepEqual(f.shows, ['rewarded']);
    assert.equal(f.state.last, f.state.now);
    assert.equal(f.events.includes('ad_reward_earned'), earned);
  }
});

test('simultaneous requests cannot stack any full-screen format', async () => {
  const f = fixture();
  const pending = f.interstitial();
  await f.appOpen();
  assert.equal(await f.ads.rewarded('skip_level', f.start, f.end), false);
  await f.interstitial(7);
  await flush();
  assert.deepEqual(f.shows, ['interstitial']);
  f.emit(I.Dismissed);
  await pending;
  assert.equal(f.state.starts, 1);
  assert.equal(f.state.ends, 1);
});
