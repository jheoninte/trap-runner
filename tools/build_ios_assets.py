"""Install the user-supplied app icons and export the existing robot launch image.

Pillow is needed only to regenerate these checked-in assets; npm/Xcode builds do not need Python.
"""
from pathlib import Path
import json
import shutil
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
INK = '#171b35'


def robot():
    image = Image.new('RGBA', (40, 48))
    draw = ImageDraw.Draw(image)

    def block(x, y, w, h, color):
        draw.rectangle((x, y, x + w - 1, y + h - 1), fill=color)

    def cut(x, y, w, h, color, notch=2):
        block(x + notch, y, w - notch * 2, h, color)
        block(x, y + notch, w, h - notch * 2, color)

    # Same shell, visor, antenna and limb dimensions as src/digitalArt.ts.
    block(19, 5, 2, 9, INK)
    cut(16, 3, 8, 6, '#baff45', 2)
    cut(5, 12, 30, 31, INK, 4)
    cut(7, 14, 26, 27, '#fff1c7', 4)
    block(11, 15, 16, 3, '#fffef1')
    block(8, 35, 24, 5, '#e2ba81')
    cut(7, 21, 26, 13, '#233248', 2)
    block(3, 24, 3, 8, '#b1a4d0')
    block(34, 24, 3, 8, '#b1a4d0')
    block(10, 41, 7, 3, INK)
    block(23, 41, 7, 3, INK)
    # Scene eye and mouth overlays, baked into the export.
    cut(12, 20, 4, 6, '#f7ffff', 1)
    cut(24, 20, 4, 6, '#f7ffff', 1)
    block(16, 29, 2, 2, INK)
    block(22, 29, 2, 2, INK)
    block(18, 31, 4, 2, INK)
    return image


# Preserve the supplied PNG bytes and sizes. Keep non-iOS assets in native-config/app-icons.
icon_source = ROOT / 'native-config/app-icons/apple-devices/AppIcon.appiconset'
icon_target = ROOT / 'ios/App/App/Assets.xcassets/AppIcon.appiconset'
manifest = json.loads((icon_source / 'Contents.json').read_text(encoding='utf-8'))
ios_slots = [slot for slot in manifest['images']
             if slot.get('platform') == 'ios' or slot.get('idiom') in {'iphone', 'ipad', 'ios-marketing'}]
if not ios_slots:
    raise ValueError('No supplied iOS icon sizes found')
for slot in ios_slots:
    filename = slot['filename']
    if Path(filename).name != filename:
        raise ValueError('Icon filenames must be local to the asset set')
    with Image.open(icon_source / filename) as image:
        if image.mode != 'RGB':
            raise ValueError(f'iOS icon must be opaque RGB: {filename}')
    shutil.copyfile(icon_source / filename, icon_target / filename)
(icon_target / 'Contents.json').write_text(
    json.dumps({'images': ios_slots, 'info': manifest['info']}, indent=2) + '\n', encoding='utf-8')
# Remove only the previous generated placeholder, now unreferenced by the catalog.
placeholder = icon_target / 'AppIcon-512@2x.png'
if placeholder.exists() and placeholder.name not in {slot['filename'] for slot in ios_slots}:
    placeholder.unlink()

splash = Image.new('RGB', (2732, 2732), '#0b0e2e')
mark = robot().resize((320, 384), Image.Resampling.NEAREST)
splash.paste(mark, ((2732 - 320) // 2, (2732 - 384) // 2), mark)
for name in ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']:
    splash.save(ROOT / 'ios/App/App/Assets.xcassets/Splash.imageset' / name)
print(f'Installed {len(ios_slots)} supplied iOS icons; exported existing robot launch images (2732 RGB).')
