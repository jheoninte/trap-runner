"""Run after review-typography.mjs; audit real localized copy against bundled cmaps."""
from pathlib import Path
import hashlib
import json
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
fonts = ROOT / 'public/fonts'
corpus = json.loads((ROOT / 'artifacts/typography-review/corpus.json').read_text(encoding='utf-8'))
manifest = json.loads((fonts / 'SOURCES.json').read_text(encoding='utf-8'))
for entry in manifest['fonts']:
    assert hashlib.sha256((fonts / entry['file']).read_bytes()).hexdigest() == entry['sha256']
    assert 'SIL OPEN FONT LICENSE' in (fonts / entry['license']).read_text(encoding='utf-8')

regions = {'ko':'round-kr', 'ja':'round-jp', 'zh':'round-sc', 'zh-TW':'round-tc', 'th':'thai', 'hi':'deva'}
def cmap(filename):
    return set(TTFont(fonts / filename).getBestCmap())

for locale, copy in corpus.items():
    for suffix in ['', '-bold']:
        coverage = cmap(f'nunito{suffix}.woff2')
        if locale in regions:
            coverage |= cmap(f'{regions[locale]}{suffix}.woff2')
        required = {ord(c) for c in copy if not c.isspace()}
        missing = required - coverage
        assert not missing, f'{locale}{suffix}: missing ' + ''.join(chr(n) for n in sorted(missing))
    print(locale + ': body + display coverage PASS')

for suffix in ['', '-bold']:
    face = TTFont(fonts / f'nunito{suffix}.woff2')
    widths = [face['hmtx'].metrics[face.getBestCmap()[ord(str(i))]][0] for i in range(10)]
    assert len(set(widths)) == 1, f'Unequal numeric advances: {widths}'
print('PASS: source/output hashes, exported OFL texts, all localized glyphs, fixed-width UI numerals.')
