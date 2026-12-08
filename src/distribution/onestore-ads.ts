import { AdPolicy } from '../mobile/adPolicy';
import type { RewardPlacement } from '../mobile/config';
import type { DistributionAds } from './ads';
import { bounded } from './bounded';

type AdResult = { status: string; requestId?: string; reason?: string };
export interface OneStoreAdBridge {
  isSupported(kind: 'interstitial' | 'rewarded' | 'getRewardStatus'): boolean;
  showInterstitialAsync(options: { placementId: string }): Promise<AdResult>;
  showRewardedAsync(options: { placementId: string; requestId: string }): Promise<AdResult>;
  getRewardStatusAsync(requestId: string): Promise<AdResult>;
}
export interface OneStoreAdDependencies {
  sdk: OneStoreAdBridge;
  ids: { interstitial: string; rewarded: string };
  foreground(): boolean;
  lastExposure(): number | undefined;
  recordExposure(now: number): void;
  requestId(): string;
  now?: () => number;
  pollMs?: number;
  rewardWaitMs?: number;
}

/** ONE store's serverless receipt lookup is used only for non-transferable stage assistance. */
export class OneStoreAds implements DistributionAds {
  active = false;
  private policy: AdPolicy;
  private now: () => number;
  constructor(private deps: OneStoreAdDependencies) {
    this.policy = new AdPolicy(deps.lastExposure);
    this.now = deps.now ?? Date.now;
  }
  get available(): boolean {
    try {
      return !!this.deps.ids.interstitial && !!this.deps.ids.rewarded
        && ['interstitial', 'rewarded', 'getRewardStatus'].every(kind =>
          this.deps.sdk.isSupported(kind as Parameters<OneStoreAdBridge['isSupported']>[0]));
    } catch { return false; }
  }
  async interstitial(level: number, start: () => void, end: () => void): Promise<void> {
    if (!this.policy.eligible(this.now(), level, false, true)) return;
    await this.run(false, start, end);
  }
  rewarded(_placement: RewardPlacement, start: () => void, end: () => void): Promise<boolean> {
    return this.run(true, start, end);
  }
  private async run(rewarded: boolean, start: () => void, end: () => void): Promise<boolean> {
    if (this.active || !this.available || !this.deps.foreground()) return false;
    this.active = true;
    try {
      start();
      const requestId = rewarded ? this.deps.requestId() : '';
      if (rewarded && !requestId) return false;
      // The SDK promise covers dismissal. Do not race it with a short loading timer.
      const result = rewarded
        ? await this.deps.sdk.showRewardedAsync({ placementId: this.deps.ids.rewarded, requestId })
        : await this.deps.sdk.showInterstitialAsync({ placementId: this.deps.ids.interstitial });
      if (['completed', 'rewarded', 'dismissed'].includes(result.status) || result.reason === 'timeout') {
        this.deps.recordExposure(this.now());
      }
      if (!rewarded || result.status !== 'rewarded' || result.requestId !== requestId) return false;
      const deadline = this.now() + (this.deps.rewardWaitMs ?? 30_000);
      do {
        const receipt = await bounded(this.deps.sdk.getRewardStatusAsync(requestId), Math.max(1, deadline - this.now()));
        if (receipt.requestId !== requestId || this.now() > deadline) return false;
        if (receipt.status === 'received') return true;
        if (receipt.status !== 'not_received') return false;
        if (this.now() >= deadline) return false;
        await new Promise(resolve => setTimeout(resolve, Math.min(this.deps.pollMs ?? 2000, deadline - this.now())));
      } while (this.now() < deadline);
      return false;
    } catch { return false; }
    finally { this.active = false; end(); }
  }
}
