/** Stable visual comparisons and real Phaser 3 animation/preFX lifecycle checks. */
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/',tag=process.argv[3]||'after',out=`artifacts/studio-polish/${tag}`;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
const errors=[],captures=[],checks=[];
const init=()=>{
 localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true}));
 crypto.getRandomValues=array=>{array.fill(731);return array;};
};
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},hasTouch:true,locale:'ko-KR'});
 const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('crash',()=>errors.push('crash'));};
 watch(page);await page.addInitScript(init);await page.goto(base+'?reviewLevel=68');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const start=async(id,play=true)=>{
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__old=s.world;s.scene.resume();s.scene.restart({index:id-1});},id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__old&&s.state==='ready';},id);
  await page.evaluate(play=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.time.now=1234;s.resetRunEffects();
   if(play){s.offersDismissed=true;s.state='play';s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);}s.update(0,0);
  },play);
 };
 const capture=async(name,p=page)=>{
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const path=`${out}/${name}.png`;await p.screenshot({path});captures.push(path);
 };
 const pause=()=>page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.pause();s.tweens.killTweensOf(s.panel);s.panel.setAlpha(1);});
 await start(68,false);await capture('desktop-ready');
 await start(68);await capture('desktop-play');await pause();await capture('desktop-pause');
 await start(43);await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.world.keyMask=s.lv.allKeys;s.syncWorld(0);});await capture('goal-unlocked');
 await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.frames=73;s.deaths=2;s.world.won=true;s.onWin();s.scene.resume();});
 await page.waitForFunction(()=>!!window.__game.scene.getScene('Game').panel);
 await page.waitForTimeout(200);await capture('desktop-result');
 await start(38);await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');for(const p of s.studioEffects?.portals??[])p.preUpdate(0,150);});await capture('portal-circuits');
 if(tag!=='before'){
  checks.push(...await page.evaluate(async()=>{
   const s=window.__game.scene.getScene('Game'),fx=s.studioEffects,{traceWorld}=await import('/src/stages/trace.ts');
   const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   check(fx.portals.length===s.lv.portals.length,'every portal gets one bounded accent');
   const frames=fx.portals.map(p=>p.frame.name);for(const p of fx.portals)p.preUpdate(100,100);
   check(fx.portals.some((p,i)=>p.frame.name!==frames[i]),'real Sprite AnimationState advances');
   s.time.paused=true;fx.update(100);const paused=fx.portals.map(p=>p.frame.name);for(const p of fx.portals)p.preUpdate(200,100);
   check(fx.portals.every((p,i)=>p.frame.name===paused[i]),'clock pause stops portal frames');s.time.paused=false;
   s.time.timeScale=.35;fx.update(0);check(fx.portals.every(p=>p.anims.timeScale===.35),'portal animation follows death time scale');s.time.timeScale=1;
   const before=traceWorld(s.world),children=s.children.length,animations=s.anims.anims.size,timers=s.runTimers.size;
   for(let i=0;i<100;i++){fx.pulseGoal();fx.update(50);s.resetRunEffects();}
   check(s.children.length===children&&s.anims.anims.size===animations&&s.runTimers.size===timers,'100 pulse/reset cycles add no objects, animations or timers');
   check(before===traceWorld(s.world),'studio VFX leaves simulation unchanged');
   check(!fx.halo?.preFX?.enabled&&!fx.halo?.visible,'reset bypasses and hides local preFX underlay');
   if(s.game.renderer.type===2){
    const cam=s.cameras.main,zoom=cam.zoom,scrollX=cam.scrollX,scrollY=cam.scrollY;
    const pipeline=s.exitImg.pipeline;fx.pulseGoal();check(fx.halo.preFX.enabled&&fx.halo.visible,'WebGL native preFX activates only on goal underlay');
    check(s.exitImg.pipeline===pipeline&&!s.exitImg.preFX.enabled&&fx.halo.depth<s.exitImg.depth,'original door silhouette stays above the shader');
    fx.update(300);check(!fx.halo.preFX.enabled&&!fx.halo.visible,'native preFX returns to bypass after pulse');
    check(cam.zoom===zoom&&cam.scrollX===scrollX&&cam.scrollY===scrollY&&cam.postPipelines.length===0,'local glow adds no camera shader or displacement');
   }
   return checks;
  }));
  await start(68);
  checks.push(...await page.evaluate(async()=>{
   const s=window.__game.scene.getScene('Game'),fx=s.studioEffects,{KIND}=await import('/src/sim.ts'),checks=[];
   const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   const art=s.mechanismArt.find(m=>m.kind===KIND.SPRING).art;
   for(const sign of [-1,1]){
    art.setY(300).setScale(1,sign);const bottom=art.y+40*art.scaleY;
    for(let i=0;i<20;i++){fx.spring(art,sign);check(Math.abs(art.y+40*art.scaleY-bottom)<.001,'spring base anchored for both gravities');}
    fx.reset();check(art.y===300&&art.scaleY===sign,'reset restores exact spring pose');
    fx.spring(art,sign);fx.update(130);check(Math.abs(art.scaleY)>1,'spring overshoots before settling');fx.update(500);check(art.y===300&&art.scaleY===sign,'spring settles without timers');
   }
   art.setY(300).setScale(1,1);fx.spring(art,-1);check(art.y===300&&art.scaleY<1,'two-sided spring compresses from the active ceiling face');fx.reset();
   s.quickRestart();return checks;
  }));
 }
 for(const width of [667,844]){
  await page.setViewportSize({width,height:375});await start(68,false);await capture(`phone-${width}-ready`);
  await start(68);await pause();await capture(`phone-${width}-pause`);
  const targets=await page.evaluate(()=>{
   const s=window.__game.scene.getScene('Game'),css=s.game.canvas.getBoundingClientRect().width/1280;
   return ['hud-menu','hud-sound','hud-pause'].map(name=>{const b=s.children.getByName(name).getBounds();return {name,w:b.width*css,h:b.height*css};});
  });
  for(const t of targets){assert(t.w>=48&&t.h>=48,JSON.stringify(t));checks.push(`48 CSS px HUD target: ${width}/${t.name}`);}
 }
 if(tag!=='before'){
  const reduced=await browser.newPage({viewport:{width:667,height:375},reducedMotion:'reduce'});watch(reduced);await reduced.addInitScript(init);
  await reduced.goto(base+'?reviewLevel=38');await reduced.waitForFunction(()=>window.__game?.scene.isActive('Game'));
  assert(await reduced.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.studioEffects.portals.every(p=>!p.anims.isPlaying)&&!s.studioEffects.glow&&
   s.children.list.filter(o=>o.texture?.key?.startsWith('portal_')).every(o=>s.tweens.getTweensOf(o).length===0);}));
  await capture('phone-reduced-motion',reduced);await reduced.close();checks.push('OS reduced motion uses static portal accents and no shader pulse');
  const canvas=await browser.newPage({viewport:{width:667,height:375}});watch(canvas);await canvas.addInitScript(init);
  await canvas.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:get.call(this,type,...args);};});
  await canvas.goto(base+'?reviewLevel=43');await canvas.waitForFunction(()=>window.__game?.scene.isActive('Game'));
  assert(await canvas.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.world.keyMask=s.lv.allKeys;s.syncWorld(0);return s.game.renderer.type===1&&!s.studioEffects.glow;}));
  await capture('phone-canvas-fallback',canvas);await canvas.close();checks.push('Canvas fallback preserves goal confirmation without WebGL APIs');
 }
 assert.deepEqual(errors,[]);console.log(`PASS ${captures.length} visual captures, ${checks.length} studio checks; no browser errors.`);
}finally{await writeFile(`${out}/review.json`,JSON.stringify({errors,captures,checks},null,2));await browser.close();}
