import Phaser from 'phaser';
import { LEVELS } from '../levels';
import { W, H } from '../sim';
import { t, lang, cycleLang, FONT, type Key } from '../i18n';
import { CHAPTERS, chapterOf } from '../chapters';
import { LANG_LABEL } from '../langs';
import { save } from '../save';
import { audio } from '../audio';
import { platform } from '../platform';
import { text, button, iconButton, drawSoundIcon } from '../ui';
import { COL } from '../art';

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

    this.add.image(W / 2, H / 2, 'bg');
    const grid = this.add.tileSprite(W / 2, H / 2, W, H, 'grid').setAlpha(0.8);
    this.tweens.add({ targets: grid, tilePositionX: 160, tilePositionY: 80, duration: 8000, repeat: -1 });
    this.floaters();

    text(this, W / 2, 112, t('title'), 72, '#fff4d0', '#191e36');
    text(this, W / 2, 178, t('tagline'), 24, '#e2c2ef', undefined, false);

    // little mascot bouncing next to the title
    const mascot = this.add.image(W / 2 - 440, 120, 'player').setScale(1.5);
    this.tweens.add({ targets: mascot, y: 96, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    const eyeL = this.add.image(mascot.x - 9, mascot.y + 4.5, 'eye').setScale(1.5);
    const eyeR = this.add.image(mascot.x + 9, mascot.y + 4.5, 'eye').setScale(1.5);
    this.tweens.add({ targets: [eyeL, eyeR], y: 100.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    const smile = this.add.image(mascot.x, mascot.y + 16.5, 'mouth').setScale(1.5);
    this.tweens.add({ targets: smile, y: 112.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });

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

    this.add.rectangle(W / 2, 696, 1120, 32, 0x1b203e, 0.94);
    text(this, W / 2, 696, t('controls'), 18, '#e4d9f6', undefined, false);

    const refreshSound = (g: Phaser.GameObjects.Graphics) => drawSoundIcon(g, audio.muted);
    const snd = iconButton(this, W - 50, 50, refreshSound, () => { audio.setMuted(!audio.muted); this.scene.restart(); });
    snd.setDepth(5);
    this.langButton();
    iconButton(this, 50, 50, g => {
      g.lineStyle(4, 0xffffff).lineBetween(13, 0, -12, 0);
      g.lineBetween(-12, 0, -2, -10).lineBetween(-12, 0, -2, 10);
    }, () => { if (!this.starting) this.scene.start('Title'); }).setDepth(5);

    this.highlight();
    audio.playTrack('menu');
    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => { if (!this.starting) this.scene.start('Title'); });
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

    this.add.image(W / 2, H / 2, 'vignette').setDepth(20);
  }

  private langButton(): void {
    const b = button(this, W - 170, 50, 104, 50, LANG_LABEL[lang], () => {
      cycleLang();
      this.scene.restart();
    }, COL.magenta, 22);
    b.setDepth(5);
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
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const col = locked ? 0x59608f : CHAPTERS[chapterOf(i)].accent;
    g.fillStyle(0x1b203e, 0.96).fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle(col, locked ? 0.35 : 1).fillRect(-w / 2, -h / 2, w, 3);
    g.fillStyle(col, locked ? 0.06 : 0.14).fillRect(-w / 2, -h / 2 + 3, 60, h - 3);
    c.add(g);
    c.add(text(this, -w / 2 + 34, 0, String(i + 1), 40, locked ? '#9690b0' : '#ffffff', locked ? undefined : '#' + col.toString(16).padStart(6, '0')));
    const label = text(this, 20, -8, locked ? t('locked') : name, 18, locked ? '#9690b0' : '#ffffff');
    const maxW = w - 86;
    if (label.width > maxW) label.setScale(maxW / label.width); // long names (de/ru/fr) shrink to fit the card
    c.add(label);
    if (!locked) {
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
