import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// Evaluate the production config with platform/host boundaries supplied by the bridge.
function config(channel: string, platform: string, live: boolean) {
  const exports: Record<string, any> = {};
  const source = readFileSync('src/mobile/config.ts', 'utf8').split('import.meta.env').join('__env');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  runInNewContext(js, { exports, __env: { VITE_ADMOB_LIVE: String(live) }, require: (name: string) =>
    name === '@capacitor/core' ? { Capacitor: {
      isNativePlatform: () => platform !== 'web', getPlatform: () => platform,
    } } : { distribution: { channel, storeKit: channel === 'ios' } } });
  return exports;
}

test('Android AdMob is available only inside native Xiaomi; web and other hosts stay isolated', () => {
  for (const channel of ['ios', 'xiaomi', 'toss', 'line', 'onestore']) {
    for (const platform of ['ios', 'android', 'web']) {
      const c = config(channel, platform, false);
      assert.equal(c.isNativeAdMob, channel === 'ios' && platform === 'ios' || channel === 'xiaomi' && platform === 'android');
    }
  }
});

test('Android defaults to Android test units and release switch selects the three created placements', () => {
  const demo = config('xiaomi', 'android', false).mobileConfig;
  assert.equal(demo.interstitial, 'ca-app-pub-3940256099942544/1033173712');
  assert.equal(demo.rewarded.trap_preview, 'ca-app-pub-3940256099942544/5224354917');
  assert.equal(demo.rewarded.skip_level, demo.rewarded.trap_preview);
  const live = config('xiaomi', 'android', true).mobileConfig;
  assert.equal(live.appId, 'ca-app-pub-6762072012517736~2555049440');
  assert.equal(live.interstitial, 'ca-app-pub-6762072012517736/6302722767');
  assert.equal(live.rewarded.trap_preview, 'ca-app-pub-6762072012517736/7772037903');
  assert.equal(live.rewarded.skip_level, 'ca-app-pub-6762072012517736/9600124891');
  const ios = config('ios', 'ios', true).mobileConfig;
  assert.equal(ios.appId, 'ca-app-pub-6762072012517736~6973380996');
  assert.equal(ios.interstitial, 'ca-app-pub-6762072012517736/1145717123');
  assert.equal(ios.rewarded.trap_preview, 'ca-app-pub-6762072012517736/1089876803');
  assert.equal(ios.rewarded.skip_level, 'ca-app-pub-6762072012517736/3964074274');
});
