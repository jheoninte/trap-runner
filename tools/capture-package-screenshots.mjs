import { createRequire } from 'node:module';
import { readFile, writeFile, stat } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const witnesses = JSON.parse(await readFile('tools/level-solutions.json', 'utf8'));
const destination = 'deliveries/Neon-Trickster-Package-2026-12-10';
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const errors = [], captures = [];
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1278 }, locale: 'en-US' });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.addInitScript(() => localStorage.setItem('neon-trickster.package.v1', JSON.stringify({ unlocked: 0,
    bestDeaths: {}, bestTime: {}, muted: true, lang: 'en', controlsIntroduced: true })));
  await page.goto('http://127.0.0.1:4186/?packageReview=1');
  await page.locator('#connection-notice button').click();
  await page.waitForFunction(() => window.__game?.scene.isActive('Menu'));
  await page.evaluate(() => window.__game.scene.getScene('Menu').start(0));
  await page.waitForFunction(() => window.__game.scene.isActive('Game'));
  for (const [index, id] of [8, 29, 46, 68, 95].entries()) {
    await page.evaluate(id => {
      const s = window.__game.scene.getScene('Game'); window.__captureOldWorld = s.world;
      s.scene.resume(); s.scene.restart({ index: id - 1 });
    }, id);
    await page.waitForFunction(id => {
      const s = window.__game.scene.getScene('Game');
      return s.idx === id - 1 && s.world !== window.__captureOldWorld && s.state === 'ready';
    }, id);
    await page.waitForTimeout(800);
    const result = await page.evaluate(({ actions, targetTick }) => {
      const s = window.__game.scene.getScene('Game'); s.scene.pause();
      s.offersDismissed = true; s.state = 'play'; s.hintText.setAlpha(0); s.controlGuide?.setVisible(false);
      let held = false, tick = 0;
      outer: for (const action of actions) {
        for (let frame = 0; frame < 5; frame++) {
          let down = false;
          if (action.mode === 'f') { if (frame === 0) down = !held; held = true; }
          else if (action.mode === 'p' && frame === 0) { down = !held; held = true; }
          else if (action.mode === 'h') { /* hold previous */ }
          else if (action.mode === 't') { if (frame === 0) { down = !held; held = true; } else if (frame >= 2) held = false; }
          else held = false;
          const inp = { left: action.l, right: action.r, jumpDown: down, jumpHeld: held };
          s.readInput = () => ({ inp, any: inp.left || inp.right || held });
          s.acc = 0; s.update(0, 1000 / 60 + 0.000001); tick++;
          if (tick >= targetTick || s.world.dead || s.world.won) break outer;
        }
      }
      delete s.readInput;
      return { stage: s.idx + 1, tick, dead: s.world.dead, won: s.world.won, x: s.world.x, y: s.world.y };
    }, { actions: witnesses[id], targetTick: Math.min(140, Math.floor(witnesses[id].length * 5 * 0.55)) });
    assert.equal(result.dead, false);
    const path = `${destination}/03-Marketing/screenshots/0${index + 1}-stage-${id}.jpg`;
    await page.screenshot({ path, type: 'jpeg', quality: 94 });
    const bytes = (await stat(path)).size;
    assert(bytes < 1_000_000);
    captures.push({ path: path.split('/').at(-1), bytes, width: 1920, height: 1278, ...result,
      note: 'Unedited production game frame reached by replaying real solver inputs; scene clock frozen for capture.' });
  }
  assert.deepEqual(errors, []);
  await writeFile(`${destination}/04-Verification/screenshots.json`, JSON.stringify({ captures, errors }, null, 2));
  console.log('PASS 5 gameplay screenshots < 1 MB', captures.map(c => [c.stage, c.bytes]));
} finally { await browser.close(); }
