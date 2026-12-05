/** Places the door's key/count group in screen space. Never moves the door or game state. */
export interface ScreenRect {x:number;y:number;width:number;height:number}
export type GoalLabelMode='above'|'left'|'right'|'below';
export interface GoalLabelRequest {
 preferred:{x:number;y:number};door:ScreenRect;
 left:number;right:number;halfHeight:number;
 viewport:ScreenRect;blocked:readonly ScreenRect[];previous?:GoalLabelMode;padding?:number;
}
const overlaps=(a:ScreenRect,b:ScreenRect,pad=0)=>a.x<b.x+b.width+pad&&a.x+a.width>b.x-pad&&a.y<b.y+b.height+pad&&a.y+a.height>b.y-pad;
export function placeGoalLabel(r:GoalLabelRequest):{x:number;y:number;mode:GoalLabelMode}{
 const pad=r.padding??8,v=r.viewport,d=r.door,half=r.halfHeight;
 const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
 const keep=(x:number,y:number)=>({x:clamp(x,v.x+r.left+pad,v.x+v.width-r.right-pad),y:clamp(y,v.y+half+pad,v.y+v.height-half-pad)});
 const box=(p:{x:number;y:number}):ScreenRect=>({x:p.x-r.left,y:p.y-half,width:r.left+r.right,height:2*half});
 const valid=(p:{x:number;y:number},margin=pad)=>{
  const b=box(p);return b.x>=v.x+pad&&b.y>=v.y+pad&&b.x+b.width<=v.x+v.width-pad&&b.y+b.height<=v.y+v.height-pad&&!r.blocked.some(h=>overlaps(b,h,margin));
 };
 const candidates:{x:number;y:number;mode:GoalLabelMode}[]=[
  {...r.preferred,mode:'above'},
  {...keep(d.x-pad-r.right,d.y+d.height/2),mode:'left'},
  {...keep(d.x+d.width+pad+r.left,d.y+d.height/2),mode:'right'},
  {...keep(d.x+d.width/2,d.y+d.height+pad+half),mode:'below'},
 ];
 // Restore the familiar position only after it clears the HUD by an extra margin.
 if(valid(candidates[0],r.previous&&r.previous!=='above'?pad*2:pad))return candidates[0];
 const same=candidates.find(c=>c.mode===r.previous);if(same&&valid(same))return same;
 const available=candidates.slice(1).filter(c=>valid(c));
 if(available.length)return available.sort((a,b)=>Math.hypot(a.x-r.preferred.x,a.y-r.preferred.y)-Math.hypot(b.x-r.preferred.x,b.y-r.preferred.y))[0];
 // Narrow or moving scenes can put all four anchors under a panel. Also try the
 // same anchors immediately below the obstructing panel, without covering the door.
 const lower=candidates.slice(1).flatMap(c=>r.blocked.map(h=>({...keep(c.x,h.y+h.height+pad+half),mode:c.mode}))).filter(c=>valid(c)&&!overlaps(box(c),d));
 if(lower.length)return lower.sort((a,b)=>Math.hypot(a.x-r.preferred.x,a.y-r.preferred.y)-Math.hypot(b.x-r.preferred.x,b.y-r.preferred.y))[0];
 return{...keep(r.preferred.x,r.preferred.y),mode:'above'};
}
