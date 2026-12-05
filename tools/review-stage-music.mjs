import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
try {
 const page=await browser.newPage(); const errors=[];
 page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('crash',()=>errors.push('page crashed'));
 await page.goto('http://127.0.0.1:5174/?reviewLevel=30');
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 await page.keyboard.press('Shift');
 await page.evaluate(async()=>{
  const url=performance.getEntriesByType('resource').map(e=>e.name).find(url=>new URL(url).pathname==='/src/audio.ts')||'/src/audio.ts';
  const {audio}=await import(url);window.music=audio;audio.unlock();audio.setMuted(false);
 });
 await page.waitForFunction(()=>window.music.current?.name.startsWith('stage'));
 console.log('First stage song decoded');
 const firstIndex=await page.evaluate(()=>window.__game.scene.getScene('Game').idx);
 const seen=[];
 for(let i=0;i<9;i++){
  const index=firstIndex+i;
  if(i)await page.evaluate(index=>window.__game.scene.getScene('Game').scene.restart({index,transition:true}),index);
  await page.waitForFunction(index=>window.__game.scene.getScene('Game').idx===index&&window.music.stageIndex===index&&window.music.current?.name===window.music.wanted,index);
  seen.push(await page.evaluate(()=>{window.__musicOriginal=window.music.current;window.__worldOriginal=window.__game.scene.getScene('Game').world;return window.music.current.name;}));
  // Recreating the same scene (retry) must preserve the actual playing source and position.
  await page.evaluate(index=>window.__game.scene.getScene('Game').scene.restart({index}),index);
  await page.waitForFunction(index=>window.__game.scene.getScene('Game').idx===index&&window.__game.scene.isActive('Game')&&window.__game.scene.getScene('Game').world!==window.__worldOriginal,index);
  assert(await page.evaluate(()=>window.music.current===window.__musicOriginal),'retry restarted music');
  await page.waitForTimeout(1200);
  console.log('Stage entry and retry passed',index+1,seen.at(-1));
 }
 for(let i=0;i<8;i++)assert.notEqual(seen[i],seen[i+1],'adjacent stages repeated a song');
 for(const start of [0,4])assert.equal(new Set(seen.slice(start,start+4)).size,4,'shuffle omitted a track');
 // Advance across a real audio loop boundary without changing stages.
 await page.evaluate(()=>{const a=window.music;a.current.src.playbackRate.value=a.current.duration*10;});
 await page.waitForTimeout(400);
 assert(await page.evaluate(()=>window.music.current===window.__musicOriginal&&window.music.current.src.loop),'song end changed the stage song');
 await page.evaluate(()=>{window.music.current.src.playbackRate.value=1;});

 // Slow downloads and rapid stage selection must leave only the last requested song playing.
 await page.route('**/audio/bgm_stage_*.mp3',async route=>{await new Promise(r=>setTimeout(r,200));await route.continue();});
 await page.evaluate(()=>{window.music.buffers.clear();window.__game.scene.getScene('Game').scene.restart({index:60});});
 await page.waitForFunction(()=>window.music.stageIndex===60&&window.music.loading.size>0);
 await page.evaluate(()=>window.__game.scene.getScene('Game').scene.restart({index:61}));
 await page.waitForFunction(()=>window.music.stageIndex===61&&window.music.current.name===window.music.wanted&&window.music.loading.size===0);
 await page.waitForTimeout(1200);
 await page.unroute('**/audio/bgm_stage_*.mp3');
 console.log('Loop boundary and slow download race passed');
 const lifecycle=await page.evaluate(async()=>{
  const a=window.music,source=a.current.src;
  a.setMuted(true);a.setMuted(false);a.setSuspended(true);await new Promise(r=>setTimeout(r,100));const before=a.ctx.currentTime;
  await new Promise(r=>setTimeout(r,100));const frozen=Math.abs(a.ctx.currentTime-before)<.02;
  a.setSuspended(false);await new Promise(r=>setTimeout(r,100));
  if(!frozen||a.current.src!==source)throw Error('ad resume lost transport');
  a.setBackground(true);await new Promise(r=>setTimeout(r,100));a.setBackground(false);
  a.playTrack('menu');await new Promise(r=>setTimeout(r,1200));
  if(a.current.name!=='menu'||a.gameplay||a.stageIndex!==null)throw Error('menu music did not start');
  a.playGameplay(61);await new Promise(r=>setTimeout(r,1200));
  a.playTrack('menu');a.playGameplay(61);await new Promise(r=>setTimeout(r,1200));
  if(a.current.name==='menu'||a.current.name!==a.wanted||a.stageIndex!==61)throw Error('fast menu return broke stage music');
  return {cachedBuffers:a.buffers.size,current:a.current.name};
 });
 assert(lifecycle.cachedBuffers<=2,JSON.stringify(lifecycle));
 assert.deepEqual(errors,[]);
 console.log('PASS four-track decode, 9 actual stage entries, shuffled cycles, no adjacent repeat, same-stage retry/loop continuity, slow download race, mute/ad/background resume, menu return and bounded cache',seen,lifecycle);
}finally{await browser.close();}
