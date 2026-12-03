"""Extract title assets from the user-supplied PNGs; never modifies the originals.

Usage: python tools/prepare_title_art.py [directory containing the five source PNGs]
Requires Pillow. Coordinates refer to the original 1672 x 941 material sheet.
"""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFilter

source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / 'Downloads'
target = Path(__file__).resolve().parents[1] / 'public' / 'art' / 'title'
target.mkdir(parents=True, exist_ok=True)


def export(image, name, max_width=1280):
    image = image.convert('RGBA')
    # Ignore almost-invisible alpha speckles in the generated PNG margins.
    bounds = image.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    image = image.crop(bounds)
    if image.width > max_width:
        image = image.resize((max_width, round(image.height * max_width / image.width)), Image.Resampling.LANCZOS)
    image.save(target / f'{name}.webp', quality=95, method=6)
    print(name, image.size)


export(Image.open(source / 'ネオン・トリックスター ロゴ.png'), 'logo-en')
export(Image.open(source / 'ChatGPT 画像 2026年12月3日 12_19_50.png'), 'logo-ko')
# The other Chinese reference uses traditional 躍; the game's zh UI is simplified.
export(Image.open(source / 'サイバートラップ跳躍ロゴ.png'), 'logo-zh')
sheet = Image.open(source / 'ネオン・トリックスター ゲーム素材集.png').convert('RGBA')
assert sheet.size == (1672, 941), 'Expected the original, unscaled material sheet'
export(sheet.crop((980, 270, 1605, 540)), 'logo-ja')
export(sheet.crop((916, 560, 1672, 936)), 'chamber')

# Trace the illustrated robot and its energy trail, retaining a soft cyan halo.
hero = sheet.crop((250, 335, 590, 610))
mask = Image.new('L', (680, 550))
draw = ImageDraw.Draw(mask)
draw.polygon([(423,36),(443,44),(448,63),(468,84),(510,87),(550,104),
    (578,134),(589,165),(597,202),(593,241),(584,264),(597,245),
    (617,239),(639,251),(643,278),(631,300),(608,320),(573,335),
    (536,337),(505,350),(489,376),(465,399),(441,413),(429,445),
    (402,467),(376,469),(354,451),(351,425),(365,405),(349,400),
    (332,401),(310,391),(296,377),(294,362),(309,348),(331,335),
    (350,336),(366,345),(375,329),(371,317),(338,315),(310,301),
    (289,310),(264,309),(248,289),(235,283),(240,263),(259,250),
    (284,249),(314,249),(337,238),(325,217),(315,190),(316,156),
    (334,124),(359,102),(388,89),(412,86),(407,75),(400,60),(402,44)], fill=255)
draw.polygon([(34,514),(91,453),(140,406),(215,357),(281,331),
    (342,307),(375,329),(350,355),(310,401),(229,444),(157,468),(75,489)], fill=255)
draw.ellipse((226,55,303,116), fill=255)
draw.ellipse((190,110,268,151), fill=255)
mask = mask.resize(hero.size, Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(1.3))
hero.putalpha(mask)
export(hero, 'robot')
