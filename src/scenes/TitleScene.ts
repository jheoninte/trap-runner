import Phaser from 'phaser';
import { W, H } from '../sim';
import { audio } from '../audio';
import { platform } from '../platform';
import { t, lang } from '../i18n';
import { text } from '../ui';
import { startup } from './BootScene';
import { titleLogo } from '../titleArt';
import { fullBleed } from '../fullBleed';
import { distribution } from '../distribution/profile';

/** Illustrated loading cover; finishes automatically at the home screen. */
export class TitleScene extends Phaser.Scene {

  constructor() { super('Title'); }

  create(): void {
    this.input.enabled = false;
    platform.gameplayStop();
    this.cameras.main.setBackgroundColor('#080b27');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cover = fullBleed(this);

    if (this.textures.exists('title-chamber')) {
      const background = this.illustration(W / 2, H / 2, 'title-chamber');
      cover(background);
    } else {
      // A failed artwork download must never prevent starting the game.
      cover(this.add.image(W / 2, H / 2, 'bg'));
    }
    cover(this.add.image(W / 2, H / 2, 'vignette').setTint(0x05081b).setAlpha(0.22));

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
    cover(this.add.image(W / 2, H / 2, 'title-vignette'));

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
    const loading = text(this, 770, 492, t('loading'), 20, '#c3e4ef').setName('loading-label');
    const percent = text(this, 770, 566, '0%', 18, '#62efff');
    this.add.rectangle(770, 534, 384, 14, 0x142b46).setStrokeStyle(1, 0x496780);
    const fill = this.add.rectangle(580, 534, 0, 8, 0x62efff).setOrigin(0, 0.5).setName('title-progress');
    text(this, W / 2, H - 28, distribution.channel === 'line'
      ? '© COMINO Inc. All rights reserved.'
      : 'Interest LLC. & Comino Inc. All Rights Reserved.', 18, '#d3ddec', undefined, false)
      .setName('title-copyright');
    const progress = { value: 0 };
    this.tweens.add({ targets: progress, value: 0.9, duration: reducedMotion ? 350 : 1300, ease: 'Sine.easeOut',
      onUpdate: () => { fill.width = 380 * progress.value; percent.setText(`${Math.round(progress.value * 100)}%`); },
      onComplete: () => {
        void startup.ready.then(async () => {
          if (!this.scene.isActive()) return;
          await platform.appOpenBreak(() => audio.setSuspended(true),
            () => audio.setSuspended(false), () => this.scene.isActive());
          if (!this.scene.isActive()) return;
          this.tweens.add({ targets: progress, value: 1, duration: reducedMotion ? 80 : 220,
            onUpdate: () => { fill.width = 380 * progress.value; percent.setText(`${Math.round(progress.value * 100)}%`); },
            onComplete: () => this.time.delayedCall(180, () => this.scene.start('Menu')) });
        });
      },
    });
    loading.setAlpha(0.9);
    if (!reducedMotion) this.cameras.main.fadeIn(300, 5, 8, 27);
  }

  private illustration(x: number, y: number, key: string): Phaser.GameObjects.Image {
    this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    return this.add.image(x, y, key);
  }

}
