import test from 'node:test';
import assert from 'node:assert/strict';
import { atmosphereFor, sceneryRandom, SCENERY_THEMES } from '../src/atmospheres';

test('launch campaign has five distinct places with four five-stage depths each', () => {
  const places = new Set<string>();
  for (let place = 0; place < 5; place++) {
    const depths = new Set<number>();
    for (let room = 0; room < 20; room++) {
      const profile = atmosphereFor(place * 20 + room);
      assert.equal(profile.place, place);
      assert.equal(profile.theme.id, SCENERY_THEMES[place].id);
      assert.equal(profile.depth, Math.floor(room / 5));
      assert(profile.ambientCount <= 16);
      depths.add(profile.depth);
    }
    assert.equal(depths.size, 4); places.add(atmosphereFor(place * 20).theme.id);
  }
  assert.equal(places.size, 5);
});
test('preview and future hundreds of stages keep changing rather than clamping to the last chapter', () => {
  assert.equal(atmosphereFor(100).theme.id, 'observatory');
  assert.equal(atmosphereFor(120).theme.id, 'crystal');
  assert.equal(atmosphereFor(120).cycle, 1);
  for (let index = 0; index < 1000; index++) {
    const profile = atmosphereFor(index);
    assert.deepEqual(profile, atmosphereFor(index));
    assert(profile.depth >= 0 && profile.depth < 4);
    if (index % 20 === 0 && index) assert.notEqual(profile.theme.id, atmosphereFor(index - 1).theme.id);
  }
  assert.equal(new Set(Array.from({ length: 1000 }, (_, i) => atmosphereFor(i).seed)).size, 1000);
});
test('quiet rooms occur every ten stages and reduce background density', () => {
  for (let index = 0; index < 150; index++) {
    const profile = atmosphereFor(index);
    assert.equal(profile.quiet, index % 10 === 9);
    if (profile.quiet) {
      assert(profile.ambientCount < atmosphereFor(index - 1).ambientCount);
      assert(profile.gridAlpha < atmosphereFor(index - 1).gridAlpha);
    }
  }
});
test('scenery RNG is local and repeatable without consuming Math.random', () => {
  const original = Math.random;
  Math.random = () => { throw new Error('global RNG used by scenery'); };
  try {
    const a = sceneryRandom(atmosphereFor(75).seed), b = sceneryRandom(atmosphereFor(75).seed);
    for (let i = 0; i < 100; i++) { const value = a(); assert.equal(value, b()); assert(value >= 0 && value < 1); }
  } finally { Math.random = original; }
});
