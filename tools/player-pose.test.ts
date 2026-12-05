import test from 'node:test';
import assert from 'node:assert/strict';
import {writePlayerPose,type PlayerPose} from '../src/player-pose';
import {PH,PW} from '../src/sim';
test('grounded squash and lean retain the floor/ceiling contact midpoint',()=>{
 const out:PlayerPose={x:0,y:0,scaleX:1,scaleY:1,angle:0};
 for(const gdir of [1,-1])for(const vx of [-300,0,300])for(const sy of [.1,.6,1,1.6,3]){
  const w={x:200,y:400,vx,gdir,onGround:true};assert.equal(writePlayerPose(out,w,.8,sy),out);
  const angle=out.angle*Math.PI/180,contactX=out.x-Math.sin(angle)*PH/2*out.scaleY,contactY=out.y+Math.cos(angle)*PH/2*out.scaleY;
  assert(Math.abs(contactX-(w.x+PW/2))<1e-9);assert(Math.abs(contactY-(w.y+(gdir===1?PH:0)))<1e-9);
  assert(Math.abs(out.scaleY)>=.6&&Math.abs(out.scaleY)<=1.6);assert.deepEqual(w,{x:200,y:400,vx,gdir,onGround:true});
 }
});
test('airborne expression keeps the authoritative center, clamps scale and never flips horizontal facing',()=>{
 const out:PlayerPose={x:0,y:0,scaleX:1,scaleY:1,angle:0};
 for(const gdir of [1,-1]){const w={x:100,y:200,vx:-900,gdir,onGround:false};writePlayerPose(out,w,10,3);
  assert.equal(out.x,100+PW/2);assert.equal(out.y,200+PH/2);assert.equal(out.scaleX,1.5);assert.equal(out.scaleY,1.6*gdir);assert.equal(out.angle,-5*gdir);
 }
});
