// Levels are plain data: one JSON file per level in src/levels/ (ASCII grid + zones + solver route + texts).
// To add a level: drop in levelNN.json, import it below and append it to RAW. Then run `npm run solve`.
//
// Grid legend (32 x 18):  # solid  F crumbling  N ghost (looks solid)  H hidden block  D blinking  X falling ceiling
//   ^ / v floor / ceiling spike  S / s hidden floor / ceiling spike  M patrol saw  P start  E exit
//   R fleeing exit (must be paired with r = where it ends up)  f fake exit (lethal)
//   a b / 1 2 portal pairs  . empty.   zones: { type: 'g' gravity flip | 'c' reversed controls, c0 r0 c1 r1 }
import type { LevelDef } from './sim';
import { LANGS, type Lang } from './langs';
import { traditionalLevels } from './zhTW';

import l01 from './levels/level01.json';
import l02 from './levels/level02.json';
import l03 from './levels/level03.json';
import l04 from './levels/level04.json';
import l05 from './levels/level05.json';
import l06 from './levels/level06.json';
import l07 from './levels/level07.json';
import l08 from './levels/level08.json';
import l09 from './levels/level09.json';
import l10 from './levels/level10.json';
import l11 from './levels/level11.json';
import l12 from './levels/level12.json';
import l13 from './levels/level13.json';
import l14 from './levels/level14.json';
import l15 from './levels/level15.json';
import l16 from './levels/level16.json';
import l17 from './levels/level17.json';
import l18 from './levels/level18.json';
import l19 from './levels/level19.json';
import l20 from './levels/level20.json';

export type { Lang };

export interface LevelMeta {
  id: number;
  name: Record<Lang, string>;
  hint: Record<Lang, string>;
  def: LevelDef;
  /** Waypoints (cell coords) used only by the offline solver to prove each level is beatable. */
  route: [number, number][];
  /** How many tombstones this level keeps at once (0 = none). */
  tombs: number;
}

interface RawLevel {
  id: number;
  name: Record<string, string>;
  hint?: Record<string, string>;
  rows: string[];
  zones: { type: string; c0: number; r0: number; c1: number; r1: number }[];
  route: number[][];
  tombs?: number;
}

const RAW: RawLevel[] = [
  l01, l02, l03, l04, l05, l06, l07, l08, l09, l10,
  l11, l12, l13, l14, l15, l16, l17, l18, l19, l20,
];

function texts(id: number, field: 'name' | 'hint', src: Record<string, string>): Record<Lang, string> {
  const out = {} as Record<Lang, string>;
  for (const l of LANGS) out[l] = src[l] ?? src.en ?? (field === 'name' ? `Level ${id}` : ''); // never show an undefined string
  out['zh-TW'] = field === 'name' ? traditionalLevels[id - 1] : (src['zh-TW'] ?? '');
  return out;
}

export const LEVELS: LevelMeta[] = RAW.map((r) => ({
  id: r.id,
  name: texts(r.id, 'name', r.name),
  hint: texts(r.id, 'hint', r.hint ?? {}),
  def: { rows: r.rows, zones: r.zones as LevelDef['zones'] },
  route: r.route as [number, number][],
  tombs: r.tombs ?? 3,
}));
