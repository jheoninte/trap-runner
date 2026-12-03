import Phaser from 'phaser';
import { W, H } from '../sim';
import { LEVELS } from '../levels';
import { save } from '../save';
import { audio } from '../audio';
import { platform } from '../platform';
import { t, lang, cycleLang } from '../i18n';
import { LANG_LABEL } from '../langs';
import { text, button, iconButton, drawSoundIcon } from '../ui';
import { titleLogo } from '../titleArt';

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

    if (this.textures.exists('title-chamber')) {
      const background = this.illustration(W / 2, H / 2, 'title-chamber');
      background.setScale(Math.max(W / background.width, H / background.height));
    } else {
      // A failed artwork download must never prevent starting the game.
      this.add.image(W / 2, H / 2, 'bg');
    }
    this.add.rectangle(W / 2, H / 2, W, H, 0x05081b, 0.22);

    // A quiet central panel separates the live menu from the illustrated hazards.
    if (!this.textures.exists('title-vignette')) {
      const tex = this.textures.createCanvas('title-vignette', W, H)!;
      const ctx = tex.getContext();
      const shade = ctx.createRadialGradient(720, 430, 80, 720, 430, 700);
      shade.addColorStop(0, 'rgba(5,8,27,0.8)');
      shade.addColorStop(0.6, 'rgba(5,8,27,0.35)');
      shade.addColorStop(1, 'rgba(5,8,27,0.55)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, H);
      tex.refresh();
    }
    this.add.image(W / 2, H / 2, 'title-vignette');

    const requestedLogo = titleLogo(lang);
    const logoKey = this.textures.exists(requestedLogo) ? requestedLogo : 'title-logo-en';
    if (this.textures.exists(logoKey)) {
      const logo = this.illustration(W / 2, 221, logoKey).setName('localized-title-logo');
      logo.setScale(Math.min(960 / logo.width, 306 / logo.height));
    } else {
      const logo = text(this, W / 2, 221, 'NEON TRICKSTER', 80, '#79f7ff');
      logo.setScale(Math.min(1, 960 / logo.width));
    }

    if (this.textures.exists('title-robot')) {
      const robot = this.illustration(314, 531, 'title-robot');
      robot.setScale(Math.min(350 / robot.width, 280 / robot.height));
      if (!reducedMotion) this.tweens.add({ targets: robot, y: 521, duration: 2200,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } else {
      this.add.image(314, 531, 'player').setScale(4);
    }

    // Local exit light and peripheral motes leave the logo and labels crisp.
    if (!reducedMotion) {
      for (const [x, y, tint, scale] of [[1160, 344, 0x52ff97, 1.2], [100, 570, 0xff507d, 0.7]]) {
        const halo = this.add.image(x, y, 'light_halo').setTint(tint)
          .setScale(scale).setAlpha(0.13).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: halo, alpha: 0.34, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      for (let i = 0; i < 14; i++) {
        const x = i % 2 ? 1050 + ((i * 37) % 180) : 30 + ((i * 47) % 170);
        const y = 200 + ((i * 71) % 460);
        const mote = this.add.image(x, y, 'spark').setTint(i % 3 ? 0x74eeff : 0xff81d5)
          .setScale(0.12 + (i % 3) * 0.09).setAlpha(0);
        this.tweens.add({ targets: mote, x: x + 26, y: y - 70, alpha: { from: 0.65, to: 0 },
          duration: 2400 + i * 87, delay: i * 140, repeat: -1, ease: 'Sine.easeOut' });
      }
    }

    const tagline = text(this, 770, 416, t('tagline'), 22, '#d7e4ff');
    if (tagline.width > 450) tagline.setScale(450 / tagline.width);
    const continuing = save.unlocked > 0 || Object.keys(save.bestTime).length > 0;
    this.action(493, continuing ? t('resume') : t('play'), 0, true);
    this.action(587, t('levelSelect'), 1, false);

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
    }, 0x62efff, 18).setName('title-language');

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

  private illustration(x: number, y: number, key: string): Phaser.GameObjects.Image {
    this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    return this.add.image(x, y, key);
  }

  private action(y: number, label: string, index: number, primary: boolean): void {
    const w = primary ? 384 : 330, h = primary ? 78 : 58;
    const c = this.add.container(770, y).setName(primary ? 'title-play' : 'title-levels');
    const g = this.add.graphics();
    const paint = (focused: boolean) => {
      g.clear();
      const color = primary ? 0xff42ec : 0x62efff;
      // Layered strokes give a neon tube edge without a costly full-screen bloom.
      for (const [thickness, alpha] of [[18, 0.035], [10, 0.07], [5, 0.16]]) {
        g.lineStyle(thickness, color, focused ? alpha * 2 : alpha)
          .strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
      }
      g.fillStyle(primary ? 0x220e35 : 0x071b35, 0.96)
        .fillRoundedRect(-w / 2, -h / 2, w, h, 18);
      g.lineStyle(focused ? 3 : 2, color, focused ? 1 : 0.65)
        .strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
      if (primary) {
        g.lineStyle(1, 0xffd5fb, focused ? 1 : 0.4)
          .strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 15);
        g.fillStyle(0xffe653).fillTriangle(-w / 2 + 34, -14, -w / 2 + 34, 14, -w / 2 + 55, 0);
      } else {
        for (const [x, y] of [[-w / 2 + 30, -9], [-w / 2 + 42, -9],
          [-w / 2 + 30, 3], [-w / 2 + 42, 3]]) {
          g.fillStyle(0x9cf5ff).fillRoundedRect(x, y, 9, 9, 2);
        }
      }
    };
    c.add(g);
    const title = text(this, 16, 0, label, primary ? 31 : 23, primary ? '#ffe75c' : '#e4faff');
    const maxWidth = w - 104;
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
