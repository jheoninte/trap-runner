"""Package adopted rounded faces. Requires fonttools, brotli and py7zr.
Run after changing shipped copy: python tools/prepare-fonts.py.
Sources are fetched over verified HTTPS and cached under ignored artifacts/font-sources.
"""
from pathlib import Path
import hashlib, json, os, subprocess, zipfile
from urllib.request import urlopen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/fonts'
CACHE = ROOT / 'artifacts/font-sources/downloads'
CACHE.mkdir(parents=True, exist_ok=True)
REV = '659809eda7ec80537c26fcc286990c183a71dab0'
GF = f'https://raw.githubusercontent.com/google/fonts/{REV}/ofl'
TW = 'https://raw.githubusercontent.com/ButTaiwan/gensen-font/d347d3fffcb45e08857052433a0b432ed4f7ace8'
CN = 'https://github.com/CyanoHao/Resource-Han-Rounded/releases/download/v1.910/RHR-CFF2-CN-1.910.7z'
KR = 'https://hangeul.naver.com/hangeul_static/webfont/zips/nanum-square-round.zip'

def fetch(url, filename):
    dest = CACHE / filename
    if not dest.exists():
        if os.name == 'nt':
            # Use the Windows certificate store, including the configured corporate root.
            subprocess.run(['powershell.exe', '-NoProfile', '-Command',
                f"$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing -Uri '{url}' -OutFile '{dest}'"], check=True)
        else:
            dest.write_bytes(urlopen(url, timeout=120).read())
    return dest

# Extract only the chosen weights, not the full distribution.
with zipfile.ZipFile(fetch(KR, 'nanum.zip')) as archive:
    for weight in ['B', 'EB']:
        (CACHE / f'kr-{weight}.ttf').write_bytes(archive.read(f'NanumSquareRound{weight}.ttf'))
cn_source = CACHE / 'ResourceHanRoundedCN-VF.otf'
if not cn_source.exists():
    import py7zr
    with py7zr.SevenZipFile(fetch(CN, 'rhr.7z')) as archive:
        archive.extract(path=CACHE, targets=['ResourceHanRoundedCN-VF.otf'])

# Full OFL body comes from a bundled upstream license. Retain each face's own copyright.
ofl = fetch(f'{GF}/nunito/OFL.txt', 'nunito-OFL.txt').read_text(encoding='utf-8')
ofl = ofl[ofl.index('SIL OPEN FONT LICENSE Version 1.1'):]
kr_notice = '''Copyright (c) 2017 NAVER Corporation. All rights reserved.
Font designed by Sandoll Communications Inc.
Official font source: https://hangeul.naver.com/font
Official redistribution notice (retrieved 2026-12-03):
네이버 글꼴은 본 저작권 안내와 라이선스 전문을 포함해서 다른 소프트웨어와 번들하거나 재배포 또는 판매가 가능하고 자유롭게 수정, 재배포하실 수 있습니다.
Official license link: https://help.naver.com/support/contents/contents.help?serviceNo=1074&categoryNo=3497
This subset is renamed Neon Round KR.
'''
(OUT / 'nanum-square-round-OFL.txt').write_text(kr_notice + '\n' + ofl, encoding='utf-8')
# Rounded M+ embeds its OFL declaration and copyright in the name table;
# Google Fonts' directory has no separate OFL.txt. Preserve those and full OFL body.
(OUT / 'mplus-rounded-OFL.txt').write_text('Copyright 2016 The Rounded M+ Project Authors.\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\n\n' + ofl, encoding='utf-8')

fonts = [
 ('thai', f'{GF}/mitr/Mitr-Medium.ttf', 'th-medium.ttf', 'Neon Thai', 600, {}, f'{GF}/mitr/OFL.txt'),
 ('thai-bold', f'{GF}/mitr/Mitr-Bold.ttf', 'th-bold.ttf', 'Neon Thai', 800, {}, f'{GF}/mitr/OFL.txt'),
 ('deva', f'{GF}/baloo2/Baloo2%5Bwght%5D.ttf', 'deva.ttf', 'Neon Deva', 600, {'wght':600}, f'{GF}/baloo2/OFL.txt'),
 ('deva-bold', f'{GF}/baloo2/Baloo2%5Bwght%5D.ttf', 'deva.ttf', 'Neon Deva', 800, {'wght':800}, f'{GF}/baloo2/OFL.txt'),
 ('nunito', f'{GF}/nunito/Nunito%5Bwght%5D.ttf', 'nunito.ttf', 'Neon UI', 600, {'wght':600}, f'{GF}/nunito/OFL.txt'),
 ('nunito-bold', f'{GF}/nunito/Nunito%5Bwght%5D.ttf', 'nunito.ttf', 'Neon UI', 800, {'wght':800}, f'{GF}/nunito/OFL.txt'),
 ('lilita', f'{GF}/lilitaone/LilitaOne-Regular.ttf', 'lilita.ttf', 'Neon Display', 800, {}, f'{GF}/lilitaone/OFL.txt'),
 ('round-kr', KR, 'kr-B.ttf', 'Neon Round KR', 600, {}, None),
 ('round-kr-bold', KR, 'kr-EB.ttf', 'Neon Round KR', 800, {}, None),
 ('round-jp', f'{GF}/mplusrounded1c/MPLUSRounded1c-Medium.ttf', 'jp-medium.ttf', 'Neon Round JP', 600, {}, None),
 ('round-jp-bold', f'{GF}/mplusrounded1c/MPLUSRounded1c-Bold.ttf', 'jp-bold.ttf', 'Neon Round JP', 800, {}, None),
 ('round-sc', CN, cn_source.name, 'Neon Round SC', 600, {'wght':600,'ROND':100}, 'https://raw.githubusercontent.com/CyanoHao/Resource-Han-Rounded/be90fee7a031c1297da5a260ccfb91756088d51c/OFL-License.txt'),
 ('round-sc-bold', CN, cn_source.name, 'Neon Round SC', 800, {'wght':800,'ROND':100}, 'https://raw.githubusercontent.com/CyanoHao/Resource-Han-Rounded/be90fee7a031c1297da5a260ccfb91756088d51c/OFL-License.txt'),
 ('round-tc', f'{TW}/otf/TW/GenSenRounded2TW-M.otf', 'tw-M.otf', 'Neon Round TC', 600, {}, f'{TW}/SIL_Open_Font_License_1.1.txt'),
 ('round-tc-bold', f'{TW}/otf/TW/GenSenRounded2TW-B.otf', 'tw-B.otf', 'Neon Round TC', 800, {}, f'{TW}/SIL_Open_Font_License_1.1.txt'),
]
text = ''.join(chr(i) for i in range(32,591)) + ''.join(chr(i) for i in range(0x400,0x500))
for source in (ROOT / 'src').rglob('*'):
    if source.suffix in ('.ts','.json','.css'):
        text += source.read_text(encoding='utf-8')
text += 'Interest LLC. & Comino Inc. All Rights Reserved. ✓ × → ← ↑ ↓ ★ …'
manifest = {'googleFontsRevision': REV, 'fonts': []}
for target, url, cached, family, weight, axes, license_url in fonts:
    font_path = fetch(url, cached)
    font = TTFont(font_path)
    if 'ROND' in axes:
        # This upstream CFF2 release has inconsistent pair-positioning glyph order.
        # Latin kerning is supplied by Nunito; horizontal CJK uses native advances.
        for table in ['GPOS', 'VVAR', 'VORG', 'vhea', 'vmtx']:
            if table in font:
                del font[table]
    options = subset.Options()
    sub = subset.Subsetter(options=options)
    sub.populate(text=text)
    sub.subset(font)
    if axes:
        font = instantiateVariableFont(font, axes, inplace=True, downgradeCFF2='CFF2' in font)
    # Subsets are derivative fonts: never retain upstream reserved family names.
    for name_id, value in [(1,family),(2,'Bold' if weight==800 else 'Regular'),(3,f'{family}-{weight}'),(4,f'{family} {weight}'),(6,family.replace(' ','')+f'-{weight}'),(16,family),(17,'Bold' if weight==800 else 'Regular')]:
        font['name'].removeNames(nameID=name_id)
        font['name'].setName(value,name_id,3,1,0x409)
    font['OS/2'].usWeightClass = weight
    # Explicit canvas/CSS weights, not browser-synthesized emboldening.
    font['OS/2'].fsSelection &= ~((1<<5)|(1<<6))
    font['OS/2'].fsSelection |= (1<<5) if weight==800 else (1<<6)
    font['head'].macStyle = 1 if weight==800 else 0
    if 'CFF ' in font:
        cff = font['CFF '].cff
        cff.fontNames = [family.replace(' ','')+f'-{weight}']
        for top in cff.topDictIndex:
            top.FamilyName = family
            top.FullName = f'{family} {weight}'
    font.flavor = 'woff2'
    dest = OUT / f'{target}.woff2'
    font.save(dest)
    license_file = 'nanum-square-round-OFL.txt' if 'kr' in target else 'mplus-rounded-OFL.txt' if 'jp' in target else f'{target.split("-bold")[0]}-OFL.txt'
    if license_url:
        (OUT / license_file).write_bytes(fetch(license_url, license_file).read_bytes())
    manifest['fonts'].append({'file':dest.name,'family':family,'weight':weight,'axes':axes,'source':url,'sourceSha256':hashlib.sha256(font_path.read_bytes()).hexdigest(),'license':license_file,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest()})
    print(f'{dest.name}: {dest.stat().st_size:,} bytes',flush=True)
(OUT/'SOURCES.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print('Total adopted payload:',sum((OUT/f['file']).stat().st_size for f in manifest['fonts']))
