/** Captures real scene decisions and exercises real keyboard/touch input on changed mechanics. */
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const{chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/';
const out='artifacts/trap-designer/browser';await mkdir(out,{recursive:true});
const{replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const ids=[73,74,75,76,77,78,79,84,115],errors=[],captures=[],inputs=[],resets=[];
const captureIds=process.env.CAPTURE_IDS?.split(',').map(Number);
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
try{
 const page=await browser.newPage({viewport:{width:667,height:375},hasTouch:true,locale:'ko-KR'});
 page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('crash'));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=73');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const restart=async id=>{
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__prior=s.world;s.scene.resume();s.scene.restart({index:id-1});},id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__prior&&s.state==='ready'&&!s.entering;},id);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.offersDismissed=true;s.state='play';s.resetTouch();s.input.keyboard.resetKeys();s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.acc=0;window.__captureTick=0;window.__captureHeld=false;});
 };
 if(!process.argv.includes('--inputs-only'))for(const id of ids.filter(id=>!captureIds||captureIds.includes(id))){
  await restart(id);const replay=replays.find(r=>r.id===id);
  const report=JSON.parse(await readFile(`artifacts/trap-designer/${process.env.TRAP_AUDIT_TAG||'release'}/${id}.json`,'utf8'));
  const selected=report.eventTicks.filter(e=>[5,6,9,10,15,20].includes(e.event));
  const ticks=[...new Set([0,Math.floor(report.clearTicks/2),report.clearTicks-10,...selected.flatMap(e=>[e.tick+2,...(e.event===15?[e.tick+26]:[])]).map(t=>Math.min(report.clearTicks-1,t)),...(id===77?[50]:[])])].sort((a,b)=>a-b);
  for(const stop of ticks){
   const state=await page.evaluate(async({replay,stop})=>{
    const{replayInput}=await import('/src/stages/replay-input.ts');const s=window.__game.scene.getScene('Game');
    for(let t=window.__captureTick;t<stop;t++){
     const inp=replayInput(replay.actions[Math.floor(t/5)],t%5,window.__captureHeld);window.__captureHeld=inp.jumpHeld;
     s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+.000001);window.__captureTick=t+1;
    }delete s.readInput;s.cameras.main.resetFX();s.syncWorld(16);s.update(0,0);
    return{tick:s.world.t,x:s.world.x,y:s.world.y,dead:s.world.dead,keys:s.world.keyMask};
   },{replay,stop});assert(!state.dead);assert.equal(state.tick,stop);
   const path=`${out}/${id}-t${stop}.png`;await page.screenshot({path});captures.push({id,path,...state});
  }
  const reset=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game'),reveal=Array.from(s.world.revealed);s.quickRestart();s.scene.pause();return{keys:s.world.keyMask,pending:s.world.stage.active.some(Boolean),fires:s.world.stage.fires.some(Boolean),t:s.world.t,revealRetained:JSON.stringify(reveal)===JSON.stringify(Array.from(s.world.revealed))};});
  assert.equal(reset.t,0);assert.equal(reset.keys,0);assert(!reset.pending&&!reset.fires&&reset.revealRetained);resets.push({id,...reset});
 }
 const cdp=await page.context().newCDPSession(page);
 if(!process.argv.includes('--captures-only'))for(const id of [77,115])for(const mode of ['keyboard','touch']){
  await restart(id);
  const points=await page.evaluate(id=>{
   const s=window.__game.scene.getScene('Game'),w=s.world;
   if(id===77){w.x=14*40+7;w.y=7*40;w.gdir=-1;w.onGround=true;w.t=30;}
   else{w.x=26*40+7;w.y=15*40-34;w.vx=-300;w.onGround=true;w.keyMask=w.lv.allKeys;w.crumble[15*32+22]=w.crumble[15*32+23]=w.crumble[15*32+24]=9999;w.stage.fires.fill(1);}
   window.__pressStats={heldTicks:0,downTick:null,upTick:null};
   const originalStep=w.step.bind(w);w.step=inp=>{
    if(inp.jumpDown&&window.__pressStats.downTick===null)window.__pressStats.downTick=w.t;
    if(inp.jumpHeld)window.__pressStats.heldTicks++;
    else if(window.__pressStats.downTick!==null&&window.__pressStats.upTick===null)window.__pressStats.upTick=w.t;
    originalStep(inp);
   };
   s.syncWorld(16);s.acc=0;s.update(0,0);
   const r=s.game.canvas.getBoundingClientRect(),point=name=>{const b=s.children.getByName(name).getBounds();return{x:r.x+b.centerX*r.width/s.scale.width,y:r.y+b.centerY*r.height/s.scale.height};};
   const stop=()=>{if(w.dead||id===77&&w.x>17*40&&w.onGround||id===115&&w.x<22*40&&w.onGround){s.events.off('postupdate',stop);s.scene.pause();}};s.events.on('postupdate',stop);
   return{left:point('touch-left'),right:point('touch-right'),jump:point('touch-jump')};
  },id);
  const touch=async(names)=>cdp.send('Input.dispatchTouchEvent',{type:names.length?'touchStart':'touchEnd',touchPoints:names.map((name,i)=>({...points[name],id:i+1}))});
  await page.evaluate(()=>window.__game.scene.getScene('Game').scene.resume());
  if(id===77)await page.waitForFunction(()=>{const w=window.__game.scene.getScene('Game').world;return w.laserPhaseAt(0)<8;});
  if(mode==='keyboard'){await page.keyboard.down(id===77?'ArrowRight':'ArrowLeft');if(id===115)await page.keyboard.down('Space');}
  else await touch(id===77?['right']:['left','jump']);
  if(id===115){
   await page.waitForFunction(()=>window.__pressStats.heldTicks>=9||window.__game.scene.getScene('Game').world.dead);
   if(mode==='keyboard')await page.keyboard.up('Space');else{await touch([]);await touch(['left']);}
   await page.waitForFunction(()=>{const s=window.__game.scene.getScene('Game'),w=s.world;return w.rev||w.dead||s.scene.isPaused();});
   if(!await page.evaluate(()=>window.__game.scene.getScene('Game').scene.isPaused())){
    if(mode==='keyboard'){await page.keyboard.up('ArrowLeft');await page.keyboard.down('ArrowRight');}else{await touch([]);await touch(['right']);}
   }
  }
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game'),w=s.world;return w.dead||id===77&&w.x>17*40&&w.onGround||id===115&&w.x<22*40&&w.onGround;},id,{timeout:5000});
  if(mode==='keyboard'){await page.keyboard.up('ArrowLeft');await page.keyboard.up('ArrowRight');await page.keyboard.up('Space');}else await touch([]);
  const state=await page.evaluate(()=>{const w=window.__game.scene.getScene('Game').world;return{x:w.x,y:w.y,t:w.t,dead:w.dead,onGround:w.onGround,gdir:w.gdir,rev:w.rev,press:window.__pressStats};});
  if(id===115)assert(state.press.heldTicks>=9&&state.press.upTick!==null,'actual jump hold and release observed');
  assert(!state.dead&&state.onGround,`${id}/${mode}: ${JSON.stringify(state)}`);inputs.push({id,mode,...state});await page.screenshot({path:`${out}/${id}-${mode}.png`});
 }
 // Load -> idle -> actual input smoke, separate from deterministic replays.
 await page.goto(base+'?reviewLevel='+(captureIds?.[0]||78));await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));await page.waitForTimeout(3000);
 for(let i=0;i<12;i++){await page.keyboard.press(i%2?'Space':'ArrowRight');await page.mouse.click(120+i*30,330);await page.waitForTimeout(500);}
 assert.deepEqual(errors,[]);console.log(`PASS ${captures.length} mobile decision captures, ${resets.length} scene resets, ${inputs.length} real keyboard/touch crossings, load/idle/input smoke.`);
}catch(error){
 console.log('input harness state',await browser.contexts()[0]?.pages()[0]?.evaluate(()=>{const s=window.__game?.scene.getScene('Game'),w=s?.world;return{state:s?.state,paused:s?.scene.isPaused(),x:w?.x,y:w?.y,t:w?.t,dead:w?.dead,rev:w?.rev,onGround:w?.onGround,cause:w?.deathCause};}).catch(()=>null));throw error;
}finally{await writeFile(`${out}/${process.argv.includes('--inputs-only')?'input-checks':captureIds?'checks-'+captureIds.join('-'):'checks'}.json`,JSON.stringify({errors,captures,resets,inputs},null,2));await browser.close();}
