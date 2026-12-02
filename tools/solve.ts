// Offline solver: proves every level is beatable by searching input sequences on the real physics core.
import { LEVELS } from '../src/levels';
import { Level, World, TILE, PW, PH, Input } from '../src/sim';

const K = 5; // frames per macro action
// n = nothing, p = tap (short hop), h = keep holding, t = tiny tap, f = press and hold (full-height jump)
type Act = { l: boolean; r: boolean; mode: 'n' | 'p' | 'h' | 't' | 'f' };
const ACTS: Act[] = [];
for (const [l, r] of [[false, false], [true, false], [false, true]] as const)
  for (const mode of ['n', 'p', 'h', 't', 'f'] as const) ACTS.push({ l, r, mode });

function applyAct(w: World, a: Act, heldBefore: boolean): boolean {
  let held = heldBefore;
  for (let f = 0; f < K; f++) {
    let down = false;
    if (a.mode === 'f') { if (f === 0) down = true; held = true; }
    else if (a.mode === 'p' && f === 0) { down = true; held = true; }
    else if (a.mode === 'h') { held = true; }
    else if (a.mode === 't') { if (f === 0) { down = true; held = true; } else if (f >= 2) held = false; }
    else held = false;
    const inp: Input = { left: a.l, right: a.r, jumpDown: down, jumpHeld: held };
    w.step(inp);
    if (w.dead || w.won) break;
  }
  return held;
}

interface Node { w: World; held: boolean; wp: number; g: number; f: number; parent: Node | null; act: Act | null }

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
  if (w.lv.movers.length || w.lv.disapCells.length) s += '|' + ((w.t % 192) >> 3);
  s += `|${w.runStage}.${w.runStage ? Math.min(w.runT, 24) >> 3 : 0}`;
  if (w.lv.qCells.length || w.lv.kdoors.length || w.lv.runDest.length) s += `|q${w.tripped < 0 ? -1 : Math.min(w.tripped, 200) >> 3}`;
  if (w.lv.trapCells.length) s += '|T' + w.lv.trapCells.map((i) => (w.trapT[i] < 0 ? 0 : w.trapT[i] >= w.lv.trapDelay[i] ? 2 : 1)).join('');
  if (w.lv.zspikes.length) s += '|Z' + Array.from(w.zt, (v) => (v < 0 ? -1 : Math.min(v, 400) >> 3)).join(',');
  s += '|' + Array.from(w.hspike, (v) => (v >= 0 ? 1 : 0)).join('') + Array.from(w.fstate).join('');
  let cr = '';
  for (const i of w.lv.crumbleCells) cr += w.crumble[i] < 0 ? '0' : w.crumble[i] >= 9999 ? '2' : '1';
  return s + '|' + cr;
}

function solve(idx: number): { ok: boolean; frames: number; expanded: number; seconds: number } {
  const meta = LEVELS[idx];
  const lv = new Level(meta.def);
  const route = meta.route.map(([c, r]) => ({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 }));
  const segLen: number[] = [];
  for (let i = route.length - 1; i >= 0; i--) {
    const prev = i === 0 ? { x: lv.start.x + PW / 2, y: lv.start.y + PH / 2 } : route[i - 1];
    segLen[i] = Math.hypot(route[i].x - prev.x, route[i].y - prev.y) + (segLen[i + 1] ?? 0);
  }
  const hfn = (w: World, wp: number): number => {
    if (wp >= route.length) return 0;
    const d = Math.hypot(w.x + PW / 2 - route[wp].x, w.y + PH / 2 - route[wp].y);
    const rest = wp + 1 < route.length ? segLen[wp + 1] : 0;
    return ((d + rest) / 300) * 60;
  };
  const start = new World(lv); start.emit = false;
  const heap = new Heap();
  const seen = new Map<string, number>();
  const root: Node = { w: start, held: false, wp: 0, g: 0, f: hfn(start, 0), parent: null, act: null };
  heap.push(root);
  const t0 = Date.now();
  let expanded = 0;
  let bestWp = 0; let bestPos = '';
  while (heap.size && expanded < 500_000) {
    const n = heap.pop()!;
    expanded++;
    for (const a of ACTS) {
      const w = n.w.clone();
      const held = applyAct(w, a, n.held);
      if (w.dead) continue;
      const g = n.g + K;
      if (w.won) {
        return { ok: true, frames: g, expanded, seconds: (Date.now() - t0) / 1000 };
      }
      let wp = n.wp;
      while (wp < route.length && Math.hypot(w.x + PW / 2 - route[wp].x, w.y + PH / 2 - route[wp].y) < 34) wp++;
      const k = key(w, wp, held);
      const prev = seen.get(k);
      if (prev !== undefined && prev <= g) continue;
      if (wp > bestWp) { bestWp = wp; bestPos = `${(w.x/TILE).toFixed(1)},${(w.y/TILE).toFixed(1)}`; }
      seen.set(k, g);
      heap.push({ w, held, wp, g, f: g + 1.6 * hfn(w, wp), parent: n, act: a });
    }
  }
  console.log(`  best waypoint reached: ${bestWp}/${route.length} at tile ${bestPos}`);
  return { ok: false, frames: 0, expanded, seconds: (Date.now() - t0) / 1000 };
}

const only = process.argv[2] ? Number(process.argv[2]) - 1 : -1;
let allOk = true;
for (let i = 0; i < LEVELS.length; i++) {
  if (only >= 0 && i !== only) continue;
  const r = solve(i);
  console.log(`level ${i + 1} (${LEVELS[i].name.en}): ${r.ok ? `SOLVED in ${(r.frames / 60).toFixed(1)}s of play` : 'NOT SOLVED'}  [${r.expanded} nodes, ${r.seconds.toFixed(1)}s]`);
  if (!r.ok) allOk = false;
}
process.exit(allOk ? 0 : 1);
