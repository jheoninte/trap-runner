from pathlib import Path
import hashlib
import json
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'deliveries/Neon-Trickster-Package-2026-12-10'
marketing = OUT / '03-Marketing'
manifest_path = marketing / 'ASSET-SOURCES.json'
sources = json.loads(manifest_path.read_text(encoding='utf-8'))
sources['icon']['technical_checks_passed'] = True
sources['banner']['technical_checks_passed'] = True
sources['screenshots'] = [{
    'file': str(p.relative_to(marketing)).replace('\\','/'),
    'source': 'Unmodified production game capture, replayed solver inputs; 04-Verification/screenshots.json',
    'rights': 'Existing project game art and UI.', 'technical_checks_passed': True,
} for p in sorted((marketing / 'screenshots').glob('*.jpg'))]
assert len(sources['screenshots']) == 5
manifest_path.write_text(json.dumps(sources, ensure_ascii=False, indent=2), encoding='utf-8')
for file in OUT.rglob('*'):
    if file.is_file():
        assert file.suffix.lower() not in ['.jks','.keystore','.p12','.p8'], file
        assert 'password' not in file.name.lower(), file
assert json.loads((OUT / '04-Verification/android-checks.json').read_text())['result'] == 'PASS'
assert json.loads((OUT / '04-Verification/offline-browser.json').read_text())['result'] == 'PASS'
assert json.loads((OUT / '04-Verification/sound-relaunch.json').read_text())['result'] == 'PASS'
assert json.loads((OUT / '04-Verification/html5-feature-review.json').read_text())['errors'] == []
inventory_path = OUT / 'DELIVERY-INVENTORY.json'
files = [{ 'path': str(p.relative_to(OUT)).replace('\\','/'), 'bytes': p.stat().st_size,
    'sha256': hashlib.sha256(p.read_bytes()).hexdigest() }
    for p in sorted(OUT.rglob('*')) if p.is_file() and p != inventory_path]
inventory_path.write_text(json.dumps({ 'game': 'Neon Trickster', 'edition': 'Premium Package',
    'preparedDate': '2026-12-10', 'files': files, 'totalBytesExcludingInventory':sum(f['bytes'] for f in files),
    'limits': ['No physical Android installation, Home button or 32/64-bit device test.',
        'Icon PSD uses reconstructed selections from a flattened supplied original.'],
}, ensure_ascii=False, indent=2), encoding='utf-8')
archive_path = OUT.with_suffix('.zip')
with zipfile.ZipFile(archive_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for p in sorted(OUT.rglob('*')):
        if p.is_file(): archive.write(p, p.relative_to(OUT.parent))
with zipfile.ZipFile(archive_path) as archive:
    assert archive.testzip() is None
    for file in files:
        data = archive.read(OUT.name + '/' + file['path'])
        assert hashlib.sha256(data).hexdigest() == file['sha256']
print(json.dumps({'folder':str(OUT),'publicFiles':len(files)+1,'zipBytes':archive_path.stat().st_size,
    'zipSHA256':hashlib.sha256(archive_path.read_bytes()).hexdigest()},indent=2))
