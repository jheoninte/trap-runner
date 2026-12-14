import { spawnSync } from 'node:child_process';
import { readdirSync, statSync, readFileSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'artifacts/channels/package');
const web = resolve(out, 'web');
function run(exe, args) {
  const result = spawnSync(exe, args, { cwd: root, env: { ...process.env, NEON_CHANNEL: 'package' }, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`${exe} failed: ${result.error ?? result.status}`);
}
run(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit']);
run(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'tools/content-check.ts']);
run(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'tools/audit-traversal.ts', 'release', '--check']);
run(process.execPath, ['node_modules/vite/bin/vite.js', 'build']);
const htmlFile = resolve(web, 'index.html');
writeFileSync(htmlFile, readFileSync(htmlFile, 'utf8').replace(/<title>.*?<\/title>/, '<title>Neon Trickster</title>')
  .replace('</body>', readFileSync(resolve(root, 'channels/package/connection-notice.html'), 'utf8') + '\n</body>'));
// Keep every track and language. Lower audio bitrate, remove unused promotional art.
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
for (const file of readdirSync(resolve(web, 'audio')).filter(name => name.endsWith('.mp3'))) {
  const source = resolve(web, 'audio', file);
  const temp = source.replace('.mp3', '.compact.mp3');
  run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', source, '-map_metadata', '-1', '-ac', '2', '-ar', '32000', '-b:a', '64k', temp]);
  copyFileSync(temp, source); rmSync(temp);
}
for (const file of ['art/title-key-art.png']) {
  rmSync(resolve(web, file), { force: true });
}
const files = [];
function inventory(dir) {
  for (const name of readdirSync(dir)) {
    const path = resolve(dir, name);
    if (statSync(path).isDirectory()) inventory(path);
    else { const bytes = readFileSync(path); files.push({ path: relative(web, path).replaceAll('\\', '/'), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }); }
  }
}
inventory(web);
writeFileSync(resolve(out, 'build-manifest.json'), JSON.stringify({ edition: 'package', levels: 150,
  advertising: false, inAppPurchases: false, externalLinks: false, sharing: false,
  builtAt: new Date().toISOString(), totalBytes: files.reduce((sum, file) => sum + file.bytes, 0), files }, null, 2) + '\n');
console.log(`Package HTML5: ${files.reduce((sum, file) => sum + file.bytes, 0)} bytes`);

run(process.env.PYTHON || 'python', ['-c', `
from pathlib import Path
import sys, zipfile
root = Path(sys.argv[1])
with zipfile.ZipFile(root / 'neon-trickster-package-html5.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for file in (root / 'web').rglob('*'):
        if file.is_file(): archive.write(file, file.relative_to(root / 'web'))
`, out]);
