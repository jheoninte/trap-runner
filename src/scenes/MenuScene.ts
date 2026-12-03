import Phaser from 'phaser';
import { LEVELS } from '../levels';
import { W, H } from '../sim';
import { t, lang, FONT, type Key } from '../i18n';
import { CHAPTERS, chapterOf } from '../chapters';
import { LANG_LABEL } from '../langs';
import { save } from '../save';
import { audio } from '../audio';
import { platform } from '../platform';
import { text, button, iconButton, drawSettingsIcon, removeAdsButton, drawLockIcon } from '../ui';
import { showLanguages, showSettings, showRemoveAds } from '../settings';
import { COL } from '../art';
import { fullBleed } from '../fullBleed';
import { purchases } from '../mobile/purchases';

export class MenuScene extends Phaser.Scene {
  private sel = 0;
  private starting = false;
  private cards: Phaser.GameObjects.Container[] = [];

  constructor() { super('Menu'); }

  create(): void {
    this.starting = false;
    this.cards = [];
    this.sel = Math.min(save.unlocked, LEVELS.length - 1);
    platform.gameplayStop();

    const cover = fullBleed(this);
    cover(this.add.image(W / 2, H / 2, 'bg'));
    const grid = this.add.tileSprite(W / 2, H / 2, W, H, 'grid').setAlpha(0.8);
    this.tweens.add({ targets: grid, tilePositionX: 160, tilePositionY: 80, duration: 8000, repeat: -1 });
    this.floaters();

    const uiUnit = Math.max(1, this.scale.gameSize.width / this.game.canvas.getBoundingClientRect().width);
    const titleY = Math.max(112, 64 * uiUnit + 34);
    const heading = text(this, W / 2, titleY, t('title'), 60, '#fff4d0', '#191e36');
    if (heading.width > 880) heading.setScale(880 / heading.width);
    text(this, W / 2, titleY + 50, t('tagline'), 24, '#e2c2ef', undefined, false);

    // little mascot bouncing next to the title
    const mascotY = titleY + 22;
    const mascot = this.add.image(W / 2 - 440, mascotY, 'player').setScale(1.5);
    this.tweens.add({ targets: mascot, y: mascotY - 16, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    const eyeL = this.add.image(mascot.x - 9, mascot.y + 4.5, 'eye').setScale(1.5);
    const eyeR = this.add.image(mascot.x + 9, mascot.y + 4.5, 'eye').setScale(1.5);
    this.tweens.add({ targets: [eyeL, eyeR], y: mascotY - 11.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    const smile = this.add.image(mascot.x, mascot.y + 16.5, 'mouth').setScale(1.5);
    this.tweens.add({ targets: smile, y: mascotY + 0.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });

    // one row of five levels per chapter; a chapter label sits above each row
    const gap = 20, perRow = 5, cw = 196, ch = 84;
    const rows = Math.ceil(LEVELS.length / perRow);
    const rowX0 = W / 2 - ((perRow - 1) * (cw + gap)) / 2;
    for (let r = 0; r < rows; r++) {
      const accent = CHAPTERS[Math.min(r, CHAPTERS.length - 1)].accent;
      const key = `chapter${Math.min(r, CHAPTERS.length - 1) + 1}` as Key;
      text(this, rowX0 - cw / 2, 236 + r * 112, `${r + 1}  ·  ${t(key)}`, 20, '#' + accent.toString(16).padStart(6, '0'), undefined, true).setOrigin(0, 0.5);
    }
    LEVELS.forEach((lv, i) => {
      this.card(rowX0 + (i % perRow) * (cw + gap), 296 + Math.floor(i / perRow) * 112, cw, ch, i, lv.name[lang]);
    });

    const settings = iconButton(this, W - 50, 50, drawSettingsIcon, () => showSettings(this));
    settings.setName('home-settings').setDepth(5);
    settings.setPosition(W - 36 * uiUnit, 36 * uiUnit).setScale(0.75 * uiUnit);
    this.langButton(uiUnit);
    const shop = removeAdsButton(this, 46 * uiUnit, 46 * uiUnit, 72 * uiUnit,
      () => showRemoveAds(this, refreshShop));
    shop.setName('home-remove-ads').setDepth(5);
    const refreshShop = () => { if (shop.active) shop.setAlpha(purchases.owned ? 0.55 : 1); };
    void purchases.init().then(() => { if (this.scene.isActive()) refreshShop(); });

    this.highlight();
    audio.playTrack('menu');
    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => { if (!this.starting) showSettings(this); });
    kb.on('keydown-LEFT', () => this.move(-1));
    kb.on('keydown-A', () => this.move(-1));
    kb.on('keydown-RIGHT', () => this.move(1));
    kb.on('keydown-D', () => this.move(1));
    kb.on('keydown-UP', () => this.move(-5));
    kb.on('keydown-W', () => this.move(-5));
    kb.on('keydown-DOWN', () => this.move(5));
    kb.on('keydown-S', () => this.move(5));
    kb.on('keydown-ENTER', () => void this.start(this.sel));
    kb.on('keydown-SPACE', () => void this.start(this.sel));
    this.input.once('pointerdown', () => audio.unlock());
    kb.once('keydown', () => audio.unlock());

    cover(this.add.image(W / 2, H / 2, 'vignette').setDepth(20));
  }

  private langButton(unit: number): void {
    const b = button(this, W - 128 * unit, 36 * unit, 112 * unit, 48 * unit, LANG_LABEL[lang], () => {
      showLanguages(this, () => this.scene.restart());
    }, COL.magenta, 18 * unit);
    b.setName('home-language').setDepth(5);
  }

  private floaters(): void {
    for (let i = 0; i < 14; i++) {
      const x = Phaser.Math.Between(0, W), y = Phaser.Math.Between(0, H);
      const col = [COL.cyan, COL.magenta, COL.yellow, COL.purple][i % 4];
      const s = this.add.image(x, y, 'square').setTint(col).setAlpha(0.2).setScale(0.5);
      this.tweens.add({
        targets: s, x: x + 80,
        alpha: 0.05, duration: Phaser.Math.Between(4000, 8000), yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }
  }

  private card(x: number, y: number, w: number, h: number, i: number, name: string): void {
    const locked = i > save.unlocked;
    const c = this.add.container(x, y).setName(`level-card-${i + 1}`).setData('locked', locked);
    const g = this.add.graphics();
    const col = locked ? 0x9d7fa5 : CHAPTERS[chapterOf(i)].accent;
    g.fillStyle(locked ? 0x302238 : 0x172b43, 0.98).fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle(col, locked ? 0.65 : 1).fillRect(-w / 2, -h / 2, w, 3);
    g.fillStyle(col, locked ? 0.12 : 0.14).fillRect(-w / 2, -h / 2 + 3, 60, h - 3);
    c.add(g);
    c.add(text(this, -w / 2 + 34, 0, String(i + 1), 40, locked ? '#c7adce' : '#ffffff', locked ? undefined : '#' + col.toString(16).padStart(6, '0')));
    if (locked) {
      const lock = this.add.graphics().setPosition(20, 0).setName('stage-lock');
      drawLockIcon(lock); c.add(lock);
    } else {
      const label = text(this, 20, -8, name, 18, '#ffffff');
      const maxW = w - 86;
      if (label.width > maxW) label.setScale(maxW / label.width);
      c.add(label);
      const best = save.bestDeaths[i];
      const line = best !== undefined ? `${best} ${t('deaths')}` : '';
      c.add(this.add.text(20, 22, line, { fontFamily: FONT, fontSize: '14px', color: '#9fb4ff' }).setOrigin(0.5));
    }
    c.setSize(w, h);
    if (!locked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { this.sel = i; this.highlight(); });
      c.on('pointerdown', () => void this.start(i));
    }
    this.cards.push(c);
  }

  private move(d: number): void {
    const n = Phaser.Math.Clamp(this.sel + d, 0, Math.min(save.unlocked, LEVELS.length - 1));
    if (n !== this.sel) { this.sel = n; audio.unlock(); audio.sfx('click'); this.highlight(); }
  }

  private highlight(): void {
    this.cards.forEach((c, i) => {
      this.tweens.add({ targets: c, scale: i === this.sel ? 1.07 : 1, duration: 120 });
    });
  }

  private async start(i: number): Promise<void> {
    if (this.starting || i > save.unlocked) return;
    this.starting = true;
    audio.unlock();
    audio.sfx('click');
    await platform.commercialBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    this.scene.start('Game', { index: i });
  }
}
