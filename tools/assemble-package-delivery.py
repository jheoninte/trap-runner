"""Assemble the public handoff; signing material never enters the delivery."""
from pathlib import Path
import hashlib
import json
import os
import re
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'deliveries/Neon-Trickster-Package-2026-12-10'
BUILT = ROOT / 'artifacts/channels/package'
TOOLS = Path(os.environ['TEMP']) / 'voltarc-android-toolchain/sdk/build-tools/36.0.0'
apk = BUILT / 'neon-trickster-package.apk'
badging = subprocess.check_output([str(TOOLS / 'aapt.exe'), 'dump', 'badging', str(apk)], text=True, encoding='utf-8')
permissions = subprocess.check_output([str(TOOLS / 'aapt.exe'), 'dump', 'permissions', str(apk)], text=True, encoding='utf-8')
assert "sdkVersion:'27'" in badging
assert "targetSdkVersion:'36'" in badging
assert "application-label:'Neon Trickster'" in badging
assert 'application-debuggable' not in badging
assert 'uses-permission' not in permissions, permissions
assert apk.stat().st_size < 500_000_000
extract = BUILT / 'apk-extracted'
web = BUILT / 'web'
with zipfile.ZipFile(apk) as archive:
    assert not any(name.startswith('lib/') or name.endswith('.so') for name in archive.namelist())
    assert not any('capacitor' in name.lower() for name in archive.namelist())
    for name in archive.namelist():
        if name.endswith('.dex'):
            descriptors = re.findall(rb'L(?:com|androidx|org)/[a-zA-Z0-9_/$]+;', archive.read(name))
            unexpected = sorted({x.decode() for x in descriptors if not x.startswith(b'Lcom/interest/neontrickster/')})
            assert not unexpected, unexpected
        if name.startswith('assets/public/') and not name.endswith('/'):
            relative = name.removeprefix('assets/public/')
            target = extract / relative
            assert target.resolve().is_relative_to(extract.resolve())
            target.parent.mkdir(parents=True, exist_ok=True)
            data = archive.read(name)
            target.write_bytes(data)
            if relative != 'index.html':
                assert data == (web / relative).read_bytes()
            else:
                assert b'connection-notice' not in data
                assert b'<title>Neon Trickster</title>' in data
assert b'connection-notice' in (web / 'index.html').read_bytes()
shutil.copy2(apk, OUT / '01-Android/Neon-Trickster-Premium-1.0.1.apk')
shutil.copy2(BUILT / 'neon-trickster-package-html5.zip', OUT / '02-HTML5/Neon-Trickster-HTML5.zip')
evidence = OUT / '04-Verification'
(evidence / 'android-badging.txt').write_text(badging, encoding='utf-8')
(evidence / 'android-permissions.txt').write_text(permissions, encoding='utf-8')
(evidence / 'android-checks.json').write_text(json.dumps({
    'result': 'PASS', 'applicationId': 'com.interest.neontrickster.packagegame', 'appName': 'Neon Trickster',
    'minSdk': 27, 'targetSdk': 36, 'debuggable': False, 'requestedPermissions': [],
    'apkBytes': apk.stat().st_size, 'nativeLibraries': [], 'externalNativeSDKClasses': [],
    'architecture': 'ABI-neutral Java DEX + HTML5. Uses the device system WebView on 32-bit and 64-bit Android. No ABI filter or bundled JNI.',
    'network': 'No INTERNET permission. Only packaged virtual-origin assets are served; remote requests, navigation, downloads and permission prompts are blocked.',
    'limits': ['Actual Android hardware installation not run', '32-bit and 64-bit device tests not run'],
}, indent=2), encoding='utf-8')
review = BUILT / 'verification/review.json'
if review.exists(): shutil.copy2(review, evidence / 'html5-feature-review.json')
print('PASS release APK min27/target36, no permissions/SDK/native ABI restriction; public artifacts copied')
