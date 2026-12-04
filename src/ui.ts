import Phaser from 'phaser';
import { lang } from './i18n';
import { fontStack, TYPE, type TextRole } from './typography';
import { audio } from './audio';

export function text(
  scene: Phaser.Scene, x: number, y: number, str: string, size: number,
  color = '#ffffff', glow?: string, bold = true,
  role: TextRole = bold && size >= 40 ? 'heading' : 'info',
): Phaser.GameObjects.Text {
  const display = role === 'heading' || role === 'emphasis';
  const t = scene.add.text(x, y, str, {
    fontFamily: fontStack(lang, role),
    fontSize: `${size}px`, color, fontStyle: display ? TYPE.displayWeight : TYPE.infoWeight, align: 'center',
    padding: { x: 4, y: Math.ceil(size * 0.18) },
    stroke: TYPE.ink, strokeThickness: glow ? TYPE.outline(size) : 0,
  }).setOrigin(0.5).setResolution(Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
  t.setData('text-role', role);
  if (glow) t.setShadow(0, Math.max(1, size / 24), TYPE.ink, 0, false, true);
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
  const t = text(scene, 0, 0, label, size, primary ? '#05281e' : '#f3f8ff', undefined, true, 'emphasis');
  c.setName(label);
  const fitLabel = () => t.setScale(Math.min(1, (w - 54) / Math.max(1, t.width), (h - 12) / Math.max(1, t.height)));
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
  let pressed: number | null = null;
  c.on('pointerout', (p: Phaser.Input.Pointer) => { if (pressed === p.id) pressed = null; bg.clearTint(); });
  c.on('pointerdown', (p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
    event.stopPropagation();
    if (pressed === null) pressed = p.id;
    audio.unlock();
  });
  c.on('pointerup', (p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
    event.stopPropagation();
    if (pressed !== p.id) return;
    pressed = null; bg.clearTint();
    // A slide from the movement deck or a cancelled gesture cannot activate a HUD action.
    if (p.getDistance() > 18 || p.getDuration() > 1000) return;
    audio.unlock(); audio.sfx('click'); onClick();
  });
  c.on('pointerupoutside', (p: Phaser.Input.Pointer) => { if (pressed === p.id) pressed = null; bg.clearTint(); });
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

/** A recorded video clip, with no advertising label. */
export function addVideoIcon(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, btnWidth: number): void {
  addMediaIcon(scene, btn, btnWidth, 'video-clip-icon');
}

/** Only rewarded-ad actions display the ADS/play badge. */
export function addRewardedAdIcon(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, btnWidth: number): void {
  addMediaIcon(scene, btn, btnWidth, 'rewarded-ad-icon');
}

function addMediaIcon(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, btnWidth: number, texture: string): void {
  btn.getByName('video-icon')?.destroy();
  const label = btn.list.find(child => child instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
  const gap = 16, iconWidth = Math.min(48, btn.height - 16);
  if (label) {
    label.setScale(Math.min(label.scaleX, (btnWidth - 64 - iconWidth - gap) / Math.max(1, label.width)));
    label.x = (iconWidth + gap) / 2;
  }
  const x = -((label?.displayWidth ?? 0) + gap) / 2;
  btn.add(scene.add.image(x, 0, texture).setDisplaySize(iconWidth, iconWidth).setName('video-icon'));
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
