import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
const errors=[],results=[];
const base=process.argv[2]||'http://127.0.0.1:5174/';
await mkdir('artifacts/traversal/browser',{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=32');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const cdp=await page.context().newCDPSession(page);
 for(const id of [32,34])for(const mode of ['keyboard','touch']){
  await page.evaluate(index=>{const s=window.__game.scene.getScene('Game');window.__oldWorld=s.world;s.scene.resume();s.scene.restart({index});},id-1);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.world!==window.__oldWorld&&s.idx===id-1&&s.state==='ready'&&!s.entering;},id);
  const setup=await page.evaluate(async()=>{
   const {uphillJumps,measureJump}=await import('/tools/traversal-safety.ts');
   const s=window.__game.scene.getScene('Game'),j=uphillJumps(s.meta.def,s.meta.route).find(j=>j.from.left>=14&&j.from.left<20&&j.direction===1&&j.from.row-j.to.row===2);
   const measured=measureJump(s.meta.def,j),x=measured.successes[Math.floor(measured.successes.length/2)];
   s.scene.pause();s.offersDismissed=true;s.entering=false;s.world.reset();s.world.x=x;s.world.y=j.from.row*40-34;s.world.vx=300;s.world.onGround=true;s.world.keyMask=s.lv.allKeys;s.jumpPrev=false;s.jumpQueued=false;s.input.keyboard.resetKeys();s.resetTouch();s.acc=0;s.state='play';s.syncWorld(16);
   s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);
   window.__crossed=false;const original=s.processEvents.bind(s);
   s.processEvents=()=>{const w=s.world;if(w.onGround&&Math.abs(w.y+34-j.to.row*40)<0.01&&w.x+13>=j.to.left*40&&w.x+13<j.to.right*40)window.__crossed=true;original();};
   const rect=s.game.canvas.getBoundingClientRect();
   const point=name=>{const b=s.children.getByName(name).getBounds();return{x:rect.x+b.centerX*rect.width/s.scale.width,y:rect.y+b.centerY*rect.height/s.scale.height};};
   return{heldMs:measured.heldTicks*1000/60,right:point('touch-right'),jump:point('touch-jump'),from:j.from,to:j.to,windowPx:measured.windowPx};
  });
  await page.screenshot({path:`artifacts/traversal/browser/stage-${id}-${mode}-ready.png`});
  await page.evaluate(()=>window.__game.scene.getScene('Game').scene.resume());
  if(mode==='keyboard'){
   await page.keyboard.down('ArrowRight');await page.keyboard.down('Space');await page.waitForTimeout(setup.heldMs);await page.keyboard.up('Space');
  }else{
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...setup.right,id:1},{...setup.jump,id:2}]});
   await page.waitForTimeout(setup.heldMs);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...setup.right,id:1}]});
  }
  await page.waitForFunction(()=>window.__crossed||window.__game.scene.getScene('Game').world.dead,{},{timeout:2500});
  const result=await page.evaluate(()=>{const w=window.__game.scene.getScene('Game').world;return{crossed:window.__crossed,dead:w.dead,x:w.x,y:w.y,t:w.t,cause:w.deathCause};});
  if(mode==='keyboard')await page.keyboard.up('ArrowRight');else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  results.push({id,mode,...setup,...result});assert(result.crossed&&!result.dead,JSON.stringify(results.at(-1)));
  await page.screenshot({path:`artifacts/traversal/browser/stage-${id}-${mode}-landed.png`});
 }
 assert.deepEqual(errors,[]);console.log('PASS stages 32/34 uphill crossings with real keyboard and multitouch input; zero browser errors.');
}finally{await writeFile('artifacts/traversal/browser/checks.json',JSON.stringify({errors,results},null,2));await browser.close();}
