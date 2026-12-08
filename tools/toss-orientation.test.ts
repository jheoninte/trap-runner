import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTossOrientation, type TossScreen } from '../src/distribution/toss-orientation';

function host() {
  const calls: string[] = [];
  let direction = 'portrait';
  const setOrientation = Object.assign(async ({ type }: { type: 'portrait' | 'landscape' }) => {
    calls.push(type); direction = type;
  }, { isSupported: () => true });
  const screen: TossScreen = { setOrientation, close: async () => { calls.push('close'); } };
  return { screen, calls, get direction() { return direction; } };
}

test('a portrait-locked host stays blocked without a request and rotates before game startup with the fix', async () => {
  const h = host();
  // Reproduce the previous entry: the CSS cover cannot change the host's orientation.
  assert.equal(h.direction, 'portrait');
  const orientation = createTossOrientation(h.screen);
  await orientation.enter();
  assert.equal(h.direction, 'landscape');
  assert.deepEqual(h.calls, ['landscape']);
  const entry = readFileSync(new URL('../channels/toss/entry.ts', import.meta.url), 'utf8');
  assert.notEqual(entry.indexOf('await orientation.enter()'), -1);
  assert.ok(entry.indexOf('await orientation.enter()') < entry.indexOf('await bounded(sdk.User.getAnonymousKey())'));
  assert.ok(entry.indexOf('await orientation.enter()') < entry.indexOf("await import('../../src/main')"));
});

test('close restores portrait first; leaving twice does not send duplicate requests', async () => {
  const h = host(), orientation = createTossOrientation(h.screen);
  await orientation.enter(); await orientation.close(); await orientation.leave();
  assert.deepEqual(h.calls, ['landscape', 'portrait', 'close']);
});

test('page exit during a pending rotation is serialized and ends in portrait', async () => {
  const h = host();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const original = h.screen.setOrientation;
  h.screen.setOrientation = Object.assign(async (options: { type: 'portrait' | 'landscape' }) => {
    if (options.type === 'landscape') await gate;
    await original(options);
  }, { isSupported: () => true });
  const orientation = createTossOrientation(h.screen);
  const entering = orientation.enter(); const leaving = orientation.leave();
  release(); await Promise.all([entering, leaving]);
  assert.equal(h.direction, 'portrait');
  assert.deepEqual(h.calls, ['landscape', 'portrait']);
});

test('bfcache return requests landscape again, but repeated enter is a no-op', async () => {
  const h = host(), orientation = createTossOrientation(h.screen);
  await orientation.enter(); await orientation.enter(); await orientation.leave(); await orientation.enter();
  assert.deepEqual(h.calls, ['landscape', 'portrait', 'landscape']);
});

test('unsupported hosts cannot silently start in portrait', async () => {
  const h = host(); h.screen.setOrientation.isSupported = () => false;
  await assert.rejects(createTossOrientation(h.screen).enter(), /unsupported/);
  assert.deepEqual(h.calls, []);
});

test('restore failure still closes; a failed close restores the game orientation', async () => {
  const h = host(), original = h.screen.setOrientation;
  h.screen.setOrientation = Object.assign(async (options: { type: 'portrait' | 'landscape' }) => {
    if (options.type === 'portrait') throw new Error('restore failed');
    await original(options);
  }, { isSupported: () => true });
  const orientation = createTossOrientation(h.screen);
  await orientation.enter(); await orientation.close();
  assert.ok(h.calls.includes('close'));
  const second = host(); second.screen.close = async () => { throw new Error('close failed'); };
  const retry = createTossOrientation(second.screen);
  await retry.enter(); await assert.rejects(retry.close(), /close failed/);
  assert.equal(second.direction, 'landscape');
});
