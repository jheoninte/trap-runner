import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:process.env.PLAYWRIGHT_CHANNEL||'msedge'})});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.argv[2]||'http://127.0.0.1:5174/')+'?reviewLevel=24');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const stats=await page.evaluate(async()=>{
  const {audio}=await import('/src/audio.ts');
  const render=async(mode)=>{
   const context=new OfflineAudioContext(2,44100*5,44100);let clock=0;
   const engine=new audio.constructor();engine.muted=false;
   engine.ctx=new Proxy(context,{get:(target,key)=>{if(key==='currentTime')return clock;const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
   engine.master=context.createGain();engine.master.connect(context.destination);
   engine.sfxBus=context.createGain();engine.sfxBus.gain.value=0.55;engine.sfxBus.connect(engine.master);
   engine.musicBus=context.createGain();engine.musicBus.gain.value=0.22;engine.musicBus.connect(engine.master);
   engine.noise=context.createBuffer(1,44100,44100);const noise=engine.noise.getChannelData(0);
   let seed=12345;for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed/2147483648-1;}
   const events=new Map([[30,['jump']],[48,['land','spring','key','pop']],[90,['teleport','flip']],[150,['win']],[222,['die']]]);
   for(let tick=0;tick<300;tick++){clock=tick/60;if(mode!=='effects')engine.schedule();if(mode!=='music')for(const name of events.get(tick)||[])engine.sfx(name);}
   const buffer=await context.startRendering();const samples=buffer.getChannelData(0);let peak=0,power=0,n=0;
   for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]));
   for(let i=Math.floor(0.5*44100);i<Math.floor(0.64*44100);i++){power+=samples[i]*samples[i];n++;}
   engine.stopEffects();return{peak,jumpWindowRms:Math.sqrt(power/n),remainingEffects:engine.effects.size};
  };
  return{music:await render('music'),effects:await render('effects'),mixed:await render('mixed'),scope:'actual gameplay synth and SE methods; deterministic noise; representative overlap, not a human listening review'};
 });
 assert.deepEqual(errors,[]);assert(stats.mixed.peak<0.98,JSON.stringify(stats));assert(stats.effects.jumpWindowRms>stats.music.jumpWindowRms*1.1,JSON.stringify(stats));assert.equal(stats.mixed.remainingEffects,0);
 await mkdir('artifacts/campaign',{recursive:true});await writeFile('artifacts/campaign/audio-check.json',JSON.stringify(stats,null,2));console.log('PASS representative synth/SE mix peak, jump above music bed, and effect cleanup.',JSON.stringify(stats));
}finally{await browser.close();}
