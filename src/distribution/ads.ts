import type { RewardPlacement } from '../mobile/config';

export interface DistributionAds {
  readonly active: boolean;
  readonly available: boolean;
  readonly failureReason?: string;
  interstitial(level: number, start: () => void, end: () => void): Promise<void>;
  rewarded(placement: RewardPlacement, start: () => void, end: () => void): Promise<boolean>;
}
export let distributionAds: DistributionAds | undefined;
export function installDistributionAds(ads: DistributionAds): void { distributionAds = ads; }
