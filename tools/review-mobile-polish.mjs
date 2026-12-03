import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless:true, channel:'msedge' });
const errors=[];
await mkdir('artifacts/polish-review',{recursive:true});
try {
for(const width of [667,844]) {
 const page=await browser.newPage({viewport:{width,height:375},locale:'ko-KR',hasTouch:true,isMobile:true});
 page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:5173/?reviewLevel=1');
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 await page.waitForTimeout(400);
 assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').cameras.main.zoom),1.22);
 const point=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game'),r=s.game.canvas.getBoundingClientRect();return {x:r.x+128*r.width/1280,y:r.y+786*r.height/852}});
 await page.mouse.move(point.x,point.y);await page.mouse.down();await page.waitForTimeout(80);
 assert(await page.evaluate(()=>window.__game.scene.getScene('Game').touch.left));
 await page.screenshot({path:`artifacts/polish-review/pressed-${width}.png`});
 await page.mouse.up();
 assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').touch.left),false);
 await page.evaluate(()=>window.__game.scene.getScene('Game').scene.restart({index:0}));await page.waitForTimeout(300);
 await page.screenshot({path:`artifacts/polish-review/enlarged-${width}.png`});
 await page.evaluate(()=>window.__game.scene.getScene('Game').goNext(1));
 await page.waitForTimeout(120);
 assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').idx),0);
 const alpha=await page.evaluate(()=>window.__game.scene.getScene('Game').children.getByName('stage-transition').alpha);
 assert(alpha>0&&alpha<1);
 await page.waitForFunction(()=>window.__game.scene.getScene('Game').idx===1&&window.__game.scene.getScene('Game').entering);
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(60);
 assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').state),'ready');await page.keyboard.up('ArrowRight');
 await page.waitForTimeout(500);
 assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return !s.entering&&!s.children.getByName('stage-transition')&&s.cameras.cameras.length===2}));
 await page.evaluate(()=>window.__game.scene.getScene('Game').scene.start('Menu'));
 await page.waitForFunction(()=>window.__game.scene.isActive('Menu'));await page.waitForTimeout(200);
 await page.evaluate(async()=>{const {showSettings}=await import('/src/settings.ts');showSettings(window.__game.scene.getScene('Menu'))});
 await page.locator('.settings-dialog').waitFor();
 assert.equal(await page.locator('.settings-dialog header button').count(),0);
 assert.equal(await page.locator('.settings-links button').count(),3);
 const geometry=await page.locator('.settings-dialog').evaluate(d=>{const h=d.querySelector('h2').getBoundingClientRect(),b=d.getBoundingClientRect(),c=d.querySelector('.confirm').getBoundingClientRect();return {heading:Math.abs((h.left+h.right)/2-(b.left+b.right)/2),confirm:Math.abs((c.left+c.right)/2-(b.left+b.right)/2),bottom:b.bottom,height:innerHeight,scroll:d.scrollHeight>d.clientHeight+1}});
 assert(geometry.heading<2&&geometry.confirm<2&&!geometry.scroll&&geometry.bottom<=geometry.height);
 await page.screenshot({path:`artifacts/polish-review/settings-${width}.png`});
 await page.locator('[data-action="confirm-settings"]').click();
 await page.screenshot({path:`artifacts/polish-review/stages-${width}.png`});
 await page.close();
}
assert.deepEqual(errors,[]);console.log('PASS: settings layout, legal links, 22% world zoom, actual held/released input, fade out/in, entry input gate, camera cleanup, small-screen captures.');
} finally {await browser.close()}
