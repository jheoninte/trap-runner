import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'msedge'});
const base=process.argv[2]||'http://127.0.0.1:5174/';
const out='artifacts/place-polish/review';await mkdir(out,{recursive:true});
const errors=[],records=[];
try {
 const page=await browser.newPage({viewport:{width:1280,height:852}});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('crash',()=>errors.push('crash'));
 await page.addInitScript(()=>localStorage.setItem('neon-trickster.v1',JSON.stringify({unlocked:99,muted:true,lang:'en',controlsIntroduced:true})));
 await page.goto(base+'?reviewLevel=21');await page.waitForFunction(()=>window.__game?.scene.isActive('Game'));
 const visit=async index=>{
  await page.evaluate(index=>{const s=window.__game.scene.getScene('Game');window.__previousWorld=s.world;delete s.readInput;s.scene.resume();s.scene.restart({index});},index);
  await page.waitForFunction(index=>{const s=window.__game.scene.getScene('Game');return s.idx===index&&s.world!==window.__previousWorld&&s.state==='ready';},index);
  await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.offersDismissed=true;s.peekBtn.setVisible(false);s.skipBtn.setVisible(false);s.offerClose.setVisible(false);});
 };
 for(const index of [0,20,40,60,80,100,21,35,55,75,95]) {
  await visit(index);
  const record=await page.evaluate(async()=>{
   const {traceWorld}=await import('/src/stages/trace.ts');
   const s=window.__game.scene.getScene('Game'),before=traceWorld(s.world);
   const d=s.dressing,props=s.children.list.filter(child=>child.name==='place-prop');
   const keys=s.textures.getTextureKeys().filter(key=>key.startsWith('place-tile'));
   const protectedArt=[];
   for(const key of keys){
    const original=s.textures.get(key.slice(6)).getSourceImage(),tinted=s.textures.get(key).getSourceImage();
    const a=original.getContext('2d').getImageData(0,0,original.width,original.height).data;
    const b=tinted.getContext('2d').getImageData(0,0,tinted.width,tinted.height).data;
    let alpha=true,contacts=true;
    for(let i=3;i<a.length;i+=4)if(a[i]!==b[i])alpha=false;
    for(let i=0;i<original.width*16*4;i++)if(a[i]!==b[i])contacts=false;
    protectedArt.push({key,alpha,contacts,sameBounds:original.width===tinted.width&&original.height===tinted.height});
   }
   return {stage:s.idx+1,theme:d.style.theme.id,propCount:props.length,propThemes:[...new Set(props.map(p=>p.getData('theme')))],
    variants:[...new Set(props.map(p=>p.getData('variant')).filter(v=>v!==undefined))],keys:keys.length,protectedArt,
    worldUnchanged:before===traceWorld(s.world),arrival:!!s.children.getByName('place-arrival')};
  });
  assert(record.keys<=8);assert(record.propCount<=24);assert(record.worldUnchanged);assert(!record.arrival);
  for(const art of record.protectedArt)assert(art.alpha&&art.contacts&&art.sameBounds,JSON.stringify(art));
  assert(record.propThemes.every(theme=>theme===record.theme));
  records.push(record);await page.screenshot({path:`${out}/stage-${index+1}.png`});
  console.log('Place polish captured',record.stage,record.theme,record.propCount,'props');
 }
 // The same room reuses the actual Texture object and does no second bake.
 await visit(20);
 const before=await page.evaluate(async()=>{
  const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>new URL(u).pathname==='/src/scenery.ts')||'/src/scenery.ts';
  window.__sceneryModule=await import(url);window.__cachedTexture=window.__game.textures.get('bg-visit');return window.__sceneryModule.sceneryCacheStats();
 });
 await visit(20);
 const cache=await page.evaluate(()=>({...window.__sceneryModule.sceneryCacheStats(),sameTexture:window.__cachedTexture===window.__game.textures.get('bg-visit')}));
 assert(cache.sameTexture);assert.equal(cache.bakes,before.bakes);assert(cache.hits>before.hits);

 // Only a new place adds the background-first layer; it stays inside the old entry gate.
 await visit(19);
 await page.evaluate(()=>window.__game.scene.getScene('Game').transitionToStage(20));
 await page.waitForFunction(()=>{const s=window.__game.scene.getScene('Game');return s.idx===20&&s.entering&&!!s.children.getByName('place-arrival');});
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(100);await page.keyboard.up('ArrowRight');
 await page.screenshot({path:`${out}/arrival-21.png`});
 await page.waitForFunction(()=>!window.__game.scene.getScene('Game').entering);
 assert(await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');return s.world.t===0&&!s.children.getByName('place-arrival');}),'arrival moved the player or outlived the entry gate');
 const normalEntry=await page.evaluate(()=>window.__game.scene.getScene('Game').dressing.arrive());
 // This call is on stage 21, so explicitly reset the helper-owned overlay before proceeding.
 assert(normalEntry);await visit(21);
 assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').dressing.arrive()),false);

 // A finale reward is one-shot, resets on replay, and never changes the simulation.
 await visit(39);
 const finale=await page.evaluate(async()=>{
  const {traceWorld}=await import('/src/stages/trace.ts');const s=window.__game.scene.getScene('Game'),before=traceWorld(s.world);
  const invalid=s.dressing.celebrate(false),first=s.dressing.celebrate(true),duplicate=s.dressing.celebrate(true);
  return {invalid,first,duplicate,unchanged:before===traceWorld(s.world)};
 });
 assert.deepEqual(finale,{invalid:false,first:true,duplicate:false,unchanged:true});
 await page.waitForTimeout(700);await page.screenshot({path:`${out}/landmark-40.png`});
 await page.evaluate(()=>window.__game.scene.getScene('Game').dressing.reset());
 assert.equal(await page.locator('canvas').count(),1);
 assert.equal(await page.evaluate(()=>!!window.__game.scene.getScene('Game').children.getByName('place-clear-landmark')),false);
 await visit(38);assert.equal(await page.evaluate(()=>window.__game.scene.getScene('Game').dressing.celebrate(true)),false);

 // The real translated setting persists and freezes background motion immediately.
 await page.setViewportSize({width:844,height:390});await visit(80);
 await page.evaluate(async()=>{const {showSettings}=await import('/src/settings.ts');showSettings(window.__game.scene.getScene('Game'));});
 const setting=page.locator('[data-setting="scenery-motion"]');await setting.click();
 assert.equal(await setting.getAttribute('aria-pressed'),'false');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('neon-trickster.v1')).sceneryMotion),false);
 await page.screenshot({path:`${out}/phone-settings.png`});
 await page.locator('[data-action="confirm-settings"]').click();
 const still=await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('Game'),before=[s.grid.tilePositionX,s.grid.tilePositionY,...s.children.list.filter(x=>x.name==='place-prop-glow').map(x=>x.alpha)];
  await new Promise(resolve=>setTimeout(resolve,350));
  const after=[s.grid.tilePositionX,s.grid.tilePositionY,...s.children.list.filter(x=>x.name==='place-prop-glow').map(x=>x.alpha)];
  return {before,after,arrival:s.dressing.arrive()};
 });
 assert.deepEqual(still.before,still.after);assert.equal(still.arrival,false);
 await page.screenshot({path:`${out}/phone-garden.png`});
 await page.emulateMedia({reducedMotion:'reduce'});await visit(39);
 const reduced=await page.evaluate(()=>{const s=window.__game.scene.getScene('Game');s.dressing.celebrate(true);return {arrival:s.dressing.arrive(),alpha:s.children.getByName('place-clear-landmark').alpha};});
 assert.equal(reduced.arrival,false);assert.equal(reduced.alpha,0.24);
 await page.emulateMedia({reducedMotion:'no-preference'});

 // All presentation switches off: source tile keys and no props/arrival/landmark.
 const disabled=await page.evaluate(async()=>{
  const {PlaceDressing}=await import('/src/place-dressing.ts');const {PLACE_POLISH}=await import('/src/place-style.ts');
  const s=window.__game.scene.getScene('Game');const helper=new PlaceDressing(s,39,false,{...PLACE_POLISH,materials:false,props:false,arrivals:false,clearLandmarks:false});
  const result={tile:helper.tile('tile'),ceiling:helper.ceiling(100,100,3),arrival:helper.arrive(),landmark:helper.celebrate(true)};helper.destroy();return result;
 });
 assert.deepEqual(disabled,{tile:'tile',ceiling:false,arrival:false,landmark:false});
 await visit(80);await page.waitForTimeout(3000);
 for(let i=0;i<6;i++){await page.keyboard.press(i%2?'ArrowUp':'ArrowRight');await page.mouse.click(100+i*80,350);await page.waitForTimeout(1000);}
 assert.deepEqual(errors,[]);
 await writeFile(`${out}/report.json`,JSON.stringify({records,cache,before,finale,still,reduced,disabled,errors,scope:'Desktop Chromium/phone viewport; actual iPhone GPU, thermal and native input remain device checks.'},null,2));
 console.log('PASS actual tile contacts/alpha/bounds, themed props, texture-identity cache, place entry input gate, one-shot finale, persistent translated setting, reduced motion, toggles-off and load/idle/input smoke.');
} finally {await browser.close();}
