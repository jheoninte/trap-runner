import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';

const channel = process.argv[2];
if (!['line', 'toss', 'onestore', 'xiaomi', 'web'].includes(channel)) throw new Error('Usage: node tools/build-channel.mjs line|toss|onestore|xiaomi|web');
const root = resolve(import.meta.dirname, '..');
const run = (args) => {
  const result = spawnSync(process.execPath, args, { cwd: root, env: { ...process.env, NEON_CHANNEL: channel }, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
};
run(['node_modules/typescript/bin/tsc', '--noEmit']);
run(['node_modules/tsx/dist/cli.mjs', 'tools/content-check.ts']);
run(['node_modules/tsx/dist/cli.mjs', 'tools/audit-traversal.ts', 'release', '--check']);
run(['node_modules/vite/bin/vite.js', 'build', '--mode', channel]);
const out = resolve(root, `artifacts/channels/${channel}`);
const files = [];
function inventory(dir) {
  for (const name of readdirSync(dir)) {
    const path = resolve(dir, name);
    if (statSync(path).isDirectory()) inventory(path);
    else { const bytes = readFileSync(path); files.push({ path: relative(out, path).replaceAll('\\', '/'), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }); }
  }
}
inventory(resolve(out, 'web'));
const blockers = ['Neon Trickster console registration and distribution countries not verified',
  'Platform SDK/device acceptance not completed', 'Channel advertising and billing not integrated'];
if (channel === 'xiaomi') blockers.push('Signed release APK and Android device acceptance not completed');
if (channel === 'toss') blockers.push('AIT must be packaged from this web build; console upload and game classification not completed');
writeFileSync(resolve(out, 'build-manifest.json'), JSON.stringify({ channel, status: 'integration-candidate', releaseReady: false,
  market: channel === 'line' ? 'JP' : channel === 'toss' ? 'KR' : 'all available excluding mainland China',
  builtAt: new Date().toISOString(), blockers, totalBytes: files.reduce((sum, file) => sum + file.bytes, 0), files }, null, 2) + '\n');
console.log(`Prepared ${channel} web integration candidate. Not a store release: ${blockers.join('; ')}`);
