import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1207-868-0_26.1207.868.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const out='artifacts/promo-en';await mkdir(out+'/clips',{recursive:true});
const ids=[1,6,11,16,21,25,29,31,36,41,46,50,56,61,64,67,71,75,81,87,91,94,97,99,100];
const {replays,version}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const page=await browser.newPage({viewport:{width:1280,height:852},locale:'en-US'});const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:false,lang:'en',controlsIntroduced:true})));
await page.exposeFunction('saveRecording',async(name,base64)=>{await writeFile(out+'/clips/'+name+'.webm',Buffer.from(base64,'base64'));});
const results=[];
try {
 await page.goto('http://127.0.0.1:5188/?reviewLevel=1',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>window.__game?.scene.isActive('Game'),{timeout:60000});
 await page.mouse.click(20,20);
 await page.evaluate(async()=>{const {audio}=await import('/src/audio.ts');window.__promoAudio=audio;audio.unlock();audio.setMuted(false);await audio.ctx.resume();window.__sfxDest=audio.ctx.createMediaStreamDestination();audio.sfxBus.connect(window.__sfxDest);});
 for (const job of [{id:1,fail:true,warm:true},{id:1,fail:true},{id:6,fail:true},...ids.map(id=>({id,fail:false}))]) {
  const replay=replays.find(r=>r.id===job.id);const name=job.warm?'warmup':(job.fail?'fail-':'stage-')+job.id;
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');if(window.__originalUpdate){s.update=window.__originalUpdate;s.sys.sceneUpdate=window.__originalUpdate;}delete s.readInput;window.__oldWorld=s.world;s.scene.restart({index:id-1});},job.id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.world!==window.__oldWorld&&s.idx===id-1&&s.state==='ready'&&!s.entering},job.id,{timeout:10000});
  await page.waitForTimeout(250);
  const result=await page.evaluate(async({replay,job,name})=>{
   const s=window.__game.scene.getScene('Game');const {replayInput}=await import('/src/stages/replay-input.ts');const {traceWorld}=await import('/src/stages/trace.ts');
   const original=s.update;window.__originalUpdate=original;let tick=0,held=false,bad=null,finished=false;
   const chunks=[];const video=s.game.canvas.captureStream(30);const stream=new MediaStream([...video.getVideoTracks(),...window.__sfxDest.stream.getAudioTracks()]);
   const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:6500000,audioBitsPerSecond:128000});
   const stopped=new Promise(resolve=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=resolve});rec.start(250);await new Promise(r=>setTimeout(r,300));
   s.state='play';s.offersDismissed=true;s.tweens.killTweensOf(s.hintText);s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.acc=0;s.frames=0;
   s.readInput=()=>{let inp;if(job.fail)inp={left:false,right:true,jumpDown:false,jumpHeld:false};else{const a=replay.actions[Math.floor(tick/5)]||{l:false,r:false,mode:'n'};inp=replayInput(a,tick%5,held);held=inp.jumpHeld;}return{inp,any:inp.left||inp.right||inp.jumpHeld}};
   const done=new Promise(resolve=>{
    const timeout=setTimeout(()=>{finished=true;resolve('timeout')},45000);
    s.update=function(time,delta){
     if(finished){original.call(this,time,delta);return;}
     if(this.state==='play'){
      this.acc=0;original.call(this,time,1000/60+0.000001);
      if(!job.fail&&traceWorld(this.world)!==replay.trace[tick]&&!bad)bad={tick,expected:replay.trace[tick],actual:traceWorld(this.world)};
      tick++;
      if(this.world.dead||this.world.won||tick>replay.trace.length+5){finished=true;clearTimeout(timeout);const outcome=this.world.won?'won':this.world.dead?'dead':'overrun';setTimeout(()=>resolve(outcome),650);}
     }else original.call(this,time,delta);
    };
    s.sys.sceneUpdate=s.update;
   });
   const outcome=await done;rec.stop();await stopped;video.getTracks().forEach(t=>t.stop());
   s.update=original;s.sys.sceneUpdate=original;delete s.readInput;
   const blob=new Blob(chunks,{type:rec.mimeType});const base64=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.slice(r.result.indexOf('base64,')+7));r.readAsDataURL(blob)});await window.saveRecording(name,base64);
   return{name,outcome,ticks:tick,traceMismatch:bad,bytes:blob.size};
  },{replay:{id:replay.id,actions:replay.actions,trace:replay.trace},job,name});
  results.push(result);console.log(JSON.stringify(result));
  await writeFile(out+'/capture-evidence.json',JSON.stringify({version,errors,results},null,2));
  if(!job.fail&&(result.outcome!=='won'||result.traceMismatch))throw new Error('Capture replay diverged: '+name);
  if(job.id===46&&!job.fail)await page.screenshot({path:out+'/captured-stage46.png'});
 }
}finally{await browser.close()}
