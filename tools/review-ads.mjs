// Local browser regression: real scene/platform routing, with native ad presentation stubbed.
// NativeAdService's SDK lifecycle and policy cases are covered by npm run test:mobile.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.argv[2] || 'http://127.0.0.1:5174/';
const out = 'artifacts/campaign/ads';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true,
  ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
const errors = [], checks = [];

async function pageWithAds(native) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, locale: 'ko-KR' });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('crash', () => errors.push('page crashed'));
  await page.addInitScript(() => {
    localStorage.setItem('neon-trickster.v1', JSON.stringify({ unlocked: 8, bestDeaths: {}, bestTime: {},
      muted: true, lang: 'ko', controlsIntroduced: true }));
    window.adCalls = [];
  });
  if (native) await page.route('**/src/mobile/config.ts*', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/const isIOS = [^;]+;/, 'const isIOS = true;');
    assert(body.includes('const isIOS = true;'), 'native fixture applied');
    await route.fulfill({ response, body });
  });
  await page.route('**/src/mobile/ads.ts*', async route => {
    const response = await route.fetch();
    const body = await response.text() + `
      nativeAds.appOpen = async (start, end, isLoading) => {
        window.adCalls.push({format:'app_open', loading:isLoading()});
        nativeAds.active = true; start();
        await new Promise(resolve => { window.closeAd = resolve; });
        nativeAds.active = false; end();
      };
      nativeAds.interstitial = async (level, start, end) => {
        window.adCalls.push({format:'interstitial', level});
        nativeAds.active = true; start();
        await new Promise(resolve => { window.closeAd = resolve; });
        nativeAds.active = false; end();
      };
    `;
    await route.fulfill({ response, body });
  });
  return page;
}

try {
  const web = await pageWithAds(false);
  await web.goto(base);
  await web.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  assert.deepEqual(await web.evaluate(() => window.adCalls), [], 'web makes no native startup requests');
  checks.push('Web startup reaches home without native ads');
  await web.close();

  const startup = await pageWithAds(true);
  await startup.goto(base);
  await startup.waitForFunction(() => window.adCalls?.length === 1);
  assert.deepEqual(await startup.evaluate(() => window.adCalls), [{ format: 'app_open', loading: true }]);
  await startup.waitForTimeout(400);
  assert(await startup.evaluate(() => window.__game.scene.isActive('Title') && !window.__game.scene.isActive('Menu')));
  await startup.screenshot({ path: `${out}/startup-awaiting-close.png` });
  await startup.evaluate(() => window.closeAd());
  await startup.waitForFunction(() => window.__game.scene.isActive('Menu'));
  assert.equal(await startup.evaluate(() => window.adCalls.length), 1);
  checks.push('Startup remains on cover until app-open dismissal, then opens home');
  await startup.close();

  const game = await pageWithAds(true);
  await game.goto(`${base}?reviewLevel=6`);
  await game.waitForFunction(() => window.__game?.scene.isActive('Game'));
  await game.waitForFunction(() => !window.__game.scene.getScene('Game').entering);
  // Exercise actual retry/menu routes: their default placement must not request an interstitial.
  await game.evaluate(async () => {
    const s = window.__game.scene.getScene('Game');
    await s.restart(true);
  });
  assert.deepEqual(await game.evaluate(() => window.adCalls), []);
  await game.evaluate(() => {
    const s = window.__game.scene.getScene('Game');
    s.state = 'play'; s.world.won = true; s.onWin();
  });
  await game.waitForFunction(() => !!window.__game.scene.getScene('Game').panel);
  const next = await game.evaluate(() => {
    const s = window.__game.scene.getScene('Game');
    const b = s.panel.list.find(o => o.type === 'Container' && o.input?.enabled);
    if (!b) throw new Error('Next-stage button missing');
    const canvas = s.game.canvas.getBoundingClientRect();
    return { x: canvas.left + b.x * canvas.width / s.scale.width,
      y: canvas.top + b.y * canvas.height / s.scale.height };
  });
  await game.mouse.click(next.x, next.y);
  await game.waitForFunction(() => window.adCalls.length === 1);
  assert.deepEqual(await game.evaluate(() => window.adCalls), [{ format: 'interstitial', level: 6 }]);
  await game.keyboard.press('ArrowRight');
  await game.waitForTimeout(400);
  assert.deepEqual(await game.evaluate(() => {
    const s = window.__game.scene.getScene('Game'); return { index:s.idx, state:s.state };
  }), { index: 5, state: 'break' });
  await game.evaluate(() => window.closeAd());
  await game.waitForFunction(() => {
    const s = window.__game.scene.getScene('Game'); return s.idx === 6 && !s.entering;
  });
  await game.screenshot({ path: `${out}/stage-seven-after-close.png` });
  checks.push('Real Next button passes completed stage 6 and waits for dismissal before stage 7');
  checks.push('Death retry makes no interstitial request');
  await game.close();
  assert.deepEqual(errors, []);
  await writeFile(`${out}/browser-checks.json`, JSON.stringify({ checks, errors }, null, 2));
  console.log(`PASS: ${checks.join('; ')}.`);
} finally { await browser.close(); }
