import { langFromTag, type Lang } from './langs';

export type TextRole = 'heading' | 'info' | 'numeric' | 'emphasis';
const REGIONAL: Partial<Record<Lang, string>> = {
  ko: 'Neon Round KR', ja: 'Neon Round JP', zh: 'Neon Round SC', 'zh-TW': 'Neon Round TC',
  th: 'Neon Thai', hi: 'Neon Deva',
};
export const TYPE = {
  infoWeight: '600', displayWeight: '800', ink: '#101a35',
  outline: (size: number) => size >= 32 ? Math.min(3, size / 24) : 0,
} as const;

export function fontStack(language: Lang, role: TextRole = 'info'): string {
  const display = role === 'heading' || role === 'emphasis';
  const cjk = REGIONAL[language] || 'Neon Round SC';
  return `${display ? '"Neon Display",' : ''}"Neon UI","${cjk}","Neon Round KR","Neon Round JP","Neon Round SC","Neon Round TC",sans-serif`;
}

/** Load real weights before Phaser measures and rasterizes text. */
export async function loadFonts(language: Lang = langFromTag(document.documentElement.lang || navigator.language)): Promise<void> {
  const regional = REGIONAL[language];
  const families = ['Neon Display', 'Neon UI', ...(regional ? [regional] : [])];
  await Promise.all(families.flatMap(family => ['600', '800'].map(async weight => {
    try { await document.fonts.load(`${weight} 24px "${family}"`); } catch { /* Bounded startup retains system fallback. */ }
  })));
}
