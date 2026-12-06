import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE } : { channel: 'msedge' }) });
try {
  const page = await browser.newPage();
  const errors = [], requests = [], stages = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('crash', () => errors.push('page crashed'));
  page.on('response', response => { if (/bgm_stage_\d\.mp3/.test(response.url())) requests.push({ file: new URL(response.url()).pathname, status: response.status() }); });
  let firstMusicRequest = true, startupOscillators;
  await page.route('**/audio/bgm_stage_*.mp3', async route => {
    if (firstMusicRequest) { firstMusicRequest = false; await new Promise(resolve => setTimeout(resolve, 500)); }
    await route.continue();
  });
  await page.addInitScript(() => {
    localStorage.setItem('neon-trickster.v1', JSON.stringify({ unlocked: 99, muted: false, controlsIntroduced: true }));
    window.__musicProbe = [];
    window.__oscillators = 0;
    const oscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (...args) { window.__oscillators++; return oscillator.apply(this, args); };
    const original = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function (...args) {
      const source = original.apply(this, args), context = this;
      const start = source.start.bind(source), stop = source.stop.bind(source);
      let record;
      source.start = function (...values) {
        if (source.loop && source.buffer) {
          const samples = source.buffer.getChannelData(0);
          let signature = 2166136261;
          for (let i = 0; i < samples.length; i += 997) signature = Math.imul(signature ^ Math.round(samples[i] * 32768), 16777619) >>> 0;
          record = { id: window.__musicProbe.length, duration: source.buffer.duration, signature, context, stoppedAt: Infinity };
          window.__musicProbe.push(record);
        }
        return start(...values);
      };
      source.stop = function (when = 0) { if (record) record.stoppedAt = when || context.currentTime; return stop(when); };
      return source;
    };
  });
  // Run the copied, minified production bundle; never import the development audio module.
  await page.goto((process.argv[2] || 'http://127.0.0.1:4175/') + '?thumb=1');
  await page.waitForFunction(() => window.__game?.scene.isActive('Title'));
  await page.mouse.click(10, 10);
  await page.evaluate(() => window.__game.scene.getScene('Title').scene.start('Game', { index: 29 }));
  for (let i = 0; i < 5; i++) {
    const index = 29 + i;
    const before = i;
    if (i) {
      // Exercise the actual Next handler, ad boundary and transition tween.
      await page.evaluate(index => { const s = window.__game.scene.getScene('Game'); void s.goNext(index); }, index);
    }
    await page.waitForFunction(({ index, before }) => window.__game.scene.getScene('Game').idx === index && window.__musicProbe.length > before, { index, before });
    if (i === 0) {
      startupOscillators = await page.evaluate(() => window.__oscillators);
      assert.equal(startupOscillators, 0, 'legacy oscillator music played during the delayed first MP3');
    }
    await page.waitForTimeout(1200);
    const playing = await page.evaluate(() => window.__musicProbe.filter(record => record.stoppedAt > record.context.currentTime).map(({ id, duration, signature, context }) => ({ id, duration, signature, state: context.state })));
    assert.equal(playing.length, 1, 'previous loop remained active after the crossfade');
    assert.equal(playing[0].state, 'running');
    stages.push({ stage: index + 1, ...playing[0] });
    const count = await page.evaluate(() => window.__musicProbe.length);
    await page.evaluate(index => { const s = window.__game.scene.getScene('Game'); window.__oldWorld = s.world; s.scene.restart({ index }); }, index);
    await page.waitForFunction(() => window.__game.scene.getScene('Game').world !== window.__oldWorld);
    assert.equal(await page.evaluate(() => window.__musicProbe.length), count, 'retry replaced the playing loop');
    console.log('Production stage and retry passed', index + 1, playing[0]);
  }
  for (let i = 1; i < stages.length; i++) assert.notEqual(stages[i].signature, stages[i - 1].signature, 'different stages played identical PCM');
  assert.equal(new Set(stages.slice(0, 4).map(stage => stage.signature)).size, 4, 'first shuffle did not play four distinct decoded songs');
  assert(requests.every(request => request.status === 200));
  assert.equal(new Set(requests.map(request => request.file)).size, 4);
  // Runtime health gate: untouched frames, then real keys/touch on the copied bundle.
  await page.waitForTimeout(3000);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press(i % 2 ? 'ArrowUp' : 'ArrowRight');
    await page.mouse.click(100 + i * 70, 680);
    await page.waitForTimeout(1000);
  }
  assert.deepEqual(errors, []);
  const evidence = { startupOscillators, stages, requests, errors, scope: 'Copied iOS production web bundle in desktop Chromium; delayed first MP3 with zero legacy oscillators, real decoded loop buffers, Next handler, crossfade stop, retry, idle/input. Native WKWebView and device speakers require iPhone verification.' };
  await mkdir('artifacts/stage-music', { recursive: true });
  await writeFile('artifacts/stage-music/ios-bundle.json', JSON.stringify(evidence, null, 2));
  console.log('PASS copied production bundle: five stages, four distinct decoded songs, old loops stopped, retries retained source, load/idle/input smoke.');
} finally { await browser.close(); }
