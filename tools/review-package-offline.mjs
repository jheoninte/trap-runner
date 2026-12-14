import { createRequire } from 'node:module';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve('artifacts/channels/package/apk-extracted');
const origin = 'https://appassets.androidplatform.net';
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const errors = [], external = [], files = new Set();
try {
  const context = await browser.newContext({ offline: true, viewport: { width: 1280, height: 852 } });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) { external.push(url.href); await route.abort(); return; }
    const path = resolve(root, '.' + decodeURIComponent(url.pathname));
    assert(path.startsWith(root + sep));
    files.add(url.pathname);
    await route.fulfill({ status: 200, contentType: mime[extname(path)] || 'application/octet-stream', body: await readFile(path) });
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(origin + '/index.html?packageReview=1');
  await page.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  assert.equal(await page.locator('#connection-notice').count(), 0, 'APK is offline and must not request internet');
  await page.evaluate(() => window.__game.scene.getScene('Menu').start(149));
  await page.waitForFunction(() => window.__game.scene.isActive('Game') && window.__game.scene.getScene('Game').idx === 149);
  await page.waitForTimeout(800);
  await page.mouse.click(680, 650, { delay: 100 });
  const states = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('Game');
    s.offersDismissed = true; s.beginPlay();
    const tick = s.world.t;
    await new Promise(resolve => setTimeout(resolve, 100));
    const advanced = s.world.t > tick;
    window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive: false } }));
    const onHome = s.state;
    window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive: true } }));
    return { advanced, onHome, onReturn: s.state, stage: s.idx + 1 };
  });
  assert.deepEqual(states, { advanced: true, onHome: 'paused', onReturn: 'paused', stage: 150 });
  // All music files are bundled and accessible at the virtual local origin.
  for (const file of ['bgm_menu.mp3', 'bgm_stage_1.mp3', 'bgm_stage_2.mp3', 'bgm_stage_3.mp3', 'bgm_stage_4.mp3']) {
    const decoded = await page.evaluate(async file => {
      const buffer = await (await fetch('audio/' + file)).arrayBuffer();
      const ctx = new AudioContext(); const decoded = await ctx.decodeAudioData(buffer); await ctx.close();
      return decoded.duration;
    }, file);
    assert(decoded > 1);
  }
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'deliveries/Neon-Trickster-Package-2026-12-10/04-Verification/offline-apk-assets.png' });
  await writeFile('deliveries/Neon-Trickster-Package-2026-12-10/04-Verification/offline-browser.json', JSON.stringify({
    result: 'PASS', networkOffline: true, states, assetsServedFromAPK: files.size, musicFilesDecoded: 5, errors, external,
    limit: 'Desktop WebView-equivalent asset execution and lifecycle events. Actual Android installation, Home button, and 32/64-bit devices not tested.' }, null, 2));
  console.log('PASS APK assets run with networking offline, stage 150, lifecycle pause, all 5 tracks decode');
} finally { await browser.close(); }
