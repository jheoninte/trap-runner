import { AdmobConsentStatus, AppOpenAdPluginEvents as O, InterstitialAdPluginEvents as I,
  RewardAdPluginEvents as R, MaxAdContentRating, type AdMobPlugin } from '@capacitor-community/admob';
import type { PluginListenerHandle } from '@capacitor/core';
import type { RewardPlacement } from './config';
import { AdPolicy } from './adPolicy';
import { AdSession } from './adSession';

type AdKind = 'interstitial' | 'app_open' | 'rewarded';
interface AdDependencies {
  sdk: AdMobPlugin;
  purchases: { owned: boolean; ready: boolean; busy: boolean };
  config: { interstitial: string; appOpen: string; rewarded: Record<RewardPlacement, string> };
  liveAds: boolean;
  foreground(): Promise<boolean>;
  highestUnlockedLevel(): number;
  lastExposure(): number | undefined;
  recordExposure(now: number): void;
  event(name: string, params: Record<string, string | number>): void;
  now?: () => number;
  loadTimeoutMs?: number;
}

async function deadline<T>(request: Promise<T>, ms = 15_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await Promise.race([request, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Ad request timed out')), Math.max(0, ms));
    })]);
  } finally { clearTimeout(timer!); }
}

/** Owns one full-screen lifecycle at a time; SDK adapters and the clock are injectable. */
export class NativeAdService {
  active = false;
  private initialized = false;
  private startupAttempted = false;
  private readonly policy: AdPolicy;
  private readonly now: () => number;
  private readonly loadTimeout: number;

  constructor(private readonly deps: AdDependencies) {
    this.policy = new AdPolicy(deps.lastExposure);
    this.now = deps.now ?? Date.now;
    this.loadTimeout = deps.loadTimeoutMs ?? 3000;
  }

  private async consent(allowForm: boolean): Promise<boolean> {
    const { sdk } = this.deps;
    let info = await deadline(sdk.requestConsentInfo());
    if (info.status === AdmobConsentStatus.REQUIRED) {
      // Never hold the startup cover open for an interactive consent form.
      if (!allowForm || !info.isConsentFormAvailable) return false;
      info = await sdk.showConsentForm();
    }
    if (!info.canRequestAds) return false;
    if (!this.initialized) {
      await deadline(sdk.initialize({ initializeForTesting: !this.deps.liveAds,
        maxAdContentRating: MaxAdContentRating.General }));
      this.initialized = true;
    }
    return true;
  }

  async privacy(): Promise<boolean> {
    if (this.active || this.deps.purchases.busy) return false;
    this.active = true;
    try {
      await deadline(this.deps.sdk.requestConsentInfo());
      await this.deps.sdk.showPrivacyOptionsForm();
      return true;
    } catch { return false; }
    finally { this.active = false; }
  }

  private forcedAllowed(kind: 'interstitial' | 'app_open', level: number): boolean {
    const p = this.deps.purchases;
    return !p.busy && (kind === 'app_open'
      ? this.policy.appOpenEligible(this.now(), level, p.owned, p.ready)
      : this.policy.eligible(this.now(), level, p.owned, p.ready));
  }

  async interstitial(completedLevel: number, onStart: () => void, onEnd: () => void): Promise<void> {
    if (this.active || !this.forcedAllowed('interstitial', completedLevel)) return;
    await this.run('interstitial', 'trap_preview', onStart, onEnd,
      () => this.forcedAllowed('interstitial', completedLevel));
  }

  /** Cold launch only. A missed opportunity is never retried from home or app resume. */
  async appOpen(onStart: () => void, onEnd: () => void, isLoading: () => boolean): Promise<void> {
    if (this.startupAttempted) return;
    this.startupAttempted = true;
    if (this.active || !this.deps.config.appOpen || !isLoading()
      || !this.forcedAllowed('app_open', this.deps.highestUnlockedLevel())) return;
    const expires = this.now() + this.loadTimeout;
    await this.run('app_open', 'trap_preview', onStart, onEnd,
      () => isLoading() && this.now() < expires
        && this.forcedAllowed('app_open', this.deps.highestUnlockedLevel()), expires);
  }

  async rewarded(placement: RewardPlacement, onStart: () => void, onEnd: () => void): Promise<boolean> {
    if (this.active || this.deps.purchases.busy) return false;
    return this.run('rewarded', placement, onStart, onEnd, () => !this.deps.purchases.busy);
  }

  private async run(kind: AdKind, placement: RewardPlacement, onStart: () => void, onEnd: () => void,
    canPresent: () => boolean, expires?: number): Promise<boolean> {
    this.active = true;
    const { sdk, config } = this.deps;
    const handles: PluginListenerHandle[] = [];
    const session = new AdSession();
    let shown = false;
    let acceptingEvents = true;
    const recordShown = () => {
      if (shown || !acceptingEvents) return;
      shown = true;
      // Also persist on presentation so terminating the app cannot bypass the interval.
      this.deps.recordExposure(this.now());
      this.deps.event('ad_shown', { format: kind, placement: kind === 'rewarded' ? placement : kind });
    };
    const dismiss = () => { if (acceptingEvents) { recordShown(); session.dismiss(); } };
    const bounded = <T>(request: Promise<T>, fallback = this.loadTimeout) =>
      deadline(request, expires === undefined ? fallback : expires - this.now());
    const listen = (request: Promise<PluginListenerHandle>) => bounded(request.then(handle => {
      if (acceptingEvents) handles.push(handle);
      else void handle.remove().catch(() => {});
    }));
    try {
      onStart();
      if (!await (kind === 'app_open' ? bounded(this.consent(false)) : this.consent(true))) return false;
      if (!canPresent()) return false;
      const adId = kind === 'rewarded' ? config.rewarded[placement]
        : kind === 'app_open' ? config.appOpen : config.interstitial;
      if (kind === 'app_open') {
        await bounded(sdk.loadAppOpen({ adId }));
        if (!(await bounded(sdk.isAppOpenLoaded({ adId }))).value) return false;
      } else if (kind === 'rewarded') {
        await bounded(sdk.prepareRewardVideoAd({ adId, isTesting: !this.deps.liveAds, npa: true }), 15_000);
      } else {
        await bounded(sdk.prepareInterstitial({ adId, isTesting: !this.deps.liveAds, npa: true }));
      }
      if (kind === 'app_open') {
        await listen(sdk.addListener(O.Opened, recordShown));
        await listen(sdk.addListener(O.Closed, dismiss));
        await listen(sdk.addListener(O.FailedToShow, () => session.fail()));
      } else if (kind === 'rewarded') {
        await listen(sdk.addListener(R.Showed, recordShown));
        await listen(sdk.addListener(R.Rewarded, () => session.reward()));
        await listen(sdk.addListener(R.Dismissed, dismiss));
        await listen(sdk.addListener(R.FailedToShow, () => session.fail()));
      } else {
        await listen(sdk.addListener(I.Showed, recordShown));
        await listen(sdk.addListener(I.Dismissed, dismiss));
        await listen(sdk.addListener(I.FailedToShow, () => session.fail()));
      }
      // Recheck ownership, scene and foreground after asynchronous load/registration.
      if (!await bounded(this.deps.foreground()) || !canPresent()) return false;
      if (kind === 'app_open') void sdk.showAppOpen({ adId }).catch(() => session.fail());
      else if (kind === 'rewarded') void sdk.showRewardVideoAd({ adId }).catch(() => session.fail());
      else void sdk.showInterstitial({ adId }).catch(() => session.fail());
      // Some show promises resolve at reward time. Only dismissal permits game flow to resume.
      const earned = await session.result;
      if (earned) this.deps.event('ad_reward_earned', { placement });
      return earned;
    } catch { return false; }
    finally {
      acceptingEvents = false;
      session.fail();
      if (shown) {
        this.deps.recordExposure(this.now());
        this.deps.event('ad_closed', { format: kind, placement: kind === 'rewarded' ? placement : kind });
      }
      // Broken bridge cleanup must not freeze the loading cover or a level transition.
      await deadline(Promise.allSettled(handles.map(handle => handle.remove())), 1000).catch(() => {});
      this.active = false;
      onEnd();
    }
  }
}
