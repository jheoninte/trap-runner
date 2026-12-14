import Phaser from 'phaser';
import { LEVELS } from '../levels';
import { W, H } from '../sim';
import { t, lang, FONT, type Key } from '../i18n';
import { CHAPTERS, chapterOf } from '../chapters';
import { LANG_LABEL } from '../langs';
import { save, persist } from '../save';
import { reconcileProgress } from '../progression';
import { audio } from '../audio';
import { platform } from '../platform';
import { text, button, iconButton, drawSettingsIcon, removeAdsButton, drawLockIcon } from '../ui';
import { showLanguages, showSettings, showRemoveAds } from '../settings';
import { COL } from '../art';
import { ensureScenery } from '../scenery';
import { sceneryMotionEnabled } from '../scenery-motion';
import { fullBleed } from '../fullBleed';
import { purchases } from '../mobile/purchases';
import { CAMPAIGN_PAGE_SIZE, expansionChapterName } from '../campaign';
import { gameCenter } from '../mobile/gameCenter';
import { distribution } from '../distribution/profile';

export class MenuScene extends Phaser.Scene {
  private sel = 0;
  private starting = false;
  private cards: Phaser.GameObjects.Container[] = [];
  private page = 0;
  private renderedPage=-1;
  private chapterLabels: Phaser.GameObjects.Text[] = [];
  private pageLabel!: Phaser.GameObjects.Text;
  private previousPage!: Phaser.GameObjects.Container;
  private nextPage!: Phaser.GameObjects.Container;
  private scenery!: Phaser.GameObjects.Image;
  private sceneryTweens: Phaser.Tweens.Tween[] = [];

  constructor() { super('Menu'); }

  create(): void {
    this.sceneryTweens = [];
    this.scale.setGameSize(W, H);
    this.starting = false;
    this.cards = [];
    this.chapterLabels = [];
    this.renderedPage=-1;
    if(reconcileProgress(save,LEVELS.length))persist();
    void gameCenter.sync();
    this.sel = Math.min(save.unlocked, LEVELS.length - 1);
    this.page = Math.floor(this.sel / CAMPAIGN_PAGE_SIZE);
    platform.gameplayStop();

    const cover = fullBleed(this);
    this.scenery = this.add.image(W / 2, H / 2, 'bg').setName('home-scenery');
    cover(this.scenery);
    const grid = this.add.tileSprite(W / 2, H / 2, W, H, 'grid').setAlpha(0.8);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.sceneryTweens.push(this.tweens.add({ targets: grid, tilePositionX: 160, tilePositionY: 80,
      duration: 8000, repeat: -1, paused: !sceneryMotionEnabled(reduced) }));
    this.floaters();
    const refreshMotion = () => {
      const enabled = sceneryMotionEnabled(reduced);
      for (const tween of this.sceneryTweens) { if (enabled) tween.resume(); else tween.pause(); }
    };
    this.events.on('scenery-motion-changed', refreshMotion);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.events.off('scenery-motion-changed', refreshMotion); this.sceneryTweens=[]; });

    const uiUnit = Math.max(1, this.scale.gameSize.width / this.game.canvas.getBoundingClientRect().width);
    const titleY = 100;
    const titleWidth = Math.max(280, Math.min(800, W - 368 * uiUnit - 32));
    const heading = text(this, W / 2, titleY, t('title'), 52, '#fff4d0', '#191e36');
    if (heading.width > titleWidth) heading.setScale(titleWidth / heading.width);
    const tagline = text(this, W / 2, titleY + 44, t('tagline'), 22, '#e2c2ef', undefined, false);
    if (tagline.width > titleWidth) tagline.setScale(titleWidth / tagline.width);

    // little mascot bouncing next to the title
    const mascotY = titleY + 22;
    const mascot = this.add.image(W / 2 - 440, mascotY, 'player').setScale(1.5);
    this.tweens.add({ targets: mascot, y: mascotY - 16, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    const eyeL = this.add.image(mascot.x - 9, mascot.y + 4.5, 'eye').setScale(1.5);
    const eyeR = this.add.image(mascot.x + 9, mascot.y + 4.5, 'eye').setScale(1.5);
    this.tweens.add({ targets: [eyeL, eyeR], y: mascotY - 11.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    const smile = this.add.image(mascot.x, mascot.y + 16.5, 'mouth').setScale(1.5);
    this.tweens.add({ targets: smile, y: mascotY + 0.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });

    this.renderPage();
    this.previousPage = button(this, W/2 - 250, 666, 160, 96, '', () => this.changePage(-1), COL.cyan, 32).setName('home-page-prev');
    this.nextPage = button(this, W/2 + 250, 666, 160, 96, '', () => this.changePage(1), COL.cyan, 32).setName('home-page-next');
    for(const [b,dir] of [[this.previousPage,-1],[this.nextPage,1]] as const){
      const icon=this.add.graphics().lineStyle(4,0xe1ecff);
      icon.lineBetween(-dir*15,0,dir*15,0).lineBetween(dir*15,0,dir*3,-12).lineBetween(dir*15,0,dir*3,12);b.add(icon);
    }
    this.pageLabel = text(this, W/2, 666, '', 24, '#e1ecff').setName('home-page-label');
    if (distribution.channel === 'line') {
      text(this, W / 2, H - 16, '© COMINO Inc. All rights reserved.', 18, '#d3ddec', undefined, false)
        .setName('home-copyright');
    }

    const settings = iconButton(this, W - 50, 50, drawSettingsIcon, () => showSettings(this));
    settings.setName('home-settings').setDepth(5);
    settings.setPosition(W - 36 * uiUnit, 36 * uiUnit).setScale(0.75 * uiUnit);
    this.langButton(uiUnit);
    const shop = removeAdsButton(this, 46 * uiUnit, 46 * uiUnit, 72 * uiUnit,
      () => showRemoveAds(this, refreshShop));
    shop.setName('home-remove-ads').setDepth(5);
    shop.setVisible(distribution.storeKit);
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
    kb.on('keydown-PAGE_UP', () => this.changePage(-1));
    kb.on('keydown-PAGE_DOWN', () => this.changePage(1));
    this.input.on('wheel', (_pointer: unknown, _objects: unknown, _dx: number, dy: number) => {
      if (Math.abs(dy) > 10) this.changePage(dy > 0 ? 1 : -1);
    });
    let swipeX: number | undefined;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => { swipeX = pointer.x; });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const from=swipeX;swipeX=undefined;
      if (from!==undefined&&Math.abs(pointer.x - from) > 150) this.changePage(pointer.x < from ? 1 : -1);
    });
    this.input.on('gameout',()=>{swipeX=undefined;});
    this.input.once('pointerdown', () => audio.unlock());
    kb.once('keydown', () => audio.unlock());

    cover(this.add.image(W / 2, H / 2, 'vignette').setDepth(20));
  }

  private langButton(unit: number): void {
    const b = button(this, W - 128 * unit, 36 * unit, 112 * unit, 48 * unit, LANG_LABEL[lang], () => {
      showLanguages(this, () => this.scene.restart());
    }, COL.magenta, 18 * unit);
    b.setName('home-language').setDepth(5);
    const globe = this.add.graphics().setPosition(-34 * unit, 0).setScale(0.7 * unit);
    globe.lineStyle(2, 0xf3f8ff).strokeCircle(0, 0, 14).strokeEllipse(0, 0, 12, 28);
    globe.lineBetween(-13, 0, 13, 0); b.add(globe);
    const label = b.list.find(child => child instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text;
    label.x = 12 * unit;
  }

  private floaters(): void {
    for (let i = 0; i < 14; i++) {
      const x = Phaser.Math.Between(0, W), y = Phaser.Math.Between(0, H);
      const col = [COL.cyan, COL.magenta, COL.yellow, COL.purple][i % 4];
      const s = this.add.image(x, y, 'square').setTint(col).setAlpha(0.2).setScale(0.5);
      this.sceneryTweens.push(this.tweens.add({
        targets: s, x: x + 80,
        alpha: 0.05, duration: Phaser.Math.Between(4000, 8000), yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        paused: !sceneryMotionEnabled(window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      }));
    }
  }

  /** Keep menu object/texture cost bounded as the campaign grows beyond 500 stages. */
  private renderPage():void {
    const atmosphere = ensureScenery(this, 'bg-home', this.page * CAMPAIGN_PAGE_SIZE);
    this.scenery.setTexture('bg-home').setData('atmosphere', atmosphere);
    this.cards.forEach(c=>c.destroy());this.chapterLabels.forEach(t=>t.destroy());
    this.cards=[];this.chapterLabels=[];this.renderedPage=this.page;
    const gap=20,cw=196,ch=88,rowX0=W/2-2*(cw+gap),start=this.page*CAMPAIGN_PAGE_SIZE;
    const end=Math.min(LEVELS.length,start+CAMPAIGN_PAGE_SIZE);
    for(let chapter=Math.floor(start/5);chapter<Math.ceil(end/5);chapter++){
      const accent=CHAPTERS[Math.min(chapter,CHAPTERS.length-1)].accent;
      const name=chapter<4?t(`chapter${chapter+1}` as Key):expansionChapterName(chapter,lang);
      this.chapterLabels.push(text(this,rowX0-cw/2,176+(chapter%4)*112,`${chapter+1}  ·  ${name}`,20,'#'+accent.toString(16).padStart(6,'0'),undefined,true).setPadding(0,4).setOrigin(0,0.5).setName(`chapter-label-${chapter+1}`));
    }
    for(let i=start;i<end;i++)this.card(rowX0+(i%5)*(cw+gap),230+Math.floor((i%CAMPAIGN_PAGE_SIZE)/5)*112,cw,ch,i,LEVELS[i].name[lang]);
  }

  private card(x: number, y: number, w: number, h: number, i: number, name: string): void {
    const locked = !distribution.packageVersion && i > save.unlocked;
    const c = this.add.container(x, y).setName(`level-card-${i + 1}`).setData('locked', locked).setData('index',i);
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
      const best = save.bestDeaths[i];
      const centerX = 30, maxW = w - 84;
      const label = text(this, centerX, best === undefined ? 0 : -16, name, 24, '#ffffff').setPadding(2, 6);
      const fit = (value: Phaser.GameObjects.Text, copy: string) => {
        const chars = Array.from(new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(copy), part => part.segment);
        value.setText(copy);
        while (value.width > maxW && chars.length) { chars.pop(); value.setText(chars.join('') + '...'); }
      };
      fit(label, name); label.setName('stage-name'); c.add(label);
      if (best !== undefined) {
        const detail = text(this, centerX, 24, `${best} ${t('deaths')}`, 16, '#b5c9ff').setPadding(0, 3);
        detail.setName('stage-record'); fit(detail, `${best} ${t('deaths')}`); c.add(detail);
      }
    }
    const selection = this.add.graphics().setName('stage-selection');
    selection.lineStyle(3, col, 1).strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
    c.add(selection);
    c.setSize(w, h);
    if (!locked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { this.sel = i; this.highlight(); });
      let pressedAt={x:0,y:0};
      c.on('pointerdown', (p:Phaser.Input.Pointer) => {pressedAt={x:p.x,y:p.y};});
      c.on('pointerup', (p:Phaser.Input.Pointer) => {if(Math.hypot(p.x-pressedAt.x,p.y-pressedAt.y)<20)void this.start(i);});
    }
    this.cards.push(c);
  }

  private move(d: number): void {
    const n = Phaser.Math.Clamp(this.sel + d, 0, (distribution.packageVersion ? LEVELS.length - 1 : Math.min(save.unlocked, LEVELS.length - 1)));
    if (n !== this.sel) { this.sel = n; this.page = Math.floor(n / CAMPAIGN_PAGE_SIZE); audio.unlock(); audio.sfx('click'); this.highlight(); }
  }

  private changePage(delta: number): void {
    if (this.starting) return;
    const next = Phaser.Math.Clamp(this.page + delta, 0, Math.ceil(LEVELS.length / CAMPAIGN_PAGE_SIZE) - 1);
    if (next === this.page) return;
    this.page = next;
    this.sel = this.page * CAMPAIGN_PAGE_SIZE;
    audio.unlock(); audio.sfx('click'); this.highlight();
  }

  private highlight(): void {
    if(this.renderedPage!==this.page)this.renderPage();
    this.cards.forEach((c) => {
      (c.getByName('stage-selection') as Phaser.GameObjects.Graphics).setVisible(c.getData('index') === this.sel);
    });
    this.pageLabel.setText(`${this.page * CAMPAIGN_PAGE_SIZE + 1}–${Math.min(LEVELS.length,(this.page + 1) * CAMPAIGN_PAGE_SIZE)} / ${LEVELS.length}`);
    this.previousPage.setAlpha(this.page>0?1:0.3);
    this.nextPage.setAlpha(this.page<Math.ceil(LEVELS.length / CAMPAIGN_PAGE_SIZE)-1?1:0.3);
  }

  private async start(i: number): Promise<void> {
    if (this.starting || (!distribution.packageVersion && i > save.unlocked)) return;
    this.starting = true;
    audio.unlock();
    audio.sfx('click');
    await platform.commercialBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    this.scene.start('Game', { index: i });
  }
}
