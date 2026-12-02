import type { Lang } from './levels';

export interface SaveData {
  unlocked: number;                 // highest unlocked level index (0-based)
  bestDeaths: Record<number, number>;
  bestTime: Record<number, number>;
  muted: boolean;
  lang?: Lang;
}

const KEY = 'neon-trickster.v1';
const mem: SaveData = { unlocked: 0, bestDeaths: {}, bestTime: {}, muted: false };

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...mem, ...JSON.parse(raw) };
  } catch { /* storage may be blocked in iframes */ }
  return { ...mem };
}

export const save: SaveData = load();

export function persist(): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ }
}
