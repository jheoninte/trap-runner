import test from 'node:test';
import assert from 'node:assert/strict';
import { audio } from '../src/audio';

function pendingResume() {
  const engine = new (audio.constructor as new () => any)();
  let calls=0;
  let complete!: () => void;
  const pending=new Promise<void>(resolve=>complete=resolve);
  engine.ctx={state:'suspended',resume:()=>{calls++;return pending;}};
  return {engine,get calls(){return calls;},complete};
}

test('a gesture retries resume even when an earlier resume promise is still pending', async () => {
  const probe=pendingResume();
  probe.engine.recover();
  assert.equal(probe.calls,1);
  probe.engine.unlock();
  assert.equal(probe.calls,2,'pending non-gesture resume swallowed the user gesture');
  probe.engine.ctx.state='running';probe.complete();await Promise.resolve();
});
test('non-gesture recovery requests coalesce while resume is pending', async () => {
  const probe=pendingResume();probe.engine.recover();probe.engine.recover();
  assert.equal(probe.calls,1);
  probe.engine.ctx.state='running';probe.complete();await Promise.resolve();
});
test('gesture retries still respect ad/background suspension and closed contexts', () => {
  for(const barrier of ['suspended','background']){
    const probe=pendingResume();probe.engine[barrier]=true;probe.engine.unlock();assert.equal(probe.calls,0,barrier);
  }
  const probe=pendingResume();probe.engine.ctx.state='closed';probe.engine.unlock();assert.equal(probe.calls,0);
});
