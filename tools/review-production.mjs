// Production load/idle/input smoke. Mechanics and scene parity have separate harnesses.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.argv[2] || 'http://127.0.0.1:4174/';
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE } : { channel: 'msedge' }) });
const errors = [], phases = [];
let phase = 'load';
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
  page.on('pageerror', e => errors.push({ phase, error: e.message }));
  page.on('console', m => { if (m.type() === 'error') errors.push({ phase, error: m.text() }); });
  page.on('crash', () => errors.push({ phase, error: 'page crashed' }));
  await page.addInitScript(() => localStorage.setItem('neon-trickster.v1', JSON.stringify({ unlocked: 99, bestDeaths: {}, bestTime: {}, muted: true, lang: 'ko', controlsIntroduced: true })));
  await page.goto(base, { waitUntil: 'load' });
  await page.locator('canvas').waitFor(); phases.push('load');
  phase = 'idle'; await page.waitForTimeout(3000); phases.push('idle');
  phase = 'input';
  for (const key of ['Space', 'Enter', 'ArrowRight', 'ArrowLeft', 'ArrowUp']) {
    await page.keyboard.down(key); await page.waitForTimeout(180); await page.keyboard.up(key);
  }
  for (const [x,y] of [[422,200],[180,170],[660,240]]) { await page.mouse.click(x,y); await page.waitForTimeout(150); }
  await page.waitForTimeout(1000); phases.push('input');
  // Explicit production diagnostic entry; reviewLevel must remain disabled here.
  phase = 'production-boundary'; await page.goto(base + '?thumb=1&reviewLevel=101');
  await page.waitForFunction(() => window.__game?.scene.isActive('Menu') || window.__game?.scene.isActive('Title'));
  assert.equal(await page.evaluate(() => window.__game.scene.isActive('Game')), false, 'DEV-only preview entered in production');
  await page.evaluate(() => window.__game.scene.getScene('Boot').scene.start('Game', {index:20}));
  await page.waitForFunction(() => window.__game.scene.isActive('Game'));
  await page.waitForTimeout(350);
  // Thumbnail diagnostics hide HUD objects, including the offer close button.
  // Dismiss that hidden gate before exercising the real keyboard input path.
  await page.evaluate(() => { window.__game.scene.getScene('Game').offersDismissed = true; });
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(400); await page.keyboard.up('ArrowRight');
  assert(await page.evaluate(() => window.__game.scene.getScene('Game').world.t > 0), 'Real production input did not advance gameplay');
  phases.push('production-boundary');
  await page.screenshot({ path: 'artifacts/campaign/production-smoke.png' });
  assert.deepEqual(errors, []);
  console.log('PASS production load, idle, real input, gameplay advancement and preview isolation; zero browser errors.');
} finally {
  await mkdir('artifacts/campaign', { recursive: true });
  await writeFile('artifacts/campaign/production-smoke.json', JSON.stringify({ base, phases, errors }, null, 2));
  await browser.close();
}
