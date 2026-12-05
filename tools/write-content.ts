import {writeFileSync,type PathLike} from 'node:fs';

/** File watchers can briefly hold generated JSON on Windows. Never retry other IO errors. */
export function writeContent(path:PathLike,data:string):void {
  for(let attempt=0;;attempt++){
    try{writeFileSync(path,data);return;}
    catch(error){
      if(attempt>=3||!['UNKNOWN','EBUSY','EPERM'].includes((error as NodeJS.ErrnoException).code??''))throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,50*(attempt+1));
    }
  }
}
