import type { Input } from '../sim';
export type ReplayAction = { l:boolean;r:boolean;mode:'n'|'p'|'h'|'t'|'f' };
/** A new jump press requires a release. Held input cannot synthesize repeat presses. */
export function replayInput(action:ReplayAction,frame:number,previousHeld:boolean):Input {
  let held=previousHeld,down=false;
  if(action.mode==='f'){if(frame===0)down=!held;held=true;}
  else if(action.mode==='p'&&frame===0){down=!held;held=true;}
  else if(action.mode==='h')held=previousHeld;
  else if(action.mode==='t'){if(frame===0){down=!held;held=true;}else if(frame>=2)held=false;}
  else held=false;
  return {left:action.l,right:action.r,jumpDown:down,jumpHeld:held};
}
