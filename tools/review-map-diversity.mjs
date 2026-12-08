// Current exported traces + actual Phaser input at a reachable counterflow landing.
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/';
const {replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const out='artifacts/diversity-pass/browser';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'msedge'});
const captures=[],inputs=[],errors=[];
try{
 const page=await browser.newPage({viewport:{width:667,height:375},hasTouch:true,locale:'ko-KR'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=23');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const restart=async id=>{
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__previous=s.world;delete s.readInput;s.scene.resume();s.scene.restart({index:id-1});},id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__previous&&s.state==='ready'&&!s.entering;},id);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.resetTouch();s.input.keyboard.resetKeys();s.cameras.main.resetFX();});
 };
 const advance=async(id,ticks)=>page.evaluate(async({replay,ticks})=>{
  const s=window.__game.scene.getScene('Game'),{replayInput}=await import('/src/stages/replay-input.ts');let held=false;
  for(let t=0;t<ticks;t++){const inp=replayInput(replay.actions[Math.floor(t/5)],t%5,held);held=inp.jumpHeld;s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+.000001);}
  delete s.readInput;s.cameras.main.preRender();assertAlive();
  function assertAlive(){if(s.world.dead)throw Error('Capture replay died');}
  return{t:s.world.t,x:s.world.x,y:s.world.y};
 },{replay:replays.find(r=>r.id===id),ticks});
 for(const[id,ticks]of [[23,205],[25,350],[27,205],[29,275],[36,110],[39,172],[64,250],[67,260],[87,165],[90,160],[94,165],[95,215],[99,220],[100,255]]){
  await restart(id);const state=await advance(id,ticks),path=`${out}/${id}-t${ticks}.png`;await page.screenshot({path});captures.push({id,path,...state});
 }
 const cdp=await page.context().newCDPSession(page);
 for(const mode of ['keyboard','touch']){
  await restart(27);await advance(27,90);
  const points=await page.evaluate(()=>{
   const s=window.__game.scene.getScene('Game'),w=s.world;s.resetTouch();s.input.keyboard.resetKeys();
   window.__heldTicks=0;window.__released=false;const step=w.step.bind(w);w.step=inp=>{if(inp.jumpHeld)window.__heldTicks++;else if(window.__heldTicks)window.__released=true;step(inp);};
   const stop=()=>{if(w.dead||window.__heldTicks&&w.onGround&&w.y===14*40-34){s.events.off('postupdate',stop);s.scene.pause();}};s.events.on('postupdate',stop);
   const r=s.game.canvas.getBoundingClientRect(),point=name=>{const b=s.children.getByName(name).getBounds();return{x:r.x+b.centerX*r.width/s.scale.width,y:r.y+b.centerY*r.height/s.scale.height};};return{right:point('touch-right'),jump:point('touch-jump')};
  });
  const touch=names=>cdp.send('Input.dispatchTouchEvent',{type:names.length?'touchStart':'touchEnd',touchPoints:names.map((name,i)=>({...points[name],id:i+1}))});
  await page.evaluate(()=>window.__game.scene.getScene('Game').scene.resume());
  if(mode==='keyboard'){await page.keyboard.down('ArrowRight');await page.keyboard.down('Space');}else await touch(['right','jump']);
  await page.waitForFunction(()=>window.__heldTicks>=12||window.__game.scene.getScene('Game').world.dead);
  if(mode==='keyboard')await page.keyboard.up('Space');else{await touch([]);await touch(['right']);}
  await page.waitForFunction(()=>{const w=window.__game.scene.getScene('Game').world;return w.dead||window.__heldTicks&&w.onGround&&w.y===14*40-34;},{},{timeout:5000});
  if(mode==='keyboard')await page.keyboard.up('ArrowRight');else await touch([]);
  const state=await page.evaluate(()=>{const w=window.__game.scene.getScene('Game').world;return{x:w.x,y:w.y,dead:w.dead,onGround:w.onGround,held:window.__heldTicks,released:window.__released};});
  assert(state.onGround&&!state.dead&&state.held>=12&&state.released,JSON.stringify({mode,...state}));inputs.push({mode,...state});await page.screenshot({path:`${out}/27-${mode}.png`});
 }
 // Load -> idle -> ordinary inputs, separate from replay/state setup above.
 await page.goto(base+'?reviewLevel=29');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));await page.waitForTimeout(3000);
 for(let i=0;i<12;i++){await page.keyboard.press(i%2?'Space':'ArrowRight');await page.mouse.click(120+i*30,330);await page.waitForTimeout(500);}
 assert.deepEqual(errors,[]);console.log(`PASS ${captures.length} mobile captures, keyboard/touch counterflow landings, load/idle/input smoke; zero browser errors.`);
}finally{await writeFile(`${out}/checks.json`,JSON.stringify({errors,captures,inputs},null,2));await browser.close();}
