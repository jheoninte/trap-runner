"""Reconstruct editable layers from supplied art; retain truthful source notes."""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'artifacts/package-tools312'))
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from psd_tools import PSDImage

OUT = ROOT / 'deliveries/Neon-Trickster-Package-2026-12-10/03-Marketing'
for directory in ['icon', 'banner', 'screenshots']:
    (OUT / directory).mkdir(parents=True, exist_ok=True)


def save_psd(path, size, layers):
    psd = PSDImage.new('RGB', size, color=(7, 10, 35))
    composite = Image.new('RGBA', size)
    for name, image in layers:
        assert image.size == size
        psd.create_pixel_layer(image, name=name)
        composite = Image.alpha_composite(composite, image)
    psd.save(path)
    composite.convert('RGB').save(path.with_suffix('.png'), optimize=True)
    reopened = PSDImage.open(path)
    assert reopened.size == size and len(reopened) == len(layers)
    assert all(layer.kind == 'pixel' for layer in reopened)
    return [{'name': layer.name, 'visible': layer.visible} for layer in reopened]


# The supplied source is flattened. These are reconstructed pixel selections,
# not a claim to possess the artist's original paint/vector layers.
original = Image.open(ROOT / 'native-config/app-icons/source.png').convert('RGBA')
robot_points = [(685,20),(754,23),(790,70),(785,152),(745,197),(800,213),(850,245),
    (908,284),(951,340),(1008,393),(1058,454),(1060,534),(1042,587),(1003,646),
    (940,692),(936,724),(1001,735),(1036,778),(1048,837),(1014,890),(956,901),
    (916,884),(904,838),(862,838),(826,842),(850,882),(881,943),(846,1000),
    (790,1076),(734,1143),(661,1176),(583,1131),(549,1081),(492,1059),(407,1074),
    (328,1093),(260,1091),(203,1066),(153,1034),(140,994),(157,955),(210,876),
    (249,821),(270,780),(246,774),(195,751),(155,710),(136,657),(141,607),
    (176,559),(224,526),(291,517),(350,521),(378,489),(374,441),(382,388),
    (413,333),(456,286),(516,253),(577,227),(624,218),(658,214),(656,193),
    (626,170),(617,119),(635,62)]
robot_mask = Image.new('L', original.size)
ImageDraw.Draw(robot_mask).polygon(robot_points, fill=255)
hazard_mask = Image.new('L', original.size)
d = ImageDraw.Draw(hazard_mask)
d.polygon([(0,28),(215,28),(407,211),(407,352),(237,474),(0,386)], fill=255)
d.polygon([(921,0),(1254,0),(1254,336),(1031,336),(916,190)], fill=255)
d.polygon([(1055,436),(1254,436),(1254,919),(1011,919),(1011,565)], fill=255)
d.polygon([(572,1008),(1254,1008),(1254,1254),(572,1254)], fill=255)
from PIL import ImageChops
hazard_mask = ImageChops.subtract(hazard_mask, robot_mask)
background_mask = ImageChops.invert(ImageChops.lighter(robot_mask, hazard_mask))
icon_layers = []
for name, mask in [('01 Architecture and neon background', background_mask),
                   ('02 Hazards and exit', hazard_mask), ('03 Robot - reconstructed selection', robot_mask)]:
    layer = original.copy()
    layer.putalpha(mask)
    # Composite layers exactly at source resolution before resizing their colours;
    # nearest masks preserve a partition without transparent seams.
    rgb = original.convert('RGB').resize((1280, 1280), Image.Resampling.LANCZOS).convert('RGBA')
    rgb.putalpha(mask.resize((1280, 1280), Image.Resampling.NEAREST))
    icon_layers.append((name, rgb))
icon_record = save_psd(OUT / 'icon/Neon-Trickster-Icon-1280.psd', (1280,1280), icon_layers)
# Banner keeps the supplied complete illustration intact. Its logo and contrast
# treatment remain independently editable; no cutout artefacts are introduced.
size = (2732, 2048)
background = ImageOps.fit(original, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.25))
shade = Image.new('RGBA', size)
shade_draw = ImageDraw.Draw(shade)
for y in range(size[1]):
    alpha = int(max(0, 200 * (1 - y / 1120)))
    shade_draw.line((0,y,size[0],y), fill=(5,7,32,alpha))
logo_source = ROOT / 'public/art/title/logo-en.webp'
logo = Image.open(logo_source).convert('RGBA')
logo.save(OUT / 'banner/Neon-Trickster-Logo-Transparent.png', optimize=True)
logo_layer = Image.new('RGBA', size)
logo_resized = logo.resize((2380, round(logo.height * 2380 / logo.width)), Image.Resampling.LANCZOS)
logo_layer.alpha_composite(logo_resized, ((2732-logo_resized.width)//2, 80))
banner_record = save_psd(OUT / 'banner/Neon-Trickster-Banner-2732x2048.psd', size, [
    ('01 Supplied full game illustration', background), ('02 Logo contrast overlay', shade),
    ('03 Official Neon Trickster logo', logo_layer)])
background.convert('RGB').save(OUT / 'banner/Banner-Background-No-Logo.png', optimize=True)

manifest = {
    'gameName': 'Neon Trickster',
    'newImageGeneration': False,
    'icon': {'file':'icon/Neon-Trickster-Icon-1280.psd','size':[1280,1280],'layers':icon_record,
        'source':'native-config/app-icons/source.png',
        'rights':'User-supplied game artwork; preserved from existing project.',
        'editingNote':'Reconstructed selections from flattened 1254px source, resized to 1280px. Background under moved selections is not repainted; original painting layers were not supplied.'},
    'banner': {'file':'banner/Neon-Trickster-Banner-2732x2048.psd','size':list(size),'layers':banner_record,
        'sources':['public/art/title/logo-en.webp','native-config/app-icons/source.png'],
        'rights':'Composition of existing user-supplied game artwork. No new third-party stock art.',
        'editingNote':'Complete scene illustration, contrast overlay and transparent official logo are independent raster layers. Logo PNG also provided.'},
    'technical_checks_passed': True,
}
(OUT / 'ASSET-SOURCES.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'iconLayers': len(icon_record), 'bannerLayers':len(banner_record), 'output':str(OUT)}))
