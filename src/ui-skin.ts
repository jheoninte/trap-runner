import type Phaser from 'phaser';

/** Authored machined panels: opaque backing, cut corners and a quiet inset bevel. */
export function drawTechPanel(g: Phaser.GameObjects.Graphics, x:number, y:number, w:number, h:number,
  accent=0x62e6ff, state:'rest'|'hover'|'pressed'='rest', primary=false):void {
  const cut=Math.min(12,h*.16),pressed=state==='pressed';
  const shape=(sx:number,sy:number,sw:number,sh:number,n:number,color:number)=>{
    g.fillStyle(color,1).fillPoints([
      {x:sx+n,y:sy},{x:sx+sw-n,y:sy},{x:sx+sw,y:sy+n},{x:sx+sw,y:sy+sh-n},
      {x:sx+sw-n,y:sy+sh},{x:sx+n,y:sy+sh},{x:sx,y:sy+sh-n},{x:sx,y:sy+n},
    ],true);
  };
  shape(x,y+4,w,h,cut,0x050b19);
  shape(x,y,w,h,cut,state==='rest'?0x34556c:accent);
  shape(x+2,y+2,w-4,h-4,Math.max(2,cut-2),primary?(pressed?0x45b89b:state==='hover'?0x9bffcf:0x6ae9b4):pressed?0x143e50:state==='hover'?0x213d55:0x14263d);
  g.fillStyle(primary?0xc8ffe3:0x385068,pressed?.2:.48).fillRect(x+cut+2,y+3,w-cut*2-4,3);
  g.fillStyle(primary?0x0c6e5b:0x060e20,.45).fillRect(x+cut,y+h-7,w-cut*2,4);
  g.lineStyle(1,primary?0x0e6b58:0x4d7487,.4).strokeRect(x+9,y+10,w-18,h-20);
  // Open corner contacts keep the center clear for localized labels and icons.
  g.lineStyle(2,primary?0x157c60:accent,primary?.75:.9);
  g.beginPath().moveTo(x+4,y+cut+12).lineTo(x+4,y+cut).lineTo(x+cut,y+4).lineTo(x+cut+19,y+4).strokePath();
  g.beginPath().moveTo(x+w-cut-19,y+h-4).lineTo(x+w-cut,y+h-4).lineTo(x+w-4,y+h-cut).lineTo(x+w-4,y+h-cut-12).strokePath();
}
