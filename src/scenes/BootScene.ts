import Phaser from 'phaser';
import { makeTextures } from '../art';
import { platform } from '../platform';
import { hydrateLanguage, lang } from '../i18n';
import { audio } from '../audio';
import { save } from '../save';
import { LEVELS, UPCOMING_LEVELS } from '../levels';
import { TITLE_ART } from '../titleArt';
import { loadFonts } from '../typography';

export const startup = { ready: Promise.resolve() };

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    this.load.svg('video-clip-icon', `${import.meta.env.BASE_URL}art/ui/video-clip.svg`, { width: 144, height: 144 });
    this.load.svg('rewarded-ad-icon', `${import.meta.env.BASE_URL}art/ui/rewarded-ad.svg`, { width: 144, height: 144 });
    this.load.svg('remove-ads-badge', `${import.meta.env.BASE_URL}art/ui/remove-ads.svg`, { width: 240, height: 240 });
    this.load.image('concept-crystal', `${import.meta.env.BASE_URL}art/cavern/crystal-cluster.png`);
    this.load.image('concept-metal', `${import.meta.env.BASE_URL}art/cavern/platform-face.png`);
    this.load.image('concept-lantern', `${import.meta.env.BASE_URL}art/cavern/lantern.png`);
    for (const [key, file] of Object.entries(TITLE_ART)) {
      this.load.image(key, `${import.meta.env.BASE_URL}art/title/${file}`);
    }
  }

  create(): void {
    makeTextures(this);
    // Show the illustrated cover while services finish; never gate home on an unavailable font.
    const init = platform.init().then(() => {
      hydrateLanguage();
      audio.setMuted(save.muted);
      platform.loadingFinished();
    });
    const fonts = Promise.race([init.then(() => loadFonts(lang)), new Promise<void>(resolve => setTimeout(resolve, 4000))]);
    startup.ready = Promise.all([init, fonts]).then(() => {});
    void fonts.then(() => {
      hydrateLanguage();
      // Explicit local level reviews bypass the cover; normal launches show the title.
      const review = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('reviewLevel')) : 0;
      if (Number.isInteger(review) && review >= 1 && review <= LEVELS.length+UPCOMING_LEVELS.length) {
        this.scene.start('Game', { index: review - 1 });
      } else {
        this.scene.start('Title');
      }
    });
  }
}
