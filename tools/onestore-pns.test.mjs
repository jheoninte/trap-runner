import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { verifyPaymentNotification } from '../server/onestore/pns-verifier.mjs';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const config = {publicKey, clientId:'test-app', productId:'removeads', environment:'sandbox', market:'MKT_ONE'};
const message = {msgVersion:'3.2.0D', clientId:'test-app', productId:'removeads',
  environment:'SANDBOX', marketCode:'MKT_ONE', messageType:'SINGLE_PAYMENT_TRANSACTION',
  purchaseState:'COMPLETED', purchaseId:'purchase', purchaseToken:'token',
  developerPayload:'server-order', purchaseTimeMillis:1234};
function signed(body) {
  return JSON.stringify({...body, signature:sign('RSA-SHA512',Buffer.from(JSON.stringify(body)),privateKey).toString('base64')});
}
test('accepts authentic completion and cancellation without granting entitlement', () => {
  assert.equal(verifyPaymentNotification(signed(message),config).purchaseState,'COMPLETED');
  assert.equal(verifyPaymentNotification(signed({...message,purchaseState:'CANCELED'}),config).purchaseState,'CANCELED');
});
test('rejects tampering, malformed input and wrong signer', () => {
  assert.throws(()=>verifyPaymentNotification(signed(message).replace('server-order','stolen-order'),config));
  assert.throws(()=>verifyPaymentNotification('{',config));
  assert.throws(()=>verifyPaymentNotification(' '.repeat(32769),config));
  const other=generateKeyPairSync('rsa',{modulusLength:2048});
  assert.throws(()=>verifyPaymentNotification(signed(message),{...config,publicKey:other.publicKey}));
});
test('rejects signed messages outside configured app, product, market or environment', () => {
  for(const field of ['clientId','productId','marketCode','environment','msgVersion','messageType','purchaseState']) {
    assert.throws(()=>verifyPaymentNotification(signed({...message,[field]:'wrong'}),config),field);
  }
  for(const value of [-1,1.5,'1234',null]) {
    assert.throws(()=>verifyPaymentNotification(signed({...message,purchaseTimeMillis:value}),config));
  }
});
