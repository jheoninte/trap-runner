/** Actual scene captures around authored decisions, plus attempt cleanup. */
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const from=Number(process.argv[3]||30),to=Number(process.argv[4]||40);
const captureIds=process.env.CAPTURE_IDS?.split(',').map(Number);
const batch=`artifacts/polish-${from}-${to}`;
const encounters=JSON.parse(await readFile(`${batch}/encounters.json`,'utf8'));
const out=`${batch}/browser`;await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
const errors=[],captures=[],resets=[],inputs=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},locale:'ko-KR',hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto((process.argv[2]||'http://127.0.0.1:5174/')+'?reviewLevel='+from);
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 for(const replay of replays.filter(r=>r.id>=from&&r.id<=to&&(!captureIds||captureIds.includes(r.id)))){
  await page.evaluate(index=>{const s=window.__game.scene.getScene('Game');window.__oldWorld=s.world;delete s.readInput;s.scene.resume();s.scene.restart({index});},replay.id-1);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__oldWorld&&s.state==='ready'&&!s.entering;},replay.id);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.offersDismissed=true;s.state='play';s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.syncWorld(16);s.update(0,0);window.__tapeTick=0;window.__tapeHeld=false;});
  const capture=async(label)=>{
   // The scene is paused for deterministic stepping; let transient camera FX
   // settle for legibility instead of retaining a frozen teleport flash.
   await page.evaluate(()=>{window.__game.scene.getScene('Game').cameras.main.resetFX();});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const path=`${out}/${replay.id}-${label}.png`;await page.screenshot({path});captures.push(path);
  };
  await capture('start');
  const es=encounters.find(e=>e.id===replay.id),points=new Set([60]);
  const definition=replay.def;
  for(const laser of definition.lasers??[]){
   const activeTick=(laser.safeTicks-laser.phaseOffsetTicks+laser.periodTicks)%laser.periodTicks+2;
   if(activeTick<es.frames)points.add(activeTick);
  }
  // First/last of each event family show the change without capturing every floor cell.
  for(const kind of [5,6,7,8,9,15,20]){
   const events=es.eventTicks.filter(e=>e.event===kind);
   for(const e of [events[0],events.at(-1)].filter(Boolean))points.add(Math.min(es.frames-1,e.tick+2));
  }
  if(from>=51&&es.supportFrames?.blinkingFloor>0)for(const tick of [71,72,143,144])if(tick<es.frames)points.add(tick);
  if(replay.id===34)points.add(es.eventTicks.find(e=>e.event===5).tick+12);
  if(replay.id===91)for(const tick of [520,550,660,780])points.add(tick);
  for(const stop of [...points].sort((a,b)=>a-b)){
   await page.evaluate(async({replay,stop})=>{
    const {replayInput}=await import('/src/stages/replay-input.ts');const s=window.__game.scene.getScene('Game');
    for(let tick=window.__tapeTick;tick<stop;tick++){
     const a=replay.actions[Math.floor(tick/5)],inp=replayInput(a,tick%5,window.__tapeHeld);window.__tapeHeld=inp.jumpHeld;
     s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+0.000001);window.__tapeTick=tick+1;
    }
    delete s.readInput;
   },{replay,stop});
   await capture(`t${stop}`);
  }
  if([30,32,34,40,43,45,46,47,48,49,50,52,55,56,60,61,62,65,70,71,81,83,88,89,91,94,96,97,98,99,100,102,107,109,110].includes(replay.id)||replay.id>=111&&(replay.id%5===0||[111,116,122,138,146,148].includes(replay.id))){
   const result=await page.evaluate(()=>{
    const s=window.__game.scene.getScene('Game'),before=Array.from(s.world.revealed);
    s.state='play';s.quickRestart();s.scene.pause();
    const retry={keys:s.world.keyMask,pending:Array.from(s.world.stage.active).some(Boolean),belts:Array.from(s.world.stage.belts).some(Boolean),crumble:Array.from(s.world.crumble).some(v=>v>=0),fx:s.runFx.size,revealRetained:JSON.stringify(Array.from(s.world.revealed))===JSON.stringify(before)};
    return retry;
   });
   assert.equal(result.keys,0);assert(!result.pending&&!result.belts&&!result.crumble);assert.equal(result.fx,0);assert(result.revealRetained);resets.push({id:replay.id,...result});
  }
 }
 const probe=from<=46&&to>=46?{id:46,x:444,y:566,t:0,end:605}:from<=56&&to>=56?{id:56,x:284,y:566,t:144,end:765}:from<=66&&to>=66?{id:66,x:204,y:566,t:90,end:445}:from<=70&&to>=70?{id:70,x:252,y:286,t:0,end:160,jump:true}:from<=81&&to>=81?{id:81,x:524,y:566,t:0,end:765,leftInput:true}:from<=110&&to>=110?{id:110,x:684,y:406,t:0,end:765,leftInput:true}:from<=134&&to>=134?{id:134,x:1020,y:486,t:0,end:1105,leftInput:true}:undefined;
 if(probe&&(!captureIds||captureIds.includes(probe.id))){
  const cdp=await page.context().newCDPSession(page);
  for(const mode of ['keyboard','touch']){
   await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');s.scene.resume();s.scene.restart({index:id-1});},probe.id);
   await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.state==='ready'&&!s.entering;},probe.id);
   const point=await page.evaluate(probe=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.world.reset();s.resetTouch();s.input.keyboard.resetKeys();s.offersDismissed=true;s.state='play';s.world.x=probe.x;s.world.y=probe.y;s.world.t=probe.t;s.world.onGround=true;
    if(probe.jump){s.world.keyMask=s.lv.allKeys;s.world.crumble[8*32+4]=s.world.crumble[8*32+5]=9999;s.world.stage.fires[0]=1;s.world.vx=-300;}
    s.acc=0;s.update(0,0);s.syncWorld(16);const b=s.children.getByName(probe.jump||probe.leftInput?'touch-left':'touch-right').getBounds(),j=s.children.getByName('touch-jump').getBounds(),r=s.game.canvas.getBoundingClientRect();return{x:r.x+b.centerX*r.width/s.scale.width,y:r.y+b.centerY*r.height/s.scale.height,jx:r.x+j.centerX*r.width/s.scale.width,jy:r.y+j.centerY*r.height/s.scale.height};},probe);
   // Stop on the observed simulation crossing, before CDP round-trip latency can
   // carry a reversed-input probe into the next portal or control boundary.
   if(probe.leftInput)await page.evaluate(probe=>{
    const s=window.__game.scene.getScene('Game');const stop=()=>{if(s.world.x>probe.end||s.world.dead){s.events.off('postupdate',stop);s.scene.pause();}};s.events.on('postupdate',stop);
   },probe);
   await page.evaluate(()=>window.__game.scene.getScene('Game').scene.resume());
   // Wait on the simulation clock, not elapsed tool-call time under CPU load.
   if(!probe.jump&&!probe.leftInput)await page.waitForFunction(id=>{const w=window.__game.scene.getScene('Game').world;return (id===56?(w.t+w.lv.disapPhase[15*32+9])%192:w.laserPhaseAt(0))<8;},probe.id,{timeout:5000});
   const direction=probe.jump||probe.leftInput?'ArrowLeft':'ArrowRight',touch={x:point.x,y:point.y,id:1};
   if(mode==='keyboard'){await page.keyboard.down(direction);if(probe.jump)await page.keyboard.down('Space');}
   else await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch,...(probe.jump?[{x:point.jx,y:point.jy,id:2}]:[])]});
   if(probe.jump){await page.waitForTimeout(150);if(mode==='keyboard')await page.keyboard.up('Space');else{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});}}
   await page.waitForFunction(probe=>{const w=window.__game.scene.getScene('Game').world;return probe.jump?w.won||w.dead||w.y>340||w.onGround&&w.x<probe.end&&Math.abs(w.y+34-320)<.1:w.x>probe.end||w.dead;},probe,{timeout:3500});
   if(mode==='keyboard')await page.keyboard.up(direction);else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const result=await page.evaluate(probe=>{const s=window.__game.scene.getScene('Game'),w=s.world;return {crossed:!w.dead&&(probe.jump?w.won||w.onGround&&w.x<probe.end&&Math.abs(w.y+34-320)<.1:w.x>probe.end),x:w.x,y:w.y,t:w.t,cause:w.deathCause,idx:s.idx};},probe);assert(result.crossed,`real ${mode} timed crossing: ${JSON.stringify(result)}`);
   inputs.push({id:probe.id,mode,...result});
  }
 }
 await page.setViewportSize({width:667,height:375});
 await page.evaluate(index=>{const s=window.__game.scene.getScene('Game');s.scene.resume();s.scene.restart({index});},to-1);
 await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.state==='ready'&&!s.entering;},to);
 await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.scene.pause();s.offersDismissed=true;s.syncWorld(16);s.update(0,0);});
 await page.screenshot({path:`${out}/${to}-mobile.png`});
 const mobileTick=Number(process.env.MOBILE_TICK||0);
 if(mobileTick){
  await page.evaluate(async({replay,stop})=>{
   const {replayInput}=await import('/src/stages/replay-input.ts');const s=window.__game.scene.getScene('Game');
   s.state='play';s.offersDismissed=true;s.tweens.killTweensOf(s.hintText);s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);let held=false;
   for(let tick=0;tick<stop;tick++){const inp=replayInput(replay.actions[Math.floor(tick/5)],tick%5,held);held=inp.jumpHeld;s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+.000001);}
   s.cameras.main.resetFX();s.world.step=()=>{};s.readInput=()=>({inp:{left:false,right:false,jumpDown:false,jumpHeld:false},any:true});s.scene.resume();
  },{replay:replays.find(r=>r.id===to),stop:mobileTick});
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').world.t),mobileTick);
  await page.screenshot({path:`${out}/${to}-mobile-t${mobileTick}.png`});
 }
 assert.deepEqual(errors,[]);console.log(`PASS ${captures.length} scene captures, ${resets.length} actual-scene retry checks, zero browser errors.`);
}finally{await writeFile(`${out}/${captureIds?'checks-'+captureIds.join('-'):'checks'}.json`,JSON.stringify({errors,captures,resets,inputs,cameraFx:'settled for legibility; simulation tick unchanged'},null,2));await browser.close();}
