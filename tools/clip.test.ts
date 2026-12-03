import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Clip} from '../src/clip';

test('late completion of an old recording cannot replace the current attempt clip',async()=>{
  const names=['window','MediaRecorder','HTMLCanvasElement'] as const;
  const previous=Object.fromEntries(names.map(n=>[n,Object.getOwnPropertyDescriptor(globalThis,n)]));
  const recorders:Recorder[]=[];let closed=0,timer=0;
  class Canvas {captureStream(){return{getTracks:()=>[{stop:()=>closed++}]};}}
  class Recorder {
    static isTypeSupported(){return true;}
    state='recording';mimeType='video/webm';onstop:(()=>void)|null=null;
    ondataavailable:((event:{data:Blob})=>void)|null=null;
    constructor(..._args:unknown[]){recorders.push(this);}
    start(){} stop(){this.state='inactive';} pause(){} resume(){}
    data(value:string){this.ondataavailable?.({data:new Blob([value])});}
    finish(){this.onstop?.();}
  }
  try{
    Object.defineProperty(globalThis,'window',{configurable:true,value:{setTimeout:()=>++timer,clearTimeout:()=>{}}});
    Object.defineProperty(globalThis,'MediaRecorder',{configurable:true,value:Recorder});
    Object.defineProperty(globalThis,'HTMLCanvasElement',{configurable:true,value:Canvas});
    const clip=new Clip(),canvas=new Canvas() as unknown as HTMLCanvasElement;
    clip.start(canvas);recorders[0].data('old');clip.start(canvas);recorders[1].data('new');
    recorders[0].finish();await Promise.resolve();assert.equal(clip.blob,null,'old recorder published into new attempt');
    const stopped=clip.stop();recorders[1].finish();await stopped;assert.equal(await clip.blob!.text(),'new');assert.equal(closed,2,'capture tracks not released');
    // Reverse completion order: the older recorder finishes after the newer clip is ready.
    clip.start(canvas);recorders[2].data('older');clip.start(canvas);recorders[3].data('newest');
    const latest=clip.stop();recorders[3].finish();await latest;recorders[2].finish();await Promise.resolve();
    assert.equal(await clip.blob!.text(),'newest');assert.equal(closed,4);
  }finally{for(const name of names){const descriptor=previous[name];if(descriptor)Object.defineProperty(globalThis,name,descriptor);else Reflect.deleteProperty(globalThis,name);}}
});
