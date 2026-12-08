/** Data-only authored encounters. No stage-specific rule runs in the game. */
import batch30 from '../src/levels/authored30-40.json';
import batch21 from '../src/levels/authored21-29.json';
import batch41 from '../src/levels/authored41-50.json';
import batch51 from '../src/levels/authored51-60.json';
import batch61 from '../src/levels/authored61-70.json';
import batch71 from '../src/levels/authored71-80.json';
import batch80 from '../src/levels/authored80-91.json';
import batch92 from '../src/levels/authored92-110.json';
import batch111 from '../src/levels/authored111-150.json';
import type {Zone} from '../src/sim';
import type { Cell, EntityBinding, TriggerDef, LaserGroupDef } from '../src/stages/contracts';
const encounters=[...batch21,...batch30,...batch41,...batch51,...batch61,...batch71,...batch80,...batch92,...batch111];
import { reservedPadSet } from './traversal-safety';

interface Encounter {
  id:number;
  platforms:[number,number,number,string][];
  walls?:[number,number,number,string][];
  tiles:[number,number,string][];
  route:[number,number][];
  bindings?:EntityBinding[];
  triggers?:TriggerDef[];
  lasers?:LaserGroupDef[];
  zones?:Zone[];
  noTombCells?:Cell[];
  signature:{route:string;primaryMechanic:string;secondaryMechanics:string[];trick:string;decision:string;retryChange:string};
}

export function authoredLayout(id:number) {
  const encounter=(encounters as unknown as Encounter[]).find(e=>e.id===id);
  if(!encounter)return undefined;
  const map:string[][]=Array.from({length:18},(_,r)=>Array.from({length:32},(_,c)=>r===0||c===0||c===31?'#':'.'));
  const put=(c:number,r:number,tile:string)=>{
    if(c<1||c>30||r<1||r>17||tile.length!==1)throw Error(`Invalid authored cell ${id}: ${c},${r}`);
    map[r][c]=tile;
  };
  for(const [left,row,width,tile]of encounter.platforms)for(let c=left;c<left+width;c++)put(c,row,tile);
  for(const [col,top,bottom,tile]of encounter.walls??[])for(let r=top;r<=bottom;r++)put(col,r,tile);
  for(const [c,r,tile]of encounter.tiles)put(c,r,tile);
  const rows=map.map(row=>row.join('')),zones:Zone[]=encounter.zones??[];
  const pads=reservedPadSet({rows,zones},encounter.route);
  const noTombCells:Cell[]=[...(encounter.noTombCells??[])];
  // An emitter is an interaction cell: a retained grave must not cover its cue
  // or turn a timed walking crossing into an unannounced physical wall.
  for(let r=1;r<18;r++)for(let c=1;c<31;c++)if(map[r][c]==='L')noTombCells.push([c,r]);
  for(const index of pads)noTombCells.push([index%32,Math.floor(index/32)-1]);
  // Low return passages and portal approaches also need head clearance after a death.
  // Protect only cells with a nearby ceiling, leaving open routes available for graves.
  for(let r=2;r<17;r++)for(let c=1;c<31;c++){
    if(map[r][c]==='.'&&map[r+1][c]!=='.'&&map[r-2][c]!=='.')noTombCells.push([c,r]);
  }
  return {rows,zones,route:encounter.route,noTombCells,schemaVersion:1 as const,
    bindings:encounter.bindings??[],triggers:encounter.triggers??[],
    ...(encounter.lasers?{lasers:encounter.lasers}:{}),signature:encounter.signature};
}
