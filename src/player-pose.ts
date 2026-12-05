import {PH,PW,type World} from './sim';
export interface PlayerPose {x:number;y:number;scaleX:number;scaleY:number;angle:number}
/** Pin the rendered contact midpoint, including lean, without moving the collider. */
export function writePlayerPose(out:PlayerPose,w:Pick<World,'x'|'y'|'vx'|'gdir'|'onGround'>,sx:number,sy:number):PlayerPose{
  const x=w.x+PW/2,y=w.y+PH/2;
  out.scaleX=Math.max(.65,Math.min(1.5,sx));const scaleY=Math.max(.6,Math.min(1.6,sy));out.scaleY=scaleY*w.gdir;
  out.angle=Math.max(-1,Math.min(1,w.vx/300))*(w.onGround?3:5)*w.gdir;
  const angle=out.angle*Math.PI/180,offset=PH/2*out.scaleY;
  out.x=w.onGround?x+Math.sin(angle)*offset:x;
  out.y=w.onGround?y+PH/2*w.gdir-Math.cos(angle)*offset:y;
  return out;
}
