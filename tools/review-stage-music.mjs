import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:'msedge'});
try {
 const page=await browser.newPage(); const errors=[];
 page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('http://127.0.0.1:5174/?reviewLevel=30');
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 await page.keyboard.press('Shift');
 await page.evaluate(async()=>{
  const url=performance.getEntriesByType('resource').map(e=>e.name).find(url=>new URL(url).pathname==='/src/audio.ts')||'/src/audio.ts';
  const {audio}=await import(url);window.music=audio;audio.unlock();audio.setMuted(false);
 });
 await page.waitForFunction(()=>window.music.current?.name.startsWith('stage')&&window.music.buffers.has(window.music.nextStage));
 const result=await page.evaluate(async()=>{
  const a=window.music; const original=a.current; const started=original.started;
  a.playGameplay();a.stopEffects();
  if(a.current!==original||a.current.started!==started)throw Error('Retry restarted music');
  window.__musicOriginal=original;
  window.__game.scene.getScene('Game').scene.restart({index:30,transition:true});
  return {first:original.name};
 });
 await page.waitForFunction(()=>window.__game.scene.getScene('Game').idx===30);
 assert(await page.evaluate(()=>window.music.current===window.__musicOriginal),'next-stage recreated source');
 const seen=[result.first];
 for(let i=0;i<4;i++){
  await page.waitForFunction(()=>window.music.nextStage&&window.music.buffers.has(window.music.nextStage));
  seen.push(await page.evaluate(()=>{const a=window.music; a.switchAt=a.ctx.currentTime+.08;a.schedulePlaylist();return a.wanted;}));
  await page.waitForFunction(()=>window.music.current?.name===window.music.wanted);
  await page.waitForTimeout(1200);
 }
 assert.equal(new Set(seen.slice(0,4)).size,4,'shuffle omitted a track');
 assert.notEqual(seen[3],seen[4],'bag boundary immediately repeated');
 const lifecycle=await page.evaluate(async()=>{
  const a=window.music,source=a.current.src;
  a.setMuted(true);a.setMuted(false);a.setSuspended(true);await new Promise(r=>setTimeout(r,100));const before=a.ctx.currentTime;
  await new Promise(r=>setTimeout(r,100));const frozen=Math.abs(a.ctx.currentTime-before)<.02;
  a.setSuspended(false);await new Promise(r=>setTimeout(r,100));
  if(!frozen||a.current.src!==source)throw Error('ad resume lost transport');
  a.setBackground(true);await new Promise(r=>setTimeout(r,100));a.setBackground(false);
  a.playTrack('menu');a.playGameplay();await new Promise(r=>setTimeout(r,1200));
  if(a.current.name==='menu'||!a.nextStage||!Number.isFinite(a.switchAt))throw Error('fast menu return broke playlist');
  return {cachedBuffers:a.buffers.size,current:a.current.name};
 });
 assert(lifecycle.cachedBuffers<=2,JSON.stringify(lifecycle));
 assert.deepEqual(errors,[]);
 console.log('PASS actual audio decode, shuffled four-track cycle, no repeat at bag boundary, retry/scene continuity, mute/ad/background resume, rapid menu return and bounded cache',seen,lifecycle);
}finally{await browser.close();}
