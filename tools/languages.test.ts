import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, LANG_NAME, LANG_LABEL, langFromTag } from '../src/langs';
import { t, TEXT_KEYS } from '../src/i18n';
import { LEVELS } from '../src/levels';

test('all 19 requested languages have complete copy, placeholders and stage names', () => {
  assert.equal(LANGS.length, 19);
  for (const locale of LANGS) {
    assert(LANG_NAME[locale] && LANG_LABEL[locale]);
    for (const key of TEXT_KEYS) {
      const value = t(key, locale);
      assert.equal(typeof value, 'string', `${locale}.${key}`);
      assert(value.trim(), `${locale}.${key} is empty`);
      const placeholders = (copy: string) => [...copy.matchAll(/\{\w+\}/g)].map(m => m[0]).sort();
      assert.deepEqual(placeholders(value), placeholders(t(key, 'en')), `${locale}.${key} placeholders`);
    }
    assert(LEVELS.every(level => level.name[locale]?.trim()), `${locale} stage names`);
    if (['id','th','cs','hi','vi','pl','ms'].includes(locale)) {
      for (const key of ['gameLanguage','languageDescription','startHint','complete','storeUnavailable'] as const)
        assert.notEqual(t(key, locale), t(key, 'en'), `${locale}.${key} must be translated`);
    }
  }
});

test('regional and legacy device language tags resolve to the supported text language', () => {
  for (const locale of LANGS.filter(l => l !== 'zh-TW')) assert.equal(langFromTag(locale + '-XX'), locale);
  for (const tag of ['zh-Hant','zh-TW','zh-HK','zh-Hant-HK']) assert.equal(langFromTag(tag), 'zh-TW');
  assert.equal(langFromTag('in-ID'), 'id');
  assert.equal(langFromTag('xx-XX'), 'en');
});
