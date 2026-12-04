import {mkdirSync,writeFileSync} from 'node:fs';
import {LANGS} from '../src/langs';
import {t,TEXT_KEYS} from '../src/i18n';
import {LEVELS,UPCOMING_LEVELS} from '../src/levels';
import {expansionChapterName} from '../src/campaign';
const corpus=Object.fromEntries(LANGS.map(locale=>[locale,[
  ...TEXT_KEYS.map(key=>t(key,locale)),
  ...[...LEVELS,...UPCOMING_LEVELS].flatMap(l=>[l.name[locale],l.hint[locale]]),
  ...Array.from({length:16},(_,i)=>expansionChapterName(i+4,locale)),
  '0123456789 + / … Game Center',
].join('\n')]));
mkdirSync('artifacts/typography-review',{recursive:true});
writeFileSync('artifacts/typography-review/corpus.json',JSON.stringify(corpus,null,2));
console.log('Exported UI, 110 level names/hints and chapter labels for all 19 locales.');
