"""Package portable source, native project and handoff docs without caches or credentials."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'Neon-Trickster-Mac-Handoff.zip'
FILES = ['package.json', 'package-lock.json', 'index.html', 'tsconfig.json', 'vite.config.ts',
         'capacitor.config.ts', '.gitignore', '.env.example', 'Gemfile', 'README.md',
         'CLAUDE.md', 'VISUAL_DESIGN.md', 'FEEL_TUNING.md']
FOLDERS = ['src', 'public', 'native', 'native-config', 'ios', 'docs', 'tools']
EXCLUDE = {'node_modules', '.git', 'Pods', 'DerivedData', 'xcuserdata', '__pycache__', 'build', 'output'}


def include(file):
    rel = file.relative_to(ROOT)
    if any(part in EXCLUDE for part in rel.parts):
        return False
    if rel.as_posix().startswith('ios/App/App/public/'):
        return False
    if file.name in {'GoogleService-Info.plist', 'capacitor.config.json', 'config.xml', '.DS_Store'}:
        return False
    return file.suffix not in {'.zip', '.log', '.p12', '.p8', '.mobileprovision', '.pem', '.key'}


with ZipFile(OUTPUT, 'w', ZIP_DEFLATED) as archive:
    for name in FILES:
        file = ROOT / name
        if file.is_file():
            archive.write(file, f'Neon-Trickster/{name}')
    for folder in FOLDERS:
        for file in sorted((ROOT / folder).rglob('*')):
            if file.is_file() and include(file):
                archive.write(file, 'Neon-Trickster/' + file.relative_to(ROOT).as_posix())
print(f'{OUTPUT.name}: {OUTPUT.stat().st_size / 1024 / 1024:.1f} MB')
