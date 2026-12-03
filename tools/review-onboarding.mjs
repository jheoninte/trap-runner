// Focused UI/input contract checks. Ad service is replaced only in the test page.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const channel = process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
const base = process.argv[2] || 'http://127.0.0.1:5173/';
const output = path.resolve('artifacts/polish-review'); await mkdir(output, { recursive: true });
const errors = [];
async function game(page) {
  await page.goto(`${base}?reviewLevel=1`);
  await page.waitForFunction(() => window.__game?.scene.isActive('Game'));
}
async function tap(page, name) {
  const p = await page.evaluate(name => {
    const s = window.__game.scene.getScene('Game');
    const o = s.children.getByName(name) || s.panel?.getByName(name);
    if (!o) throw new Error(`Missing ${name}`);
    const r = s.game.canvas.getBoundingClientRect();
    return { x: r.x + o.x * r.width / s.scale.width, y: r.y + o.y * r.height / s.scale.height };
  }, name);
  await page.mouse.click(p.x, p.y);
}
async function panel(page, phrase) {
  await page.waitForFunction(phrase => {
    const s = window.__game.scene.getScene('Game');
    return s.panel?.list.some(o => o.text?.includes(phrase)) && s.panel.alpha === 1;
  }, phrase);
}
try {
  for (const viewport of [{width:844,height:390}, {width:667,height:375}, {width:1280,height:720}]) {
    const page = await browser.newPage({ viewport, locale:'ko-KR', isMobile:true, hasTouch:true });
    page.setDefaultTimeout(10000);
    console.log(`Checking ${viewport.width}px`);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if(m.type() === 'error') errors.push(m.text()); });
    await game(page);
    assert(await page.evaluate(() => !!window.__game.scene.getScene('Game').controlGuide), 'fresh player sees the guide');
    const hud = await page.evaluate(() => {
      const s = window.__game.scene.getScene('Game'), r = s.game.canvas.getBoundingClientRect(), scale = r.width/s.scale.width;
      return ['hud-menu','hud-sound','hud-pause'].map(name => {
        const o = s.children.getByName(name), b = o.getBounds();
        return { x:b.x*scale, y:b.y*scale, w:b.width*scale, h:b.height*scale, right:b.right*scale, bottom:b.bottom*scale };
      });
    });
    assert(hud.every(b => b.w >= 47.9 && b.h >= 47.9 && b.y >= 0), 'all top controls are at least 48px');
    assert(hud[1].x - hud[0].right >= 7.9 && hud[2].x - hud[1].right >= 7.9, '8px spacing');
    await page.screenshot({path:path.join(output,`guide-hud-${viewport.width}.png`)});
    // Actual pointer interaction acknowledges the guide; reload keeps the acknowledgement.
    const control = await page.evaluate(() => {
      const s=window.__game.scene.getScene('Game'),r=s.game.canvas.getBoundingClientRect();
      return {x:r.x+384*r.width/1280,y:r.y+786*r.height/852};
    });
    await page.touchscreen.tap(control.x, control.y);
    await page.waitForFunction(() => !window.__game.scene.getScene('Game').controlGuide);
    assert(await page.evaluate(() => JSON.parse(localStorage.getItem('neon-trickster.v1')).controlsIntroduced));
    await game(page);
    assert.equal(await page.evaluate(() => !!window.__game.scene.getScene('Game').controlGuide), false, 'guide stays dismissed');
    await tap(page,'hud-sound');
    assert(await page.evaluate(() => JSON.parse(localStorage.getItem('neon-trickster.v1')).muted), 'large sound button is clickable');
    // Resolve a service promise later: the loading state cannot grant rewards or move gameplay.
    await page.evaluate(async () => {
      const resource=performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname==='/src/platform.ts');
      const { platform }=await import(resource.name); window.adFixture=platform;
      platform.native=true;
      platform.rewardedBreak=async (...args)=> {window.adCalls=(window.adCalls||0)+1;window.lastPlacement=args[2];return new Promise(resolve=>window.finishAd=resolve);};
      const s=window.__game.scene.getScene('Game'); window.framesBefore=s.frames; void s.peekWithAd(false);
    });
    await panel(page,'불러오는 중');
    await page.waitForTimeout(250);
    assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.state==='break'&&!s.peeked&&s.frames===window.framesBefore;}));
    await page.evaluate(()=>window.finishAd(false)); await panel(page,'완료하지');
    assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').peeked),false);
    await page.screenshot({path:path.join(output,`ad-failure-${viewport.width}.png`)});
    await tap(page,'다시 도전'); await panel(page,'불러오는 중');
    assert.equal(await page.evaluate(()=>window.adCalls),2,'retry issues one new request');
    await page.evaluate(()=>window.finishAd(true));
    await page.waitForFunction(()=>window.__game.scene.getScene('Game').peeked);
    assert.equal(await page.evaluate(()=>window.lastPlacement),'trap_preview');
    // Skip failure must keep progress and return to the trouble panel, rather than silently granting a skip.
    await page.evaluate(()=>{
      const s=window.__game.scene.getScene('Game'); window.unlockedBefore=JSON.parse(localStorage.getItem('neon-trickster.v1')).unlocked;
      s.showTroublePanel(); void s.skipWithAd();
    });
    await panel(page,'불러오는 중'); await page.evaluate(()=>window.finishAd(false)); await panel(page,'완료하지');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('neon-trickster.v1')).unlocked),await page.evaluate(()=>window.unlockedBefore));
    await tap(page,'돌아가기'); await panel(page,'꽤 어렵');
    // A thrown service failure uses the same recovery path; web explains the native-only availability.
    await page.evaluate(async()=>{
      const s=window.__game.scene.getScene('Game'); s.hidePanel();s.state='ready';
      window.adFixture.native=false;window.adFixture.rewardedBreak=async()=>{throw new Error('fixture network failure');};
      await s.skipWithAd(false);
    });
    await panel(page,'iOS 앱');
    assert(await page.evaluate(()=>!window.__game.scene.getScene('Game').panel.list.some(o=>o.name==='다시 도전')),'web avoids an unsupported retry loop');
    console.log('Checking web return');
    await tap(page,'돌아가기');
    console.log('Clicked web return', await page.evaluate(()=>window.__game.scene.getScene('Game').state));
    await page.waitForFunction(()=>window.__game.scene.getScene('Game').state==='ready');
    // Resize relayouts the top controls.
    await page.setViewportSize({width:viewport.width-40,height:viewport.height});
    await page.waitForTimeout(180);
    assert(await page.evaluate(()=>{
      const s=window.__game.scene.getScene('Game'),scale=s.game.canvas.getBoundingClientRect().width/s.scale.width;
      return s.children.getByName('hud-pause').getBounds().width*scale>=47.9;
    }));
    await tap(page, 'hud-menu');
    await page.waitForFunction(() => window.__game.scene.isActive('Menu'));
    assert(await page.evaluate(() => {
      const s=window.__game.scene.getScene('Menu');
      return s.cards.slice(1).every((c,i)=>!c.input?.enabled && c.getByName('stage-lock')
        && c.list.filter(o=>o.type==='Text').every(o=>o.text===String(i+2)))
        && s.cards[0].input.enabled && !s.cards[0].getByName('stage-lock');
    }), 'locked cards show an icon and number only, and remain disabled');
    await page.screenshot({path:path.join(output,`locked-levels-${viewport.width}.png`)});
    await page.evaluate(async()=>{
      const resource=performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname==='/src/save.ts');
      const {save}=await import(resource.name);save.unlocked=1;
      window.__game.scene.getScene('Menu').scene.restart();
    });
    await page.waitForFunction(()=>window.__game.scene.getScene('Menu').cards[1].input?.enabled);
    assert(await page.evaluate(()=>!window.__game.scene.getScene('Menu').cards[1].getByName('stage-lock')), 'unlocking restores the playable card');
    await page.close();
  }
  const quiet=await browser.newPage({viewport:{width:667,height:375},reducedMotion:'reduce'});
  await game(quiet);
  assert(await quiet.evaluate(()=>{
    const s=window.__game.scene.getScene('Game');return !!s.controlGuide&&s.controlGuide.list.every(o=>s.tweens.getTweensOf(o).length===0);
  }),'reduced motion uses static guide outlines');
  await quiet.close();
  assert.deepEqual(errors,[]);
  console.log('PASS: 48px top controls + spacing + resize; first-control guide + persistence + reduced motion; ad loading/failure/retry/success/back, skip protection and web fallback.');
} catch (error) { console.error('Review failure:', error); throw error; } finally {await browser.close();}
