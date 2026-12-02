// Thin, defensive wrapper around the Poki SDK. Works (as a no-op) when the SDK is missing or blocked.
/* eslint-disable @typescript-eslint/no-explicit-any */
declare global { interface Window { PokiSDK?: any } }

class Poki {
  private playing = false;
  private inBreak = false;

  get adActive(): boolean { return this.inBreak; }
  /** Poki decides how often ads actually run; we only ever ask at natural stops, and never while one is already showing. */
  get canBreak(): boolean { return !this.inBreak; }

  async init(): Promise<void> {
    const sdk = window.PokiSDK;
    if (!sdk) return;
    try {
      await Promise.race([sdk.init(), new Promise((res) => setTimeout(res, 5000))]);
    } catch { /* ad-blocked or offline: the game must still run */ }
  }

  loadingFinished(): void {
    try { window.PokiSDK?.gameLoadingFinished(); } catch { /* ignore */ }
  }

  /** Call when the player actually starts / resumes playing. Never fires twice in a row or during ads. */
  gameplayStart(): void {
    if (this.playing || this.inBreak) return;
    this.playing = true;
    try { window.PokiSDK?.gameplayStart(); } catch { /* ignore */ }
  }

  /** Call on death, pause, menu, level end, or any interruption. */
  gameplayStop(): void {
    if (!this.playing || this.inBreak) return;
    this.playing = false;
    try { window.PokiSDK?.gameplayStop(); } catch { /* ignore */ }
  }

  async commercialBreak(onStart: () => void, onEnd: () => void): Promise<void> {
    const sdk = window.PokiSDK;
    if (!sdk || !this.canBreak) return;
    this.gameplayStop();
    this.inBreak = true;
    try {
      await sdk.commercialBreak(() => onStart());
    } catch { /* ignore */ }
    this.inBreak = false;
    onEnd();
  }

  /** Resolves true when the player should be rewarded. */
  async rewardedBreak(onStart: () => void, onEnd: () => void): Promise<boolean> {
    const sdk = window.PokiSDK;
    if (!sdk || this.inBreak) return false;
    this.gameplayStop();
    this.inBreak = true;
    let ok = false;
    try {
      ok = !!(await sdk.rewardedBreak({ size: 'small', onStart: () => onStart() }));
    } catch { /* ignore */ }
    this.inBreak = false;
    onEnd();
    return ok;
  }
}

export const poki = new Poki();
