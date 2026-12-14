import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { isIOS, isNativeAdMob } from './mobile/config';
import { nativeAds } from './mobile/ads';
import { purchases } from './mobile/purchases';
import { analytics } from './mobile/analytics';
import { hydrateSave } from './save';
import { gameCenter } from './mobile/gameCenter';
import type { RewardPlacement } from './mobile/config';
import { distributionAds } from './distribution/ads';

export const platform = {
  native: Capacitor.isNativePlatform(),
  privacyAvailable: isNativeAdMob,
  appActive: true,
  get adActive(): boolean { return nativeAds.active || purchases.busy || !!distributionAds?.active; },
  get adsAvailable(): boolean { return isNativeAdMob || !!distributionAds?.available; },
  get adFailureReason(): string | undefined { return distributionAds?.failureReason; },
  async init(): Promise<void> {
    await hydrateSave();
    if (isIOS) {
      // Store access may stall offline; it never blocks starting the game.
      void purchases.init();
      void analytics.init();
    }
    if (Capacitor.isNativePlatform()) {
      try {
        await App.addListener('appStateChange', ({ isActive }) => {
          platform.appActive = isActive;
          window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive } }));
          if (isActive) void purchases.refresh();
          if (isActive) void gameCenter.sync();
        });
      } catch { /* Browser visibility handling remains available if the native listener fails. */ }
    }
  },
  loadingFinished(): void { /* Native startup is managed by Capacitor. */ },
  gameplayStart(): void { /* Retained lifecycle boundary for the game scenes. */ },
  gameplayStop(): void { /* Retained lifecycle boundary for the game scenes. */ },
  async appOpenBreak(onStart: () => void, onEnd: () => void, isLoading: () => boolean): Promise<void> {
    if (isIOS) await nativeAds.appOpen(onStart, onEnd, isLoading);
  },
  async commercialBreak(onStart: () => void, onEnd: () => void, placement = 'other', completedLevel = 0): Promise<void> {
    if (distributionAds && placement === 'level_clear') await distributionAds.interstitial(completedLevel, onStart, onEnd);
    if (isNativeAdMob) {
      if (placement === 'level_clear') await nativeAds.interstitial(completedLevel, onStart, onEnd);
    }
  },
  async rewardedBreak(onStart: () => void, onEnd: () => void, placement: RewardPlacement): Promise<boolean> {
    return isNativeAdMob ? nativeAds.rewarded(placement, onStart, onEnd) : distributionAds?.rewarded(placement, onStart, onEnd) ?? false;
  },
};
