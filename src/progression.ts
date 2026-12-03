import type {SaveData} from './save';
/** A completed former final level unlocks its new successor after an appended content update. */
export function reconcileProgress(data:SaveData,availableLevels:number):boolean {
  if(!Number.isInteger(availableLevels)||availableLevels<1)return false;
  let next=Number.isInteger(data.unlocked)&&data.unlocked>=0?data.unlocked:0;
  while(next<availableLevels-1&&data.bestDeaths[next]!==undefined)next++;
  if(next===data.unlocked)return false;data.unlocked=next;return true;
}
