// Browser integration gate for the automatic cover, language picker, haptics and result UI.
// Uses a local Vite dev server; PLAYWRIGHT_MODULE / PLAYWRIGHT_CHANNEL select an installed browser.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const channel = process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
const url = process.argv[2] || 'http://127.0.0.1:5173/';
const output = path.resolve('artifacts/title-review');
await mkdir(output, { recursive: true });
const errors = [];
async function makePage(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'ko-KR', ...options });
  await page.addInitScript(() => {

    window.vibrations = [];
    navigator.vibrate = pattern => { window.vibrations.push(pattern); return true; };
  });
  page.on('pageerror', e => errors.push(e.message));
  page.on('crash', () => errors.push('page crashed'));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  return page;
}
async function active(page, scene) {
  await page.waitForFunction(name => window.__game?.scene.isActive(name), scene);
  await page.evaluate(() => { window.importGame = name => {
    const resource = performance.getEntriesByType('resource').find(r => new URL(r.name).pathname === `/src/${name}.ts`);
    if (!resource) throw new Error(`Module not loaded: ${name}`);
    return import(resource.name);
  }; });
}
async function tap(page, scene, name) {
  const point = await page.evaluate(({ scene, name }) => {
    const s = window.__game.scene.getScene(scene);
    const o = s.children.getByName(name) || s.panel?.getByName(name);
    if (!o) throw new Error(`Missing object ${name}`);
    const r = document.querySelector('canvas').getBoundingClientRect();
    return { x: r.left + (o.x - s.cameras.main.scrollX) * r.width / s.scale.width, y: r.top + (o.y - s.cameras.main.scrollY) * r.height / s.scale.height };
  }, { scene, name });
  await page.mouse.click(point.x, point.y);
}
try {
  const page = await makePage();
  await page.goto(url);
  await active(page, 'Title');
  assert(await page.evaluate(() => {
    const s = window.__game.scene.getScene('Title');
    return s.children.getByName('title-progress') && s.children.getByName('title-copyright').text === 'Interest LLC. & Comino Inc. All Rights Reserved.'
      && s.children.list.every(o => !o.input?.enabled);
  }), 'cover is automatic and contains progress / copyright');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(output, 'title-ko.png') });
  await active(page, 'Menu');
  assert.equal(await page.evaluate(() => document.fonts.status), 'loaded');
  assert(await page.evaluate(() => window.__game.scene.getScene('Menu').children.list.every(o => !o.text?.includes('WASD'))));
  await tap(page, 'Menu', 'home-language');
  assert.equal(await page.locator('.language-choice').count(), 12);
  await page.locator('[data-language="ja"]').click();
  assert.equal(await page.evaluate(async () => (await window.importGame('i18n')).lang), 'ko', 'selection is a draft');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.game-dialog').count(), 0);
  for (const language of ['en', 'ko', 'ja', 'zh', 'zh-TW']) {
    await tap(page, 'Menu', 'home-language');
    await page.locator(`[data-language="${language}"]`).click();
    assert.equal(await page.locator(`[data-language="${language}"]`).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.language-choice[aria-pressed="true"]').count(), 1);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(output, `languages-${language}.png`) });
    assert(await page.locator('[data-action="apply-language"]').evaluate(b => {
      const r = b.getBoundingClientRect(), d = b.closest('dialog').getBoundingClientRect();
      return r.width >= 200 && Math.abs((r.left + r.right - d.left - d.right) / 2) < 2;
    }), 'language confirmation is wide and centered');
    await page.locator('[data-action="apply-language"]').click();
    await page.waitForFunction(language => JSON.parse(localStorage.getItem('neon-trickster.v1')).lang === language && window.__game.scene.isActive('Menu'), language);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(async () => (await window.importGame('i18n')).t('play')), { en: 'PLAY', ko: '게임 시작', ja: 'ゲーム開始', zh: '开始游戏', 'zh-TW': '開始遊戲' }[language]);
  }
  await page.reload(); await active(page, 'Menu');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'zh-Hant');
  await tap(page, 'Menu', 'home-settings');
  await page.locator('[data-setting="vibration"]').click();
  assert.equal(await page.locator('[data-setting="vibration"]').getAttribute('aria-pressed'), 'false');
  assert(await page.evaluate(async () => {
    window.vibrations = [];
    const { haptics } = await window.importGame('haptics');
    haptics.tap(); haptics.land(1); haptics.warn(); haptics.bump(); haptics.death(); haptics.thud(); haptics.win();
    return window.vibrations.length === 0;
  }), 'disabled haptics suppress every cue');
  await page.keyboard.press('Escape'); await page.reload(); await active(page, 'Menu');
  await tap(page, 'Menu', 'home-settings');
  assert.equal(await page.locator('[data-setting="vibration"]').getAttribute('aria-pressed'), 'false', 'off survives reload');
  await page.locator('[data-setting="vibration"]').click();
  assert(await page.evaluate(() => window.vibrations.some(v => v === 10)), 'enable previews a light pulse');
  await page.screenshot({ path: path.join(output, 'settings.png') });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter'); await active(page, 'Game');
  // Real idle/input smoke phase.
  await page.waitForTimeout(3000);
  for (const key of ['ArrowRight', 'Space', 'ArrowLeft', 'r']) {
    await page.keyboard.down(key); await page.waitForTimeout(180); await page.keyboard.up(key);
  }
  await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.state = 'play'; s.pause(); });
  await page.waitForTimeout(220);
  await tap(page, 'Game', 'pause-settings');
  await page.locator('[data-setting="vibration"]').waitFor();
  assert.equal(await page.locator('[data-setting="vibration"]').count(), 1);
  await page.keyboard.press('Escape');
  // Presentation fixture: stop live recording, then show a result with a recorded clip.
  await page.evaluate(async () => {
    const { clip } = await window.importGame('clip'); await clip.stop(); clip.blob = new Blob(['fixture'], { type: 'video/webm' });
    const s = window.__game.scene.getScene('Game'); s.hidePanel(); s.state = 'play'; s.onWin();
  });
  await page.waitForTimeout(1100);
  assert(await page.evaluate(() => {
    const s = window.__game.scene.getScene('Game');
    const clip = s.panel.list.find(o => o.name === '儲存／分享片段');
    const next = s.panel.list.find(o => o.name === '下一關');
    return clip?.list.some(o => o.name === 'video-icon') && next?.list.some(o => o.type === 'Text' && o.style.color === '#05281e');
  }), 'clip icon and distinct filled next-level button');
  await page.screenshot({ path: path.join(output, 'result-zh-tw.png') });
  await page.close();
  for (const viewport of [{ width: 844, height: 390 }, { width: 667, height: 375 }, { width: 375, height: 812 }]) {
    const mobile = await makePage({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await mobile.goto(url); await active(mobile, 'Menu');
    // Portrait keeps the intentional rotate guard. Inspect the modal layout independently.
    await mobile.evaluate(async () => (await window.importGame('settings')).showLanguages(window.__game.scene.getScene('Menu'), () => {}));
    assert(await mobile.locator('.language-choice').evaluateAll(items => items.every(item => {
      const r = item.getBoundingClientRect(); return r.height >= 48 && r.width >= 44;
    })), '48px language targets');
    assert(await mobile.locator('.game-dialog').evaluate(d => d.scrollWidth <= d.clientWidth + 1), 'no horizontal overflow');
    await mobile.screenshot({ path: path.join(output, `mobile-${viewport.width}.png`) });
    await mobile.keyboard.press('Escape'); await mobile.close();
  }
  assert.deepEqual(errors, [], 'no load / idle / input errors');
  console.log('PASS: automatic cover, 12-language draft/apply/cancel + persistence, 5 scripts, haptic mute + persistence, pause settings, clip icon, next-level styling, desktop/mobile smoke.');
  console.log(`Screenshots: ${output}`);
} finally { await browser.close(); }
