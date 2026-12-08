import { AdPolicy } from '../mobile/adPolicy';
import type { RewardPlacement } from '../mobile/config';
import type { DistributionAds } from './ads';

type Kind = 'interstitial' | RewardPlacement;
type Event = { type: string };
type Bridge = ((args: { options: { adGroupId: string }; onEvent(event: Event): void; onError(error: Error): void }) => (() => void)) & { isSupported(): boolean };
export interface TossAdsDependencies {
  load: Bridge;
  show: Bridge;
  ids: Record<Kind, string>;
  foreground(): boolean;
  lastExposure(): number | undefined;
  recordExposure(now: number): void;
  now?: () => number;
  loadTimeoutMs?: number;
  requestTimeoutMs?: number;
  showTimeoutMs?: number;
}

// SDK cleanup is best-effort; a host exception must never strand a waiter.
const cleanup = (stop?: () => void) => { try { stop?.(); } catch { /* host cleanup failure */ } };

/** Fullscreen SDK callbacks own the lock through dismissal; only earned + dismissed grants a reward. */
export class TossAds implements DistributionAds {
  active = false;
  private ready = new Map<string, number>();
  private loading = new Map<string, Promise<boolean>>();
  private loadTail: Promise<void> = Promise.resolve();
  private now: () => number;
  private policy: AdPolicy;
  constructor(private deps: TossAdsDependencies) {
    this.now = deps.now ?? Date.now;
    this.policy = new AdPolicy(deps.lastExposure);
  }
  get available(): boolean {
    try { return Object.values(this.deps.ids).every(Boolean) && this.deps.load.isSupported() && this.deps.show.isSupported(); }
    catch { return false; }
  }
  preloadAll(): void { for (const kind of Object.keys(this.deps.ids) as Kind[]) void this.preload(kind); }
  private preload(kind: Kind): Promise<boolean> {
    if (!this.available) return Promise.resolve(false);
    const id = this.deps.ids[kind];
    const loaded = this.ready.get(id);
    if (loaded !== undefined && this.now() - loaded < 45 * 60_000) return Promise.resolve(true);
    this.ready.delete(id);
    const pending = this.loading.get(id); if (pending) return pending;
    // Older hosts can lose callbacks if different groups load concurrently.
    // Test placements may share one group, so cache and consume by SDK group ID.
    const task = this.loadTail.then(() => new Promise<boolean>(resolve => {
      let done = false, stop: (() => void) | undefined;
      const finish = (ok: boolean) => {
        if (done) return; done = true; clearTimeout(timer); cleanup(stop);
        if (ok) this.ready.set(id, this.now()); resolve(ok);
      };
      const timer = setTimeout(() => finish(false), this.deps.loadTimeoutMs ?? 65_000);
      try {
        stop = this.deps.load({ options: { adGroupId: id },
          onEvent: event => { if (event.type === 'loaded') finish(true); }, onError: () => finish(false) });
        if (done) cleanup(stop);
      } catch { finish(false); }
    })).finally(() => this.loading.delete(id));
    this.loading.set(id, task);
    this.loadTail = task.then(() => {});
    return task;
  }
  async interstitial(level: number, start: () => void, end: () => void): Promise<void> {
    if (!this.policy.eligible(this.now(), level, false, true)) return;
    await this.run('interstitial', start, end, () => this.policy.eligible(this.now(), level, false, true));
  }
  rewarded(placement: RewardPlacement, start: () => void, end: () => void): Promise<boolean> {
    return this.run(placement, start, end, () => true);
  }
  private async run(kind: Kind, start: () => void, end: () => void, allowed: () => boolean): Promise<boolean> {
    if (this.active || !this.available || !this.deps.foreground() || !allowed()) return false;
    this.active = true;
    let started = false, consumed = false;
    try {
      // Bound the *whole* foreground wait, including queued background loads.
      // Keep the SDK's longer load alive for a later explicit retry. A late
      // callback may fill the cache but cannot show an ad after this request ends.
      let waitTimer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<boolean>(resolve => {
        waitTimer = setTimeout(() => resolve(false), this.deps.requestTimeoutMs ?? 12_000);
      });
      let loaded: boolean;
      try { loaded = await Promise.race([this.preload(kind), timeout]); }
      finally { clearTimeout(waitTimer); }
      if (!loaded || !this.deps.foreground() || !allowed()) return false;
      this.ready.delete(this.deps.ids[kind]);
      consumed = true;
      started = true; start();
      return await new Promise<boolean>(resolve => {
        let done = false, earned = false, exposed = false, stop: (() => void) | undefined;
        const finish = (ok: boolean) => {
          if (done) return; done = true; clearTimeout(timer); cleanup(stop); resolve(ok && earned && kind !== 'interstitial');
        };
        // Only bounds a failed request to present. Once shown, never resume the game under an open ad.
        const timer = setTimeout(() => finish(false), this.deps.showTimeoutMs ?? 15_000);
        try {
          stop = this.deps.show({ options: { adGroupId: this.deps.ids[kind] }, onEvent: event => {
            if (done) return;
            if (event.type === 'show' || event.type === 'impression') {
              clearTimeout(timer);
              if (!exposed) { exposed = true; this.deps.recordExposure(this.now()); }
            }
            if (event.type === 'userEarnedReward' && kind !== 'interstitial') earned = true;
            if (event.type === 'dismissed') finish(true);
            if (event.type === 'failedToShow') finish(false);
          }, onError: () => finish(false) });
          if (done) cleanup(stop);
        } catch { finish(false); }
      });
    } finally {
      this.active = false;
      if (started) end();
      if (consumed) void this.preload(kind);
    }
  }
}
