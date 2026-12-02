import { COLS, ROWS, LevelDef, Zone } from './sim';

export type Lang = 'en' | 'ko' | 'ja';

export interface LevelMeta {
  id: number;
  name: Record<Lang, string>;
  hint: Record<Lang, string>;
  def: LevelDef;
  /** Waypoints (cell coords) used only by the offline solver to prove each level is beatable. */
  route: [number, number][];
}

class Grid {
  cells: string[][] = [];
  zones: Zone[] = [];
  constructor() {
    for (let r = 0; r < ROWS; r++) this.cells.push(new Array(COLS).fill('.'));
    this.rect('#', 0, 0, COLS - 1, 0);
    this.rect('#', 0, 0, 0, ROWS - 1);
    this.rect('#', COLS - 1, 0, COLS - 1, ROWS - 1);
  }
  rect(ch: string, c0: number, r0: number, c1: number, r1: number): this {
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) this.cells[r][c] = ch;
    return this;
  }
  set(ch: string, c: number, r: number): this { this.cells[r][c] = ch; return this; }
  zone(type: 'g' | 'c', c0: number, r0: number, c1: number, r1: number): this {
    this.zones.push({ type, c0, r0, c1, r1 });
    return this;
  }
  build(): LevelDef { return { rows: this.cells.map((r) => r.join('')), zones: this.zones }; }
}

// ---------------------------------------------------------------- Level 1
const l1 = new Grid()
  .rect('#', 1, 16, 10, 17)            // start floor
  .set('P', 2, 15)
  .set('S', 7, 15)                      // hidden spike pops up as you approach
  .rect('N', 11, 16, 13, 16)            // ghost bridge: looks solid, isn't
  .rect('#', 14, 16, 19, 17)
  .set('X', 17, 8)                      // ceiling block that drops when you pass beneath
  .rect('#', 20, 15, 22, 17)
  .rect('#', 23, 14, 25, 17)
  .rect('#', 26, 16, 30, 17)            // spiked floor under the final jump
  .rect('^', 26, 15, 30, 15)
  .rect('H', 26, 13, 27, 13)            // invisible staircase: blocks appear as you get close
  .rect('H', 28, 12, 29, 12)
  .set('#', 30, 11)
  .set('E', 30, 10);

// ---------------------------------------------------------------- Level 2
const l2 = new Grid()
  .rect('#', 1, 16, 6, 17)
  .set('P', 2, 15)
  .zone('c', 8, 9, 18, 17)              // controls reversed in here
  .rect('^', 7, 16, 18, 16)
  .rect('F', 8, 15, 9, 15)              // crumbling platforms
  .rect('#', 12, 14, 13, 14)
  .rect('F', 16, 13, 17, 13)
  .rect('#', 19, 13, 22, 17)
  .rect('N', 23, 13, 25, 13)            // ghost floor
  .rect('#', 26, 13, 27, 17)
  .set('S', 27, 12)
  .rect('#', 28, 12, 30, 17)
  .set('E', 29, 11);

// ---------------------------------------------------------------- Level 3
const l3 = new Grid()
  .rect('#', 1, 16, 20, 17)
  .set('P', 2, 15)
  .zone('g', 7, 1, 12, 16)              // gravity flips in here
  .set('v', 10, 1)
  .set('M', 16, 15)                     // patrolling saw
  .rect('D', 21, 15, 22, 15)            // blinking platforms
  .rect('D', 24, 14, 25, 14)
  .rect('#', 27, 13, 30, 17)
  .set('a', 29, 12)                     // portal to the secret ledge
  .rect('#', 2, 4, 6, 4)
  .set('b', 6, 3)
  .set('^', 4, 3)
  .set('E', 2, 3);

export const LEVELS: LevelMeta[] = [
  {
    id: 1,
    name: { en: 'Trust Issues', ko: '불신 지옥', ja: '疑心暗鬼' },
    hint: { en: 'Not everything is what it seems.', ko: '보이는 게 전부가 아니야.', ja: '見た目を信じるな。' },
    def: l1.build(),
    route: [[8, 15], [15, 15], [21, 14], [24, 13], [27, 12], [29, 11], [30, 10]],
  },
  {
    id: 2,
    name: { en: 'Mirror Pit', ko: '거울의 구덩이', ja: '鏡の穴' },
    hint: { en: 'Left is right. Right is left.', ko: '왼쪽이 오른쪽, 오른쪽이 왼쪽.', ja: '左は右、右は左。' },
    def: l2.build(),
    route: [[8, 14], [12, 13], [16, 12], [20, 12], [26, 12], [29, 11]],
  },
  {
    id: 3,
    name: { en: 'Upside Down', ko: '뒤집힌 세상', ja: '逆さまの世界' },
    hint: { en: 'Gravity is just a suggestion.', ko: '중력은 그냥 제안일 뿐.', ja: '重力はただの提案。' },
    def: l3.build(),
    route: [[9, 1], [12, 1], [14, 15], [20, 15], [21, 14], [24, 13], [28, 12], [29, 12], [5, 3], [2, 3]],
  },
];
