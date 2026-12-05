/** Render the real Web Audio output, then exercise actual scene/lifecycle wiring. */
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/',out='artifacts/audio-polish';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
const errors=[];
try{
 const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('crash'));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=46');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 await page.evaluate(()=>{window.__liveAudioUrl=performance.getEntriesByType('resource').map(e=>e.name).find(url=>new URL(url).pathname==='/src/audio.ts')||'/src/audio.ts';});
 await page.evaluate(value=>{window.__hasBaseline=value;},!process.env.SFX_SKIP_BASELINE&&existsSync(`${out}/baseline/audio.ts`)&&existsSync(`${out}/baseline/save.ts`));
 const rendered=await page.evaluate(async()=>{
  const {audio}=await import('/src/audio.ts'),{SFX_KIT}=await import('/src/sfx-kit.ts');
  const before=window.__hasBaseline?(await import('/artifacts/audio-polish/baseline/audio.ts')).audio:null;
  const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const stats=(pcm,start=.08,end=.25)=>{
   let peak=0,sum=0,n=0,hash=0,last=0;
   for(let i=0;i<pcm.length;i++){
    peak=Math.max(peak,Math.abs(pcm[i]));if(Math.abs(pcm[i])>.0002)last=i/44100;
    if(i>=start*44100&&i<end*44100){sum+=pcm[i]**2;n++;}
    if(i%7===0)hash=(Math.imul(hash,31)+Math.round(pcm[i]*32767))|0;
   }
   return{peak,rms:Math.sqrt(sum/Math.max(1,n)),last,hash};
  };
  const render=async(events,{baseline=false,music,offset=0,length=1,seed=42}={})=>{
   const ctx=new OfflineAudioContext(2,Math.ceil(length*44100),44100);let clock=0;
   const engine=new (baseline?before:audio).constructor();engine.muted=false;
   engine.ctx=new Proxy(ctx,{get:(target,key)=>{if(key==='currentTime')return clock;const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
   const random=Math.random;let rng=seed;Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
   try{
    if(engine.buildGraph)engine.buildGraph();
    else{
     engine.master=ctx.createGain();engine.master.connect(ctx.destination);
     engine.sfxBus=ctx.createGain();engine.sfxBus.gain.value=.55;engine.sfxBus.connect(engine.master);
     engine.trackBus=ctx.createGain();engine.trackBus.gain.value=.3;engine.trackFilter=ctx.createBiquadFilter();
     engine.trackFilter.type='lowpass';engine.trackFilter.frequency.value=12000;engine.trackFilter.Q.value=.5;
     engine.trackBus.connect(engine.trackFilter);engine.trackFilter.connect(engine.master);
     engine.noise=ctx.createBuffer(1,44100,44100);const noise=engine.noise.getChannelData(0);for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1;
    }
    if(music){
     engine.trackFilter.frequency.value=12000;const source=ctx.createBufferSource();source.buffer=music;source.loop=true;
     source.connect(engine.trackBus);source.start(0,offset);
    }
    let maxGroups=0,maxVoices=0;
    for(const event of events){
     clock=event.time;engine.sfx(event.name,event.strength??1);
     maxGroups=Math.max(maxGroups,engine.kit?.activeGroups??0);maxVoices=Math.max(maxVoices,engine.kit?.activeVoices??0);
    }
    Math.random=random;
    const buffer=await ctx.startRendering(),pcm=buffer.getChannelData(0);
    const summary=stats(pcm);for(let ch=1;ch<buffer.numberOfChannels;ch++)summary.peak=Math.max(summary.peak,stats(buffer.getChannelData(ch)).peak);
    check((engine.kit?.activeGroups??0)===0&&engine.effects.size===0,'ended voices clean up');
    return{pcm,summary,maxGroups,maxVoices};
   }finally{Math.random=random;}
  };
  const bandRms=async(pcm)=>{
   const context=new OfflineAudioContext(1,pcm.length,44100),source=context.createBufferSource();
   source.buffer=context.createBuffer(1,pcm.length,44100);source.buffer.copyToChannel(pcm,0);
   const high=context.createBiquadFilter(),low=context.createBiquadFilter();high.type='highpass';high.frequency.value=1000;low.type='lowpass';low.frequency.value=4000;
   source.connect(high);high.connect(low);low.connect(context.destination);source.start();
   return stats((await context.startRendering()).getChannelData(0)).rms;
  };
  const programs=[],dryRenders=new Map();
  for(const name of Object.keys(SFX_KIT)){
   const a=await render([{time:.08,name}]),b=await render([{time:.08,name}],{seed:739});
   check(a.summary.peak>.015&&a.summary.peak<.9,`${name}: audible bounded peak`);
   check(a.summary.last<.08+(SFX_KIT[name].role==='se'?.6:1.6),`${name}: short event tail`);
   programs.push({name,...a.summary,variantPeak:b.summary.peak});
   dryRenders.set(name,a.pcm);
   if(['jump','land','spring','crumble','die'].includes(name))check(a.summary.hash!==b.summary.hash,`${name}: rendered variants differ`);
  }
  const landingSoft=await render([{time:.08,name:'land',strength:0}]),landingHard=await render([{time:.08,name:'land',strength:1}]);
  check(landingHard.summary.rms>landingSoft.summary.rms*1.8,'actual landing force changes rendered weight');
  const bursts=[];
  for(let frame=0;frame<60;frame++)for(const name of ['crumble','crumbleBreak','land','spring','key','laserWarn','laserFire','die'])bursts.push({time:frame/60,name});
  const storm=await render(bursts,{length:1.8});
  check(storm.maxGroups<=8&&storm.maxVoices<=24,'effect storm respects logical group/voice caps');
  check(storm.summary.peak<.98,'effect storm has output headroom');
  const mixes=[],jumpRegister=await bandRms(dryRenders.get('jump')),warningRegister=await bandRms(dryRenders.get('laserWarn'));
  for(let track=1;track<=4;track++){
   const decoder=new OfflineAudioContext(2,1,44100),music=await decoder.decodeAudioData(await(await fetch(`/audio/bgm_stage_${track}.mp3`)).arrayBuffer());
   const pcm=music.getChannelData(0);let offset=0,best=0;
   for(let i=0;i+22050<pcm.length;i+=22050){let power=0;for(let n=i;n<i+22050;n++)power+=pcm[n]**2;if(power>best){best=power;offset=i/44100;}}
   offset=Math.min(offset,Math.max(0,music.duration-2));
   const bed=await render([],{music,offset,length:1.2});
   const bedRegister=await bandRms(bed.pcm);
   for(const name of ['jump','spring','laserWarn','die']){
    const mixed=await render([{time:.08,name}],{music,offset,length:1.2});
    const old=before?await render([{time:.08,name:name==='laserWarn'?'pop':name}],{baseline:true,music,offset,length:1.2}):null;
    check(mixed.summary.peak<.98,`track ${track}/${name}: no sample clipping`);
    mixes.push({track,name,offset,bedRms:bed.summary.rms,band1k4k:{bed:bedRegister,jump:jumpRegister,warning:warningRegister},after:mixed.summary,before:old?.summary??null});
   }
   if(track===1){
    const tape=await render(['jump','land','spring','crumble','crumbleBreak','laserWarn','laserFire','key','teleport','die'].map((name,i)=>({time:.15+i*.7,name})),{music,offset,length:7.5});
    check(tape.summary.peak<.98,'music preview headroom');window.__sfxPreview=Array.from(tape.pcm);
   }
  }
  const dry=await render(['jump','land','spring','crumble','crumbleBreak','laserWarn','laserFire','key','teleport','die'].map((name,i)=>({time:.15+i*.7,name})),{length:7.5});
  window.__sfxDry=Array.from(dry.pcm);
  return{programs,mixes,storm:{...storm.summary,maxGroups:storm.maxGroups,maxVoices:storm.maxVoices},checks};
 });
 await writeFile(`${out}/render.json`,JSON.stringify(rendered,null,2));
 for(const [key,name]of [['__sfxPreview','effects-with-music.wav'],['__sfxDry','effects-preview.wav']]){
  const samples=await page.evaluate(key=>window[key],key),wav=Buffer.alloc(44+samples.length*2);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(44100,24);wav.writeUInt32LE(88200,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length*2,40);
  samples.forEach((v,i)=>wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+i*2));await writeFile(`${out}/${name}`,wav);
 }
 const wiring=await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),{audio}=await import(window.__liveAudioUrl),{EV}=await import('/src/sim.ts');
  s.scene.pause();s.offersDismissed=true;s.state='play';s.world.reset();s.resetRunEffects();
  const calls=[],original=audio.sfx;audio.sfx=function(name,strength){calls.push({name,strength});};
  try{
   s.world.ev.push(EV.JUMP,0,EV.LAND,.8,EV.SPRING,0,EV.CRUMBLE_START,0,EV.CRUMBLE_GONE,0);s.processEvents();
   const first=calls.slice();calls.length=0;
   for(let t=0;t<240;t++){s.world.t=t;s.syncWorld(0);const n=calls.length;s.syncWorld(0);if(calls.length!==n)throw Error('laser repeats on same render state');}
   const laser=calls.slice();calls.length=0;s.state='ready';for(let t=0;t<240;t++){s.world.t=t;s.syncWorld(0);}
   if(calls.length)throw Error('ready screen plays laser ambience');
   return{first,laser,ready:calls.length};
  }finally{audio.sfx=original;}
 });
 assert.deepEqual(wiring.first.map(c=>c.name),['jump','land','spring','crumble','crumbleBreak']);
 assert.equal(wiring.first[1].strength,.8);assert(wiring.laser.some(c=>c.name==='laserWarn')&&wiring.laser.some(c=>c.name==='laserFire'));
 await page.keyboard.press('Shift');
 const lifecycle=await page.evaluate(async()=>{
  const {audio:a}=await import(window.__liveAudioUrl);a.unlock();a.setMuted(false);a.sfx('spring');
  await new Promise(r=>setTimeout(r,25));if(a.ctx.state!=='running')throw Error('audio context did not start after real gesture');
  if(!a.kit.activeGroups)throw Error('live audio silent');
  for(const method of ['setMuted','setSuspended','setBackground']){
   a[method](true);if(a.kit.activeGroups)throw Error(method+' retains tails');a.sfx('die');if(a.kit.activeGroups)throw Error(method+' schedules muted events');
   a[method](false);await new Promise(r=>setTimeout(r,35));a.sfx('jump');if(!a.kit.activeGroups)throw Error(method+' fails to resume');
  }
  a.stopEffects();a.sfx('laserWarn');a.stopEffects();a.sfx('laserWarn');if(!a.kit.activeGroups)throw Error('retry cooldown leaks');
  a.stopEffects();return{groups:a.kit.activeGroups,voices:a.kit.activeVoices};
 });
 assert.equal(lifecycle.groups,0);assert.equal(lifecycle.voices,0);assert.deepEqual(errors,[]);
 await writeFile(`${out}/runtime.json`,JSON.stringify({wiring,lifecycle,errors},null,2));
 console.log(`PASS ${rendered.programs.length} sounds, ${rendered.mixes.length} real music mixes, ${rendered.checks.length} checks; storm peak ${rendered.storm.peak.toFixed(3)}; scene/lifecycle pass.`);
}finally{await browser.close();}
