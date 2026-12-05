/** Render changed encounter event overlaps against the supplied music, without changing it. */
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const from=Number(process.argv[3]||30),to=Number(process.argv[4]||40),batch=`artifacts/polish-${from}-${to}`;
const encounters=JSON.parse(await readFile(`${batch}/encounters.json`,'utf8'));
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE});
try{
 const page=await browser.newPage();
 await page.goto((process.argv[2]||'http://127.0.0.1:5174/')+'?reviewLevel=32');
 const results=await page.evaluate(async encounters=>{
  const {audio}=await import('/src/audio.ts');const results=[];
  const names={1:'jump',2:'land',4:'win',5:'crumble',6:'crumble',8:'teleport',9:'reveal',15:'pop',17:'thud',19:'spring',20:'key'};
  for(let track=1;track<=4;track++){
   const decoder=new OfflineAudioContext(2,1,44100);
   const music=await decoder.decodeAudioData(await(await fetch(`/audio/bgm_stage_${track}.mp3`)).arrayBuffer());
   // Place the busiest section under the encounter instead of measuring a quiet intro.
   const pcm=music.getChannelData(0);let offset=0,best=0;
   for(let i=0;i+22050<pcm.length;i+=22050){let power=0;for(let j=i;j<i+22050;j++)power+=pcm[j]*pcm[j];if(power>best){best=power;offset=i/44100;}}
   offset=Math.min(offset,Math.max(0,music.duration-9));
   for(const encounter of encounters){
    const context=new OfflineAudioContext(2,Math.ceil((encounter.frames/60+1)*44100),44100);let clock=0;
    const engine=new audio.constructor();engine.muted=false;
    engine.ctx=new Proxy(context,{get:(target,key)=>{if(key==='currentTime')return clock;const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
    engine.master=context.createGain();engine.master.connect(context.destination);
    engine.sfxBus=context.createGain();engine.sfxBus.gain.value=.55;engine.sfxBus.connect(engine.master);
    engine.noise=context.createBuffer(1,44100,44100);let seed=42;const noise=engine.noise.getChannelData(0);for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed/2147483648-1;}
    const source=context.createBufferSource();source.buffer=music;source.loop=true;
    const gain=context.createGain();gain.gain.value=.3;const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=12000;filter.Q.value=.5;
    source.connect(gain);gain.connect(filter);filter.connect(engine.master);source.start(0,offset);
    for(const event of encounter.eventTicks){clock=event.tick/60;if(names[event.event])engine.sfx(names[event.event]);}
    const rendered=await context.startRendering();let peak=0;
    for(let channel=0;channel<2;channel++)for(const value of rendered.getChannelData(channel))peak=Math.max(peak,Math.abs(value));
    results.push({id:encounter.id,track,peak});
   }
  }
  return results;
 },encounters);
 await writeFile(`${batch}/audio.json`,JSON.stringify({scope:'actual event timing, deterministic noise, loud music section, all four supplied tracks; no human listening verdict',results},null,2));
 assert(results.every(r=>r.peak<.98),JSON.stringify(results.filter(r=>r.peak>=.98)));
 console.log(`PASS ${results.length} encounter/music mixes; maximum sample peak ${Math.max(...results.map(r=>r.peak)).toFixed(3)}.`);
}finally{await browser.close();}
