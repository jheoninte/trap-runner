import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless:true, channel:process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
 const page=await browser.newPage();
 await page.addInitScript(()=>{
  const fetchOriginal=window.fetch.bind(window);
  window.fetch=async (...args)=>{
   const response=await fetchOriginal(...args);
   if(String(args[0]).includes('audio/')&&String(args[0]).endsWith('.mp3')){
    // Capacitor WebViewAssetHandler serves media via URLResponse (not HTTPURLResponse).
    return {ok:false,status:0,arrayBuffer:()=>response.arrayBuffer()};
   }
   return response;
  };
 });
 await page.goto(`${process.argv[2] || 'http://127.0.0.1:5174/'}?reviewLevel=30`);
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 await page.mouse.click(10,10);
 await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>new URL(u).pathname==='/src/audio.ts');window.music=(await import(url)).audio;window.music.unlock();window.music.setMuted(false)});
 const tracks=[];
 for(let index=29;index<33;index++){
  await page.evaluate(i=>window.music.playGameplay(i),index);
  await page.waitForFunction(()=>window.music.loading.size===0);
  const result=await page.evaluate(()=>({name:window.music.current?.name,wanted:window.music.wanted,synth:window.music.synthActive,duration:window.music.current?.duration}));
  assert(result.name===result.wanted&&!result.synth,`native media response failed: ${JSON.stringify(result)}`);
  tracks.push(result.name);
 }
 assert.equal(new Set(tracks).size,4);
 console.log('PASS: native status-0 media responses decode and play all four shuffled tracks',tracks);
}finally{await browser.close()}
