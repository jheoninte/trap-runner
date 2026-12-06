import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE } : { channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge' }) });
const base = process.argv[2] || 'http://127.0.0.1:5174/';
const output = 'artifacts/atmospheres/review';
await mkdir(output, { recursive: true });
const errors = [], records = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 852 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('crash', () => errors.push('page crashed'));
  await page.addInitScript(() => localStorage.setItem('neon-trickster.v1', JSON.stringify({ unlocked: 99, muted: true, lang: 'en', controlsIntroduced: true })));
  await page.goto(base + '?reviewLevel=1');
  await page.waitForFunction(() => window.__game?.scene.isActive('Game'));
  const visit = async (index, capture = true) => {
    await page.evaluate(index => { const s = window.__game.scene.getScene('Game'); window.__oldWorld = s.world; s.scene.restart({ index }); }, index);
    await page.waitForFunction(index => { const s = window.__game.scene.getScene('Game'); return s.idx === index && s.world !== window.__oldWorld && s.state === 'ready'; }, index);
    await page.evaluate(() => {
      const s = window.__game.scene.getScene('Game');
      s.offersDismissed = true;
      s.peekBtn.setVisible(false); s.skipBtn.setVisible(false); s.offerClose.setVisible(false);
    });
    const record = await page.evaluate(() => {
      const scene = window.__game.scene.getScene('Game');
      const backdrop = scene.children.getByName('map-backdrop');
      const texture = scene.textures.get('bg-visit').getSourceImage();
      const pixels = texture.getContext('2d').getImageData(0, 0, texture.width, texture.height).data;
      let hash = 2166136261, r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < pixels.length; i += 16) { hash = Math.imul(hash ^ pixels[i], 16777619) >>> 0; r += pixels[i]; g += pixels[i + 1]; b += pixels[i + 2]; n++; }
      const profile = backdrop.getData('atmosphere');
      return { stage: scene.idx + 1, theme: profile.theme.id, depth: profile.depth, quiet: profile.quiet, seed: profile.seed, hash,
        mean: [r / n, g / n, b / n], dust: scene.children.list.filter(child => child.name === 'scenery-dust').length,
        sceneryTextures: scene.textures.getTextureKeys().filter(key => key === 'bg-visit' || key === 'bg-home').length,
        worldTick: scene.world.t };
    });
    assert(record.sceneryTextures <= 2);
    assert(record.dust <= 13);
    assert.equal(record.worldTick, 0, 'scenery advanced the simulation before input');
    if (capture) {
      // Capture the exact baked canvas separately from the running scene.
      const data = await page.evaluate(() => window.__game.textures.get('bg-visit').getSourceImage().toDataURL('image/png').split(',')[1]);
      const { writeFile } = await import('node:fs/promises');
      await writeFile(`${output}/background-${record.stage}.png`, Buffer.from(data, 'base64'));
      await page.screenshot({ path: `${output}/stage-${record.stage}.png` });
    }
    return record;
  };
  for (const index of [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 9, 19, 99, 100, 115, 120, 140, 149]) {
    const first = await visit(index);
    const retry = await visit(index, false);
    assert.equal(first.hash, retry.hash, `scene retry changed scenery at ${index + 1}`);
    records.push(first);
    console.log('Scenery captured', first.stage, first.theme, first.depth, first.quiet ? 'quiet' : 'normal');
  }
  assert.equal(new Set(records.filter(record => record.stage <= 100).map(record => record.theme)).size, 5);
  assert.equal(new Set(records.slice(0, 20).map(record => record.hash)).size, 20);
  // Real phone viewport: quiet and dense rooms, all five places.
  await page.setViewportSize({ width: 844, height: 390 });
  for (const index of [0, 35, 49, 75, 95]) {
    await visit(index, false);
    await page.screenshot({ path: `${output}/phone-${index + 1}.png` });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await visit(75, false);
  assert.equal(reduced.dust, 0);
  const drift = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('Game'), before = [s.grid.tilePositionX, s.grid.tilePositionY];
    await new Promise(resolve => setTimeout(resolve, 250));
    return { before, after: [s.grid.tilePositionX, s.grid.tilePositionY] };
  });
  assert.deepEqual(drift.before, drift.after);
  // Hold one complex map constant while swapping scenery: same simulation, all palettes.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1280, height: 852 });
  await visit(75, false);
  const comparisons = [];
  for (let place = 0; place < 6; place++) {
    comparisons.push(await page.evaluate(async place => {
      const { ensureScenery } = await import('/src/scenery.ts');
      const { traceWorld } = await import('/src/stages/trace.ts');
      const s = window.__game.scene.getScene('Game'), before = JSON.stringify(traceWorld(s.world));
      const started = performance.now();
      const profile = ensureScenery(s, 'bg-visit', place * 20 + 15);
      const bakeMs = performance.now() - started;
      s.children.getByName('map-backdrop').setTexture('bg-visit');
      return { theme: profile.theme.id, bakeMs, unchangedWorld: JSON.stringify(traceWorld(s.world)) === before };
    }, place));
    assert(comparisons.at(-1).unchangedWorld);
    await page.screenshot({ path: `${output}/comparison-${place}.png` });
  }
  // Page-based home scenery changes without accumulating textures.
  await page.evaluate(() => window.__game.scene.getScene('Game').scene.start('Menu'));
  await page.waitForFunction(() => window.__game.scene.isActive('Menu'));
  for (let i = 0; i < 5; i++) {
    const theme = await page.evaluate(i => { const s = window.__game.scene.getScene('Menu'); s.page = i; s.renderPage(); return s.children.getByName('home-scenery').getData('atmosphere').theme.id; }, i);
    assert.equal(theme, ['crystal', 'foundry', 'reservoir', 'gravity', 'garden'][i]);
  }
  await page.screenshot({ path: `${output}/phone-menu.png` });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => window.__game.scene.getScene('Menu').scene.start('Game', { index: 20 }));
  await page.waitForFunction(() => window.__game.scene.isActive('Game'));
  // Runtime smoke gate: idle, then real keyboard and pointer input.
  await page.waitForTimeout(3000);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press(i % 2 ? 'ArrowUp' : 'ArrowRight');
    await page.mouse.click(100 + i * 100, 350);
    await page.waitForTimeout(1000);
  }
  assert.deepEqual(errors, []);
  // Same renderer contract when WebGL is unavailable.
  const fallback = await browser.newPage({ viewport: { width: 844, height: 390 } });
  fallback.on('pageerror', error => errors.push(error.message));
  await fallback.addInitScript(() => { Object.defineProperty(window, 'WebGLRenderingContext', { value: undefined }); });
  await fallback.goto(base + '?reviewLevel=81');
  await fallback.waitForFunction(() => window.__game?.scene.isActive('Game'));
  const canvasRenderer = await fallback.evaluate(() => window.__game.renderer.type);
  assert.equal(canvasRenderer, 1, 'Canvas fallback was not exercised');
  await fallback.screenshot({ path: `${output}/canvas-phone.png` });
  await fallback.close();
  assert.deepEqual(errors, []);
  await writeFile(`${output}/report.json`, JSON.stringify({ records, reduced, drift, comparisons, canvasRenderer, errors, scope: 'Desktop Edge/Chromium, Canvas fallback and phone viewport; native iPhone GPU/thermals not measured' }, null, 2));
  console.log('PASS place/depth variation, baked retry pixel identity, bounded textures/dust, phone viewport, reduced motion, menu paging and load/idle/input runtime health.');
} finally { await browser.close(); }
