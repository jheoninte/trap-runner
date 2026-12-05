import Phaser from 'phaser';
import { W, H, TILE } from './sim';

type Ctx = CanvasRenderingContext2D;
type Palette = { top: string; mid: string; bottom: string };
const poly = (c: Ctx, points: number[][], fill: string) => {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.fillStyle = fill; c.fill();
};
function halo(c: Ctx, x: number, y: number, r: number, color: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(x-r, y-r, r*2, r*2);
}
function crystal(c: Ctx, x: number, y: number, size: number, tilt = 0): void {
  c.save(); c.translate(x, y); c.rotate(tilt);
  poly(c, [[0,0],[-size*.23,-size*.66],[-size*.05,-size],[size*.23,-size*.76],[size*.17,-size*.1]], '#2cddff');
  poly(c, [[0,0],[-size*.23,-size*.66],[-size*.05,-size],[-size*.02,-size*.55]], '#0878c6');
  poly(c, [[0,0],[-size*.02,-size*.55],[size*.23,-size*.76],[size*.17,-size*.1]], '#53efff');
  poly(c, [[-size*.23,-size*.66],[-size*.05,-size],[size*.23,-size*.76],[-size*.02,-size*.55]], '#a5fcff');
  c.strokeStyle = '#b5ffff'; c.lineWidth = 1; c.stroke();
  c.fillStyle = '#e6ffff'; c.fillRect(-1, -size*.58, 2, 3); c.restore();
}

/** Reference-led cavern, baked at half resolution: distant ruins never imply collision. */
export function drawCavernBackdrop(c: Ctx, p: Palette, mineral?: CanvasImageSource, seed = 1): void {
  // Local art RNG never consumes simulation randomness. One baked texture per visit.
  let state = seed >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const between = (min: number, max: number) => min + random() * (max - min);
  c.save(); c.scale(2,2);
  const w=W/2, h=H/2;
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,p.top); g.addColorStop(.55,p.mid); g.addColorStop(1,p.bottom);
  c.fillStyle=g; c.fillRect(0,0,w,h);
  halo(c,w*between(.3,.7),h*.96,270,'#2e51c366');
  // Recessed rectangular reliefs and broken circuitry, hidden in the blue stone.
  for(let i=0;i<9;i++) {
    const x=between(-40,620), y=between(-40,260);
    c.strokeStyle='#3449a4'; c.lineWidth=1; c.globalAlpha=.14;
    c.strokeRect(x,y,64+i%3*17,91); c.strokeRect(x+4,y+4,56+i%3*17,83);
    for(let j=0;j<8;j++){c.fillStyle='#6574df';c.fillRect(x+j*10,y+99,3,3);}
  }
  c.globalAlpha=1;
  // Atmospheric rock shelves: silhouettes get darker and larger toward the camera.
  for(let layer=0;layer<3;layer++) {
    const base=205+layer*37;
    for(let i=0;i<7;i++) {
      const x=i*113-55+layer*31+between(-25,25), y=base+between(0,71), width=between(35,95);
      poly(c,[[x,y+4],[x+4,y],[x+width-8,y],[x+width-8,y+3],[x+width,y+3],[x+width-4,y+9],[x+width*.7,y+11],[x+width*.65,y+27],[x+width*.6,y+27],[x+width*.6,y+56+(i%3)*9],[x+width*.47,y+33],[x+width*.29,y+69],[x+width*.25,y+43],[x+width*.17,y+43],[x+width*.17,y+13],[x,y+9]],['#1a2d70','#152355','#101a43'][layer]);
      c.fillStyle=['#243c86','#22306b','#253069'][layer]; c.fillRect(x+3,y-2,width-8,2);
    }
  }
  // Recessed arches, broken columns and mineral spires are deliberately dim and
  // lack the cyan walkable edge used by collision art.
  c.save(); c.globalAlpha = .3;
  for (let i = 0; i < 5; i++) {
    const x = between(25, 590), y = between(180, 280), height = between(35, 90);
    if (random() < .5) {
      c.strokeStyle = '#34487b'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(x, y + height); c.lineTo(x, y + 16);
      c.quadraticCurveTo(x + 19, y - 17, x + 38, y + 16); c.lineTo(x + 38, y + height * .7); c.stroke();
      c.fillStyle = '#101a3c'; c.fillRect(x - 8, y + height - 7, 20, 7);
    } else {
      const width = between(12, 26);
      poly(c, [[x-8,y+height],[x,y+height-9],[x+3,y],[x+width,y+8],[x+width-3,y+height],[x+width+7,y+height+5]], '#3a477b');
      c.fillStyle = '#172143'; c.fillRect(x+7,y+15,3,height-18);
    }
  }
  c.restore();
  // Irregular ceiling and side framing leave the playable center spacious.
  for(let side=0;side<2;side++) {
    c.save(); if(side){c.translate(w,0);c.scale(-1,1);}
    poly(c,[[0,0],[144,0],[119,13],[113,35],[101,51],[93,21],[75,29],[65,60],[57,47],[52,22],[25,35],[20,93],[7,106],[0,91]],'#0a1032');
    poly(c,[[0,0],[144,0],[116,8],[103,23],[96,12],[73,16],[61,37],[52,16],[24,26],[16,68],[0,82]],'#172357');
    c.strokeStyle='#3e3a86'; c.lineWidth=2;
    for(let row=0;row<3;row++) for(let col=0;col<4-row;col++) c.strokeRect(col*26-(row%2)*10,row*15-7,25,14);
    poly(c,[[0,h],[0,h-56],[13,h-68],[26,h-49],[43,h-43],[54,h-20],[91,h-7],[107,h]],'#080e29');
    poly(c,[[0,h-52],[13,h-68],[26,h-49],[43,h-43],[54,h-20],[47,h-28],[26,h-39],[12,h-58]],'#33306b');
    c.restore();
  }
  // Mineral clusters hang from the roof and anchor the lower framing rocks.
  if (mineral) {
    for (const [x,y,size,angle] of [[between(100,200),10,between(30,55),3.12],[between(440,550),16,between(28,46),3.4],[19,340,between(26,44),-.3],[621,350,between(26,44),.2]]) {
      halo(c,x,y,55,'#0088ff33'); c.save();c.translate(x,y);c.rotate(angle);
      c.globalAlpha=.82;c.drawImage(mineral,-size/2,-size,size,size*.94);c.restore();
    }
  } else {
    for(const [x,y,s,t] of [[33,58,30,3.1],[586,43,24,3.3],[20,336,30,-.2],[615,345,24,.2]]) {
      halo(c,x,y,44,'#0876c544'); crystal(c,x,y,s,t);
    }
  }
  // Sparse peripheral conduits; magenta terminals are square, unlike pointed hazards.
  for(const [x,y,dir] of [[between(45,85),between(30,60),1],[between(555,595),between(35,70),-1],[25,between(170,220),1],[607,between(195,240),-1]]) {
    c.strokeStyle='#72449b';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+29);c.lineTo(x+dir*13,y+42);c.lineTo(x+dir*13,y+68);c.stroke();
    halo(c,x+dir*13,y+68,13,'#ec58ff35');c.fillStyle='#c277dc';c.fillRect(x+dir*13-2,y+66,4,4);
  }
  // Narrow reflective blue seams sit below the action, never a second traversable floor.
  for(let i=0;i<34;i++) {
    const x=(i*97)%w, y=h-2-(i*7)%19;
    c.fillStyle=i%5 ? '#3b85ce18':'#67eaff45';c.fillRect(x,y,8+(i*13)%32,1);
  }
  // Deterministic mineral grain, baked once rather than animated noise.
  for(let i=0;i<1900;i++) {
    c.fillStyle=i%3?'#5361ae05':'#060e2c0c';c.fillRect((i*137.37)%w,(i*53.71)%h,1,1);
  }
  c.restore();
}

export function makeCavernTextures(scene: Phaser.Scene): void {
  const tex=(key:string,w:number,h:number,draw:(c:Ctx)=>void)=>{
    if(scene.textures.exists(key))scene.textures.remove(key);
    const t=scene.textures.createCanvas(key,w,h);if(!t)return;
    draw(t.getContext());t.refresh();t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };
  tex('crystal',80,88,c=>{
    if (scene.textures.exists('concept-crystal')) {
      halo(c,40,57,40,'#00bfff40');
      c.drawImage(scene.textures.get('concept-crystal').getSourceImage() as HTMLImageElement, 3, 9, 74, 70);
      return;
    }
    halo(c,40,55,39,'#00bfff30');
    crystal(c,35,76,43,-.48);crystal(c,45,77,65,.06);crystal(c,49,78,35,.65);
    c.fillStyle='#aaffff';for(const [x,y]of [[13,39],[65,30],[59,58]])c.fillRect(x,y,2,2);
    poly(c,[[19,80],[24,75],[62,75],[69,81]],'#247baf');c.fillStyle='#8bfaff';c.fillRect(27,77,29,2);
  });
  tex('lantern',48,96,c=>{
    if (scene.textures.exists('concept-lantern')) {
      halo(c,24,67,26,'#ff991655');
      c.fillStyle='#75534f';c.fillRect(23,0,2,42);
      for(let y=2;y<42;y+=6){c.fillStyle='#c18d50';c.fillRect(23,y,2,2);}
      c.drawImage(scene.textures.get('concept-lantern').getSourceImage() as HTMLImageElement, 8, 40, 32, 45);
      return;
    }
    halo(c,24,66,26,'#ff99164a');
    c.fillStyle='#5d4364';c.fillRect(23,0,2,46);
    for(let y=3;y<44;y+=6){c.fillStyle='#b1845c';c.fillRect(23,y,2,2);}
    poly(c,[[13,53],[18,47],[30,47],[35,53]],'#c08037');
    c.fillStyle='#382c41';c.fillRect(12,53,24,29);
    c.shadowColor='#ffae37';c.shadowBlur=10;c.fillStyle='#ffbd3f';c.fillRect(16,56,16,22);c.shadowBlur=0;
    c.fillStyle='#fff5b3';c.fillRect(19,58,10,17);
    c.fillStyle='#a26023';c.fillRect(13,53,3,28);c.fillRect(32,53,3,28);c.fillRect(23,55,2,24);c.fillRect(15,66,18,2);
    c.fillStyle='#e4aa52';c.fillRect(13,52,22,2);c.fillRect(13,80,22,3);c.fillRect(19,84,10,2);
  });
  tex('tile_core',TILE+16,TILE+16,c=>{
    c.translate(8,8);c.fillStyle='#101632';c.fillRect(0,0,40,40);
    c.fillStyle='#1d2149';c.fillRect(2,2,36,35);
    poly(c,[[2,2],[38,2],[34,6],[7,6],[7,33],[2,37]],'#39316b');
    poly(c,[[38,3],[38,37],[3,37],[8,32],[33,32]],'#10172e');
    c.fillStyle='#292452';c.fillRect(10,10,21,18);c.fillStyle='#453373';c.fillRect(3,3,17,2);
    c.fillStyle='#131a38';c.fillRect(15,15,2,3);c.fillRect(17,18,6,2);
  });
  tex('player',40,48,c=>{
    c.fillStyle='#111b35';c.fillRect(19,6,2,8);
    halo(c,20,6,8,'#ffe97955');poly(c,[[20,1],[22,4],[25,5],[22,7],[20,10],[18,7],[15,5],[18,4]],'#ffec77');
    poly(c,[[10,12],[28,12],[35,19],[36,32],[31,40],[10,40],[4,33],[4,21]],'#0a142a');
    poly(c,[[11,13],[28,13],[33,19],[34,32],[29,38],[11,38],[6,32],[6,21]],'#91a9bc');
    poly(c,[[11,14],[27,14],[31,18],[13,18],[8,23],[7,21]],'#e3f6fc');
    poly(c,[[30,19],[34,23],[34,32],[29,38],[26,34]],'#4a627e');
    c.fillStyle='#d5eaf0';c.fillRect(10,34,18,4);c.fillStyle='#425675';c.fillRect(12,37,14,3);
    poly(c,[[11,20],[29,20],[32,23],[31,31],[28,34],[10,33],[7,29],[8,23]],'#081c30');
    c.fillStyle='#387a94';c.fillRect(11,20,17,1);c.fillStyle='#5d7895';c.fillRect(2,26,3,8);c.fillRect(35,26,3,8);
    c.fillStyle='#10182d';c.fillRect(9,40,9,5);c.fillRect(23,40,9,5);c.fillStyle='#7690ad';c.fillRect(10,40,6,2);c.fillRect(24,40,6,2);
    c.fillStyle='#4ceeff';c.fillRect(18,36,4,2);
  });
  tex('eye',8,10,c=>{
    halo(c,4,5,5,'#34eaff88');c.fillStyle='#40eaff';c.fillRect(1,2,6,6);c.fillStyle='#d7ffff';c.fillRect(2,2,4,4);
  });
  tex('player-shell',40,48,c=>{
    c.drawImage(scene.textures.get('player').getSourceImage() as HTMLCanvasElement,0,12,40,36,0,12,40,36);
  });
  tex('player-antenna',20,18,c=>{
    c.fillStyle='#111b35';c.fillRect(9,10,2,8);halo(c,10,10,8,'#ffe97955');
    poly(c,[[10,5],[12,8],[15,9],[12,11],[10,14],[8,11],[5,9],[8,8]],'#ffec77');
  });
  for(const flip of [false,true])tex(flip?'spike_flip':'spike',40,40,c=>{
    if(flip){c.translate(0,40);c.scale(1,-1);}
    c.shadowColor='#fa4bff';c.shadowBlur=7;
    poly(c,[[6,40],[20,17],[34,40]],'#9b258c');c.strokeStyle='#ff7cf5';c.lineWidth=2;c.stroke();c.shadowBlur=0;
    poly(c,[[20,20],[20,37],[10,37]],'#f371eb');poly(c,[[20,23],[30,37],[23,37]],'#4e205f');
    c.strokeStyle='#ffe9ff';c.lineWidth=1;c.beginPath();c.moveTo(7,39);c.lineTo(20,18);c.lineTo(33,39);c.stroke();
    c.fillStyle='#ffb7ff';c.fillRect(5,38,30,2);
  });
}
