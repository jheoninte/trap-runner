import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { OneStoreOrderLedger, OneStorePurchaseService } from '../server/onestore/order-ledger.mjs';

function fixture() {
  return new OneStoreOrderLedger({path:':memory:',encryptionKey:randomBytes(32),environment:'sandbox',market:'MKT_ONE',productId:'removeads'});
}
test('an order and its token belong only to their authenticated owner', () => {
  const l=fixture(); try {
    const a=l.create('A'),b=l.create('B');
    assert.throws(()=>l.attach('B',a.orderId,'secret-token'));
    l.attach('A',a.orderId,'secret-token');
    assert.throws(()=>l.attach('B',b.orderId,'secret-token'));
    assert.throws(()=>l.attach('A',a.orderId,'replacement-token'));
    assert.equal(l.receipts('B').length,0);
    assert.deepEqual(l.entitlement('A'),{owned:false});
  } finally {l.close();}
});
test('duplicate settlement is idempotent and a late successful worker cannot resurrect a refund', () => {
  const l=fixture(); try {
    const a=l.create('A'); l.attach('A',a.orderId,'token');
    l.record('A',a.orderId,'token',{owned:true,purchaseId:'purchase'});
    l.record('A',a.orderId,'token',{owned:true,purchaseId:'purchase'});
    assert.deepEqual(l.entitlement('A'),{owned:true});
    l.record('A',a.orderId,'token',{owned:false,purchaseId:'purchase'});
    l.record('A',a.orderId,'token',{owned:true,purchaseId:'purchase'});
    assert.deepEqual(l.entitlement('A'),{owned:false});
  } finally {l.close();}
});
test('one purchase cannot grant another order or be rewritten to another purchase', () => {
  const l=fixture(); try {
    const a=l.create('A'),b=l.create('B'); l.attach('A',a.orderId,'ta'); l.attach('B',b.orderId,'tb');
    l.record('A',a.orderId,'ta',{owned:true,purchaseId:'same'});
    assert.throws(()=>l.record('B',b.orderId,'tb',{owned:true,purchaseId:'same'}));
    assert.throws(()=>l.record('A',a.orderId,'ta',{owned:true,purchaseId:'different'}));
    assert.deepEqual(l.entitlement('B'),{owned:false});
  } finally {l.close();}
});
test('orders survive restart while tokens are encrypted on disk and isolated by market', () => {
  const dir=mkdtempSync(join(tmpdir(),'neon-ledger-')),path=join(dir,'orders.sqlite'),key=randomBytes(32);
  const options={path,encryptionKey:key,environment:'sandbox',market:'MKT_ONE',productId:'removeads'};
  try {
    let l=new OneStoreOrderLedger(options); const a=l.create('A'); l.attach('A',a.orderId,'sensitive-receipt-token');
    l.record('A',a.orderId,'sensitive-receipt-token',{owned:true,purchaseId:'one'}); l.close();
    assert.equal(readFileSync(path).includes(Buffer.from('sensitive-receipt-token')),false);
    l=new OneStoreOrderLedger(options);
    assert.equal(l.receipts('A')[0].purchaseToken,'sensitive-receipt-token');
    assert.deepEqual(l.entitlement('A'),{owned:true});l.close();
    l=new OneStoreOrderLedger({...options,market:'MKT_GLB'});assert.deepEqual(l.entitlement('A'),{owned:false});l.close();
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('service waits for verification and restore revokes refunded purchases', async () => {
  const l=fixture(); let refunded=false;
  try {
    const service=new OneStorePurchaseService(l,{verifyAndAcknowledge:async args=>{
      assert.ok(args.expectedPayload); return {owned:!refunded,purchaseId:'purchase'};
    }});
    const order=service.createOrder('A'); assert.deepEqual(l.entitlement('A'),{owned:false});
    assert.deepEqual(await service.settle('A',order.orderId,'token'),{owned:true});
    refunded=true;assert.deepEqual(await service.restore('A'),{owned:false});
  } finally {l.close();}
});
test('verification failure persists a retryable receipt without granting ownership', async () => {
  const l=fixture(); try {
    const service=new OneStorePurchaseService(l,{verifyAndAcknowledge:async()=>{throw new Error('offline');}});
    const order=service.createOrder('A'); await assert.rejects(service.settle('A',order.orderId,'token'));
    assert.equal(l.receipts('A').length,1); assert.deepEqual(l.entitlement('A'),{owned:false});
  } finally {l.close();}
});
