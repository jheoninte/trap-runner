import { createRequire } from 'node:module';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/';
const from=Number(process.argv[3]||1),to=Number(process.argv[4]||110);
const captureTick=Number(process.env.CAPTURE_TICK||0),captureIds=process.env.CAPTURE_IDS?.split(',').map(Number);
const out='artifacts/campaign/browser';await mkdir(out,{recursive:true});
const {replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:process.env.PLAYWRIGHT_CHANNEL||'msedge'})});
const errors=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:852},locale:'ko-KR'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('crash',()=>errors.push('page crashed'));
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel='+from);
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 for(const replay of replays.filter(r=>r.id>=from&&r.id<=to&&(!captureIds||captureIds.includes(r.id)))){
  await page.evaluate(index=>{const s=window.__game.scene.getScene('Game');window.__previousWorld=s.world;delete s.readInput;s.scene.resume();s.scene.restart({index});},replay.id-1);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.world!==window.__previousWorld&&s.idx===id-1&&s.state==='ready'&&s.world.t===0;},replay.id,{timeout:5000}).catch(async e=>{
    console.log('restart diagnostic',replay.id,await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return{index:s.idx,state:s.state,t:s.world?.t,same:s.world===window.__previousWorld,status:s.sys.settings.status,active:s.scene.isActive()};}),errors);
    await page.screenshot({path:`${out}/restart-failure.png`});throw e;
  });
  const result=await page.evaluate(async ({replay,captureTick})=>{
   const s=window.__game.scene.getScene('Game');s.scene.pause();s.state='play';s.offersDismissed=true;
   // The injected replay has already left READY; don't retain its untouched start hint.
   // Real key/touch entry and the fade are checked separately by review-campaign-ui.mjs.
   s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);
   const before=localStorage.getItem('neon-trickster.v1');
   const {traceWorld}=await import('/src/stages/trace.ts');
   let tick=0,held=false;
   for(const a of replay.actions){
    for(let f=0;f<5;f++){
     let down=false;
     if(a.mode==='f'){if(f===0)down=true;held=true;}
     else if(a.mode==='p'&&f===0){down=true;held=true;}
     else if(a.mode==='h')held=true;
     else if(a.mode==='t'){if(f===0){down=true;held=true;}else if(f>=2)held=false;}
     else held=false;
     const inp={left:a.l,right:a.r,jumpDown:down,jumpHeld:held};
     s.readInput=()=>({inp,any:a.l||a.r||held});s.acc=0;s.update(0,1000/60+0.000001);
     const actual=traceWorld(s.world),expected=replay.trace[tick];
     if(actual!==expected){delete s.readInput;return{id:replay.id,ok:false,tick:tick+1,actual,expected,cause:s.world.deathCause};}
     tick++;if(s.world.dead||s.world.won||(captureTick&&tick>=captureTick))break;
    }
    if(s.world.dead||s.world.won||(captureTick&&tick>=captureTick))break;
   }
   delete s.readInput;
   return{id:replay.id,ok:(captureTick?tick===captureTick:s.world.won)&&!s.world.dead,ticks:tick,previewSaveUnchanged:replay.id<=100||before===localStorage.getItem('neon-trickster.v1')};
  },{replay,captureTick});
  results.push(result);assert(result.ok,JSON.stringify(result));assert(result.previewSaveUnchanged,'Update preview changed launch progress');
  if(captureTick||[20,24,30,44,49,61,80,89,97,101,110].includes(replay.id))await page.screenshot({path:`${out}/stage-${replay.id}-${captureTick?'t'+captureTick:'clear'}.png`});
 }
 assert.deepEqual(errors,[]);
 console.log(`PASS ${results.length} scene replays; every fixed tick matched Node, zero browser errors.`);
}finally{
 await writeFile(`${out}/${captureTick?'sample-'+captureTick:'replay'}-${from}-${to}.json`,JSON.stringify({errors,results},null,2));await browser.close();
}
