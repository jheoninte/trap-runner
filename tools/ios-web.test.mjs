import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stampWebBuild, inspectIOSWebBundle } from './ios-web-bundle.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'neon-ios-web-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (file, data) => { fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), data); };
  write('src/audio.ts', 'stage-selection-v2');
  write('public/audio/bgm_stage_1.mp3', 'music-one');
  write('dist/index.html', '<script src="assets/game.js"></script>');
  write('dist/assets/game.js', 'stage-selection-v2');
  write('dist/audio/bgm_stage_1.mp3', 'music-one');
  const copy = () => fs.cpSync(path.join(root, 'dist'), path.join(root, 'ios/App/App/public'), { recursive: true });
  stampWebBuild(root); copy();
  return { root, write, copy };
}

test('fresh copied build passes, including extra Capacitor files', t => {
  const { root, write } = fixture(t);
  write('ios/App/App/public/capacitor.js', 'native bridge');
  assert.deepEqual(inspectIOSWebBundle(root), []);
});
test('pulling newer audio code invalidates both old dist and copied bundle', t => {
  const { root, write } = fixture(t);
  write('src/audio.ts', 'stage-selection-v3');
  assert(inspectIOSWebBundle(root).some(message => message.includes('current source')));
});
test('old copied code is rejected even when the filename is unchanged', t => {
  const { root, write } = fixture(t);
  write('ios/App/App/public/assets/game.js', 'old same-song code');
  assert(inspectIOSWebBundle(root).some(message => message.includes('assets/game.js')));
});
test('missing copied music is rejected', t => {
  const { root } = fixture(t);
  fs.unlinkSync(path.join(root, 'ios/App/App/public/audio/bgm_stage_1.mp3'));
  assert(inspectIOSWebBundle(root).some(message => message.includes('bgm_stage_1.mp3')));
});
test('replacing music in public invalidates a previously built bundle', t => {
  const { root, write } = fixture(t);
  write('public/audio/bgm_stage_1.mp3', 'new song');
  assert(inspectIOSWebBundle(root).some(message => message.includes('current source')));
});
test('missing or malformed stamps fail with rebuild guidance', t => {
  const { root, write } = fixture(t);
  write('dist/neon-web-build.json', '{');
  assert.match(inspectIOSWebBundle(root)[0], /invalid.*npm run ios:build/);
  fs.unlinkSync(path.join(root, 'dist/neon-web-build.json'));
  assert.match(inspectIOSWebBundle(root)[0], /missing.*npm run ios:build/);
});
test('rebuild and copy repairs a stale bundle', t => {
  const { root, write, copy } = fixture(t);
  write('src/audio.ts', 'updated-stage-selection');
  write('dist/assets/game.js', 'updated-stage-selection');
  stampWebBuild(root);
  assert(inspectIOSWebBundle(root).length > 0);
  copy();
  assert.deepEqual(inspectIOSWebBundle(root), []);
});
