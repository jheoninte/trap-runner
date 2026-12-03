import Phaser from 'phaser';
import { makeTextures } from '../art';
import { platform } from '../platform';
import { W, H } from '../sim';
import { text } from '../ui';
import { t, hydrateLanguage } from '../i18n';
import { audio } from '../audio';
import { save } from '../save';
import { LEVELS } from '../levels';
import { VISUAL } from '../visuals';
import { TITLE_ART } from '../titleArt';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    this.load.image('concept-crystal', `${import.meta.env.BASE_URL}art/cavern/crystal-cluster.png`);
    this.load.image('concept-metal', `${import.meta.env.BASE_URL}art/cavern/platform-face.png`);
    this.load.image('concept-lantern', `${import.meta.env.BASE_URL}art/cavern/lantern.png`);
    for (const [key, file] of Object.entries(TITLE_ART)) {
      this.load.image(key, `${import.meta.env.BASE_URL}art/title/${file}`);
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0b0e2e');
    text(this, W / 2, H / 2 - 40, t('title'), 54, '#fff1c7');
    const barW = 360;
    const g = this.add.graphics();
    g.lineStyle(2, VISUAL.surface, 0.8).strokeRect(W / 2 - barW / 2, H / 2 + 20, barW, 14);
    const fill = this.add.graphics();
    const prog = { v: 0 };
    this.tweens.add({
      targets: prog, v: 1, duration: 500, ease: 'Sine.easeOut',
      onUpdate: () => { fill.clear().fillStyle(VISUAL.surface, 1).fillRect(W / 2 - barW / 2 + 2, H / 2 + 22, (barW - 4) * prog.v, 10); },
    });

    makeTextures(this);
    const minWait = new Promise<void>((res) => this.time.delayedCall(550, () => res()));
    void Promise.all([platform.init(), minWait]).then(() => {
      hydrateLanguage();
      audio.setMuted(save.muted);
      platform.loadingFinished();
      // Explicit local level reviews bypass the cover; normal launches show the title.
      const review = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('reviewLevel')) : 0;
      if (Number.isInteger(review) && review >= 1 && review <= LEVELS.length) {
        this.scene.start('Game', { index: review - 1 });
      } else {
        this.scene.start('Title');
      }
    });
  }
}
