import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const stampName = 'neon-web-build.json';
const hint = 'Run npm run ios:build before archiving in Xcode.';
function filesIn(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(file) : [file];
  }).sort();
}
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

export function webSourceFingerprint(root) {
  const inputs = ['src', 'public'].flatMap(dir => filesIn(path.join(root, dir)));
  for (const file of ['index.html', 'package.json', 'package-lock.json', 'vite.config.ts', 'tsconfig.json', 'tools/ios-web-bundle.mjs']) {
    if (fs.existsSync(path.join(root, file))) inputs.push(path.join(root, file));
  }
  const hash = crypto.createHash('sha256');
  for (const file of inputs.sort()) hash.update(path.relative(root, file).replaceAll('\\', '/') + '\0' + digest(file) + '\0');
  return hash.digest('hex');
}

export function stampWebBuild(root) {
  if (!fs.existsSync(path.join(root, 'dist/index.html'))) throw new Error('Build dist/ first.');
  fs.writeFileSync(path.join(root, 'dist', stampName), JSON.stringify({ schema: 1, source: webSourceFingerprint(root) }, null, 2) + '\n');
}

export function inspectIOSWebBundle(root) {
  const built = path.join(root, 'dist');
  const native = path.join(root, 'ios/App/App/public');
  const stampPath = path.join(built, stampName);
  const problems = [];
  if (!fs.existsSync(stampPath)) return [`Web build stamp missing. ${hint}`];
  let stamp;
  try { stamp = JSON.parse(fs.readFileSync(stampPath, 'utf8')); }
  catch { return [`Web build stamp invalid. ${hint}`]; }
  if (stamp.schema !== 1 || stamp.source !== webSourceFingerprint(root)) problems.push(`dist/ does not match current source files. ${hint}`);
  if (!fs.existsSync(path.join(built, 'index.html'))) problems.push(`dist/index.html missing. ${hint}`);
  for (const file of filesIn(built)) {
    const relative = path.relative(built, file);
    const copied = path.join(native, relative);
    if (!fs.existsSync(copied) || digest(file) !== digest(copied)) problems.push(`iOS web file missing or stale: ${relative.replaceAll('\\', '/')}. ${hint}`);
  }
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  if (process.argv.includes('--stamp')) {
    stampWebBuild(root);
    console.log('Web build stamped with current source and audio fingerprints.');
  } else {
    const problems = inspectIOSWebBundle(root);
    if (problems.length) {
      console.error(problems.slice(0, 6).join('\n'));
      process.exitCode = 1;
    } else console.log('OK: iOS web bundle and audio match the current source/build.');
  }
}
