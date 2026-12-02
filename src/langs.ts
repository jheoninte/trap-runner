/** Supported UI languages. `pt` is Brazilian Portuguese, `zh` is Simplified Chinese. */
export const LANGS = ['en', 'fr', 'it', 'de', 'es', 'tr', 'pt', 'ru', 'zh', 'ja', 'ko'] as const;
export type Lang = (typeof LANGS)[number];

/** Short labels for the language button. */
export const LANG_LABEL: Record<Lang, string> = {
  en: 'EN', fr: 'FR', it: 'IT', de: 'DE', es: 'ES', tr: 'TR', pt: 'PT', ru: 'RU', zh: '中文', ja: '日本語', ko: '한국어',
};

/** Pick a language from a BCP-47 tag such as "pt-BR" or "zh-CN"; falls back to English. */
export function langFromTag(tag: string): Lang {
  const n = (tag || 'en').toLowerCase();
  const base = n.split('-')[0];
  return (LANGS as readonly string[]).includes(base) ? (base as Lang) : 'en';
}
