import { bounded } from './bounded';

type Orientation = 'landscape' | 'portrait';
export interface TossScreen {
  setOrientation: ((options: { type: Orientation }) => Promise<void>) & { isSupported(): boolean };
  close(): Promise<void>;
}

/** The host owns rotation; CSS orientation queries cannot unlock a portrait WebView. */
export function createTossOrientation(screen: TossScreen) {
  let current: Orientation | undefined;
  let queue = Promise.resolve();
  const set = (type: Orientation) => {
    const request = queue.catch(() => {}).then(async () => {
      if (current === type) return;
      await bounded(screen.setOrientation({ type }));
      current = type;
    });
    queue = request;
    return request;
  };
  return {
    async enter() {
      if (!screen.setOrientation.isSupported()) throw new Error('toss_orientation_unsupported');
      await set('landscape');
    },
    async leave() { await set('portrait').catch(() => {}); },
    async close() {
      // An unsuccessful restore must not prevent leaving the mini app.
      await this.leave();
      try { await screen.close(); }
      catch (error) { await this.enter().catch(() => {}); throw error; }
    },
  };
}
