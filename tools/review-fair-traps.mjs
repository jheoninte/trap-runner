/** Real mobile keyboard/touch jumps over 46's reacted return seam. */
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const out='artifacts/fair-traps/browser';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
const results=[],errors=[];
try{
 const page=await browser.newPage({viewport:{width:667,height:375},locale:'ko-KR',hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 const cdp=await page.context().newCDPSession(page);
 for(const mode of ['keyboard','touch']){
  await page.goto('http://127.0.0.1:5174/?reviewLevel=46');
  await page.waitForFunction(()=>{const g=window.__game,s=g?.scene.getScene('Game');return g?.scene.isActive('Game')&&s?.world&&s.idx===45&&s.state==='ready'&&!s.entering;});
  const points=await page.evaluate(()=>{
   const s=window.__game.scene.getScene('Game');s.scene.pause();s.offersDismissed=true;s.state='play';s.resetTouch();s.input.keyboard.resetKeys();
   s.world.x=23*40+7;s.world.y=15*40-34;s.world.vx=0;s.world.onGround=true;s.world.keyMask=s.lv.allKeys;
   s.world.crumble[15*32+20]=s.world.crumble[15*32+21]=9999;s.world.hspike.fill(14);s.world.stage.fires.fill(1);
   s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.acc=0;s.update(0,0);s.syncWorld(16);
   const r=s.game.canvas.getBoundingClientRect(),point=name=>{const b=s.children.getByName(name).getBounds();return{x:r.x+b.centerX*r.width/s.scale.width,y:r.y+b.centerY*r.height/s.scale.height};};
   const stop=()=>{if(s.world.dead||s.world.onGround&&s.world.x<20*40){s.events.off('postupdate',stop);s.scene.pause();}};s.events.on('postupdate',stop);
   return{left:point('touch-left'),jump:point('touch-jump')};
  });
  await page.evaluate(()=>window.__game.scene.getScene('Game').scene.resume());
  if(mode==='keyboard'){await page.keyboard.down('ArrowLeft');await page.keyboard.down('Space');}
  else await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...points.left,id:1},{...points.jump,id:2}]});
  await page.waitForTimeout(150);
  if(mode==='keyboard')await page.keyboard.up('Space');
  else{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...points.left,id:1}]});}
  await page.waitForFunction(()=>{const s=window.__game.scene.getScene('Game');return s.world.dead||s.world.onGround&&s.world.x<20*40;},{},{timeout:4000});
  if(mode==='keyboard')await page.keyboard.up('ArrowLeft');else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const state=await page.evaluate(()=>{const w=window.__game.scene.getScene('Game').world;return{x:w.x,y:w.y,grounded:w.onGround,dead:w.dead,cause:w.deathCause,ticks:w.t};});
  assert(state.grounded&&!state.dead&&state.x<800,`${mode}: ${JSON.stringify(state)}`);results.push({mode,...state});
  await page.screenshot({path:`${out}/46-return-${mode}.png`});
 }
 assert.deepEqual(errors,[]);console.log('PASS real keyboard/touch return-gap jumps at 667x375, zero browser errors');
}finally{await writeFile(`${out}/input.json`,JSON.stringify({results,errors},null,2));await browser.close();}
