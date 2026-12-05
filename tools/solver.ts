// Offline solver: proves every level is beatable by searching input sequences on the real physics core.
import type { LevelMeta } from '../src/levels';
import { Level, World, TILE, PW, PH, Input } from '../src/sim';
import { replayInput, type ReplayAction } from '../src/stages/replay-input';

const K = 5; // frames per macro action
// n = nothing, p = tap (short hop), h = keep holding, t = tiny tap, f = press and hold (full-height jump)
export type Act = ReplayAction;
const ACTS: Act[] = [];
for (const [l, r] of [[false, false], [true, false], [false, true]] as const)
  for (const mode of ['n', 'p', 'h', 't', 'f'] as const) ACTS.push({ l, r, mode });

export function applyAct(w: World, a: Act, heldBefore: boolean, observe?:()=>void): boolean {
  let held = heldBefore;
  for (let f = 0; f < K; f++) {
    const inp = replayInput(a,f,held);held=inp.jumpHeld;
    w.step(inp);
    observe?.();
    if (w.dead || w.won) break;
  }
  return held;
}

interface Node { w: World; held: boolean; heldTicks:number; wp: number; g: number; f: number; parent: Node | null; act: Act | null }

class Heap {
  a: Node[] = [];
  push(n: Node) {
    const a = this.a; a.push(n);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop(): Node | undefined {
    const a = this.a; if (!a.length) return undefined;
    const top = a[0], last = a.pop()!;
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1; let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
  get size() { return this.a.length; }
}

function key(w: World, wp: number, held: boolean): string {
  let s = `${Math.round(w.x / 6)},${Math.round(w.y / 6)},${Math.round(w.vx / 80)},${Math.round(w.vy / 160)},${w.onGround ? 1 : 0}${w.gdir > 0 ? 'u' : 'd'}${w.rev ? 'r' : ''}${held ? 'h' : ''},${wp},${w.cool > 0 ? 1 : 0}`;
  if (w.lv.movers.length || w.lv.disapCells.length) s += `|${(w.t % 192) >> 3}`;
  if (w.lv.lasers.length) s += `|L${(w.t % 180) >> 2}`;
  if (w.lv.keys.length) s += `|K${w.keyMask}`;
  s += w.stage.key(w.t);
  s += `|${w.runStage}.${w.runStage ? Math.min(w.runT, 24) >> 3 : 0}`;
  if (w.lv.qCells.length || w.lv.kdoors.length || w.lv.runDest.length) s += `|q${w.tripped < 0 ? -1 : Math.min(w.tripped, 200) >> 3}`;
  if (w.lv.trapCells.length) s += '|T' + w.lv.trapCells.map((i) => (w.trapT[i] < 0 ? 0 : w.trapT[i] >= w.lv.trapDelay[i] ? 2 : 1)).join('');
  if (w.lv.zspikes.length) s += '|Z' + Array.from(w.zt, (v) => (v < 0 ? -1 : Math.min(v, 400) >> 3)).join(',');
  s += '|' + Array.from(w.hspike, (v) => (v >= 0 ? 1 : 0)).join('') + Array.from(w.fstate).join('');
  let cr = '';
  for (const i of w.lv.crumbleCells) cr += w.crumble[i] < 0 ? '0' : w.crumble[i] >= 9999 ? '2' : '1';
  return s + '|' + cr;
}

export function solveLevel(meta: Pick<LevelMeta, 'def' | 'route'>, maxNodes = 120_000, memory?:{tomb?:Uint8Array;revealed?:Uint8Array}, execution?:{minJumpTicks:number}): { ok: boolean; frames: number; expanded: number; seconds: number; actions: Act[]; bestWp?: number; partialActions?:Act[] } {
  const lv = new Level(meta.def);
  const route = meta.route.map(([c, r]) => {
    const inverted=lv.zones.some(z=>z.type==='g'&&c>=z.c0&&c<=z.c1&&r>=z.r0&&r<=z.r1);
    const row=memory?.tomb?.[r*32+c]?r+(inverted?1:-1):r;
    return {x:c*TILE+TILE/2,y:row*TILE+TILE/2};
  });
  const segLen: number[] = [];
  for (let i = route.length - 1; i >= 0; i--) {
    const prev = i === 0 ? { x: lv.start.x + PW / 2, y: lv.start.y + PH / 2 } : route[i - 1];
    segLen[i] = Math.hypot(route[i].x - prev.x, route[i].y - prev.y) + (segLen[i + 1] ?? 0);
  }
  const hfn = (w: World, wp: number): number => {
    if (wp >= route.length) {
      const exit=lv.runDest[lv.runDest.length-1]??lv.exit;
      return Math.hypot(w.x+PW/2-exit.x-TILE/2,w.y+PH/2-exit.y-TILE/2)/300*60;
    }
    const d = Math.hypot(w.x + PW / 2 - route[wp].x, w.y + PH / 2 - route[wp].y);
    const rest = wp + 1 < route.length ? segLen[wp + 1] : 0;
    return ((d + rest) / 300) * 60;
  };
  const start = new World(lv,memory?.revealed?.slice(),memory?.tomb?.slice()); start.emit = false;
  const heap = new Heap();
  const seen = new Map<string, number>();
  const minJumpTicks=execution?.minJumpTicks??0;
  if(!Number.isInteger(minJumpTicks)||minJumpTicks<0)throw Error('minJumpTicks must be a nonnegative integer');
  const root: Node = { w: start, held: false, heldTicks:0, wp: 0, g: 0, f: hfn(start, 0), parent: null, act: null };
  heap.push(root);
  const t0 = Date.now();
  let expanded = 0;
  let bestWp = 0; let bestPos = '';let partialActions:Act[]=[];
  while (heap.size && expanded < maxNodes) {
    const n = heap.pop()!;
    expanded++;
    for (const a of ACTS) {
      // Optional authoring profile: do not prove mobile reachability solely with
      // 1–2 tick taps. Defaults preserve the existing search and runtime physics.
      if(minJumpTicks&&(a.mode==='p'||a.mode==='t'||n.held&&n.heldTicks<minJumpTicks&&a.mode==='n'))continue;
      const w = n.w.clone();
      let wp=n.wp;
      const advance=()=>{
        while(wp<route.length&&Math.hypot(w.x+PW/2-route[wp].x,w.y+PH/2-route[wp].y)<34){
          const target=route[wp];
          const keyIndex=lv.keys.findIndex(k=>(k.col+0.5)*TILE===target.x&&(k.row+0.5)*TILE===target.y);
          if(keyIndex>=0&&!(w.keyMask&(1<<keyIndex)))break;
          wp++;
        }
      };
      const held = applyAct(w, a, n.held,advance);
      if (w.dead) continue;
      const g = n.g + K;
      if (w.won) {
        const actions: Act[] = [a];
        for (let at: Node | null = n; at?.act; at = at.parent) actions.push(at.act);
        actions.reverse();
        return { ok: true, frames: g, expanded, seconds: (Date.now() - t0) / 1000, actions };
      }
      const heldTicks=held?Math.min(minJumpTicks,n.held?n.heldTicks+K:K):0;
      const k = key(w, wp, held)+(minJumpTicks?`|press${heldTicks}`:'');
      const prev = seen.get(k);
      if (prev !== undefined && prev <= g) continue;
      if (wp > bestWp) {
        bestWp = wp; bestPos = `${(w.x/TILE).toFixed(1)},${(w.y/TILE).toFixed(1)}`;
        // Authoring diagnostics only: an exhausted search still has ok:false and
        // no winning actions. A continuation must replay a complete winning tape.
        partialActions=[a];for(let at:Node|null=n;at?.act;at=at.parent)partialActions.push(at.act);partialActions.reverse();
      }
      seen.set(k, g);
      heap.push({ w, held, heldTicks, wp, g, f: g + 1.6 * hfn(w, wp), parent: n, act: a });
    }
  }
  console.log(`  best waypoint reached: ${bestWp}/${route.length} at tile ${bestPos}`);
  return { ok: false, frames: 0, expanded, seconds: (Date.now() - t0) / 1000, actions: [], bestWp,partialActions };
}

export function replaySolution(def: LevelMeta['def'], actions: Act[], memory?:{tomb?:Uint8Array;revealed?:Uint8Array}): World {
  const world = new World(new Level(def),memory?.revealed?.slice(),memory?.tomb?.slice());
  world.emit = false;
  let held = false;
  for (const action of actions) { held = applyAct(world, action, held); if (world.dead || world.won) break; }
  return world;
}
