import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const errors = [], external = [], checks = [];
const out = 'artifacts/channels/package/verification';
await mkdir(out, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 852 }, locale: 'ko-KR' });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', req => { if (!req.url().startsWith('http://127.0.0.1:4186/') && !/^(blob|data):/.test(req.url())) external.push(req.url()); });
  page.on('crash', () => errors.push('crash'));
  await page.addInitScript(() => {
    localStorage.setItem('neon-trickster.v1', JSON.stringify({ unlocked: 88, bestDeaths: {}, muted: true }));
    window.__recordings = 0;
    HTMLCanvasElement.prototype.captureStream = () => { window.__recordings++; throw Error('Recording forbidden'); };
    navigator.share = async () => { throw Error('Sharing forbidden'); };
  });
  await page.goto('http://127.0.0.1:4186/?packageReview=1');
  assert.equal(await page.title(), 'Neon Trickster');
  await page.locator('#connection-notice button').click();
  await page.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  await page.waitForTimeout(3000);
  const menu = await page.evaluate(() => {
    const s = window.__game.scene.getScene('Menu');
    s.changePage(7);
    return { cards: s.children.list.filter(o => o.name?.startsWith('level-card-')).map(o => [o.getData('index'), o.getData('locked')]), shop: s.children.getByName('home-remove-ads').visible };
  });
  assert.equal(menu.shop, false); assert.equal(menu.cards.at(-1)[0], 149);
  assert(menu.cards.every(c => !c[1])); checks.push('Fresh save: stage 150 selectable, shop hidden');
  await page.screenshot({ path: `${out}/menu.png` });
  // Use the real settings hit target to test DOM dialog controls.
  await page.evaluate(() => {
    const o = window.__game.scene.getScene('Menu').children.getByName('home-settings');
    const pointer = { id: 1, getDistance: () => 0, getDuration: () => 100 };
    const event = { stopPropagation() {} };
    o.emit('pointerdown', pointer, 0, 0, event); o.emit('pointerup', pointer, 0, 0, event);
  });
  await page.waitForSelector('.settings-dialog');
  assert.equal(await page.locator('.settings-links, [data-action="buy-remove-ads"], [data-action="game-center"]').count(), 0);
  await page.screenshot({ path: `${out}/settings.png` });
  const sound = page.locator('[data-setting="sound"]');
  await sound.click();
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  await page.locator('#connection-notice button').click();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('neon-trickster.package.v1')).muted), true);
  await page.evaluate(() => {
    const s = window.__game.scene.getScene('Menu');
    s.input.keyboard.emit('keydown-ESC');
  });
  await page.waitForSelector('.settings-dialog');
  assert.equal(await page.locator('[data-setting="sound"]').getAttribute('aria-pressed'), 'false');
  checks.push('HTML5 game title, internet notice and sound setting persist after reload');
  await page.locator('[data-action="confirm-settings"]').click();
  await page.evaluate(() => window.__game.scene.getScene('Menu').start(149));
  await page.waitForFunction(() => window.__game.scene.isActive('Game') && window.__game.scene.getScene('Game').idx === 149);
  await page.waitForTimeout(1200);
  // Simulate the browser visibility signal delivered on Home/app switching.
  const paused = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('Game');
    s.state = 'play';
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    const before = s.frames;
    await new Promise(resolve => setTimeout(resolve, 200));
    const result = { state: s.state, framesUnchanged: before === s.frames };
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    return { ...result, stateOnReturn: s.state };
  });
  assert.deepEqual(paused, { state: 'paused', framesUnchanged: true, stateOnReturn: 'paused' });
  checks.push('Home/hidden visibility pauses simulation and remains paused on return');
  // Exercise input aliases, then inspect free help without death thresholds.
  for (const key of ['ArrowRight', 'd', 'Space', 'ArrowUp']) { await page.keyboard.press(key); await page.waitForTimeout(1500); }
  await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.state = 'play'; s.pause(); });
  assert(await page.evaluate(() => window.__game.scene.getScene('Game').panel.visible));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/pause.png` });
  await page.evaluate(async () => { const s = window.__game.scene.getScene('Game'); await s.peekWithAd(true); });
  await page.waitForFunction(() => { const s = window.__game.scene.getScene('Game'); return s.peeked && s.state === 'ready'; });
  assert(await page.evaluate(() => !!window.__game.scene.getScene('Game').peekGraphics?.active));
  checks.push('Free reveal from pause works with zero ad requests');
  await page.screenshot({ path: `${out}/reveal.png` });
  await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.state = 'play'; s.pause(); });
  await page.evaluate(async () => window.__game.scene.getScene('Game').skipWithAd(true));
  await page.waitForFunction(() => window.__game.scene.isActive('Menu'));
  checks.push('Skip last stage returns to menu');
  await page.evaluate(() => window.__game.scene.getScene('Menu').start(0));
  await page.waitForFunction(() => window.__game.scene.isActive('Game') && window.__game.scene.getScene('Game').idx === 0);
  await page.waitForTimeout(800);
  await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.state = 'play'; s.pause(); });
  await page.evaluate(async () => window.__game.scene.getScene('Game').skipWithAd(true));
  await page.waitForFunction(() => window.__game.scene.getScene('Game').idx === 1 && window.__game.scene.getScene('Game').state === 'ready');
  const saved = await page.evaluate(() => ({ package: JSON.parse(localStorage.getItem('neon-trickster.package.v1')), ios: JSON.parse(localStorage.getItem('neon-trickster.v1')), recordings: window.__recordings }));
  assert(saved.package.unlocked >= 1); assert.equal(saved.package.bestDeaths[0], undefined);
  assert.equal(saved.ios.unlocked, 88); assert.equal(saved.recordings, 0);
  checks.push('Free skip advances without false completion; save isolated; recording disabled');
  await page.reload(); await page.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  await page.locator('#connection-notice button').click();
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('Menu').sel), saved.package.unlocked);
  checks.push('Package progress persists after reload');
  assert.deepEqual(external, []); assert.deepEqual(errors, []);
  console.log('PASS', checks);
} finally {
  await writeFile(`${out}/review.json`, JSON.stringify({ checks, errors, external }, null, 2));
  await browser.close();
}
