// Extends the game's existing vector icon language; exports opaque Game Center badges.
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const catalogue=JSON.parse(await readFile('src/gameCenter/catalogue.json','utf8'));
const out='submission/game-center';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{channel:'msedge'})});
try {
 const page=await browser.newPage({viewport:{width:1024,height:1024},deviceScaleFactor:1});
 for(const [i,a] of catalogue.entries()){
  const color=i<4?'#ffdb7b':i<9?'#69f4d5':'#d6a0ff';
  const label=i===0?'1':i===1?'20':i===2?'50':i===3?'100':i===9?'10':i===10?'25':i===11?'100':'';
  const symbols={spring_clear:'<path d="m380 500 66-60 66 60 66-60 66 60m-198-130 66-60 66 60M512 310v-90m-50 50 50-50 50 50"/>',key_clear:'<circle cx="435" cy="405" r="95"/><path d="m500 480 170 170m-80-80 55-55m-5 105 55-55"/>',laser_clear:'<path d="M320 290h384M320 690h384M400 335v310M512 335v310M624 335v310"/>',gravity_clear:'<path d="M360 285v300m-70-70 70 70 70-70m230 185V400m-70 70 70-70 70 70"/>',portal_clear:'<ellipse cx="512" cy="490" rx="150" ry="220"/><ellipse cx="512" cy="490" rx="80" ry="150"/><path d="M290 490h180m-60-60 60 60-60 60"/>'};
  const content=label?`<text x="512" y="565" fill="${color}" font-family="Arial,sans-serif" font-size="${label.length===3?220:270}" font-weight="900" text-anchor="middle">${label}</text>${i>=9?'<path d="m420 660 70 70 140-140"/>':''}`:symbols[a.key];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><radialGradient id="b"><stop stop-color="#203e62"/><stop offset="1" stop-color="#0b102d"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#b)"/><path d="M130 260 512 90l382 170v490L512 934 130 750Z" fill="#111c3b" stroke="${color}" stroke-width="18"/><path d="M170 286 512 138l342 148v437L512 886 170 723Z" fill="none" stroke="${color}" stroke-opacity=".22" stroke-width="5"/><g fill="none" stroke="${color}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round">${content}</g><path d="m255 250 10 25 25 10-25 10-10 25-10-25-25-10 25-10m524 420 10 25 25 10-25 10-10 25-10-25-25-10 25-10" fill="${color}"/></svg>`;
  await writeFile(`${out}/${a.key}.svg`,svg);await page.setContent(`<style>html,body{margin:0;width:1024px;height:1024px;overflow:hidden}</style>${svg}`);
  await page.screenshot({path:`${out}/${a.key}.png`});
 }
 console.log('Exported 12 opaque 1024×1024 Game Center badges.');
} finally {await browser.close();}
