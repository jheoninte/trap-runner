import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'msedge'});
const out='artifacts/music-startup';await mkdir(out,{recursive:true});
const evidence={cases:[],errors:[]};
try {
 const page=await browser.newPage();
 page.on('pageerror',e=>evidence.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')evidence.errors.push(m.text());});page.on('crash',()=>evidence.errors.push('crash'));
 await page.addInitScript(()=>{
  localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,muted:false,controlsIntroduced:true}));
  window.__setMusicGate=mode=>{let release;const promise=new Promise(resolve=>release=resolve);window.__musicGate={mode,promise,release};};
  window.__setMusicGate('native');
  const original=window.fetch.bind(window);
  window.fetch=async(...args)=>{
   if(!String(args[0]).match(/audio\/.*\.mp3$/))return original(...args);
   const gate=window.__musicGate, response=await original(...args);
   await gate.promise;
   if(gate.mode==='error')return{ok:false,status:503,arrayBuffer:()=>response.arrayBuffer()};
   if(gate.mode==='corrupt')return{ok:false,status:0,arrayBuffer:async()=>new ArrayBuffer(8)};
   return{ok:false,status:0,arrayBuffer:()=>response.arrayBuffer()};
  };
 });
 await page.goto((process.argv[2]||'http://127.0.0.1:5174/')+'?reviewLevel=30');
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 await page.evaluate(async()=>{
  const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>new URL(u).pathname==='/src/audio.ts');
  const {audio}=await import(url);window.__music=audio;window.__legacyNotes=0;
  const tone=audio.tone.bind(audio),burst=audio.burst.bind(audio);
  audio.tone=(...args)=>{if(args[6])window.__legacyNotes++;return tone(...args);};
  audio.burst=(...args)=>{if(args[4])window.__legacyNotes++;return burst(...args);};
 });
 await page.mouse.click(10,10);
 await page.waitForFunction(()=>window.__music.ctx?.state==='running');
 await page.waitForTimeout(500);
 const cold=await page.evaluate(()=>({case:'cold delayed native MP3',legacyNotes:window.__legacyNotes,current:window.__music.current?.name??null,loading:window.__music.loading.size}));
 evidence.cases.push(cold);
 // SFX must still synthesize while BGM is pending.
 const sfx=await page.evaluate(()=>{
  const a=window.__music,original=a.ctx.createOscillator.bind(a.ctx);let oscillators=0;
  a.ctx.createOscillator=(...args)=>{oscillators++;return original(...args);};
  a.sfx('jump');a.ctx.createOscillator=original;return{case:'SFX while music loads',oscillators,master:a.master.gain.value};
 });
 evidence.cases.push(sfx);
 await page.evaluate(()=>window.__musicGate.release());
 await page.waitForFunction(()=>window.__music.current?.name===window.__music.wanted&&window.__music.loading.size===0);

 await page.evaluate(()=>window.__music.playTrack('menu'));
 await page.waitForFunction(()=>window.__music.current?.name==='menu');
 await page.evaluate(()=>{
  const a=window.__music;a.buffers.clear();window.__setMusicGate('native');window.__menuStopped=false;
  const original=a.current.src.stop.bind(a.current.src);a.current.src.stop=(...args)=>{window.__menuStopped=true;return original(...args);};
  a.playGameplay(60);
 });
 await page.waitForTimeout(100);
 const boundary=await page.evaluate(()=>({case:'menu to gameplay with delayed MP3',current:window.__music.current?.name??null,menuStopped:window.__menuStopped,legacyNotes:window.__legacyNotes}));
 evidence.cases.push(boundary);
 if(process.argv.includes('--before')) {
  // The original build has no active-track registry. Fail on the reported symptom
  // before running assertions for the repair's additional lifecycle bookkeeping.
  assert.equal(cold.legacyNotes,0,'legacy music was scheduled while the MP3 was pending');
  assert.equal(boundary.current,null,'menu music survived gameplay entry');
 }
 await page.evaluate(()=>window.__musicGate.release());
 await page.waitForFunction(()=>window.__music.current?.name===window.__music.wanted&&window.__music.loading.size===0);

 // Preserve the playing stage loop when the next stage song is merely slow.
 await page.evaluate(()=>{window.__stageSource=window.__music.current.src;window.__music.buffers.clear();window.__setMusicGate('native');window.__music.playGameplay(61);});
 await page.waitForTimeout(150);
 const stage=await page.evaluate(()=>({case:'stage to stage pending',retained:window.__music.current?.src===window.__stageSource}));
 evidence.cases.push(stage);
 await page.evaluate(()=>window.__musicGate.release());
 await page.waitForFunction(()=>window.__music.current?.name===window.__music.wanted&&window.__music.loading.size===0);
 // Same-stage retry and audio interruptions must retain the actual source.
 const lifecycle=await page.evaluate(async()=>{
  const a=window.__music,source=a.current.src;a.playGameplay(61);a.setSuspended(true);
  await new Promise(r=>setTimeout(r,60));a.setSuspended(false);a.setBackground(true);
  await new Promise(r=>setTimeout(r,60));a.setBackground(false);a.unlock();
  return{case:'retry/ad/background',sameSource:a.current?.src===source};
 });evidence.cases.push(lifecycle);
 // Resuming Web Audio may require a trusted gesture, just as the real app's unlock path does.
 await page.mouse.click(10,10);
 Object.assign(lifecycle,await page.evaluate(()=>({stateImmediatelyAfterGesture:window.__music.ctx.state,suspended:window.__music.suspended,background:window.__music.background,
  recovering:window.__music.recovering,pending:window.__music.recoveryPending,hidden:document.hidden})));
 await page.waitForFunction(()=>window.__music.ctx.state==='running');
 lifecycle.resumed=true;

 // Failed/invalid first music after a mode change stays silent and can retry on a gesture.
 for(const mode of ['error','corrupt']) {
  await page.evaluate(()=>window.__music.playTrack('menu'));
  await page.waitForFunction(()=>window.__music.current?.name==='menu');
  await page.evaluate(mode=>{window.__music.buffers.clear();window.__setMusicGate(mode);window.__music.playGameplay(70);window.__musicGate.release();},mode);
  await page.waitForFunction(()=>window.__music.loading.size===0);
  await page.waitForTimeout(100);
  const failed=await page.evaluate(mode=>({case:mode+' response',current:window.__music.current?.name??null,legacyNotes:window.__legacyNotes}),mode);
  evidence.cases.push(failed);
  await page.evaluate(()=>{window.__setMusicGate('native');window.__musicGate.release();window.__music.unlock();});
  // The unfixed build has no retry-on-gesture, so record rather than mask its original failures.
  try {await page.waitForFunction(()=>window.__music.current?.name===window.__music.wanted&&window.__music.loading.size===0,null,{timeout:1500});failed.recovered=true;}
  catch{failed.recovered=false;await page.evaluate(()=>{window.__music.stageIndex=null;window.__music.playGameplay(70);});await page.waitForFunction(()=>window.__music.current?.name===window.__music.wanted&&window.__music.loading.size===0);}
 }
 // Leave a same-mode crossfade in flight, then stop every old stage source at the menu boundary.
 await page.evaluate(()=>window.__music.playGameplay(80));
 await page.waitForFunction(()=>window.__music.current?.name===window.__music.wanted&&window.__music.loading.size===0);
 await page.evaluate(()=>window.__music.playTrack('menu'));
 await page.waitForFunction(()=>window.__music.current?.name==='menu');
 await page.waitForTimeout(100);
 const tails=await page.evaluate(()=>({case:'menu stops fading stage tails',state:window.__music.ctx.state,audioTime:window.__music.ctx.currentTime,
  pending:[...window.__music.activeTracks].map(track=>({name:track.name,modeStopped:!!track.modeStopped,gain:track.gain.gain.value}))}));
 evidence.cases.push(tails);
 // Audio render callbacks can arrive later than a wall-clock timeout on a busy host.
 await page.waitForFunction(()=>[...window.__music.activeTracks].every(track=>track.name==='menu'));
 tails.active=await page.evaluate(()=>[...window.__music.activeTracks].map(track=>track.name));
 assert(tails.active.every(name=>name==='menu'));
 // Obsolete decode completions cannot resurrect menu/earlier-stage music.
 const rapid=await page.evaluate(()=>{
  const a=window.__music;a.buffers.clear();window.__setMusicGate('native');
  a.playGameplay(100);a.playTrack('menu');a.playGameplay(101);a.playGameplay(102);
  const wanted=a.wanted,bag=a.bag.length;a.playGameplay(102);a.unlock();a.unlock();
  const retryStable=a.wanted===wanted&&a.bag.length===bag;window.__musicGate.release();
  return{case:'rapid modes/decodes/retry',retryStable};
 });
 await page.waitForFunction(()=>window.__music.current?.name===window.__music.wanted&&window.__music.loading.size===0);
 await page.waitForTimeout(1100);
 Object.assign(rapid,await page.evaluate(()=>({active:[...window.__music.activeTracks].map(track=>track.name),current:window.__music.current.name,wanted:window.__music.wanted})));
 evidence.cases.push(rapid);assert(rapid.retryStable);assert.deepEqual(rapid.active,[rapid.wanted]);assert.equal(rapid.current,rapid.wanted);
 evidence.legacyNotes=await page.evaluate(()=>window.__legacyNotes);
 await writeFile(`${out}/${process.argv.includes('--before')?'before':'after'}.json`,JSON.stringify(evidence,null,2));
 console.log(JSON.stringify(evidence,null,2));
 assert.equal(cold.legacyNotes,0,'legacy music was scheduled while the MP3 was pending');
 assert.equal(cold.current,null);assert(cold.loading>0);assert(sfx.oscillators>0&&sfx.master===1);
 assert.equal(boundary.current,null,'menu music survived gameplay entry');assert(boundary.menuStopped);
 assert(stage.retained);assert(lifecycle.sameSource);
 for(const item of evidence.cases.filter(x=>x.case.endsWith('response'))){assert.equal(item.current,null);assert(item.recovered);}
 assert.equal(evidence.legacyNotes,0);assert.deepEqual(evidence.errors,[]);
 console.log('PASS no legacy startup/loading music; menu ownership, delayed/status-0/failing/corrupt MP3s, gesture retry, SFX, stage continuity and lifecycle.');
} finally {
 await writeFile(`${out}/${process.argv.includes('--before')?'before':'after'}.json`,JSON.stringify(evidence,null,2));
 await browser.close();
}
