/** Only cleared-level transitions qualify. Death, retry, resume and menu never count. */
export class AdPolicy {
  private clears = 0;
  private lastShown: number;
  constructor(private readonly started = Date.now(), private readonly interval = 180_000) {
    this.lastShown = started;
  }
  cleared(): void { this.clears++; }
  eligible(now: number, owns: boolean, entitlementReady: boolean): boolean {
    return entitlementReady && !owns && this.clears >= 3
      && now - this.started >= this.interval && now - this.lastShown >= this.interval;
  }
  shown(now: number): void { this.clears = 0; this.lastShown = now; }
  rewarded(now: number): void { this.shown(now); }
}
