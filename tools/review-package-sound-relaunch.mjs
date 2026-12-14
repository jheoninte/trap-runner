import { createRequire } from 'node:module';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('artifacts/channels/package/relaunch', { recursive: true });
const profile = await mkdtemp('artifacts/channels/package/relaunch/profile-');
const options = { headless: true, channel: 'msedge', viewport: { width: 1280, height: 852 } };
const openSettings = page => page.evaluate(() => window.__game.scene.getScene('Menu').input.keyboard.emit('keydown-ESC'));
let context = await chromium.launchPersistentContext(profile, options);
try {
  let page = context.pages()[0];
  await page.goto('http://127.0.0.1:4186/?packageReview=1');
  await page.locator('#connection-notice button').click();
  await page.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  await openSettings(page);
  await page.locator('[data-setting="sound"]').click();
  assert.equal(await page.locator('[data-setting="sound"]').getAttribute('aria-pressed'), 'false');
  await context.close();
  context = await chromium.launchPersistentContext(profile, options);
  page = context.pages()[0];
  await page.goto('http://127.0.0.1:4186/?packageReview=1');
  await page.locator('#connection-notice button').click();
  await page.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  await openSettings(page);
  assert.equal(await page.locator('[data-setting="sound"]').getAttribute('aria-pressed'), 'false');
  await page.screenshot({ path: 'deliveries/Neon-Trickster-Package-2026-12-10/04-Verification/sound-after-browser-relaunch.png' });
  await writeFile('deliveries/Neon-Trickster-Package-2026-12-10/04-Verification/sound-relaunch.json', JSON.stringify({
    result: 'PASS', method: 'Changed sound in UI, closed Edge process, launched a new Edge process with the same isolated disk profile.',
    soundAfterRestart: 'off', browser: 'Microsoft Edge', privateUserProfileUsed: false }, null, 2));
  console.log('PASS sound setting survives actual browser process close and relaunch');
} finally { await context.close(); }
