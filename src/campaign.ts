import names from './locales/campaign.json';
import type { Lang } from './langs';
import manifest from './content-manifest.json';

export const LAUNCH_LEVEL_COUNT = manifest.expectedActiveLevels;
export const CAMPAIGN_PAGE_SIZE = 20;
/** Source themes ordered into movement, goals/rhythm, reversals and combinations. */
export const CHAPTER_THEME_ORDER=manifest.chapterThemes;
export const CAMPAIGN_ORDER=CHAPTER_THEME_ORDER.slice(0,16);
export function expansionChapterName(chapter: number, lang: Lang): string {
  return names[lang][CHAPTER_THEME_ORDER[chapter-4]??CAMPAIGN_ORDER[(chapter-4)%CAMPAIGN_ORDER.length]] ?? '';
}

/** Offline design catalogue axes. Slots are proposals, never auto-shipped levels. */
export const SPATIAL_PROFILES = ['wide-landings', 'offset-ledges', 'split-level', 'return-spur'] as const;
export const ENCOUNTER_PACKS = ['precision', 'momentum', 'timing', 'route-memory', 'mixed-mastery'] as const;
