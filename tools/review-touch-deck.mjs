import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  for (const width of [667, 844]) {
    const page = await browser.newPage({ viewport: { width, height: 390 }, hasTouch: true, isMobile: true });
    await page.goto(`${process.argv[2] || 'http://127.0.0.1:5175/'}?reviewLevel=1`);
    await page.waitForFunction(() => window.__game?.scene.isActive('Game'));
    const cdp = await page.context().newCDPSession(page);
    for (const [flag, x] of [['left',128],['right',384],['jump',1088]]) {
      await page.evaluate(() => window.__game.scene.getScene('Game').scene.restart({ index: 0 }));
      await page.waitForTimeout(250);
      const r = await page.locator('canvas').boundingBox();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x:r.x+x*r.width/1280, y:r.y+786*r.height/852, id:1 }] });
      await page.waitForTimeout(60);
      const result = await page.evaluate(flag => { const s=window.__game.scene.getScene('Game'); return { held:s.touch[flag], started:s.state==='play', dismissed:s.offersDismissed, ticks:s.world.t }; },flag);
      assert(result.held && result.started && result.dismissed && result.ticks > 0, `${width} ${flag}: ${JSON.stringify(result)}`);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.equal(await page.evaluate(flag=>window.__game.scene.getScene('Game').touch[flag],flag),false);
    }
    await page.close();
  }
  console.log('PASS: fresh-stage left/right/jump touch starts gameplay and releases at both mobile widths');
} finally { await browser.close(); }
