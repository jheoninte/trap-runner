import type { Lang } from './langs';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { distribution } from './distribution/profile';
import { distributionStorage } from './distribution/storage';

export interface SaveData {
  unlocked: number;                 // highest unlocked level index (0-based)
  bestDeaths: Record<number, number>;
  bestTime: Record<number, number>;
  muted: boolean;
  hapticsEnabled?: boolean;
  sceneryMotion?: boolean;
  controlsIntroduced?: boolean;
  lang?: Lang;
  analyticsConsent?: boolean;
  lastAdExposureAt?: number;        // persisted at presentation and close; all fullscreen formats
  gameCenter?: { earned?: string[] }; // local achievement facts; no Apple account identifiers
}

const KEY = distribution.saveKey;
const mem: SaveData = { unlocked: 0, bestDeaths: {}, bestTime: {}, muted: false };

function load(): SaveData {
  try {
    const raw = (distributionStorage() ?? localStorage).getItem(KEY);
    if (raw) return { ...mem, ...JSON.parse(raw) };
  } catch { /* storage may be blocked in iframes */ }
  return { ...mem, ...(distribution.defaultLanguage ? { lang: distribution.defaultLanguage as Lang } : {}) };
}

export const save: SaveData = load();

let pending = Promise.resolve();
export async function hydrateSave(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) Object.assign(save, JSON.parse(value));
    else await Preferences.set({ key: KEY, value: JSON.stringify(save) });
  } catch { /* Retain the local save when native storage is unavailable. */ }
}

export function persist(): void {
  const value = JSON.stringify(save);
  try { (distributionStorage() ?? localStorage).setItem(KEY, value); } catch { /* ignore */ }
  if (Capacitor.isNativePlatform()) {
    pending = pending.catch(() => {}).then(() => Preferences.set({ key: KEY, value }));
    void pending.catch(() => {});
  }
}
