// Build-time replacements: no ad, billing, analytics, external browser or sharing SDK.
const nothing = async (..._args: unknown[]): Promise<void> => {};
const unavailable = async (..._args: unknown[]): Promise<boolean> => false;
export const nativeAds = { active: false, appOpen: nothing, interstitial: nothing, rewarded: unavailable, privacy: unavailable };
export const purchases = { owned: true, ready: true, busy: false, displayPrice: '', init: nothing, refresh: nothing,
  loadProduct: unavailable, buy: async () => 'unavailable', restore: async () => 'unavailable' };
export const analytics = { init: nothing, setEnabled: unavailable, event: (..._args: unknown[]) => {} };
export const gameCenter = { supported: false, sync: nothing, open: unavailable };
export const Browser = { open: nothing };
export const clip = { supported: false, has: false, start: (..._args: unknown[]) => {}, pause: () => {}, resume: () => {},
  stop: nothing, save: async (..._args: unknown[]) => 'fail' };
