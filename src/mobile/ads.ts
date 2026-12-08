import { AdMob } from '@capacitor-community/admob';
import { App } from '@capacitor/app';
import { mobileConfig, liveAds, isAndroidAdMob } from './config';
import { purchases } from './purchases';
import { analytics } from './analytics';
import { save, persist } from '../save';
import { NativeAdService } from './adService';

export const nativeAds = new NativeAdService({
  sdk: AdMob,
  // Xiaomi has no remove-ads purchase. Never wait for an unavailable StoreKit entitlement.
  purchases: isAndroidAdMob ? { owned: false, ready: true, busy: false } : purchases,
  config: mobileConfig,
  liveAds,
  foreground: async () => !document.hidden && (await App.getState()).isActive && !document.hidden,
  highestUnlockedLevel: () => save.unlocked + 1,
  lastExposure: () => save.lastAdExposureAt,
  recordExposure: now => { save.lastAdExposureAt = now; persist(); },
  event: (name, params) => analytics.event(name, params),
});
