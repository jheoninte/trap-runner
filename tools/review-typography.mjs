// Real locale copy + mobile scene/layout checks. Run against the Vite development server.
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge' });
const output = 'artifacts/typography-review';
await mkdir(output, { recursive: true });
const keys = [...(await readFile('src/i18n.ts', 'utf8')).matchAll(/^  (\w+): row\(/gm)].map(m => m[1]);
const errors = [], corpus = {}, metrics = [];
try {
  const page = await browser.newPage({ viewport: { width: 667, height: 375 }, deviceScaleFactor: 2, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto((process.argv[2] || 'http://127.0.0.1:5173/') + '?reviewLevel=1');
  await page.waitForFunction(() => window.__game?.scene.isActive('Game'));
  await page.evaluate(async () => { await (await import('/src/typography.ts')).loadFonts(); });
  const locales = process.env.TYPOGRAPHY_LOCALES?.split(',') || await page.evaluate(async () => [...(await import('/src/langs.ts')).LANGS]);
  for (const locale of locales) {
    await page.evaluate(async locale => (await import('/src/i18n.ts')).setLang(locale), locale);
    // A full reload also verifies saved-language startup and avoids stale HMR module instances.
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.isActive('Game'));
    await page.evaluate(async () => (await import('/src/typography.ts')).loadFonts());
    const loaded = await page.evaluate(() => Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family));
    const family = {ko:'Neon Round KR',ja:'Neon Round JP',zh:'Neon Round SC','zh-TW':'Neon Round TC',th:'Neon Thai',hi:'Neon Deva'}[locale];
    assert(loaded.includes('Neon UI') && loaded.includes('Neon Display') && (!family || loaded.includes(family)), `${locale}: adopted faces loaded`);
    corpus[locale] = await page.evaluate(async ({ locale, keys }) => {
      const i = await import('/src/i18n.ts'); const { LEVELS,UPCOMING_LEVELS } = await import('/src/levels.ts');
      const { save } = await import('/src/save.ts');
      save.unlocked = 19; save.bestDeaths = Object.fromEntries(LEVELS.map((_, n) => [n, 123]));
      i.setLang(locale);
      window.__game.scene.getScene('Game').scene.start('Menu');
      return keys.map(k => i.t(k)).concat([...LEVELS,...UPCOMING_LEVELS].flatMap(l => [l.name[locale], l.hint[locale]])).join('\n');
    }, { locale, keys });
    await page.waitForFunction(() => window.__game.scene.isActive('Menu'));
    await page.waitForTimeout(140);
    const cards = await page.evaluate(() => {
      const s = window.__game.scene.getScene('Menu');
      return s.cards.flatMap(c => c.list.filter(o => ['stage-name','stage-record'].includes(o.name)).map(o => ({ name:o.text, width:o.displayWidth, height:o.displayHeight, y:o.y })));
    });
    assert(cards.length === 40, `${locale}: all unlocked stage names and records`);
    assert(cards.every(c => c.width <= 112 && c.height < 48), `${locale}: stage text overflow`);
    await page.screenshot({ path: `${output}/menu-${locale}.png` });
    await page.evaluate(async () => { (await import('/src/settings.ts')).showSettings(window.__game.scene.getScene('Menu')); });
    assert.equal(await page.locator('.settings-dialog h2').textContent(), await page.evaluate(async () => (await import('/src/i18n.ts')).t('settings')), `${locale}: rendered locale`);
    const bounds = await page.locator('.settings-dialog').evaluate(d => {
      const r = d.getBoundingClientRect();
      return { width:r.width, height:r.height, scroll:d.scrollHeight > d.clientHeight + 1, font:getComputedStyle(d).fontFamily };
    });
    assert(!bounds.scroll && bounds.width <= 667 && bounds.height <= 375, `${locale}: settings overflow`);
    await page.screenshot({ path: `${output}/settings-${locale}.png` });
    await page.locator('[data-action="confirm-settings"]').click();
    await page.evaluate(async () => { (await import('/src/settings.ts')).showRemoveAds(window.__game.scene.getScene('Menu')); });
    await page.locator('.remove-ads-dialog').waitFor();
    const product = await page.locator('.remove-ads-dialog').evaluate(d => ({ width:d.clientWidth, scroll:d.scrollWidth, right:d.getBoundingClientRect().right }));
    assert(product.scroll <= product.width + 1 && product.right <= 667, `${locale}: purchase text horizontal overflow`);
    await page.screenshot({ path: `${output}/purchase-${locale}.png` });
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__game.scene.getScene('Menu').scene.start('Game', { index:0 }));
    await page.waitForFunction(() => window.__game.scene.isActive('Game'));
    await page.waitForTimeout(140);
    await page.screenshot({ path: `${output}/game-${locale}.png` });
    metrics.push({ locale, ...bounds });
  }
  await page.evaluate(async () => {
    const s = window.__game.scene.getScene('Game');
    (await import('/src/settings.ts')).showLanguages(s, () => s.scene.restart({index:0}));
  });
  await page.locator('[data-language="ja"]').click();
  await page.locator('[data-action="apply-language"]').click();
  await page.waitForFunction(() => document.documentElement.lang === 'ja' && !document.querySelector('.game-dialog'));
  await page.waitForFunction(() => window.__game.scene.isActive('Game'));
  await page.evaluate(async () => {
    const original = document.fonts.load.bind(document.fonts);
    window.__restoreFontLoad = () => { document.fonts.load = original; };
    document.fonts.load = (...args) => new Promise(resolve => setTimeout(() => resolve(original(...args)), 300));
    (await import('/src/settings.ts')).showLanguages(window.__game.scene.getScene('Game'), () => {});
  });
  await page.locator('[data-language="ko"]').click();
  await page.locator('[data-action="apply-language"]').click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'ja', 'cancel during font loading must not apply language');
  await page.evaluate(() => window.__restoreFontLoad());
  await writeFile(`${output}/corpus.json`, JSON.stringify(corpus, null, 2));
  await writeFile(`${output}/metrics.json`, JSON.stringify(metrics, null, 2));
  assert.deepEqual(errors, []);
  console.log(`PASS: ${locales.length} locales, loaded faces, 20 stages with records, settings/purchase bounds, gameplay captures, language apply/cancel during loading, no runtime errors.`);
} finally { await browser.close(); }
