import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless:true, channel:process.env.PLAYWRIGHT_CHANNEL || 'msedge' });
const out='artifacts/typography-review'; await mkdir(out,{recursive:true});
const errors=[];
try {
 for(const width of [667,844]) {
  const page=await browser.newPage({viewport:{width,height:375},locale:'ko-KR',deviceScaleFactor:2,hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(process.argv[2] || 'http://127.0.0.1:5173/');
  await page.waitForFunction(()=>window.__game?.scene.isActive('Menu')).catch(async error=>{
    console.log('startup errors',errors);
    console.log(await page.evaluate(()=>({scenes:window.__game?.scene.getScenes(true).map(s=>s.sys.settings.key),body:document.body.innerText})));
    await page.screenshot({path:`${out}/language-startup-failure.png`});throw error;
  });
  const tap=async(scene,name)=>{
   const point=await page.evaluate(({scene,name})=>{
    const s=window.__game.scene.getScene(scene),o=s.children.getByName(name)||s.panel?.getByName(name);
    if(!o)throw Error(`Missing ${name}`);
    const point=o.getWorldTransformMatrix().transformPoint(0,0),r=s.game.canvas.getBoundingClientRect();
    const camera=s.cameras.getCamera('hud-camera')||s.cameras.main;
    return {x:r.x+(point.x-camera.scrollX)*r.width/s.scale.width,y:r.y+(point.y-camera.scrollY)*r.height/s.scale.height};
   },{scene,name});await page.mouse.click(point.x,point.y);
  };
  await tap('Menu','home-language');
  await page.locator('.language-dialog').waitFor();
  assert.equal(await page.locator('.language-choice').count(),19);
  assert.equal(await page.locator('.language-dialog h2').textContent(),'인게임 텍스트 언어');
  assert.deepEqual(await page.locator('.language-choice').evaluateAll(items=>items.map(i=>i.dataset.language)),['en','ko','ja','zh','zh-TW','id','ms','cs','de','es','fr','it','pl','pt','vi','tr','ru','th','hi']);
  const geometry=await page.locator('.language-dialog').evaluate(d=>{const r=d.getBoundingClientRect(),f=d.querySelector('footer').getBoundingClientRect(),g=d.querySelector('.language-grid');return {top:r.top,bottom:r.bottom,footer:f.bottom,scrollable:g.scrollHeight>g.clientHeight,overflow:d.scrollWidth>d.clientWidth}});
  assert(geometry.top>=0&&geometry.bottom<=375&&geometry.footer<=geometry.bottom&&!geometry.overflow);
  assert(geometry.scrollable);
  await page.screenshot({path:`${out}/languages-${width}.png`});
  // Scroll to the last option, cancel a draft, and verify that the selected locale did not change.
  await page.locator('[data-language="ru"]').click();await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'ko');
  await tap('Menu','home-settings');
  await page.locator('[data-action="change-language"]').click();
  await page.locator('[data-language="hi"]').click();await page.locator('[data-action="apply-language"]').click();
  await page.waitForFunction(()=>document.documentElement.lang==='hi'&&window.__game.scene.isActive('Menu')&&!document.querySelector('dialog'));
  await page.reload();await page.waitForFunction(()=>window.__game?.scene.isActive('Menu'));
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'hi');
  await page.evaluate(()=>window.__game.scene.getScene('Menu').scene.start('Game',{index:0}));
  await page.waitForFunction(()=>window.__game.scene.isActive('Game'));
  // Reach play with ordinary input, then use the actual pause/settings buttons.
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(120);await page.keyboard.up('ArrowRight');
  await tap('Game','hud-pause');await page.waitForTimeout(200);
  const snapshot=()=>page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return {world:JSON.stringify(s.world),deaths:s.deaths,frames:s.frames,tombs:Array.from(s.tomb),index:s.idx}});
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').state),'paused');
  const before=await snapshot();
  await tap('Game','pause-settings');await page.locator('[data-action="change-language"]').click();
  await page.locator('[data-language="th"]').click();await page.locator('[data-action="apply-language"]').click();
  await page.waitForFunction(()=>document.documentElement.lang==='th'&&!document.querySelector('dialog'));
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').state),'paused');
  assert.deepEqual(await snapshot(),before,'Language change must not reset or advance gameplay');
  assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.children.getByName('hud-level-title').text.includes('เดินเล่น')&&s.deathText.text.startsWith('ตาย')}));
  await page.waitForTimeout(200);await page.screenshot({path:`${out}/paused-thai-${width}.png`});
  // Resume after the refreshed pause menu and confirm the simulation advances normally.
  await page.keyboard.press('Escape');await page.keyboard.down('ArrowRight');await page.waitForTimeout(100);await page.keyboard.up('ArrowRight');
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').state),'play');
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: 19 choices in requested order, mobile scrolling/fixed confirm, cancel, settings entry, persisted language, pause-state preservation and resume at 667/844px.');
} finally {await browser.close()}
