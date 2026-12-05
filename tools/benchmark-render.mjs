/** Repeatable CPU/render-work benchmark; not a GPU or iPhone FPS prediction. */
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/',tag=process.argv[3]||'current';
const out=`artifacts/performance/${tag}`;await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
const errors=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},locale:'ko-KR'});
 page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('page crashed'));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=68');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 for(const id of [68,91,130,150]){
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__prev=s.world;s.scene.resume();s.scene.restart({index:id-1});},id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__prev&&s.state==='ready'&&!s.entering;},id);
  const result=await page.evaluate(()=>{
   const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;s.time.now=1234;
   s.tweens.killTweensOf(s.hintText);s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);
   let clears=0,textRasters=0;
   for(const art of s.laserArt){const original=art.clear;art.clear=function(...args){clears++;return original.apply(this,args);};}
   if(s.exitLock){const original=s.exitLock.updateText;s.exitLock.updateText=function(...args){textRasters++;return original.apply(this,args);};}
   const frame=t=>{s.world.t=t;s.world.keyMask=Math.floor(t/600)%2?s.lv.allKeys:0;s.syncWorld(1000/60);};
   for(let t=0;t<600;t++)frame(t);
   clears=0;textRasters=0;const samples=[];
   for(let repeat=0;repeat<5;repeat++){const start=performance.now();for(let t=0;t<1800;t++)frame(t);samples.push((performance.now()-start)/1800);}
   // Clock edges and key states: compare exact drawing commands against the baseline.
   const signature=[];
   for(const t of [0,89,90,119,120,179,180,239,600,1200]){
    frame(t);signature.push({t,commands:s.laserArt.map(a=>Array.from(a.commandBuffer)),text:s.exitLock?.text,color:s.exitLock?.style.color,tint:s.exitImg.tintTopLeft});
   }
   const sorted=[...samples].sort((a,b)=>a-b);
   return{id:s.idx+1,frames:9010,timedFrames:9000,laserCells:s.laserArt.length,clears,textRasters,samplesMs:samples,medianMs:sorted[2],signature};
  });results.push(result);
  await page.screenshot({path:`${out}/${id}.png`});
 }
 assert.deepEqual(errors,[]);
 await writeFile(`${out}/render.json`,JSON.stringify({scope:'paused scene syncWorld CPU, same time/input states; excludes GPU, display cadence and recording',errors,results},null,2));
 console.log(results.map(({id,medianMs,clears,textRasters})=>({id,medianMs,clears,textRasters})));
}finally{await browser.close();}
