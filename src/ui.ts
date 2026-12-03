import Phaser from 'phaser';
import { FONT } from './i18n';
import { audio } from './audio';

export function text(
  scene: Phaser.Scene, x: number, y: number, str: string, size: number,
  color = '#ffffff', glow?: string, bold = true,
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal', align: 'center',
  }).setOrigin(0.5);
  if (glow) t.setShadow(2, 2, '#171b35', 0, true, true);
  return t;
}

export interface Btn extends Phaser.GameObjects.Container { setLabel(s: string): void }

export function button(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string,
  onClick: () => void, color = 0x36e6ff, size = 26,
): Btn {
  const c = scene.add.container(x, y) as Btn;
  const g = scene.add.graphics();
  const draw = (hover: boolean) => {
    g.clear();
    g.fillStyle(0x11172e, 1).fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, h);
    g.fillStyle(hover ? 0x34334f : 0x232940, 1);
    g.fillRect(-w / 2 + 4, -h / 2, w - 8, h);
    g.fillRect(-w / 2, -h / 2 + 4, w, h - 8);
    g.fillStyle(color, hover ? 1 : 0.75).fillRect(-w / 2 + 4, -h / 2, w - 8, 2);
    g.fillStyle(color, 1).fillRect(-w / 2 + 10, -h / 2 + 10, 3, h - 20);
  };
  draw(false);
  const t = text(scene, 0, 0, label, size, '#f3f8ff');
  const fitLabel = () => t.setScale(Math.min(1, (w - 54) / Math.max(1, t.width)));
  fitLabel();
  c.add([g, t]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => { draw(true); c.setScale(1.04); });
  c.on('pointerout', () => { draw(false); c.setScale(1); });
  c.on('pointerdown', () => { audio.unlock(); audio.sfx('click'); onClick(); });
  c.setLabel = (s: string) => { t.setText(s); fitLabel(); };
  return c;
}

/** Small square icon button (pause / sound). draw() paints the icon on the given graphics. */
export function iconButton(
  scene: Phaser.Scene, x: number, y: number, draw: (g: Phaser.GameObjects.Graphics) => void, onClick: () => void,
): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const bg = scene.add.image(0, 0, 'btn_small');
  const g = scene.add.graphics();
  draw(g);
  c.add([bg, g]);
  c.setSize(64, 64);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => c.setScale(1.08));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerdown', () => { audio.unlock(); audio.sfx('click'); onClick(); });
  return c;
}

export function drawPauseIcon(g: Phaser.GameObjects.Graphics): void {
  g.clear();
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(-11, -13, 8, 26, 2);
  g.fillRoundedRect(3, -13, 8, 26, 2);
}

/** Small video-camera glyph on the left of a button: Poki wants rewarded-ad buttons to carry a video icon. */
export function addVideoIcon(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, btnWidth: number): void {
  const g = scene.add.graphics();
  const x = -btnWidth / 2 + 26;
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(x - 12, -8, 17, 16, 3);
  g.fillTriangle(x + 7, -3, x + 14, -8, x + 14, 8);
  g.fillTriangle(x + 7, 3, x + 14, 8, x + 7, -3);
  btn.add(g);
}

/** 2x2 grid: back to the level select. */
export function drawMenuIcon(g: Phaser.GameObjects.Graphics): void {
  g.clear();
  g.fillStyle(0xffffff, 1);
  for (const [x, y] of [[-12, -12], [2, -12], [-12, 2], [2, 2]]) g.fillRoundedRect(x, y, 10, 10, 2);
}

export function drawSoundIcon(g: Phaser.GameObjects.Graphics, muted: boolean): void {
  g.clear();
  g.fillStyle(0xffffff, 1);
  g.fillRect(-14, -6, 8, 12);
  g.fillTriangle(-6, -6, 6, -15, 6, 15);
  g.fillTriangle(-6, 6, 6, 15, -6, -6);
  g.lineStyle(3, 0xffffff, 1);
  if (!muted) {
    g.beginPath(); g.arc(6, 0, 9, -0.9, 0.9); g.strokePath();
    g.beginPath(); g.arc(6, 0, 15, -0.9, 0.9); g.strokePath();
  } else {
    g.lineStyle(4, 0xff4d5e, 1);
    g.lineBetween(-15, -15, 15, 15);
  }
}
