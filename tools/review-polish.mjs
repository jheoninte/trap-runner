// Browser regression coverage for full-bleed scenery, home IAP and disposable end effects.
// Native StoreKit is replaced only inside this test page; no web purchase entitlement exists.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const channel = process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
const url = process.argv[2] || 'http://127.0.0.1:5173/';
const output = path.resolve('artifacts/polish-review');
await mkdir(output, { recursive: true });
const errors = [], report = [];
async function active(page, scene) { await page.waitForFunction(name => window.__game?.scene.isActive(name), scene); }
async function tap(page, name) {
  const point = await page.evaluate(name => {
    const s = window.__game.scene.getScene('Menu'), o = s.children.getByName(name);
    const r = s.game.canvas.getBoundingClientRect(), camera = s.cameras.main;
    return { x: r.left + (o.x - camera.scrollX) * r.width / s.scale.width,
      y: r.top + (o.y - camera.scrollY) * r.height / s.scale.height };
  }, name);
  await page.mouse.click(point.x, point.y);
}
async function bounds(page) {
  return page.evaluate(() => {
    const g = window.__game, s = g.scene.getScene(g.scene.isActive('Menu') ? 'Menu' : 'Title');
    const r = g.canvas.getBoundingClientRect(), camera = s.cameras.main;
    const rect = o => ({ left: r.left + (o.x - o.displayWidth / 2 - camera.scrollX) * r.width / s.scale.width,
      right: r.left + (o.x + o.displayWidth / 2 - camera.scrollX) * r.width / s.scale.width,
      top: r.top + (o.y - o.displayHeight / 2 - camera.scrollY) * r.height / s.scale.height,
      bottom: r.top + (o.y + o.displayHeight / 2 - camera.scrollY) * r.height / s.scale.height });
    return { canvas: { x: r.x, y: r.y, width: r.width, height: r.height },
      camera: { x: camera.scrollX, y: camera.scrollY, width: camera.width, height: camera.height }, size: {width:s.scale.width,height:s.scale.height},
      images: s.children.list.filter(o => o.type === 'Image' && ['bg', 'title-chamber'].includes(o.texture?.key)).map(rect),
      controls: s.children.list.filter(o => ['home-settings', 'home-language', 'home-remove-ads'].includes(o.name)).map(o => ({ name: o.name, ...rect(o) })) };
  });
}
try {
  for (const viewport of [{ width: 1882, height: 870 }, { width: 844, height: 390 }, { width: 667, height: 375 }]) {
    const page = await browser.newPage({ viewport, locale: 'ko-KR', isMobile: true, hasTouch: true });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('crash', () => errors.push('page crashed'));
    page.on('request', r => { if (/poki\.(com|io)/.test(r.url())) errors.push(`Unexpected Poki request: ${r.url()}`); });
    await page.addInitScript(() => {

    });
    const safe = viewport.width === 667 ? { top: 0, left: 0, right: 0, bottom: 0 }
      : { top: 0, left: 44, right: 44, bottom: 21 };
    // Desktop Chromium lacks native notch emulation; override the same inset
    // tokens that default to WKWebView's env(safe-area-inset-*).
    await page.addInitScript(safe => document.addEventListener('DOMContentLoaded', () => {
      for (const [side, pixels] of Object.entries(safe)) document.documentElement.style.setProperty(`--safe-${side}`, `${pixels}px`);
    }), safe);
    await page.goto(url); await active(page, 'Title');
    for (const scene of ['Title', 'Menu']) {
      await active(page, scene);
      const b = await bounds(page);
      assert(Math.abs(b.canvas.width - viewport.width) < 2 && Math.abs(b.canvas.height - viewport.height) < 2, `${scene} fills viewport`);
      assert(Math.abs(b.canvas.x) < 1 && Math.abs(b.canvas.y) < 1, `${scene} reaches screen edges`);
      assert(b.images.every(r => r.left <= 1 && r.top <= 1 && r.right >= viewport.width - 1 && r.bottom >= viewport.height - 1), 'background covers canvas');
      assert(b.controls.every(r => r.left >= safe.left && r.right <= viewport.width - safe.right && r.top >= safe.top && r.bottom <= viewport.height - safe.bottom), 'controls stay inside safe area');
      report.push({ viewport, safe, scene, ...b });
      await page.screenshot({ path: path.join(output, `${scene}-${viewport.width}.png`) });
    }
    await tap(page, 'home-remove-ads');
    await page.locator('.game-dialog').waitFor();
    assert(await page.locator('.remove-ads-dialog .product-hero img').isVisible());
    assert(await page.locator('.game-dialog').evaluate(d => d.scrollWidth <= d.clientWidth + 1), 'product has no horizontal clipping');

    assert(await page.locator('.product-details').innerText().then(t => t.includes('영구적') && t.includes('보상')));
    await page.waitForFunction(() => document.querySelector('.product-status').textContent.includes('나중'));
    assert.equal(await page.locator('[data-action="buy-remove-ads"]').isVisible(), false, 'unavailable product cannot be purchased');
    assert(await page.evaluate(() => !window.__game.scene.getScene('Menu').input.keyboard.enabled));
    await page.keyboard.press('Escape');
    assert(await page.evaluate(() => window.__game.scene.getScene('Menu').input.keyboard.enabled));
    // All purchase result paths share the production dialog, with only its service mocked.
    await page.evaluate(async () => {
      const resource = performance.getEntriesByType('resource').find(r => new URL(r.name).pathname === '/src/mobile/purchases.ts');
      const { purchases: p } = await import(resource.name); window.purchaseFixture = p;
      p.loadProduct = async () => { p.displayPrice = '₩4,400'; return true; };
      p.buy = async () => { window.buyCalls = (window.buyCalls || 0) + 1; if (window.buyResult === 'purchased') p.owned = true; return window.buyResult; };
      p.restore = async () => { p.owned = true; return 'restored'; };
    });
    await tap(page, 'home-remove-ads');
    const buy = page.locator('[data-action="buy-remove-ads"]');
    await buy.waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => window.buyCalls || 0), 0, 'opening description never buys');
    for (const [result, phrase] of [['cancelled', '취소'], ['pending', '승인'], ['failed', '나중']]) {
      await page.evaluate(result => { window.buyResult = result; }, result);
      await buy.click(); await page.waitForFunction(phrase => document.querySelector('.product-status').textContent.includes(phrase), phrase);
      assert.equal(await page.evaluate(() => window.purchaseFixture.owned), false);
    }
    assert(await page.locator('.game-dialog').evaluate(d => d.scrollHeight <= d.clientHeight + 1), 'landscape product and restore button fit without scrolling');
    await page.screenshot({ path: path.join(output, `shop-${viewport.width}.png`) });
    await page.locator('[data-action="restore-purchases"]').click();
    await page.waitForFunction(() => window.__game.scene.getScene('Menu').children.getByName('home-remove-ads').alpha < 1);
    assert.equal(await buy.isVisible(), false);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { window.purchaseFixture.owned = false; window.buyResult = 'purchased'; });
    await tap(page, 'home-remove-ads'); await buy.waitFor({ state: 'visible' }); await buy.click();
    await page.waitForFunction(() => document.querySelector('.product-status').textContent.includes('제거 완료'));
    assert.equal(await buy.isVisible(), false);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.game-dialog').count(), 0, 'purchase result retains a working Escape target');
    await page.keyboard.press('Enter'); await active(page, 'Game');
    // The unchanged 1280x720 level sits above a dedicated 132px finger deck.
    assert(await page.evaluate(() => window.__game.scale.width === 1280 && window.__game.scale.height === 852));
    assert(await page.evaluate(() => {
      const s = window.__game.scene.getScene('Game'), scale = s.game.canvas.getBoundingClientRect().height / s.scale.height;
      return ['left', 'right', 'jump'].every(flag => {
        const z = s.children.getByName(`touch-${flag}`);
        return z.y === 720 && z.height * scale >= 48;
      });
    }), 'touch targets sit below the map and have at least 48 physical pixels of height');
    const right = await page.evaluate(() => {
      const s = window.__game.scene.getScene('Game'), r = s.game.canvas.getBoundingClientRect();
      s.offersDismissed = true;
      return { x: r.x + 384 * r.width / 1280, y: r.y + 786 * r.height / 852 };
    });
    await page.mouse.move(right.x, right.y); await page.mouse.down(); await page.waitForTimeout(120);
    assert(await page.evaluate(() => window.__game.scene.getScene('Game').touch.right), 'deck accepts movement');
    await page.mouse.up(); await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => window.__game.scene.getScene('Game').touch.right), false, 'release clears movement');
    await page.mouse.down(); await page.waitForTimeout(80); await page.keyboard.press('Escape');
    assert(await page.evaluate(() => {
      const s = window.__game.scene.getScene('Game'); return s.state === 'paused' && !s.touch.right && s.touchPointers.right.size === 0;
    }), 'pausing while holding clears pointer ownership');
    await page.mouse.up(); await page.keyboard.press('Escape'); await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(output, `touch-deck-${viewport.width}.png`) });
    await page.waitForTimeout(1500);
    for (const key of ['ArrowRight', 'Space', 'ArrowLeft', 'r']) {
      await page.keyboard.down(key); await page.waitForTimeout(120); await page.keyboard.up(key);
    }
    await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.state = 'play'; s.world.dead = true; s.world.deathCause = 'spike'; s.onDeath(); });
    await page.waitForTimeout(180);
    await page.screenshot({ path: path.join(output, `death-${viewport.width}.png`) });
    await page.waitForTimeout(1500);
    assert(await page.evaluate(() => !window.__game.scene.getScene('Game').children.getByName('end-ceremony')), 'failure ceremony cleans up');
    const seeds = [];
    for (const index of [0, 0, 7, 18]) {
      await page.evaluate(index => { window.__game.scene.getScene('Game').scene.restart({ index }); }, index);
      await page.waitForTimeout(200);
      seeds.push(await page.evaluate(() => window.__game.scene.getScene('Game').children.getByName('map-backdrop').getData('seed')));
      await page.screenshot({ path: path.join(output, `map-${viewport.width}-${index}-${seeds.length}.png`) });
    }
    assert.equal(new Set(seeds).size, seeds.length, 'new visits vary scenery');
    await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.world.x = 900; s.world.y = 480; s.state = 'play'; s.onWin(); });
    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(output, `clear-${viewport.width}.png`) });
    await page.waitForTimeout(1400);
    assert(await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); return !!s.panel && !s.children.getByName('end-ceremony'); }), 'clear ceremony transitions to result');
    await page.screenshot({ path: path.join(output, `result-${viewport.width}.png`) });
    await page.evaluate(() => { window.__game.scene.getScene('Game').scene.start('Menu'); }); await active(page, 'Menu');
    await page.setViewportSize({ width: viewport.width - 40, height: viewport.height });
    await page.waitForTimeout(250);
    const resized = await bounds(page);
    assert(Math.abs(resized.canvas.width - (viewport.width - 40)) < 2, 'full bleed updates after resize');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => { window.__game.scene.getScene('Menu').scene.start('Game', { index: 0 }); });
    await active(page, 'Game');
    await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.state = 'play'; s.onWin(); });
    assert.equal(await page.evaluate(() => window.__game.scene.getScene('Game').ceremony.list.length), 2, 'reduced motion omits screen fragments');
    await page.close();
  }
  assert.deepEqual(errors, [], 'no browser load, idle, input or transition errors');
  await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log('PASS: full-bleed title/home + safe-area controls, resize, product details / local price / cancel / pending / failure / restore, gameplay viewport, varied backgrounds, death cleanup, clear result, reduced motion, load / idle / input smoke.');
  console.log(`Screenshots and layout report: ${output}`);
} catch (error) { console.error('Browser errors:', errors); throw error; }
finally { await browser.close(); }
