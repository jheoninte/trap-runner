// Procedural vector-neon art: every texture is drawn at boot, so the build ships zero image bytes.
import Phaser from 'phaser';
import { TILE, PW, PH, W, H } from './sim';

export const COL = {
  cyan: 0x36e6ff, mint: 0x2cf0c7, magenta: 0xff3da6, yellow: 0xffd23f,
  green: 0x38ff9c, red: 0xff4d5e, purple: 0xb36bff, orange: 0xffa347,
  deep: 0x0b0e2e, panel: 0x141a45, panel2: 0x1a2260,
};

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  draw(tex.getContext());
  tex.refresh();
}

function hex(n: number, a = 1): string {
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function glowStroke(c: CanvasRenderingContext2D, color: number, width: number, blur: number): void {
  c.shadowColor = hex(color, 0.9);
  c.shadowBlur = blur;
  c.strokeStyle = hex(color);
  c.lineWidth = width;
  c.stroke();
  c.shadowBlur = 0;
}

function tileTex(scene: Phaser.Scene, key: string, edge: number, fill: number, opts: { cracks?: boolean; dashed?: boolean; alpha?: number; glitch?: boolean; warn?: boolean; seam?: boolean } = {}): void {
  canvasTex(scene, key, TILE, TILE, (c) => {
    c.globalAlpha = opts.alpha ?? 1;
    const g = c.createLinearGradient(0, 0, 0, TILE);
    g.addColorStop(0, hex(fill, 1));
    g.addColorStop(1, hex(COL.deep, 1));
    rr(c, 2, 2, TILE - 4, TILE - 4, 7);
    c.fillStyle = g;
    c.fill();
    if (opts.dashed) c.setLineDash([6, 4]);
    rr(c, 2, 2, TILE - 4, TILE - 4, 7);
    glowStroke(c, edge, 2, 8);
    c.setLineDash([]);
    rr(c, 8, 8, TILE - 16, TILE - 16, 3);
    c.strokeStyle = hex(edge, 0.22);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = hex(edge, 0.6);
    for (const [x, y] of [[6, 6], [TILE - 6, 6], [6, TILE - 6], [TILE - 6, TILE - 6]]) {
      c.beginPath(); c.arc(x, y, 1.4, 0, Math.PI * 2); c.fill();
    }
    if (opts.glitch) {
      // fair tell: a faint scanline + a tiny offset notch in the border, like a badly rendered tile
      c.fillStyle = hex(0xffffff, 0.07);
      for (let y = 10; y < TILE - 6; y += 6) c.fillRect(6, y, TILE - 12, 1);
      c.strokeStyle = hex(0x0b0e2e, 0.9);
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(2, 14); c.lineTo(6, 14); c.moveTo(TILE - 6, 27); c.lineTo(TILE - 2, 27); c.stroke();
    }
    if (opts.warn) {
      // fair tell: orange hazard ticks along the underside
      c.fillStyle = hex(COL.orange, 0.85);
      for (let x = 7; x < TILE - 8; x += 9) {
        c.beginPath(); c.moveTo(x, TILE - 3); c.lineTo(x + 4, TILE - 3); c.lineTo(x + 2, TILE - 9); c.closePath(); c.fill();
      }
    }
    if (opts.seam) {
      // trapdoor tell: a hairline seam, easy to miss the first time and obvious afterwards
      c.strokeStyle = hex(0x0b0e2e, 0.55);
      c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(9, 20); c.lineTo(TILE - 9, 20); c.stroke();
    }
    if (opts.cracks) {
      c.strokeStyle = hex(0xffffff, 0.55);
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(20, 4); c.lineTo(17, 15); c.lineTo(23, 22); c.lineTo(19, 36);
      c.moveTo(17, 15); c.lineTo(8, 19);
      c.stroke();
    }
  });
}

/** Creates (once) a full-screen backdrop texture for a chapter palette. */
export function ensureBackdrop(scene: Phaser.Scene, key: string, p: { top: string; mid: string; bottom: string; glowA: string; glowB: string }): void {
  if (scene.textures.exists(key)) return;
  canvasTex(scene, key, W, H, (c) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, p.top); g.addColorStop(0.6, p.mid); g.addColorStop(1, p.bottom);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const glow = (x: number, y: number, r: number, col: string) => {
      const rg = c.createRadialGradient(x, y, 10, x, y, r);
      rg.addColorStop(0, col); rg.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
    };
    glow(W * 0.2, H * 0.25, 520, p.glowA);
    glow(W * 0.85, H * 0.8, 560, p.glowB);
  });
}

export function makeTextures(scene: Phaser.Scene): void {
  // --- backdrop
  canvasTex(scene, 'bg', W, H, (c) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b0e2e'); g.addColorStop(0.6, '#1b1255'); g.addColorStop(1, '#2a1166');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r1 = c.createRadialGradient(W * 0.2, H * 0.25, 10, W * 0.2, H * 0.25, 520);
    r1.addColorStop(0, 'rgba(54,230,255,0.16)'); r1.addColorStop(1, 'rgba(54,230,255,0)');
    c.fillStyle = r1; c.fillRect(0, 0, W, H);
    const r2 = c.createRadialGradient(W * 0.85, H * 0.8, 10, W * 0.85, H * 0.8, 560);
    r2.addColorStop(0, 'rgba(255,61,166,0.16)'); r2.addColorStop(1, 'rgba(255,61,166,0)');
    c.fillStyle = r2; c.fillRect(0, 0, W, H);
  });
  canvasTex(scene, 'grid', 80, 80, (c) => {
    c.strokeStyle = 'rgba(120,150,255,0.10)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0.5, 0); c.lineTo(0.5, 80); c.moveTo(0, 0.5); c.lineTo(80, 0.5); c.stroke();
  });
  canvasTex(scene, 'vignette', W, H, (c) => {
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(3,3,20,0.7)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
  canvasTex(scene, 'glow', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  canvasTex(scene, 'spark', 10, 10, (c) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(5, 5, 4, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'square', 10, 10, (c) => { c.fillStyle = '#fff'; c.fillRect(1, 1, 8, 8); });

  // --- tiles
  tileTex(scene, 'tile', COL.cyan, COL.panel);
  tileTex(scene, 'tile_crumble', COL.orange, 0x2a1d3d, { cracks: true });
  tileTex(scene, 'tile_hidden', COL.purple, 0x2b1a55);
  tileTex(scene, 'tile_disap', COL.mint, 0x0f3a50, { dashed: true, alpha: 0.9 });
  tileTex(scene, 'tile_faller', COL.cyan, COL.panel, { warn: true });
  tileTex(scene, 'tile_ghost', COL.cyan, COL.panel, { glitch: true });
  tileTex(scene, 'tile_trap', COL.cyan, COL.panel, { seam: true });
  canvasTex(scene, 'tomb', TILE, TILE, (c) => {
    rr(c, 2, 2, TILE - 4, TILE - 4, 7);
    c.fillStyle = '#1b2046'; c.fill();
    glowStroke(c, 0x8f99d6, 2, 6);
    c.strokeStyle = 'rgba(214,222,255,0.9)'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(11, 13); c.lineTo(17, 19); c.moveTo(17, 13); c.lineTo(11, 19);
    c.moveTo(23, 13); c.lineTo(29, 19); c.moveTo(29, 13); c.lineTo(23, 19);
    c.moveTo(14, 27); c.lineTo(26, 27);
    c.stroke();
  });

  // --- hazards
  for (const [key, flip] of [['spike', false], ['spike_flip', true]] as const) {
    canvasTex(scene, key, TILE, TILE, (c) => {
      c.beginPath();
      if (!flip) { c.moveTo(6, 40); c.lineTo(20, 17); c.lineTo(34, 40); } else { c.moveTo(6, 0); c.lineTo(20, 23); c.lineTo(34, 0); }
      c.closePath();
      const g = c.createLinearGradient(0, 0, 0, 40);
      g.addColorStop(0, hex(COL.red)); g.addColorStop(1, hex(0x7a1230));
      c.fillStyle = g; c.fill();
      glowStroke(c, COL.red, 2, 10);
    });
  }
  canvasTex(scene, 'saw', 40, 40, (c) => {
    c.translate(20, 20);
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = i % 2 ? 11 : 17;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = hex(0x4a1030); c.fill();
    glowStroke(c, COL.red, 2, 12);
    c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fillStyle = hex(COL.red); c.fill();
  });

  // --- player: little glowing robot-blob with an antenna
  canvasTex(scene, 'player', 40, 48, (c) => {
    const ox = (40 - PW) / 2, oy = 48 - PH - 4;
    c.strokeStyle = hex(COL.mint); c.lineWidth = 2;
    c.beginPath(); c.moveTo(20, oy + 7); c.lineTo(20, oy - 1); c.stroke();
    c.fillStyle = hex(COL.yellow); c.shadowColor = hex(COL.yellow); c.shadowBlur = 8;
    c.beginPath(); c.arc(20, oy - 2, 3, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    rr(c, ox, oy + 5, PW, PH - 5, 9);
    const g = c.createLinearGradient(0, oy, 0, oy + PH);
    g.addColorStop(0, '#6bffe4'); g.addColorStop(1, '#10a58f');
    c.fillStyle = g; c.shadowColor = hex(COL.mint); c.shadowBlur = 12; c.fill(); c.shadowBlur = 0;
    rr(c, ox + 3, oy + 8, PW - 6, 7, 4);
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fill();
  });
  canvasTex(scene, 'eye', 8, 10, (c) => {
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(4, 5, 3.6, 4.6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#0b0e2e'; c.beginPath(); c.arc(5, 5.5, 2, 0, Math.PI * 2); c.fill();
  });

  // --- exit door
  canvasTex(scene, 'door', TILE, TILE, (c) => {
    rr(c, 6, 3, 28, 37, 12);
    const g = c.createLinearGradient(0, 0, 0, 40);
    g.addColorStop(0, '#0f4a38'); g.addColorStop(1, '#06241c');
    c.fillStyle = g; c.fill();
    glowStroke(c, COL.green, 2.5, 14);
    rr(c, 12, 10, 16, 30, 7);
    c.fillStyle = hex(COL.green, 0.28); c.fill();
    c.fillStyle = hex(COL.green); c.beginPath(); c.arc(27, 24, 1.8, 0, Math.PI * 2); c.fill();
  });

  // fake exit: nearly the same door, but the green is a touch sickly and the knob sits on the wrong side
  canvasTex(scene, 'door_fake', TILE, TILE, (c) => {
    rr(c, 6, 3, 28, 37, 12);
    const g = c.createLinearGradient(0, 0, 0, 40);
    g.addColorStop(0, '#2d4a14'); g.addColorStop(1, '#16240a');
    c.fillStyle = g; c.fill();
    glowStroke(c, 0xb6ff3a, 2.5, 10);
    rr(c, 12, 10, 16, 30, 7);
    c.fillStyle = hex(0xb6ff3a, 0.22); c.fill();
    c.fillStyle = hex(0xb6ff3a); c.beginPath(); c.arc(13, 24, 1.8, 0, Math.PI * 2); c.fill();
    c.strokeStyle = hex(0x0b0e2e, 0.9); c.lineWidth = 2;
    c.beginPath(); c.moveTo(6, 16); c.lineTo(11, 16); c.moveTo(29, 30); c.lineTo(34, 30); c.stroke();
  });

  // --- portals
  for (const [key, col] of [['portal_a', COL.cyan], ['portal_b', COL.magenta], ['portal_c', COL.yellow], ['portal_d', COL.green]] as const) {
    canvasTex(scene, key, TILE, TILE, (c) => {
      c.translate(20, 20);
      for (let i = 0; i < 3; i++) {
        c.beginPath(); c.ellipse(0, 0, 17 - i * 4.5, 17 - i * 4.5, 0, 0.3 + i, Math.PI * 1.6 + i);
        c.strokeStyle = hex(col, 0.95 - i * 0.2); c.lineWidth = 2.4 - i * 0.4;
        c.shadowColor = hex(col); c.shadowBlur = 10; c.stroke();
      }
      c.shadowBlur = 0;
    });
  }

  // --- zone decorations
  canvasTex(scene, 'chev', 28, 18, (c) => {
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(4, 14); c.lineTo(14, 4); c.lineTo(24, 14); c.stroke();
  });
  canvasTex(scene, 'swap', 36, 20, (c) => {
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(4, 6); c.lineTo(32, 6); c.moveTo(26, 1); c.lineTo(32, 6); c.lineTo(26, 11);
    c.moveTo(32, 15); c.lineTo(4, 15); c.moveTo(10, 10); c.lineTo(4, 15); c.lineTo(10, 20); c.stroke();
  });

  // --- touch buttons
  for (const dir of ['left', 'right', 'jump'] as const) {
    canvasTex(scene, `btn_${dir}`, 120, 120, (c) => {
      c.beginPath(); c.arc(60, 60, 54, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,255,255,0.10)'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3; c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath();
      if (dir === 'left') { c.moveTo(68, 36); c.lineTo(44, 60); c.lineTo(68, 84); }
      else if (dir === 'right') { c.moveTo(52, 36); c.lineTo(76, 60); c.lineTo(52, 84); }
      else { c.moveTo(36, 68); c.lineTo(60, 44); c.lineTo(84, 68); }
      c.stroke();
    });
  }
  canvasTex(scene, 'btn_small', 64, 64, (c) => {
    rr(c, 4, 4, 56, 56, 14);
    c.fillStyle = 'rgba(255,255,255,0.10)'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2.5; c.stroke();
  });
  canvasTex(scene, 'panel', 64, 64, (c) => {
    rr(c, 2, 2, 60, 60, 16);
    c.fillStyle = 'rgba(14,18,60,0.94)'; c.fill();
    glowStroke(c, COL.cyan, 2, 10);
  });
}
