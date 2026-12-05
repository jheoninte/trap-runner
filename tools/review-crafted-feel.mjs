import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/',tag=process.argv[3]||'after',out=`artifacts/crafted-feel/${tag}`;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
const errors=[],captures=[],checks=[];
const init=()=>{
 localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true}));
 crypto.getRandomValues=array=>{array.fill(731);return array;};
};
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},locale:'ko-KR',hasTouch:true});
 const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});};
 watch(page);await page.addInitScript(init);await page.goto(base+'?reviewLevel=68');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const start=async(id)=>{
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__previous=s.world;s.scene.resume();s.scene.restart({index:id-1});},id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__previous&&s.state==='ready';},id);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;s.time.now=1234;s.resetRunEffects();s.hintText.setAlpha(0);s.update(0,0);});
 };
 const capture=async(label,p=page)=>{
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const path=`${out}/${label}.png`;await p.screenshot({path});captures.push(path);
 };
 await start(68);
 await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),{EV}=await import('/src/sim.ts');
  s.world.x=450;s.world.y=380;s.world.vx=300;s.world.vy=-900;s.world.onGround=false;s.world.ev.push(EV.JUMP,0);s.processEvents();s.syncWorld(0);
 });
 for(const time of [0,50,130,250,500]){
  await page.evaluate(ms=>{const s=window.__game.scene.getScene('Game');s.syncWorld(ms-(window.__poseTime||0));window.__poseTime=ms;},time);
  await capture(`pose-${time}`);
 }
 await start(7);
 await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),f=s.lv.fallers[0],{EV}=await import('/src/sim.ts');
  s.world.x=f.col*40+7;s.world.y=s.lv.start.y;s.world.vx=0;s.world.vy=0;s.world.onGround=true;s.world.fstate[0]=1;
  s.world.ev.push(EV.FALL_START,0);s.processEvents();s.syncWorld(50);
 });
 await capture('danger-look');
 if(tag!=='before')checks.push(...await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game'),j=s.juiceRenderer,checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  check(j.surprised&&j.lookY<0,'only an actual trap event starts the alarm gaze');
  s.syncWorld(300);check(!j.surprised,'alarm gaze expires');
  j.kickAntenna(4);s.syncWorld(50);check(Math.abs(s.antenna.rotation)>0&&Math.abs(s.antenna.rotation)<=.35,'antenna lag is visible and bounded');
  j.impact();s.syncWorld(0);check(j.flash.visible,'local impact silhouette appears immediately');
  s.time.timeScale=.35;s.syncWorld(34);check(!j.flash.visible,'33ms impact frame does not stretch with death slow motion');s.time.timeScale=1;
  j.impact();s.syncWorld(0);check(!j.flash.visible,'repeat impact cannot flash inside the 334ms cooldown');
  s.syncWorld(300);j.impact();s.syncWorld(0);check(j.flash.visible,'local impact can return after its cooldown');
  return checks;
 }));
 await start(46);
 await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game');while(s.world.laserPhaseAt(0)<s.world.laserSafeAt(0)-4||s.world.laserPhaseAt(0)>=s.world.laserSafeAt(0))s.world.t++;
  s.world.x=530;s.world.y=566;s.syncWorld(40);
 });
 await capture('warning-reflection');
 if(tag!=='before'){
  const data=await page.evaluate(()=>new Promise(resolve=>window.__game.scene.getScene('Game').juiceRenderer.map.snapshot(img=>resolve(img.src))));
  await writeFile(`${out}/lightmap-320.png`,Buffer.from(data.split(',')[1],'base64'));captures.push(`${out}/lightmap-320.png`);
 }
 await start(18);
 if(tag!=='before')checks.push(...await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),j=s.juiceRenderer,{traceWorld}=await import('/src/stages/trace.ts'),checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const cell=s.lv.hiddenCells[0];check(cell!==undefined,'hidden-block fixture exists');
  s.reveal[cell]=0;const before=traceWorld(s.world);
  check(s.world.solid(cell%32,Math.floor(cell/32))&&!j.solid(cell%32,Math.floor(cell/32)),'spark collision cannot disclose unrevealed blocks');
  check(before===traceWorld(s.world),'visual solid query has no side effects');
  s.reveal[cell]=1;check(j.solid(cell%32,Math.floor(cell/32)),'revealed blocks become visual colliders');
  return checks;
 }));
 await start(1);
 await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game');s.world.x=145;s.world.y=s.lv.start.y;s.world.onGround=true;s.syncWorld(0);
  s.juiceRenderer?.emit(160,s.world.y+30,0x62e6ff,24,'impact');
  for(let i=0;i<10;i++)s.syncWorld(1000/60);
 });
 await capture('terrain-sparks');
 if(tag!=='before')checks.push(...await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),j=s.juiceRenderer,{traceWorld}=await import('/src/stages/trace.ts'),checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  check(j.sparks.particles.some(p=>p.bounces>0),'visible fragments bounce on the real stage floor before fading');
  const before=traceWorld(s.world),children=s.children.length,timers=s.runTimers.size,tweens=s.tweens.getTweens().length;
  let peak=0,draws=0;const original=j.map?.draw;
  if(j.map)j.map.draw=function(...args){draws++;return original.apply(this,args);};
  const start=performance.now();
  for(let cycle=0;cycle<100;cycle++){
   for(let n=0;n<8;n++){j.emit(160,596,0xffffff,12,'impact');j.impact();s.syncWorld(16.667);}
   peak=Math.max(peak,j.sparks.particles.filter(p=>p.life>0).length);s.resetRunEffects();
   check(j.sparks.particles.every(p=>p.life<=0)&&!j.flash.visible&&s.antenna.rotation===0,'reset clears particles, flash and antenna state');
  }
  checks.push({scope:'100 saturated renderer/reset cycles, CPU proxy only',ms:performance.now()-start,peak,draws});
  check(peak<=32,'terrain particle pool is bounded');
  check(children===s.children.length&&timers===s.runTimers.size&&tweens===s.tweens.getTweens().length,'no per-event objects, timers or tweens');
  check(before===traceWorld(s.world),'full renderer stress preserves the authoritative trace');
  if(j.map){
   check(j.map.width===320&&j.map.height===180&&j.map.scaleX===4&&j.map.scaleY===4,'lightmap is quarter-size in each dimension');
   draws=0;j.beginFrame(40);j.render();check(draws<=8,'lightmap uses at most player, goal and six laser stamps');j.map.draw=original;
  }
  j.kickAntenna(3);j.beginFrame(30);j.robot();const angle=s.antenna.rotation;
  s.time.paused=true;j.beginFrame(500);j.robot();check(s.antenna.rotation===angle,'clock pause freezes the antenna spring');s.time.paused=false;
  j.impact();j.emit(160,596,0xffffff,8,'impact');s.quickRestart();check(!j.flash.visible&&j.sparks.particles.every(p=>p.life<=0),'real quick restart clears old cosmetic state');
  return checks;
 }));
 await page.setViewportSize({width:667,height:375});await start(46);await capture('phone-light-hierarchy');
 if(tag!=='before'){
  const reduced=await browser.newPage({viewport:{width:667,height:375},reducedMotion:'reduce'});watch(reduced);await reduced.addInitScript(init);
  await reduced.goto(base+'?reviewLevel=68');await reduced.waitForFunction(()=>window.__game?.scene.isActive('Game'));
  assert(await reduced.evaluate(()=>{const s=window.__game.scene.getScene('Game'),j=s.juiceRenderer;j.impact();j.emit(160,596,0xffffff,32,'impact');j.kickAntenna(4);s.syncWorld(50);return !j.flash.visible&&j.sparks.particles.every(p=>p.life===0)&&s.antenna.rotation===0;}));
  await capture('phone-reduced-motion',reduced);await reduced.close();checks.push('OS reduced motion skips new impact, bouncing particles and antenna motion');
  const canvas=await browser.newPage({viewport:{width:667,height:375}});watch(canvas);await canvas.addInitScript(init);
  await canvas.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:get.call(this,type,...args);};});
  await canvas.goto(base+'?reviewLevel=68');await canvas.waitForFunction(()=>window.__game?.scene.isActive('Game'));
  assert(await canvas.evaluate(()=>window.__game.scene.getScene('Game').game.renderer.type===1&&!window.__game.scene.getScene('Game').juiceRenderer.map));
  await capture('phone-canvas-fallback',canvas);await canvas.close();checks.push('Canvas retains original illumination without native render-texture calls');
 }
 assert.deepEqual(errors,[]);console.log(`PASS ${captures.length} captures, ${checks.length} renderer checks, zero browser errors.`);
}finally{await writeFile(`${out}/review.json`,JSON.stringify({errors,captures,checks},null,2));await browser.close();}
