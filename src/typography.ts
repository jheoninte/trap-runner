import type { Lang } from './langs';

export function fontStack(language: Lang): string {
  const cjk = language === 'ko' ? 'Neon KR' : language === 'ja' ? 'Neon JP'
    : language === 'zh-TW' ? 'Neon TC' : 'Neon SC';
  return `"Space Grotesk","${cjk}","Neon KR","Neon JP","Neon SC","Neon TC",sans-serif`;
}

/** Preload all adopted subsets, including the native names in the language picker. */
export async function loadFonts(): Promise<void> {
  await Promise.all(['Space Grotesk', 'Neon KR', 'Neon JP', 'Neon SC', 'Neon TC'].map(async family => {
    try { await document.fonts.load(`600 24px "${family}"`); } catch { /* System fallback keeps startup usable. */ }
  }));
}
