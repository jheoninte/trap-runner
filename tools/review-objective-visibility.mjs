/** Renderer-derived objective bounds against the actual HUD, sampled along current witnesses. */
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const{chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:5174/',tag=process.argv[3]||'current';
if(!/^[a-z0-9-]+$/i.test(tag))throw Error('Use a simple run tag');
const out=`artifacts/objective-visibility/${tag}`;await mkdir(out,{recursive:true});
const{replays}=JSON.parse(await readFile('artifacts/campaign/replays.json','utf8'));
const ids=process.env.CAPTURE_IDS?.split(',').map(Number),frames=[],issues=[],errors=[];let minScale=1;
const browser=await chromium.launch({headless:true,channel:'msedge'});
try{
 const page=await browser.newPage({viewport:{width:667,height:375},locale:'ko-KR'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,bestDeaths:{},bestTime:{},muted:true,lang:'ko',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=41');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 for(const replay of replays.filter(r=>r.id>40&&(!ids||ids.includes(r.id)))){
  await page.evaluate(id=>{const s=window.__game.scene.getScene('Game');window.__last=s.world;s.scene.resume();s.scene.restart({index:id-1});},replay.id);
  await page.waitForFunction(id=>{const s=window.__game.scene.getScene('Game');return s.idx===id-1&&s.world!==window.__last&&s.state==='ready'&&!s.entering;},replay.id);
  const result=await page.evaluate(async replay=>{
   const{replayInput}=await import('/src/stages/replay-input.ts'),s=window.__game.scene.getScene('Game');
   s.scene.pause();s.state='play';s.offersDismissed=true;s.hintText.setAlpha(0);s.controlGuide?.setVisible(false);s.cameras.main.resetFX();
   // Key glyph rectangles are derived from Graphics' current path commands, including stroke.
   const graphicBounds=g=>{
    const b=g.commandBuffer,points=[];let width=0;
    for(let i=0;i<b.length;i++){
     const op=b[i];if(op===6){width=Math.max(width,b[i+1]);i+=3;}else if(op===7)i+=2;
     else if(op===0){const[x,y,r]=b.slice(i+1,i+4);points.push([x-r,y-r],[x+r,y+r]);i+=7;}
     else if(op===4||op===5){points.push([b[i+1],b[i+2]]);i+=2;}
     else if(op===3){const[x,y,w,h]=b.slice(i+1,i+5);points.push([x,y],[x+w,y+h]);i+=4;}
     else if(op===10||op===11){points.push([b[i+1],b[i+2]],[b[i+3],b[i+4]],[b[i+5],b[i+6]]);i+=6;}
     else if(![1,2,8,9,14,15].includes(op))throw Error('Unsupported objective Graphics command '+op);
    }
    if(!points.length)return null;const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    return{x:Math.min(...xs)-width/2,y:Math.min(...ys)-width/2,width:Math.max(...xs)-Math.min(...xs)+width,height:Math.max(...ys)-Math.min(...ys)+width};
   };
   const rect=(o,camera,graphics=false)=>{
    const local=graphics?graphicBounds(o):{x:-o.displayOriginX,y:-o.displayOriginY,width:o.width,height:o.height};if(!local)return null;
    const m=o.getWorldTransformMatrix(),corners=[[local.x,local.y],[local.x+local.width,local.y],[local.x,local.y+local.height],[local.x+local.width,local.y+local.height]].map(([x,y])=>{
     const w=m.transformPoint(x,y);return camera.matrix.transformPoint(w.x-camera.scrollX*o.scrollFactorX,w.y-camera.scrollY*o.scrollFactorY);
    });
    const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);return[Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)];
   };
   const intersects=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
   const frameList=[],problems=[],seen=new Set();let held=false,tick=0;
   for(const a of replay.actions){for(let f=0;f<5;f++){
    const inp=replayInput(a,f,held);held=inp.jumpHeld;s.readInput=()=>({inp,any:true});s.acc=0;s.update(0,1000/60+.000001);tick++;
    s.cameras.main.preRender();
    if(tick%5===0||s.world.won){
     const cam=s.cameras.main,ui=s.cameras.getCamera('hud-camera');ui.preRender();
     const panels=['hud-menu','hud-sound','hud-pause'].map(name=>{const o=s.children.getByName(name),b=o.getBounds();return{id:name,kind:'panel',rect:[b.x,b.y,b.width,b.height],opaque:true,z:100+o.depth};});
     for(const o of s.children.list.filter(o=>o.type==='Graphics'&&o.depth===29&&o.visible&&o.alpha>.1)){const b=graphicBounds(o);if(b)panels.push({id:'hud-title-plate',kind:'panel',rect:rect(o,ui,true),opaque:true,z:100+o.depth});}
     const readable=[];
     for(let k=0;k<s.keyArt.length;k++){const o=s.keyArt[k];if(o.visible&&o.alpha>.1&&Math.hypot(o.x-(s.world.x+13),o.y-(s.world.y+17))<200)readable.push({id:`key-${k}`,kind:'indicator',rect:rect(o,cam,true),z:o.depth,cell:[s.lv.keys[k].col,s.lv.keys[k].row]});}
     if(s.exitLock?.visible&&Math.hypot(s.exitImg.x-(s.world.x+13),s.exitImg.y-(s.world.y+17))<200){
      readable.push({id:'exit-count',kind:'text',rect:rect(s.exitLock,cam),z:s.exitLock.depth,group:'exit',glyphH:s.exitLock.height*cam.zoom});
      readable.push({id:'exit',kind:'indicator',rect:rect(s.exitImg,cam),z:s.exitImg.depth,group:'exit'});
     }
     if(readable.length){
      frameList.push({id:`${replay.id}-t${tick}`,elements:[...panels,...readable]});
      for(const o of readable){const r=o.rect,hit=panels.find(p=>intersects(r,p.rect)),off=r[0]<0||r[1]<0||r[0]+r[2]>1280||r[1]+r[3]>720;
       if((hit||off)&&!seen.has(o.id)){seen.add(o.id);problems.push({id:replay.id,tick,element:o.id,cell:o.cell,rect:r,problem:hit?'hud-overlap':'world-edge',panel:hit?.id});}
      }
     }
    }
    if(s.world.dead||s.world.won)break;
   }if(s.world.dead||s.world.won)break;}
   delete s.readInput;return{frames:frameList,issues:problems,won:s.world.won&&!s.world.dead,scale:s.game.canvas.getBoundingClientRect().width/1280};
  },replay);
  assert(result.won,`witness ${replay.id}`);minScale=Math.min(minScale,result.scale);frames.push(...result.frames);issues.push(...result.issues);if(result.issues.length)console.log(replay.id,JSON.stringify(result.issues));
 }
 assert.deepEqual(errors,[]);console.log(`Collected ${frames.length} frames across ${replays.filter(r=>r.id>40&&(!ids||ids.includes(r.id))).length} stages; ${issues.length} objective visibility candidates.`);
}finally{
 await writeFile(`${out}/manifest.json`,JSON.stringify({viewport:{w:1280,h:852},minScale,frames}));
 const labels=frames.map(f=>({...f,elements:f.elements.filter(e=>e.kind==='panel'||e.id==='exit-count'||e.id.startsWith('key-'))})).filter(f=>f.elements.some(e=>e.kind!=='panel'));
 await writeFile(`${out}/labels-manifest.json`,JSON.stringify({viewport:{w:1280,h:852},minScale,frames:labels}));
 await writeFile(`${out}/issues.json`,JSON.stringify({errors,issues},null,2));await browser.close();
}
