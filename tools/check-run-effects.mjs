import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const out='artifacts/feel-pooling';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});const errors=[];
try{
 const page=await browser.newPage({viewport:{width:667,height:375},locale:'ko-KR',hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto((process.argv[2]||'http://127.0.0.1:5174/')+'?reviewLevel=150');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const result=await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),{EV,PH,PW}=await import('/src/sim.ts');s.scene.pause();s.state='play';s.offersDismissed=true;
  const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const count=()=>JSON.stringify(s.activeFx),empty=()=>Object.values(s.activeFx).every(v=>v===0);
  const fx=s.runEffects;s.resetRunEffects();const children=s.children.length,timers=s.runTimers.size,tweens=s.tweens.getTweens().length;
  for(let n=0;n<12;n++){s.puff(300,400,7,0xffffff);s.burst(300,400,0xff65ed,24,240);s.ripple(300,400,0x63ffbd,1,n%2===0);}
  check(count()===JSON.stringify({bursts:4,puffs:3,rings:6}),'caps unchanged');
  check(fx.bursts.every(s=>s.emitter.alive.length===24)&&fx.puffs.every(s=>s.emitter.alive.length===7),'pooled emitters actually produce visible particles');
  check(s.children.length===children&&s.runTimers.size===timers&&s.tweens.getTweens().length===tweens,'no effect display objects, timers or tweens allocated');
  for(const slot of fx.bursts)for(const p of slot.emitter.alive){const speed=Math.hypot(p.velocityX,p.velocityY);check(speed>=72-1e-6&&speed<=240+1e-6,'burst speed range');}
  s.time.timeScale=.35;fx.update(1000);check(s.activeFx.puffs===3&&s.activeFx.bursts===4&&s.activeFx.rings===3,'slow clock retains puff/burst and round rings');
  s.time.paused=true;const paused=count();fx.update(5000);check(count()===paused,'paused clock does not age effects');s.time.paused=false;
  fx.update(2000);check(empty(),'all slots expire after scaled time');s.time.timeScale=1;
  s.burst(300,400,0xffffff,24,100);check(s.activeFx.bursts===1,'reuse expired burst');
  for(const p of fx.bursts.find(s=>s.until>=0).emitter.alive){const speed=Math.hypot(p.velocityX,p.velocityY);check(speed>=30-1e-6&&speed<=100+1e-6,'reused emitter receives new speed');}
  s.radiance.flash(300,400,0xffffff);s.wake.emitParticleAt(300,400,1);s.trail.emitParticleAt(300,400,1);fx.pulse(0xff00ff,.2);
  s.resetRunEffects();check(empty()&&!fx.edge.visible,'reset clears pools and border');
  check([...fx.puffs,...fx.bursts].every(slot=>!slot.emitter.active&&slot.emitter.alive.length===0),'reset removes all pooled particles');
  check(s.radiance.pulses.every(p=>!p.halo.visible&&!p.flare.visible&&!p.rays.visible)&&s.radiance.motes.alive.length===0&&s.wake.alive.length===0&&s.trail.alive.length===0,'reset also clears radiance and movement trails');
  fx.update(5000);check(empty(),'no expired callback decrements reset counters');
  for(let cycle=0;cycle<20;cycle++){
   s.burst(300,400,0xff65ed,24,240);check(fx.bursts[0].emitter.alive.length===24&&fx.bursts[0].emitter.getParticleCount()===24,'same particle pool keeps emitting after reuse');
   s.radiance.motes.explode(20,300,400);s.wake.emitParticleAt(300,400,1);s.trail.emitParticleAt(300,400,1);
   check(s.radiance.motes.alive.length===20&&s.wake.alive.length===1&&s.trail.alive.length===1,'light and movement particles continue across attempts');s.resetRunEffects();
  }
  for(const gdir of [-1,1]){fx.puff(300,400,7,0xffffff,gdir);check(fx.puffs[0].emitter.alive.length===7&&fx.puffs[0].emitter.alive.every(p=>p.velocityY*gdir<0),'reused landing dust points away from the floor or ceiling');s.resetRunEffects();}
  const camera=s.cameras.main,zoom=camera.zoom;
  for(const [event,data]of [[EV.TELEPORT,12*32+4],[EV.FLIP,-1],[EV.REVERSE,0]]){
   s.world.ev.push(event,data);s.processEvents();check(!camera.flashEffect.isRunning&&camera.zoom===zoom,'event preserves camera zoom and avoids full flash');s.resetRunEffects();
  }
  s.reducedMotion=true;s.world.ev.push(EV.REVERSE,0);s.processEvents();check(!fx.edge.visible&&!camera.flashEffect.isRunning,'reduced motion skips edge flash');s.reducedMotion=false;s.resetRunEffects();
  for(const gdir of [1,-1]){
   s.world.x=450;s.world.y=400;s.world.vx=300;s.world.gdir=gdir;s.world.onGround=true;s.sx=1.3;s.sy=.65;s.syncWorld(0);
   const point=s.player.getWorldTransformMatrix().transformPoint(0,PH/2);
   check(Math.abs(point.x-(s.world.x+PW/2))<1e-5&&Math.abs(point.y-(s.world.y+(gdir===1?PH:0)))<1e-5,'actual player transform pins floor/ceiling contact');
   check(camera._follow.x===s.world.x+PW/2&&camera._follow.y===s.world.y+PH/2,'camera follows collider center rather than the squash offset');
  }
  // Capture a controlled, settled landing expression with actual pooled effects.
  s.world.gdir=1;s.world.y=15*40-PH;s.world.x=6*40+7;s.world.vx=0;s.sx=1.35;s.sy=.65;
  s.tweens.killTweensOf(s.hintText);s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.syncWorld(0);
  s.puff(s.world.x+PW/2,s.world.y+PH,7,0x9fb4ff);s.ripple(s.world.x+PW/2,s.world.y+PH,0xc8edf5,.8,true);
  for(const slot of fx.puffs)if(slot.emitter.active)slot.emitter.preUpdate(0,80);fx.update(80);s.update(0,0);
  return {checks:checks.length,zoom,children,saturatedObjectsCreated:s.children.length-children};
 });
 await page.evaluate(()=>{window.__game.scene.getScene('Game').cameras.main.resetFX();});
 await page.screenshot({path:`${out}/landing-mobile.png`});
 await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.resume();s.scene.restart({index:128});});
 await page.waitForFunction(()=>{const s=window.__game.scene.getScene('Game');return s.idx===128&&s.state==='ready'&&!s.entering;});
 await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;s.world.x=11*40+7;s.world.y=5*40;s.world.gdir=-1;s.world.onGround=true;s.world.vx=0;s.sx=1.3;s.sy=.65;
  s.tweens.killTweensOf(s.hintText);s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.update(0,0);s.cameras.main.centerOn(s.player.x,s.player.y);
 });
 await page.screenshot({path:`${out}/ceiling-mobile.png`});
 assert.equal(result.saturatedObjectsCreated,0);assert.deepEqual(errors,[]);
 await writeFile(`${out}/checks.json`,JSON.stringify({errors,...result},null,2));console.log(`PASS ${result.checks} effect/clock/camera/contact assertions, zero browser errors.`);
}finally{await browser.close();}
