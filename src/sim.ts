// Deterministic, Phaser-free simulation core. Used by the game scene AND the offline solver.

export const TILE = 40;
export const COLS = 32;
export const ROWS = 18;
export const W = TILE * COLS;
export const H = TILE * ROWS;
export const PW = 26;
export const PH = 34;
export const FPS = 60;
export const DT = 1 / FPS;

const SPEED = 300;
const ACC_GROUND = 3400;
const ACC_AIR = 2300;
const DEC_GROUND = 3800;
const DEC_AIR = 1500;
const GRAV = 2000;
const JUMP_V = 720;
const MAX_FALL = 1000;
const COYOTE = 6;
const JUMP_BUFFER = 6;
const CRUMBLE_FRAMES = 20;
const CRUMBLE_GONE = 9999;
export const DISAP_PERIOD = 192;
export const DISAP_VISIBLE = 120;
export const MOVER_RANGE = 160;
export const MOVER_SPEED = 100;
const FALLER_GRAV = 3200;
const PORTAL_COOLDOWN = 40;
/** Hidden spikes: trigger range (px) and frames between popping up and becoming lethal (reaction window). */
export const HS_TRIGGER = 110;
export const HS_ARM = 14;
/** Fleeing exit: the door bolts to its destination once the player gets this close (px), over RUN_FRAMES frames. */
export const RUN_TRIGGER = 130;
export const RUN_FRAMES = 24;

/** Trapdoor floor: when the player comes within this many px it vanishes after its delay ('T' quick, 't' slow). */
export const TRAP_DX = 56;
export const TRAP_DELAY_QUICK = 5;
export const TRAP_DELAY_SLOW = 20;
/** Tripwire floor: once the trip fires, 'Q' collapses right-to-left like dominoes, 'q' all at once. */
export const Q_ALL_DELAY = 20;
export function qDelay(mode: number, col: number): number { return mode === 1 ? 12 + (COLS - 1 - col) * 7 : Q_ALL_DELAY; }
/** Flying spikes: warning flash for Z_WARN frames, then they sweep the row. 'Z' from the right, 'z' = slow spike wall from the left. */
export const Z_WARN = 24;
export const Z_SPEED = 720;
export const Z_WALL_SPEED = 120;
export function zX(dir: number, t: number): number {
  const s = Math.max(0, t - Z_WARN) * DT;
  return dir < 0 ? W + 20 - s * Z_SPEED : -50 + s * Z_WALL_SPEED;
}

export const KIND = { NONE: 0, SOLID: 1, CRUMBLE: 2, GHOST: 3, HIDDEN: 4, DISAP: 5, FALLER: 6, TRAP: 7, QDROP: 8 } as const;

export const EV = {
  JUMP: 1, LAND: 2, DIE: 3, WIN: 4, CRUMBLE_START: 5, CRUMBLE_GONE: 6, POP: 7,
  TELEPORT: 8, REVEAL: 9, FLIP: 10, FALL_START: 11, FALL_LAND: 12, BUMP: 13, REVERSE: 14, RUN: 15,
  TRAP: 16, TRIP: 17, ZFIRE: 18,
} as const;

export interface Zone { type: 'g' | 'c'; c0: number; r0: number; c1: number; r1: number }

export interface LevelDef {
  rows: string[];
  zones: Zone[];
}

export interface Rect { x: number; y: number; w: number; h: number }

export interface Input { left: boolean; right: boolean; jumpDown: boolean; jumpHeld: boolean }

export class Level {
  kind = new Uint8Array(COLS * ROWS);
  disapPhase = new Uint16Array(COLS * ROWS);
  fallerAt = new Int16Array(COLS * ROWS).fill(-1);
  start = { x: 0, y: 0 };
  exit: Rect = { x: 0, y: 0, w: TILE, h: TILE };
  /** 'R' door flees to 'r', then (if present) on to 'u'; the last one is the real exit. Empty when there is no fleeing door. */
  runDest: Rect[] = [];
  /** 'f' doors that look like exits but are lethal. */
  fakes: Rect[] = [];
  /** 'k' doors look like the exit; touching one trips the floor ("THE END?") and is harmless itself. */
  kdoors: Rect[] = [];
  /** 'd' doors look like the exit but kick you back to the start (nothing is reset). */
  backDoors: Rect[] = [];
  trapCells: number[] = [];
  trapDelay = new Uint8Array(COLS * ROWS);
  qCells: number[] = [];
  qMode = new Uint8Array(COLS * ROWS);
  /** flying spikes: dir -1 = from the right ('Z'), +1 = wall from the left ('z'); col = the column that triggers it */
  zspikes: { col: number; row: number; dir: number }[] = [];
  portals: { col: number; row: number; pair: number; id: number }[] = [];
  spikes: Rect[] = [];
  spikeFlip: boolean[] = [];
  hspikes: { col: number; row: number; flip: boolean }[] = [];
  movers: { col: number; row: number }[] = [];
  fallers: { col: number; row: number }[] = [];
  hiddenCells: number[] = [];
  crumbleCells: number[] = [];
  disapCells: number[] = [];
  zones: Zone[];
  rows: string[];

  constructor(def: LevelDef) {
    this.rows = def.rows;
    this.zones = def.zones;
    if (def.rows.length !== ROWS) throw new Error(`level needs ${ROWS} rows, got ${def.rows.length}`);
    let hasP = false, hasE = false, group = 0;
    for (let r = 0; r < ROWS; r++) {
      const row = def.rows[r];
      if (row.length !== COLS) throw new Error(`row ${r} has length ${row.length}, expected ${COLS}`);
      let prevD = false;
      for (let c = 0; c < COLS; c++) {
        const ch = row[c];
        const i = r * COLS + c;
        if (ch === 'D') {
          if (!prevD) group++;
          this.disapPhase[i] = (group * 48) % DISAP_PERIOD;
          prevD = true;
        } else prevD = false;
        switch (ch) {
          case '#': this.kind[i] = KIND.SOLID; break;
          case 'F': this.kind[i] = KIND.CRUMBLE; this.crumbleCells.push(i); break;
          case 'N': this.kind[i] = KIND.GHOST; break;
          case 'H': this.kind[i] = KIND.HIDDEN; this.hiddenCells.push(i); break;
          case 'D': this.kind[i] = KIND.DISAP; this.disapCells.push(i); break;
          case 'X':
            this.kind[i] = KIND.FALLER;
            this.fallerAt[i] = this.fallers.length;
            this.fallers.push({ col: c, row: r });
            break;
          case '^':
            this.spikes.push({ x: c * TILE + 6, y: r * TILE + 18, w: 28, h: 22 });
            this.spikeFlip.push(false);
            break;
          case 'v':
            this.spikes.push({ x: c * TILE + 6, y: r * TILE, w: 28, h: 22 });
            this.spikeFlip.push(true);
            break;
          case 'S': this.hspikes.push({ col: c, row: r, flip: false }); break;
          case 's': this.hspikes.push({ col: c, row: r, flip: true }); break;
          case 'M': this.movers.push({ col: c, row: r }); break;
          case 'E': case 'R': this.exit = { x: c * TILE, y: r * TILE, w: TILE, h: TILE }; hasE = true; break;
          case 'r': this.runDest[0] = { x: c * TILE, y: r * TILE, w: TILE, h: TILE }; break;
          case 'u': this.runDest[1] = { x: c * TILE, y: r * TILE, w: TILE, h: TILE }; break;
          case 'y': this.runDest[2] = { x: c * TILE, y: r * TILE, w: TILE, h: TILE }; break;
          case 'w': this.runDest[3] = { x: c * TILE, y: r * TILE, w: TILE, h: TILE }; break;
          case 'd': this.backDoors.push({ x: c * TILE, y: r * TILE, w: TILE, h: TILE }); break;
          case 'f': this.fakes.push({ x: c * TILE, y: r * TILE, w: TILE, h: TILE }); break;
          case 'k': this.kdoors.push({ x: c * TILE, y: r * TILE, w: TILE, h: TILE }); break;
          case 'T': this.kind[i] = KIND.TRAP; this.trapDelay[i] = TRAP_DELAY_QUICK; this.trapCells.push(i); break;
          case 't': this.kind[i] = KIND.TRAP; this.trapDelay[i] = TRAP_DELAY_SLOW; this.trapCells.push(i); break;
          case 'Q': this.kind[i] = KIND.QDROP; this.qMode[i] = 1; this.qCells.push(i); break;
          case 'q': this.kind[i] = KIND.QDROP; this.qMode[i] = 2; this.qCells.push(i); break;
          case 'Z': this.zspikes.push({ col: c, row: r, dir: -1 }); break;
          case 'z': this.zspikes.push({ col: c, row: r, dir: 1 }); break;
          case 'P': this.start = { x: c * TILE + (TILE - PW) / 2, y: (r + 1) * TILE - PH - 0.01 }; hasP = true; break;
          case 'a': this.portals.push({ col: c, row: r, pair: 0, id: 0 }); break;
          case 'b': this.portals.push({ col: c, row: r, pair: 0, id: 1 }); break;
          case '1': this.portals.push({ col: c, row: r, pair: 1, id: 0 }); break;
          case '2': this.portals.push({ col: c, row: r, pair: 1, id: 1 }); break;
          case '.': break;
          default: throw new Error(`unknown tile '${ch}' at ${c},${r}`);
        }
      }
    }
    if (!hasP || !hasE) throw new Error('level needs a P and an E');
    for (let k = 0; k < this.runDest.length; k++) if (!this.runDest[k]) throw new Error("fleeing exit destinations must be consecutive: r, u, y, w");
    if ((this.runDest.length > 0) !== def.rows.some((row) => row.includes('R'))) throw new Error("'R' and 'r' must be used together");
  }
}

function overlap(ax: number, ay: number, aw: number, ah: number, b: Rect): boolean {
  return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

export function moverX(col: number, t: number): number {
  const p = (t * MOVER_SPEED * DT) % (2 * MOVER_RANGE);
  return col * TILE + 6 + (p < MOVER_RANGE ? p : 2 * MOVER_RANGE - p);
}

export class World {
  x = 0; y = 0; vx = 0; vy = 0;
  gdir = 1; onGround = false; coyote = 0; jbuf = 0; jumping = false;
  face = 1; rev = false; cool = 0; t = 0;
  dead = false; deathCause = ''; won = false;
  crumble: Int16Array;
  revealed: Uint8Array;
  dpass: Uint8Array;
  hspike: Int16Array;
  fstate: Int8Array;
  /** fleeing exit: hops started so far, and frames since the latest hop began */
  runStage = 0;
  runT = 0;
  /** frames since the floor was tripped (-1 = not yet) */
  tripped = -1;
  trapT: Int16Array;
  zt: Int16Array;
  /** tombstones left by earlier deaths on this level: solid 1-tile blocks (shared with the scene) */
  tomb: Uint8Array;
  fy: Float32Array;
  fvy: Float32Array;
  ev: number[] = [];
  emit = true;

  constructor(public lv: Level, revealed?: Uint8Array, tomb?: Uint8Array) {
    this.tomb = tomb ?? new Uint8Array(COLS * ROWS);
    this.crumble = new Int16Array(COLS * ROWS).fill(-1);
    this.revealed = revealed ?? new Uint8Array(COLS * ROWS);
    this.dpass = new Uint8Array(COLS * ROWS);
    this.hspike = new Int16Array(lv.hspikes.length).fill(-1);
    this.fstate = new Int8Array(lv.fallers.length);
    this.fy = new Float32Array(lv.fallers.length);
    this.fvy = new Float32Array(lv.fallers.length);
    this.trapT = new Int16Array(COLS * ROWS).fill(-1);
    this.zt = new Int16Array(lv.zspikes.length).fill(-1);
    this.reset();
  }

  reset(): void {
    this.x = this.lv.start.x; this.y = this.lv.start.y;
    this.vx = 0; this.vy = 0; this.gdir = 1; this.onGround = false;
    this.coyote = 0; this.jbuf = 0; this.jumping = false; this.rev = false; this.cool = 0;
    this.t = 0; this.dead = false; this.deathCause = ''; this.won = false;
    this.crumble.fill(-1); this.dpass.fill(0); this.hspike.fill(-1);
    this.fstate.fill(0); this.fy.fill(0); this.fvy.fill(0);
    this.runStage = 0; this.runT = 0; this.tripped = -1; this.trapT.fill(-1); this.zt.fill(-1);
    this.ev.length = 0;
  }

  clone(): World {
    const w = Object.create(World.prototype) as World;
    w.lv = this.lv;
    w.x = this.x; w.y = this.y; w.vx = this.vx; w.vy = this.vy;
    w.gdir = this.gdir; w.onGround = this.onGround; w.coyote = this.coyote; w.jbuf = this.jbuf;
    w.jumping = this.jumping; w.face = this.face; w.rev = this.rev; w.cool = this.cool; w.t = this.t;
    w.dead = this.dead; w.deathCause = this.deathCause; w.won = this.won;
    w.crumble = this.crumble.slice(); w.revealed = this.revealed.slice(); w.dpass = this.dpass.slice();
    w.hspike = this.hspike.slice(); w.fstate = this.fstate.slice(); w.fy = this.fy.slice(); w.fvy = this.fvy.slice();
    w.runStage = this.runStage; w.runT = this.runT; w.tripped = this.tripped; w.trapT = this.trapT.slice(); w.zt = this.zt.slice(); w.tomb = this.tomb;
    w.ev = []; w.emit = false;
    return w;
  }

  private push(code: number, data = 0): void {
    if (this.emit) this.ev.push(code, data);
  }

  disapVisible(i: number): boolean {
    return (this.t + this.lv.disapPhase[i]) % DISAP_PERIOD < DISAP_VISIBLE;
  }

  solid(c: number, r: number): boolean {
    if (c < 0 || c >= COLS || r < 0) return true;
    if (r >= ROWS) return false;
    const i = r * COLS + c;
    if (this.tomb[i]) return true;
    switch (this.lv.kind[i]) {
      case KIND.SOLID: return true;
      case KIND.CRUMBLE: return this.crumble[i] < CRUMBLE_GONE;
      case KIND.HIDDEN: return true;
      case KIND.DISAP: return this.disapVisible(i) && !this.dpass[i];
      case KIND.FALLER: return this.fstate[this.lv.fallerAt[i]] === 0;
      case KIND.TRAP: return this.trapT[i] < this.lv.trapDelay[i];
      case KIND.QDROP: return this.tripped < qDelay(this.lv.qMode[i], c);
      default: return false;
    }
  }

  inZone(type: 'g' | 'c'): boolean {
    const cx = this.x + PW / 2, cy = this.y + PH / 2;
    for (const z of this.lv.zones) {
      if (z.type !== type) continue;
      if (cx >= z.c0 * TILE && cx < (z.c1 + 1) * TILE && cy >= z.r0 * TILE && cy < (z.r1 + 1) * TILE) return true;
    }
    return false;
  }

  private touchCell(c: number, r: number, landing: boolean): void {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    const i = r * COLS + c;
    const k = this.lv.kind[i];
    if (k === KIND.HIDDEN && !this.revealed[i]) { this.revealed[i] = 1; this.push(EV.REVEAL, i); }
    if (k === KIND.CRUMBLE && landing && this.crumble[i] === -1) { this.crumble[i] = 0; this.push(EV.CRUMBLE_START, i); }
  }

  step(inp: Input): void {
    if (this.dead || this.won) return;
    this.t++;
    const lv = this.lv;

    // disappearing blocks that reappear on top of the player must not trap them
    for (const i of lv.disapCells) {
      const c = i % COLS, r = (i / COLS) | 0;
      const ov = this.x < (c + 1) * TILE && this.x + PW > c * TILE && this.y < (r + 1) * TILE && this.y + PH > r * TILE;
      if (this.dpass[i]) { if (!ov) this.dpass[i] = 0; }
      else if (ov && this.disapVisible(i) && !this.disapVisible2(i, this.t - 1)) this.dpass[i] = 1;
    }

    // zones
    const g = this.inZone('g') ? -1 : 1;
    if (g !== this.gdir) { this.gdir = g; this.onGround = false; this.coyote = 0; this.push(EV.FLIP, g); }
    const rev = this.inZone('c');
    if (rev !== this.rev) { this.rev = rev; this.push(EV.REVERSE, rev ? 1 : 0); }

    // horizontal input
    let dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (this.rev) dir = -dir;
    if (dir !== 0) this.face = dir;
    const target = dir * SPEED;
    const acc = dir !== 0 ? (this.onGround ? ACC_GROUND : ACC_AIR) : (this.onGround ? DEC_GROUND : DEC_AIR);
    if (this.vx < target) this.vx = Math.min(target, this.vx + acc * DT);
    else if (this.vx > target) this.vx = Math.max(target, this.vx - acc * DT);

    // jump
    if (inp.jumpDown) this.jbuf = JUMP_BUFFER; else if (this.jbuf > 0) this.jbuf--;
    if (this.onGround) this.coyote = COYOTE; else if (this.coyote > 0) this.coyote--;
    if (this.jbuf > 0 && this.coyote > 0) {
      this.vy = -JUMP_V * this.gdir;
      this.jumping = true; this.jbuf = 0; this.coyote = 0; this.onGround = false;
      this.push(EV.JUMP, 0);
    }
    if (this.jumping) {
      if (this.vy * this.gdir >= 0) this.jumping = false;
      else if (!inp.jumpHeld && Math.abs(this.vy) > JUMP_V * 0.45) { this.vy = -JUMP_V * 0.45 * this.gdir; this.jumping = false; }
    }

    // gravity
    this.vy += GRAV * this.gdir * DT;
    if (this.vy > MAX_FALL) this.vy = MAX_FALL;
    if (this.vy < -MAX_FALL) this.vy = -MAX_FALL;

    // move X
    this.x += this.vx * DT;
    this.resolveX();

    // move Y
    const prevVy = this.vy;
    const wasGround = this.onGround;
    this.y += this.vy * DT;
    const landed = this.resolveY();
    this.onGround = landed;
    if (landed && !wasGround && Math.abs(prevVy) > 260) this.push(EV.LAND, Math.min(1, Math.abs(prevVy) / MAX_FALL));

    this.updateTriggers();
    this.checkHazards();
  }

  private disapVisible2(i: number, t: number): boolean {
    return (t + this.lv.disapPhase[i]) % DISAP_PERIOD < DISAP_VISIBLE;
  }

  private resolveX(): void {
    const c0 = Math.floor(this.x / TILE), c1 = Math.floor((this.x + PW - 0.001) / TILE);
    const r0 = Math.floor(this.y / TILE), r1 = Math.floor((this.y + PH - 0.001) / TILE);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (!this.solid(c, r)) continue;
        if (this.vx > 0) this.x = c * TILE - PW;
        else if (this.vx < 0) this.x = (c + 1) * TILE;
        else continue;
        this.vx = 0;
        this.touchCell(c, r, false);
      }
    }
  }

  private resolveY(): boolean {
    let landed = false;
    const c0 = Math.floor(this.x / TILE), c1 = Math.floor((this.x + PW - 0.001) / TILE);
    const r0 = Math.floor(this.y / TILE), r1 = Math.floor((this.y + PH - 0.001) / TILE);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (!this.solid(c, r)) continue;
        if (this.vy > 0) {
          this.y = r * TILE - PH;
          if (this.gdir === 1) { landed = true; this.touchCell(c, r, true); } else this.touchCell(c, r, false);
        } else if (this.vy < 0) {
          this.y = (r + 1) * TILE;
          if (this.gdir === -1) { landed = true; this.touchCell(c, r, true); } else this.touchCell(c, r, false);
        } else continue;
        this.vy = 0;
      }
    }
    return landed;
  }

  private updateTriggers(): void {
    const lv = this.lv;
    const cx = this.x + PW / 2, cy = this.y + PH / 2;

    for (const i of lv.hiddenCells) {
      if (this.revealed[i]) continue;
      const hx = (i % COLS) * TILE + TILE / 2, hy = ((i / COLS) | 0) * TILE + TILE / 2;
      if (Math.abs(hx - cx) < 62 && Math.abs(hy - cy) < 62) { this.revealed[i] = 1; this.push(EV.REVEAL, i); }
    }

    for (let k = 0; k < lv.hspikes.length; k++) {
      const hs = lv.hspikes[k];
      if (this.hspike[k] === -1) {
        if (Math.abs(cx - (hs.col * TILE + TILE / 2)) < HS_TRIGGER && Math.abs(cy - (hs.row * TILE + TILE / 2)) < 90) {
          this.hspike[k] = 0; this.push(EV.POP, k);
        }
      } else if (this.hspike[k] < 30) this.hspike[k]++;
    }

    for (const i of lv.crumbleCells) {
      if (this.crumble[i] >= 0 && this.crumble[i] < CRUMBLE_GONE) {
        this.crumble[i]++;
        if (this.crumble[i] >= CRUMBLE_FRAMES) { this.crumble[i] = CRUMBLE_GONE; this.push(EV.CRUMBLE_GONE, i); }
      }
    }

    for (let k = 0; k < lv.fallers.length; k++) {
      const f = lv.fallers[k];
      if (this.fstate[k] === 0) {
        if (Math.abs(cx - (f.col * TILE + TILE / 2)) < 46 && cy > (f.row + 1) * TILE && cy - (f.row + 1) * TILE < 420) {
          this.fstate[k] = 1; this.fvy[k] = 0; this.push(EV.FALL_START, k);
        }
      } else if (this.fstate[k] === 1) {
        this.fvy[k] += FALLER_GRAV * DT;
        this.fy[k] += this.fvy[k] * DT;
        const bottom = (f.row + 1) * TILE + this.fy[k];
        const rowBelow = Math.floor(bottom / TILE);
        if (rowBelow < ROWS && this.solid(f.col, rowBelow)) { this.fstate[k] = 2; this.push(EV.FALL_LAND, k); }
        else if (rowBelow >= ROWS) { this.fstate[k] = 2; this.push(EV.FALL_LAND, k); }
      }
    }

    const hops = lv.runDest.length;
    if (hops) {
      if (this.runT < RUN_FRAMES && this.runStage > 0) this.runT++;
      if (this.runStage < hops && (this.runStage === 0 || this.runT >= RUN_FRAMES)) {
        const at = this.runStage === 0 ? lv.exit : lv.runDest[this.runStage - 1];
        if (Math.abs(cx - (at.x + TILE / 2)) < RUN_TRIGGER && Math.abs(cy - (at.y + TILE / 2)) < 100) {
          this.runStage++; this.runT = 0; this.push(EV.RUN, this.runStage);
          this.trip();
        }
      }
    }

    // trapdoors: vanish shortly after the player comes near (from above)
    for (const i of lv.trapCells) {
      if (this.trapT[i] === -1) {
        const hx = (i % COLS) * TILE + TILE / 2, hy = ((i / COLS) | 0) * TILE + TILE / 2;
        if (Math.abs(cx - hx) < TRAP_DX && cy < hy && hy - cy < 100) { this.trapT[i] = 0; this.push(EV.TRAP, i); }
      } else if (this.trapT[i] < 9999) this.trapT[i]++;
    }

    // tripwire floor
    if (this.tripped >= 0 && this.tripped < 9999) this.tripped++;

    // flying spikes: armed once the player passes their column; a warning plays before they sweep the row
    for (let k = 0; k < lv.zspikes.length; k++) {
      const z = lv.zspikes[k];
      if (this.zt[k] === -1) {
        if (cx > z.col * TILE) { this.zt[k] = 0; this.push(EV.ZFIRE, k); }
      } else if (this.zt[k] < 9999) this.zt[k]++;
    }

    if (this.cool > 0) this.cool--;
    else if (lv.portals.length) {
      for (const p of lv.portals) {
        const px = p.col * TILE + TILE / 2, py = p.row * TILE + TILE / 2;
        if (Math.abs(px - cx) < 22 && Math.abs(py - cy) < 26) {
          const dest = lv.portals.find((q) => q.pair === p.pair && q.id !== p.id);
          if (dest) {
            this.x = dest.col * TILE + (TILE - PW) / 2;
            this.y = this.gdir === 1 ? (dest.row + 1) * TILE - PH - 0.01 : dest.row * TILE + 0.01;
            this.vy = 0; this.cool = PORTAL_COOLDOWN;
            this.push(EV.TELEPORT, dest.row * COLS + dest.col);
            break;
          }
        }
      }
    }
  }

  /** Starts the floor collapse (if it hasn't started). */
  private trip(): void {
    if (this.tripped < 0) { this.tripped = 0; this.push(EV.TRIP, 0); }
  }

  private checkHazards(): void {
    const lv = this.lv;
    const hx = this.x + 5, hy = this.y + 5, hw = PW - 10, hh = PH - 10;
    const die = (cause: string) => { this.dead = true; this.deathCause = cause; this.push(EV.DIE, 0); };

    for (const s of lv.spikes) if (overlap(hx, hy, hw, hh, s)) return die('spike');
    for (let k = 0; k < lv.hspikes.length; k++) {
      if (this.hspike[k] < HS_ARM) continue;
      const hs = lv.hspikes[k];
      const r: Rect = { x: hs.col * TILE + 6, y: hs.row * TILE + (hs.flip ? 0 : 18), w: 28, h: 22 };
      if (overlap(hx, hy, hw, hh, r)) return die('spike');
    }
    for (const m of lv.movers) {
      const r: Rect = { x: moverX(m.col, this.t) + 2, y: m.row * TILE + 14, w: 24, h: 24 };
      if (overlap(hx, hy, hw, hh, r)) return die('saw');
    }
    for (let k = 0; k < lv.fallers.length; k++) {
      if (this.fstate[k] !== 1) continue;
      const f = lv.fallers[k];
      const r: Rect = { x: f.col * TILE + 3, y: f.row * TILE + this.fy[k] + 4, w: TILE - 6, h: TILE - 4 };
      if (overlap(hx, hy, hw, hh, r)) return die('crush');
    }
    for (let k = 0; k < lv.zspikes.length; k++) {
      if (this.zt[k] < Z_WARN) continue;
      const z = lv.zspikes[k];
      const x = zX(z.dir, this.zt[k]);
      const r: Rect = z.dir < 0 ? { x, y: z.row * TILE + 16, w: 36, h: 22 } : { x, y: z.row * TILE + 2, w: 28, h: 36 };
      if (overlap(hx, hy, hw, hh, r)) return die('spike');
    }
    if (this.y > H + 60 || this.y < -80) return die('void');

    for (const d of lv.backDoors) {
      if (overlap(this.x, this.y, PW, PH, { x: d.x + 8, y: d.y + 4, w: d.w - 16, h: d.h - 4 })) {
        this.x = lv.start.x; this.y = lv.start.y; this.vx = 0; this.vy = 0; this.onGround = false;
        this.push(EV.TELEPORT, (((lv.start.y + PH - 1) / TILE) | 0) * COLS + ((lv.start.x / TILE) | 0));
        return;
      }
    }
    for (const d of lv.kdoors) {
      if (overlap(this.x, this.y, PW, PH, { x: d.x + 8, y: d.y + 4, w: d.w - 16, h: d.h - 4 })) this.trip();
    }

    for (const f of lv.fakes) {
      if (overlap(hx, hy, hw, hh, { x: f.x + 8, y: f.y + 4, w: f.w - 16, h: f.h - 4 })) return die('fake');
    }

    // the fleeing exit only counts at its destination, once it has finished running
    const hops = lv.runDest.length;
    if (hops && !(this.runStage === hops && this.runT >= RUN_FRAMES)) return;
    const e = hops ? lv.runDest[hops - 1] : lv.exit;
    if (overlap(this.x, this.y, PW, PH, { x: e.x + 8, y: e.y + 4, w: e.w - 16, h: e.h - 4 })) {
      this.won = true; this.push(EV.WIN, 0);
    }
  }
}
