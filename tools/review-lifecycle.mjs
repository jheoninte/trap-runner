import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const errors = [], checks = [];
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => localStorage.setItem('neon-trickster.v1', JSON.stringify({ unlocked: 99, muted: false, controlsIntroduced: true })));
  await page.goto((process.argv[2] || 'http://127.0.0.1:5174/') + '?reviewLevel=1');
  await page.waitForFunction(() => window.__game?.scene.isActive('Game'));
  await page.evaluate(async () => {
    const source = await (await fetch('/src/scenes/GameScene.ts')).text();
    window.__audioURL = source.match(/import\s+\{\s*audio\s*\}\s+from\s+["']([^"']+)["']/)?.[1] || '/src/audio.ts';
  });
  const setup = () => page.evaluate(() => {
    const s = window.__game.scene.getScene('Game');
    s.resetRunEffects(); s.world.reset(); s.acc = 0; s.state = 'ready'; s.offersDismissed = true;
    s.resetTouch(); s.hidePanel();
  });
  const points = await page.evaluate(() => {
    const s = window.__game.scene.getScene('Game'), r = s.game.canvas.getBoundingClientRect();
    const p = (x, y) => ({ x: r.x + x * r.width / 1280, y: r.y + y * r.height / 852 });
    const hud = s.children.getByName('hud-pause');
    return { left: p(128, 786), jump: p(1088, 786), hud: p(hud.x, hud.y) };
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  // Offer panels are modal for every gameplay input, including keyboard retry.
  for (const deaths of [0, 4]) {
    await page.evaluate(deaths => {
      const s = window.__game.scene.getScene('Game');
      s.state = 'ready'; s.deaths = deaths; s.offersDismissed = false; s.peeked = false;
      s.world.reset(); s.acc = 0; s.resetTouch();
    }, deaths);
    for (const key of ['ArrowLeft', 'ArrowRight', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyR', 'Enter']) await page.keyboard.press(key);
    await page.touchscreen.tap(points.left.x, points.left.y);
    await page.touchscreen.tap(points.jump.x, points.jump.y);
    await page.touchscreen.tap(420, 270);
    await page.waitForTimeout(80);
    assert(await page.evaluate(() => {
      const s = window.__game.scene.getScene('Game');
      return s.state === 'ready' && s.world.t === 0 && s.offersShown() && !s.offersDismissed && !s.hintText.visible;
    }));
    const close = await page.evaluate(() => {
      const s = window.__game.scene.getScene('Game'), r = s.game.canvas.getBoundingClientRect();
      return { x: r.x + s.offerClose.x * r.width / 1280, y: r.y + s.offerClose.y * r.height / 852 };
    });
    await touch('touchStart', [{ ...points.left, id: 1 }, { ...points.jump, id: 2 }]);
    await touch('touchStart', [{ ...points.left, id: 1 }, { ...points.jump, id: 2 }, { ...close, id: 3 }]);
    await touch('touchEnd', [{ ...points.left, id: 1 }, { ...points.jump, id: 2 }]);
    await page.waitForTimeout(70);
    assert(await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); return s.offersDismissed && s.state === 'ready' && s.world.t === 0; }));
    await touch('touchEnd', []);
    await touch('touchStart', [{ ...points.left, id: 1 }]);
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => window.__game.scene.getScene('Game').state), 'play');
    await touch('touchEnd', []);
  }
  checks.push('offers at 0/4 deaths block screen, deck, keyboard and retry; X clears held input and fresh touch starts');
  for (let i = 0; i < 12; i++) {
    await setup();
    await touch('touchStart', [{ ...points.left, id: 1 }, { ...points.jump, id: 2 }]);
    await page.waitForTimeout(35);
    assert(await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); return s.touch.left && s.touch.jump && s.state !== 'paused'; }));
    await touch('touchEnd', []);
    assert(await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); return !s.touch.left && !s.touch.jump; }));
  }
  checks.push('12 two-finger movement/jump cycles with independent release');
  await setup();
  await page.evaluate(async () => { const { platform } = await import('/src/platform.ts'); platform.native = true; const s = window.__game.scene.getScene('Game'); s.state = 'play'; window.dispatchEvent(new Event('blur')); });
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('Game').state), 'play');
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive: false } })));
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('Game').state), 'paused');
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive: true } })));
  checks.push('native focus flicker ignored; actual background still pauses');
  await setup();
  await page.evaluate(() => { window.__game.scene.getScene('Game').state = 'play'; });
  await touch('touchStart', [{ ...points.left, id: 1 }]);
  await touch('touchMove', [{ ...points.hud, id: 1 }]);
  await touch('touchEnd', []);
  assert.notEqual(await page.evaluate(() => window.__game.scene.getScene('Game').state), 'paused');
  await page.touchscreen.tap(points.hud.x, points.hud.y);
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('Game').state), 'paused');
  checks.push('deck-to-HUD slide rejected; intentional pause tap works');
  const audioChecks = await page.evaluate(async () => {
    const { audio } = await import(window.__audioURL);
    // Test the real scheduler with a long timer gap, without waiting minutes.
    const engine = new audio.constructor(); engine.ctx = { currentTime: 600 };
    engine.nextTime = 0; const scheduled = [];
    engine.tone = (...args) => scheduled.push(args[4]); engine.burst = () => {};
    engine.schedule();
    if (!scheduled.length || scheduled.length > 5 || scheduled.some(t => t < 0)) throw Error('stale note backlog');
    let resumes = 0;
    engine.ctx = { currentTime: 600, state: 'interrupted', resume: async () => { resumes++; engine.ctx.state = 'running'; } };
    engine.recover(); await new Promise(r => setTimeout(r, 0));
    if (resumes !== 1) throw Error('interrupted context not resumed');
    // Foreground cannot unmute an ad, and an ad closing cannot unmute background audio.
    audio.unlock(); audio.setSuspended(true); audio.setBackground(true); audio.setBackground(false);
    if (audio.master.gain.value !== 0) throw Error('foreground bypassed ad');
    audio.setBackground(true); window.__game.scene.getScene('Game').adEnd();
    if (audio.master.gain.value !== 0) throw Error('ad bypassed background');
    audio.setBackground(false); audio.unlock();
    await new Promise(r => setTimeout(r, 100));
    const ctx = audio.ctx, step = audio.step;
    window.__audioContinuity = { ctx, step };
    return { scheduledNotes: scheduled.length, interruptedResumes: resumes, independentSuspension: true };
  });
  await page.touchscreen.tap(points.left.x, points.left.y);
  await page.waitForFunction(async () => { const { audio } = await import(window.__audioURL); return audio.ctx.state === 'running' && audio.master.gain.value === 1; });
  checks.push(audioChecks);
  await mkdir('artifacts/lifecycle', { recursive: true });
  await page.evaluate(() => { const s = window.__game.scene.getScene('Game'); s.transitionToStage(1); });
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'artifacts/lifecycle/transition-out.png' });
  await page.waitForFunction(() => window.__game.scene.getScene('Game').idx === 1);
  await page.waitForTimeout(260);
  await page.screenshot({ path: 'artifacts/lifecycle/transition-in.png' });
  await page.waitForFunction(() => !window.__game.scene.getScene('Game').entering);
  const continuity = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('Game'), { audio } = await import(window.__audioURL);
    return { height: s.scale.height, state: s.state, sameContext: audio.ctx === window.__audioContinuity.ctx,
      step: audio.step, previousStep: window.__audioContinuity.step, audioState: audio.ctx.state, synth: audio.synthActive };
  });
  assert(continuity.height === 852 && continuity.state === 'ready' && continuity.sameContext && continuity.step > continuity.previousStep, JSON.stringify(continuity));
  await page.evaluate(() => window.__game.scene.getScene('Game').toMenu());
  await page.waitForFunction(() => window.__game.scene.isActive('Menu'));
  assert.equal(await page.evaluate(() => window.__game.scale.height), 720);
  checks.push('stage fade finishes ready, keeps audio context/beat and 852px canvas; menu returns to 720px');
  assert.deepEqual(errors, []);
  await writeFile('artifacts/lifecycle/checks.json', JSON.stringify({ errors, checks }, null, 2));
  console.log('PASS', JSON.stringify(checks));
} finally { await browser.close(); }
