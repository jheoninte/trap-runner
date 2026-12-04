import { Level, World, TILE, PW, PH, HS_ARM, type LevelDef } from '../src/sim';

export type Support = { left: number; right: number; row: number };
export type UphillJump = { from: Support; to: Support; direction: -1 | 1 };
const SURFACES = '#FDNHTtQqB<>G';
export const MIN_TAKEOFF_WINDOW_PX = 30; // 100 ms at the normal running speed, not a fun/difficulty verdict.

function support(rows: readonly string[], point: readonly number[]): Support | undefined {
  const c = point[0], row = point[1] + 1;
  if (!SURFACES.includes(rows[row]?.[c] ?? ' ')) return;
  const surface = (x: number) => x > 0 && x < 31 && SURFACES.includes(rows[row]?.[x] ?? ' ') && !SURFACES.includes(rows[row - 1]?.[x] ?? ' ');
  if (!surface(c)) return;
  let left = c, right = c + 1;
  while (surface(left - 1)) left--;
  while (surface(right)) right++;
  return { left, right, row };
}

/** Only ordinary disjoint uphill transitions in the authored objective route.
 * Portal travel, inverted gravity and spring launches keep their separate physics contracts.
 */
export function uphillJumps(def: Pick<LevelDef, 'rows' | 'zones'>, route: readonly (readonly number[])[]): UphillJump[] {
  const spawnRow = def.rows.findIndex(r => r.includes('P'));
  if (spawnRow < 0) return [];
  const points = [[def.rows[spawnRow].indexOf('P'), spawnRow], ...route];
  const jumps: UphillJump[] = [];
  for (let i = 1; i < points.length; i++) {
    const from = support(def.rows, points[i - 1]), to = support(def.rows, points[i]);
    if (!from || !to || from.row <= to.row || from.row - to.row > 3) continue;
    if (from.right > to.left && to.right > from.left) continue;
    if (def.rows[from.row].slice(from.left, from.right).includes('B')) continue;
    if (def.zones.some(z => z.type === 'g' && z.c0 < Math.max(from.right, to.right) && z.c1 >= Math.min(from.left, to.left) && z.r0 <= from.row && z.r1 >= to.row - 1)) continue;
    const portal = (s: Support) => /[ab12]/.test(def.rows[s.row - 1].slice(s.left, s.right));
    if (portal(from) || portal(to)) continue;
    const direction = to.left >= from.right ? 1 : -1;
    if (!jumps.some(j => JSON.stringify(j) === JSON.stringify({from,to,direction}))) jumps.push({ from, to, direction });
  }
  return jumps;
}

export function jumpPads(jump: UphillJump): {c:number;r:number;role:'takeoff'|'landing'}[] {
  const { from, to, direction: d } = jump;
  const takeoff = d === 1 ? from.right - 1 : from.left;
  const landing = d === 1 ? to.left : to.right - 1;
  return [0,1].flatMap(offset => [
    {c:takeoff-d*offset,r:from.row,role:'takeoff' as const},
    {c:landing+d*offset,r:to.row,role:'landing' as const},
  ]);
}

export function padViolations(def: Pick<LevelDef, 'rows' | 'zones'>, route: readonly (readonly number[])[]) {
  const violations:{c:number;r:number;role:'takeoff'|'landing';tile:string;kind:string;jump?:UphillJump}[]=uphillJumps(def,route).flatMap(jump => jumpPads(jump).flatMap(cell => {
    const floor=def.rows[cell.r][cell.c], air=def.rows[cell.r-1][cell.c];
    const issues = [];
    if ('FDNHTtQq'.includes(floor)) issues.push({ ...cell, tile:floor, kind:'unstable-support', jump });
    if ('^SL'.includes(air)) issues.push({ ...cell, r:cell.r-1, tile:air, kind:'blocked-clearance', jump });
    return issues;
  }));
  // Assisted launches need the same visible clearance; skipping them in the
  // ordinary-jump timing probe must never exempt them from the hazard rule.
  for(let r=1;r<def.rows.length;r++)for(let c=0;c<32;c++){
    const tile=def.rows[r-1][c];
    if(def.rows[r][c]==='B'&&'^SL'.includes(tile))violations.push({c,r:r-1,role:'takeoff',tile,kind:'blocked-clearance'});
  }
  return violations;
}

/** Authoring pass, never an invisible runtime collision exception. */
export function reserveUphillPads(def: Pick<LevelDef, 'rows' | 'zones'>, route: readonly (readonly number[])[]): string[] {
  const rows=def.rows.map(r=>r.split(''));
  for(const issue of padViolations(def,route)) rows[issue.r][issue.c]=issue.kind==='unstable-support'?'#':'.';
  return rows.map(r=>r.join(''));
}

export function reservedPadSet(def: Pick<LevelDef, 'rows' | 'zones'>, route: readonly (readonly number[])[]): Set<number> {
  return new Set(uphillJumps(def,route).flatMap(j=>jumpPads(j).map(p=>p.r*32+p.c)));
}

/** Local input-window probe: full held jump, actual collision/traps, no tomb, armed hidden spikes.
 * This is a precise deterministic geometry probe, not a calibrated human player.
 */
function measureJumpWithHold(def: LevelDef, jump: UphillJump,heldTicks:number) {
  const lv = new Level(def), {from,to,direction:d}=jump;
  const first = d === 1 ? Math.max(from.left*TILE,from.right*TILE-120) : from.left*TILE-PW+1;
  const last = d === 1 ? from.right*TILE-1 : Math.min(from.right*TILE-PW,from.left*TILE+120-PW);
  const successes:number[]=[]; const failures:Record<string,number>={};
  for(let x=Math.ceil(first/5)*5;x<=last;x+=5){
    const w=new World(lv);w.emit=false;w.x=x;w.y=from.row*TILE-PH;w.vx=d*300;w.vy=0;w.onGround=true;w.hspike.fill(HS_ARM);w.keyMask=lv.allKeys;
    let landed=false;
    for(let t=0;t<90&&!w.dead&&!w.won;t++){
      const inputDirection=w.inZone('c')?-d:d;
      w.step({left:inputDirection===-1,right:inputDirection===1,jumpDown:t===0,jumpHeld:t<heldTicks});
      if(w.onGround&&Math.abs(w.y+PH-to.row*TILE)<0.01&&w.x+PW/2>=to.left*TILE&&w.x+PW/2<to.right*TILE){landed=true;break;}
    }
    // Reaching an exit on the destination is already a successful crossing.
    if(w.won&&w.x+PW>to.left*TILE&&w.x<to.right*TILE&&w.y+PH<=to.row*TILE)landed=true;
    if(landed)successes.push(x);else {const cause=w.dead?w.deathCause:'missed-landing';failures[cause]=(failures[cause]??0)+1;}
  }
  let best=0,run=0,previous=-Infinity;
  for(const x of successes){run=x===previous+5?run+1:1;previous=x;best=Math.max(best,run);}
  return {jump,heldTicks,successes,windowPx:Math.max(0,(best-1)*5),failures};
}

export function measureJump(def:LevelDef,jump:UphillJump){
  return [6,9,12,18,30,90].map(held=>measureJumpWithHold(def,jump,held)).sort((a,b)=>b.windowPx-a.windowPx||a.heldTicks-b.heldTicks)[0];
}
