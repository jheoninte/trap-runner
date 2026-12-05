/** Reproducible presentation frames; no physics edits or production review hooks. */
import {createRequire} from 'node:module';
import {mkdir, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const tag=process.argv[3]||'after',out=`artifacts/neon-polish/${tag}`;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
const errors=[],captures=[],checks=[];
try {
 const page=await browser.newPage({viewport:{width:1280,height:852},locale:'ko-KR',hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('crash'));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>{
  localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true}));
  crypto.getRandomValues=array=>{array.fill(731);return array;};
 });
 await page.goto((process.argv[2]||'http://127.0.0.1:5174/')+'?reviewLevel=68');
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const start=async id=>{
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__previous=s.world;s.scene.resume();s.scene.restart({index:id-1});},id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__previous&&s.state==='ready';},id);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.offersDismissed=true;s.state='play';s.time.now=1234;s.resetRunEffects();s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.update(0,0);});
 };
 const capture=async label=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const path=`${out}/${label}.png`;await page.screenshot({path});captures.push(path);
 };
 await start(68);
 await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game'),w=s.world;w.onGround=false;w.vx=300;w.vy=-850;
  for(let n=0;n<5;n++){w.x=350+n*17;w.y=400-n*23;s.runEffects.update(45);s.syncWorld(45);}
 });
 await capture('spring-flight');
 await start(43);
 await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),{EV}=await import('/src/sim.ts');
  s.world.keyMask=s.lv.allKeys;s.world.ev.push(EV.KEY,0);s.processEvents();s.syncWorld(0);s.runEffects.update(150);s.syncWorld(150);
 });
 await capture('key-link');
 await start(46);
 await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game'),w=s.world;
  while(w.laserPhaseAt(0)<w.laserSafeAt(0)-4||w.laserPhaseAt(0)>=w.laserSafeAt(0))w.t++;
  s.syncWorld(0);
 });
 await capture('laser-warning');
 await start(71);
 await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game');s.world.runStage=1;
  for(const t of [1,4,7,10]){s.world.runT=t;s.runEffects.update(50);s.syncWorld(50);}
 });
 await capture('fleeing-door');
 if(tag!=='before') {
  checks.push(...await page.evaluate(async()=>{
   const s=window.__game.scene.getScene('Game'),fx=s.neonAccents;
   const {traceWorld}=await import('/src/stages/trace.ts');
   const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   const echoes=()=>[...fx.playerEchoes,...fx.doorEchoes];
   const empty=()=>echoes().every(e=>e.start<0&&!e.image.visible)&&fx.links.every(l=>l.start<0&&!l.art.visible);
   s.resetRunEffects();const children=s.children.length,timers=s.runTimers.size,tweens=s.tweens.getTweens().length,before=traceWorld(s.world);
   for(let cycle=0;cycle<100;cycle++) {
    for(let n=0;n<12;n++) {
     fx.collect(500,400,false);fx.sample(s.player,s.exitImg,true,true,false);fx.update(44,800,300);
     check(fx.playerEchoes.filter(e=>e.start>=0).length<=5&&fx.doorEchoes.filter(e=>e.start>=0).length<=3&&fx.links.filter(l=>l.start>=0).length<=4,'pool limits');
    }
    s.resetRunEffects();check(empty(),'retry clears echoes and key strokes');
   }
   check(children===s.children.length&&timers===s.runTimers.size&&tweens===s.tweens.getTweens().length,'100 effect cycles allocate no display objects, timers or tweens');
   check(before===traceWorld(s.world),'effect stress leaves simulation unchanged');
   fx.sample(s.player,s.exitImg,false,false,false);check(empty(),'slow motion does not create echoes');
   fx.sample(s.player,s.exitImg,true,true,false);fx.collect(400,400,false);
   const start=fx.now;s.time.timeScale=0.35;fx.update(100,800,300);check(Math.abs(fx.now-start-35)<0.001,'death slow motion scales accent clock');
   s.time.paused=true;fx.update(1000,800,300);check(Math.abs(fx.now-start-35)<0.001,'paused clock keeps accent ages');
   s.time.paused=false;s.time.timeScale=1;fx.update(1000,800,300);check(empty(),'accents all expire');
   for(const gdir of [-1,1]) {
    fx.reset();s.world.gdir=gdir;s.world.onGround=false;s.world.vy=-850;s.syncWorld(45);
    const echo=fx.playerEchoes.find(e=>e.start>=0)?.image;
    check(echo&&echo.scaleY*gdir>0&&echo.x===s.player.x&&echo.y===s.player.y,'echo matches current gravity and render pose');
   }
   fx.reset();fx.collect(400,400,false);fx.update(150,800,300);
   const commands=JSON.stringify(fx.links[0].art.commandBuffer);fx.update(0,700,200);
   check(commands!==JSON.stringify(fx.links[0].art.commandBuffer),'key stroke tracks moving goal');
   fx.sample(s.player,s.exitImg,true,true,true);fx.collect(400,400,true);check(empty(),'reduced motion clears active accents and prevents collection stroke');
   s.reducedMotion=true;
   const {EV}=await import('/src/sim.ts');s.cameras.main.resetFX();
   for(const event of [EV.POP,EV.RUN]){s.world.ev.push(event,0);s.processEvents();check(!s.cameras.main.shakeEffect.isRunning,'reduced motion suppresses event camera shake');}
   s.reducedMotion=false;s.resetRunEffects();
   s.exitImg.setVisible(false);s.world.keyMask=s.lv.allKeys;s.world.ev.push(EV.KEY,0);s.processEvents();s.syncWorld(0);
   check(fx.links.every(l=>l.start<0),'key link never points to a hidden exit');s.exitImg.setVisible(true);
   for(let i=0;i<2;i++) {s.quickRestart();s.scene.pause();check(empty(),'real quick restart leaves no old accent');}
   return checks;
  }));
 }
 await page.setViewportSize({width:667,height:375});await start(46);
 await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');while(s.world.laserPhaseAt(0)<s.world.laserSafeAt(0)-4||s.world.laserPhaseAt(0)>=s.world.laserSafeAt(0))s.world.t++;s.syncWorld(0);});
 await capture('mobile-warning');
 // Both entry directions remain aligned with the world camera at phone zoom.
 for(const id of [8,10]) {
  await start(id);
  const result=await page.evaluate(async()=>{
   const s=window.__game.scene.getScene('Game'),{Z_WARN,TILE}=await import('/src/sim.ts');
   s.world.zt.fill(Z_WARN-1);s.syncWorld(0);
   return s.zSprites.map((z,k)=>({visible:z.warn.visible,y:z.warn.y,expectedY:s.lv.zspikes[k].row*TILE+26,depth:z.warn.depth,
    x:z.warn.x,left:s.cameras.main.worldView.left,right:s.cameras.main.worldView.right}));
  });
  if(tag!=='before') for(const r of result){assert(r.visible&&r.y===r.expectedY&&r.depth<29&&r.x>r.left&&r.x<r.right);checks.push(`phone warning aligned, stage ${id}`);}
  await capture(`mobile-flying-${id}`);
 }
 if(tag!=='before') {
  await start(46);
  checks.push(...await page.evaluate(()=>{
   const s=window.__game.scene.getScene('Game'),w=s.world,art=s.laserArt[0],checks=[];
   const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   const original=art.clear;let clears=0;art.clear=function(...args){clears++;return original.apply(this,args);};
   for(let i=0;i<240;i++) {
    w.t=i;s.syncWorld(0);const phase=w.laserPhaseAt(0),warning=w.laserEnabledAt(0)&&!w.laserActiveAt(0)&&phase>=w.laserSafeAt(0)-w.laserWarningAt(0);
    check((s.laserDrawStates[0]===10)===w.laserActiveAt(0),'laser art agrees with lethal state');
    check((s.laserDrawStates[0]>0&&s.laserDrawStates[0]<10)===warning,'warning agrees with actual tick interval');
   }
   check(clears<70,'warning graphics retain state cache');art.clear=original;
   return checks;
  }));
  // Load -> untouched idle -> actual 100 ms key and pointer inputs.
  await start(1);await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.state='ready';s.scene.resume();});
  await page.waitForTimeout(3000);
  const t=await page.evaluate(()=>window.__game.scene.getScene('Game').world.t);
  assert.equal(t,0);
  for(let i=0;i<12;i++) {
   await page.keyboard.down('ArrowRight');if(i%3===0)await page.keyboard.down('Space');
   await page.waitForTimeout(100);await page.keyboard.up('Space');await page.keyboard.up('ArrowRight');
   await page.waitForTimeout(100);
  }
  assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.frames>0||s.deaths>0;}));
  checks.push('real keyboard press path advances gameplay');
  await start(1);
  const cdp=await page.context().newCDPSession(page),box=await page.locator('canvas').boundingBox();
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.state='ready';s.scene.resume();});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:box.x+384*box.width/1280,y:box.y+786*box.height/852}]});
  await page.waitForTimeout(100);
  assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.touch.right&&s.state==='play'&&s.world.t>0;}));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert(await page.evaluate(()=>!window.__game.scene.getScene('Game').touch.right));
  await page.waitForTimeout(3600);checks.push('real touch starts gameplay and releases');
 }
 assert.deepEqual(errors,[]);console.log(`PASS ${captures.length} captures; ${checks.length} checks; no browser errors`);
} finally {await writeFile(`${out}/review.json`,JSON.stringify({errors,captures,checks},null,2));await browser.close();}
