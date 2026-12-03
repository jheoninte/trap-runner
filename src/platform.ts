import { App } from '@capacitor/app';
import { poki } from './poki';
import { isIOS } from './mobile/config';
import { nativeAds } from './mobile/ads';
import { purchases } from './mobile/purchases';
import { analytics } from './mobile/analytics';
import { hydrateSave } from './save';
import type { RewardPlacement } from './mobile/config';

export const platform = {
  native: isIOS,
  appActive: true,
  get adActive(): boolean { return isIOS ? nativeAds.active || purchases.busy : poki.adActive; },
  async init(): Promise<void> {
    await hydrateSave();
    if (isIOS) {
      // Store access may stall offline; it never blocks starting the game.
      void purchases.init();
      void analytics.init();
      try {
        await App.addListener('appStateChange', ({ isActive }) => {
          platform.appActive = isActive;
          window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive } }));
          if (isActive) void purchases.refresh();
        });
      } catch { /* Browser visibility handling remains available if the native listener fails. */ }
    } else {
      await loadPoki();
      await poki.init();
    }
  },
  loadingFinished(): void { if (!isIOS) poki.loadingFinished(); },
  gameplayStart(): void { if (!isIOS) poki.gameplayStart(); },
  gameplayStop(): void { if (!isIOS) poki.gameplayStop(); },
  levelCleared(): void { if (isIOS) nativeAds.levelCleared(); },
  async commercialBreak(onStart: () => void, onEnd: () => void, placement = 'other'): Promise<void> {
    if (isIOS) {
      if (placement === 'level_clear') await nativeAds.interstitial(onStart, onEnd);
    } else await poki.commercialBreak(onStart, onEnd);
  },
  async rewardedBreak(onStart: () => void, onEnd: () => void, placement: RewardPlacement): Promise<boolean> {
    return isIOS ? nativeAds.rewarded(placement, onStart, onEnd) : poki.rewardedBreak(onStart, onEnd);
  },
};

function loadPoki(): Promise<void> {
  if (window.PokiSDK) return Promise.resolve();
  return new Promise(resolve => {
    const script = document.createElement('script');
    const timer = window.setTimeout(resolve, 5000);
    script.src = 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js';
    script.onload = script.onerror = () => { clearTimeout(timer); resolve(); };
    document.head.append(script);
  });
}
