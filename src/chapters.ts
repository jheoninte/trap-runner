// 4 chapters x 5 levels. Each chapter swaps the backdrop palette (and is named on the menu).
export const LEVELS_PER_CHAPTER = 5;

export interface Palette {
  top: string; mid: string; bottom: string;
  /** soft corner glows, as rgba() strings */
  glowA: string; glowB: string;
  /** accent used for the chapter label / card border on the menu */
  accent: number;
}

// A consistent subterranean palette; chapter hues change only the distant atmosphere.
export const CHAPTERS: Palette[] = [
  { top: '#040923', mid: '#0c1748', bottom: '#253d89', glowA: 'rgba(40,139,255,0.12)', glowB: 'rgba(108,55,197,0.10)', accent: 0x62e6ff },
  { top: '#040d25', mid: '#0b2046', bottom: '#20547a', glowA: 'rgba(30,183,221,0.12)', glowB: 'rgba(58,80,185,0.10)', accent: 0x7de8ed },
  { top: '#090724', mid: '#191344', bottom: '#39317f', glowA: 'rgba(120,65,224,0.12)', glowB: 'rgba(45,99,210,0.10)', accent: 0xc6a0ff },
  { top: '#070922', mid: '#121a46', bottom: '#303874', glowA: 'rgba(95,85,219,0.12)', glowB: 'rgba(207,130,63,0.08)', accent: 0xffca7b },
];

export function chapterOf(levelIndex: number): number {
  return Math.min(CHAPTERS.length - 1, Math.floor(levelIndex / LEVELS_PER_CHAPTER));
}
