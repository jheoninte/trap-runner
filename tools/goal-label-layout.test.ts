import test from 'node:test';
import assert from 'node:assert/strict';
import {placeGoalLabel,type GoalLabelRequest} from '../src/goal-label-layout';
const base:GoalLabelRequest={preferred:{x:600,y:300},door:{x:560,y:320,width:68,height:83},left:47,right:35,halfHeight:28,viewport:{x:0,y:0,width:1280,height:720},blocked:[]};
const overlap=(a:{x:number;y:number;width:number;height:number},b:typeof a)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
test('clear doors retain the familiar above-door key count',()=>{
 assert.deepEqual(placeGoalLabel(base),{x:600,y:300,mode:'above'});
});
test('mobile top-right HUD never covers the count, including wide translated digits',()=>{
 const blocked=[{x:850,y:24,width:120,height:120},{x:987,y:24,width:120,height:120},{x:1124,y:24,width:120,height:120}];
 for(const x of [855,1010,1155,1230])for(const y of [45,80,115])for(const right of [25,45,80]){
  const request={...base,preferred:{x,y},door:{x:x-30,y:y+18,width:68,height:83},blocked,left:Math.max(47,right),right};
  const anchor=placeGoalLabel(request),b={x:anchor.x-request.left,y:anchor.y-28,width:request.left+right,height:56};
  assert(!blocked.some(p=>overlap(b,p)),JSON.stringify({request,anchor}));assert(b.x>=0&&b.y>=0&&b.x+b.width<=1280&&b.y+b.height<=720);
 }
});
test('moving and camera-edge doors keep the icon/count group together inside the view',()=>{
 for(const x of [-20,0,25,1260,1300]){
  const anchor=placeGoalLabel({...base,preferred:{x,y:300},door:{x:x-20,y:320,width:68,height:83}});
  assert(anchor.x-47>=0&&anchor.x+35<=1280);assert(Math.abs(anchor.x-x)<150);
 }
});
test('a displaced count does not flicker back above at a one-pixel HUD boundary',()=>{
 const blocked=[{x:560,y:200,width:150,height:100}],request={...base,blocked,preferred:{x:600,y:335},previous:'left' as const};
 // Above is clear by seven pixels, but restoring it needs the extra hysteresis margin.
 assert.notEqual(placeGoalLabel(request).mode,'above');
 assert.equal(placeGoalLabel({...request,preferred:{x:600,y:350}}).mode,'above');
});
