export const AD_COOLDOWN_MS = 90_000;
export const FIRST_AD_LEVEL = 6;

/** Stage numbers are 1-based. All fullscreen formats share a persisted cooldown. */
export class AdPolicy {
  constructor(private readonly lastExposure: () => number | undefined = () => undefined,
    private readonly interval = AD_COOLDOWN_MS) {}

  eligible(now: number, completedLevel: number, owns: boolean, entitlementReady: boolean): boolean {
    return Number.isInteger(completedLevel) && completedLevel >= FIRST_AD_LEVEL
      && this.allowed(now, owns, entitlementReady);
  }

  appOpenEligible(now: number, highestUnlockedLevel: number, owns: boolean, entitlementReady: boolean): boolean {
    return Number.isInteger(highestUnlockedLevel) && highestUnlockedLevel >= FIRST_AD_LEVEL
      && this.allowed(now, owns, entitlementReady);
  }

  private allowed(now: number, owns: boolean, entitlementReady: boolean): boolean {
    if (owns || !entitlementReady) return false;
    const last = this.lastExposure();
    return last === undefined || !Number.isFinite(last) || now - last >= this.interval;
  }
}
