import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdPolicy } from '../src/mobile/adPolicy';
import { AdSession } from '../src/mobile/adSession';

test('earning a reward does not resume the game before the ad closes', async () => {
  const session = new AdSession();
  let settled = false;
  void session.result.then(() => { settled = true; });
  session.reward();
  await Promise.resolve();
  assert.equal(settled, false);
  session.dismiss();
  assert.equal(await session.result, true);
});

test('dismissal, load/show failure and late duplicate callbacks cannot grant rewards', async () => {
  const dismissed = new AdSession();
  dismissed.dismiss(); dismissed.reward();
  assert.equal(await dismissed.result, false);
  const failed = new AdSession();
  failed.reward(); failed.fail(); failed.dismiss();
  assert.equal(await failed.result, false);
});

test('stages 1–5 stay protected even on replay; stage 6 needs no clear counter', () => {
  const policy = new AdPolicy();
  for (const level of [0, 1, 2, 3, 4, 5, 5, 5, 5, NaN, 6.5]) {
    assert.equal(policy.eligible(1_000_000, level, false, true), false);
  }
  assert.equal(policy.eligible(0, 6, false, true), true);
  assert.equal(policy.eligible(0, 100, false, true), true);
  assert.equal(policy.appOpenEligible(0, 5, false, true), false);
  assert.equal(policy.appOpenEligible(0, 6, false, true), true);
});

test('every forced placement requires verified non-owner status and a shared 90 second gap', () => {
  const policy = new AdPolicy(() => 100_000);
  for (const method of ['eligible', 'appOpenEligible'] as const) {
    assert.equal(policy[method](190_000, 6, true, true), false);
    assert.equal(policy[method](190_000, 6, false, false), false);
    assert.equal(policy[method](189_999, 6, false, true), false);
    assert.equal(policy[method](190_000, 6, false, true), true);
  }
});
