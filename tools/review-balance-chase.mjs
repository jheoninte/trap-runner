/** Deterministic decision frames and real keyboard/touch approach to the new 113 refuge. */
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const out='artifacts/balance-pass/browser';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
const results=[],errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},locale:'ko-KR',hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 const start=async id=>{
  await page.goto('http://127.0.0.1:5174/?reviewLevel='+id);
  await page.waitForFunction(id=>{const s=window.__game?.scene.getScene('Game');return s?.idx===id-1&&s.state==='ready'&&!s.entering;},id);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.update(0,0);});
 };
 for(const id of [72,113,141]){
  const replay=replays.find(r=>r.id===id);await start(id);
  const reached=await page.evaluate(async replay=>{
   const s=window.__game.scene.getScene('Game'),{replayInput}=await import('/src/stages/replay-input.ts');let held=false;const points=[];
   window.__balanceFrames=[];
   for(let tick=0;tick<replay.trace.length;tick++){
    const a=replay.actions[Math.floor(tick/5)],inp=replayInput(a,tick%5,held);held=inp.jumpHeld;
    s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+.000001);
    if(s.world.dead)throw Error('scene died');
   }
   delete s.readInput;return{won:s.world.won,keys:s.world.keyMask,pending:s.world.stage.active.some(Boolean)};
  },replay);assert(reached.won);results.push({id,reached});
  // Capture known live decision moments rather than only the clear screen.
  for(const [label,tick]of [['start',0],['outbound',120],['return',id===113?300:240],['finish',Math.min(replay.trace.length-2,420)]]){
   await start(id);
   await page.evaluate(async ({replay,tick})=>{
    const s=window.__game.scene.getScene('Game'),{replayInput}=await import('/src/stages/replay-input.ts');let held=false;
    for(let t=0;t<tick;t++){const inp=replayInput(replay.actions[Math.floor(t/5)],t%5,held);held=inp.jumpHeld;s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+.000001);}
    s.cameras.main.resetFX();delete s.readInput;
   },{replay,tick});
   await page.screenshot({path:`${out}/${id}-${label}.png`});
   if(id===113&&label==='return'){
    await page.setViewportSize({width:667,height:375});await page.waitForTimeout(100);await page.screenshot({path:`${out}/113-return-mobile.png`});await page.setViewportSize({width:1280,height:852});
   }
  }
  const reset=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.state='play';s.quickRestart();return{keys:s.world.keyMask,pending:s.world.stage.active.some(Boolean),belts:s.world.stage.belts.some(Boolean),crumble:s.world.crumble.some(v=>v>=0),dead:s.world.dead};});
  assert.deepEqual(reset,{keys:0,pending:false,belts:false,crumble:false,dead:false});results.push({id,reset});
 }
 // Real 150ms taps on the permanent observation bank; two resets in one session.
 await page.setViewportSize({width:667,height:375});
 const cdp=await page.context().newCDPSession(page);
 for(const mode of ['keyboard','touch']){
  await start(113);
  const point=await page.evaluate(()=>{
   const s=window.__game.scene.getScene('Game');delete s.readInput;s.state='play';s.world.x=20*40+7;s.world.y=15*40-34;s.world.onGround=true;s.world.vx=0;s.world.t=100;s.world.stage.enabled.fill(1);s.syncWorld(16);
   const b=s.children.getByName('touch-left').getBounds(),r=s.game.canvas.getBoundingClientRect();return{x:r.left+b.centerX/s.scale.width*r.width,y:r.top+b.centerY/s.scale.height*r.height};
  });
  await page.evaluate(()=>window.__game.scene.getScene('Game').scene.resume());
  // Wait for a safe phase before deliberately crossing west from the stable bank.
  await page.waitForFunction(()=>window.__game.scene.getScene('Game').world.laserPhaseAt(0)<8);
  if(mode==='keyboard')await page.keyboard.down('ArrowLeft');else await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:1}]});
  await page.waitForTimeout(150);
  if(mode==='keyboard')await page.keyboard.up('ArrowLeft');else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const state=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();return{x:s.world.x,dead:s.world.dead,cause:s.world.deathCause};});
  assert(!state.dead&&state.x<20*40+7-10,`${mode}: ${JSON.stringify(state)}`);results.push({mode,state});
 }
 assert.deepEqual(errors,[]);console.log('PASS 3 complete scenes, 3 resets, 13 captures, real keyboard/touch 150ms inputs; zero browser errors');
}finally{await writeFile(`${out}/checks.json`,JSON.stringify({results,errors},null,2));await browser.close();}
