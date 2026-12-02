import Phaser from 'phaser';
import { makeTextures } from '../art';
import { poki } from '../poki';
import { W, H } from '../sim';
import { text } from '../ui';
import { t } from '../i18n';
import { save } from '../save';
import { LEVELS } from '../levels';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create(): void {
    this.cameras.main.setBackgroundColor('#0b0e2e');
    text(this, W / 2, H / 2 - 40, t('title'), 54, '#ffffff', '#36e6ff');
    const barW = 360;
    const g = this.add.graphics();
    g.lineStyle(2, 0x36e6ff, 0.8).strokeRoundedRect(W / 2 - barW / 2, H / 2 + 20, barW, 14, 7);
    const fill = this.add.graphics();
    const prog = { v: 0 };
    this.tweens.add({
      targets: prog, v: 1, duration: 500, ease: 'Sine.easeOut',
      onUpdate: () => { fill.clear().fillStyle(0x36e6ff, 1).fillRoundedRect(W / 2 - barW / 2 + 2, H / 2 + 22, (barW - 4) * prog.v, 10, 5); },
    });

    makeTextures(this);
    const minWait = new Promise<void>((res) => this.time.delayedCall(550, () => res()));
    void Promise.all([poki.init(), minWait]).then(() => {
      poki.loadingFinished();
      // instant play: no title screen, drop straight into the first level the player hasn't cleared
      this.scene.start('Game', { index: Math.min(save.unlocked, LEVELS.length - 1) });
    });
  }
}
