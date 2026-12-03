// Runtime pixel art and bounded light textures; no image downloads or postprocessing.
import Phaser from 'phaser';
import { TILE, PW, PH, W, H } from './sim';
import { VISUAL } from './visuals';
import { drawCircuitBackdrop, makeDigitalTextures } from './digitalArt';

export const COL = {
  cyan: 0x62e6ff, mint: VISUAL.player, magenta: 0xff65ed, yellow: VISUAL.goal,
  green: 0x38ff9c, red: VISUAL.danger, purple: VISUAL.state, orange: 0xffa347,
  deep: 0x0b0e2e, panel: 0x141a45, panel2: 0x1a2260,
};

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  draw(tex.getContext());
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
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

/** Chapter atmosphere is baked once; collision art uses the shared digital palette. */
export function ensureBackdrop(scene: Phaser.Scene, key: string, p: { top: string; mid: string; bottom: string; glowA: string; glowB: string }, seed?: number): void {
  if (seed === undefined && scene.textures.exists(key)) return;
  canvasTex(scene, key, W, H, c => drawCircuitBackdrop(c, p, scene.textures.exists('concept-crystal') ? scene.textures.get('concept-crystal').getSourceImage() as HTMLImageElement : undefined, seed));
}

export function makeTextures(scene: Phaser.Scene): void {
  canvasTex(scene, 'glow', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  canvasTex(scene, 'spark', 10, 10, (c) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(5, 5, 4, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'square', 10, 10, (c) => { c.fillStyle = '#fff'; c.fillRect(1, 1, 8, 8); });
  // Small reusable light sprites supply bloom in both Canvas and WebGL, without postprocessing.
  canvasTex(scene, 'light_halo', 256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.12, 'rgba(255,255,255,0.38)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  });
  canvasTex(scene, 'light_flare', 256, 64, (c) => {
    c.scale(1, 0.25);
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, '#fff'); g.addColorStop(0.08, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  });
  canvasTex(scene, 'light_shaft', 192, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.1, 'rgba(255,255,255,0.38)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    for (let i = 0; i < 12; i++) {
      const spread = 20 + i * 6;
      c.globalAlpha = 0.085;
      c.beginPath(); c.moveTo(88, 0); c.lineTo(104, 0);
      c.lineTo(96 + spread, 384); c.lineTo(96 - spread, 384); c.closePath(); c.fill();
    }
  });
  canvasTex(scene, 'glint', 32, 32, (c) => {
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#fff'); g.addColorStop(0.2, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    c.beginPath(); c.moveTo(16, 2); c.lineTo(18, 14); c.lineTo(30, 16); c.lineTo(18, 18);
    c.lineTo(16, 30); c.lineTo(14, 18); c.lineTo(2, 16); c.lineTo(14, 14); c.closePath();
    c.fillStyle = '#fff'; c.fill();
  });
  canvasTex(scene, 'light_rays', 256, 256, (c) => {
    c.translate(128, 128);
    const g = c.createRadialGradient(0, 0, 8, 0, 0, 126);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.2, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g;
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5); c.beginPath(); c.moveTo(8, -1); c.lineTo(125, -14); c.lineTo(125, 14); c.closePath(); c.fill();
    }
  });
  canvasTex(scene, 'ripple', 96, 96, (c) => {
    c.beginPath(); c.arc(48, 48, 42, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(48, 48, 37, 0.15, 1.3);
    c.arc(48, 48, 37, Math.PI + 0.15, Math.PI + 1.3);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.stroke();
  });
  canvasTex(scene, 'contact', 64, 16, (c) => {
    c.scale(1, 0.25);
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });

  // --- hazards
  for (const [key, flip] of [['spike', false], ['spike_flip', true]] as const) {
    canvasTex(scene, key, TILE, TILE, (c) => {
      c.beginPath();
      if (!flip) { c.moveTo(6, 40); c.lineTo(20, 17); c.lineTo(34, 40); } else { c.moveTo(6, 0); c.lineTo(20, 23); c.lineTo(34, 0); }
      c.closePath();
      const g = c.createLinearGradient(0, 0, 0, 40);
      g.addColorStop(0, '#ffe1dc'); g.addColorStop(0.45, hex(COL.red)); g.addColorStop(1, '#6c203c');
      c.fillStyle = g; c.fill();
      glowStroke(c, COL.red, 2, 5);
      c.beginPath();
      if (!flip) { c.moveTo(20, 20); c.lineTo(20, 37); c.lineTo(31, 37); }
      else { c.moveTo(20, 20); c.lineTo(20, 3); c.lineTo(31, 3); }
      c.closePath(); c.fillStyle = 'rgba(45,7,28,0.4)'; c.fill();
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
    const metal = c.createLinearGradient(-18, -18, 18, 18);
    metal.addColorStop(0, '#ffd7d8'); metal.addColorStop(0.48, '#a64360'); metal.addColorStop(1, '#311b35');
    c.fillStyle = metal; c.fill(); glowStroke(c, COL.red, 1.5, 4);
    c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fillStyle = '#122039'; c.fill();
    c.strokeStyle = hex(COL.red); c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.arc(0, 0, 4, 0, Math.PI * 2); c.fillStyle = '#ffe9df'; c.fill();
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

  makeDigitalTextures(scene);
}
