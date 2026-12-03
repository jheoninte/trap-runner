"""Fetch official OFL fonts and bundle weight 600 subsets for the game's shipped copy.

Requires: fonttools brotli. Run again when adding UI text or level names.
Sources and exact upstream revisions are recorded in public/fonts/SOURCES.json.
"""
from pathlib import Path
import hashlib
import json
import tempfile
from urllib.request import urlopen, Request
from urllib.parse import quote
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'fonts'
OUT.mkdir(parents=True, exist_ok=True)
FONTS = [
    ('spacegrotesk', 'SpaceGrotesk[wght].ttf', 'space-grotesk'),
    ('notosanskr', 'NotoSansKR[wght].ttf', 'noto-sans-kr'),
    ('notosansjp', 'NotoSansJP[wght].ttf', 'noto-sans-jp'),
    ('notosanssc', 'NotoSansSC[wght].ttf', 'noto-sans-sc'),
    ('notosanstc', 'NotoSansTC[wght].ttf', 'noto-sans-tc'),
]

def fetch(url):
    with urlopen(Request(url, headers={'User-Agent': 'NeonTrickster-font-packaging'}), timeout=120) as response:
        return response.read()

manifest_path = OUT / 'SOURCES.json'
if manifest_path.exists():
    revision = json.loads(manifest_path.read_text())['revision']
else:
    # Pin the adopted upstream snapshot; no API quota is required to reproduce it.
    revision = '659809eda7ec80537c26fcc286990c183a71dab0'
text = ''.join(chr(i) for i in range(32, 591)) + ''.join(chr(i) for i in range(0x400, 0x500))
for source in (ROOT / 'src').rglob('*'):
    if source.suffix in ('.ts', '.json', '.css'):
        text += source.read_text(encoding='utf-8')
text += 'Interest LLC. & Comino Inc. All Rights Reserved. ✓ × → ← ↑ ↓ ★ …'
manifest = {'repository': 'https://github.com/google/fonts', 'revision': revision, 'weight': 600, 'fonts': []}
cache = Path(tempfile.gettempdir()) / 'neon-font-sources' / revision
cache.mkdir(parents=True, exist_ok=True)
for folder, filename, target in FONTS:
    base = f'https://raw.githubusercontent.com/google/fonts/{revision}/ofl/{folder}/'
    cached = cache / filename
    if not cached.exists():
        cached.write_bytes(fetch(base + quote(filename)))
    license_path = OUT / f'{target}-OFL.txt'
    if not license_path.exists():
        license_path.write_bytes(fetch(base + 'OFL.txt'))
    font = TTFont(cached)
    font = instantiateVariableFont(font, {'wght': 600}, inplace=True)
    options = subset.Options()
    options.flavor = 'woff2'
    sub = subset.Subsetter(options=options)
    sub.populate(text=text)
    sub.subset(font)
    font.flavor = 'woff2'
    dest = OUT / f'{target}.woff2'
    font.save(dest)
    manifest['fonts'].append({'file': dest.name, 'source': base + quote(filename),
                              'license': f'{target}-OFL.txt', 'sha256': hashlib.sha256(dest.read_bytes()).hexdigest()})
    print(f'{dest.name}: {dest.stat().st_size:,} bytes', flush=True)
manifest_path.write_text(json.dumps(manifest, indent=2) + '\n')
