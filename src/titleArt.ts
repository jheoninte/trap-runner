import type { Lang } from './langs';

/** Only supplied localized artwork belongs here; all other UI languages use English. */
const LOGOS: Partial<Record<Lang, string>> = {
  en: 'title-logo-en', ko: 'title-logo-ko', ja: 'title-logo-ja', zh: 'title-logo-zh',
};

export const TITLE_ART = {
  'title-logo-en': 'logo-en.webp',
  'title-logo-ko': 'logo-ko.webp',
  'title-logo-ja': 'logo-ja.webp',
  'title-logo-zh': 'logo-zh.webp',
  'title-chamber': 'chamber.webp',
  'title-robot': 'robot.webp',
} as const;

export function titleLogo(language: Lang): string {
  return LOGOS[language] ?? 'title-logo-en';
}
