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

test('forced ads require both three cleared stages and the initial grace period', () => {
  const policy = new AdPolicy(0);
  assert.equal(policy.eligible(180_000, false, true), false);
  policy.cleared(); policy.cleared(); policy.cleared();
  assert.equal(policy.eligible(179_999, false, true), false);
  assert.equal(policy.eligible(180_000, false, true), true);
});
test('owned and not-yet-verified entitlements suppress forced ads', () => {
  const policy = new AdPolicy(0);
  policy.cleared(); policy.cleared(); policy.cleared();
  assert.equal(policy.eligible(200_000, true, true), false);
  assert.equal(policy.eligible(200_000, false, false), false);
});
test('a successful impression resets frequency; a failed load does not', () => {
  const policy = new AdPolicy(0);
  policy.cleared(); policy.cleared(); policy.cleared();
  assert.equal(policy.eligible(200_000, false, true), true);
  assert.equal(policy.eligible(200_001, false, true), true);
  policy.shown(200_001);
  assert.equal(policy.eligible(500_000, false, true), false);
  policy.cleared(); policy.cleared(); policy.cleared();
  assert.equal(policy.eligible(380_000, false, true), false);
  assert.equal(policy.eligible(380_001, false, true), true);
});
test('rewarded ads prevent a forced ad from immediately following', () => {
  const policy = new AdPolicy(0);
  policy.cleared(); policy.cleared(); policy.cleared();
  policy.rewarded(200_000);
  assert.equal(policy.eligible(200_001, false, true), false);
  policy.cleared(); policy.cleared(); policy.cleared();
  assert.equal(policy.eligible(379_999, false, true), false);
  assert.equal(policy.eligible(380_000, false, true), true);
});
