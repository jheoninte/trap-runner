import Phaser from 'phaser';
import { TILE, W, H } from './sim';
import { VISUAL } from './visuals';
import { drawCavernBackdrop, makeCavernTextures } from './cavernArt';

type Ctx = CanvasRenderingContext2D;
type BackdropPalette = { top: string; mid: string; bottom: string };
const INK = '#0c1535';
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

function texture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  if (!t) return;
  const c = t.getContext();
  c.imageSmoothingEnabled = false;
  draw(c); t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function block(c: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  c.fillStyle = fill; c.fillRect(x, y, w, h);
}

function cut(c: Ctx, x: number, y: number, w: number, h: number, color: string, notch = 2): void {
  block(c, x + notch, y, w - notch * 2, h, color);
  block(c, x, y + notch, w, h - notch * 2, color);
}

function path(c: Ctx, points: number[][], color: string, width = 1): void {
  c.beginPath(); c.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) c.lineTo(x, y);
  c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'miter'; c.stroke();
}

/** Shared cavern atmosphere for the title, menu and all chapters. */
export const drawCircuitBackdrop = drawCavernBackdrop;

function tile(scene: Phaser.Scene, key: string, edge: string, opts: { cracks?: boolean; dashed?: boolean; ghost?: boolean; warn?: boolean; seam?: boolean } = {}): void {
  texture(scene, key, TILE + 16, TILE + 16, c => {
    c.translate(8, 8);
    block(c, 0, 0, 40, 40, INK); block(c, 2, 4, 36, 34, '#20264e');
    c.shadowColor = edge; c.shadowBlur = 7; block(c, 0, 0, 40, 2, edge); c.shadowBlur = 0; block(c, 2, 2, 36, 1, '#d1fbff');
    block(c, 2, 6, 36, 2, '#191e36'); block(c, 4, 10, 32, 26, '#151f42');
    if (scene.textures.exists('concept-metal')) {
      c.drawImage(scene.textures.get('concept-metal').getSourceImage() as HTMLImageElement, 0, 2, 40, 38);
    }
    block(c, 0, 0, 40, 2, edge); block(c, 2, 1, 36, 1, '#c9faff');
    if (opts.dashed) for (let x = 4; x < 38; x += 10) block(c, x, 0, 4, 2, INK);
    if (opts.ghost) {
      block(c, 0, 14, 4, 2, '#675577'); block(c, 35, 28, 5, 2, '#675577');
      block(c, 10, 24, 16, 1, '#645574');
    }
    if (opts.cracks) {
      block(c,0,0,40,4,'#ffbd7f');block(c,9,0,4,4,INK);block(c,27,0,4,4,INK);
      path(c, [[20, 2], [16, 12], [22, 19], [17, 29], [20, 38]], '#ffd4a2', 3);
    }
    if (opts.seam) block(c, 6, 20, 28, 2, '#161d33');
    if (opts.warn) for (let x = 6; x < 36; x += 10) {
      block(c, x, 34, 4, 2, '#ffad79'); block(c, x + 2, 32, 2, 2, '#ffad79');
    }
  });
}

/** All dimensions retain the existing render origins and simulation collision cells. */
export function makeDigitalTextures(scene: Phaser.Scene): void {
  texture(scene, 'bg', W, H, c => drawCircuitBackdrop(c, { top: '#040923', mid: '#0c1748', bottom: '#253d89' }, scene.textures.exists('concept-crystal') ? scene.textures.get('concept-crystal').getSourceImage() as HTMLImageElement : undefined));
  texture(scene, 'grid', 160, 160, c => {
    c.globalAlpha = 0.045;
    path(c, [[0, 40], [40, 40], [60, 60], [60, 120], [100, 160]], '#7197eb');
    block(c, 57, 116, 6, 6, '#7197eb');
  });
  texture(scene, 'vignette', W, H, c => {
    const v = c.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, 'rgba(22,17,49,0.18)'); v.addColorStop(0.35, 'rgba(22,17,49,0)'); v.addColorStop(1, 'rgba(15,18,41,0.14)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  });
  tile(scene, 'tile', hex(VISUAL.surface));
  tile(scene, 'tile_crumble', '#ffb97e', { cracks: true });
  tile(scene, 'tile_hidden', hex(VISUAL.state));
  tile(scene, 'tile_disap', '#8ae9ec', { dashed: true });
  tile(scene, 'tile_faller', hex(VISUAL.surface), { warn: true });
  tile(scene, 'tile_ghost', hex(VISUAL.surface), { ghost: true });
  tile(scene, 'tile_trap', hex(VISUAL.surface), { seam: true });
  texture(scene, 'tomb', TILE, TILE, c => {
    cut(c, 1, 1, 38, 39, INK, 4); cut(c, 3, 3, 34, 34, '#b3a6d5', 2);
    block(c, 5, 4, 30, 3, '#eee3ff'); block(c, 4, 34, 32, 4, '#70628e');
    for (const x of [10, 24]) {
      path(c, [[x, 13], [x + 5, 18]], INK, 2); path(c, [[x + 5, 13], [x, 18]], INK, 2);
    }
    block(c, 14, 26, 12, 2, INK);
  });
  // Simple, friendly original proportions: cream shell, two eyes, tiny smile, single antenna.
  texture(scene, 'player', 40, 48, c => {
    block(c, 19, 5, 2, 9, INK); cut(c, 16, 3, 8, 6, '#baff45', 2);
    cut(c, 5, 12, 30, 31, INK, 4); cut(c, 7, 14, 26, 27, '#fff1c7', 4);
    block(c, 11, 15, 16, 3, '#fffef1'); block(c, 8, 35, 24, 5, '#e2ba81');
    cut(c, 7, 21, 26, 13, '#233248', 2);
    block(c, 3, 24, 3, 8, '#b1a4d0'); block(c, 34, 24, 3, 8, '#b1a4d0');
    block(c, 10, 41, 7, 3, INK); block(c, 23, 41, 7, 3, INK);
  });
  texture(scene, 'eye', 8, 10, c => { cut(c, 2, 2, 4, 6, '#f7ffff', 1); block(c, 2, 2, 2, 2, '#ffffff'); });
  texture(scene, 'mouth', 12, 8, c => { block(c, 2, 1, 2, 2, INK); block(c, 8, 1, 2, 2, INK); block(c, 4, 3, 4, 2, INK); });
  texture(scene, 'mouth_fall', 12, 8, c => { cut(c, 4, 1, 4, 5, INK, 1); });
  // Every exit-like trap shares the fluorescent language; keep the existing subtle fake-door tell.
  for (const fake of [false, true]) texture(scene, fake ? 'door_fake' : 'door', TILE + 16, TILE + 28, c => {
    c.translate(8, 14);
    const green = fake ? '#41ffb0' : hex(VISUAL.goal);
    cut(c, 2, 0, 36, 40, INK, 4); cut(c, 4, 2, 32, 38, green, 2);
    block(c, 8, 6, 24, 32, '#14513e'); block(c, 10, 8, 20, 30, '#073529');
    block(c, 6, 4, 3, 32, '#d6ffec'); block(c, 30, 6, 3, 32, green);
    block(c, 9, 4, 21, 3, '#c7ffe5');
    // Unambiguous universal enter arrow, fully inside the existing 40px exit cell.
    block(c, 12, 21, 11, 4, '#c7ffe5');
    for (let i = 0; i < 5; i++) block(c, 21 + i, 17 + i, 2, 12 - i * 2, '#c7ffe5');
    block(c, 0, 38, 40, 2, green);
    // Downward beacon sits in transparent padding; the doorway still occupies its original cell.
    block(c, 16, -13, 8, 5, green); block(c, 13, -9, 14, 2, green);
    block(c, 15, -7, 10, 2, green); block(c, 17, -5, 6, 2, green);
    block(c, fake ? 8 : 30, 30, 2, 3, '#ffffff');
    if (fake) block(c, 4, 16, 4, 2, '#445e38');
  });
  for (const dir of ['left', 'right', 'jump'] as const) texture(scene, `btn_${dir}`, 120, 120, c => {
    cut(c, 7, 9, 106, 106, '#111a34', 10);
    cut(c, 7, 5, 106, 104, dir === 'jump' ? '#f8edbf' : '#30344e', 10);
    cut(c, 11, 9, 98, 96, dir === 'jump' ? '#f8edbf' : '#252b45', 8);
    const col = dir === 'jump' ? INK : '#ede5ff';
    if (dir === 'jump') {
      for (let i = 0; i < 5; i++) block(c, 36 + i * 4, 56 - i * 4, 48 - i * 8, 4, col);
      block(c, 52, 53, 16, 28, col);
    } else {
      for (let i = 0; i < 6; i++) block(c, dir === 'left' ? 34 + i * 4 : 78 - i * 4, 56 - i * 4, 4, 8 + i * 8, col);
    }
  });
  texture(scene, 'btn_small', 64, 64, c => {
    cut(c,2,5,60,57,'#050b19',8);cut(c,2,2,60,57,'#406679',8);
    cut(c,4,4,56,53,'#162c43',6);block(c,11,5,42,3,'#35576c');
    block(c,11,51,42,4,'#091629');
    path(c,[[5,24],[5,12],[12,5],[27,5]],'#91edfa',2);
    path(c,[[37,55],[51,55],[58,48],[58,36]],'#61b8cd',2);
  });
  texture(scene, 'panel', 64, 64, c => { cut(c, 0, 0, 64, 64, '#171f39', 4); block(c, 4, 0, 56, 2, '#a698cf'); });
  texture(scene, 'spark', 10, 10, c => block(c, 3, 3, 4, 4, '#ffffff'));
  texture(scene, 'glint', 32, 32, c => { block(c, 13, 7, 6, 18, '#fff'); block(c, 7, 13, 18, 6, '#fff'); });
  makeCavernTextures(scene);
}
