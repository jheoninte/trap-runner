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
  onClick: () => void, color = 0x36e6ff, size = 26, primary = false,
): Btn {
  const c = scene.add.container(x, y) as Btn;
  const g = scene.add.graphics();
  const draw = (hover: boolean) => {
    g.clear();
    g.fillStyle(0x11172e, 1).fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, h);
    g.fillStyle(primary ? (hover ? 0x70ffbd : color) : (hover ? 0x34334f : 0x232940), 1);
    g.fillRect(-w / 2 + 4, -h / 2, w - 8, h);
    g.fillRect(-w / 2, -h / 2 + 4, w, h - 8);
    g.fillStyle(color, hover ? 1 : 0.75).fillRect(-w / 2 + 4, -h / 2, w - 8, 2);
    g.fillStyle(color, 1).fillRect(-w / 2 + 10, -h / 2 + 10, 3, h - 20);
  };
  draw(false);
  const t = text(scene, 0, 0, label, size, primary ? '#05281e' : '#f3f8ff');
  c.setName(label);
  const fitLabel = () => t.setScale(Math.min(1, (w - 54) / Math.max(1, t.width)));
  fitLabel();
  c.add([g, t]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => { draw(true); c.setScale(1.04); });
  c.on('pointerout', () => { draw(false); c.setScale(1); });
  c.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
    event.stopPropagation(); audio.unlock(); audio.sfx('click'); onClick();
  });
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
  c.on('pointerover', () => bg.setTint(0xbceeff));
  c.on('pointerout', () => bg.clearTint());
  c.on('pointerdown', () => { audio.unlock(); audio.sfx('click'); onClick(); });
  return c;
}

export function drawPauseIcon(g: Phaser.GameObjects.Graphics): void {
  g.clear();
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(-11, -13, 8, 26, 2);
  g.fillRoundedRect(3, -13, 8, 26, 2);
}

/** Compact vector padlock; its silhouette stays clear when level cards shrink. */
export function drawLockIcon(g: Phaser.GameObjects.Graphics, color = 0xd9bce1): void {
  g.clear().lineStyle(3, color);
  g.beginPath(); g.arc(0, -4, 8, Math.PI, Math.PI * 2); g.strokePath();
  g.fillStyle(color).fillRoundedRect(-12, -4, 24, 21, 3);
  g.fillStyle(0x302238).fillCircle(0, 4, 2.5).fillRect(-1.5, 5, 3, 6);
}

/** Center the video icon and label together as one group, with a comfortable gap. */
export function addVideoIcon(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, btnWidth: number): void {
  const label = btn.list.find(child => child instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
  const gap = 16, iconWidth = 28;
  if (label) {
    label.setScale(Math.min(label.scaleX, (btnWidth - 72 - iconWidth - gap) / Math.max(1, label.width)));
    label.x = (iconWidth + gap) / 2;
  }
  const g = scene.add.graphics();
  g.setName('video-icon');
  const x = -(label?.displayWidth ?? 0) / 2 - gap / 2;
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(x - 12, -8, 17, 16, 3);
  g.fillTriangle(x + 7, -3, x + 14, -8, x + 14, 8);
  g.fillTriangle(x + 7, 3, x + 14, 8, x + 7, -3);
  btn.add(g);
}

/** Illustrated, localized-through-accessible-label shop entry. */
export function removeAdsButton(scene: Phaser.Scene, x: number, y: number, size: number, action: () => void): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y).setSize(size, size).setInteractive({ useHandCursor: true });
  const art = scene.add.image(0, 0, 'remove-ads-badge').setDisplaySize(size, size);
  c.add(art);
  c.on('pointerover', () => art.setAlpha(0.85));
  c.on('pointerout', () => art.setAlpha(1));
  c.on('pointerdown', () => { audio.unlock(); audio.sfx('click'); action(); });
  return c;
}

/** Gear drawn in the same vector stroke family as the sound/pause icons. */
export function drawSettingsIcon(g: Phaser.GameObjects.Graphics): void {
  g.clear().lineStyle(3, 0xffffff).strokeCircle(0, 0, 11).strokeCircle(0, 0, 4);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    g.lineBetween(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * 17, Math.sin(a) * 17);
  }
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
