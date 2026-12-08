import { verify, constants } from 'node:crypto';

const fail = () => { throw new Error('Payment notification rejected'); };

// Server only. A valid signature authenticates the notification, not ownership:
// always requery V7 and match a durable server order before changing entitlement.
export function verifyPaymentNotification(raw, { publicKey, clientId, productId, environment, market }) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 32_768
    || !['sandbox', 'production'].includes(environment)
    || !['MKT_ONE', 'MKT_GLB'].includes(market) || !clientId || !productId) fail();
  let body;
  try { body = JSON.parse(raw); } catch { fail(); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail();
  const signature = body.signature;
  if (typeof signature !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(signature)) fail();
  delete body.signature;
  try {
    if (!verify('RSA-SHA512', Buffer.from(JSON.stringify(body), 'utf8'),
      { key: publicKey, padding: constants.RSA_PKCS1_PADDING }, Buffer.from(signature, 'base64'))) fail();
  } catch { fail(); }
  const sandbox = environment === 'sandbox';
  if (!['3.1.0', '3.2.0'].map(v => v + (sandbox ? 'D' : '')).includes(body.msgVersion)
    || body.clientId !== clientId || body.productId !== productId
    || body.environment !== (sandbox ? 'SANDBOX' : 'COMMERCIAL')
    || body.marketCode !== market || body.messageType !== 'SINGLE_PAYMENT_TRANSACTION'
    || !['COMPLETED', 'CANCELED'].includes(body.purchaseState)) fail();
  for (const field of ['purchaseId', 'purchaseToken', 'developerPayload']) {
    if (typeof body[field] !== 'string' || !body[field] || body[field].length > 256) fail();
  }
  if (!Number.isSafeInteger(body.purchaseTimeMillis) || body.purchaseTimeMillis < 0) fail();
  return Object.freeze(body);
}
