import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OneStoreReceiptClient } from '../server/onestore/receipt-client.mjs';

function fixture(overrides = {}, options = {}) {
  const calls = [];
  let receiptCalls = 0;
  const client = new OneStoreReceiptClient({ clientId: 'test-app', clientSecret: 'test-secret',
    environment: options.environment ?? 'sandbox', market: options.market ?? 'MKT_ONE', productId: 'removeads',
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (url.endsWith('/oauth/token')) return Response.json({ access_token: 'test-access', expires_in: 3600 });
      if (init.method === 'GET') {
        if (options.unauthorizedOnce && receiptCalls++ === 0) return new Response('', { status: 401 });
        return Response.json({ purchaseId: 'order-1', purchaseState: 0, consumptionState: 0,
          acknowledgeState: 0, quantity: 1, purchaseTime: 1_700_000_000_000, developerPayload: 'server-order-1', ...overrides });
      }
      return Response.json({ result: { code: options.ackFails ? 'Error' : 'Success' } });
    } });
  return { client, calls };
}
const order = { purchaseToken: 'receipt-token', expectedPayload: 'server-order-1' };

test('verified permanent purchase is acknowledged, never consumed, before ownership is returned', async () => {
  const { client, calls } = fixture();
  assert.equal((await client.verifyAndAcknowledge(order)).owned, true);
  assert.equal(calls.length, 3);
  assert.match(calls[2].url, /\/purchases\/all\/products\/removeads\/receipt-token\/acknowledge$/);
  assert.ok(calls.every(call => !call.url.includes('/consume')));
  assert.equal(JSON.parse(calls[2].init.body).developerPayload, 'server-order-1');
  assert.ok(calls.every(call => call.init.redirect === 'error'));
});
test('acknowledged purchase remains owned without a second acknowledgement', async () => {
  const { client, calls } = fixture({ acknowledgeState: 1 });
  assert.equal((await client.verifyAndAcknowledge(order)).owned, true);
  assert.equal(calls.length, 2);
});
test('cancelled purchase returns revocation without acknowledgement', async () => {
  const { client, calls } = fixture({ purchaseState: 1 });
  assert.equal((await client.verifyAndAcknowledge(order)).owned, false);
  assert.equal(calls.length, 2);
});
test('other orders, consumed purchases, malformed states and quantities fail closed', async () => {
  for (const override of [{ developerPayload: 'other-customer' }, { consumptionState: 1 },
    { purchaseState: '0' }, { acknowledgeState: 3 }, { quantity: 2 }, { purchaseTime: null }, { purchaseId: '' }]) {
    const { client, calls } = fixture(override);
    await assert.rejects(client.verifyAndAcknowledge(order));
    assert.equal(calls.length, 2);
  }
});
test('acknowledgement failure cannot grant an entitlement', async () => {
  const { client } = fixture({}, { ackFails: true });
  await assert.rejects(client.verifyAndAcknowledge(order));
});
test('production/global requests retain the correct host and market across token refresh', async () => {
  const { client, calls } = fixture({}, { unauthorizedOnce: true, environment: 'production', market: 'MKT_GLB' });
  assert.equal((await client.verifyAndAcknowledge(order)).owned, true);
  assert.equal(calls.filter(call => call.url.endsWith('/oauth/token')).length, 2);
  assert.ok(calls.every(call => call.url.startsWith('https://iap-apis.onestore.net/')));
  assert.ok(calls.every(call => call.init.headers['x-market-code'] === 'MKT_GLB'));
});
test('empty payloads fail before any network operation', async () => {
  const { client, calls } = fixture();
  await assert.rejects(client.verifyAndAcknowledge({ ...order, expectedPayload: '' }));
  assert.equal(calls.length, 0);
});
test('network failures expose no receipt or secret in the error', async () => {
  const client = new OneStoreReceiptClient({ clientId: 'test', clientSecret: 'private-secret',
    environment: 'sandbox', market: 'MKT_ONE', productId: 'removeads',
    fetch: async () => { throw new Error('private-secret receipt-token'); } });
  await assert.rejects(client.verifyAndAcknowledge(order), error => !/private-secret|receipt-token/.test(error.message));
});
