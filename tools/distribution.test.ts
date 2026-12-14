import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distributionProfile } from '../src/distribution/profile';
import { createHostStorage } from '../src/distribution/storage';

test('channel save namespaces isolate host data and preserve the existing iOS save', () => {
  const profiles = ['ios', 'line', 'toss', 'onestore', 'xiaomi', 'web'].map(distributionProfile);
  assert.equal(profiles[0].saveKey, 'neon-trickster.v1');
  assert.equal(new Set(profiles.map(p => p.saveKey)).size, 6);
  assert.equal(profiles[1].defaultLanguage, 'ja');
  assert.equal(profiles[2].defaultLanguage, 'ko');
  assert.ok(profiles.slice(1).every(p => !p.storeKit && !p.gameCenter));
  assert.throws(() => distributionProfile('unknown'));
});

test('host writes finish in order and flush saves the newest revision', async () => {
  const writes: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const storage = await createHostStorage({ getItem: async () => 'old', setItem: async (_key, value) => {
    if (!writes.length) await gate;
    writes.push(value);
  } }, 'user-A');
  storage.setItem('user-A', 'first');
  storage.setItem('user-A', 'newest');
  release(); await storage.flush();
  assert.deepEqual(writes, ['first', 'newest']);
  assert.equal(storage.getItem('user-A'), 'newest');
  assert.equal(storage.getItem('user-B'), null);
  assert.throws(() => storage.setItem('user-B', 'bad'));
});

test('host write failure stays dirty and a later flush retries without losing progress', async () => {
  let fail = true, written = '';
  const storage = await createHostStorage({ getItem: async () => null, setItem: async (_key, value) => {
    if (fail) throw new Error('offline'); written = value;
  } }, 'save');
  storage.setItem('save', 'progress');
  await assert.rejects(storage.flush());
  assert.equal(storage.getItem('save'), 'progress');
  fail = false; await storage.flush();
  assert.equal(written, 'progress');
});

test('identity storage read failure never starts a shared guest save', async () => {
  await assert.rejects(createHostStorage({ getItem: async () => { throw new Error('unavailable'); }, setItem: async () => {} }, 'user-A'));
});
