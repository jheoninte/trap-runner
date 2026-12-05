import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/',tag=process.argv[3]||'current',out=`artifacts/feel-pooling/${tag}`;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'?reviewLevel=150');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const result=await page.evaluate(()=>{
  const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;s.resetRunEffects();
  let emitters=0,images=0;const particles=s.add.particles,image=s.add.image;
  s.add.particles=function(...args){emitters++;return particles.apply(this,args);};s.add.image=function(...args){images++;return image.apply(this,args);};
  const baseline=s.children.length,start=performance.now();
  for(let cycle=0;cycle<100;cycle++){
   for(let i=0;i<7;i++){s.burst(300+i*10,400,0xff65ed,24,240);s.puff(300,400,7,0xffffff);s.ripple(300,400,0x63ffbd,1,i%2===0);}
   s.resetRunEffects();
   if(s.runFx.size||Object.values(s.activeFx).some(Boolean))throw Error('uncleared run effects');
   if(s.children.length!==baseline)throw Error('display list growth');
  }
  return{cycles:100,emittersCreated:emitters,ringImagesCreated:images,totalMs:performance.now()-start,childrenBefore:baseline,childrenAfter:s.children.length};
 });assert.deepEqual(errors,[]);await writeFile(`${out}/effects.json`,JSON.stringify({scope:'100 saturated effect/reset cycles in a paused scene; CPU/allocation proxy, not FPS',...result},null,2));console.log(result);
}finally{await browser.close();}
