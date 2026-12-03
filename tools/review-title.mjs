// Browser integration review: language selection, artwork fallbacks, navigation,
// touch input, reduced motion, and load/idle/input runtime health.
// Requires Playwright + Chromium. PLAYWRIGHT_MODULE and PLAYWRIGHT_CHANNEL may
// select an existing installation; TITLE_REVIEW_DIR controls screenshot output.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) });
const url = `${process.argv[2] || 'http://127.0.0.1:5174/'}?thumb=1`;
const output = process.env.TITLE_REVIEW_DIR || path.join(tmpdir(), 'neon-title-review');
await mkdir(output, { recursive: true });
const errors = [];
async function watch(page, expectedMissingArt = false) {
  // This review covers title UI, not advertising. Keep external ad iframes and
  // live ad scheduling out of the deterministic navigation/error assertions.
  await page.addInitScript(() => { window.PokiSDK = {
    init: async () => {}, gameLoadingFinished() {}, gameplayStart() {}, gameplayStop() {},
    commercialBreak: async () => {}, rewardedBreak: async () => false,
  }; });
  page.on('pageerror', e => errors.push(e.message));
  page.on('crash', () => errors.push('page crashed'));
  page.on('console', m => {
    if (m.type() === 'error' && !(expectedMissingArt && /Failed to load resource|Failed to process file/.test(m.text()))) errors.push(m.text());
  });
}
async function title(page) {
  await page.waitForFunction(() => window.__game?.scene.isActive('Title'));
  await page.waitForFunction(() => window.__game.scene.getScene('Title').children.getByName('title-language'));
}
async function logo(page) {
  return page.evaluate(() => window.__game.scene.getScene('Title').children.getByName('localized-title-logo')?.texture.key);
}
async function tapObject(page, name, touch = false) {
  const point = await page.evaluate(name => {
    const o = window.__game.scene.getScene('Title').children.getByName(name);
    const r = document.querySelector('canvas').getBoundingClientRect();
    return { x: r.left + o.x * r.width / 1280, y: r.top + o.y * r.height / 720 };
  }, name);
  if (touch) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
  await watch(page);
  await page.goto(url);
  await title(page);
  // Idle phase precedes input so startup and animation failures are observable.
  await page.waitForTimeout(3000);
  const languages = ['en', 'fr', 'it', 'de', 'es', 'tr', 'pt', 'ru', 'zh', 'ja', 'ko'];
  const languageLabels = ['EN', 'FR', 'IT', 'DE', 'ES', 'TR', 'PT', 'RU', '中文', '日本語', '한국어'];
  for (const language of languages) {
    const expected = ['zh', 'ja', 'ko'].includes(language) ? language : 'en';
    assert.equal(await logo(page), `title-logo-${expected}`, language);
    const bounds = await page.evaluate(() => {
      const s = window.__game.scene.getScene('Title');
      const logo = s.children.getByName('localized-title-logo');
      return { w: logo.displayWidth, h: logo.displayHeight,
        labelsFit: ['title-play', 'title-levels'].every(name => {
          const c = s.children.getByName(name), t = c.list.find(x => x.type === 'Text');
          return t.displayWidth <= c.width - 103;
        }) };
    });
    assert(bounds.w <= 961 && bounds.h <= 307 && bounds.labelsFit, `${language}: logo/label bounds`);
    if (['en', 'zh', 'ja', 'ko'].includes(language)) {
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(output, `title-${language}.png`) });
    }
    await tapObject(page, 'title-language');
    await page.waitForFunction(previous => JSON.parse(localStorage.getItem('neon-trickster.v1')).lang !== previous, language);
    await title(page);
    // Storage updates synchronously; Phaser rebuilds the scene on the next tick.
    await page.waitForFunction(nextLabel => window.__game.scene.getScene('Title').children
      .getByName('title-language')?.list.some(x => x.type === 'Text' && x.text === nextLabel),
    languageLabels[(languages.indexOf(language) + 1) % languages.length]);
  }
  assert.equal(await logo(page), 'title-logo-en', 'language cycle wraps');
  await page.reload(); await title(page);
  assert.equal(await logo(page), 'title-logo-en', 'saved language survives reload');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.scene.isActive('Menu'));
  await page.keyboard.press('Escape'); await title(page);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.scene.isActive('Game'));
  for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'Space', 'r']) {
    await page.keyboard.press(key); await page.waitForTimeout(120);
  }
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(300); await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(500);
  console.log('PASS: all 11 languages, cycle/persistence, label bounds, keyboard navigation, idle/input health');

  const mobile = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'ja-JP', reducedMotion: 'reduce' });
  await watch(mobile); await mobile.goto(url); await title(mobile);
  assert.equal(await logo(mobile), 'title-logo-ja');
  assert.equal(await mobile.evaluate(() => window.__game.scene.getScene('Title').tweens.getTweens().length), 0, 'reduced motion');
  await mobile.screenshot({ path: path.join(output, 'title-mobile-ja.png') });
  await tapObject(mobile, 'title-levels', true);
  await mobile.waitForFunction(() => window.__game.scene.isActive('Menu'));
  await mobile.keyboard.press('Escape'); await title(mobile);
  await tapObject(mobile, 'title-play', true);
  await mobile.waitForFunction(() => window.__game.scene.isActive('Game'));
  console.log('PASS: landscape mobile, Japanese artwork, reduced motion, both touch actions');

  const resume = await browser.newPage({ locale: 'ko-KR' }); await watch(resume);
  await resume.addInitScript(() => localStorage.setItem('neon-trickster.v1', JSON.stringify({ lang: 'ko', unlocked: 2, bestTime: {}, bestDeaths: {}, muted: true })));
  await resume.goto(url); await title(resume);
  assert.equal(await resume.evaluate(() => window.__game.scene.getScene('Title').children.getByName('title-play').list.find(x => x.type === 'Text').text), '계속하기');
  await tapObject(resume, 'title-play');
  await resume.waitForFunction(() => window.__game.scene.isActive('Game'));
  console.log('PASS: saved progress shows localized resume and opens game');

  for (const allArtMissing of [false, true]) {
    const fallback = await browser.newPage({ locale: 'ko-KR' }); await watch(fallback, true);
    await fallback.route(allArtMissing ? '**/art/title/**' : '**/art/title/logo-ko.webp', route => route.abort());
    await fallback.goto(url); await title(fallback);
    if (allArtMissing) {
      assert(await fallback.evaluate(() => window.__game.scene.getScene('Title').children.list.some(x => x.type === 'Text' && x.text === 'NEON TRICKSTER')));
    } else assert.equal(await logo(fallback), 'title-logo-en', 'missing Korean file uses English');
    await tapObject(fallback, 'title-play');
    await fallback.waitForFunction(() => window.__game.scene.isActive('Game'));
  }
  console.log('PASS: missing localized artwork uses English; missing all title assets still allows play');
  assert.deepEqual(errors, [], 'unexpected browser errors');
  console.log(`Screenshots: ${output}`);
} finally {
  await browser.close();
}
