import { AdMob, AdmobConsentStatus, InterstitialAdPluginEvents as I, RewardAdPluginEvents as R,
  MaxAdContentRating } from '@capacitor-community/admob';
import type { PluginListenerHandle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { mobileConfig, liveAds, type RewardPlacement } from './config';
import { purchases } from './purchases';
import { AdPolicy } from './adPolicy';
import { analytics } from './analytics';
import { AdSession } from './adSession';

async function networkDeadline<T>(request: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await Promise.race([request, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Ad network timeout')), 15_000);
    })]);
  } finally { clearTimeout(timer!); }
}

class NativeAds {
  active = false;
  private initialized = false;
  private policy = new AdPolicy();
  levelCleared(): void { this.policy.cleared(); }
  private async consent(): Promise<boolean> {
    let info = await networkDeadline(AdMob.requestConsentInfo());
    if (info.status === AdmobConsentStatus.REQUIRED && info.isConsentFormAvailable) {
      info = await AdMob.showConsentForm();
    }
    if (!info.canRequestAds) return false;
    if (!this.initialized) {
      await AdMob.initialize({ initializeForTesting: !liveAds, maxAdContentRating: MaxAdContentRating.General });
      this.initialized = true;
    }
    return true;
  }
  async privacy(): Promise<boolean> {
    if (this.active) return false;
    this.active = true;
    try { await networkDeadline(AdMob.requestConsentInfo()); await AdMob.showPrivacyOptionsForm(); return true; }
    catch { return false; }
    finally { this.active = false; }
  }
  async interstitial(onStart: () => void, onEnd: () => void): Promise<void> {
    if (this.active || !this.policy.eligible(Date.now(), purchases.owned, purchases.ready)) return;
    await this.run(false, 'trap_preview', onStart, onEnd);
  }
  async rewarded(placement: RewardPlacement, onStart: () => void, onEnd: () => void): Promise<boolean> {
    if (this.active) return false;
    return this.run(true, placement, onStart, onEnd);
  }
  private async run(rewarded: boolean, placement: RewardPlacement, onStart: () => void, onEnd: () => void): Promise<boolean> {
    this.active = true;
    const handles: PluginListenerHandle[] = [];
    const session = new AdSession();
    try {
      onStart();
      if (!await this.consent()) return false;
      const adId = rewarded ? mobileConfig.rewarded[placement] : mobileConfig.interstitial;
      if (rewarded) await networkDeadline(AdMob.prepareRewardVideoAd({ adId, isTesting: !liveAds, npa: true }));
      else await networkDeadline(AdMob.prepareInterstitial({ adId, isTesting: !liveAds, npa: true }));
      if (document.hidden || !(await App.getState()).isActive) return false;
      if (!rewarded && purchases.owned) return false;
      if (rewarded) {
        handles.push(await AdMob.addListener(R.Rewarded, () => session.reward()));
        handles.push(await AdMob.addListener(R.Dismissed, () => session.dismiss()));
        handles.push(await AdMob.addListener(R.FailedToShow, () => session.fail()));
        // This promise resolves on reward, BEFORE dismissal. Always wait for the dismissal event.
        void AdMob.showRewardVideoAd({ adId }).catch(() => session.fail());
      } else {
        handles.push(await AdMob.addListener(I.Showed, () => this.policy.shown(Date.now())));
        handles.push(await AdMob.addListener(I.Dismissed, () => session.dismiss()));
        handles.push(await AdMob.addListener(I.FailedToShow, () => session.fail()));
        void AdMob.showInterstitial({ adId }).catch(() => session.fail());
      }
      const earned = await session.result;
      if (earned) {
        this.policy.rewarded(Date.now());
        analytics.event('ad_reward_earned', { placement });
      }
      return earned;
    } catch { return false; }
    finally {
      await Promise.allSettled(handles.map(handle => handle.remove()));
      this.active = false;
      onEnd();
    }
  }
}
export const nativeAds = new NativeAds();
