/** Authored platform grammar, not random live generation. Writes reviewable JSON only. */
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { writeContent as writeFileSync } from './write-content';
import { createHash } from 'node:crypto';
import { Level, type Zone } from '../src/sim';
import { LANGS } from '../src/langs';
import chapterNames from '../src/locales/campaign.json';
import { SPATIAL_PROFILES, ENCOUNTER_PACKS, CAMPAIGN_ORDER } from '../src/campaign';
import type { StageDefinitionV1, EntityBinding, TriggerDef } from '../src/stages/contracts';
import { authoredLayout } from './authored-layouts';
import { reserveUphillPads, reservedPadSet } from './traversal-safety';

type Platform = [number, number, number]; // left column, top row, width
export const STRUCTURES: { id: string; path: Platform[]; decision: string }[] = [
  { id:'staircase', path:[[1,16,5],[8,14,4],[14,12,4],[20,10,4],[26,8,5]], decision:'Launch late from each ledge to gain height.' },
  { id:'ravine', path:[[1,7,5],[8,10,4],[14,13,4],[20,15,4],[26,13,5]], decision:'Brake on descent before the climb out.' },
  { id:'ridge', path:[[1,16,5],[7,14,4],[13,12,5],[20,14,4],[26,16,5]], decision:'Switch from climbing to controlled falling at the summit.' },
  { id:'switchback', path:[[1,16,5],[8,14,4],[15,12,4],[22,10,6],[14,8,4],[11,7,4],[4,6,4]], decision:'Turn back across the upper route instead of running off the right edge.' },
  { id:'twin-peaks', path:[[1,16,5],[7,14,4],[13,12,4],[18,15,4],[24,13,6]], decision:'Land in the basin with enough room for a second ascent.' },
  { id:'stepping-stones', path:[[1,14,5],[8,14,4],[15,14,4],[22,14,4],[28,14,3]], decision:'Choose takeoff points rather than holding jump.' },
  { id:'sawtooth', path:[[1,16,5],[7,14,4],[13,16,4],[19,14,4],[26,16,5]], decision:'Alternate long high jumps and short landings.' },
  { id:'sunken-causeway', path:[[1,10,5],[8,13,4],[15,13,4],[22,13,4],[27,11,4]], decision:'Keep a reserve of horizontal speed for the final climb.' },
  { id:'high-road', path:[[1,16,5],[7,13,4],[13,10,4],[20,10,4],[26,10,5]], decision:'Precision ascent opens into a fast elevated crossing.' },
  { id:'broken-bridge', path:[[1,13,5],[8,15,4],[15,13,4],[22,15,4],[27,13,4]], decision:'Change jump height at every gap.' },
  { id:'terraces', path:[[1,16,6],[9,14,6],[17,12,6],[25,10,6]], decision:'Use the flat terraces to stop and read the next obstacle.' },
  { id:'waterfall', path:[[1,5,5],[8,8,4],[15,11,4],[22,14,4],[27,16,4]], decision:'Delay lateral movement while falling past upper ledges.' },
  { id:'return-balcony', path:[[1,16,5],[8,14,5],[16,12,5],[24,10,5],[16,8,4],[12,7,5],[4,8,5]], decision:'Retrieve the upper branch before returning toward the entrance.' },
  { id:'horseshoe', path:[[1,7,5],[8,10,4],[15,13,4],[23,15,6],[19,11,4],[12,9,4]], decision:'Climb out on the inside of the horseshoe.' },
  { id:'crown', path:[[1,16,5],[7,13,4],[13,10,5],[20,13,4],[26,10,5]], decision:'Three summits demand a different landing angle.' },
  { id:'long-zigzag', path:[[1,16,5],[8,15,4],[15,14,4],[22,12,6],[14,10,4],[11,10,4],[4,10,4]], decision:'A full-width lower run becomes a return journey.' },
  { id:'spring-viaduct', path:[[1,16,5],[8,11,5],[17,11,5],[25,6,5]], decision:'Steer an automatic spring arc onto the next landing.' },
  { id:'spring-tower', path:[[1,16,5],[9,11,5],[18,6,5],[26,8,5]], decision:'Chain vertical launches then release lateral speed.' },
  { id:'spring-dive', path:[[1,15,5],[8,10,4],[16,5,5],[24,10,6]], decision:'Transition from assisted ascent to an unassisted dive.' },
  { id:'spring-return', path:[[2,16,5],[11,11,5],[21,6,7],[14,4,4],[6,5,5]], decision:'Turn in the air after the second launch.' },
  { id:'spring-loop', path:[[1,16,5],[8,11,5],[17,6,5],[25,11,5],[19,15,5]], decision:'Collect the high objective before dropping to the lower exit.' },
  { id:'double-back', path:[[1,16,5],[8,14,5],[17,12,5],[25,10,5],[17,8,4],[12,6,5],[4,4,5]], decision:'Reverse direction while keeping height over the lower path.' },
  { id:'portal-lock', path:[[1,16,5],[7,14,4],[11,12,4],[19,16,5],[25,13,5],[25,10,5]], decision:'A portal bypasses a wall after a side objective.' },
  { id:'portal-rooftop', path:[[1,15,5],[7,13,4],[11,11,4],[19,16,5],[25,14,5],[25,11,5]], decision:'Drop through a portal then climb the far tower.' },
  { id:'portal-basin', path:[[1,11,5],[7,13,4],[11,15,4],[19,15,5],[25,12,5],[25,9,5]], decision:'The lower portal leads into an uphill second room.' },
  { id:'portal-return', path:[[1,16,5],[7,14,4],[11,12,4],[19,14,5],[25,12,5],[25,9,5]], decision:'Change elevation across a wall rather than crossing a gap.' },
  { id:'portal-crown', path:[[1,14,5],[7,12,4],[11,10,4],[19,16,5],[25,13,5],[25,10,5]], decision:'Spend height to cross rooms and recover it at the exit.' },
  { id:'gravity-arch', path:[[1,16,6],[8,5,16],[25,16,6]], decision:'Walk the ceiling to collect the key, then leave the gravity field.' },
  { id:'gravity-vault', path:[[1,16,6],[8,4,16],[25,16,6]], decision:'Cross a tall inverted vault before the descent.' },
  { id:'gravity-canopy', path:[[1,16,6],[8,6,16],[25,16,6]], decision:'Read the underside as the new floor.' },
  { id:'gravity-corridor', path:[[1,15,6],[8,5,16],[25,15,6]], decision:'Brake before leaving an inverted corridor.' },
  { id:'gravity-crown', path:[[1,16,6],[8,3,16],[25,16,6]], decision:'Use a long inverted route to bypass ground obstacles.' },
];

const CHAPTER_SHAPES = [
  [16,17,18,19,20], [0,1,2,3,4], [5,6,7,8,9], [10,11,12,13,14],
  [2,3,4,15,21], [22,23,24,25,26], [0,4,6,10,15], [1,5,7,9,11],
  [27,28,29,30,31], [16,17,18,19,20], [3,12,13,14,21], [0,6,8,15,21],
  [4,5,9,10,11], [1,2,7,12,13], [14,15,18,22,24], [3,19,20,25,26],
];
const TITLES_KO = [
  ['첫 도약','두 번의 비상','높이 날아 낮게','공중 유턴','다시 아래로'],
  ['금빛 약속','계곡의 열쇠','능선을 넘어','돌아가는 길','두 봉우리'],
  ['흐름에 올라','역류를 거슬러','물결 사이로','움직이는 능선','속도의 틈'],
  ['초록불을 기다려','빛의 폭포','한 박자 쉬고','돌아오는 광선','빛나는 왕관'],
  ['정상에서 숨 고르기','접힌 하늘','두 번째 등반','상층 왕복','별을 향한 계단'],
  ['벽 너머의 약속','옥상의 문','아래로 가는 지름길','두 방의 비밀','공간의 왕관'],
  ['멈추면 무너져','무너지는 봉우리','다음 발을 먼저','잠깐의 안식','발자국을 지워'],
  ['반대로 내려가기','거울 징검다리','뒤집힌 귀갓길','반대편 발판','엇갈린 낙하'],
  ['천장을 걷다','거꾸로 된 금고','잎사귀 아래','뒤집힌 복도','중력의 왕관'],
  ['빛을 넘는 도약','레이저 탑','빛 속으로 급강하','네온 유턴','고리의 끝'],
  ['되돌아갈 용기','발코니의 약속','말굽의 비밀','세 봉우리의 열쇠','긴 귀갓길'],
  ['능선 위 추격','문을 따라 점프','하늘로 도망','되돌아온 문','마지막 유턴'],
  ['서두르지 마','빈틈의 박자','시계 다리','기다림의 계단','시간의 폭포'],
  ['가짜 지평선','진짜 능선','사라진 길목','돌아온 환상','거짓말의 안쪽'],
  ['왕관의 시련','끝없는 지그재그','용광로 다이브','봉인된 벽','두 세계의 시험'],
  ['처음으로 돌아가','왕관을 향한 비상','최후의 고리','공간을 접어','백 번째 장난'],
];
const TITLES_EN = [
  ['First Launch','Double Ascent','Dive After Flight','Airborne U-Turn','Full Circle'],
  ['Golden Promise','Ravine Key','Over the Ridge','The Return Route','Twin Summits'],
  ['Ride the Flow','Against the Belt','Between Currents','Moving Ridge','Speed Gap'],
  ['Wait for Green','Lightfall','One Beat Later','Returning Beam','Luminous Crown'],
  ['Summit Breather','Folded Sky','Second Climb','Upper Return','Stairway to Stars'],
  ['Beyond the Wall','Rooftop Portal','Downward Shortcut','Two-Room Secret','Spatial Crown'],
  ['Keep Moving','Crumbling Summits','The Next Step','Brief Refuge','Erase Your Steps'],
  ['Reverse Descent','Mirror Stones','Backwards Home','Opposite Ledge','Crossed Fall'],
  ['Walk the Ceiling','Inverted Vault','Under the Canopy','Inverted Corridor','Gravity Crown'],
  ['Leap over Light','Laser Tower','Neon Dive','Neon U-Turn','End of the Loop'],
  ['Courage to Return','Balcony Promise','Horseshoe Secret','Three Summit Keys','Long Way Home'],
  ['Ridge Chase','Follow That Door','Escape Skyward','The Returning Door','Last U-Turn'],
  ['No Need to Rush','Gap Rhythm','Clockwork Bridge','Patient Staircase','Timefall'],
  ['False Horizon','The Real Ridge','Missing Passage','Returning Mirage','Inside the Lie'],
  ['Crown Trial','Endless Zigzag','Furnace Dive','Sealed Wall','Two-World Trial'],
  ['Back to the Start','Flight to the Crown','The Final Loop','Folded Space','The Hundredth Trick'],
];

const DECISIONS = [
  ['spring','spikes','Automatic full-height launch','Steer the arc onto the landing','Release horizontal input before landing'],
  ['keys','gates','The exit waits for a side objective','Visit the objective before committing to the exit','Return for the missing key'],
  ['belt','gaps','The floor changes horizontal speed','Brake against the surface before a gap','Change input before the edge'],
  ['laser','platforms','Separate beams have different phases','Read the next landing and the next safe interval','Wait at the permanent observation ledge'],
  ['vertical-route','spikes','The route changes elevation and direction','Choose takeoff and landing height','Turn before the last platform ends'],
  ['portal','walls','An arrival keeps horizontal momentum','Control entry speed to prepare the next landing','Slow before entering the portal'],
  ['crumble','gaps','A touched platform will not wait','Continue toward a permanent corner','Leave the temporary platform earlier'],
  ['input-invert','gaps','The same held key changes world direction','Read zone boundaries before steering','Reverse the physical input at the boundary'],
  ['gravity','keys','The ceiling becomes the route','Collect both ceiling objectives before leaving the field','Move back for the near ceiling key'],
  ['spring','laser','A safe launch also needs a safe arrival phase','Read the landing before using the spring','Choose a later launch moment'],
  ['keys','triggered-crumble','Collecting a key changes its platform after a warning','Plan the return before picking up the key','Depart via the upper return path'],
  ['fleeing-exit','belt','The goal moves to a new platform','Follow the destination rather than the old doorway','Turn toward the final settling point'],
  ['blinking-floor','laser','Two independent timers govern the crossing','Match takeoff to both the beam and the landing','Wait before entering the timed crossing'],
  ['ghost-floor','hidden-spikes','An apparent edge does not support weight','Use revealed geometry rather than the silhouette','Take off before the false edge'],
  ['combined-route','laser','Position and timing constrain the same jump','Resolve the landing before committing to the next action','Separate observation from the crossing'],
  ['combined-route','keys','Earlier movement lessons guard the final objective','Link the learned decisions without adding a new rule','Plan the next landing before leaving safety'],
];

export function buildStage(group: number, slot: number, id=21+group*5+slot) {
  const shape = STRUCTURES[CHAPTER_SHAPES[group][slot]];
  const version = Math.floor(group / 4);
  const rows: string[][] = Array.from({length:18}, (_,r) => Array.from({length:32}, (_,c) => r === 0 || c === 0 || c === 31 ? '#' : '.'));
  const set = (c: number,r: number,ch: string) => { if(c>0 && c<31 && r>0 && r<18) rows[r][c]=ch; };
  const zones: Zone[] = [];
  let path = shape.path.map(([c,r,w],i) => [c,r,Math.max(3,w - (version > 0 && i % 2 === 1 && r-(shape.path[i+1]?.[1]??r)<=3 ? 1 : 0))] as Platform);
  // Temporary-floor encounters need a middle tile between two safe edge pads.
  // Otherwise four-wide uphill ledges either become impossible or lose the whole encounter.
  if(group===6||group===10||group===12||(group>=14&&slot%2===0)) {
    path=path.map(([c,r,w],i)=>[c,r,i>0&&i<path.length-1?Math.min(31-c,Math.max(5,w)):w]);
  }
  // Ordinary uphill gaps reserve a generous running-jump window instead of
  // depending on a last-frame coyote jump. Extending support never widens another gap.
  for(let i=0;i<path.length-1;i++){
    const p=path[i],next=path[i+1],rise=p[1]-next[1];
    if(rise<1||rise>2)continue;
    if(next[0]>=p[0]+p[2])p[2]+=Math.max(0,next[0]-(p[0]+p[2])-3);
    else if(next[0]+next[2]<=p[0]){const extra=Math.max(0,p[0]-(next[0]+next[2])-3);p[0]-=extra;p[2]+=extra;}
  }
  const putPlatform = ([c,r,w]: Platform, tile='#') => { for(let x=c;x<c+w;x++) set(x,r,tile); };
  const center = ([c,r,w]: Platform): [number,number] => [c + Math.floor(w/2),r-1];
  let route: [number,number][] = [];
  let keyNodes: number[] = [];

  if (group === 8) {
    const ceiling = [5,4,6,5,3][slot], floor = slot === 3 ? 15 : 16;
    for(let c=1;c<31;c++) set(c,floor,'#');
    for(let c=7;c<=24;c++) set(c,ceiling,'#');
    for(let r=11;r<floor;r++) set(15,r,'#');
    set(2,floor-1,'P'); set(28,floor-1,'E'); set(10,ceiling+1,'K'); set(20,ceiling+1,'K');
    zones.push({type:'g',c0:8,r0:ceiling,r1:16,c1:22});
    if(slot>0) set(25,floor-1,slot>2?'S':'^');
    route = [[6,floor-1],[10,ceiling+1],[20,ceiling+1],[24,floor-3],[28,floor-1]];
  } else {
    path.forEach(p=>putPlatform(p));
    // Later spatial profiles add a lower catch ledge, changing recoverable routes.
    if(version>0) {
      const [c,r] = path[1];
      if(r<14) putPlatform([Math.max(1,c-2),Math.min(17,r+3+version%2),3]);
    }
    const first = center(path[0]), last = center(path[path.length-1]);
    set(first[0],first[1],'P'); set(last[0],last[1],'E');
    route = path.slice(1).map(center);

    // Keys make vertical/return routes necessary. None is hidden or retained after death.
    if(group!==0 || slot>0) keyNodes = Array.from(new Set([Math.max(1,Math.floor((path.length-1)/2)), ...(group>=10?[path.length-2]:[])]));
    for(const n of keyNodes) { const [c,r]=center(path[n]); set(c,r,'K'); }

    for(let i=0;i<path.length-1;i++) {
      const [c,r,w]=path[i], next=path[i+1];
      if(r-next[1]>2) {
        // A two-cell spring pad sits at the departure edge, with a clear arc above it.
        const edge = next[0]>c ? c+w-2 : c+1;
        set(edge,r,'B'); set(edge+(next[0]>c?1:-1),r,'B');
        // A mandatory key belongs on the stable approach, not on an automatic
        // launch tile that can fling the player past its pickup radius.
        const direction=next[0]>c?1:-1,approach=edge-direction;
        for(const spring of [edge,edge+direction])if(rows[r-1][spring]==='K'){
          set(spring,r-1,'.');set(approach,r-1,'K');
        }
        const pointIndex = i-1;
        if(pointIndex>=0) route[pointIndex]=[edge-(next[0]>c?1:-1),r-1];
      }
    }

    const portalRoom = shape.id.startsWith('portal-');
    if(portalRoom) {
      for(let r=1;r<18;r++) set(16,r,'#');
      const source=center(path[2]), dest=center(path[3]);
      set(source[0],source[1],'a'); set(dest[0],dest[1],'b');
      // Approach waypoint lies outside the activation radius; next is the arrival point.
      route[1]=[source[0]-1,source[1]];
      if(keyNodes.includes(2)) { set(source[0]-1,source[1],'K'); }
      // Sideways ledges let the player climb the right tower without hitting its underside.
      const p=path[4];
      path[5][0]=20; putPlatform(path[5]);
      set(last[0],last[1],'.'); const e=center(path[5]);set(e[0],e[1],'E');route[route.length-1]=e;
    }

    if(group===2 || group===11 || group===14 || group===15) {
      path.slice(1,-1).forEach(([c,r,w],i)=>{
        for(let x=c;x<c+w;x++) if(rows[r][x]==='#') set(x,r,(i+slot)%2?'<':'>');
      });
    }
    if(group===6 || group===12 || (group>=14 && slot%2===0)) {
      path.slice(1,-1).forEach(([c,r,w],i)=>{
        for(let x=c;x<c+w;x++) if(rows[r][x]==='#') set(x,r,group===12 && i%2===1?'D':'F');
        // Keep a permanent recovery corner for observation; the crossing still crumbles.
        if(rows[r][c]!=='B')set(c,r,'#');
      });
    }
    if(group===3 || group===9 || group===12 || group>=14) {
      path.slice(1,-1).forEach(([c,r,w],i)=>{
        if(group===9 && i%2) return;
        const col=c+(slot%2?w-1:0);
        if(rows[r-1][col]==='.' && rows[r][col]!=='B') set(col,r-1,'L');
      });
    }
    if(group===7 || (group===15 && slot===0)) {
      const [c,r,w]=path[Math.min(2,path.length-2)];
      zones.push({type:'c',c0:c-1,c1:Math.min(30,c+w),r0:Math.max(1,r-5),r1:17});
    }
    if(group===13) {
      path.slice(1,-1).forEach(([c,r,w],i)=>{
        if(rows[r][c+w-1]!=='B')set(c+w-1,r,i%2?'H':'N');
        if(slot>1 && i>=3 && rows[r-1][c]==='.') set(c,r-1,'S');
      });
    }
    // A deliberate warning/hazard after the first new-mechanic lesson, away from spawn.
    if(slot>0 && group!==8 && group!==13) {
      const [c,r,w]=path[Math.min(path.length-2,2)];
      const col=c+w-1;
      if(rows[r-1][col]==='.'&&rows[r][col]!=='B') set(col,r-1,group>=4 && slot>2?'S':'^');
    }
    if(group===11) {
      const previous=center(path[path.length-2]);
      set(previous[0],previous[1],'R');set(last[0],last[1],'r');
      // The fleeing door itself is the objective; no second independent E marker.
      keyNodes=keyNodes.filter(n=>n!==path.length-2);
    }
    if(group===1 && slot===0) {
      // A visible key/gate introduction on the final approach.
      const [c,r]=last;set(c-2,r,'G');
    }
  }
  const name = Object.fromEntries(LANGS.map(lang=>[lang,lang==='ko'?TITLES_KO[group][slot]:lang==='en'?TITLES_EN[group][slot]:`${chapterNames[lang][group]} ${slot+1}`]));
  const noTombCells:[number,number][]=[];
  // Mandatory gap takeoffs and uphill landings retain their authored jump clearance.
  // Graves elsewhere remain usable; this is a geometry policy, not a per-failure exception.
  for(let i=0;i<path.length-1;i++){
    const [c,r,w]=path[i],next=path[i+1];
    const edge=next[0]>c?c+w-1:c;
    for(const x of [edge,edge+(next[0]>c?-1:1)])noTombCells.push([x,r-1]);
    if(r>next[1]){
      const arrival=next[0]>c?next[0]:next[0]+next[2]-1;
      for(const x of [arrival,arrival+(next[0]>c?1:-1)])noTombCells.push([x,next[1]-1]);
    }
  }
  let safeRows=reserveUphillPads({rows:rows.map(r=>r.join('')),zones},route);
  if(group===3&&!safeRows.some(row=>row.includes('L'))){
    // Keep the laser lesson when its former edge emitter was unsafe: relocate
    // it to a stable interior with room to observe, never back onto either pad.
    const protectedPads=reservedPadSet({rows:safeRows,zones},route),map=safeRows.map(row=>row.split(''));
    let placed=false;
    for(const [c,r,w] of path.slice(1,-1)){
      for(let x=c+1;x<c+w-1;x++)if(!placed&&!protectedPads.has(r*32+x)&&map[r-1][x]==='.'&&map[r][x]==='#'){
        map[r-1][x]='L';placed=true;
      }
    }
    if(!placed)throw Error('Laser lesson needs a stable observation platform');
    safeRows=map.map(row=>row.join(''));
  }
  const result={id,name,rows:safeRows,zones,route,tombs:group>=14?1:2,schemaVersion:1 as const,noTombCells,
    design:{structure:shape.id,chapter:Math.floor((id-1)/5)+1,lesson:['introduce','develop','twist','combine','master'][slot],spatialProfile:SPATIAL_PROFILES[version],decision:shape.decision,
      signature:{route:shape.id,primaryMechanic:DECISIONS[group][0],secondaryMechanics:[DECISIONS[group][1]],trick:DECISIONS[group][2],decision:shape.decision+' '+DECISIONS[group][3],retryChange:DECISIONS[group][4]+'; '+shape.decision}}};
  const authored=authoredLayout(id);
  if(authored){
    const {signature,...layout}=authored;
    const polished={...result,...layout,design:{...result.design,structure:signature.route,decision:signature.decision,signature}};
    const {route:_,...definition}=layout;
    new Level(definition);
    return polished;
  }
  new Level({rows:result.rows,zones,schemaVersion:1,noTombCells});
  return result;
}

/** Explicitly authored overlays; the compiler resolves every ID before gameplay. */
export function withOverlays(base:ReturnType<typeof buildStage>, timed=false):ReturnType<typeof buildStage>&StageDefinitionV1 {
  // Authored batches already own their bindings, reaction rules and laser phases.
  if(authoredLayout(base.id))return base;
  base={...base,rows:reserveUphillPads(base,base.route)};
  const rows=base.rows.map(r=>r.split(''));const bindings:EntityBinding[]=[];const triggers:TriggerDef[]=[];
  const protectedPads=reservedPadSet(base,base.route);
  const keys:[number,number][]=[];
  rows.forEach((r,y)=>r.forEach((ch,x)=>{if(ch==='K')keys.push([x,y]);}));
  keys.forEach((cell,i)=>bindings.push({id:`key-${i}`,type:'key',cell}));
  const gateCells:[number,number][]=[];rows.forEach((r,y)=>r.forEach((ch,x)=>{if(ch==='G')gateCells.push([x,y]);}));
  if(gateCells.length&&keys.length)bindings.push({id:'gate',type:'gate',cells:gateCells,requiredKeys:keys.map((_,i)=>`key-${i}`)});
  const lasers:NonNullable<StageDefinitionV1['lasers']>[number][]=[];
  const columns=new Map<number,[number,number][]>();
  rows.forEach((r,y)=>r.forEach((ch,x)=>{if(ch==='L'){const cells=columns.get(x)??[];cells.push([x,y]);columns.set(x,cells);}}));
  for(const [index,cells] of [...columns.values()].entries())lasers.push({id:`beam-${index}`,cells,periodTicks:180,safeTicks:110,warningTicks:30,phaseOffsetTicks:index%2?90:0,initiallyEnabled:true});
  if(timed&&keys.length){
    const key=keys[keys.length-1],floorRow=key[1]+1;
    const cells:[number,number][]=[];
    // A permanent edge remains usable after the reaction; collapse is a route change, never a hard lock.
    for(let c=Math.max(1,key[0]-1);c<=Math.min(30,key[0]+1);c++)if(!protectedPads.has(floorRow*32+c)&&(rows[floorRow]?.[c]==='#'||rows[floorRow]?.[c]==='F')){rows[floorRow][c]='F';cells.push([c,floorRow]);}
    if(cells.length){bindings.push({id:'reaction-floor',type:'crumble',cells,activation:'trigger'});triggers.push({id:'key-reaction',condition:{event:'collectKey',key:`key-${keys.length-1}`},priority:0,maxFires:1,cooldownTicks:0,actions:[{cmd:'startCrumble',target:'reaction-floor',delayTicks:24}]});}
  }
  const result={...base,rows:rows.map(r=>r.join('')),schemaVersion:1 as const,bindings,lasers,triggers};
  const {rows:map,zones,schemaVersion,...rest}=result;
  new Level({rows:map,zones,schemaVersion,bindings,lasers,triggers,noTombCells:result.noTombCells});
  return result;
}

export function buildUpdate(slot:number){
  const group=slot<5?10:6,sourceSlot=slot%5;
  const base=buildStage(group,sourceSlot,101+slot);
  if(authoredLayout(base.id)){
    for(const language of LANGS)base.name[language]+=' +';
    return base;
  }
  const rows=base.rows.map(r=>r.split(''));
  const p=STRUCTURES[CHAPTER_SHAPES[group][sourceSlot]].path[1];
  const branchRow=p[1];
  if(rows[branchRow].slice(1,5).includes('P')){const c=rows[branchRow].indexOf('P');rows[branchRow][c]='.';if(rows[branchRow][5]!=='.')throw Error('update spawn needs clearance');rows[branchRow][5]='P';}
  for(let c=1;c<=4;c++)rows[branchRow][c]='#';
  rows[branchRow-1][2]='K';
  const landing:[number,number]=[p[0]+1,p[1]-1];
  base.rows=rows.map(r=>r.join(''));base.route=[landing,[2,branchRow-1],landing,...base.route.slice(1)];
  base.design.decision='Visit the side balcony, then return to the main route with the key before the floor changes.';
  base.design.signature={...base.design.signature,route:base.design.signature.route+'-side-balcony',primaryMechanic:'keys',secondaryMechanics:['triggered-crumble'],trick:'A side balcony must be visited before returning to the original route',decision:base.design.decision+' '+base.design.signature.decision,retryChange:'Turn back toward the side balcony before following the original route; '+base.design.signature.retryChange};
  for(const language of LANGS)base.name[language]+=' +';
  return withOverlays(base,true);
}

/** Explicitly authored next update: the same compiled contracts, isolated from launch. */
export function buildEncore(slot:number){
  if(!Number.isInteger(slot)||slot<0||slot>=40)throw Error('Encore slot must be 0..39');
  const id=111+slot,group=[2,3,5,8,7,10,11,15][Math.floor(slot/5)],sourceSlot=slot%5;
  const authored=authoredLayout(id);if(!authored)throw Error(`Missing authored encounter ${id}`);
  const {signature,...layout}=authored;
  const name=Object.fromEntries(LANGS.map(l=>[l,(l==='ko'?TITLES_KO[group][sourceSlot]:l==='en'?TITLES_EN[group][sourceSlot]:`${chapterNames[l][group]} ${sourceSlot+1}`)+' II']));
  const {route:_,...definition}=layout;new Level(definition);
  return {id,name,...layout,tombs:2,design:{structure:signature.route,chapter:Math.floor((id-1)/5)+1,lesson:['introduce','develop','twist','combine','master'][sourceSlot],spatialProfile:'authored-encore',decision:signature.decision,signature}};
}

if(process.argv[1]?.replace(/\\/g,'/').endsWith('/generate-campaign.ts')) {
  const write=process.argv.includes('--write');
  const levels=Array.from({length:80},(_,i)=>{
    const group=CAMPAIGN_ORDER[Math.floor(i/5)],base=buildStage(group,i%5,21+i);
    return group===3||group>=9?withOverlays(base,group===10):base;
  });
  const hashes=new Set(levels.map(l=>createHash('sha256').update(JSON.stringify([l.rows,l.zones])).digest('hex')));
  const updates=Array.from({length:10},(_,i)=>buildUpdate(i));
  const encore=Array.from({length:40},(_,i)=>buildEncore(i));
  if(hashes.size!==80) throw Error(`duplicate stage layouts: ${hashes.size}/80`);
  mkdirSync('docs/campaign',{recursive:true});
  const catalogue=STRUCTURES.flatMap(structure=>SPATIAL_PROFILES.flatMap(spatial=>ENCOUNTER_PACKS.map(pack=>({
    id:`${structure.id}/${spatial}/${pack}`,structure:structure.id,spatial,encounter:pack,status:'planned',
    decision:structure.decision,
  }))));
  if(write) {
    for(const level of levels) {
      const file=`src/levels/level${level.id}.json`,content=JSON.stringify(level,null,2)+'\n';
      if(!existsSync(file)||readFileSync(file,'utf8')!==content)writeFileSync(file,content);
    }
    writeFileSync('docs/campaign/structure-catalogue.json',JSON.stringify({version:1,status:'design-capacity-not-playable-levels',count:catalogue.length,slots:catalogue},null,2)+'\n');
    mkdirSync('src/updates',{recursive:true});
    writeFileSync('src/updates/afterhours.json',JSON.stringify({id:'afterhours',contentVersion:3,status:'preview',levels:updates},null,2)+'\n');
    writeFileSync('src/updates/encore.json',JSON.stringify({id:'encore',contentVersion:2,status:'preview',levels:encore},null,2)+'\n');
  }
  console.log(`${levels.length} authored launch layouts, ${hashes.size} unique launch maps, ${updates.length+encore.length} preview layouts, ${catalogue.length} planned expansion slots. ${write?'Wrote JSON.':'Dry run only.'}`);
}
