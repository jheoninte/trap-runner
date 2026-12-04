import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:process.env.PLAYWRIGHT_CHANNEL||'msedge'})});
const base=process.argv[2]||'http://127.0.0.1:5174/';
const out='artifacts/campaign/ui';await mkdir(out,{recursive:true});const errors=[],checks=[];
try{
 for(const width of [667,844]){
  const page=await browser.newPage({viewport:{width,height:375},locale:'ko-KR',isMobile:true,hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{99:3},bestTime:{99:17},muted:true,controlsIntroduced:true,lang:'ko'})));
  await page.goto(base+'?reviewLevel=1');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
  const tap=async(scene,name)=>{
   const p=await page.evaluate(({scene,name})=>{const s=window.__game.scene.getScene(scene),o=s.children.getByName(name)||s.panel?.getByName(name);if(!o)throw Error('Missing '+name);const point=o.getWorldTransformMatrix().transformPoint(0,0),r=s.game.canvas.getBoundingClientRect();const cam=s.cameras.getCamera('hud-camera')||s.cameras.main;return{x:r.x+(point.x-cam.scrollX)*r.width/s.scale.width,y:r.y+(point.y-cam.scrollY)*r.height/s.scale.height};},{scene,name});await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(40);
  };
  // Real keyboard and touch paths, with human-scale hold durations.
  for(const key of ['ArrowRight','KeyD','ArrowLeft','KeyA','ArrowUp','KeyW','Space']){
   await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.resetRunEffects();s.world.reset();s.acc=0;s.state='ready';s.offersDismissed=true;s.input.keyboard.resetKeys();s.resetTouch();s.jumpPrev=false;s.jumpQueued=false;});
   await page.keyboard.down(key);await page.waitForTimeout(100);await page.keyboard.up(key);
   const actual=await page.evaluate(()=>{const w=window.__game.scene.getScene('Game').world;return{t:w.t,vx:w.vx,y:w.y,startY:w.lv.start.y};});
   assert(actual.t>0);
   if(['ArrowRight','KeyD'].includes(key))assert(actual.vx>0,key);
   else if(['ArrowLeft','KeyA'].includes(key))assert(actual.vx<0,key);
   else assert(actual.y<actual.startY,key);
  }
  await page.evaluate(()=>window.__game.scene.getScene('Game').toMenu());await page.waitForFunction(()=>window.__game.scene.isActive('Menu'));
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Menu').cards.filter(c=>c.visible).length),20);
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Menu').page),4);
  await page.screenshot({path:`${out}/menu-100-${width}.png`});
  await tap('Menu','home-page-prev');assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Menu').page),3);
  await page.keyboard.press('PageUp',{delay:80});assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Menu').page),2);
  await page.keyboard.press('PageDown',{delay:80});assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Menu').page),3);
  // Swiping across a card must browse instead of starting the card on pointerdown.
  const point=await page.evaluate(()=>{const s=window.__game.scene.getScene('Menu'),c=s.cards.find(c=>c.getData('index')===62),r=s.game.canvas.getBoundingClientRect();return{x:r.x+c.x*r.width/1280,y:r.y+c.y*r.height/720};});
  await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x-130,point.y,{steps:8});await page.mouse.up();
  await page.waitForTimeout(40);
  assert(await page.evaluate(()=>window.__game.scene.isActive('Menu')));assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Menu').page),4);
  // A locked future page must not launch the previously selected unlocked stage on Enter.
  await page.evaluate(async()=>{const {save}=await import('/src/save.ts');save.unlocked=0;const s=window.__game.scene.getScene('Menu');window.__oldCard=s.cards[0];s.scene.restart();});
  await page.waitForFunction(()=>window.__game.scene.getScene('Menu').cards[0]!==window.__oldCard);
  await tap('Menu','home-page-next');await page.keyboard.press('Enter');await page.waitForTimeout(100);assert(await page.evaluate(()=>window.__game.scene.isActive('Menu')));
  await page.screenshot({path:`${out}/locked-page-${width}.png`});
  // Every text language has all launch names and can construct the final page.
  const locales=await page.evaluate(async()=>[...(await import('/src/langs.ts')).LANGS]);
  for(const locale of locales){
   await page.evaluate(async locale=>{const {setLang}=await import('/src/i18n.ts');const {save}=await import('/src/save.ts');setLang(locale);save.unlocked=99;await(await import('/src/typography.ts')).loadFonts(locale);const s=window.__game.scene.getScene('Menu');window.__oldCard=s.cards[0];s.scene.restart();},locale);
   await page.waitForFunction(()=>window.__game.scene.getScene('Menu').cards[0]!==window.__oldCard);
   assert(await page.evaluate(()=>window.__game.scene.getScene('Menu').cards.filter(c=>c.visible).every(c=>c.x>=0&&c.y>=0)));
  }
  // Clear the scene between ordinary-input probes and state injections.
  await page.evaluate(async()=>{(await import('/src/i18n.ts')).setLang('ko');window.__game.scene.getScene('Menu').scene.start('Game',{index:60});});
  await page.waitForFunction(()=>window.__game.scene.isActive('Game')&&window.__game.scene.getScene('Game').idx===60);
  await page.screenshot({path:`${out}/stage-61-ready-${width}.png`});
  // The actual touch deck must release immediately; both opposite buttons can be held independently.
  await tap('Game','X'); // Gameplay input is available only after explicitly closing offers.
  const deck=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game'),r=s.game.canvas.getBoundingClientRect();return{x:r.x+128*r.width/1280,y:r.y+786*r.height/852};});
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:deck.x,y:deck.y,id:1}]});
  await page.waitForTimeout(100);assert(await page.evaluate(()=>window.__game.scene.getScene('Game').touch.left));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').touch.left),false);
  // Preview drawing must not change simulation and must survive an attempt reset exactly once.
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='ready';s.world.reset();s.syncWorld(16);window.__beforePreview=JSON.stringify(s.world);s.peeked=true;s.buildPeek();s.buildPeek();});
  assert.equal(await page.evaluate(()=>JSON.stringify(window.__game.scene.getScene('Game').world)),await page.evaluate(()=>window.__beforePreview));
  await page.screenshot({path:`${out}/preview-${width}.png`});
  assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game'),g=s.peekGraphics;s.resetRunEffects();s.world.reset();s.syncWorld(16);return g.active&&s.peekGraphics===g&&s.runFx.size===0&&s.activeFx.bursts===0;}));
  // R retries the attempt with retained memory; the pause menu's restart starts the level fresh.
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.tomb[15*32+1]=1;s.tombOrder=[15*32+1];s.reveal[1]=1;s.state='play';s.scene.resume();});
  await page.keyboard.press('KeyR',{delay:80});
  assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.tomb[481]===1&&s.peeked&&s.peekGraphics.active;}));
  await tap('Game','hud-pause');
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').state),'paused');
  const beforeLanguage=await page.evaluate(()=>JSON.stringify(window.__game.scene.getScene('Game').world));
  await tap('Game','pause-settings');await page.locator('[data-action="change-language"]').click();
  await page.locator('[data-language="hi"]').click();await page.locator('[data-action="apply-language"]').click();
  await page.waitForFunction(()=>document.documentElement.lang==='hi'&&!document.querySelector('dialog'));
  assert.equal(await page.evaluate(()=>JSON.stringify(window.__game.scene.getScene('Game').world)),beforeLanguage);
  const restartLabel=await page.evaluate(async()=>(await import('/src/i18n.ts')).t('restart'));
  await tap('Game',restartLabel);
  assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.tomb.every(v=>!v)&&s.reveal.every(v=>!v)&&!s.peeked&&!s.peekGraphics;}));
  // A completed recording from the previous scene must not open its clear panel in the new one.
  // Resolve the exact HMR-qualified dependency used by the running scene, not a second singleton.
  const clipURL=await page.evaluate(async()=>{const source=await(await fetch('/src/scenes/GameScene.ts')).text();return source.match(/import\s+\{\s*clip\s*\}\s+from\s+["']([^"']+)["']/)?.[1]||'/src/clip.ts';});
  await page.evaluate(async clipURL=>{const {clip}=await import(clipURL);await clip.stop();window.__clip=clip;window.__originalClipStop=clip.stop.bind(clip);const wait=new Promise(resolve=>window.__releaseClip=resolve);window.__clipStopCalled=false;clip.stop=()=>{window.__clipStopCalled=true;return wait;};const s=window.__game.scene.getScene('Game');s.state='play';s.world.won=true;s.onWin();},clipURL);
  await page.waitForFunction(()=>window.__clipStopCalled,{},{timeout:3000}).catch(async error=>{console.log('clip wait',await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return{state:s.state,status:s.sys.settings.status,epoch:s.effectEpoch,timers:[...s.runTimers].map(t=>({elapsed:t.elapsed,delay:t.delay,paused:t.paused})),clock:s.time.now,timeScale:s.time.timeScale,clockPaused:s.time.paused};}),errors);throw error;});
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');window.__oldWorld=s.world;s.scene.restart({index:1});});
  await page.waitForFunction(()=>{const s=window.__game.scene.getScene('Game');return s.idx===1&&s.world!==window.__oldWorld&&s.state==='ready';});
  await page.evaluate(()=>{window.__clip.stop=window.__originalClipStop;window.__releaseClip();});await page.waitForTimeout(100);
  assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.idx===1&&s.state==='ready'&&!s.panel;}));
  checks.push({width,languages:locales.length,paging:true,lockedEnter:true,swipe:true,keyboardAliases:true,touch:true,previewReset:true,retryVersusFreshRestart:true,pausedLanguagePreservesState:true,staleClipCompletionBlocked:true});
  await page.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS mobile paging, swipe, locked pages, 19 locales, keyboard aliases, touch and preview/reset.');
}finally{await writeFile(out+'/checks.json',JSON.stringify({errors,checks},null,2));await browser.close();}
