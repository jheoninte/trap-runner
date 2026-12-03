import Phaser from 'phaser';
import { W, H } from '../sim';
import { LEVELS } from '../levels';
import { save } from '../save';
import { audio } from '../audio';
import { platform } from '../platform';
import { t, lang, cycleLang } from '../i18n';
import { LANG_LABEL } from '../langs';
import { text, button, iconButton, drawSoundIcon } from '../ui';

/** Illustrated front cover. Level selection remains a separate, quieter screen. */
export class TitleScene extends Phaser.Scene {
  private leaving = false;
  private selected = 0;
  private actions: Phaser.GameObjects.Container[] = [];

  constructor() { super('Title'); }

  create(): void {
    this.leaving = false;
    this.selected = 0;
    this.actions = [];
    this.input.enabled = true;
    platform.gameplayStop();
    this.cameras.main.setBackgroundColor('#080b27');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (this.textures.exists('title-key-art')) {
      this.textures.get('title-key-art').setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.add.image(W / 2, H / 2, 'title-key-art').setDisplaySize(W, H);
    } else {
      // A failed cover download must never prevent starting the game.
      this.add.image(W / 2, H / 2, 'bg');
      text(this, W / 2, 138, 'NEON TRICKSTER', 80, '#79f7ff');
      this.add.image(W / 2, 365, 'player').setScale(4);
    }

    // Local glows reinforce the painted exit and laser without washing out the cover.
    if (!reducedMotion) {
      for (const [x, y, tint, scale] of [[1140, 338, 0x52ff97, 1.8], [943, 433, 0xff507d, 0.7]]) {
        const halo = this.add.image(x, y, 'light_halo').setTint(tint)
          .setScale(scale).setAlpha(0.13).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: halo, alpha: 0.34, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      for (let i = 0; i < 20; i++) {
        const x = 50 + ((i * 193) % 1180), y = 282 + ((i * 71) % 390);
        const mote = this.add.image(x, y, 'spark').setTint(i % 3 ? 0x74eeff : 0xff81d5)
          .setScale(0.12 + (i % 3) * 0.09).setAlpha(0);
        this.tweens.add({ targets: mote, x: x + 26, y: y - 70, alpha: { from: 0.65, to: 0 },
          duration: 2400 + i * 87, delay: i * 140, repeat: -1, ease: 'Sine.easeOut' });
      }
    }

    if (!this.textures.exists('title-scrim')) {
      const tex = this.textures.createCanvas('title-scrim', W, 240)!;
      const ctx = tex.getContext();
      const gradient = ctx.createLinearGradient(0, 0, 0, 240);
      gradient.addColorStop(0, 'rgba(5,8,27,0)');
      gradient.addColorStop(0.4, 'rgba(5,8,27,0.72)');
      gradient.addColorStop(1, 'rgba(5,8,27,0.98)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, 240);
      tex.refresh();
    }
    this.add.image(W / 2, H - 120, 'title-scrim');

    const tagline = text(this, W / 2, 550, t('tagline'), 21, '#e8e5ff');
    if (tagline.width > 750) tagline.setScale(750 / tagline.width);
    const continuing = save.unlocked > 0 || Object.keys(save.bestTime).length > 0;
    this.action(604, continuing ? t('resume') : t('play'), 0, true);
    this.action(670, t('levelSelect'), 1, false);

    let sound!: Phaser.GameObjects.Graphics;
    const snd = iconButton(this, W - 48, 39, g => {
      sound = g;
      drawSoundIcon(g, audio.muted);
    }, () => {
      if (this.leaving) return;
      audio.setMuted(!audio.muted);
      drawSoundIcon(sound, audio.muted);
    });
    snd.setScale(0.8);
    button(this, W - 145, 39, 104, 46, LANG_LABEL[lang], () => {
      if (this.leaving) return;
      cycleLang();
      this.scene.restart();
    }, 0x62efff, 18);

    const kb = this.input.keyboard;
    kb?.on('keydown-UP', () => this.focus(0));
    kb?.on('keydown-DOWN', () => this.focus(1));
    kb?.on('keydown-TAB', (event: KeyboardEvent) => { event.preventDefault(); this.focus(1 - this.selected); });
    kb?.on('keydown-ENTER', () => this.open(this.selected));
    kb?.on('keydown-SPACE', () => this.open(this.selected));
    this.input.once('pointerdown', () => audio.unlock());
    kb?.once('keydown', () => audio.unlock());
    audio.playTrack('menu');
    if (!reducedMotion) this.cameras.main.fadeIn(420, 5, 8, 27);
  }

  private action(y: number, label: string, index: number, primary: boolean): void {
    const w = primary ? 338 : 250, h = primary ? 70 : 44;
    const c = this.add.container(W / 2, y);
    const g = this.add.graphics();
    const paint = (focused: boolean) => {
      g.clear();
      if (primary) {
        g.fillStyle(0x1ce7f0, focused ? 0.16 : 0.07).fillRoundedRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 14);
        g.fillStyle(0x092333).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 8);
        g.fillStyle(focused ? 0xb8ffff : 0x69f4f5).fillRoundedRect(-w / 2, -h / 2, w, h, 8);
        g.lineStyle(2, 0xe6ffff, 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
        g.fillStyle(0x082a40).fillTriangle(-w / 2 + 27, -10, -w / 2 + 27, 10, -w / 2 + 42, 0);
      } else {
        g.fillStyle(focused ? 0x243352 : 0x10172e, 0.95).fillRoundedRect(-w / 2, -h / 2, w, h, 6);
        g.lineStyle(1, focused ? 0x87edff : 0x596787).strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
      }
    };
    c.add(g);
    const title = text(this, primary ? 12 : 0, 0, label, primary ? 29 : 19, primary ? '#092337' : '#e4efff');
    const maxWidth = w - (primary ? 104 : 30);
    if (title.width > maxWidth) title.setScale(maxWidth / title.width);
    c.add(title).setSize(w, h).setInteractive({ useHandCursor: true });
    c.setData('paint', paint);
    c.on('pointerover', () => this.focus(index));
    c.on('pointerout', () => this.focus(0));
    c.on('pointerdown', () => this.open(index));
    this.actions.push(c);
    paint(index === this.selected);
  }

  private focus(index: number): void {
    if (this.leaving) return;
    this.selected = index;
    this.actions.forEach((c, i) => c.getData('paint')(i === index));
  }

  private open(index: number): void {
    if (this.leaving) return;
    this.leaving = true;
    audio.unlock();
    audio.sfx('click');
    this.input.enabled = false;
    const next = () => index === 1 ? this.scene.start('Menu')
      : this.scene.start('Game', { index: Math.min(save.unlocked, LEVELS.length - 1) });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { next(); return; }
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, next);
    this.cameras.main.fadeOut(220, 5, 8, 27);
  }
}
