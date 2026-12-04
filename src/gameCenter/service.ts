export interface GameCenterPort {
  authenticate(options: { interactive: boolean }): Promise<{ authenticated: boolean }>;
  report(options: { achievements: { id: string; percent: number }[] }): Promise<void>;
  showAchievements(): Promise<void>;
}
/** No account IDs or acknowledgements are persisted; the native adapter merges server progress. */
export class GameCenterService {
  private syncing?: Promise<void>;
  private dirty = false;
  private showing = false;
  constructor(readonly supported: boolean, private readonly port: GameCenterPort, private readonly progress: () => {id:string;percent:number}[]) {}
  sync(): Promise<void> {
    if (!this.supported) return Promise.resolve();
    this.dirty = true;
    if (this.syncing) return this.syncing;
    this.syncing = this.drain().finally(() => { this.syncing = undefined; });
    return this.syncing;
  }
  private async drain(): Promise<void> {
    do {
      this.dirty = false;
      try { await this.flush(); } catch { /* The full local ledger retries next time. */ }
    } while (this.dirty);
  }
  private async flush(): Promise<void> {
    const auth = await this.port.authenticate({ interactive: false });
    if (auth.authenticated) await this.port.report({ achievements: this.progress().filter(a => a.percent > 0) });
  }
  async open(): Promise<boolean> {
    if (!this.supported || this.showing) return false;
    this.showing = true;
    try {
      if (!(await this.port.authenticate({ interactive: true })).authenticated) return false;
      // A transient sync failure must not prevent opening Apple's achievements UI.
      await this.sync();
      await this.port.showAchievements();
      return true;
    } catch { return false; }
    finally { this.showing = false; }
  }
}
