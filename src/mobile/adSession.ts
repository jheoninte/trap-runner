/** A reward can be delivered only after its full-screen ad has closed. */
export class AdSession {
  private earned = false;
  private ended = false;
  private resolve!: (earned: boolean) => void;
  readonly result = new Promise<boolean>(resolve => { this.resolve = resolve; });
  reward(): void { if (!this.ended) this.earned = true; }
  dismiss(): void { this.finish(this.earned); }
  fail(): void { this.finish(false); }
  private finish(reward: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.resolve(reward);
  }
}
