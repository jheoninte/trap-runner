import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {existsSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[]; const folder='artifacts/line-ads-panel-fix-20261214';mkdirSync(folder,{recursive:true});
try {
 const page=await browser.newPage({viewport:{width:844,height:390}});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(() => { window.confirm = () => false; });
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==='static.line-scdn.net')return route.fulfill({contentType:'text/javascript',body:'window.liff={init:async()=>{},isInClient:()=>true};'});
  if(u.hostname==='yads.c.yimg.jp')return route.fulfill({contentType:'text/javascript',body:`window.requests=[];window.YJ_YADS={tasks:{push(t){window.requests.push(t);const e=document.getElementById(t.yads_parent_element);if(!e)throw Error('slot missing');window.adElement=e;}}};`});
  if(u.hostname==='neon-trickster-line-published.pages.dev'){
   const file=resolve(process.env.LINE_ADS_BUILD_DIR || 'artifacts/channels/line/web','.'+(u.pathname==='/'?'/index.html':u.pathname));
   if(existsSync(file))return route.fulfill({path:file});
  }
  return route.abort();
 });
 await page.goto('https://neon-trickster-line-published.pages.dev/?thumb=1');
 await page.waitForFunction(()=>window.__game?.scene.isActive('Menu'));
 await page.waitForTimeout(3000);
 await page.evaluate(()=>window.__game.scene.getScene('Menu').scene.start('Game',{index:0}));
 await page.waitForFunction(()=>window.__game.scene.isActive('Game'));
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(600);await page.keyboard.press('Space');await page.keyboard.up('ArrowRight');
 for(let i=0;i<6;i++){await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.waitForTimeout(900);}

 await page.evaluate(()=>window.__game.scene.getScene('Game').scene.restart({index:1}));
 await page.waitForTimeout(700);
 await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');window.finished=false;s.peekWithAd(false).then(()=>window.finished=true);});
 await page.locator('[data-action="line-watch-ad"]').click();
 await page.waitForFunction(()=>window.requests?.length===1);
 const during=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return {state:s.state,peeked:s.peeked,panel:!!s.panel};});
 assert.equal(during.state,'break');assert.equal(during.peeked,false);assert.equal(during.panel,true);
 await page.evaluate(()=>window.adElement.dispatchEvent(new Event('rewardAdGranted')));
 assert.equal(await page.evaluate(()=>window.finished),false);
 await page.evaluate(()=>window.adElement.dispatchEvent(new Event('adClosed')));
 await page.waitForFunction(()=>window.finished);
 const after=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return {state:s.state,peeked:s.peeked,panel:!!s.panel,peekGraphics:!!s.peekGraphics};});
 await page.screenshot({path:folder+(process.argv.includes('--before')?'/before.png':'/after.png')});
 writeFileSync(folder+(process.argv.includes('--before')?'/before.json':'/after.json'),JSON.stringify({during,after,errors},null,2));
 assert.equal(after.peeked,true);assert.equal(after.peekGraphics,true);assert.equal(after.state,'ready');
 assert.equal(after.panel,false,'Completed trap preview must dismiss the ad-loading panel');

 const old=await page.evaluate(()=>{window.oldAdElement=window.adElement;const s=window.__game.scene.getScene('Game');return s.world.x;});
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(180);await page.keyboard.up('ArrowRight');
 assert.notEqual(await page.evaluate(()=>window.__game.scene.getScene('Game').world.x),old,'movement must resume');
 await page.evaluate(()=>window.__game.scene.getScene('Game').scene.restart({index:1}));await page.waitForTimeout(600);
 // Inverse: closing before the reward signal must retain failure UI without revealing traps.
 await page.evaluate(()=>{window.finished=false;window.__game.scene.getScene('Game').peekWithAd(false).then(()=>window.finished=true);});
 await page.locator('[data-action="line-watch-ad"]').click();await page.waitForFunction(()=>window.requests.length===2);
 await page.evaluate(()=>window.adElement.dispatchEvent(new Event('adClosed')));await page.waitForFunction(()=>window.finished);
 assert.deepEqual(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return [s.peeked,!!s.panel,s.state];}),[false,true,'panel']);
 // Retry from the failure panel; stale and duplicate events must not grant early or undo completion.
 await page.evaluate(()=>{window.finished=false;window.__game.scene.getScene('Game').peekWithAd(false).then(()=>window.finished=true);});
 await page.locator('[data-action="line-watch-ad"]').click();await page.waitForFunction(()=>window.requests.length===3);
 await page.evaluate(()=>{window.oldAdElement.dispatchEvent(new Event('rewardAdGranted'));window.oldAdElement.dispatchEvent(new Event('adClosed'));});
 assert.equal(await page.evaluate(()=>window.finished),false);
 await page.evaluate(()=>{const e=window.adElement;e.dispatchEvent(new Event('rewardAdGranted'));e.dispatchEvent(new Event('rewardAdGranted'));e.dispatchEvent(new Event('adClosed'));e.dispatchEvent(new Event('adClosed'));});
 await page.waitForFunction(()=>window.finished);
 assert.deepEqual(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return [s.peeked,!!s.panel,s.state];}),[true,false,'ready']);
 // Completion from the trouble-panel flow restarts the same stage with preview preserved.
 await page.evaluate(()=>window.__game.scene.getScene('Game').scene.restart({index:1}));await page.waitForTimeout(600);
 await page.evaluate(()=>{window.__game.scene.getScene('Game').peekWithAd(true);});
 await page.locator('[data-action="line-watch-ad"]').click();await page.waitForFunction(()=>window.requests.length===4);
 await page.evaluate(()=>{window.adElement.dispatchEvent(new Event('rewardAdGranted'));window.adElement.dispatchEvent(new Event('adClosed'));});
 await page.waitForTimeout(800);
 assert.deepEqual(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return [s.peeked,!!s.panel,s.idx];}),[true,false,1]);
 // Stage-skip reward still transitions once; no trap-preview fix should inhibit it.
 await page.evaluate(()=>{window.__game.scene.getScene('Game').skipWithAd(false);});
 await page.locator('[data-action="line-watch-ad"]').click();await page.waitForFunction(()=>window.requests.length===5);
 await page.evaluate(()=>{window.adElement.dispatchEvent(new Event('rewardAdGranted'));window.adElement.dispatchEvent(new Event('adClosed'));});
 await page.waitForFunction(()=>window.__game.scene.getScene('Game').idx===2);
 assert.equal(await page.evaluate(()=>!!window.__game.scene.getScene('Game').panel),false);
 writeFileSync(folder+'/adversarial.json',JSON.stringify({movement:'pass',closeWithoutReward:'pass',retry:'pass',staleDuplicateEvents:'pass',fromTroublePanel:'pass',skipTransition:'pass',errors},null,2));
 console.log('PASS actual gameplay: preview success removes loading, input resumes, close-only fails, retry/stale/duplicates, trouble-panel restart, skip transition');

 assert.deepEqual(errors,[]);
}finally{await browser.close();}
