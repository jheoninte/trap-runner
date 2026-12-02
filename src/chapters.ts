// 4 chapters x 5 levels. Each chapter swaps the backdrop palette (and is named on the menu).
export const LEVELS_PER_CHAPTER = 5;

export interface Palette {
  top: string; mid: string; bottom: string;
  /** soft corner glows, as rgba() strings */
  glowA: string; glowB: string;
  /** accent used for the chapter label / card border on the menu */
  accent: number;
}

export const CHAPTERS: Palette[] = [
  // 1  Betrayal of the Floor: sand / charcoal / red
  { top: '#17110d', mid: '#2a1c15', bottom: '#40201b', glowA: 'rgba(244,235,208,0.10)', glowB: 'rgba(230,57,70,0.20)', accent: 0xe63946 },
  // 2  Spikes & Ceilings: mint / navy / coral
  { top: '#08142a', mid: '#10264a', bottom: '#1d3557', glowA: 'rgba(224,242,241,0.12)', glowB: 'rgba(255,89,94,0.18)', accent: 0xff595e },
  // 3  Exit Rebellion: lavender / purple / yellow
  { top: '#16062c', mid: '#2a0b50', bottom: '#3b0764', glowA: 'rgba(243,232,255,0.12)', glowB: 'rgba(250,204,21,0.16)', accent: 0xfacc15 },
  // 4  Dissonance & Finale: sunset orange / black / white
  { top: '#080808', mid: '#1a1109', bottom: '#2b1707', glowA: 'rgba(255,237,213,0.10)', glowB: 'rgba(255,140,50,0.22)', accent: 0xff9a3c },
];

export function chapterOf(levelIndex: number): number {
  return Math.min(CHAPTERS.length - 1, Math.floor(levelIndex / LEVELS_PER_CHAPTER));
}
