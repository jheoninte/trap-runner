import { W, H } from './sim';
import { sceneryRandom, type Atmosphere } from './atmospheres';
import { drawCavernBackdrop } from './cavernArt';

type Ctx = CanvasRenderingContext2D;
const polygon = (c: Ctx, points: number[][], fill: string) => {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill();
};
function glow(c: Ctx, x: number, y: number, radius: number, color: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, width = 1): void {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

/** Original code-drawn scenery, extending the game's existing cut-stone/metal art. */
export function drawPlaceBackdrop(c: Ctx, profile: Atmosphere, mineral?: CanvasImageSource): void {
  const { theme, depth, seed, quiet, cycle } = profile;
  if (theme.id === 'crystal') {
    drawCavernBackdrop(c, theme, mineral, seed);
    return;
  }
  const random = sceneryRandom(seed), between = (a: number, b: number) => a + random() * (b - a);
  const w = W / 2, h = H / 2;
  c.save(); c.scale(2, 2);
  const gradient = c.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, theme.top); gradient.addColorStop(0.6, theme.mid); gradient.addColorStop(1, theme.bottom);
  c.fillStyle = gradient; c.fillRect(0, 0, w, h);
  const anchor = cycle % 2 ? 135 : 505;

  if (theme.id === 'foundry') {
    glow(c, anchor, 250, 250, '#d58e4240');
    // An enormous recessed flywheel gives this place a circular silhouette.
    const radius = 83 + depth * 13;
    c.fillStyle = '#21191b'; c.beginPath(); c.arc(anchor, 129, radius, 0, Math.PI * 2); c.fill();
    ellipse(c, anchor, 129, radius, radius, '#72513b', 12);
    ellipse(c, anchor, 129, radius - 12, radius - 12, '#9b714936', 2);
    ellipse(c, anchor, 129, radius * 0.66, radius * 0.66, '#5b4536', 5);
    ellipse(c, anchor, 129, 24, 24, '#74583d', 9);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      c.save(); c.translate(anchor, 129); c.rotate(a);
      polygon(c, [[27,-4],[radius-16,-8],[radius-16,8],[27,4]], '#49382d');
      c.fillStyle = '#ac81524d'; c.fillRect(radius - 5, -3, 4, 6); c.restore();
    }
    for (const x of [25, 72, 594]) {
      const pipe = c.createLinearGradient(x, 0, x + 22, 0);
      pipe.addColorStop(0, '#231b1e'); pipe.addColorStop(0.4, '#70523b'); pipe.addColorStop(1, '#312329');
      c.fillStyle = pipe; c.fillRect(x, 0, 22, h);
      for (const y of [56, 190, 302]) { c.fillStyle = '#392b29'; c.fillRect(x - 4, y, 30, 9); c.fillStyle = '#90683f55'; c.fillRect(x - 3, y, 28, 2); }
    }
    for (let i = 0; i < 5; i++) {
      const x = 65 + i * 117;
      c.fillStyle = '#281d22'; c.beginPath(); c.moveTo(x,360); c.lineTo(x,306);
      c.bezierCurveTo(x,276,x+40,276,x+40,306); c.lineTo(x+40,360); c.fill();
      c.strokeStyle='#7f60423d';c.lineWidth=2;c.beginPath();c.moveTo(x+5,346);c.lineTo(x+5,307);c.bezierCurveTo(x+5,284,x+34,284,x+35,307);c.stroke();
      c.fillStyle = '#77533944'; c.fillRect(x + 11, 305, 3, 37);
      for(const y of [315,342]) { c.fillStyle='#18171d';c.fillRect(x+1,y,38,4);c.fillStyle='#99704736';for(const dx of [6,31])c.fillRect(x+dx,y+1,2,2); }
    }
    // Static, broad steam haze rather than particle emitters or flashing sparks.
    if (!quiet) for (const [x,y] of [[75,266],[565,300]]) glow(c, x, y, 93, '#c5a78314');
    for (let i = 0; i < 3; i++) {
      const y = 33 + i * 103;
      c.strokeStyle = '#73513944'; c.lineWidth = 5; c.beginPath(); c.moveTo(5,y); c.lineTo(90,y+50); c.lineTo(90,y+100); c.stroke();
    }
    // Engraved metal panels recede behind the machinery; no lit contact edges.
    c.strokeStyle='#a07c4c16';c.lineWidth=1;
    for(const x of [102,234,366])for(const y of [58,171]) {
      c.strokeRect(x,y,102,91);c.strokeRect(x+4,y+4,94,83);
      for(const dx of [7,94])for(const dy of [8,82]){c.fillStyle='#a07c4c22';c.fillRect(x+dx,y+dy,2,2);}
    }
  } else if (theme.id === 'reservoir') {
    glow(c, 310, 70, 270, '#81bacb24');
    // Huge cistern arches and pillars, seen through blue-green atmospheric water.
    for (const [x, width] of [[-18,90],[117,48],[449,48],[580,87]]) {
      const stone=c.createLinearGradient(x,0,x+width,0);
      stone.addColorStop(0,'#142f37');stone.addColorStop(.3,'#26444c');stone.addColorStop(1,'#102a34');
      c.fillStyle = stone; c.fillRect(x, 45, width, 315);
      c.fillStyle = '#41626a4d'; c.fillRect(x + 4, 45, 6, 238);
      c.strokeStyle = '#42616b70'; c.lineWidth = 8;
      c.beginPath(); c.moveTo(x + width, 175); c.lineTo(x + width, 100); c.bezierCurveTo(x + width, 25, x + width + 88, 25, x + width + 94, 100); c.stroke();
      for (let y = 72; y < 270; y += 47) {
        c.fillStyle = '#73949a1c'; c.fillRect(x + 8, y, width - 16, 1);
        c.fillStyle='#071e282e';c.fillRect(x+width*.6,y,1,46);
      }
    }
    const waterY = 262 - depth * 14;
    const water = c.createLinearGradient(0, waterY, 0, h);
    water.addColorStop(0, '#32626c66'); water.addColorStop(1, '#102f39e0');
    c.fillStyle = water; c.fillRect(0, waterY, w, h - waterY);
    for (let i = 0; i < (quiet ? 18 : 48); i++) {
      const x = between(0,w), y = between(waterY,h);
      c.fillStyle = i % 3 ? '#83b4bd18' : '#8fc1c82e'; c.fillRect(x,y,between(7,55),1);
    }
    for (const x of [20,140,476,604]) polygon(c, [[x,waterY],[x+20,waterY],[x+32,h],[x-9,h]], '#142f374d');
    c.strokeStyle = '#839da343'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(33,0); c.lineTo(35,waterY-18); c.moveTo(602,0); c.lineTo(592,waterY-40); c.stroke();
  } else if (theme.id === 'gravity') {
    glow(c, anchor, 110, 215, '#b69fce2d');
    // Broken tilted orbits, much larger than a gameplay portal.
    c.save(); c.translate(anchor, 135); c.rotate(-0.42);
    for (const radius of [[104],[82,118],[73,104,131],[68,91,119,143]][depth]) {
      c.beginPath(); c.ellipse(0,0,radius,radius*.67,0,0.2,Math.PI*1.68);
      c.strokeStyle = radius === 104 ? '#7a66827d' : '#86749455'; c.lineWidth = radius === 104 ? 12 : 3; c.stroke();
    }
    c.fillStyle = '#1c172b'; c.fillRect(-20,-36,40,72); c.fillStyle = '#8c789445'; c.fillRect(-15,-31,3,60);
    c.restore();
    for (const [x,y,angle,size] of [[40,86,.26,68],[76,286,-.18,48],[574,303,.4,78],[570,30,-.3,46]]) {
      c.save(); c.translate(x,y); c.rotate(angle);
      polygon(c,[[-size*.5,-size], [size*.35,-size*.87],[size*.5,size*.3],[-size*.24,size*.6],[-size*.5,size*.2]],'#211b32');
      c.strokeStyle = '#92809f55'; c.lineWidth = 2; c.beginPath(); c.moveTo(-size*.5,-size); c.lineTo(size*.35,-size*.87); c.lineTo(size*.5,size*.3); c.stroke();
      c.restore();
    }
    // Faint distant survey marks do not resemble live zone chevrons.
    for (let i=0;i<7;i++) { const x=between(80,560),y=between(20,340); ellipse(c,x,y,2,2,'#b4a0bf24'); }
  } else if (theme.id === 'garden') {
    glow(c, 425, 22, 260, '#d1cba732');
    // A wide greenhouse roof. Ribbed curves replace the cavern's jagged ceiling.
    c.fillStyle = '#8293850b'; c.beginPath(); c.ellipse(320,210,342,246,0,Math.PI,0); c.fill();
    for (const radius of [190,244,303,350]) {
      c.beginPath(); c.ellipse(320,244,radius,248,0,Math.PI,0); c.strokeStyle='#88947c45'; c.lineWidth=4; c.stroke();
    }
    for (const x of [47,155,480,590]) {
      c.strokeStyle='#a9aa7c26'; c.lineWidth=2; c.beginPath(); c.moveTo(320,0); c.lineTo(x,300); c.stroke();
    }
    c.strokeStyle='#28382c';c.lineWidth=17;
    for(const side of [0,1]) {
      c.save(); if(side){c.translate(w,0);c.scale(-1,1);}
      c.beginPath();c.moveTo(0,360);c.bezierCurveTo(67,294,27,180,74,54);c.stroke();
      c.lineWidth=5;
      for(const [x,y] of [[48,118],[31,215],[49,290]]) {
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+21,y-30,x+53,y-42);c.stroke();
        for(let i=0;i<3;i++) {
          const xx=x+16+i*10,yy=y-15-i*8;
          polygon(c,[[xx,yy],[xx+5,yy-19],[xx+19,yy-19],[xx+12,yy-5]],'#4c5e424f');
        }
      }
      // Broad serrated leaf fans frame the glasshouse instead of filling the route.
      for(const [x,y,scale] of [[22,142,.9],[16,273,1.15],[59,42,.7]]) {
        c.save();c.translate(x,y);c.scale(scale,scale);
        for(const angle of [-.75,-.18,.4,.85]) {
          c.save();c.rotate(angle);
          polygon(c,[[0,0],[9,-12],[6,-26],[17,-23],[18,-42],[27,-54],[35,-42],[40,-19],[30,-3],[14,7]],'#61734a55');
          c.strokeStyle='#a4ae7130';c.lineWidth=1;c.beginPath();c.moveTo(2,1);c.lineTo(27,-47);c.stroke();c.restore();
        }
        c.restore();
      }
      c.restore();
    }
    for(let i=0;i<8;i++) {
      const x=i*90-5, y=331+between(-14,18);
      c.fillStyle='#1c3028';c.fillRect(x,y,47,45);c.fillStyle='#6d76522c';c.fillRect(x+4,y+4,37,2);
      c.strokeStyle='#5665465e';c.lineWidth=2;c.beginPath();c.moveTo(x+20,y);c.quadraticCurveTo(x+1,y-30,x+14,y-55);c.stroke();
    }
  } else {
    // Preview observatory: open sky through a vast recessed circular window.
    glow(c, anchor, 130, 200, '#adbfd52c');
    const sky=c.createRadialGradient(anchor,120,10,anchor,120,185);
    sky.addColorStop(0,'#23384e');sky.addColorStop(1,'#0e1b2b');
    c.fillStyle=sky;c.beginPath();c.arc(anchor,134,158,0,Math.PI*2);c.fill();
    for(let i=0;i<(quiet?14:35);i++) {
      const a=random()*Math.PI*2,r=Math.sqrt(random())*148;
      c.fillStyle=i%5?'#9fb2c735':'#c7cdd759';c.fillRect(anchor+Math.cos(a)*r,134+Math.sin(a)*r,1,i%5?1:2);
    }
    for(const radius of [158,170,183])ellipse(c,anchor,134,radius,radius,'#6a798956',radius===170?9:2);
    for(let i=0;i<8;i++) {
      c.save();c.translate(anchor,134);c.rotate(i*Math.PI/4);c.fillStyle='#192939';c.fillRect(151,-5,36,10);c.restore();
    }
    polygon(c,[[0,0],[94,0],[62,360],[0,360]],'#141e2d');
    polygon(c,[[640,0],[611,0],[586,360],[640,360]],'#141e2d');
  }

  // Common stone/metal grain unifies the places without consuming a global RNG.
  for (let i = 0; i < (quiet ? 300 : 1000); i++) {
    c.fillStyle = i % 3 ? theme.light + '08' : '#05091018';
    c.fillRect(random() * w, random() * h, 1, 1);
  }
  // Dark peripheral framing, with no bright edge that can be mistaken for a ledge.
  const frame = c.createRadialGradient(w/2,h/2,110,w/2,h/2,360);
  frame.addColorStop(0,'#04081300'); frame.addColorStop(1,'#04081385');
  c.fillStyle=frame;c.fillRect(0,0,w,h);
  c.restore();
}
