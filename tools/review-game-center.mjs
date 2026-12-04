import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const base=process.argv[2]||'http://127.0.0.1:5174/';
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
const errors=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:844,height:390}});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=21');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 for(const id of [21,41,46,76,36,10,25,100,101]){
  const replay=replays.find(r=>r.id===id);assert(replay);
  await page.evaluate(index=>{const s=window.__game.scene.getScene('Game');window.__oldWorld=s.world;s.scene.resume();s.scene.restart({index});},id-1);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.world!==window.__oldWorld&&s.idx===id-1&&s.state==='ready';},id);
  const result=await page.evaluate(async replay=>{
   const s=window.__game.scene.getScene('Game');s.scene.pause();s.entering=false;s.offersDismissed=true;s.beginPlay();
   const {replayInput}=await import('/src/stages/replay-input.ts');
   const before=localStorage.getItem('neon-trickster.v1');let held=false;
   for(const a of replay.actions){for(let f=0;f<5;f++){
    const inp=replayInput(a,f,held);held=inp.jumpHeld;s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+0.000001);if(s.world.dead||s.world.won)break;
   }if(s.world.dead||s.world.won)break;}
   delete s.readInput;const stored=JSON.parse(localStorage.getItem('neon-trickster.v1'));
   return{id:replay.id,won:s.world.won,earned:stored.gameCenter?.earned??[],previewSaveUnchanged:replay.id<=100||before===localStorage.getItem('neon-trickster.v1')};
  },replay);
  assert(result.won,JSON.stringify(result));assert(result.previewSaveUnchanged);results.push(result);
 }
 const earned=results.at(-1).earned;
 for(const key of ['spring_clear','key_clear','laser_clear','gravity_clear','portal_clear','clean_10','clean_25','clean_100'])assert(earned.includes(key),key);
 // Pause/READY resume preserves actual attempt discoveries; retry begins a new attempt.
 const lifecycle=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.state='ready';s.entering=false;s.offersDismissed=true;s.resumeMode=true;s.achievementAttempt.spring=true;s.beginPlay();const retained=s.achievementAttempt.spring;s.quickRestart();return{retained,reset:!s.achievementAttempt.spring};});
 assert(lifecycle.retained&&lifecycle.reset);
 // The settings entry is native-only; test the exact DOM action with a controlled adapter.
 await page.evaluate(()=>window.__game.scene.getScene('Game').toMenu());await page.waitForFunction(()=>window.__game.scene.isActive('Menu'));
 await page.evaluate(async()=>{const source=await(await fetch('/src/settings.ts')).text();const url=source.match(/import\s+\{\s*gameCenter\s*\}\s+from\s+["']([^"']+)["']/)?.[1];if(!url)throw Error('Game Center dependency missing');const {gameCenter}=await import(url);gameCenter.supported=true;window.__gcCalls=0;gameCenter.open=()=>{window.__gcCalls++;return new Promise(resolve=>window.__finishGC=resolve);};const {showSettings}=await import('/src/settings.ts');showSettings(window.__game.scene.getScene('Menu'));});
 await page.locator('[data-action="game-center"]').click();assert.equal(await page.evaluate(()=>window.__gcCalls),1);assert(await page.locator('[data-action="game-center"]').isDisabled());
 await page.locator('[data-action="confirm-settings"]').click();await page.evaluate(()=>window.__finishGC(false));assert.equal(await page.locator('dialog').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS real-scene discovery/clean achievements, preview isolation, resume/retry and native settings action; zero browser errors.');
}finally{await mkdir('artifacts/game-center',{recursive:true});await writeFile('artifacts/game-center/browser.json',JSON.stringify({results,errors},null,2));await browser.close();}
