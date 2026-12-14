import { AdPolicy } from '../mobile/adPolicy';
import type { RewardPlacement } from '../mobile/config';
import type { DistributionAds } from './ads';

export type LineAdKind = 'interstitial' | RewardPlacement;
export interface LineAdSlot { id: string; events: EventTarget; remove(): void }
export interface LineAdsDependencies {
  ids: Record<LineAdKind, string>;
  foreground(): boolean;
  consent(placement: RewardPlacement): boolean | Promise<boolean>;
  load(): Promise<void>;
  createSlot(id: string): LineAdSlot;
  request(ds: string, parent: string): void;
  lastExposure(): number | undefined;
  recordExposure(now: number): void;
  now?: () => number;
}

/** Official YADS DOM events own the fullscreen lock; dismissal alone never earns a reward. */
export class LineAds implements DistributionAds {
  active = false;
  failureReason?: string;
  private sequence = 0;
  private now: () => number;
  private policy: AdPolicy;
  constructor(private deps: LineAdsDependencies) {
    this.now = deps.now ?? Date.now;
    this.policy = new AdPolicy(deps.lastExposure);
  }
  get available(): boolean { return Object.values(this.deps.ids).every(Boolean); }
  async interstitial(level: number, start: () => void, end: () => void): Promise<void> {
    const allowed = () => this.policy.eligible(this.now(), level, false, true);
    if (allowed()) await this.run('interstitial', start, end, allowed);
  }
  rewarded(placement: RewardPlacement, start: () => void, end: () => void): Promise<boolean> {
    return this.run(placement, start, end, () => true);
  }
  private async run(kind: LineAdKind, start: () => void, end: () => void, allowed: () => boolean): Promise<boolean> {
    if (this.active) return false;
    this.failureReason = undefined;
    if (!this.available) { this.failureReason = 'not_configured'; return false; }
    if (!this.deps.foreground()) { this.failureReason = 'offline_or_background'; return false; }
    if (!allowed()) return false;
    this.active = true;
    let started = false;
    try {
      started = true; start();
      if (kind !== 'interstitial' && !await this.deps.consent(kind)) {
        this.failureReason = 'consent_cancelled'; return false;
      }
      try { await this.deps.load(); } // Bounded BEFORE any ad task can be enqueued.
      catch { this.failureReason = 'sdk_load_failed'; return false; }
      if (!this.deps.foreground()) { this.failureReason = 'offline_or_background'; return false; }
      if (!allowed()) return false;
      const ds = this.deps.ids[kind];
      const slot = this.deps.createSlot(`yads${ds}_${++this.sequence}`);
      return await new Promise<boolean>(resolve => {
        let done = false, earned = false;
        const finish = (ok: boolean) => {
          if (done) return;
          done = true;
          for (const [name, handler] of listeners) slot.events.removeEventListener(name, handler);
          slot.remove();
          resolve(ok && earned && kind !== 'interstitial');
        };
        const listeners: [string, EventListener][] = [
          ['noFill', () => { this.failureReason = 'noFill'; finish(false); }],
          ['noAd', event => {
            const code = (event as CustomEvent<{ code?: number }>).detail?.code;
            this.failureReason = code === 1 || code === 2 ? `noAd:${code}` : 'noAd';
            finish(false);
          }],
          ['rewardAdGranted', () => { if (!done && kind !== 'interstitial') earned = true; }],
          ['adClosed', () => {
            if (kind !== 'interstitial' && !earned) this.failureReason = 'closed_without_reward';
            finish(true);
          }],
        ];
        for (const [name, handler] of listeners) slot.events.addEventListener(name, handler);
        try {
          // No public shown/cancel API exists. Never time out a task and resume under a live ad.
          // Conservatively reserve the shared cooldown at request time (including no-fill).
          this.deps.recordExposure(this.now());
          this.deps.request(ds, slot.id);
        } catch { this.failureReason = 'request_failed'; finish(false); }
      });
    } catch { this.failureReason = 'request_failed'; return false; }
    finally { this.active = false; if (started) end(); }
  }
}
