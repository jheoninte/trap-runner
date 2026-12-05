import {createRequire} from 'node:module';import{readFile,writeFile,mkdir}from'node:fs/promises';import assert from'node:assert/strict';
const{chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const{replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8')),base=process.argv[2]||'http://127.0.0.1:5174/';
const out='artifacts/pace-margin/browser';await mkdir(out,{recursive:true});const captures=[],inputs=[],errors=[];
const tombProof=[];
const browser=await chromium.launch({headless:true,channel:'msedge'});
try{
 const page=await browser.newPage({viewport:{width:667,height:375},hasTouch:true,locale:'ko-KR'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=75');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const restart=async id=>{
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__previous=s.world;s.scene.resume();s.scene.restart({index:id-1});},id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__previous&&s.state==='ready'&&!s.entering;},id);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.resetTouch();s.input.keyboard.resetKeys();s.cameras.main.resetFX();});
 };
 if(!process.argv.includes('--tomb-only'))for(const[id,stop]of [[75,140],[75,270],[91,300],[120,350],[94,165],[97,120],[112,190],[118,215],[127,370],[147,160],[148,175],[148,190]]){
  await restart(id);const replay=replays.find(r=>r.id===id);
  const state=await page.evaluate(async({replay,stop})=>{const{replayInput}=await import('/src/stages/replay-input.ts'),s=window.__game.scene.getScene('Game');let held=false;
   for(let t=0;t<Math.min(stop,replay.trace.length);t++){const input=replayInput(replay.actions[Math.floor(t/5)],t%5,held);held=input.jumpHeld;s.readInput=()=>({inp:input,any:true});s.acc=0;s.update(0,1000/60+.000001);s.cameras.main.preRender();}delete s.readInput;
   return{t:s.world.t,dead:s.world.dead,countMode:s.goalLabelMode,keys:s.world.keyMask};
  },{replay,stop});assert(!state.dead);const path=`${out}/${id}-t${stop}.png`;await page.screenshot({path});captures.push({id,path,...state});
 }
 const cdp=await page.context().newCDPSession(page);
 if(!process.argv.includes('--tomb-only'))for(const mode of ['keyboard','touch']){
  await restart(75);
  const points=await page.evaluate(()=>{
   const s=window.__game.scene.getScene('Game'),w=s.world;w.x=12*40+7;w.y=14*40-34;w.vx=300;w.onGround=true;s.acc=0;s.syncWorld(16);s.update(0,0);
   window.__held=0;window.__released=false;const step=w.step.bind(w);w.step=inp=>{if(inp.jumpHeld)window.__held++;else if(window.__held)window.__released=true;step(inp);};
   const stop=()=>{if(w.dead||w.onGround&&w.y<500){s.events.off('postupdate',stop);s.scene.pause();}};s.events.on('postupdate',stop);
   const r=s.game.canvas.getBoundingClientRect(),point=name=>{const b=s.children.getByName(name).getBounds();return{x:r.x+b.centerX*r.width/s.scale.width,y:r.y+b.centerY*r.height/s.scale.height};};return{right:point('touch-right'),jump:point('touch-jump')};
  });
  const touch=names=>cdp.send('Input.dispatchTouchEvent',{type:names.length?'touchStart':'touchEnd',touchPoints:names.map((name,i)=>({...points[name],id:i+1}))});
  await page.evaluate(()=>window.__game.scene.getScene('Game').scene.resume());
  if(mode==='keyboard'){await page.keyboard.down('ArrowRight');await page.keyboard.down('Space');}else await touch(['right','jump']);
  await page.waitForFunction(()=>window.__held>=9||window.__game.scene.getScene('Game').world.dead);
  if(mode==='keyboard')await page.keyboard.up('Space');else{await touch([]);await touch(['right']);}
  await page.waitForFunction(()=>{const w=window.__game.scene.getScene('Game').world;return w.dead||w.onGround&&w.y<500;},{},{timeout:5000});
  if(mode==='keyboard')await page.keyboard.up('ArrowRight');else await touch([]);
  const state=await page.evaluate(()=>{const w=window.__game.scene.getScene('Game').world;return{x:w.x,y:w.y,dead:w.dead,onGround:w.onGround,heldTicks:window.__held,released:window.__released};});
  assert(!state.dead&&state.onGround&&state.y===12*40-34&&state.heldTicks>=9&&state.released,`${mode} ${JSON.stringify(state)}`);inputs.push({mode,...state});await page.screenshot({path:`${out}/75-${mode}.png`});
 }
 await restart(80);
 const proof=JSON.parse(await readFile('tools/fixtures/tomb-step80.json','utf8'));
 const tombResult=await page.evaluate(async proof=>{
  const s=window.__game.scene.getScene('Game');
  const step=input=>{s.readInput=()=>({inp:input,any:true});s.acc=0;s.update(0,1000/60+.000001);};
  for(const input of proof.deathReplay)step(input);
  for(let t=0;t<proof.branchTicks&&!s.world.dead;t++)step({...proof.branchInput,jumpDown:t===0&&proof.branchInput.jumpDown});
  if(!s.world.dead||s.world.tombCell()!==proof.cell)throw Error('Reachable grave death diverged');
  // Exercise the actual placement/restart methods; the death timer itself is not under test here.
  s.leaveTombstone();await s.restart(true,true);s.scene.pause();s.state='play';s.offersDismissed=true;s.time.timeScale=1;s.tweens.timeScale=1;
  if(!s.tomb[proof.cell]||s.world.tomb!==s.tomb)throw Error('Scene grave memory was not retained');
  let held=false;const{replayInput}=await import('/src/stages/replay-input.ts');
  for(const a of proof.retryActions){for(let f=0;f<5;f++){const inp=replayInput(a,f,held);held=inp.jumpHeld;step(inp);if(s.world.dead||s.world.won)break;}if(s.world.dead||s.world.won)break;}
  delete s.readInput;const img=s.tombSprites.get(proof.cell);img?.setAlpha(1).setY(Math.floor(proof.cell/32)*40+20);s.cameras.main.resetFX();
  return{cell:proof.cell,won:s.world.won,dead:s.world.dead,sceneSprite:!!img,ticks:s.world.t};
 },proof);
 assert(tombResult.won&&!tombResult.dead&&tombResult.sceneSprite);tombProof.push(tombResult);await page.screenshot({path:`${out}/80-grave-step.png`});
 // Runtime smoke after ordinary READY entry, separate from state-injected local tests.
 if(!process.argv.includes('--tomb-only')){
 await page.goto(base+'?reviewLevel=75');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));await page.waitForTimeout(3000);
 for(let i=0;i<12;i++){await page.keyboard.press(i%2?'Space':'ArrowRight');await page.mouse.click(120+i*30,330);await page.waitForTimeout(500);}
 }
 assert.deepEqual(errors,[]);console.log(`PASS ${captures.length} mobile captures, ${inputs.length} keyboard/touch landings, ${tombProof.length} real-scene grave route${process.argv.includes('--tomb-only')?'':', load/idle/input smoke'}.`);
}finally{await writeFile(`${out}/${process.argv.includes('--tomb-only')?'tomb-check':'checks'}.json`,JSON.stringify({errors,captures,inputs,tombProof},null,2));await browser.close();}
